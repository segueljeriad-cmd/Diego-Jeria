// Página de administración para Diego: ver las horas tomadas, enviar recordatorios y anular reservas.
// Acceso con una clave guardada como secreto (ADMIN_PASSWORD) y sesión firmada con HMAC.
import { escapeHtml, formatearFecha, textoRecordatorio, htmlRecordatorio } from "./correos.js";
import { hoyEnChile, enviarCorreo } from "./recordatorios.js";
import { enlaceAnular } from "./anular.js";
import { borrarEventoCalendario } from "./calendario.js";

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
  return typeof valor === "string" && /^\/admin(\?[a-z=0-9-]*)?$/.test(valor) ? valor : "/admin";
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
  body { margin: 0; font-family: Arial, Helvetica, sans-serif; background: #fbf8f4; color: #2d2a32; }
  header { background: #1f1b26; color: #fff; padding: 14px 24px; display: flex; justify-content: space-between; align-items: center; gap: 12px; }
  .marca { display: flex; align-items: center; gap: 10px; font-weight: bold; font-size: 16px; }
  .logo { width: 28px; height: 28px; border-radius: 8px; background: #7c5cbf; display: grid; place-items: center; }
  header button { background: #fff; color: #1f1b26; border: none; border-radius: 999px; padding: 9px 18px; font: inherit; font-weight: bold; cursor: pointer; }
  main { max-width: 1100px; margin: 0 auto; padding: 24px 20px 40px; }
  h1.titulo { margin: 0; font-size: 22px; }
  .subtitulo { margin: 4px 0 18px; color: #6b6672; font-size: 13px; }

  .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 18px; }
  .stat { background: #fff; border-radius: 14px; padding: 14px 16px; box-shadow: 0 4px 14px rgba(45,42,50,.06); }
  .stat-titulo { font-size: 12px; color: #6b6672; }
  .stat-valor { font-size: 26px; font-weight: bold; margin: 2px 0; }
  .stat-detalle { font-size: 12px; color: #6b6672; }

  .barra { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; margin-bottom: 16px; }
  .segmento { display: inline-flex; background: #efe9f5; border-radius: 999px; padding: 4px; }
  .segmento a { padding: 8px 16px; border-radius: 999px; text-decoration: none; color: #2d2a32; font-size: 14px; font-weight: bold; }
  .segmento a.activo { background: #1f1b26; color: #fff; }
  .semana { display: inline-flex; align-items: center; gap: 8px; font-size: 14px; font-weight: bold; }
  .btn-circulo { width: 32px; height: 32px; border-radius: 50%; border: 1.5px solid #e4dcef; background: #fff; display: grid; place-items: center; color: #2d2a32; text-decoration: none; }
  .btn-hoy { padding: 7px 14px; border-radius: 999px; border: 1.5px solid #e4dcef; background: #fff; color: #2d2a32; text-decoration: none; font-size: 13px; font-weight: bold; }
  .buscador { flex: 1; min-width: 220px; display: flex; align-items: center; gap: 8px; border: 1.5px solid #e4dcef; border-radius: 999px; padding: 0 14px; background: #fff; color: #6b6672; }
  .buscador input { border: none; outline: none; flex: 1; min-width: 0; padding: 9px 0; font: inherit; background: transparent; color: #2d2a32; }
  .filtro { padding: 9px 14px; border-radius: 999px; border: 1.5px solid #e4dcef; font: inherit; background: #fff; color: #2d2a32; }

  .card { background: #fff; border-radius: 16px; box-shadow: 0 6px 20px rgba(45,42,50,.08); overflow: hidden; }
  .scroll { overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; font-size: 14px; }
  th { text-align: left; color: #6b6672; font-weight: normal; font-size: 11px; letter-spacing: .05em; text-transform: uppercase; padding: 14px 12px; border-bottom: 1px solid #efe9f5; }
  td { padding: 12px; border-bottom: 1px solid #f3eff7; vertical-align: middle; }
  tr.dia-titulo td { background: #f6f3fb; font-weight: bold; font-size: 13px; padding: 10px 12px; }
  .hora { font-weight: bold; font-size: 15px; }
  .cliente { font-weight: bold; }
  .subtexto { color: #6b6672; font-size: 12px; margin-top: 2px; }
  .chip-servicio { display: inline-block; padding: 4px 10px; border-radius: 999px; background: #efe9f5; font-size: 12px; font-weight: bold; }
  .chip { display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: bold; white-space: nowrap; }
  .chip-pendiente { background: #f3edfa; color: #5e3fa3; }
  .chip-enviado { background: #e6f6ee; color: #2f8f5b; }
  .acciones { display: flex; gap: 8px; justify-content: flex-end; align-items: center; flex-wrap: wrap; }
  .acciones form { margin: 0; }
  .btn-icono { width: 34px; height: 34px; border-radius: 50%; border: 1.5px solid #e4dcef; background: #fff; display: grid; place-items: center; color: #2d2a32; text-decoration: none; }
  .btn-pill { display: inline-flex; align-items: center; gap: 6px; padding: 8px 14px; border-radius: 999px; border: 1.5px solid #e4dcef; background: #fff; color: #2d2a32; font: inherit; font-size: 13px; font-weight: bold; cursor: pointer; text-decoration: none; }
  .btn-pill:disabled { opacity: .45; cursor: not-allowed; }
  .btn-peligro { background: #c0392b; border-color: #c0392b; color: #fff; }
  .vacio { color: #6b6672; padding: 24px; margin: 0; }

  .lista-tarjetas { display: none; padding: 4px 14px 14px; }
  .dia-cabecera { margin: 16px 0 8px; font-size: 14px; color: #5e3fa3; }
  .tarjeta { border-top: 1px solid #efe9f5; padding: 14px 0; }
  .tarjeta-cabecera { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
  .tarjeta-acciones { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 12px; }

  @media (max-width: 900px) { .stats { grid-template-columns: repeat(2, 1fr); } }
  @media (max-width: 720px) {
    .lista-tabla { display: none; }
    .lista-tarjetas { display: block; }
    header { padding: 12px 16px; }
    main { padding: 16px 12px 32px; }
    .buscador { min-width: 100%; }
  }

  .confirmar { border: none; border-radius: 18px; padding: 24px; max-width: 360px; width: calc(100% - 40px); box-shadow: 0 20px 50px rgba(0,0,0,.25); color: #2d2a32; font-family: Arial, Helvetica, sans-serif; }
  .confirmar::backdrop { background: rgba(31,27,38,.55); }
  .confirmar h2 { margin: 0 0 10px; font-size: 19px; }
  .confirmar p { margin: 0 0 20px; color: #6b6672; line-height: 1.5; }
  .confirmar .acciones { justify-content: flex-end; }
  .confirmar button { padding: 11px 18px; border: none; border-radius: 999px; font: inherit; font-weight: bold; cursor: pointer; }
`;

function pagina(titulo, cuerpo) {
  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>${escapeHtml(titulo)}</title>
  <style>${ESTILOS}</style>
</head>
<body>${cuerpo}</body>
</html>`;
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
    `<main style="max-width:380px;margin-top:60px">
       <div class="card" style="padding:20px">
         <h1 class="titulo" style="margin:0 0 16px">Administración</h1>
         <form method="POST" action="/admin/login" style="display:grid;gap:12px">
           <input type="password" name="clave" placeholder="Clave de acceso" required autofocus
             style="padding:10px 12px;border-radius:10px;border:1.5px solid #e4dcef;font:inherit">
           <button type="submit" style="padding:10px 16px;border:none;border-radius:999px;background:#7c5cbf;color:#fff;font:inherit;font-weight:bold;cursor:pointer">Entrar</button>
           ${error ? `<p style="color:#c0392b;font-weight:bold;margin:0">${escapeHtml(error)}</p>` : ""}
         </form>
       </div>
     </main>`
  );
}

function chipRecordatorio(enviado) {
  return enviado
    ? `<span class="chip chip-enviado">Enviado</span>`
    : `<span class="chip chip-pendiente">Pendiente</span>`;
}

function enlaceWhatsApp(telefono) {
  return `https://wa.me/${String(telefono ?? "").replace(/\D/g, "")}`;
}

// Botón que, al pulsarlo, abre el modal reutilizable y envía el formulario solo si se acepta.
// etiqueta/icono: lo que ve la persona en el botón. boton: texto del botón Aceptar del modal.
function formConfirmar({ accion, id, volver, titulo, texto, boton, etiqueta, icono = "", clase, deshabilitado = false }) {
  return `<form method="POST" action="${accion}" class="form-confirmar" data-titulo="${escapeHtml(titulo)}" data-texto="${escapeHtml(texto)}" data-boton="${escapeHtml(boton)}">
    <input type="hidden" name="id" value="${Number(id)}">
    <input type="hidden" name="volver" value="${escapeHtml(volver)}">
    <button type="submit" class="btn-pill ${clase}" ${deshabilitado ? "disabled" : ""}>${icono}${escapeHtml(etiqueta)}</button>
  </form>`;
}

function botonesReserva(r, volver) {
  const anular = formConfirmar({
    accion: "/admin/anular",
    id: r.id,
    volver,
    titulo: "¿Estás seguro de continuar?",
    texto: "Se eliminará la hora agendada.",
    boton: "Anular",
    etiqueta: "Anular",
    clase: "btn-peligro",
  });
  const recordar = formConfirmar({
    accion: "/admin/recordar",
    id: r.id,
    volver,
    titulo: "¿Enviar recordatorio?",
    texto: r.email ? `Se enviará un correo de recordatorio a ${r.email}.` : "Esta hora no tiene correo registrado.",
    boton: "Enviar",
    etiqueta: "Recordar",
    icono: `${ICONO.campana} `,
    clase: "",
    deshabilitado: !r.email,
  });
  return { anular, recordar };
}

function filaReserva(r, volver) {
  const { anular, recordar } = botonesReserva(r, volver);
  const buscar = `${r.nombre} ${r.telefono} ${r.email ?? ""}`.toLowerCase();
  return `<tr data-item data-buscar="${escapeHtml(buscar)}" data-servicio="${escapeHtml(r.servicio)}">
    <td class="hora">${escapeHtml(r.hora)}</td>
    <td><div class="cliente">${escapeHtml(r.nombre)}</div><div class="subtexto">${escapeHtml(r.telefono)}</div></td>
    <td><span class="chip-servicio">${escapeHtml(r.servicio)}</span></td>
    <td class="subtexto" style="font-size:13px;color:#2d2a32">${escapeHtml(r.email ?? "—")}</td>
    <td>${chipRecordatorio(r.recordatorio_enviado)}</td>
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
  return `<article class="tarjeta" data-item data-buscar="${escapeHtml(buscar)}" data-servicio="${escapeHtml(r.servicio)}">
    <div class="tarjeta-cabecera">
      <span class="hora" style="font-size:22px">${escapeHtml(r.hora)}</span>
      ${chipRecordatorio(r.recordatorio_enviado)}
    </div>
    <div class="cliente" style="margin-top:6px;font-size:16px">${escapeHtml(r.nombre)}</div>
    <div class="subtexto">${escapeHtml(r.servicio)} · ${escapeHtml(r.telefono)}</div>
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
  const volver = todo ? "/admin?vista=todo" : `/admin?semana=${lunes}`;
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
         <thead><tr><th>Hora</th><th>Cliente</th><th>Servicio</th><th>Correo</th><th>Recordatorio</th><th style="text-align:right">Acciones</th></tr></thead>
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
         <a class="btn-circulo" href="/admin?semana=${anterior}" aria-label="Semana anterior">${ICONO.anterior}</a>
         <span>${escapeHtml(rangoSemana(lunes, domingo))}</span>
         <a class="btn-circulo" href="/admin?semana=${siguiente}" aria-label="Semana siguiente">${ICONO.siguiente}</a>
         <a class="btn-hoy" href="/admin">Hoy</a>
       </div>`;

  return pagina(
    "Agenda · Diego",
    `<header>
       <div class="marca"><span class="logo">${ICONO.logo}</span> Agenda · Diego</div>
       <form method="POST" action="/admin/salir"><button type="submit">Cerrar sesión</button></form>
     </header>
     <main>
       <h1 class="titulo">Horas agendadas</h1>
       <p class="subtitulo">${escapeHtml(fechaLarga(hoy))}</p>

       <div class="stats">
         ${tarjetaEstadistica("Hoy", resumen.hoy, resumen.hoy === 0 ? "Día libre" : horas(resumen.hoy))}
         ${tarjetaEstadistica("Próximos 7 días", resumen.proximos7, `Esta semana: ${resumen.semana}`)}
         ${tarjetaEstadistica("Horas activas", resumen.activas, "Desde hoy en adelante")}
         ${tarjetaEstadistica("Recordatorios por enviar", resumen.pendientes, "Revisa la columna Recordatorio")}
       </div>

       <div class="barra">
         <div class="segmento">
           <a href="/admin?vista=todo" class="${todo ? "activo" : ""}">Próximos ${reservas.length}</a>
           <a href="/admin" class="${todo ? "" : "activo"}">Por semana</a>
         </div>
         ${semana}
         <label class="buscador">${ICONO.buscar}
           <input type="search" id="buscar" placeholder="Buscar nombre, teléfono o correo" autocomplete="off">
         </label>
         <select class="filtro" id="servicio" aria-label="Filtrar por servicio">
           <option value="">Todos los servicios</option>
           ${opcionesServicio}
         </select>
       </div>

       <div class="card">${contenido}</div>
     </main>

     <dialog id="modalConfirmar" class="confirmar" aria-labelledby="tituloConfirmar">
       <form method="dialog">
         <h2 id="tituloConfirmar">¿Estás seguro de continuar?</h2>
         <p id="textoConfirmar"></p>
         <div class="acciones">
           <button type="submit" value="cancelar" style="background:#efe9f5;color:#2d2a32">Cancelar</button>
           <button type="submit" value="aceptar" id="botonAceptar" style="background:#c0392b;color:#ffffff">Aceptar</button>
         </div>
       </form>
     </dialog>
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
             modal.showModal();
           });
         });
         modal.addEventListener("close", function () {
           if (modal.returnValue === "aceptar" && formPendiente) formPendiente.submit();
           formPendiente = null;
         });

         var buscar = document.getElementById("buscar");
         var servicio = document.getElementById("servicio");
         function filtrar() {
           var q = buscar.value.trim().toLowerCase();
           var s = servicio.value;
           document.querySelectorAll("[data-item]").forEach(function (el) {
             var coincide = (!q || el.dataset.buscar.indexOf(q) !== -1) && (!s || el.dataset.servicio === s);
             el.hidden = !coincide;
           });
           document.querySelectorAll("[data-dia]").forEach(function (g) {
             g.hidden = !g.querySelector("[data-item]:not([hidden])");
           });
         }
         buscar.addEventListener("input", filtrar);
         servicio.addEventListener("change", filtrar);
       })();
     </script>`
  );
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
  "id, fecha, hora, nombre, telefono, email, servicio, recordatorio_enviado, token";

async function listarDesdeHoy(env, desde) {
  const { results } = await env.DB
    .prepare(`SELECT ${COLUMNAS_RESERVA} FROM reservas WHERE estado = 'activa' AND fecha >= ? ORDER BY fecha, hora LIMIT 500`)
    .bind(desde)
    .all();
  return results;
}

async function listarSemana(env, lunes, domingo) {
  const { results } = await env.DB
    .prepare(`SELECT ${COLUMNAS_RESERVA} FROM reservas WHERE estado = 'activa' AND fecha BETWEEN ? AND ? ORDER BY fecha, hora`)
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
  if (!reserva?.email) return;

  const link = reserva.token ? enlaceAnular(env, reserva.token) : null;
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

  if (ruta === "/admin" && metodo === "GET") {
    if (!(await haySesion(request, env))) return respuestaHtml(paginaLogin());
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

  if (ruta === "/admin/login" && metodo === "POST") {
    if (!env.ADMIN_PASSWORD) return respuestaHtml(paginaLogin("La clave de administración no está configurada."), 500);
    const form = await request.formData();
    const clave = String(form.get("clave") ?? "");
    if (!compararSeguro(clave, env.ADMIN_PASSWORD)) {
      return respuestaHtml(paginaLogin("Clave incorrecta."), 401);
    }
    const sesion = await firmarSesion(env.ADMIN_PASSWORD);
    return redirigir(
      "/admin",
      `${NOMBRE_COOKIE}=${sesion}; Path=/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=${DURACION_SESION_MS / 1000}`
    );
  }

  if (ruta === "/admin/salir" && metodo === "POST") {
    return redirigir("/admin", `${NOMBRE_COOKIE}=; Path=/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=0`);
  }

  if (ruta === "/admin/anular" && metodo === "POST") {
    if (!(await haySesion(request, env))) return redirigir("/admin");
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

  if (ruta === "/admin/recordar" && metodo === "POST") {
    if (!(await haySesion(request, env))) return redirigir("/admin");
    const form = await request.formData();
    const id = Number(form.get("id"));
    if (Number.isInteger(id) && id > 0) await enviarRecordatorioManual(env, id);
    return redirigir(volverSeguro(form.get("volver")));
  }

  return null;
}
