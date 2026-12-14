// Pestaña "Clientes" del panel: base de clientes con servicio contratado, fechas, preferencia de ofertas,
// gráfico de demanda, paginación (15 por página) y descarga en CSV (se abre en Excel).
// Retención: los datos se pueden eliminar 12 meses después de la sesión, o antes si la hora fue anulada.
// NUNCA se eliminan solos: el sistema avisa, ofrece respaldo y el administrador confirma.
import { escapeHtml } from "./correos.js";

const MESES_RETENCION = 12;
const FILAS_POR_PAGINA = 15;

export async function obtenerClientes(env) {
  const { results } = await env.DB
    .prepare("SELECT nombre, telefono, email, servicio, ofertas, politica_aceptada_en, fecha, hora, estado FROM reservas ORDER BY fecha DESC, hora DESC")
    .all();
  return results ?? [];
}

// Reservas que pueden eliminarse: anuladas o con sesión hace más de 12 meses.
export async function obtenerPorEliminar(env, ahora = new Date()) {
  const { results } = await env.DB
    .prepare("SELECT nombre, telefono, email, servicio, ofertas, politica_aceptada_en, fecha, hora, estado FROM reservas WHERE estado = 'anulada' OR fecha < ? ORDER BY fecha")
    .bind(fechaCorte(ahora))
    .all();
  return results ?? [];
}

// Solo se ejecuta cuando el administrador confirma (ver POST /agenda/clientes/eliminar).
export async function eliminarPorEliminar(env, ahora = new Date()) {
  const r = await env.DB
    .prepare("DELETE FROM reservas WHERE estado = 'anulada' OR fecha < ?")
    .bind(fechaCorte(ahora))
    .run();
  return r.meta?.changes ?? 0;
}

function hoyChile(ahora = new Date()) {
  return ahora.toLocaleDateString("sv-SE", { timeZone: "America/Santiago" });
}

function fechaCorte(ahora) {
  return sumarMeses(hoyChile(ahora), -MESES_RETENCION);
}

// Suma meses a una fecha YYYY-MM-DD (sin pasar de los días del mes).
function sumarMeses(iso, meses) {
  const [a, m, d] = iso.split("-").map(Number);
  const total = a * 12 + (m - 1) + meses;
  const anio = Math.floor(total / 12);
  const mes = (total % 12) + 1;
  const ultimoDia = new Date(Date.UTC(anio, mes, 0)).getUTCDate();
  return `${anio}-${String(mes).padStart(2, "0")}-${String(Math.min(d, ultimoDia)).padStart(2, "0")}`;
}

function formatoFecha(iso) {
  const [a, m, d] = String(iso ?? "").split("-");
  return a && m && d ? `${d}-${m}-${a}` : "";
}

// Fecha hasta la que se conserva el registro: 12 meses después de la sesión.
function retencionHasta(iso) {
  return iso ? formatoFecha(sumarMeses(iso, MESES_RETENCION)) : "";
}

// +5697917 0914 -> +569 7917 0914 (solo cambia el formato de lectura).
function formatoTelefono(telefono) {
  const m = /^\+569(\d{4})(\d{4})$/.exec(telefono ?? "");
  return m ? `+569 ${m[1]} ${m[2]}` : (telefono ?? "");
}

// Las reservas se ordenan de la más reciente a la más antigua: la primera de cada teléfono es su última preferencia.
const estadoOfertas = (f) => (f.politica_aceptada_en == null ? "Manual" : Number(f.ofertas) === 1 ? "Sí" : "No");

export function resumenClientes(filas) {
  const porServicio = {};
  const serviciosPorTelefono = new Map();
  const ofertasPorTelefono = new Map();
  for (const f of filas) {
    if (f.estado !== "anulada") porServicio[f.servicio] = (porServicio[f.servicio] ?? 0) + 1;
    if (!serviciosPorTelefono.has(f.telefono)) serviciosPorTelefono.set(f.telefono, new Set());
    serviciosPorTelefono.get(f.telefono).add(f.servicio);
    if (!ofertasPorTelefono.has(f.telefono)) ofertasPorTelefono.set(f.telefono, estadoOfertas(f));
  }
  const valores = [...ofertasPorTelefono.values()];
  return {
    total: filas.filter((f) => f.estado !== "anulada").length,
    anuladas: filas.filter((f) => f.estado === "anulada").length,
    clientesUnicos: serviciosPorTelefono.size,
    masDeUnServicio: [...serviciosPorTelefono.values()].filter((s) => s.size > 1).length,
    aceptanOfertas: valores.filter((v) => v === "Sí").length,
    noAceptanOfertas: valores.filter((v) => v === "No").length,
    porServicio: Object.entries(porServicio).sort((a, b) => b[1] - a[1]),
  };
}

