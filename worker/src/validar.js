// Lógica pura de validación de reservas (sin efectos secundarios).

// HORARIO DE ATENCIÓN (definitivo): horas de inicio de cada sesión, según el día.
// Clave = día de la semana (0 = domingo ... 6 = sábado). Cada sesión dura 45 minutos.
// Lunes, sábado y domingo no se atiende.
export const HORAS_POR_DIA = {
  2: ["19:15", "20:15"], // martes
  3: ["19:15", "20:15"], // miércoles
  4: ["19:15", "20:15"], // jueves
  5: ["17:15", "18:15", "19:15", "20:15"], // viernes
};


const REGEX_FECHA = /^\d{4}-\d{2}-\d{2}$/;
const REGEX_HORA = /^\d{2}:\d{2}$/;

export function esFechaValida(fecha) {
  if (typeof fecha !== "string" || !REGEX_FECHA.test(fecha)) return false;
  const [anio, mes, dia] = fecha.split("-").map(Number);
  const d = new Date(Date.UTC(anio, mes - 1, dia));
  return d.getUTCFullYear() === anio && d.getUTCMonth() === mes - 1 && d.getUTCDate() === dia;
}

// Horas de inicio que se ofrecen en una fecha (lista vacía si no se atiende).
export function horasDelDia(fecha) {
  if (!esFechaValida(fecha)) return [];
  const dia = new Date(`${fecha}T00:00:00Z`).getUTCDay();
  return HORAS_POR_DIA[dia] ?? [];
}

export function esDiaAtendido(fecha) {
  return horasDelDia(fecha).length > 0;
}

export function esHoraValida(fecha, hora) {
  return typeof hora === "string" && REGEX_HORA.test(hora) && horasDelDia(fecha).includes(hora);
}

// ahora: Date. Se compara en hora de Chile (America/Santiago), porque el Worker
// corre en UTC y la agenda se maneja en hora local.
export function esFechaFutura(fecha, hora, ahora) {
  // "AAAA-MM-DD HH:MM" en hora de Chile; el orden alfabético coincide con el cronológico.
  const ahoraChile = ahora.toLocaleString("sv-SE", { timeZone: "America/Santiago" }).slice(0, 16);
  return `${fecha} ${hora}` > ahoraChile;
}

const LIMITE_TEXTO = 100;
const LIMITE_NOMBRE = 30;
const REGEX_NOMBRE = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+(?: [A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+)*$/;

// Solo letras y espacios entre palabras; entre 2 y 30 caracteres.
export function esNombreValido(nombre) {
  const limpio = nombre.trim();
  return limpio.length >= 2 && limpio.length <= LIMITE_NOMBRE && REGEX_NOMBRE.test(limpio);
}

// Correo: la parte antes de @ no puede empezar ni terminar con punto ni tener dos puntos seguidos;
// el dominio debe tener etiquetas alfanuméricas y un dominio de nivel superior de 2 letras o más.
const REGEX_EMAIL = /^[A-Za-z0-9][A-Za-z0-9_%+-]*(?:\.[A-Za-z0-9_%+-]+)*@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)*\.[A-Za-z]{2,}$/;

export function esEmailValido(email) {
  return typeof email === "string" && email.length <= 254 && REGEX_EMAIL.test(email.trim());
}

// Días hábiles (lunes a viernes) de anticipación para agendar: la primera fecha posible es el tercer día hábil después de hoy.
export function fechaMinimaReserva(ahora = new Date()) {
  const hoy = ahora.toLocaleDateString("sv-SE", { timeZone: "America/Santiago" });
  const d = new Date(`${hoy}T12:00:00Z`);
  let contados = 0;
  while (contados < 3) {
    d.setUTCDate(d.getUTCDate() + 1);
    const dia = d.getUTCDay();
    if (dia !== 0 && dia !== 6) contados++;
  }
  return d.toISOString().slice(0, 10);
}

export function validarReserva(datos, ahora = new Date(), opciones = {}) {
  const errores = [];
  const { fecha, hora, nombre, telefono, email, servicio } = datos ?? {};

  if (!esFechaValida(fecha)) errores.push("Fecha inválida");
  else if (!esDiaAtendido(fecha)) errores.push("Día no atendido");

  if (!esHoraValida(fecha, hora)) errores.push("Hora fuera del horario de atención");

  if (esFechaValida(fecha) && !opciones.sinAnticipo && fecha < fechaMinimaReserva(ahora)) {
    errores.push("Las horas se agendan con al menos 3 días hábiles de anticipación");
  }

  if (esFechaValida(fecha) && esHoraValida(fecha, hora) && !esFechaFutura(fecha, hora, ahora)) {
    errores.push("La hora ya pasó");
  }

  if (typeof nombre !== "string" || !esNombreValido(nombre)) {
    errores.push("Nombre inválido");
  }

  if (!opciones.omitirPolitica && datos?.politicaAceptada !== true) {
    errores.push("Debes aceptar la Política de privacidad para agendar");
  }

  // El correo es opcional solo cuando el administrador agrega la hora (cliente que pidió por teléfono).
  const correoVacio = typeof email !== "string" || email.trim() === "";
  if (!(opciones.emailOpcional && correoVacio) && !esEmailValido(email)) {
    errores.push("Correo inválido");
  }

  // Celular chileno: +569 seguido de 8 dígitos, que no pueden empezar con 0, 1 ni 2.
  if (typeof telefono !== "string" || !/^\+569[3-9][0-9]{7}$/.test(telefono.replace(/\s/g, ""))) {
    errores.push("Teléfono inválido");
  }

  if (typeof servicio !== "string" || servicio.trim().length === 0 || servicio.length > LIMITE_TEXTO) {
    errores.push("Servicio inválido");
  }

  return { ok: errores.length === 0, errores };
}

// Nombre con formato fijo: primera letra de cada palabra en mayúscula, el resto en minúscula.
export function formatearNombre(nombre) {
  return String(nombre ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("es-CL")
    .replace(/(^|\s)(\S)/gu, (_, espacio, letra) => espacio + letra.toLocaleUpperCase("es-CL"));
}
