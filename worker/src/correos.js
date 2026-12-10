// Textos y plantillas HTML de los correos (sin efectos secundarios).

const MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

export function escapeHtml(texto) {
  return String(texto)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// "2026-12-07" -> "7 de diciembre de 2026"
export function formatearFecha(fechaISO) {
  const [anio, mes, dia] = fechaISO.split("-").map(Number);
  return `${dia} de ${MESES[mes - 1]} de ${anio}`;
}

const PIE_TEXTO = "Diego Jeria\nMasoterapeuta y terapeuta\nContáctanos: +56 9 7917 0914";

export function textoConfirmacion(reserva, linkAnular) {
  return [
    `Hola ${reserva.nombre},`,
    "",
    "Tu sesión quedó reservada con éxito:",
    "",
    `Servicio: ${reserva.servicio}`,
    `Fecha: ${formatearFecha(reserva.fecha)}`,
    `Hora: ${reserva.hora}`,
    `Duración: ${reserva.duracion} minutos`,
    "",
    "Te pedimos llegar unos 15 minutos antes de tu hora, así podemos comenzar con tranquilidad.",
    "Te enviaremos un recordatorio el día anterior a tu sesión.",
    linkAnular ? `Si no puedes asistir, anula tu hora aquí: ${linkAnular}` : "",
    "",
    "Te esperamos,",
    PIE_TEXTO,
  ].filter((l, i, arr) => !(l === "" && arr[i - 1] === "")).join("\n");
}

export function textoRecordatorio(reserva, linkAnular) {
  return [
    `Hola ${reserva.nombre},`,
    "",
    `Te recordamos tu sesión de ${reserva.servicio} mañana ${formatearFecha(reserva.fecha)} a las ${reserva.hora}.`,
    "",
    "Te pedimos llegar unos 15 minutos antes de tu hora, así podemos comenzar con tranquilidad.",
    "",
    linkAnular ? `Si no puedes asistir, anula tu hora aquí: ${linkAnular}` : "",
    "",
    "Te esperamos,",
    PIE_TEXTO,
  ].filter((l, i, arr) => !(l === "" && arr[i - 1] === "")).join("\n");
}

// Plantilla HTML con estilos en línea (los correos no admiten hojas de estilo externas).
export function plantillaCorreo({ titulo, intro, detalles, linkAnular }) {
  const filas = detalles
    .map(
      ([etiqueta, valor]) =>
        `<tr><td style="padding:10px 0;color:#626661;width:90px;font-size:14px">${escapeHtml(etiqueta)}</td>` +
        `<td style="padding:10px 0;font-weight:bold;color:#1f2421;font-size:15px">${escapeHtml(valor)}</td></tr>`
    )
    .join("");

  const boton = linkAnular
    ? `<p style="margin:30px 0 0;text-align:center">
         <a href="${escapeHtml(linkAnular)}" style="display:inline-block;padding:14px 32px;border-radius:999px;background:#2e4736;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px">Anular</a>
       </p>
       <p style="margin:12px 0 0;text-align:center;font-size:12px;color:#626661">Si no puedes asistir, puedes anular tu hora con este botón.</p>`
    : "";

  return `<!doctype html>
<html lang="es">
<body style="margin:0;padding:24px 12px;background:#f7f9f3;font-family:Arial,Helvetica,sans-serif">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
    <tr><td align="center">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background:#ffffff;border-radius:18px;overflow:hidden">
        <tr><td style="background-color:#2e4736;background-image:linear-gradient(135deg,#2e4736,#22382b);padding:28px 32px;color:#ffffff">
          <div style="font-size:24px;font-weight:bold">Diego Jeria</div>
          <div style="font-size:13px;opacity:0.9;margin-top:4px">Masoterapia · Terapias complementarias</div>
        </td></tr>
        <tr><td style="padding:32px">
          <h1 style="margin:0 0 12px;font-size:22px;color:#1f2421">${escapeHtml(titulo)}</h1>
          <p style="margin:0 0 20px;color:#626661;line-height:1.6;font-size:15px">${escapeHtml(intro)}</p>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-top:1px solid #eef1e6;border-bottom:1px solid #eef1e6">${filas}</table>
          ${boton}
        </td></tr>
        <tr><td style="background:#1f2421;color:#ffffff;padding:28px 32px;text-align:center;line-height:1.5">
          <div style="font-size:18px;font-weight:bold">Diego Jeria</div>
          <div style="font-size:13px;color:#c9cfbb;margin-top:4px">masoterapeuta y terapeuta</div>
          <div style="margin:18px auto 0;padding-top:16px;border-top:1px solid #1f2421;font-size:15px">
            <span style="color:#c9cfbb">Contáctanos</span>
            <a href="tel:+56979170914" style="display:block;margin-top:4px;color:#2e4736;font-size:20px;font-weight:bold;text-decoration:none">+56 9 7917 0914</a>
          </div>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export function htmlConfirmacion(reserva, linkAnular) {
  return plantillaCorreo({
    titulo: "Tu sesión está reservada",
    intro: `Hola ${reserva.nombre}, tu hora quedó agendada. Te pedimos llegar unos 15 minutos antes de tu hora, así podemos comenzar con tranquilidad. Te enviaremos un recordatorio el día anterior.`,
    detalles: [
      ["Servicio", reserva.servicio],
      ["Fecha", formatearFecha(reserva.fecha)],
      ["Hora", reserva.hora],
      ["Duración", `${reserva.duracion} minutos`],
    ],
    linkAnular,
  });
}

export function htmlRecordatorio(reserva, linkAnular) {
  return plantillaCorreo({
    titulo: "Recordatorio: tu sesión es mañana",
    intro: `Hola ${reserva.nombre}, te esperamos mañana para tu sesión. Te pedimos llegar unos 15 minutos antes de tu hora, así podemos comenzar con tranquilidad.`,
    detalles: [
      ["Servicio", reserva.servicio],
      ["Fecha", formatearFecha(reserva.fecha)],
      ["Hora", reserva.hora],
    ],
    linkAnular,
  });
}
