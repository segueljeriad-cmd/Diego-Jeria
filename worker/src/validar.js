// Lógica pura de validación de reservas (sin efectos secundarios).

// HORARIO DE ATENCIÓN: lunes a viernes, 08:00 a 20:00.
// dias: 0 = domingo ... 6 = sábado
export const HORARIO = {
  dias: [1, 2, 3, 4, 5],
  inicio: "08:00",
  fin: "20:00",
  duracionMinutos: 60,
};

const REGEX_FECHA = /^\d{4}-\d{2}-\d{2}$/;
const REGEX_HORA = /^\d{2}:\d{2}$/;

export function esFechaValida(fecha) {
  if (typeof fecha !== "string" || !REGEX_FECHA.test(fecha)) return false;
  const [anio, mes, dia] = fecha.split("-").map(Number);
  const d = new Date(Date.UTC(anio, mes - 1, dia));
  return d.getUTCFullYear() === anio && d.getUTCMonth() === mes - 1 && d.getUTCDate() === dia;
}

export function aMinutos(hora) {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
}

// Lista de horas de inicio posibles según HORARIO (ej: "09:00", "10:00", ...)
export function horasPosibles() {
  const horas = [];
  for (let min = aMinutos(HORARIO.inicio); min + HORARIO.duracionMinutos <= aMinutos(HORARIO.fin); min += HORARIO.duracionMinutos) {
    const h = String(Math.floor(min / 60)).padStart(2, "0");
    const m = String(min % 60).padStart(2, "0");
    horas.push(`${h}:${m}`);
  }
  return horas;
}

export function esDiaAtendido(fecha) {
  const dia = new Date(`${fecha}T00:00:00Z`).getUTCDay();
  return HORARIO.dias.includes(dia);
}

export function esHoraValida(hora) {
  return typeof hora === "string" && REGEX_HORA.test(hora) && horasPosibles().includes(hora);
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

  if (!esHoraValida(hora)) errores.push("Hora fuera del horario de atención");

  if (esFechaValida(fecha) && esHoraValida(hora) && !esFechaFutura(fecha, hora, ahora)) {
    errores.push("La hora ya pasó");
  }

  if (typeof nombre !== "string" || nombre.trim().length < 2 || nombre.length > LIMITE_TEXTO) {
    errores.push("Nombre inválido");
  }

  // Celular chileno: +569 seguido de 8 dígitos, que no pueden empezar con 0, 1 ni 2.
  if (!esEmailValido(email)) {
    errores.push("Correo inválido");
  }

  if (typeof telefono !== "string" || !/^\+569[3-9][0-9]{7}$/.test(telefono.replace(/\s/g, ""))) {
    errores.push("Teléfono inválido");
  }

  if (typeof servicio !== "string" || servicio.trim().length === 0 || servicio.length > LIMITE_TEXTO) {
    errores.push("Servicio inválido");
  }

  return { ok: errores.length === 0, errores };
}
