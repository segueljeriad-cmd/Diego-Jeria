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
// Fecha con día de la semana: "martes, 15 de diciembre de 2026"
export function formatearFechaConDia(fechaISO) {
  const [anio, mes, dia] = fechaISO.split("-").map(Number);
  const fecha = new Date(Date.UTC(anio, mes - 1, dia, 12));
  const diaSemana = new Intl.DateTimeFormat("es-CL", { weekday: "long", timeZone: "UTC" }).format(fecha);
  return `${diaSemana}, ${formatearFecha(fechaISO)}`;
}

export function formatearFecha(fechaISO) {
  const [anio, mes, dia] = fechaISO.split("-").map(Number);
  return `${dia} de ${MESES[mes - 1]} de ${anio}`;
}

// Nombre para el saludo: primera letra de cada palabra en mayúscula, el resto en minúscula.
// Solo afecta al correo; en la base de datos el nombre se guarda tal como lo escribió el cliente.
export function nombreParaCorreo(nombre) {
  return String(nombre)
    .toLocaleLowerCase("es-CL")
    .replace(/(^|\s)(\S)/gu, (_, espacio, letra) => espacio + letra.toLocaleUpperCase("es-CL"));
}

export const DIRECCION = "Av. Vicuña Mackenna 7255, Edificio Bellavista";
const MAPS_URL = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(`${DIRECCION}, La Florida, Región Metropolitana, Chile`);
const PIE_TEXTO = "Diego Seguel\nMasoterapia y terapias complementarias\nContáctanos: +56 9 7917 0914";

export function textoConfirmacion(reserva, linkAnular) {
  return [
    `Hola ${nombreParaCorreo(reserva.nombre)},`,
    "",
    "Tu sesión quedó reservada con éxito:",
    "",
    `Servicio: ${reserva.servicio}`,
    `Fecha: ${formatearFechaConDia(reserva.fecha)}`,
    `Hora: ${reserva.hora} hrs`,
    `Duración: ${reserva.duracion} minutos (aproximadamente)`,
    `Precio: ${reserva.precio}`,
    `Dirección: ${DIRECCION}`,
    `Ver en Google Maps: ${MAPS_URL}`,
    "Oficina: Te enviaremos la oficina un día antes.",
    "",
    "Te esperamos 15 minutos antes para comenzar con tranquilidad; te enviaremos un recordatorio el día anterior.",
    linkAnular ? `Si no puedes asistir, anula tu hora aquí: ${linkAnular}` : "",
    "",
    "Te esperamos,",
    PIE_TEXTO,
  ].filter((l, i, arr) => !(l === "" && arr[i - 1] === "")).join("\n");
}

export function textoRecordatorio(reserva, linkAnular) {
  return [
    `Hola ${nombreParaCorreo(reserva.nombre)},`,
    "",
    `Te recordamos tu sesión de ${reserva.servicio} mañana ${formatearFecha(reserva.fecha)} a las ${reserva.hora}.`,
    `Precio: ${reserva.precio}`,
    `Dirección: ${DIRECCION}`,
    ...(reserva.oficina ? [`Oficina: ${reserva.oficina}`] : []),
    `Ver en Google Maps: ${MAPS_URL}`,
    "",
    "Te pedimos llegar unos 15 minutos antes de tu hora, así podemos comenzar con tranquilidad.",
    "",
    linkAnular ? `Confirma tu asistencia aquí: ${linkAnular}` : "",
    "",
    "Te esperamos,",
    PIE_TEXTO,
  ].filter((l, i, arr) => !(l === "" && arr[i - 1] === "")).join("\n");
}

