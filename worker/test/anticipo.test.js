import { test } from "node:test";
import assert from "node:assert/strict";
import { fechaMinimaReserva } from "../src/validar.js";

test("el tercer día hábil después de hoy", () => {
  // Lunes 14 de diciembre de 2026, 10:00 en Chile (UTC-3): mínimo jueves 17.
  assert.equal(fechaMinimaReserva(new Date("2026-12-14T13:00:00Z")), "2026-12-17");
  // Viernes 18 de diciembre: sábado y domingo no cuentan; mínimo miércoles 23.
  assert.equal(fechaMinimaReserva(new Date("2026-12-18T13:00:00Z")), "2026-12-23");
});
