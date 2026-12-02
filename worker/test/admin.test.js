import { test } from "node:test";
import assert from "node:assert/strict";
import { firmarSesion, sesionValida, compararSeguro } from "../src/admin.js";

test("una sesión recién firmada es válida con la misma clave", async () => {
  const sesion = await firmarSesion("clave-secreta", 1000);
  assert.equal(await sesionValida("clave-secreta", sesion, 2000), true);
});

test("una sesión vencida no es válida", async () => {
  const sesion = await firmarSesion("clave-secreta", 1000);
  assert.equal(await sesionValida("clave-secreta", sesion, 1000 + 13 * 60 * 60 * 1000), false);
});

test("una sesión firmada con otra clave o alterada no es válida", async () => {
  const sesion = await firmarSesion("clave-secreta", 1000);
  assert.equal(await sesionValida("otra-clave", sesion, 2000), false);
  const alterada = sesion.replace(/.$/, (c) => (c === "0" ? "1" : "0"));
  assert.equal(await sesionValida("clave-secreta", alterada, 2000), false);
  assert.equal(await sesionValida("clave-secreta", undefined, 2000), false);
});

test("la comparación de claves exige coincidencia exacta", () => {
  assert.equal(compararSeguro("abc", "abc"), true);
  assert.equal(compararSeguro("abc", "abd"), false);
  assert.equal(compararSeguro("abc", "abcd"), false);
});

import { lunesDe, sumarDias } from "../src/admin.js";

test("calcula el lunes de la semana de cualquier día", () => {
  assert.equal(lunesDe("2026-12-07"), "2026-12-07"); // lunes
  assert.equal(lunesDe("2026-12-13"), "2026-12-07"); // domingo
  assert.equal(lunesDe("2026-12-09"), "2026-12-07"); // miércoles
});

test("suma días también al cambiar de mes", () => {
  assert.equal(sumarDias("2026-12-31", 1), "2027-01-01");
  assert.equal(sumarDias("2026-12-07", -7), "2026-11-30");
});
