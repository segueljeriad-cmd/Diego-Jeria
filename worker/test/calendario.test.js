import { test } from "node:test";
import assert from "node:assert/strict";
import { crearEventoCalendario, borrarEventoCalendario } from "../src/calendario.js";

const reserva = {
  fecha: "2026-12-07",
  hora: "10:00",
  nombre: "Ana Pérez",
  servicio: "Reiki",
  duracion: 60,
  telefono: "+569 3123 4567",
  email: "ana@example.com",
};

// Sustituye fetch por una función que registra las llamadas.
async function conFetchFalso(respuesta, fn) {
  const original = globalThis.fetch;
  const llamadas = [];
  globalThis.fetch = async (url, opciones) => {
    llamadas.push({ url, cuerpo: JSON.parse(opciones.body) });
    return respuesta;
  };
  try {
    await fn(llamadas);
  } finally {
    globalThis.fetch = original;
  }
}

test("sin configuración de Apps Script no llama a ninguna URL", async () => {
  await conFetchFalso(new Response("{}"), async (llamadas) => {
    assert.equal(await crearEventoCalendario({}, reserva), null);
    await borrarEventoCalendario({}, "abc");
    assert.equal(llamadas.length, 0);
  });
});

test("crear envía la reserva con el token y devuelve el id del evento", async () => {
  const env = { APPS_SCRIPT_URL: "https://script.test/exec", APPS_SCRIPT_TOKEN: "secreto" };
  await conFetchFalso(new Response(JSON.stringify({ id: "evt-1" })), async (llamadas) => {
    assert.equal(await crearEventoCalendario(env, reserva), "evt-1");
    assert.equal(llamadas[0].url, "https://script.test/exec");
    assert.equal(llamadas[0].cuerpo.token, "secreto");
    assert.equal(llamadas[0].cuerpo.accion, "crear");
    assert.equal(llamadas[0].cuerpo.duracionMinutos, 60);
    const masaje = { ...reserva, servicio: "Relajación", duracion: 45 };
    await conFetchFalso(new Response(JSON.stringify({ id: "evt-2" })), async (llamadas2) => {
      await crearEventoCalendario(env, masaje);
      assert.equal(llamadas2[0].cuerpo.duracionMinutos, 45);
    });
    assert.equal(llamadas[0].cuerpo.fecha, "2026-12-07");
  });
});

test("si Apps Script responde con error, crear lanza una excepción", async () => {
  const env = { APPS_SCRIPT_URL: "https://script.test/exec", APPS_SCRIPT_TOKEN: "malo" };
  await conFetchFalso(new Response(JSON.stringify({ error: "No autorizado" })), async () => {
    await assert.rejects(() => crearEventoCalendario(env, reserva), /No autorizado/);
  });
});

test("borrar no lanza excepción aunque falle la llamada", async () => {
  const env = { APPS_SCRIPT_URL: "https://script.test/exec", APPS_SCRIPT_TOKEN: "x" };
  await conFetchFalso(new Response(JSON.stringify({ error: "caído" }), { status: 500 }), async () => {
    await borrarEventoCalendario(env, "evt-1");
  });
});
