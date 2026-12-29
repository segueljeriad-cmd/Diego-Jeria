// Página de administración para Diego: ver las horas tomadas, enviar recordatorios y anular reservas.
// Acceso con una clave guardada como secreto (ADMIN_PASSWORD) y sesión firmada con HMAC.
import { escapeHtml, formatearFecha, formatearFechaConDia, nombreParaCorreo, textoRecordatorio, htmlRecordatorio, DIRECCION } from "./correos.js";
import { hoyEnChile, enviarCorreo } from "./recordatorios.js";
import { enlaceConfirmar } from "./anular.js";
import { obtenerClientes, csvClientes, cuerpoClientes, obtenerPorEliminar, eliminarPorEliminar, csvRespaldo, bloqueEliminacion } from "./clientes.js";
import { borrarEventoCalendario } from "./calendario.js";
import { ICONOS, svgIcono } from "./iconos.js";
import { formatearNombre, esFechaValida, horasDelDia } from "./validar.js";
import { guardarReserva } from "./reservar.js";
import { LOGO_VERDE_PNG, FAVICON_SVG } from "./logo.js";
import {
  CATEGORIAS,
  validarServicio,
  listarServicios,
  obtenerServicio,
  guardarServicio,
  validarImagen,
  eliminarServicio,
  formatearPrecio,
  iconosOcupados,
} from "./servicios.js";

const DURACION_SESION_MS = 12 * 60 * 60 * 1000;
const NOMBRE_COOKIE = "admin_sesion";
const enc = new TextEncoder();

