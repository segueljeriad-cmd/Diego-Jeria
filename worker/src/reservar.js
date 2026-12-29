// Crea una reserva: valida, guarda en D1, envía confirmación y crea el evento en el calendario.
// La usan el sitio público (POST /reservas) y el panel (agregar hora por teléfono).
import { validarReserva, formatearNombre } from "./validar.js";
import { duracionDeServicio, precioDeServicio, formatearPrecio } from "./servicios.js";
import { textoConfirmacion, htmlConfirmacion } from "./correos.js";
import { enviarCorreo } from "./recordatorios.js";
import { enlaceAnular } from "./anular.js";
import { crearEventoCalendario } from "./calendario.js";

// Devuelve { status, cuerpo } con el resultado. No responde HTTP directamente.
export async function guardarReserva(env, datos, opciones = {}) {
  const nombreServicio = typeof datos?.servicio === "string" ? datos.servicio.trim() : "";
  const duracion = await duracionDeServicio(env, nombreServicio);
  const { errores } = validarReserva(datos, new Date(), { emailOpcional: opciones.emailOpcional === true, sinAnticipo: opciones.sinAnticipo === true, omitirPolitica: opciones.omitirPolitica === true });
  if (duracion === null && !errores.includes("Servicio inválido")) errores.push("Servicio inválido");
  if (errores.length) return { status: 400, cuerpo: { error: "Datos inválidos", detalles: errores } };

  const telefono = datos.telefono.trim();
  const email = (datos.email ?? "").trim().toLowerCase();
  const token = crypto.randomUUID();
  const precioBase = await precioDeServicio(env, nombreServicio);
  const reserva = {
    fecha: datos.fecha,
    hora: datos.hora,
    nombre: formatearNombre(datos.nombre),
    servicio: nombreServicio,
    duracion,
    precio: formatearPrecio(precioBase),
  };

  try {
    await env.DB
      .prepare(
        "INSERT INTO reservas (fecha, hora, nombre, telefono, email, servicio, precio, token, politica_aceptada_en, ofertas) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
      )
      .bind(reserva.fecha, reserva.hora, reserva.nombre, telefono, email || null, reserva.servicio, precioBase, token, opciones.omitirPolitica ? null : new Date().toISOString().slice(0, 19).replace("T", " "), datos.ofertas === true ? 1 : 0)
      .run();
  } catch (err) {
    // El índice único de reservas activas rechaza un horario ya tomado.
    if (String(err?.message ?? err).includes("UNIQUE")) {
      return { status: 409, cuerpo: { error: "Ese horario ya fue reservado" } };
    }
    throw err;
  }

  // Confirmación por correo, solo si hay correo. Si falla, la reserva igual queda guardada.
  if (email) {
    try {
      const link = enlaceAnular(env, token);
      await enviarCorreo(env, email, "Tu sesión está reservada", textoConfirmacion(reserva, link), htmlConfirmacion(reserva, link));
    } catch (err) {
      console.error("No se pudo enviar la confirmación", err);
    }
  }

  // Evento en el calendario de Diego. Si falla, la reserva igual queda guardada.
  try {
    const gcalId = await crearEventoCalendario(env, { ...reserva, telefono, email });
    if (gcalId) {
      await env.DB.prepare("UPDATE reservas SET gcal_id = ? WHERE token = ?").bind(gcalId, token).run();
    }
  } catch (err) {
    console.error("No se pudo crear el evento en el calendario", err);
  }

  return { status: 201, cuerpo: { ok: true, fecha: reserva.fecha, hora: reserva.hora } };
}
