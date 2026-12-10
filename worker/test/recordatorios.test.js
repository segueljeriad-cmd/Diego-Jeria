import { test } from "node:test";
import assert from "node:assert/strict";
import { fechaSiguiente, hoyEnChile } from "../src/recordatorios.js";
import { formatearFecha, textoConfirmacion, escapeHtml, htmlConfirmacion } from "../src/correos.js";
import { enlaceAnular } from "../src/anular.js";

test("calcula el día siguiente, incluso al cambiar de mes", () => {
  assert.equal(fechaSiguiente("2026-12-07"), "2026-12-08");
  assert.equal(fechaSiguiente("2026-12-31"), "2027-01-01");
  assert.equal(fechaSiguiente("2026-02-28"), "2026-03-01");
});

test("toma la fecha de hoy en hora de Chile", () => {
  // 2026-12-07 02:00 UTC todavía es 2026-12-06 en Santiago (UTC-3)
  assert.equal(hoyEnChile(new Date("2026-12-07T02:00:00Z")), "2026-12-06");
  assert.equal(hoyEnChile(new Date("2026-12-07T15:00:00Z")), "2026-12-07");
});

test("formatea la fecha en español", () => {
  assert.equal(formatearFecha("2026-12-07"), "7 de diciembre de 2026");
  assert.equal(formatearFecha("2027-01-01"), "1 de enero de 2027");
});

test("el correo de confirmación incluye fecha, hora, servicio y duración", () => {
  const texto = textoConfirmacion({ nombre: "Ana", servicio: "Relajación", fecha: "2026-12-07", hora: "10:00", duracion: 45 });
  assert.ok(texto.includes("Servicio: Relajación"));
  assert.ok(texto.includes("Fecha: lunes, 7 de diciembre de 2026"));
  assert.ok(texto.includes("Hora: 10:00 hrs"));
  assert.ok(texto.includes("Duración: 45 minutos (aproximadamente)"));
  assert.ok(texto.includes("Te esperamos 15 minutos antes"));
});

test("el correo HTML de confirmación muestra la duración", () => {
  const html = htmlConfirmacion({ nombre: "Ana", servicio: "Relajación", fecha: "2026-12-07", hora: "10:00", duracion: 45 }, null);
  assert.ok(html.includes("45 minutos"));
});

test("escapa caracteres peligrosos en el HTML del correo", () => {
  assert.equal(escapeHtml("<b>\"Ana\" & 'X'</b>"), "&lt;b&gt;&quot;Ana&quot; &amp; &#39;X&#39;&lt;/b&gt;");
  const html = htmlConfirmacion({ nombre: "<script>", servicio: "Reiki", fecha: "2026-12-07", hora: "10:00" }, "https://x.test/anular?token=abc");
  assert.ok(!html.includes("<script>"));
  assert.ok(html.includes("https://x.test/anular?token=abc"));
});

test("el enlace de anulación usa la URL pública de la API", () => {
  assert.equal(
    enlaceAnular({ PUBLIC_API_URL: "https://api.test" }, "a b"),
    "https://api.test/anular?token=a%20b"
  );
});