function aHex(buffer) {
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function claveHmac(secreto) {
  return crypto.subtle.importKey("raw", enc.encode(secreto), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
}

// Comparación que no se corta al primer carácter distinto.
export function compararSeguro(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diferencia = 0;
  for (let i = 0; i < a.length; i++) diferencia |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diferencia === 0;
}

export async function firmarSesion(secreto, ahora = Date.now()) {
  const expira = String(ahora + DURACION_SESION_MS);
  const firma = await crypto.subtle.sign("HMAC", await claveHmac(secreto), enc.encode(expira));
  return `${expira}.${aHex(firma)}`;
}

export async function sesionValida(secreto, valor, ahora = Date.now()) {
  if (!secreto || typeof valor !== "string") return false;
  const [expira, firma] = valor.split(".");
  if (!expira || !firma || Number(expira) < ahora) return false;
  const esperada = aHex(await crypto.subtle.sign("HMAC", await claveHmac(secreto), enc.encode(expira)));
  return compararSeguro(firma, esperada);
}

function leerCookie(request, nombre) {
  for (const parte of (request.headers.get("Cookie") ?? "").split(";")) {
    const [clave, ...resto] = parte.trim().split("=");
    if (clave === nombre) return resto.join("=");
  }
  return null;
}

async function haySesion(request, env) {
  return sesionValida(env.ADMIN_PASSWORD, leerCookie(request, NOMBRE_COOKIE));
}

// ---------- Fechas ----------

const DIAS_LARGOS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const DIAS_CORTOS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const MESES_LARGOS = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];
const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

// "2026-12-09" -> "Miércoles 9 de diciembre de 2026"
export function fechaLarga(fechaISO) {
  const d = new Date(`${fechaISO}T12:00:00Z`);
  const [anio, mes, dia] = fechaISO.split("-").map(Number);
  return `${DIAS_LARGOS[d.getUTCDay()]} ${dia} de ${MESES_LARGOS[mes - 1]} de ${anio}`;
}

// "2026-12-07" y "2026-12-13" -> "7 dic – 13 dic 2026"
function rangoSemana(lunes, domingo) {
  const [, mesL, diaL] = lunes.split("-").map(Number);
  const [anioD, mesD, diaD] = domingo.split("-").map(Number);
  return `${diaL} ${MESES_CORTOS[mesL - 1]} – ${diaD} ${MESES_CORTOS[mesD - 1]} ${anioD}`;
}

// "2026-12-09" -> "Mié 9 dic"
export function fechaCorta(fechaISO) {
  const d = new Date(`${fechaISO}T12:00:00Z`);
  const [, mes, dia] = fechaISO.split("-").map(Number);
  return `${DIAS_CORTOS[d.getUTCDay()]} ${dia} ${MESES_CORTOS[mes - 1]}`;
}

const FECHA_VALIDA = /^\d{4}-\d{2}-\d{2}$/;

// Suma días a una fecha AAAA-MM-DD.
export function sumarDias(fechaISO, dias) {
  const d = new Date(`${fechaISO}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

// Lunes de la semana a la que pertenece una fecha AAAA-MM-DD.
export function lunesDe(fechaISO) {
  const dia = new Date(`${fechaISO}T12:00:00Z`).getUTCDay(); // 0 = domingo
  return sumarDias(fechaISO, -((dia + 6) % 7));
}

// Solo se vuelve a rutas del propio panel, para no redirigir a otros sitios.
function volverSeguro(valor) {
  return typeof valor === "string" && /^\/agenda(\?[a-z=0-9-]*)?$/.test(valor) ? valor : "/agenda";
}

// ---------- Estilos y componentes ----------

const ICONO = {
  logo: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 9h18M8 2v4M16 2v4"/></svg>`,
  buscar: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`,
  anterior: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`,
  siguiente: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>`,
  whatsapp: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 21l2.1-5.4A8.5 8.5 0 1 1 21 11.5z"/></svg>`,
  campana: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>`,
};

const ESTILOS = `
  *, *::before, *::after { box-sizing: border-box; }
  [hidden] { display: none !important; }
  body { margin: 0; font-family: 'DM Sans', system-ui, Arial, sans-serif; background: #fafbf8; color: #1f2421; }
  h1, h2, h3 { font-family: 'Fraunces', Georgia, 'Times New Roman', serif; font-weight: 500; }
  .zona-imagen { position: relative; border: 1.5px dashed #94b08e; border-radius: 12px; padding: 16px; background: #fafbf8; color: #626661; font-size: 14px; }
  .zona-imagen.arrastrando { border-color: #2e4736; background: #dce4d7; }
  .zona-imagen input[type=file] { display: block; margin-bottom: 8px; }
  header { background: #2e4736; color: #fff; padding: 14px 24px; display: flex; justify-content: space-between; align-items: center; gap: 12px; }
  .marca { display: flex; align-items: center; gap: 10px; font-weight: bold; font-size: 16px; }
  .logo { width: 28px; height: 28px; border-radius: 8px; background: #94b08e; display: grid; place-items: center; }
  header button { background: #fff; color: #2e4736; border: none; border-radius: 999px; padding: 9px 18px; font: inherit; font-weight: bold; cursor: pointer; }
  main { max-width: 1400px; margin: 0 auto; padding: 24px 20px 40px; }
  h1.titulo { margin: 0; font-size: 22px; }
  .subtitulo { margin: 4px 0 18px; color: #626661; font-size: 13px; }

  .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 18px; }
  .stat { background: #fff; border-radius: 14px; padding: 14px 16px; box-shadow: 0 4px 14px rgba(51,54,43,.06); }
  .stat-titulo { font-size: 12px; color: #626661; }
  .stat-valor { font-size: 26px; font-weight: bold; margin: 2px 0; }
  .stat-detalle { font-size: 12px; color: #626661; }

  .barra { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; margin-bottom: 16px; }
  .segmento { display: inline-flex; background: #eef1e6; border-radius: 999px; padding: 4px; }
  .segmento a { padding: 8px 16px; border-radius: 999px; text-decoration: none; color: #1f2421; font-size: 14px; font-weight: bold; }
  .segmento a.activo { background: #2e4736; color: #fff; }
  .semana { display: inline-flex; align-items: center; gap: 8px; font-size: 14px; font-weight: bold; }
  .btn-circulo { width: 32px; height: 32px; border-radius: 50%; border: 1.5px solid #dce4d7; background: #fff; display: grid; place-items: center; color: #1f2421; text-decoration: none; }
  .btn-hoy { padding: 7px 14px; border-radius: 999px; border: 1.5px solid #dce4d7; background: #fff; color: #1f2421; text-decoration: none; font-size: 13px; font-weight: bold; }
  .buscador { flex: 1; min-width: 220px; display: flex; align-items: center; gap: 8px; border: 1.5px solid #dce4d7; border-radius: 999px; padding: 0 14px; background: #fff; color: #626661; }
  .buscador input { border: none; outline: none; flex: 1; min-width: 0; padding: 9px 0; font: inherit; background: transparent; color: #1f2421; }
  .filtro { padding: 9px 14px; border-radius: 999px; border: 1.5px solid #dce4d7; font: inherit; background: #fff; color: #1f2421; }

  .card { background: #fff; border-radius: 16px; box-shadow: 0 6px 20px rgba(51,54,43,.08); overflow: hidden; }
  .scroll { overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; font-size: 14px; }
  th { text-align: left; color: #626661; font-weight: normal; font-size: 11px; letter-spacing: .05em; text-transform: uppercase; padding: 14px 12px; border-bottom: 1px solid #eef1e6; }
  td { padding: 12px; border-bottom: 1px solid #f2f4ec; vertical-align: middle; }
  tr.dia-titulo td { background: #f5f7f0; font-weight: bold; font-size: 13px; padding: 10px 12px; }
  .hora { font-weight: bold; font-size: 15px; }
  .cliente { font-weight: bold; }
  .subtexto { color: #626661; font-size: 12px; margin-top: 2px; }
  .chip-servicio { display: inline-block; padding: 4px 10px; border-radius: 999px; background: #dce4d7; color: #2e4736; font-size: 12px; font-weight: bold; }
  .chip { display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: bold; white-space: nowrap; }
  .chip-pendiente { background: #f2f4ec; color: #2e4736; }
  .chip-enviado { background: #e6f6ee; color: #2f8f5b; }
  .chip-anulada { background: #f6dcd6; color: #a93226; }
  .acciones { display: flex; gap: 8px; justify-content: flex-end; align-items: center; flex-wrap: wrap; }
  .acciones form { margin: 0; }
  .lista-tabla .acciones { flex-wrap: nowrap; }
  .lista-tabla td:last-child { white-space: nowrap; }
  .btn-icono { width: 34px; height: 34px; border-radius: 50%; border: 1.5px solid #dce4d7; background: #fff; display: grid; place-items: center; color: #1f2421; text-decoration: none; }
  .btn-pill { display: inline-flex; align-items: center; gap: 6px; padding: 8px 14px; border-radius: 999px; border: 1.5px solid #dce4d7; background: #fff; color: #1f2421; font: inherit; font-size: 13px; font-weight: bold; cursor: pointer; text-decoration: none; }
  .btn-pill:disabled { opacity: .45; cursor: not-allowed; }
  .btn-peligro { background: #c0392b; border-color: #c0392b; color: #fff; }
  .btn-pill:hover, .btn-icono:hover, .btn-circulo:hover, .btn-hoy:hover { border-color: #94b08e; color: #2e4736; background: #f2f4ec; }
  .btn-peligro:hover { background: #a93226; border-color: #a93226; color: #fff; }
  .segmento a:hover, .pestanas a:hover { color: #2e4736; }
  .segmento a.activo:hover, .pestanas a.activo:hover { color: #fff; }
  .btn-primario-admin:hover { background: #b0553a; border-color: #b0553a; color: #fff; }
  header button:hover { background: #dce4d7; }
  .vacio { color: #626661; padding: 24px; margin: 0; }

  .lista-tarjetas { display: none; padding: 4px 14px 14px; }
  .dia-cabecera { margin: 16px 0 8px; font-size: 14px; color: #2e4736; }
  .tarjeta { border-top: 1px solid #eef1e6; padding: 14px 0; }
  .tarjeta-cabecera { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
  .tarjeta-acciones { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 12px; }

  @media (max-width: 900px) { .stats { grid-template-columns: repeat(2, 1fr); } }
  /* En celular se oculta la barra de desplazamiento; el contenido sigue deslizándose. */
  @media (max-width: 720px) {
    html, body, .scroll, .card, .tabla-clientes { scrollbar-width: none; -ms-overflow-style: none; }
    html::-webkit-scrollbar, body::-webkit-scrollbar, .scroll::-webkit-scrollbar, .card::-webkit-scrollbar { display: none; }
  }

  @media (max-width: 720px) {
    .lista-tabla { display: none; }
    .lista-tarjetas { display: block; }
    header { padding: 12px 16px; }
    main { padding: 16px 12px 32px; }
    .buscador { min-width: 100%; }
  }

  .pestanas { display: flex; gap: 6px; margin-bottom: 18px; flex-wrap: wrap; }
  .pestanas a { padding: 9px 18px; border-radius: 999px; text-decoration: none; color: #1f2421; font-weight: bold; font-size: 14px; background: #eef1e6; }
  .pestanas a.activo { background: #2e4736; color: #fff; }
  .btn-primario-admin { background: #c86446; color: #fff; border-color: #c86446; }
  .form-servicio { padding: 22px; }
  .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
  .campo-form { display: grid; gap: 6px; font-size: 13px; color: #626661; }
  .campo-form input, .campo-form select, .campo-form textarea { padding: 10px 12px; border-radius: 10px; border: 1.5px solid #dce4d7; font: inherit; color: #1f2421; background: #fff; }
  .campo-form.ancho { grid-column: 1 / -1; }
  .acciones-form { grid-column: 1 / -1; display: flex; gap: 10px; justify-content: flex-end; flex-wrap: wrap; }
  .errores { background: #fdecea; color: #c0392b; border-radius: 10px; padding: 10px 14px; margin-bottom: 14px; font-weight: bold; font-size: 14px; }
  .errores p { margin: 4px 0; }
  @media (max-width: 720px) { .form-grid { grid-template-columns: 1fr; } }
  .confirmar { border: none; border-radius: 18px; padding: 24px; max-width: 360px; width: calc(100% - 40px); box-shadow: 0 20px 50px rgba(0,0,0,.25); color: #1f2421; font-family: Georgia, "Times New Roman", serif; }
  .confirmar::backdrop { background: rgba(47,51,34,.55); }
  .confirmar h2 { margin: 0 0 10px; font-size: 19px; }
  .confirmar p { margin: 0 0 20px; color: #626661; line-height: 1.5; }
  .confirmar .acciones { justify-content: flex-end; }
  .iconos-fieldset { border: none; margin: 0; padding: 0; }
  .iconos-fieldset legend { font-size: 13px; color: #626661; padding: 0; margin-bottom: 8px; }
  .iconos-grilla { display: grid; grid-template-columns: repeat(auto-fill, minmax(78px, 1fr)); gap: 10px; }
  .icono-opcion { position: relative; display: grid; justify-items: center; gap: 4px; font-size: 12px; color: #33362b; cursor: pointer; }
  .icono-opcion input { position: absolute; opacity: 0; pointer-events: none; }
  .icono-caja { width: 52px; height: 52px; border-radius: 14px; background: #dce4d7; color: #2e4736; display: grid; place-items: center; border: 2px solid transparent; transition: background .2s, color .2s, border-color .2s; }
  .icono-caja svg { width: 26px; height: 26px; }
  .icono-opcion:hover .icono-caja { border-color: #94b08e; }
  .icono-opcion.ocupado { opacity: .45; cursor: not-allowed; }
  .icono-opcion.ocupado .icono-caja { background: #eef1e6; color: #626661; }
  .icono-opcion.ocupado:hover .icono-caja { border-color: transparent; }
  .icono-opcion input:checked + .icono-caja { background: #2e4736; color: #fff; }
  .icono-opcion input:focus-visible + .icono-caja { outline: 3px solid #94b08e; outline-offset: 2px; }
  .confirmar button { padding: 11px 18px; border: none; border-radius: 999px; font: inherit; font-weight: bold; cursor: pointer; }
  .confirmar button[value="cancelar"]:hover { background: #dce4d7 !important; color: #2e4736 !important; }
  .confirmar button[value="aceptar"]:hover { background: #a93226 !important; }
`;

function pagina(titulo, cuerpo) {
  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>${escapeHtml(titulo)}</title>
  <link rel="icon" type="image/svg+xml" href="${FAVICON_SVG}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400..700;1,9..144,400..700&family=DM+Sans:wght@400..700&display=swap" rel="stylesheet">
  <style>${ESTILOS}</style>
</head>
<body>${cuerpo}</body>
</html>`;
}

function respuestaJson(objeto, status = 200) {
  return new Response(JSON.stringify(objeto), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function respuestaHtml(html, status = 200, extra = {}) {
  return new Response(html, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", ...extra },
  });
}

function redirigir(destino, cookie) {
  const headers = { Location: destino, "Cache-Control": "no-store" };
  if (cookie) headers["Set-Cookie"] = cookie;
  return new Response(null, { status: 303, headers });
}

function paginaLogin(error = "") {
  return pagina(
    "Administración · Diego",
    `<div style="min-height:100vh;display:grid;place-items:center;align-content:center;padding:20px;box-sizing:border-box">
       <main style="width:100%;max-width:380px;box-sizing:border-box">
       <img src="${LOGO_VERDE_PNG}" alt="Diego Seguel" width="960" height="320" style="display:block;width:100%;height:auto;border-radius:18px 18px 0 0">
       <div class="card" style="padding:24px;box-sizing:border-box;margin:0;border-radius:0 0 18px 18px">
         <h1 class="titulo" style="margin:0 0 16px;text-align:center">Administración</h1>
         <form method="POST" action="/agenda/login" style="display:grid;gap:12px">
           <div style="position:relative">
             <input type="password" id="claveAcceso" name="clave" placeholder="Clave de acceso" required autofocus autocomplete="current-password"
               style="width:100%;box-sizing:border-box;padding:12px 48px 12px 12px;border-radius:10px;border:1.5px solid #dce4d7;font:inherit;font-size:16px">
             <button type="button" id="mostrarClave" aria-label="Mostrar clave" title="Mostrar clave"
               style="position:absolute;right:6px;top:50%;transform:translateY(-50%);width:36px;height:36px;border:none;background:none;cursor:pointer;color:#626661;display:grid;place-items:center;border-radius:50%">
               <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.53 13.53 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><path d="M2 2l20 20"/></svg>
             </button>
           </div>
           <script>
             (function () {
               var campo = document.getElementById("claveAcceso");
               var boton = document.getElementById("mostrarClave");
               var ojoAbierto = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
               var ojoCerrado = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.53 13.53 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><path d="M2 2l20 20"/></svg>';
               boton.addEventListener("click", function () {
                 var oculta = campo.type === "password";
                 campo.type = oculta ? "text" : "password";
                 boton.innerHTML = oculta ? ojoAbierto : ojoCerrado;
                 boton.setAttribute("aria-label", oculta ? "Ocultar clave" : "Mostrar clave");
                 boton.title = oculta ? "Ocultar clave" : "Mostrar clave";
               });
             })();
           </script>
           <button type="submit" style="width:100%;padding:12px 16px;border:none;border-radius:999px;background:#2e4736;color:#fff;font:inherit;font-weight:bold;cursor:pointer">Entrar</button>
           ${error ? `<p style="color:#c0392b;font-weight:bold;margin:0">${escapeHtml(error)}</p>` : ""}
         </form>
       </div>
       </main>
     </div>`
  );
}

function chipRecordatorio(enviado, confirmada, estado) {
  if (estado === "anulada") return `<span class="chip chip-anulada">Anulada</span>`;
  if (confirmada) return `<span class="chip chip-enviado">Confirmada</span>`;
  return enviado
    ? `<span class="chip chip-enviado">Enviado</span>`
    : `<span class="chip chip-pendiente">Pendiente</span>`;
}

function enlaceWhatsApp(telefono) {
  return `https://wa.me/${String(telefono ?? "").replace(/\D/g, "")}`;
}

// Botón que, al pulsarlo, abre el modal reutilizable y envía el formulario solo si se acepta.
// etiqueta/icono: lo que ve la persona en el botón. boton: texto del botón Aceptar del modal.
function formConfirmar({ accion, id, volver, titulo, texto, boton, etiqueta, icono = "", clase, deshabilitado = false, detalles = [], editar = "", bloqueado = false }) {
  return `<form method="POST" action="${accion}" class="form-confirmar" data-titulo="${escapeHtml(titulo)}" data-texto="${escapeHtml(texto)}" data-boton="${escapeHtml(boton)}" data-detalles="${escapeHtml(JSON.stringify(detalles))}" data-editar="${escapeHtml(editar)}" data-bloqueado="${bloqueado ? "1" : "0"}">
    <input type="hidden" name="id" value="${Number(id)}">
    <input type="hidden" name="volver" value="${escapeHtml(volver)}">
    <button type="submit" class="btn-pill ${clase}" ${deshabilitado ? "disabled" : ""}>${icono}${escapeHtml(etiqueta)}</button>
  </form>`;
}

function botonesReserva(r, volver) {
  const anular = formConfirmar({
    accion: "/agenda/anular",
    id: r.id,
    volver,
    titulo: "¿Estás seguro de continuar?",
    texto: "Se eliminará la hora agendada.",
    boton: "Eliminar",
    etiqueta: "Anular",
    clase: "btn-peligro",
  });
  const sinOficina = !r.oficina;
  const recordar = formConfirmar({
    accion: "/agenda/recordar",
    id: r.id,
    volver,
    titulo: "Recordatorio: tu sesión es mañana",
    texto: `Hola ${nombreParaCorreo(r.nombre)}, te esperamos mañana para tu sesión. Te pedimos llegar unos 15 minutos antes de tu hora.`,
    boton: "Enviar correo de recordatorio",
    etiqueta: "Recordar",
    icono: `${ICONO.campana} `,
    clase: "",
    deshabilitado: !r.email || r.estado === "anulada",
    editar: `/agenda/oficina?id=${Number(r.id)}&volver=${encodeURIComponent(volver)}`,
    bloqueado: sinOficina,
    detalles: [
      { etiqueta: "Para", valor: r.email ?? "Sin correo registrado" },
      { etiqueta: "Servicio", valor: r.servicio },
      { etiqueta: "Fecha", valor: formatearFechaConDia(r.fecha) },
      { etiqueta: "Hora", valor: `${r.hora} hrs` },
      { etiqueta: "Dirección", valor: DIRECCION },
      { etiqueta: "Oficina", valor: r.oficina || "Sin oficina: edítala antes de enviar" },
    ],
  });
  return { anular: r.estado === "anulada" ? "" : anular, recordar };
}

function filaReserva(r, volver) {
  const { anular, recordar } = botonesReserva(r, volver);
  const buscar = `${r.nombre} ${r.telefono} ${r.email ?? ""}`.toLowerCase();
  return `<tr data-item data-buscar="${escapeHtml(buscar)}" data-servicio="${escapeHtml(r.servicio)}" data-estado="${escapeHtml(r.estado)}">
    <td class="hora">${escapeHtml(r.hora)}</td>
    <td><div class="cliente">${escapeHtml(formatearNombre(r.nombre))}</div><div class="subtexto">${escapeHtml(r.telefono)}</div></td>
    <td><span class="chip-servicio">${escapeHtml(r.servicio)}</span></td>
    <td class="subtexto" style="font-size:13px;color:#1f2421">${escapeHtml(r.email ?? "—")}</td>
    <td>${chipRecordatorio(r.recordatorio_enviado, r.confirmada_en, r.estado)}</td>
    <td class="precio-reserva">${escapeHtml(formatearPrecio(r.precio))}</td>
    <td><div class="acciones">
      <a class="btn-icono" href="${enlaceWhatsApp(r.telefono)}" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">${ICONO.whatsapp}</a>
      ${recordar}
      ${anular}
    </div></td>
  </tr>`;
}

function tarjetaReserva(r, volver) {
  const { anular, recordar } = botonesReserva(r, volver);
  const buscar = `${r.nombre} ${r.telefono} ${r.email ?? ""}`.toLowerCase();
  return `<article class="tarjeta" data-item data-buscar="${escapeHtml(buscar)}" data-servicio="${escapeHtml(r.servicio)}" data-estado="${escapeHtml(r.estado)}">
    <div class="tarjeta-cabecera">
      <span class="hora" style="font-size:22px">${escapeHtml(r.hora)}</span>
      ${chipRecordatorio(r.recordatorio_enviado, r.confirmada_en, r.estado)}
    </div>
    <div class="cliente" style="margin-top:6px;font-size:16px">${escapeHtml(formatearNombre(r.nombre))}</div>
    <div class="subtexto">${escapeHtml(r.servicio)} · ${escapeHtml(formatearPrecio(r.precio))} · ${escapeHtml(r.telefono)}</div>
    <div class="tarjeta-acciones">
      <a class="btn-pill" href="tel:${escapeHtml(String(r.telefono).replace(/\s/g, ""))}">Llamar</a>
      <a class="btn-pill" href="${enlaceWhatsApp(r.telefono)}" target="_blank" rel="noopener noreferrer">${ICONO.whatsapp} WhatsApp</a>
      ${recordar}
      ${anular}
    </div>
  </article>`;
}

// Agrupa las reservas (ya ordenadas por fecha y hora) por día.
function gruposPorDia(reservas) {
  const grupos = [];
  for (const r of reservas) {
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && ultimo.fecha === r.fecha) ultimo.items.push(r);
    else grupos.push({ fecha: r.fecha, items: [r] });
  }
  return grupos;
}

function horas(n) {
  return n === 1 ? "1 hora" : `${n} horas`;
}

function tarjetaEstadistica(titulo, valor, detalle) {
  return `<div class="stat">
    <div class="stat-titulo">${escapeHtml(titulo)}</div>
    <div class="stat-valor">${Number(valor)}</div>
    <div class="stat-detalle">${escapeHtml(detalle)}</div>
  </div>`;
}

function paginaPanel(reservas, { lunes, todo = false, hoy, resumen }) {
  const domingo = sumarDias(lunes, 6);
  const anterior = sumarDias(lunes, -7);
  const siguiente = sumarDias(lunes, 7);
  const volver = todo ? "/agenda?vista=todo" : `/agenda?semana=${lunes}`;
  const grupos = gruposPorDia(reservas);
  const servicios = [...new Set(reservas.map((r) => r.servicio))].sort();

  const tablaFilas = grupos
    .map(
      (g) => `<tbody data-dia>
        <tr class="dia-titulo"><td colspan="6">${escapeHtml(fechaLarga(g.fecha))} · ${horas(g.items.length)}</td></tr>
        ${g.items.map((r) => filaReserva(r, volver)).join("")}
      </tbody>`
    )
    .join("");

  const tarjetas = grupos
    .map(
      (g) => `<section data-dia>
        <h3 class="dia-cabecera">${escapeHtml(fechaLarga(g.fecha))} · ${horas(g.items.length)}</h3>
        ${g.items.map((r) => tarjetaReserva(r, volver)).join("")}
      </section>`
    )
    .join("");

  const contenido = reservas.length
    ? `<div class="lista-tabla scroll"><table>
         <thead><tr><th>Hora</th><th>Cliente</th><th>Servicio</th><th>Correo</th><th>Recordatorio</th><th>Precio</th><th style="text-align:right">Acciones</th></tr></thead>
         ${tablaFilas}
       </table></div>
       <div class="lista-tarjetas">${tarjetas}</div>`
    : `<p class="vacio">${todo ? "No hay horas agendadas desde hoy." : "No hay horas agendadas en esta semana."}</p>`;

  const opcionesServicio = servicios
    .map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`)
    .join("");

  const semana = todo
    ? ""
    : `<div class="semana">
         <a class="btn-circulo" href="/agenda?semana=${anterior}" aria-label="Semana anterior">${ICONO.anterior}</a>
         <span>${escapeHtml(rangoSemana(lunes, domingo))}</span>
         <a class="btn-circulo" href="/agenda?semana=${siguiente}" aria-label="Semana siguiente">${ICONO.siguiente}</a>
         <a class="btn-hoy" href="/agenda">Hoy</a>
       </div>`;

  const cuerpoReservas = `
       <p style="margin:0 0 16px"><a class="btn-pill btn-primario-admin" href="/agenda?accion=nueva-hora">Agregar hora</a></p>
       <div class="stats">
         ${tarjetaEstadistica("Hoy", resumen.hoy, resumen.hoy === 0 ? "Día libre" : horas(resumen.hoy))}
         ${tarjetaEstadistica("Próximos 7 días", resumen.proximos7, `Esta semana: ${resumen.semana}`)}
         ${tarjetaEstadistica("Horas activas", resumen.activas, "Desde hoy en adelante")}
         ${tarjetaEstadistica("Recordatorios por enviar", resumen.pendientes, "Revisa la columna Recordatorio")}
       </div>

       <div class="barra">
         <div class="segmento">
           <a href="/agenda?vista=todo" class="${todo ? "activo" : ""}">Próximos ${reservas.length}</a>
           <a href="/agenda" class="${todo ? "" : "activo"}">Por semana</a>
         </div>
         ${semana}
         <label class="buscador">${ICONO.buscar}
           <input type="search" id="buscar" placeholder="Buscar nombre, teléfono o correo" autocomplete="off">
         </label>
         <select class="filtro" id="servicio" aria-label="Filtrar por servicio">
           <option value="">Todos los servicios</option>
           ${opcionesServicio}
         </select>
         <select class="filtro" id="estado" aria-label="Filtrar por estado">
           <option value="">Todas las horas</option>
           <option value="activa">Solo activas</option>
           <option value="anulada">Solo anuladas</option>
         </select>
       </div>

       <div class="card">${contenido}</div>`;

  return paginaAdmin({
    pestana: "reservas",
    titulo: "Horas agendadas",
    subtitulo: fechaLarga(hoy),
    cuerpo: cuerpoReservas,
  });
}

// Página común del panel: encabezado, pestañas, contenido, modal de confirmación y scripts.
function paginaAdmin({ pestana, titulo, subtitulo, cuerpo }) {
  return pagina(
    "Agenda · Diego",
    `<header>
       <div class="marca"><span class="logo">${ICONO.logo}</span> Diego Seguel · Agenda</div>
       <form method="POST" action="/agenda/salir"><button type="submit">Cerrar sesión</button></form>
     </header>
     <main>
       <nav class="pestanas" aria-label="Secciones del panel">
         <a href="/agenda" class="${pestana === "reservas" ? "activo" : ""}">Reservas</a>
         <a href="/agenda?tab=servicios" class="${pestana === "servicios" ? "activo" : ""}">Servicios</a>
         <a href="/agenda?tab=clientes" class="${pestana === "clientes" ? "activo" : ""}">Clientes</a>
       </nav>
       <h1 class="titulo">${escapeHtml(titulo)}</h1>
       <p class="subtitulo">${escapeHtml(subtitulo)}</p>
       ${cuerpo}
     </main>

     <dialog id="modalConfirmar" class="confirmar" aria-labelledby="tituloConfirmar">
       <form method="dialog">
         <button type="submit" value="cancelar" class="confirmar-x" aria-label="Cerrar">×</button>
         <h2 id="tituloConfirmar">¿Estás seguro de continuar?</h2>
         <p id="textoConfirmar"></p>
         <dl id="detalleConfirmar" class="detalle-confirmar"></dl>
         <div class="acciones">
           <button type="submit" value="cancelar" id="botonCancelar" style="background:#fff;color:#1f2421;border:1.5px solid #dce4d7">Cancelar</button>
           <button type="submit" value="aceptar" id="botonAceptar" style="background:#c0392b;color:#ffffff">Aceptar</button>
         </div>
       </form>
     </dialog>
     <style>
       .confirmar.vista-correo { font-family: Arial, Helvetica, sans-serif; color: #1f2421; text-align: left; }
       .confirmar.vista-correo h2 { font-family: Arial, Helvetica, sans-serif; font-size: 22px; margin: 0 0 12px; color: #1f2421; }
       .confirmar.vista-correo #textoConfirmar { color: #626661; line-height: 1.6; margin: 0 0 16px; font-size: 15px; }
       .detalle-confirmar { display: none; }
       .confirmar.vista-correo .detalle-confirmar { display: grid; grid-template-columns: 110px minmax(0, 1fr); gap: 0; margin: 0 0 22px; padding-top: 6px; border-top: 1px solid #e5e5e5; }
       .detalle-confirmar dt, .detalle-confirmar dd { margin: 0; padding: 10px 0; font-size: 15px; }
       .detalle-confirmar dt { color: #626661; font-size: 14px; }
       .detalle-confirmar dd { font-weight: bold; color: #1f2421; }
       .confirmar { position: relative; }
       .confirmar-x { position: absolute; top: 12px; right: 14px; width: 36px; height: 36px; border-radius: 50%; border: none; background: transparent; font-size: 1.6rem; line-height: 1; color: #1f2421; cursor: pointer; }
       .confirmar-x:hover { background: #eef1e6; }
       .confirmar { position: fixed; inset: 0; margin: auto; height: fit-content; width: min(760px, calc(100% - 24px)); max-width: none; max-height: calc(100vh - 32px); overflow: hidden; border: none; border-radius: 20px; padding: 26px 26px 22px; box-shadow: 0 16px 40px rgba(31,36,33,0.22); background: #ffffff; }
       .confirmar::backdrop { background: rgba(31,36,33,0.55); backdrop-filter: blur(3px); }
       .confirmar.vista-correo h2 { font-size: 20px; padding-right: 36px; }
       .confirmar.vista-correo #textoConfirmar { font-size: 14px; margin: 0 0 12px; }
       .confirmar.vista-correo .detalle-confirmar { margin: 0 0 18px; }
       .confirmar.vista-correo .detalle-confirmar dt, .confirmar.vista-correo .detalle-confirmar dd { padding: 7px 0; font-size: 14px; }
       .detalle-confirmar dd { min-width: 0; white-space: nowrap; }
       .detalle-confirmar dt { white-space: nowrap; }
       @media (max-width: 640px) {
         .confirmar { width: calc(100% - 12px); max-width: none; padding: 20px 14px 18px; }
         .confirmar.vista-correo .detalle-confirmar { grid-template-columns: 82px minmax(0, 1fr); }
         .confirmar.vista-correo .detalle-confirmar dt, .confirmar.vista-correo .detalle-confirmar dd { font-size: 13px; }
       }
       .confirmar .acciones { display: flex; gap: 10px; justify-content: flex-end; align-items: center; }
       .confirmar .acciones > * { height: 46px; display: inline-flex; align-items: center; justify-content: center; border-radius: 999px; font: inherit; font-weight: bold; padding: 0 22px; border: none; cursor: pointer; text-decoration: none; }
       .confirmar .acciones > button:disabled { opacity: 0.5; cursor: not-allowed; }
       .detalle-confirmar .con-editar { display: flex; align-items: center; }
       .oficina-input { flex: 1; min-width: 0; padding: 6px 10px; border: 1.5px solid #dce4d7; border-radius: 10px; font: inherit; font-size: 14px; font-weight: 400; }
       .editar-oficina { display: inline-flex; align-items: center; margin-left: auto; border: none; cursor: pointer; font: inherit; padding: 4px 12px; border-radius: 999px; background: #eef1e6; color: #2e4736; font-size: 13px; font-weight: bold; text-decoration: none; }
       .editar-oficina:hover { background: #dce4d7; }
     </style>
     <script>
       (function () {
         var modal = document.getElementById("modalConfirmar");
         var titulo = document.getElementById("tituloConfirmar");
         var texto = document.getElementById("textoConfirmar");
         var botonAceptar = document.getElementById("botonAceptar");
         var formPendiente = null;

         document.querySelectorAll("form.form-confirmar").forEach(function (f) {
           f.addEventListener("submit", function (e) {
             e.preventDefault();
             formPendiente = f;
             titulo.textContent = f.dataset.titulo;
             texto.textContent = f.dataset.texto;
             botonAceptar.textContent = f.dataset.boton;
             botonAceptar.disabled = f.dataset.bloqueado === "1";
             modal.classList.toggle("vista-correo", (f.dataset.detalles || "[]") !== "[]");
             var detalle = document.getElementById("detalleConfirmar");
             detalle.replaceChildren();
             var items = [];
             try { items = JSON.parse(f.dataset.detalles || "[]"); } catch (err) { items = []; }
             items.forEach(function (it) {
               var dt = document.createElement("dt");
               dt.textContent = it.etiqueta;
               var dd = document.createElement("dd");
               dd.textContent = it.valor;
               if (it.etiqueta === "Oficina" && f.dataset.editar) {
                 dd.classList.add("con-editar");
                 var boton = document.createElement("button");
                 boton.type = "button";
                 boton.textContent = "Editar";
                 boton.className = "editar-oficina";
                 boton.addEventListener("click", function () {
                   var actual = it.valor.indexOf("Sin oficina") === 0 ? "" : it.valor;
                   var campo = document.createElement("input");
                   campo.type = "text";
                   campo.maxLength = 80;
                   campo.placeholder = "Ej: Oficina 302, Torre B";
                   campo.value = actual;
                   campo.className = "oficina-input";
                   var guardar = document.createElement("button");
                   guardar.type = "button";
                   guardar.textContent = "Guardar";
                   guardar.className = "editar-oficina";
                   guardar.addEventListener("click", function () {
                     var valor = campo.value.replace(/\\s+/g, " ").trim();
                     if (!valor) { campo.focus(); return; }
                     var datos = new FormData();
                     datos.append("id", f.querySelector("input[name=id]").value);
                     datos.append("oficina", valor);
                     datos.append("volver", f.querySelector("input[name=volver]").value);
                     guardar.disabled = true;
                     fetch("/agenda/oficina", { method: "POST", body: datos, credentials: "same-origin" })
                       .then(function (res) {
                         if (!res.ok) throw new Error("no guardado");
                         it.valor = valor;
                         var lista = JSON.parse(f.dataset.detalles || "[]");
                         lista.forEach(function (x) { if (x.etiqueta === "Oficina") x.valor = valor; });
                         f.dataset.detalles = JSON.stringify(lista);
                         f.dataset.bloqueado = "0";
                         botonAceptar.disabled = false;
                         dd.replaceChildren(document.createTextNode(valor + " "), boton);
                       })
                       .catch(function () {
                         guardar.disabled = false;
                         guardar.textContent = "Reintentar";
                       });
                   });
                   dd.replaceChildren(campo, guardar);
                   campo.focus();
                 });
                 dd.append(" ", boton);
               }
               detalle.append(dt, dd);
             });
             document.body.style.overflow = "hidden";
             modal.showModal();
           });
         });
         modal.addEventListener("close", function () {
           if (modal.returnValue === "aceptar" && formPendiente) formPendiente.submit();
           formPendiente = null;
           document.body.style.overflow = "";
         });

         var buscar = document.getElementById("buscar");
         var servicio = document.getElementById("servicio");
         var estado = document.getElementById("estado");
         if (buscar && servicio && estado) {
           var filtrar = function () {
             var q = buscar.value.trim().toLowerCase();
             var s = servicio.value;
             var e = estado.value;
             document.querySelectorAll("[data-item]").forEach(function (el) {
               var coincide = (!q || el.dataset.buscar.indexOf(q) !== -1) && (!s || el.dataset.servicio === s) && (!e || el.dataset.estado === e);
               el.hidden = !coincide;
             });
             document.querySelectorAll("[data-dia]").forEach(function (g) {
               g.hidden = !g.querySelector("[data-item]:not([hidden])");
             });
           };
           buscar.addEventListener("input", filtrar);
           servicio.addEventListener("change", filtrar);
           estado.addEventListener("change", filtrar);
         }
       })();
     </script>`
  );
}

// ---------- Servicios ----------

const CATEGORIA_TEXTO = { masajes: "Masaje", terapias: "Terapia complementaria" };
const VALORES_NUEVOS = { nombre: "", categoria: "masajes", duracion: "45", precio: "", orden: "0", descripcion: "", icono: "" };

function valoresDesde(s) {
  return {
    nombre: s.nombre,
    categoria: s.categoria,
    duracion: String(s.duracion_minutos),
    precio: s.precio === null ? "" : String(s.precio),
    orden: String(s.orden),
    descripcion: s.descripcion,
    icono: s.icono ?? "",
    tieneImagen: Boolean(s.imagen_tipo),
  };
}

function filaServicio(s) {
  const eliminar = formConfirmar({
    accion: "/agenda/servicios/eliminar",
    id: s.id,
    volver: "/agenda?tab=servicios",
    titulo: "¿Eliminar servicio?",
    texto: `Se eliminará «${s.nombre}» del sitio y de las opciones al reservar. Las reservas ya hechas no cambian.`,
    boton: "Eliminar",
    etiqueta: "Eliminar",
    clase: "btn-peligro",
  });
  return `<tr>
    <td><div class="cliente">${escapeHtml(s.nombre)}</div></td>
    <td><span class="chip-servicio">${escapeHtml(CATEGORIA_TEXTO[s.categoria] ?? s.categoria)}</span></td>
    <td>${Number(s.duracion_minutos)} min</td>
    <td>${escapeHtml(formatearPrecio(s.precio))}</td>
    <td><div class="acciones">
      <a class="btn-pill" href="/agenda?tab=servicios&accion=editar&id=${Number(s.id)}">Editar</a>
      ${eliminar}
    </div></td>
  </tr>`;
}

function paginaListaServicios(servicios) {
  const contenido = servicios.length
    ? `<div class="scroll"><table>
         <thead><tr><th>Nombre</th><th>Categoría</th><th>Duración</th><th>Precio</th><th style="text-align:right">Acciones</th></tr></thead>
         <tbody>${servicios.map(filaServicio).join("")}</tbody>
       </table></div>`
    : `<p class="vacio">Aún no hay servicios. Agrega el primero.</p>`;

  return paginaAdmin({
    pestana: "servicios",
    titulo: "Servicios",
    subtitulo: "Lo que ven los clientes en el sitio y las opciones al reservar.",
    cuerpo: `<div class="barra">
               <a class="btn-pill btn-primario-admin" href="/agenda?tab=servicios&accion=nuevo">Agregar servicio</a>
             </div>
             <div class="card">${contenido}</div>`,
  });
}

function paginaFormServicio({ id = null, valores, errores = [], ocupados = {} }) {
  const v = valores;
  const bloqueErrores = errores.length
    ? `<div class="errores">${errores.map((e) => `<p>${escapeHtml(e)}</p>`).join("")}</div>`
    : "";
  const opcionesCategoria = CATEGORIAS
    .map((c) => `<option value="${c}" ${v.categoria === c ? "selected" : ""}>${escapeHtml(CATEGORIA_TEXTO[c])}</option>`)
    .join("");

  return paginaAdmin({
    pestana: "servicios",
    titulo: id ? "Editar servicio" : "Nuevo servicio",
    subtitulo: "Los cambios se ven en el sitio al publicarse.",
    cuerpo: `<div class="card form-servicio">
        <a class="btn-pill" href="/agenda?tab=servicios" style="margin-bottom:16px">← Volver a servicios</a>
        ${bloqueErrores}
        <form method="POST" action="/agenda/servicios/guardar" class="form-grid" enctype="multipart/form-data">
          ${id ? `<input type="hidden" name="id" value="${Number(id)}">` : ""}
          <label class="campo-form">Nombre
            <input name="nombre" required maxlength="80" value="${escapeHtml(v.nombre)}">
          </label>
          <label class="campo-form">Categoría
            <select name="categoria">${opcionesCategoria}</select>
          </label>
          <label class="campo-form">Duración (minutos)
            <input type="number" name="duracion" min="15" max="240" required value="${escapeHtml(v.duracion)}">
          </label>
          <label class="campo-form">Precio en pesos (vacío = Por definir)
            <input type="number" name="precio" min="0" step="1" value="${escapeHtml(v.precio)}">
          </label>
          <fieldset class="campo-form ancho iconos-fieldset">
            <legend>Ícono del servicio</legend>
            <div class="iconos-grilla">
              ${ICONOS.map((i) => {
                const enUso = ocupados[i.clave] !== undefined && v.icono !== i.clave;
                const etiqueta = enUso ? `En uso: ${escapeHtml(ocupados[i.clave])}` : escapeHtml(i.nombre);
                return `<label class="icono-opcion${enUso ? " ocupado" : ""}" title="${escapeHtml(i.nombre)}">
                <input type="radio" name="icono" value="${i.clave}" required ${v.icono === i.clave ? "checked" : ""} ${enUso ? "disabled" : ""}>
                <span class="icono-caja">${svgIcono(i.clave)}</span>
                <span>${etiqueta}</span>
              </label>`;
              }).join("")}
            </div>
          </fieldset>
          <fieldset class="campo-form ancho">
            <legend>Imagen del servicio</legend>
            ${v.tieneImagen && id ? `<div style="display:flex;align-items:center;gap:14px;margin-bottom:10px"><img src="/servicios/imagen/${Number(id)}" alt="Imagen actual" style="width:120px;height:90px;object-fit:cover;border-radius:12px"><label><input type="checkbox" name="quitar_imagen" value="on"> Quitar imagen actual</label></div>` : ""}
            <div id="zona-imagen" class="zona-imagen">
              <input type="file" id="input-imagen" name="imagen" accept="image/jpeg,image/png,image/webp">
              <span id="nombre-imagen">Arrastra una imagen aquí o elige un archivo</span>
            </div>
            <small>JPG, PNG o WebP, máximo 400 KB. Sin imagen, el servicio usa la foto del sitio o solo su ícono.</small>
            <script>
              (function () {
                var zona = document.getElementById("zona-imagen");
                var input = document.getElementById("input-imagen");
                var nombre = document.getElementById("nombre-imagen");
                if (!zona || !input) return;
                function mostrar() {
                  nombre.textContent = input.files && input.files.length ? input.files[0].name : "Arrastra una imagen aquí o elige un archivo";
                }
                input.addEventListener("change", mostrar);
                ["dragenter", "dragover"].forEach(function (t) {
                  zona.addEventListener(t, function (e) { e.preventDefault(); zona.classList.add("arrastrando"); });
                });
                ["dragleave", "drop"].forEach(function (t) {
                  zona.addEventListener(t, function (e) { e.preventDefault(); zona.classList.remove("arrastrando"); });
                });
                zona.addEventListener("drop", function (e) {
                  if (e.dataTransfer && e.dataTransfer.files.length) {
                    input.files = e.dataTransfer.files;
                    mostrar();
                  }
                });
              })();
            </script>
          </fieldset>
          <label class="campo-form ancho">Descripción
            <textarea name="descripcion" rows="5" maxlength="1000">${escapeHtml(v.descripcion)}</textarea>
          </label>
          <div class="acciones-form">
            <a class="btn-pill" href="/agenda?tab=servicios">Volver</a>
            <button type="submit" class="btn-pill btn-primario-admin">Guardar</button>
          </div>
        </form>
      </div>`,
  });
}

// Contadores del resumen superior. Solo cuentan horas activas desde hoy en adelante.
async function resumenAgenda(env, hoy, lunes, domingo) {
  const fila = await env.DB
    .prepare(
      "SELECT " +
      "SUM(CASE WHEN fecha = ? THEN 1 ELSE 0 END) AS hoy, " +
      "SUM(CASE WHEN fecha > ? AND fecha <= ? THEN 1 ELSE 0 END) AS proximos7, " +
      "SUM(CASE WHEN fecha BETWEEN ? AND ? THEN 1 ELSE 0 END) AS semana, " +
      "COUNT(*) AS activas, " +
      "SUM(CASE WHEN recordatorio_enviado = 0 THEN 1 ELSE 0 END) AS pendientes " +
      "FROM reservas WHERE estado = 'activa' AND fecha >= ?"
    )
    .bind(hoy, hoy, sumarDias(hoy, 7), lunes, domingo, hoy)
    .first();
  return {
    hoy: Number(fila?.hoy ?? 0),
    proximos7: Number(fila?.proximos7 ?? 0),
    semana: Number(fila?.semana ?? 0),
    activas: Number(fila?.activas ?? 0),
    pendientes: Number(fila?.pendientes ?? 0),
  };
}

const COLUMNAS_RESERVA =
  "id, fecha, hora, nombre, telefono, email, servicio, recordatorio_enviado, token, oficina, confirmada_en, precio, estado";

async function listarDesdeHoy(env, desde) {
  const { results } = await env.DB
    .prepare(`SELECT ${COLUMNAS_RESERVA} FROM reservas WHERE fecha >= ? ORDER BY fecha, hora LIMIT 500`)
    .bind(desde)
    .all();
  return results;
}

async function listarSemana(env, lunes, domingo) {
  const { results } = await env.DB
    .prepare(`SELECT ${COLUMNAS_RESERVA} FROM reservas WHERE fecha BETWEEN ? AND ? ORDER BY fecha, hora`)
    .bind(lunes, domingo)
    .all();
  return results;
}

// Envía el recordatorio ahora y, si sale bien, lo marca como enviado.
async function enviarRecordatorioManual(env, id) {
  const reserva = await env.DB
    .prepare(`SELECT ${COLUMNAS_RESERVA} FROM reservas WHERE id = ? AND estado = 'activa'`)
    .bind(id)
    .first();
  if (!reserva?.email || !reserva.oficina) return;

  const link = reserva.token ? enlaceConfirmar(env, reserva.token) : null;
  try {
    const enviado = await enviarCorreo(
      env,
      reserva.email,
      "Recordatorio de tu sesión",
      textoRecordatorio(reserva, link),
      htmlRecordatorio(reserva, link)
    );
    if (enviado) {
      await env.DB.prepare("UPDATE reservas SET recordatorio_enviado = 1 WHERE id = ?").bind(id).run();
    }
  } catch (err) {
    console.error("No se pudo enviar el recordatorio", err);
  }
}

export async function rutaAdmin(request, env, url) {
  const metodo = request.method;
  const ruta = url.pathname;

  if (ruta === "/agenda/clientes/respaldo.csv" && metodo === "GET") {
    if (!(await haySesion(request, env))) return redirigir("/agenda");
    const filas = await obtenerPorEliminar(env);
    return new Response(csvRespaldo(filas), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": "attachment; filename=\"respaldo-clientes-antes-de-eliminar.csv\"",
        "Cache-Control": "no-store",
      },
    });
  }

  if (ruta === "/agenda/clientes/eliminar" && metodo === "POST") {
    if (!(await haySesion(request, env))) return redirigir("/agenda");
    const form = await request.formData();
    if (form.get("respaldo") !== "on" || form.get("confirmo") !== "on") {
      return redirigir("/agenda?tab=clientes&error=confirmacion");
    }
    const eliminados = await eliminarPorEliminar(env);
    return redirigir("/agenda?tab=clientes&eliminados=" + eliminados);
  }

  if (ruta === "/agenda/clientes.csv" && metodo === "GET") {
    if (!(await haySesion(request, env))) return redirigir("/agenda");
    const filas = await obtenerClientes(env);
    return new Response(csvClientes(filas), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": "attachment; filename=\"clientes-diego-seguel.csv\"",
        "Cache-Control": "no-store",
      },
    });
  }

  if (ruta === "/agenda" && metodo === "GET") {
    if (!(await haySesion(request, env))) return respuestaHtml(paginaLogin());

    if (url.searchParams.get("tab") === "clientes") {
      const filas = await obtenerClientes(env);
      return respuestaHtml(
        paginaAdmin({
          pestana: "clientes",
          titulo: "Clientes",
          subtitulo: "Quiénes reservaron, qué servicio contrataron y cuál se pide más. Se descarga en Excel.",
          cuerpo:
            bloqueEliminacion(await obtenerPorEliminar(env), {
              eliminados: url.searchParams.has("eliminados") ? Number(url.searchParams.get("eliminados")) : undefined,
              error: url.searchParams.get("error") ?? undefined,
            }) + cuerpoClientes(filas, Number(url.searchParams.get("pagina")) || 1),
        })
      );
    }

    if (url.searchParams.get("accion") === "nueva-hora") {
      return respuestaHtml(paginaFormHora({ valores: VALORES_HORA_VACIOS, servicios: await listarServicios(env) }));
    }

    if (url.searchParams.get("tab") === "servicios") {
      const accion = url.searchParams.get("accion");
      if (accion === "nuevo") return respuestaHtml(paginaFormServicio({ valores: VALORES_NUEVOS, ocupados: await iconosOcupados(env) }));
      if (accion === "editar") {
        const servicio = await obtenerServicio(env, Number(url.searchParams.get("id")));
        if (!servicio) return redirigir("/agenda?tab=servicios");
        return respuestaHtml(paginaFormServicio({ id: servicio.id, valores: valoresDesde(servicio), ocupados: await iconosOcupados(env, servicio.id) }));
      }
      return respuestaHtml(paginaListaServicios(await listarServicios(env)));
    }

    const hoy = hoyEnChile();
    const pedida = url.searchParams.get("semana");
    const base = pedida && FECHA_VALIDA.test(pedida) ? pedida : hoy;
    const lunes = lunesDe(base);
    const domingo = sumarDias(lunes, 6);
    const resumen = await resumenAgenda(env, hoy, lunes, domingo);

    if (url.searchParams.get("vista") === "todo") {
      const reservas = await listarDesdeHoy(env, hoy);
      return respuestaHtml(paginaPanel(reservas, { lunes, todo: true, hoy, resumen }));
    }

    const reservas = await listarSemana(env, lunes, domingo);
    return respuestaHtml(paginaPanel(reservas, { lunes, hoy, resumen }));
  }

  if (ruta === "/agenda/horas/disponibles" && metodo === "GET") {
    if (!(await haySesion(request, env))) return respuestaJson({ error: "Sesión expirada" }, 401);
    const fecha = url.searchParams.get("fecha") ?? "";
    if (!esFechaValida(fecha)) return respuestaJson({ horas: [], mensaje: "Elige una fecha válida." }, 400);
    const horas = await horasLibres(env, fecha);
    let mensaje = "";
    if (horasDelDia(fecha).length === 0) mensaje = "Ese día no atendemos.";
    else if (horas.length === 0) mensaje = "No quedan horas libres ese día.";
    return respuestaJson({ horas, mensaje });
  }

  if (ruta === "/agenda/horas/nueva" && metodo === "POST") {
    if (!(await haySesion(request, env))) return redirigir("/agenda");
    const form = await request.formData();
    const digitosTelefono = String(form.get("telefono_digitos") ?? "").replace(/\D/g, "").slice(0, 8);
    const valores = {
      fecha: String(form.get("fecha") ?? ""),
      hora: String(form.get("hora") ?? ""),
      servicio: String(form.get("servicio") ?? ""),
      nombre: String(form.get("nombre") ?? ""),
      telefono: digitosTelefono ? "+569" + digitosTelefono : "",
      telefonoDigitos: formatearDigitos(digitosTelefono),
      email: String(form.get("email") ?? "").trim(),
    };
    const { status, cuerpo } = await guardarReserva(env, valores, { sinAnticipo: true, omitirPolitica: true });
    const servicios = await listarServicios(env);
    if (status === 201) {
      return respuestaHtml(
        paginaFormHora({
          valores: VALORES_HORA_VACIOS,
          servicios,
          mensaje: `Se agendó el ${formatearFecha(valores.fecha)} a las ${valores.hora} hrs.`,
        })
      );
    }
    const errores = cuerpo.detalles ?? [cuerpo.error];
    return respuestaHtml(paginaFormHora({ valores, servicios, errores, horas: await horasLibres(env, valores.fecha) }), status);
  }

  if (ruta === "/agenda/servicios/guardar" && metodo === "POST") {
    if (!(await haySesion(request, env))) return redirigir("/agenda");
    const form = await request.formData();
    const idTexto = String(form.get("id") ?? "");
    const id = /^\d+$/.test(idTexto) ? Number(idTexto) : null;
    const valores = {
      nombre: String(form.get("nombre") ?? ""),
      categoria: String(form.get("categoria") ?? ""),
      duracion: String(form.get("duracion") ?? ""),
      precio: String(form.get("precio") ?? ""),
      orden: String(form.get("orden") ?? ""),
      icono: String(form.get("icono") ?? ""),
      descripcion: String(form.get("descripcion") ?? ""),
    };
    const { ok, errores, datos } = validarServicio(valores);
    if (!ok) return respuestaHtml(paginaFormServicio({ id, valores, errores, ocupados: await iconosOcupados(env, id) }), 400);
    if (datos.icono && (await iconosOcupados(env, id))[datos.icono] !== undefined) {
      const nombreUso = (await iconosOcupados(env, id))[datos.icono];
      return respuestaHtml(paginaFormServicio({ id, valores, errores: [`Ese ícono ya lo usa «${nombreUso}». Elige otro.`], ocupados: await iconosOcupados(env, id) }), 400);
    }
    const archivo = form.get("imagen");
    let imagen;
    if (archivo && typeof archivo !== "string" && archivo.size > 0) {
      const errorImagen = validarImagen(archivo);
      if (errorImagen) {
        const actual = id ? await obtenerServicio(env, id) : null;
        return respuestaHtml(paginaFormServicio({ id, valores: { ...valores, tieneImagen: Boolean(actual?.imagen_tipo) }, errores: [errorImagen], ocupados: await iconosOcupados(env, id) }), 400);
      }
      imagen = { bytes: await archivo.arrayBuffer(), tipo: archivo.type };
    } else if (form.get("quitar_imagen") === "on") {
      imagen = "quitar";
    }
    try {
      await guardarServicio(env, id, datos, imagen);
    } catch (err) {
      if (String(err?.message) === "NOMBRE_REPETIDO") {
        return respuestaHtml(paginaFormServicio({ id, valores, errores: ["Ya existe un servicio con ese nombre."], ocupados: await iconosOcupados(env, id) }), 400);
      }
      if (String(err?.message) === "ICONO_EN_USO") {
        return respuestaHtml(paginaFormServicio({ id, valores, errores: ["Ese ícono ya lo usa otro servicio. Elige otro."], ocupados: await iconosOcupados(env, id) }), 400);
      }
      throw err;
    }
    return redirigir("/agenda?tab=servicios");
  }

  if (ruta === "/agenda/servicios/eliminar" && metodo === "POST") {
    if (!(await haySesion(request, env))) return redirigir("/agenda");
    const form = await request.formData();
    const id = Number(form.get("id"));
    if (Number.isInteger(id) && id > 0) await eliminarServicio(env, id);
    return redirigir(volverSeguro(form.get("volver")));
  }

  if (ruta === "/agenda/login" && metodo === "POST") {
    if (!env.ADMIN_PASSWORD) return respuestaHtml(paginaLogin("La clave de administración no está configurada."), 500);
    const form = await request.formData();
    const clave = String(form.get("clave") ?? "");
    if (!compararSeguro(clave, env.ADMIN_PASSWORD)) {
      return respuestaHtml(paginaLogin("Clave incorrecta."), 401);
    }
    const sesion = await firmarSesion(env.ADMIN_PASSWORD);
    return redirigir(
      "/agenda",
      `${NOMBRE_COOKIE}=${sesion}; Path=/agenda; HttpOnly; Secure; SameSite=Strict; Max-Age=${DURACION_SESION_MS / 1000}`
    );
  }

  if (ruta === "/agenda/salir" && metodo === "POST") {
    return redirigir("/agenda", `${NOMBRE_COOKIE}=; Path=/agenda; HttpOnly; Secure; SameSite=Strict; Max-Age=0`);
  }

  if (ruta === "/agenda/anular" && metodo === "POST") {
    if (!(await haySesion(request, env))) return redirigir("/agenda");
    const form = await request.formData();
    const id = Number(form.get("id"));
    if (Number.isInteger(id) && id > 0) {
      const reserva = await env.DB
        .prepare("SELECT gcal_id FROM reservas WHERE id = ? AND estado = 'activa'")
        .bind(id)
        .first();
      await env.DB
        .prepare("UPDATE reservas SET estado = 'anulada', anulada_en = datetime('now') WHERE id = ? AND estado = 'activa'")
        .bind(id)
        .run();
      if (reserva) await borrarEventoCalendario(env, reserva.gcal_id);
    }
    return redirigir(volverSeguro(form.get("volver")));
  }

  if (ruta === "/agenda/oficina" && metodo === "GET") {
    if (!(await haySesion(request, env))) return redirigir("/agenda");
    const id = Number(url.searchParams.get("id"));
    const reserva = await env.DB
      .prepare(`SELECT ${COLUMNAS_RESERVA} FROM reservas WHERE id = ? AND estado = 'activa'`)
      .bind(id)
      .first();
    if (!reserva) return redirigir("/agenda");
    return respuestaHtml(paginaFormOficina({ reserva, volver: volverSeguro(url.searchParams.get("volver")) }));
  }

  if (ruta === "/agenda/oficina" && metodo === "POST") {
    if (!(await haySesion(request, env))) return redirigir("/agenda");
    const form = await request.formData();
    const id = Number(form.get("id"));
    const oficina = String(form.get("oficina") ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
    if (Number.isInteger(id) && id > 0 && oficina) {
      await env.DB.prepare("UPDATE reservas SET oficina = ? WHERE id = ? AND estado = 'activa'").bind(oficina, id).run();
    }
    return redirigir(volverSeguro(form.get("volver")));
  }

  if (ruta === "/agenda/recordar" && metodo === "POST") {
    if (!(await haySesion(request, env))) return redirigir("/agenda");
    const form = await request.formData();
    const id = Number(form.get("id"));
    if (Number.isInteger(id) && id > 0) await enviarRecordatorioManual(env, id);
    return redirigir(volverSeguro(form.get("volver")));
  }

  return null;
}

// ---- Agregar hora desde el panel (cliente que pidió por teléfono o WhatsApp) ----

// Deja solo los 8 dígitos del celular, con un espacio cada 4: "1234 5678".
function formatearDigitos(texto) {
  const d = String(texto ?? "").replace(/\D/g, "").slice(0, 8);
  return d.replace(/(\d{4})(\d{1,4})/, "$1 $2");
}

// Horas que todavía se pueden agregar para una fecha: las del horario de ese día menos las ya tomadas.
async function horasLibres(env, fecha) {
  if (!esFechaValida(fecha)) return [];
  const { results } = await env.DB
    .prepare("SELECT hora FROM reservas WHERE fecha = ? AND estado = 'activa'")
    .bind(fecha)
    .all();
  const ocupadas = results.map((fila) => fila.hora);
  return horasDelDia(fecha).filter((h) => !ocupadas.includes(h));
}

function paginaFormOficina({ reserva, volver }) {
  return paginaAdmin({
    pestana: "reservas",
    titulo: "Oficina de atención",
    subtitulo: `Se incluirá en el correo de recordatorio de ${formatearNombre(reserva.nombre)}.`,
    cuerpo: `<div class="card form-servicio">
        <p style="margin:0 0 16px;color:#626661">${escapeHtml(formatearNombre(reserva.nombre))} · ${escapeHtml(reserva.servicio)} · ${escapeHtml(formatearFechaConDia(reserva.fecha))} a las ${escapeHtml(reserva.hora)} hrs</p>
        <form method="POST" action="/agenda/oficina" class="form-grid">
          <input type="hidden" name="id" value="${Number(reserva.id)}">
          <input type="hidden" name="volver" value="${escapeHtml(volver)}">
          <label class="campo-form">Oficina
            <input name="oficina" required maxlength="80" placeholder="Ej: Oficina 302, Torre B" value="${escapeHtml(reserva.oficina ?? "")}">
          </label>
          <div style="grid-column:1/-1;display:flex;gap:12px;justify-content:flex-end">
            <a class="btn-pill" href="${escapeHtml(volver)}">Volver</a>
            <button type="submit" class="btn-pill btn-primario-admin">Guardar oficina</button>
          </div>
        </form>
      </div>`,
  });
}

function paginaFormHora({ valores, servicios, horas = [], errores = [], mensaje = "" }) {
  const tituloAviso = mensaje ? "Hora agregada" : "No se pudo agregar la hora";
  const textoAviso = mensaje
    ? `<p>${escapeHtml(mensaje)}</p>`
    : errores.map((e) => `<p>${escapeHtml(e)}</p>`).join("");
  // Mismo diseño de ventana que el sitio público (modal-aviso), centrada sobre el formulario.
  const dialogo = mensaje || errores.length
    ? `<dialog id="modal-hora" class="modal-hora">
        <button type="button" class="modal-hora-x" data-cerrar-hora aria-label="Cerrar">×</button>
        <h2>${tituloAviso}</h2>
        <div class="modal-hora-texto">${textoAviso}</div>
        <button type="button" class="modal-hora-cerrar" data-cerrar-hora>Entendido</button>
      </dialog>
      <style>
        .modal-hora { position: fixed; inset: 0; margin: auto; height: fit-content; z-index: 300; border: none; border-radius: 20px; padding: 28px 26px 24px; max-width: 380px; width: calc(100% - 40px); box-shadow: 0 12px 32px rgba(46,71,54,0.18); color: #1f2421; font-family: Georgia, 'Times New Roman', serif; background: #ffffff; }
        .modal-hora::backdrop { background: rgba(31,36,33,0.55); backdrop-filter: blur(3px); }
        .modal-hora h2 { margin: 0 0 10px; text-align: center; font-size: 1.5rem; color: #2f8f5b; }
        .modal-hora-texto { margin: 0 0 22px; text-align: center; color: #626661; line-height: 1.6; }
        .modal-hora-texto p { margin: 0 0 8px; }
        .modal-hora-x { position: absolute; top: 12px; right: 14px; width: 36px; height: 36px; border-radius: 50%; border: none; background: transparent; font-size: 1.6rem; line-height: 1; color: #1f2421; cursor: pointer; }
        .modal-hora-x:hover { background: #eef1e6; }
        .modal-hora-cerrar { width: 100%; border: none; border-radius: 999px; padding: 12px; background: #c86446; color: #ffffff; font: inherit; font-weight: bold; cursor: pointer; }
        .modal-hora-cerrar:hover { background: #2e4736; }
      </style>
      <script>
        (function () {
          var m = document.getElementById("modal-hora");
          m.showModal();
          m.querySelectorAll("[data-cerrar-hora]").forEach(function (b) {
            b.addEventListener("click", function () { m.close(); });
          });
        })();
      </script>`
    : "";
  const opcionesHora = horas.length
    ? horas.map((h) => `<option value="${h}" ${valores.hora === h ? "selected" : ""}>${h} hrs</option>`).join("")
    : `<option value="">${valores.fecha ? "Sin horas disponibles" : "Elige una fecha primero"}</option>`;
  const opcionesServicio = servicios
    .map((s) => `<option value="${escapeHtml(s.nombre)}" ${valores.servicio === s.nombre ? "selected" : ""}>${escapeHtml(s.nombre)}</option>`)
    .join("");
  const bloqueErrores = errores.length
    ? `<div class="errores">${errores.map((e) => `<p>${escapeHtml(e)}</p>`).join("")}</div>`
    : "";
  const bloqueMensaje = mensaje ? `<p class="mensaje-ok" style="margin:0 0 16px;font-weight:bold;color:#2f8f5b">${escapeHtml(mensaje)}</p>` : "";

  return paginaAdmin({
    pestana: "reservas",
    titulo: "Agregar hora",
    subtitulo: "Para clientes que pidieron la hora por teléfono o WhatsApp. Todos los campos son obligatorios.",
    cuerpo: `${dialogo}<div class="card form-servicio">
        <form method="POST" action="/agenda/horas/nueva" class="form-grid" novalidate>
          <label class="campo-form">Fecha
            <input type="date" id="fecha-input" name="fecha" required min="${hoyEnChile()}" value="${escapeHtml(valores.fecha)}">
          </label>
          <label class="campo-form">Hora
            <select id="hora-select" name="hora" required>${opcionesHora}</select>
            <small id="hora-aviso" style="color:#626661"></small>
          </label>
          <label class="campo-form">Servicio
            <select name="servicio" required><option value="">Selecciona un servicio</option>${opcionesServicio}</select>
          </label>
          <label class="campo-form">Nombre y apellido
            <input id="nombre-input" name="nombre" required minlength="2" maxlength="30" autocomplete="off" pattern="[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+( [A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+)*" title="Solo letras y espacios" value="${escapeHtml(valores.nombre)}">
          </label>
          <label class="campo-form">Teléfono
            <div style="display:flex;align-items:stretch">
              <span style="display:flex;align-items:center;padding:0 12px;border:1px solid #dce4d7;border-right:none;border-radius:10px 0 0 10px;background:#f7f5f0;color:#1f2421">+569</span>
              <input id="telefono-digitos" name="telefono_digitos" required inputmode="numeric" maxlength="9" autocomplete="off" placeholder="3456 7890" value="${escapeHtml(valores.telefonoDigitos)}" style="flex:1;min-width:0;border-radius:0 10px 10px 0">
            </div>
            <small id="telefono-aviso" style="color:#b0553a"></small>
          </label>
          <label class="campo-form">Correo
            <input type="email" name="email" required maxlength="254" placeholder="cliente@correo.com" autocomplete="off" pattern="[A-Za-z0-9][A-Za-z0-9_%+\\-]*(\\.[A-Za-z0-9_%+\\-]+)*@[A-Za-z0-9]([A-Za-z0-9\\-]*[A-Za-z0-9])?(\\.[A-Za-z0-9]([A-Za-z0-9\\-]*[A-Za-z0-9])?)*\\.[A-Za-z]{2,}" title="Escribe un correo válido, por ejemplo cliente@correo.com" value="${escapeHtml(valores.email)}">
          </label>
          <div style="grid-column:1/-1;display:flex;gap:12px;justify-content:flex-end">
            <a class="btn-pill" href="/agenda">Volver</a>
            <button type="submit" class="btn-pill btn-primario-admin">Agregar hora</button>
          </div>
        </form>
        <script>
        (function () {
          function configurarObligatorios(form) {
            var revisores = [];
            var anclaDe = function (campo) {
              if (campo.type === "checkbox") return campo.closest("label") || campo;
              return campo.closest(".telefono-grupo") || campo;
            };
            var textoDe = function (campo) {
              return campo.type === "checkbox" ? "Debes aceptar la Política de Privacidad para agendar." : campo.name === "nombre" ? "Agrega un nombre y apellido." : campo.name === "telefono" || campo.name === "telefono_digitos" ? "Agrega un teléfono válido." : campo.name === "email" ? "Agrega un correo electrónico." : campo.name === "servicio" ? "Selecciona un servicio." : campo.name === "hora" ? "Selecciona un horario." : "Este campo es obligatorio.";
            };
            var mensajeDe = function (campo) {
              var ancla = anclaDe(campo);
              var msg = ancla.nextElementSibling;
              if (!msg || !msg.classList.contains("campo-error")) {
                msg = document.createElement("small");
                msg.className = "campo-error";
                msg.style.cssText = "display:none;text-align:right;color:#b0553a;font-size:0.85rem;font-weight:500;margin-top:4px";
      msg.textContent = textoDe(campo);
                ancla.insertAdjacentElement("afterend", msg);
              }
              return msg;
            };
            var vacio = function (campo) {
              return campo.type === "checkbox" ? !campo.checked : campo.value.trim() === "";
            };
            form.querySelectorAll("[required]").forEach(function (campo) {
              var revisar = function () { mensajeDe(campo).style.display = vacio(campo) ? "block" : "none"; };
              revisores.push(revisar);
              campo.addEventListener("blur", revisar);
              campo.addEventListener("change", revisar);
              campo.addEventListener("input", function () {
                if (campo.type !== "checkbox" && !vacio(campo)) revisar();
              });
            });
            // Muestra el mensaje en todos los obligatorios vacíos y enfoca el primero.
            return function revisarTodos() {
              revisores.forEach(function (r) { r(); });
              var primero = Array.prototype.find.call(form.querySelectorAll("[required]"), function (c) { return vacio(c); });
              if (primero) primero.focus();
              return Boolean(primero);
            };
          }

          var formHora = document.querySelector("form.form-grid");
          var revisarObligatorios = configurarObligatorios(formHora);
          formHora.addEventListener("submit", function (e) {
            if (!formHora.checkValidity()) {
              e.preventDefault();
              if (!revisarObligatorios()) formHora.reportValidity();
            }
          });
          var fecha = document.getElementById("fecha-input");
          var hora = document.getElementById("hora-select");
          var aviso = document.getElementById("hora-aviso");
          fecha.addEventListener("change", function () {
            hora.innerHTML = "";
            aviso.textContent = "";
            if (!fecha.value) { hora.add(new Option("Elige una fecha primero", "")); return; }
            hora.add(new Option("Cargando...", ""));
            fetch("/agenda/horas/disponibles?fecha=" + encodeURIComponent(fecha.value), { credentials: "same-origin" })
              .then(function (r) { return r.json(); })
              .then(function (d) {
                hora.innerHTML = "";
                if (!d.horas || !d.horas.length) {
                  hora.add(new Option("Sin horas disponibles", ""));
                  aviso.textContent = d.mensaje || "No hay horas disponibles ese día.";
                  return;
                }
                d.horas.forEach(function (h) { hora.add(new Option(h + " hrs", h)); });
              })
              .catch(function () { hora.innerHTML = ""; hora.add(new Option("No se pudo cargar", "")); });
          });
          var nombre = document.getElementById("nombre-input");
          // Mientras escribe: solo letras y espacios, primera letra de cada palabra en mayúscula.
          nombre.addEventListener("input", function () {
            var pos = nombre.selectionStart;
            var antes = nombre.value.length;
            var limpio = nombre.value
              .replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ ]/g, "")
              .slice(0, 30)
              .toLocaleLowerCase("es-CL")
              .replace(/(^|\\s)(\\S)/gu, function (_, espacio, letra) { return espacio + letra.toLocaleUpperCase("es-CL"); });
            nombre.value = limpio;
            var quitados = antes - limpio.length;
            nombre.setSelectionRange(Math.max(0, pos - quitados), Math.max(0, pos - quitados));
          });
          // Al salir del campo: espacios ordenados y formato final.
          nombre.addEventListener("blur", function () {
            nombre.value = nombre.value
              .trim()
              .replace(/\\s+/g, " ")
              .toLocaleLowerCase("es-CL")
              .replace(/(^|\\s)(\\S)/gu, function (_, espacio, letra) { return espacio + letra.toLocaleUpperCase("es-CL"); });
          });
          var tel = document.getElementById("telefono-digitos");
          var telAviso = document.getElementById("telefono-aviso");
          tel.addEventListener("input", function () {
            var d = tel.value.replace(/\\D/g, "");
            var bloqueado = /^[12]/.test(d);
            if (bloqueado) d = d.slice(1);
            d = d.slice(0, 8);
            tel.value = d.replace(/(\\d{4})(\\d{1,4})/, "$1 $2");
            telAviso.textContent = bloqueado ? "Solo números; el celular no puede empezar con 1 ni 2." : "";
          });
        })();
        </script>
      </div>`,
  });
}

const VALORES_HORA_VACIOS = { fecha: "", hora: "", servicio: "", nombre: "", telefonoDigitos: "", email: "" };