// Plantilla HTML con estilos en línea (los correos no admiten hojas de estilo externas).
export function plantillaCorreo({ titulo, intro, detalles, linkAnular, textoBoton = "Anular", nota = "Si no puedes asistir, puedes anular tu hora con este botón." }) {
  const filas = detalles
    .map(([etiqueta, valor]) => {
      const fila =
        `<tr><td style="padding:10px 0;color:#626661;width:90px;font-size:14px">${escapeHtml(etiqueta)}</td>` +
        `<td style="padding:10px 0;font-weight:bold;color:#1f2421;font-size:15px">${escapeHtml(valor)}</td></tr>`;
      if (etiqueta !== "Dirección") return fila;
      return fila + `<tr><td></td><td style="padding:0 0 12px"><a href="${escapeHtml(MAPS_URL)}" style="display:inline-block;padding:8px 18px;border-radius:999px;border:1px solid #2e4736;color:#2e4736;text-decoration:none;font-weight:bold;font-size:13px">Cómo llegar</a></td></tr>`;
    })
    .join("");

  const boton = linkAnular
    ? `<p style="margin:30px 0 0;text-align:center">
         <a href="${escapeHtml(linkAnular)}" style="display:inline-block;padding:14px 32px;border-radius:999px;background:#2e4736;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px">${escapeHtml(textoBoton)}</a>
       </p>
       <p style="margin:12px 0 0;text-align:center;font-size:12px;color:#626661">${escapeHtml(nota)}</p>`
    : "";

  return `<!doctype html>
<html lang="es">
<body style="margin:0;padding:24px 12px;background:#fafbf8;font-family:Georgia,"Times New Roman",serif">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
    <tr><td align="center">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background:#ffffff;border-radius:18px;overflow:hidden">
        <tr><td style="background-color:#2e4736;padding:28px 32px;color:#ffffff">
          <div style="font-size:24px;font-weight:bold">Diego Seguel</div>
          <div style="font-size:13px;color:#dce4d7;margin-top:4px">Masoterapia · Terapias complementarias</div>
        </td></tr>
        <tr><td style="padding:32px">
          <h1 style="margin:0 0 12px;font-size:22px;color:#1f2421">${escapeHtml(titulo)}</h1>
          <p style="margin:0 0 20px;color:#626661;line-height:1.6;font-size:15px">${escapeHtml(intro)}</p>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-top:1px solid #dce4d7;border-bottom:1px solid #dce4d7">${filas}</table>
          ${boton}
        </td></tr>
        <tr><td style="background:#2e4736;color:#ffffff;padding:28px 32px;text-align:center;line-height:1.5">
          <div style="font-size:18px;font-weight:bold">Diego Seguel</div>
          <div style="font-size:13px;color:#dce4d7;margin-top:4px">Masoterapia · Terapias complementarias</div>
          <div style="margin:18px auto 0;padding-top:16px;border-top:1px solid #4a6453;font-size:15px">
            <span style="color:#dce4d7">Contáctanos</span>
            <a href="tel:+56979170914" style="display:block;margin-top:4px;color:#94b08e;font-size:20px;font-weight:bold;text-decoration:none">+56 9 7917 0914</a>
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
    intro: `Hola ${nombreParaCorreo(reserva.nombre)}, tu hora quedó agendada. Te esperamos 15 minutos antes para comenzar con tranquilidad; te enviaremos un recordatorio el día anterior.`,
    detalles: [
      ["Servicio", reserva.servicio],
      ["Fecha", formatearFechaConDia(reserva.fecha)],
      ["Hora", `${reserva.hora} hrs`],
      ["Duración", `${reserva.duracion} minutos (aproximadamente)`],
      ["Precio", reserva.precio],
      ["Dirección", DIRECCION],
      ["Oficina", "Te enviaremos la oficina un día antes."],
    ],
    linkAnular,
  });
}

export function htmlRecordatorio(reserva, linkAnular) {
  return plantillaCorreo({
    titulo: "Recordatorio: tu sesión es mañana",
    intro: `Hola ${nombreParaCorreo(reserva.nombre)}, te esperamos mañana para tu sesión. Te pedimos llegar unos 15 minutos antes de tu hora, así podemos comenzar con tranquilidad.`,
    detalles: [
      ["Servicio", reserva.servicio],
      ["Fecha", formatearFechaConDia(reserva.fecha)],
      ["Hora", `${reserva.hora} hrs`],
      ["Precio", reserva.precio],
      ["Dirección", DIRECCION],
      ...(reserva.oficina ? [["Oficina", reserva.oficina]] : []),
    ],
    linkAnular,
    textoBoton: "Confirmar",
    nota: "Confirma tu asistencia con este botón.",
  });
}
