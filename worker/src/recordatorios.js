// Recordatorios por correo: se envían el día anterior a la cita.
// Se ejecuta con un Cron Trigger diario (ver wrangler.toml).
import { textoRecordatorio, htmlRecordatorio } from "./correos.js";
import { enlaceConfirmar } from "./anular.js";
import { formatearPrecio } from "./servicios.js";

// Dada una fecha AAAA-MM-DD, devuelve el día siguiente en el mismo formato.
export function fechaSiguiente(fechaISO) {
  const d = new Date(`${fechaISO}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

// Fecha de hoy en Chile, en formato AAAA-MM-DD.
export function hoyEnChile(ahora = new Date()) {
  return ahora.toLocaleDateString("sv-SE", { timeZone: "America/Santiago" });
}

// Envía un correo con Resend. Devuelve true si el envío fue aceptado.
export async function enviarCorreo(env, para, asunto, texto, html) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM,
      reply_to: "reservas@diegoseguel.cl",
      to: [para],
      subject: asunto,
      text: texto,
      ...(html ? { html } : {}),
    }),
  });
  if (!res.ok) {
    console.error("Resend rechazó el correo", res.status, await res.text());
  }
  return res.ok;
}

export async function enviarRecordatorios(env, ahora = new Date()) {
  const manana = fechaSiguiente(hoyEnChile(ahora));
  const { results } = await env.DB
    .prepare(
      "SELECT id, fecha, hora, nombre, servicio, email, token, oficina, precio FROM reservas " +
      "WHERE fecha = ? AND estado = 'activa' AND recordatorio_enviado = 0 AND email IS NOT NULL AND oficina IS NOT NULL AND oficina <> ''"
    )
    .bind(manana)
    .all();

  let enviados = 0;
  for (const reserva of results) {
    const link = reserva.token ? enlaceConfirmar(env, reserva.token) : null;
    const datosCorreo = { ...reserva, precio: formatearPrecio(reserva.precio) };
    const ok = await enviarCorreo(
      env,
      reserva.email,
      "Recordatorio de tu sesión mañana",
      textoRecordatorio(datosCorreo, link),
      htmlRecordatorio(datosCorreo, link)
    );
    if (ok) {
      await env.DB
        .prepare("UPDATE reservas SET recordatorio_enviado = 1 WHERE id = ?")
        .bind(reserva.id)
        .run();
      enviados++;
    }
  }
  return { fecha: manana, total: results.length, enviados };
}
