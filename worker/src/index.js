import { validarReserva, esFechaValida, horasDelDia, formatearNombre } from "./validar.js";
import { listarServicios, duracionDeServicio, formatearPrecio } from "./servicios.js";
import { svgIcono } from "./iconos.js";
import { origenPermitido } from "./cors.js";
import { enviarRecordatorios, enviarCorreo } from "./recordatorios.js";
import { textoConfirmacion, htmlConfirmacion } from "./correos.js";
import { rutaAdmin } from "./admin.js";
import { crearEventoCalendario, borrarEventoCalendario } from "./calendario.js";
import {
  enlaceAnular,
  respuestaHtml,
  paginaConfirmar,
  paginaAnulada,
  paginaMantenida,
  paginaNoEncontrada,
} from "./anular.js";

// Respuestas JSON con CORS para que GitHub Pages pueda llamar a la API.
function respuesta(cuerpo, status, env, extra = {}) {
  return new Response(cuerpo === null ? null : JSON.stringify(cuerpo), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN,
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Vary": "Origin",
      ...extra,
    },
  });
}

async function obtenerOcupadas(fecha, env) {
  const { results } = await env.DB
    .prepare("SELECT hora FROM reservas WHERE fecha = ? AND estado = 'activa' ORDER BY hora")
    .bind(fecha)
    .all();
  return results.map((fila) => fila.hora);
}

async function buscarActivaPorToken(env, token) {
  if (typeof token !== "string" || token.length < 10) return null;
  return await env.DB
    .prepare("SELECT id, fecha, hora, nombre, servicio, gcal_id FROM reservas WHERE token = ? AND estado = 'activa'")
    .bind(token)
    .first();
}

async function crearReserva(request, env) {
  let datos;
  try {
    datos = await request.json();
  } catch {
    return respuesta({ error: "Cuerpo JSON inválido" }, 400, env);
  }

  // La duración y la validez del servicio vienen de la tabla de servicios.
  const nombreServicio = typeof datos?.servicio === "string" ? datos.servicio.trim() : "";
  const duracion = await duracionDeServicio(env, nombreServicio);
  const { errores } = validarReserva(datos);
  if (duracion === null && !errores.includes("Servicio inválido")) errores.push("Servicio inválido");
  if (errores.length) return respuesta({ error: "Datos inválidos", detalles: errores }, 400, env);

  const token = crypto.randomUUID();
  const reserva = {
    fecha: datos.fecha,
    hora: datos.hora,
    nombre: formatearNombre(datos.nombre),
    servicio: nombreServicio,
    duracion,
  };

  try {
    await env.DB
      .prepare(
        "INSERT INTO reservas (fecha, hora, nombre, telefono, email, servicio, token) VALUES (?, ?, ?, ?, ?, ?, ?)"
      )
      .bind(
        reserva.fecha,
        reserva.hora,
        reserva.nombre,
        datos.telefono.trim(),
        datos.email.trim().toLowerCase(),
        reserva.servicio,
        token
      )
      .run();
  } catch (err) {
    // El índice único de reservas activas rechaza un horario ya tomado.
    if (String(err?.message ?? err).includes("UNIQUE")) {
      return respuesta({ error: "Ese horario ya fue reservado" }, 409, env);
    }
    throw err;
  }

  // Confirmación inmediata. Si el correo falla, la reserva igual queda guardada.
  try {
    const link = enlaceAnular(env, token);
    await enviarCorreo(
      env,
      datos.email.trim(),
      "Tu sesión está reservada",
      textoConfirmacion(reserva, link),
      htmlConfirmacion(reserva, link)
    );
  } catch (err) {
    console.error("No se pudo enviar la confirmación", err);
  }

  // Evento en el calendario de Diego. Si falla, la reserva igual queda guardada.
  try {
    const gcalId = await crearEventoCalendario(env, {
      ...reserva,
      telefono: datos.telefono.trim(),
      email: datos.email.trim().toLowerCase(),
    });
    if (gcalId) {
      await env.DB.prepare("UPDATE reservas SET gcal_id = ? WHERE token = ?").bind(gcalId, token).run();
    }
  } catch (err) {
    console.error("No se pudo crear el evento en el calendario", err);
  }

  return respuesta({ ok: true, fecha: reserva.fecha, hora: reserva.hora }, 201, env);
}

// Página de confirmación de anulación, abierta desde el enlace del correo.
async function anularGet(url, env) {
  const reserva = await buscarActivaPorToken(env, url.searchParams.get("token"));
  if (!reserva) return respuestaHtml(paginaNoEncontrada(), 404);
  return respuestaHtml(paginaConfirmar(reserva, url.searchParams.get("token")));
}

// Anula la reserva: queda registrada como anulada y la hora se libera.
async function anularPost(request, env) {
  const form = await request.formData();
  const token = form.get("token");
  const reserva = await buscarActivaPorToken(env, token);
  if (!reserva) return respuestaHtml(paginaNoEncontrada(), 404);

  await env.DB
    .prepare(
      "UPDATE reservas SET estado = 'anulada', anulada_en = datetime('now') WHERE id = ? AND estado = 'activa'"
    )
    .bind(reserva.id)
    .run();
  await borrarEventoCalendario(env, reserva.gcal_id);

  return respuestaHtml(paginaAnulada(reserva));
}

export default {
  async fetch(request, entorno) {
    // Solo se devuelve el origen de la petición si está permitido (GitHub Pages o localhost).
    const env = {
      ...entorno,
      ALLOWED_ORIGIN: origenPermitido(request.headers.get("Origin"), entorno.ALLOWED_ORIGIN),
    };
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return respuesta(null, 204, env);
    }

    if (url.pathname === "/reservas" && request.method === "GET") {
      const fecha = url.searchParams.get("fecha");
      if (!esFechaValida(fecha)) {
        return respuesta({ error: "Parámetro fecha inválido (use AAAA-MM-DD)" }, 400, env);
      }
      // Solo se devuelven las horas ocupadas: nunca nombres ni teléfonos.
      const ocupadas = await obtenerOcupadas(fecha, env);
      return respuesta({ fecha, ocupadas, horas: horasDelDia(fecha) }, 200, env);
    }

    // Lista pública de servicios para el sitio (sin datos personales).
    if (url.pathname === "/servicios" && request.method === "GET") {
      const servicios = (await listarServicios(env)).map((s) => ({
        id: s.id,
        nombre: s.nombre,
        categoria: s.categoria,
        descripcion: s.descripcion,
        precio: s.precio,
        precioTexto: formatearPrecio(s.precio),
        duracion: s.duracion_minutos,
        iconoSvg: svgIcono(s.icono, s.categoria),
      }));
      return respuesta({ servicios }, 200, env);
    }

    if (url.pathname === "/reservas" && request.method === "POST") {
      return crearReserva(request, env);
    }

    if (url.pathname === "/anular" && request.method === "GET") {
      return anularGet(url, env);
    }

    if (url.pathname === "/mantener" && request.method === "GET") {
      return respuestaHtml(paginaMantenida());
    }

    if (url.pathname === "/anular" && request.method === "POST") {
      return anularPost(request, env);
    }

    if (url.pathname.startsWith("/agenda")) {
      const respuestaAdmin = await rutaAdmin(request, env, url);
      if (respuestaAdmin) return respuestaAdmin;
    }

    return respuesta({ error: "No encontrado" }, 404, env);
  },

  // Se ejecuta según el horario de wrangler.toml: envía los recordatorios del día siguiente.
  async scheduled(event, entorno, ctx) {
    ctx.waitUntil(enviarRecordatorios(entorno));
  },
};
