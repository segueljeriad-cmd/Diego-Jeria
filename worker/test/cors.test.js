import { test } from "node:test";
import assert from "node:assert/strict";
import { origenPermitido } from "../src/cors.js";

const LISTA = "https://segueljeriad-cmd.github.io,http://localhost:8000,http://127.0.0.1:8000";

test("devuelve el origen de la página publicada", () => {
  assert.equal(origenPermitido("https://segueljeriad-cmd.github.io", LISTA), "https://segueljeriad-cmd.github.io");
});

test("permite el servidor local de pruebas", () => {
  assert.equal(origenPermitido("http://localhost:8000", LISTA), "http://localhost:8000");
});

test("rechaza orígenes que no están en la lista", () => {
  assert.equal(origenPermitido("https://otro-sitio.com", LISTA), "https://segueljeriad-cmd.github.io");
  assert.equal(origenPermitido(null, LISTA), "https://segueljeriad-cmd.github.io");
});
