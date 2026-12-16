import { validarReserva, esFechaValida, horasDelDia, formatearNombre } from "./validar.js";
import { listarServicios, duracionDeServicio, formatearPrecio, obtenerImagen } from "./servicios.js";
import { svgIcono } from "./iconos.js";
import { origenPermitido } from "./cors.js";
import { enviarRecordatorios, enviarCorreo } from "./recordatorios.js";
import { textoConfirmacion, htmlConfirmacion } from "./correos.js";
import { rutaAdmin } from "./admin.js";
import { borrarEventoCalendario } from "./calendario.js";
import { guardarReserva } from "./reservar.js";
import {
  enlaceAnular,
  respuestaHtml,
  paginaConfirmar,
  paginaAnulada,
  paginaMantenida,
  paginaNoEncontrada,
  confirmarPorToken,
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
  const { status, cuerpo } = await guardarReserva(env, datos);
  return respuesta(cuerpo, status, env);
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

    // Imagen de un servicio (solo si tiene una subida desde el panel).
    const coincideImagen = url.pathname.match(/^\/servicios\/imagen\/(\d+)$/);
    if (coincideImagen && request.method === "GET") {
      const fila = await obtenerImagen(env, Number(coincideImagen[1]));
      if (!fila?.imagen || !fila.imagen_tipo) return new Response("No encontrada", { status: 404 });
      // Imágenes guardadas antes como lista de números separados por comas se convierten a bytes.
      // D1 puede devolver el binario como lista de números; se convierte a bytes para no servir texto.
      const bruto = fila.imagen;
      const cuerpo = typeof bruto === "string"
        ? Uint8Array.from(bruto.split(",").map(Number))
        : Array.isArray(bruto) ? Uint8Array.from(bruto) : bruto;
      return new Response(cuerpo, {
        headers: {
          "Content-Type": fila.imagen_tipo,
          "Cache-Control": "public, max-age=300",
          "X-Content-Type-Options": "nosniff",
          "Access-Control-Allow-Origin": "*",
        },
      });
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
        imagenUrl: s.imagen_tipo ? `${url.origin}/servicios/imagen/${s.id}` : null,
      }));
      return respuesta({ servicios }, 200, env);
    }

    if (url.pathname === "/reservas" && request.method === "POST") {
      return crearReserva(request, env);
    }

    if (url.pathname === "/anular" && request.method === "GET") {
      return anularGet(url, env);
    }

    if (url.pathname === "/confirmar" && request.method === "GET") {
      return respuestaHtml(await confirmarPorToken(env, url.searchParams.get("token")));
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
