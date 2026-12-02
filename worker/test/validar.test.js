import { test } from "node:test";
import assert from "node:assert/strict";
import { validarReserva, esFechaValida, horasPosibles, esDiaAtendido, esFechaFutura, esEmailValido } from "../src/validar.js";

// 2026-12-07 es lunes. 2026-12-06 es domingo.
const AHORA = new Date("2026-12-01T12:00:00");

const reservaBase = {
  fecha: "2026-12-07",
  hora: "10:00",
  nombre: "Ana Pérez",
  telefono: "+569 3123 4567",
  email: "ana@example.com",
  servicio: "Masaje descontracturante",
};

test("acepta una reserva válida", () => {
  assert.deepEqual(validarReserva(reservaBase, AHORA), { ok: true, errores: [] });
});

test("rechaza fechas inexistentes", () => {
  assert.equal(esFechaValida("2026-02-30"), false);
  assert.equal(esFechaValida("2026-13-01"), false);
  assert.equal(esFechaValida("07-12-2026"), false);
  assert.equal(esFechaValida("2026-12-07"), true);
});

test("rechaza sábados y domingos", () => {
  assert.equal(esDiaAtendido("2026-12-05"), false); // sábado
  assert.equal(esDiaAtendido("2026-12-06"), false); // domingo
  const r = validarReserva({ ...reservaBase, fecha: "2026-12-06" }, AHORA);
  assert.equal(r.ok, false);
  assert.ok(r.errores.includes("Día no atendido"));
});

test("atiende de lunes a viernes", () => {
  assert.equal(esDiaAtendido("2026-12-07"), true); // lunes
  assert.equal(esDiaAtendido("2026-12-11"), true); // viernes
});

test("rechaza horas fuera de la grilla de atención", () => {
  assert.deepEqual(horasPosibles(), [
    "08:00", "09:00", "10:00", "11:00", "12:00", "13:00",
    "14:00", "15:00", "16:00", "17:00", "18:00", "19:00",
  ]);
  const temprano = validarReserva({ ...reservaBase, hora: "07:00" }, AHORA);
  assert.ok(temprano.errores.includes("Hora fuera del horario de atención"));
  const tarde = validarReserva({ ...reservaBase, hora: "20:00" }, AHORA);
  assert.equal(tarde.ok, false);
  const r2 = validarReserva({ ...reservaBase, hora: "10:30" }, AHORA);
  assert.equal(r2.ok, false);
});

test("rechaza horas que ya pasaron", () => {
  const r = validarReserva({ ...reservaBase, fecha: "2026-11-30", hora: "10:00" }, AHORA);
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
