// Página de administración para Diego: ver las horas tomadas y anular reservas.
// Acceso con una clave guardada como secreto (ADMIN_PASSWORD) y sesión firmada con HMAC.
import { escapeHtml, formatearFecha } from "./correos.js";
import { hoyEnChile } from "./recordatorios.js";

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

const ESTILOS = `
  body { margin: 0; font-family: Arial, Helvetica, sans-serif; background: #fbf8f4; color: #2d2a32; }
  header { background: #1f1b26; color: #fff; padding: 16px 20px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }
  header h1 { margin: 0; font-size: 20px; }
  main { padding: 20px; max-width: 1100px; margin: 0 auto; }
  .card { background: #fff; border-radius: 16px; padding: 20px; box-shadow: 0 6px 20px rgba(45,42,50,.08); }
  input, select { padding: 10px 12px; border-radius: 10px; border: 1.5px solid #e4dcef; font: inherit; }
  button { padding: 10px 16px; border: none; border-radius: 999px; font: inherit; font-weight: bold; cursor: pointer; }
  .btn-primario { background: #7c5cbf; color: #fff; }
  .btn-peligro { background: #c0392b; color: #fff; }
  .btn-secundario { background: #efe9f5; color: #2d2a32; }
  table { width: 100%; border-collapse: collapse; font-size: 14px; }
  th, td { padding: 10px 8px; border-bottom: 1px solid #efe9f5; text-align: left; vertical-align: middle; }
  th { color: #6b6672; font-weight: normal; }
  .scroll { overflow-x: auto; }
  .vacio { color: #6b6672; padding: 20px 0; }
  .error { color: #c0392b; font-weight: bold; }
  .etiqueta-anulada { color: #6b6672; }
  .confirmar { border: none; border-radius: 18px; padding: 24px; max-width: 360px; width: calc(100% - 40px); box-shadow: 0 20px 50px rgba(0,0,0,.25); color: #2d2a32; font-family: Arial, Helvetica, sans-serif; }
  .confirmar::backdrop { background: rgba(31,27,38,.55); }
  .confirmar h2 { margin: 0 0 10px; font-size: 19px; }
  .confirmar p { margin: 0 0 20px; color: #6b6672; line-height: 1.5; }
  .confirmar .acciones { display: flex; gap: 10px; justify-content: flex-end; flex-wrap: wrap; }
  .confirmar button { padding: 11px 18px; border: none; border-radius: 999px; font: inherit; font-weight: bold; cursor: pointer; }
  .lista-tarjetas { display: none; }
  @media (max-width: 720px) {
    .lista-tabla { display: none; }
    .lista-tarjetas { display: block; }
    main { padding: 12px; }
    .card { padding: 14px; }
  }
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
       <div class="card">
         <h1 style="margin:0 0 16px;font-size:22px">Administración</h1>
         <form method="POST" action="/admin/login" style="display:grid;gap:12px">
           <input type="password" name="clave" placeholder="Clave de acceso" required autofocus>
           <button type="submit" class="btn-primario">Entrar</button>
           ${error ? `<p class="error">${escapeHtml(error)}</p>` : ""}
         </form>
       </div>
     </main>`
  );
}

const DIAS_CORTOS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

// "2026-12-09" -> "Mié 9 dic"
export function fechaCorta(fechaISO) {
  const d = new Date(`${fechaISO}T12:00:00Z`);
  const [, mes, dia] = fechaISO.split("-").map(Number);
  return `${DIAS_CORTOS[d.getUTCDay()]} ${dia} ${MESES_CORTOS[mes - 1]}`;
}

// Teléfono sin espacios ni símbolos, para enlaces de WhatsApp.
function soloDigitos(texto) {
  return String(texto ?? "").replace(/\D/g, "");
}

function chipRecordatorio(enviado) {
  return enviado
    ? `<span style="display:inline-block;padding:4px 10px;border-radius:999px;background:#e6f6ee;color:#2f8f5b;font-size:12px;font-weight:bold">Enviado</span>`
    : `<span style="display:inline-block;padding:4px 10px;border-radius:999px;background:#f3edfa;color:#5e3fa3;font-size:12px;font-weight:bold">Pendiente</span>`;
}

