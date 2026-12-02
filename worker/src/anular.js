// Página de anulación de una reserva, abierta desde el enlace del correo.
import { escapeHtml, formatearFecha } from "./correos.js";

export function enlaceAnular(env, token) {
  return `${env.PUBLIC_API_URL}/anular?token=${encodeURIComponent(token)}`;
}

export function respuestaHtml(html, status = 200) {
  return new Response(html, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

function pagina(titulo, cuerpo) {
  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(titulo)}</title>
</head>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:20px;background:#fbf8f4;font-family:Arial,Helvetica,sans-serif;color:#2d2a32">
  <main style="background:#ffffff;max-width:460px;width:100%;padding:32px;border-radius:18px;box-shadow:0 12px 32px rgba(45,42,50,0.12)">
    ${cuerpo}
  </main>
</body>
</html>`;
}

export function paginaConfirmar(reserva, token) {
  return pagina(
    "Anular hora",
    `<h1 style="margin:0 0 12px;font-size:22px">¿Anular tu hora?</h1>
     <p style="margin:0 0 20px;color:#6b6672;line-height:1.6">Servicio: <strong>${escapeHtml(reserva.servicio)}</strong><br>
     Fecha: <strong>${escapeHtml(formatearFecha(reserva.fecha))}</strong><br>
     Hora: <strong>${escapeHtml(reserva.hora)}</strong></p>
     <form method="POST" action="/anular">
       <input type="hidden" name="token" value="${escapeHtml(token)}">
       <button type="submit" style="width:100%;padding:14px;border:none;border-radius:999px;background:#c0392b;color:#ffffff;font-weight:bold;font-size:15px;cursor:pointer">Sí, anular mi hora</button>
     </form>`
  );
}

export function paginaAnulada(reserva) {
  return pagina(
    "Hora anulada",
    `<h1 style="margin:0 0 12px;font-size:22px">Tu hora fue anulada</h1>
     <p style="margin:0;color:#6b6672;line-height:1.6">La hora del ${escapeHtml(formatearFecha(reserva.fecha))} a las ${escapeHtml(reserva.hora)} quedó liberada.
     Si quieres agendar otra, visita nuestra página.</p>`
  );
}

export function paginaNoEncontrada() {
  return pagina(
    "Enlace no válido",
    `<h1 style="margin:0 0 12px;font-size:22px">No encontramos esta reserva</h1>
     <p style="margin:0;color:#6b6672;line-height:1.6">El enlace no es válido o la hora ya fue anulada.
     Si necesitas ayuda, escríbenos por WhatsApp al +56 9 7917 0914.</p>`
  );
}