// CSV con BOM y separador ";" para que Excel en español lo abra con columnas separadas.
function csvDe(encabezados, lineasDatos) {
  const esc = (valor) => {
    const s = String(valor ?? "");
    return /[;"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lineas = [encabezados, ...lineasDatos].map((linea) => linea.map(esc).join(";"));
  return "﻿" + lineas.join("\r\n") + "\r\n";
}

export function csvClientes(filas) {
  return csvDe(
    ["Nombre y apellido", "Teléfono", "Correo electrónico", "Servicio contratado", "Acepta ofertas", "Fecha de la hora", "Hora", "Estado", "Retención hasta"],
    filas.map((f) => [f.nombre, formatoTelefono(f.telefono), f.email ?? "", f.servicio, estadoOfertas(f), formatoFecha(f.fecha), `${f.hora} hrs`, f.estado === "anulada" ? "Anulada" : "Activa", retencionHasta(f.fecha)])
  );
}

// Respaldo previo a una eliminación: incluye el estado de cada reserva.
export function csvRespaldo(filas) {
  return csvDe(
    ["Nombre y apellido", "Teléfono", "Correo electrónico", "Servicio contratado", "Acepta ofertas", "Fecha de aceptación de la política", "Fecha de la hora", "Hora", "Estado"],
    filas.map((f) => [f.nombre, formatoTelefono(f.telefono), f.email ?? "", f.servicio, estadoOfertas(f), f.politica_aceptada_en ? String(f.politica_aceptada_en).slice(0, 10).split("-").reverse().join("-") : "", formatoFecha(f.fecha), `${f.hora} hrs`, f.estado])
  );
}

// Bloque de eliminación: aviso, respaldo y confirmación explícita del administrador.
export function bloqueEliminacion(pendientes, { eliminados, error } = {}) {
  const mensajes = [
    eliminados !== undefined ? `<div class="mensaje-ok" style="margin:0 0 16px;font-weight:bold;color:#2f8f5b">Se eliminaron ${Number(eliminados)} registros.</div>` : "",
    error === "confirmacion" ? `<div class="errores" style="margin:0 0 16px">Para eliminar debes descargar el respaldo y aceptar la eliminación.</div>` : "",
  ].join("");
  if (!pendientes.length) return mensajes;
  const n = pendientes.length;
  return `${mensajes}
    <div class="card" style="margin-bottom:24px;border:1.5px solid #c86446;padding:20px">
      <h2 style="font-family:var(--font-head,serif);margin:0 0 6px;color:#1F2421">Registros que se pueden eliminar</h2>
      <p style="margin:0 0 14px;color:#626661;font-size:0.92rem">Hay ${n} ${n === 1 ? "registro" : "registros"} anulados o con sesión hace más de 12 meses. Nada se elimina sin tu confirmación: descarga primero el respaldo.</p>
      <a class="btn-pill btn-primario-admin" href="/agenda/clientes/respaldo.csv">Descargar respaldo (CSV)</a>
      <form id="form-eliminar" method="POST" action="/agenda/clientes/eliminar" style="margin-top:16px;display:grid;gap:10px">
        <label style="display:flex;gap:10px;align-items:flex-start;font-size:0.92rem"><input type="checkbox" name="respaldo" required> Descargué el respaldo de estos datos</label>
        <label style="display:flex;gap:10px;align-items:flex-start;font-size:0.92rem"><input type="checkbox" name="confirmo" required> Acepto eliminar de forma permanente estos ${n} ${n === 1 ? "registro" : "registros"}</label>
        <div><button type="submit" class="btn-pill btn-peligro" id="btn-eliminar" disabled>Eliminar definitivamente</button></div>
      </form>
      <script>
        (function () {
          var f = document.getElementById("form-eliminar");
          var b = document.getElementById("btn-eliminar");
          function actualizar() { b.disabled = !(f.respaldo.checked && f.confirmo.checked); }
          f.addEventListener("change", actualizar);
          actualizar();
        })();
      </script>
    </div>`;
}

function tarjeta(etiqueta, valor) {
  return `<div style="background:#fff;border-radius:16px;padding:16px 18px;box-shadow:0 2px 10px rgba(31,36,33,0.06)">
    <div style="font-size:0.8rem;color:#626661">${escapeHtml(etiqueta)}</div>
    <div style="font-size:1.6rem;font-weight:700;color:#1F2421">${valor}</div>
  </div>`;
}

// Paginación de la tabla: máximo 15 filas por página. El CSV y los totales usan todas las filas.
function paginacion(total, pagina, base) {
  const paginas = Math.max(1, Math.ceil(total / FILAS_POR_PAGINA));
  const actual = Math.min(Math.max(1, pagina), paginas);
  const inicio = total ? (actual - 1) * FILAS_POR_PAGINA + 1 : 0;
  const fin = Math.min(actual * FILAS_POR_PAGINA, total);
  const boton = (texto, destino, activo) => activo
    ? `<a class="btn-pill" href="${base}&pagina=${destino}">${texto}</a>`
    : `<span class="btn-pill" style="opacity:.45;cursor:not-allowed">${texto}</span>`;
  return {
    desde: inicio,
    hasta: fin,
    html: `<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-top:14px;color:#626661;font-size:0.88rem">
      <span>Mostrando ${inicio}–${fin} de ${total}</span>
      <div style="display:flex;align-items:center;gap:10px">
        ${boton("← Anterior", actual - 1, actual > 1)}
        <span>Página ${actual} de ${paginas}</span>
        ${boton("Siguiente →", actual + 1, actual < paginas)}
      </div>
    </div>`,
  };
}

// Fragmento HTML de la pestaña (se inserta dentro de paginaAdmin).
export function cuerpoClientes(filas, pagina = 1) {
  const r = resumenClientes(filas);
  const max = r.porServicio[0]?.[1] ?? 0;
  const pag = paginacion(filas.length, pagina, "/agenda?tab=clientes");
  const visibles = filas.slice(pag.desde - 1, pag.hasta);

  const barras = r.porServicio.length
    ? r.porServicio
        .map(([nombre, n]) => `<div style="display:grid;grid-template-columns:minmax(120px,220px) 1fr 44px;gap:12px;align-items:center;margin:10px 0">
          <span style="font-weight:600;color:#1F2421">${escapeHtml(nombre)}</span>
          <div style="background:#DCE4D7;border-radius:999px;height:14px;overflow:hidden">
            <div style="width:${Math.round((n / max) * 100)}%;height:100%;background:#2E4736;border-radius:999px"></div>
          </div>
          <strong style="color:#2E4736;text-align:right">${n}</strong>
        </div>`)
        .join("")
    : `<p class="vacio">Aún no hay reservas activas.</p>`;

  const filasTabla = visibles.length
    ? visibles
        .map((f) => `<tr>
          <td data-etiqueta="Nombre y apellido">${escapeHtml(f.nombre)}</td>
          <td data-etiqueta="Teléfono">${escapeHtml(formatoTelefono(f.telefono))}</td>
          <td data-etiqueta="Correo" style="word-break:break-word">${escapeHtml(f.email ?? "")}</td>
          <td data-etiqueta="Servicio">${escapeHtml(f.servicio)}</td>
          <td data-etiqueta="Acepta ofertas">${estadoOfertas(f)}</td>
          <td data-etiqueta="Fecha de la hora">${escapeHtml(formatoFecha(f.fecha))} · ${escapeHtml(f.hora)} hrs</td>
          <td data-etiqueta="Estado">${f.estado === "anulada" ? "Anulada" : "Activa"}</td>
          <td data-etiqueta="Retención hasta">${escapeHtml(retencionHasta(f.fecha))}</td>
        </tr>`)
        .join("")
    : `<tr><td colspan="8" class="vacio">Aún no hay clientes.</td></tr>`;

  return `
    <div style="display:flex;justify-content:flex-end;margin:0 0 16px">
      <a class="btn-pill btn-primario-admin" href="/agenda/clientes.csv">Descargar Excel (CSV)</a>
    </div>

    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:14px;margin-bottom:24px">
      ${tarjeta("Reservas activas", r.total)}
      ${tarjeta("Anuladas", r.anuladas)}
      ${tarjeta("Clientes distintos", r.clientesUnicos)}
      ${tarjeta("Clientes con más de un servicio", r.masDeUnServicio)}
      ${tarjeta("Aceptan ofertas", r.aceptanOfertas)}
      ${tarjeta("No aceptan ofertas", r.noAceptanOfertas)}
    </div>

    <div class="card" style="margin-bottom:24px">
      <h2 style="font-family:var(--font-head,serif);margin:0 0 4px;color:#1F2421">Servicios más solicitados</h2>
      <p style="margin:0;color:#626661;font-size:0.9rem">Cantidad de reservas activas por servicio.</p>
      ${barras}
    </div>

    <div class="card">
      <style>
        @media (max-width: 720px) {
          .tabla-clientes thead { display: none; }
          .tabla-clientes, .tabla-clientes tbody, .tabla-clientes tr, .tabla-clientes td { display: block; width: 100%; }
          .tabla-clientes tr { border-bottom: 1px solid #eef1e6; padding: 12px 14px; }
          .tabla-clientes td { border: none; padding: 3px 0; word-break: break-word; }
          .tabla-clientes td::before { content: attr(data-etiqueta); display: block; font-size: 11px; color: #626661; text-transform: uppercase; letter-spacing: .05em; }
        }
      </style>
      <table class="tabla-clientes" style="width:100%;border-collapse:collapse;font-size:0.92rem">
        <thead>
          <tr style="text-align:left;color:#626661;border-bottom:1px solid #DCE4D7">
            <th style="padding:10px 8px">Nombre y apellido</th>
            <th style="padding:10px 8px">Teléfono</th>
            <th style="padding:10px 8px">Correo electrónico</th>
            <th style="padding:10px 8px">Servicio contratado</th>
            <th style="padding:10px 8px">Acepta ofertas</th>
            <th style="padding:10px 8px">Fecha de la hora</th>
            <th style="padding:10px 8px">Estado</th>
            <th style="padding:10px 8px">Retención hasta</th>
          </tr>
        </thead>
        <tbody>${filasTabla}</tbody>
      </table>
      ${pag.html}
    </div>`;
}