function formAnular(r) {
  return `<form method="POST" action="/admin/anular" class="form-anular" style="margin:0">
    <input type="hidden" name="id" value="${Number(r.id)}">
    <button type="submit" style="padding:10px 16px;border:none;border-radius:999px;background:#c0392b;color:#ffffff;font-weight:bold;font-size:14px;cursor:pointer">Anular</button>
  </form>`;
}

function filaReserva(r) {
  return `<tr>
    <td>${escapeHtml(formatearFecha(r.fecha))}</td>
    <td><strong>${escapeHtml(r.hora)}</strong></td>
    <td>${escapeHtml(r.nombre)}</td>
    <td>${escapeHtml(r.telefono)}</td>
    <td>${escapeHtml(r.servicio)}</td>
    <td>${escapeHtml(r.email ?? "—")}</td>
    <td>${chipRecordatorio(r.recordatorio_enviado)}</td>
    <td>${formAnular(r)}</td>
  </tr>`;
}

function tarjetaReserva(r) {
  const digitos = soloDigitos(r.telefono);
  const accion = `display:inline-flex;align-items:center;gap:6px;padding:9px 14px;border-radius:999px;background:#f3edfa;color:#5e3fa3;text-decoration:none;font-size:14px;font-weight:bold`;
  return `<article style="background:#ffffff;border-radius:18px;padding:16px;box-shadow:0 6px 20px rgba(45,42,50,.08);margin-bottom:12px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
      <span style="font-size:24px;font-weight:bold;color:#2d2a32">${escapeHtml(r.hora)}</span>
      ${chipRecordatorio(r.recordatorio_enviado)}
    </div>
    <div style="margin-top:6px;font-size:16px;font-weight:bold">${escapeHtml(r.nombre)}</div>
    <div style="margin-top:2px;color:#6b6672;font-size:14px">${escapeHtml(r.servicio)} · ${escapeHtml(r.telefono)}</div>
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-top:14px">
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <a href="tel:${escapeHtml(r.telefono.replace(/\s/g, ""))}" style="${accion}">Llamar</a>
        <a href="https://wa.me/${digitos}" target="_blank" rel="noopener noreferrer" style="${accion}">WhatsApp</a>
      </div>
      ${formAnular(r)}
    </div>
  </article>`;
}

// Tarjetas agrupadas por día, para el celular.
function tarjetasPorDia(reservas) {
  let html = "";
  let diaActual = null;
  for (const r of reservas) {
    if (r.fecha !== diaActual) {
      diaActual = r.fecha;
      html += `<h3 style="margin:18px 0 10px;font-size:15px;color:#5e3fa3">${escapeHtml(fechaCorta(r.fecha))}</h3>`;
    }
    html += tarjetaReserva(r);
  }
  return html;
}

