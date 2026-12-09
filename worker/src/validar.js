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

export function esEmailValido(email) {
  return typeof email === "string" && email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function validarReserva(datos, ahora = new Date()) {
  const errores = [];
  const { fecha, hora, nombre, telefono, email, servicio } = datos ?? {};

  if (!esFechaValida(fecha)) errores.push("Fecha inválida");
  else if (!esDiaAtendido(fecha)) errores.push("Día no atendido");

  if (!esHoraValida(fecha, hora)) errores.push("Hora fuera del horario de atención");

  if (esFechaValida(fecha) && esHoraValida(fecha, hora) && !esFechaFutura(fecha, hora, ahora)) {
    errores.push("La hora ya pasó");
  }

  if (typeof nombre !== "string" || nombre.trim().length < 2 || nombre.length > LIMITE_TEXTO) {
    errores.push("Nombre inválido");
  }

  if (!esEmailValido(email)) {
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
