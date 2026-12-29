import { esIconoValido, svgIcono } from "./iconos.js";

// Servicios de la agenda: los guarda la base de datos y los usan el sitio (lista pública)
// y el panel de administración (agregar, modificar y eliminar).

export const CATEGORIAS = ["masajes", "terapias"];
export const DURACION_MIN = 15;
export const DURACION_MAX = 240;
const LIMITE_NOMBRE = 80;
const LIMITE_DESCRIPCION = 1000;

// Valida y normaliza los datos de un servicio. Devuelve { ok, errores, datos }.
export function validarServicio(entrada) {
  const errores = [];
  const nombre = String(entrada?.nombre ?? "").trim();
  const categoria = String(entrada?.categoria ?? "");
  const descripcion = String(entrada?.descripcion ?? "").trim();
  const precioTexto = String(entrada?.precio ?? "").trim();
  const duracionTexto = String(entrada?.duracion ?? "").trim();
  const ordenTexto = String(entrada?.orden ?? "").trim();
  const icono = String(entrada?.icono ?? "").trim();

  if (nombre.length < 2 || nombre.length > LIMITE_NOMBRE) errores.push("El nombre debe tener entre 2 y 80 caracteres.");
  if (!CATEGORIAS.includes(categoria)) errores.push("Elige una categoría válida.");
  if (descripcion.length > LIMITE_DESCRIPCION) errores.push("La descripción no puede superar 1000 caracteres.");

  let precio = null;
  if (precioTexto !== "") {
    if (!/^\d+$/.test(precioTexto) || Number(precioTexto) > 99999999) errores.push("El precio debe ser un número entero en pesos.");
    else precio = Number(precioTexto);
  }

  const duracion = Number(duracionTexto);
  if (!Number.isInteger(duracion) || duracion < DURACION_MIN || duracion > DURACION_MAX) {
    errores.push(`La duración debe ser entre ${DURACION_MIN} y ${DURACION_MAX} minutos.`);
  }

  let orden = 0;
  if (ordenTexto !== "") {
    if (!/^\d{1,3}$/.test(ordenTexto)) errores.push("El orden debe ser un número entre 0 y 999.");
    else orden = Number(ordenTexto);
  }

  if (!esIconoValido(icono)) errores.push("Elige un ícono de la lista.");

  return {
    ok: errores.length === 0,
    errores,
    datos: { nombre, categoria, descripcion, precio, duracion, orden, icono },
  };
}

export const TIPOS_IMAGEN = ["image/jpeg", "image/png", "image/webp"];
export const MAX_IMAGEN_BYTES = 400 * 1024;

// Devuelve un mensaje de error si la imagen no sirve, o null si está bien.
export function validarImagen(archivo) {
  if (!TIPOS_IMAGEN.includes(archivo.type)) return "La imagen debe ser JPG, PNG o WebP.";
  if (archivo.size > MAX_IMAGEN_BYTES) return "La imagen no puede superar los 400 KB.";
  return null;
}

export async function listarServicios(env) {
  const { results } = await env.DB
    .prepare("SELECT id, nombre, categoria, descripcion, precio, duracion_minutos, orden, icono, imagen_tipo FROM servicios")
    .all();
  // Orden alfabético (con tildes y ñ) dentro de cada categoría.
  return results.sort(
    (x, y) => x.categoria.localeCompare(y.categoria, "es") || x.nombre.localeCompare(y.nombre, "es", { sensitivity: "base" })
  );
}

export async function obtenerServicio(env, id) {
  return await env.DB
    .prepare("SELECT id, nombre, categoria, descripcion, precio, duracion_minutos, orden, icono, imagen_tipo FROM servicios WHERE id = ?")
    .bind(id)
    .first();
}

// Devuelve la duración del servicio por su nombre, o null si no existe.
export async function duracionDeServicio(env, nombre) {
  const fila = await env.DB
    .prepare("SELECT duracion_minutos FROM servicios WHERE nombre = ?")
    .bind(nombre)
    .first();
  return fila ? fila.duracion_minutos : null;
}

export async function precioDeServicio(env, nombre) {
  const fila = await env.DB
    .prepare("SELECT precio FROM servicios WHERE nombre = ?")
    .bind(nombre)
    .first();
  return fila ? fila.precio : null;
}

// Íconos ya usados por otros servicios: { clave: nombre del servicio }. Se excluye el servicio indicado.
export async function iconosOcupados(env, idExcluir = null) {
  const { results } = await env.DB
    .prepare("SELECT id, nombre, icono FROM servicios WHERE icono IS NOT NULL")
    .all();
  const ocupados = {};
  for (const fila of results) {
    if (idExcluir !== null && Number(fila.id) === Number(idExcluir)) continue;
    ocupados[fila.icono] = fila.nombre;
  }
  return ocupados;
}

// Crea o actualiza un servicio. Lanza "NOMBRE_REPETIDO" si el nombre ya existe.
// imagen: undefined = no cambia, "quitar" = borra la imagen, { bytes, tipo } = la reemplaza.
export async function guardarServicio(env, id, datos, imagen) {
  try {
    const subir = imagen && imagen !== "quitar";
    if (id) {
      const cambioImagen = imagen === "quitar" ? ", imagen = NULL, imagen_tipo = NULL" : subir ? ", imagen = ?, imagen_tipo = ?" : "";
      const binds = [datos.nombre, datos.categoria, datos.descripcion, datos.precio, datos.duracion, datos.orden, datos.icono];
      if (subir) binds.push(new Uint8Array(imagen.bytes), imagen.tipo);
      binds.push(id);
      await env.DB
        .prepare("UPDATE servicios SET nombre = ?, categoria = ?, descripcion = ?, precio = ?, duracion_minutos = ?, orden = ?, icono = ?" + cambioImagen + " WHERE id = ?")
        .bind(...binds)
        .run();
    } else {
      const binds = [datos.nombre, datos.categoria, datos.descripcion, datos.precio, datos.duracion, datos.orden, datos.icono];
      let columnas = "";
      let marcas = "";
      if (subir) {
        columnas = ", imagen, imagen_tipo";
        marcas = ", ?, ?";
        binds.push(new Uint8Array(imagen.bytes), imagen.tipo);
      }
      await env.DB
        .prepare("INSERT INTO servicios (nombre, categoria, descripcion, precio, duracion_minutos, orden, icono" + columnas + ") VALUES (?, ?, ?, ?, ?, ?, ?" + marcas + ")")
        .bind(...binds)
        .run();
    }
  } catch (err) {
    const mensaje = String(err?.message ?? err);
    if (mensaje.includes("idx_servicios_icono")) throw new Error("ICONO_EN_USO");
    if (mensaje.includes("UNIQUE")) throw new Error("NOMBRE_REPETIDO");
    throw err;
  }
}

// Imagen de un servicio para la ruta pública /servicios/imagen/:id.
export async function obtenerImagen(env, id) {
  return await env.DB
    .prepare("SELECT imagen, imagen_tipo FROM servicios WHERE id = ?")
    .bind(id)
    .first();
}

export async function eliminarServicio(env, id) {
  await env.DB.prepare("DELETE FROM servicios WHERE id = ?").bind(id).run();
}

// Formato de precio para mostrar: 25000 -> "$25.000"; null -> "Por definir".
export function formatearPrecio(precio) {
  if (precio === null || precio === undefined) return "Por definir";
  const pesos = String(Math.round(Number(precio))).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `$${pesos}`;
}