function paginaPanel(reservas, { lunes, todo = false }) {
  const domingo = sumarDias(lunes, 6);
  const anterior = sumarDias(lunes, -7);
  const siguiente = sumarDias(lunes, 7);
  const filas = reservas.map(filaReserva).join("");
  const estiloBoton = "padding:10px 16px;border-radius:999px;text-decoration:none;font-size:14px;font-weight:bold;";
  const resumen = todo
    ? "Todas las horas activas desde hoy"
    : `${escapeHtml(formatearFecha(lunes))} al ${escapeHtml(formatearFecha(domingo))}`;
  const navegacion = todo
    ? `<a href="/admin" style="${estiloBoton}background:#7c5cbf;color:#fff">Volver a esta semana</a>`
    : `<a href="/admin?semana=${anterior}" style="${estiloBoton}background:#efe9f5;color:#2d2a32">← Anterior</a>
       <a href="/admin" style="${estiloBoton}background:#7c5cbf;color:#fff">Esta semana</a>
       <a href="/admin?semana=${siguiente}" style="${estiloBoton}background:#efe9f5;color:#2d2a32">Siguiente →</a>
       <a href="/admin?vista=todo" style="${estiloBoton}background:#efe9f5;color:#2d2a32">Ver todo</a>`;
  const vacio = todo ? "No hay horas agendadas desde hoy." : "No hay horas agendadas en esta semana.";

  const contenido = reservas.length
    ? `<div class="lista-tabla"><div class="scroll"><table>
         <thead><tr><th>Fecha</th><th>Hora</th><th>Nombre</th><th>Teléfono</th><th>Servicio</th><th>Correo</th><th>Recordatorio</th><th></th></tr></thead>
         <tbody>${filas}</tbody>
       </table></div></div>
       <div class="lista-tarjetas">${tarjetasPorDia(reservas)}</div>`
    : `<p class="vacio">${vacio}</p>`;

  return pagina(
    "Agenda · Diego",
    `<header>
       <h1>Agenda · Diego</h1>
       <form method="POST" action="/admin/salir"><button type="submit" class="btn-secundario">Cerrar sesión</button></form>
     </header>
     <main>
       <div class="card">
         <div class="navegacion" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:14px">${navegacion}</div>
         <p style="margin:0 0 16px;font-weight:bold">${resumen}
           <span style="color:#6b6672;font-weight:normal;font-size:14px"> · ${reservas.length} hora(s) activa(s)</span></p>
         ${contenido}
       </div>
     </main>
     <dialog id="modalConfirmar" class="confirmar" aria-labelledby="tituloConfirmar">
       <form method="dialog">
         <h2 id="tituloConfirmar">¿Estás seguro de continuar?</h2>
         <p>Se eliminará la hora agendada.</p>
         <div class="acciones">
           <button type="submit" value="cancelar" style="background:#efe9f5;color:#2d2a32">Cancelar</button>
           <button type="submit" value="aceptar" style="background:#c0392b;color:#ffffff">Aceptar</button>
         </div>
       </form>
     </dialog>
     <script>
       (function () {
         var modal = document.getElementById("modalConfirmar");
         var formPendiente = null;
         document.querySelectorAll("form.form-anular").forEach(function (f) {
           f.addEventListener("submit", function (e) {
             e.preventDefault();
             formPendiente = f;
             modal.showModal();
           });
         });
         modal.addEventListener("close", function () {
           if (modal.returnValue === "aceptar" && formPendiente) formPendiente.submit();
           formPendiente = null;
         });
       })();
     </script>`
  );
}

async function listarDesdeHoy(env, desde) {
  const { results } = await env.DB
    .prepare(
      "SELECT id, fecha, hora, nombre, telefono, email, servicio, recordatorio_enviado FROM reservas " +
      "WHERE estado = 'activa' AND fecha >= ? ORDER BY fecha, hora LIMIT 500"
    )
    .bind(desde)
    .all();
  return results;
}

async function listarSemana(env, lunes, domingo) {
  const { results } = await env.DB
    .prepare(
      "SELECT id, fecha, hora, nombre, telefono, email, servicio, recordatorio_enviado FROM reservas " +
      "WHERE estado = 'activa' AND fecha BETWEEN ? AND ? ORDER BY fecha, hora"
    )
    .bind(lunes, domingo)
    .all();
  return results;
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

export async function rutaAdmin(request, env, url) {
  const metodo = request.method;
  const ruta = url.pathname;

  if (ruta === "/admin" && metodo === "GET") {
    if (!(await haySesion(request, env))) return respuestaHtml(paginaLogin());
    const pedida = url.searchParams.get("semana");
    const base = pedida && FECHA_VALIDA.test(pedida) ? pedida : hoyEnChile();
    const lunes = lunesDe(base);

    if (url.searchParams.get("vista") === "todo") {
      const reservas = await listarDesdeHoy(env, hoyEnChile());
      return respuestaHtml(paginaPanel(reservas, { lunes, todo: true }));
    }

    const reservas = await listarSemana(env, lunes, sumarDias(lunes, 6));
    return respuestaHtml(paginaPanel(reservas, { lunes }));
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
      await env.DB
        .prepare("UPDATE reservas SET estado = 'anulada', anulada_en = datetime('now') WHERE id = ? AND estado = 'activa'")
        .bind(id)
        .run();
    }
    return redirigir("/admin");
  }

  return null;
}
