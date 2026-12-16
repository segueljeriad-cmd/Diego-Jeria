// Página de anulación de una reserva, abierta desde el enlace del correo.
import { escapeHtml, formatearFecha, nombreParaCorreo } from "./correos.js";

export function enlaceAnular(env, token) {
  return `${env.PUBLIC_API_URL}/anular?token=${encodeURIComponent(token)}`;
}

export function respuestaHtml(html, status = 200) {
  return new Response(html, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

function pagina(titulo, cuerpo, mostrarSitio = false) {
  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(titulo)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400..700;1,9..144,400..700&family=DM+Sans:wght@400..700&display=swap" rel="stylesheet">
  <style>
    .marca-nombre { position: relative; display: inline-block; font-family: 'Fraunces', Georgia, serif; font-size: 40px; font-weight: 500; line-height: 1.1; letter-spacing: 0.5px; }
    .marca-nombre::after { content: ''; position: absolute; left: 0; bottom: -10px; width: 46px; height: 2px; background: #94b08e; }
    .btn-mantener:hover { background: #dce4d7 !important; }
    .btn-anular:hover { background: #a93226 !important; }
    .pagina-anular { margin: 0; min-height: 100vh; box-sizing: border-box; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px 16px; background: #fafbf8; font-family: Georgia, 'Times New Roman', serif; color: #1f2421; }
    .tarjeta-anular { width: 100%; max-width: 460px; }
    .tarjeta-anular-caja { border-radius: 18px; overflow: hidden; box-shadow: 0 12px 32px rgba(46,71,54,0.12); text-align: left; }
    .cuerpo-anular { background: #ffffff; padding: 32px; margin: 0; }
    .sitio-anular { display: block; margin-top: 20px; text-align: center; font-family: 'DM Sans', Arial, sans-serif; font-size: 14px; color: #2e4736; text-decoration: none; }
    @media (max-width: 480px) {
      .marca-nombre { font-size: 32px !important; }
      .cuerpo-anular { padding: 24px 20px; }
      .pagina-anular { padding: 16px 12px; }
    }
  </style>
</head>
<body class="pagina-anular">
  <div class="tarjeta-anular">
    <div class="tarjeta-anular-caja">
    <header style="margin:0;background:#2e4736;color:#ffffff;padding:26px 26px 22px">
      <div class="marca-nombre">Diego Seguel</div>
      <div style="margin-top:18px;font-size:13px;color:#dce4d7;font-family:Arial,Helvetica,sans-serif">Masoterapia · Terapias complementarias</div>
    </header>
    <main class="cuerpo-anular">
      ${cuerpo}
      ${mostrarSitio ? '<a class="sitio-anular" href="https://www.diegoseguel.cl">www.diegoseguel.cl</a>' : ""}
    </main>
    </div>
  </div>
</body>
</html>`;
}

// Enlace de WhatsApp con un mensaje ya escrito para reagendar.
function linkReagendar(reserva) {
  const texto = `Hola Diego, quiero reagendar mi hora de ${reserva.servicio} del ${formatearFecha(reserva.fecha)} a las ${reserva.hora} hrs.`;
  return `https://wa.me/56979170914?text=${encodeURIComponent(texto)}`;
}

export function paginaConfirmar(reserva, token) {
  return pagina(
    "Anular hora",
    `<p style="margin:0 0 14px;font-size:17px;line-height:1.6">Hola <strong>${escapeHtml(nombreParaCorreo(reserva.nombre))}</strong>, ¿estás seguro que quieres anular tu hora? Esta acción liberará tu cupo inmediatamente.</p>
     <p style="margin:0 0 20px;color:#626661;line-height:1.6">Servicio: <strong>${escapeHtml(reserva.servicio)}</strong><br>
     Fecha: <strong>${escapeHtml(formatearFecha(reserva.fecha))}</strong><br>
     Hora: <strong>${escapeHtml(reserva.hora)} hrs</strong></p>
     <div style="display:flex;gap:12px">
       <a href="/mantener" class="btn-mantener" style="flex:1;display:block;box-sizing:border-box;text-align:center;text-decoration:none;white-space:nowrap;padding:14px 10px;border:1.5px solid #2e4736;border-radius:999px;background:#ffffff;color:#2e4736;font-weight:bold;font-size:14px">Quiero mantener mi hora</a>
       <form method="POST" action="/anular" style="flex:1;margin:0">
         <input type="hidden" name="token" value="${escapeHtml(token)}">
         <button type="submit" class="btn-anular" style="width:100%;padding:14px;border:none;border-radius:999px;background:#c0392b;color:#ffffff;font-weight:bold;font-size:15px;cursor:pointer">Sí, anular mi hora</button>
       </form>
     </div>
     <p style="margin:12px 0 0;text-align:center;font-size:13px;color:#626661">¿Prefieres cambiar la fecha? <a href="${escapeHtml(linkReagendar(reserva))}" target="_blank" rel="noopener" style="color:#2e4736;font-weight:bold;text-decoration:underline">Reagendar por WhatsApp</a></p>`
  );
}

export function paginaAnulada(reserva) {
  return pagina(
    "Hora anulada",
    `<h1 style="margin:0 0 12px;font-size:22px">Tu hora fue anulada</h1>
     <p style="margin:0;color:#626661;line-height:1.6">La hora del ${escapeHtml(formatearFecha(reserva.fecha))} a las ${escapeHtml(reserva.hora)} quedó liberada.
     Si quieres agendar otra, visita nuestra página.</p>`,
    true
  );
}

export function paginaNoEncontrada() {
  return pagina(
    "Enlace no válido",
    `<h1 style="margin:0 0 12px;font-size:22px">No encontramos esta reserva</h1>
     <p style="margin:0;color:#626661;line-height:1.6">El enlace no es válido o la hora ya fue anulada.
     Si necesitas ayuda, escríbenos por WhatsApp al +56 9 7917 0914.</p>`,
    true
  );
}

export function paginaMantenida() {
  return pagina(
    "Hora mantenida",
    `<h1 style="margin:0 0 12px;font-size:22px">Gracias por mantener tu hora agendada</h1>
     <p style="margin:0;color:#626661;line-height:1.6">Te esperamos. Si necesitas cambiarla, escríbenos por WhatsApp al +56 9 7917 0914.</p>`
  );
}

// Confirmación de asistencia desde el correo de recordatorio.
export function enlaceConfirmar(env, token) {
  return `${env.PUBLIC_API_URL}/confirmar?token=${encodeURIComponent(token)}`;
}

export async function confirmarPorToken(env, token) {
  if (typeof token !== "string" || token.length < 10) return paginaNoEncontrada();
  const reserva = await env.DB
    .prepare("SELECT id, fecha, hora, estado FROM reservas WHERE token = ?")
    .bind(token)
    .first();
  if (!reserva || reserva.estado !== "activa") return paginaNoEncontrada();
  await env.DB
    .prepare("UPDATE reservas SET confirmada_en = COALESCE(confirmada_en, datetime('now')) WHERE id = ?")
    .bind(reserva.id)
    .run();
  return pagina(
    "Hora confirmada",
    `<h1 style="margin:0 0 12px;font-size:22px">¡Gracias, tu hora está confirmada!</h1>
     <p style="margin:0;color:#626661;line-height:1.6">Te esperamos el ${escapeHtml(formatearFecha(reserva.fecha))} a las ${escapeHtml(reserva.hora)} hrs.
     Recuerda llegar 15 minutos antes para comenzar con tranquilidad.</p>`,
    true
  );
}
