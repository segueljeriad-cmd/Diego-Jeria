import { test } from "node:test";
import assert from "node:assert/strict";
import { validarReserva, esFechaValida, horasDelDia, esDiaAtendido, esFechaFutura, esEmailValido } from "../src/validar.js";

// 2026-12-08 es martes. 2026-12-07 lunes, 2026-12-11 viernes, 2026-12-05 sábado, 2026-12-06 domingo.
const AHORA = new Date("2026-12-01T12:00:00");

const reservaBase = {
  fecha: "2026-12-08",
  hora: "19:15",
  nombre: "Ana Pérez",
  telefono: "+569 3123 4567",
  politicaAceptada: true,
  email: "ana@example.com",
  servicio: "Relajación",
};

test("acepta una reserva válida", () => {
  assert.deepEqual(validarReserva(reservaBase, AHORA), { ok: true, errores: [] });
});

test("rechaza fechas inexistentes", () => {
  assert.equal(esFechaValida("2026-02-30"), false);
  assert.equal(esFechaValida("2026-13-01"), false);
  assert.equal(esFechaValida("07-12-2026"), false);
  assert.equal(esFechaValida("2026-12-08"), true);
});

test("no atiende lunes, sábados ni domingos", () => {
  assert.equal(esDiaAtendido("2026-12-07"), false); // lunes
  assert.equal(esDiaAtendido("2026-12-05"), false); // sábado
  assert.equal(esDiaAtendido("2026-12-06"), false); // domingo
  const r = validarReserva({ ...reservaBase, fecha: "2026-12-07" }, AHORA);
  assert.equal(r.ok, false);
  assert.ok(r.errores.includes("Día no atendido"));
});

test("atiende de martes a viernes", () => {
  assert.equal(esDiaAtendido("2026-12-08"), true); // martes
  assert.equal(esDiaAtendido("2026-12-11"), true); // viernes
});

test("martes a jueves ofrece 19:15 y 20:15", () => {
  assert.deepEqual(horasDelDia("2026-12-08"), ["19:15", "20:15"]);
  assert.deepEqual(horasDelDia("2026-12-09"), ["19:15", "20:15"]);
  assert.deepEqual(horasDelDia("2026-12-10"), ["19:15", "20:15"]);
});

test("viernes ofrece 17:15, 18:15, 19:15 y 20:15", () => {
  assert.deepEqual(horasDelDia("2026-12-11"), ["17:15", "18:15", "19:15", "20:15"]);
});

test("días no atendidos no tienen horas", () => {
  assert.deepEqual(horasDelDia("2026-12-07"), []);
  assert.deepEqual(horasDelDia("2026-12-06"), []);
});

test("rechaza horas que no se ofrecen ese día", () => {
  const martes10 = validarReserva({ ...reservaBase, hora: "10:00" }, AHORA);
  assert.ok(martes10.errores.includes("Hora fuera del horario de atención"));
  // 18:15 no se ofrece martes, pero sí viernes
  assert.equal(validarReserva({ ...reservaBase, hora: "18:15" }, AHORA).ok, false);
  assert.equal(validarReserva({ ...reservaBase, fecha: "2026-12-11", hora: "18:15" }, AHORA).ok, true);
  assert.equal(validarReserva({ ...reservaBase, fecha: "2026-12-11", hora: "17:15" }, AHORA).ok, true);
});

test("rechaza horas que ya pasaron", () => {
  const ahoraTarde = new Date("2026-12-08T23:00:00Z"); // 20:00 en Santiago
  const r = validarReserva(reservaBase, ahoraTarde);
  assert.ok(r.errores.includes("La hora ya pasó"));
});

test("el celular debe empezar con 3 a 9 después de +569", () => {
  assert.equal(validarReserva({ ...reservaBase, telefono: "+569 1234 5678" }, AHORA).ok, false);
  assert.equal(validarReserva({ ...reservaBase, telefono: "+569 2234 5678" }, AHORA).ok, false);
  assert.equal(validarReserva({ ...reservaBase, telefono: "+569 9234 5678" }, AHORA).ok, true);
  assert.equal(validarReserva({ ...reservaBase, telefono: "+56 9 1234 5678" }, AHORA).ok, false);
});

test("valida nombre, teléfono y servicio", () => {
  const r = validarReserva({ ...reservaBase, nombre: "A", telefono: "abc", servicio: "" }, AHORA);
  assert.equal(r.ok, false);
  assert.deepEqual(r.errores.sort(), ["Nombre inválido", "Servicio inválido", "Teléfono inválido"].sort());
});

test("no tolera datos vacíos ni nulos", () => {
  assert.equal(validarReserva(null, AHORA).ok, false);
  assert.equal(validarReserva({}, AHORA).ok, false);
});

test("compara la hora en Chile, no en UTC", () => {
  // 2026-12-07 13:30 UTC = 10:30 en Santiago (UTC-3 en diciembre)
  const ahoraUtc = new Date("2026-12-07T13:30:00Z");
  assert.equal(esFechaFutura("2026-12-07", "10:00", ahoraUtc), false);
  assert.equal(esFechaFutura("2026-12-07", "11:00", ahoraUtc), true);
});

test("exige un correo válido", () => {
  assert.equal(esEmailValido("ana@example.com"), true);
  assert.equal(esEmailValido("ana@"), false);
  assert.equal(esEmailValido("ana.example.com"), false);
  assert.equal(esEmailValido(""), false);
  const r = validarReserva({ ...reservaBase, email: "sin-arroba" }, AHORA);
  assert.ok(r.errores.includes("Correo inválido"));
});

test("exige aceptar la Política de privacidad para agendar", () => {
  const r = validarReserva({ ...reservaBase, politicaAceptada: false }, AHORA);
  assert.equal(r.ok, false);
  assert.ok(r.errores.includes("Debes aceptar la Política de privacidad para agendar"));
});

test("el panel puede agendar sin la casilla de política (omitirPolitica)", () => {
  assert.equal(validarReserva({ ...reservaBase, politicaAceptada: false }, AHORA, { omitirPolitica: true }).ok, true);
});
