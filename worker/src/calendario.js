// Sincroniza las reservas con el calendario de Google a través de un script de Apps Script
// (ver worker/apps-script/calendario.gs). Si no está configurado, no hace nada.
import { HORARIO } from "./validar.js";

async function llamarScript(env, cuerpo) {
  if (!env.APPS_SCRIPT_URL || !env.APPS_SCRIPT_TOKEN) return null;

  const res = await fetch(env.APPS_SCRIPT_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ token: env.APPS_SCRIPT_TOKEN, ...cuerpo }),
  });
  const resultado = await res.json().catch(() => ({}));
  if (!res.ok || resultado.error) {
    throw new Error(`Apps Script rechazó la petición: ${resultado.error ?? res.status}`);
  }
  return resultado;
}

// Crea el evento y devuelve su id, o null si la integración no está configurada.
export async function crearEventoCalendario(env, reserva) {
  const resultado = await llamarScript(env, {
    accion: "crear",
    fecha: reserva.fecha,
    hora: reserva.hora,
    duracionMinutos: HORARIO.duracionMinutos,
    nombre: reserva.nombre,
    servicio: reserva.servicio,
    telefono: reserva.telefono,
    email: reserva.email,
  });
  return resultado?.id ?? null;
}

// Borra el evento del calendario. Si falla, no interrumpe la anulación.
export async function borrarEventoCalendario(env, idEvento) {
  if (!idEvento) return;
  try {
    await llamarScript(env, { accion: "borrar", id: idEvento });
  } catch (err) {
    console.error("No se pudo borrar el evento del calendario", err);
  }
}
