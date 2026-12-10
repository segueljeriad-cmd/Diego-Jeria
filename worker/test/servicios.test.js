import { test } from "node:test";
import assert from "node:assert/strict";
import { validarServicio, formatearPrecio } from "../src/servicios.js";

const valido = {
  nombre: "Reiki",
  categoria: "terapias",
  descripcion: "Una práctica.",
  precio: "25000",
  duracion: "45",
  orden: "3",
  icono: "flor",
};

test("acepta un servicio válido y lo normaliza", () => {
  const r = validarServicio({ ...valido, nombre: "  Reiki  " });
  assert.equal(r.ok, true);
  assert.deepEqual(r.datos, { nombre: "Reiki", categoria: "terapias", descripcion: "Una práctica.", precio: 25000, duracion: 45, orden: 3, icono: "flor" });
});

test("el precio vacío queda como null (Por definir)", () => {
  const r = validarServicio({ ...valido, precio: "" });
  assert.equal(r.ok, true);
  assert.equal(r.datos.precio, null);
});

test("rechaza nombre corto, categoría inválida y duración fuera de rango", () => {
  const r = validarServicio({ ...valido, nombre: "A", categoria: "otra", duracion: "5" });
  assert.equal(r.ok, false);
  assert.equal(r.errores.length, 3);
});

test("rechaza precios que no son enteros positivos", () => {
  assert.equal(validarServicio({ ...valido, precio: "12.5" }).ok, false);
  assert.equal(validarServicio({ ...valido, precio: "-3" }).ok, false);
});

test("formatea el precio en pesos chilenos", () => {
  assert.equal(formatearPrecio(25000), "$25.000");
  assert.equal(formatearPrecio(null), "Por definir");
});

test("acepta un ícono de la lista y rechaza uno inventado", () => {
  assert.equal(validarServicio({ ...valido, icono: "flor" }).datos.icono, "flor");
  assert.equal(validarServicio({ ...valido, icono: "" }).ok, false);
  const r = validarServicio({ ...valido, icono: "calavera" });
  assert.equal(r.ok, false);
  assert.match(r.errores.join(" "), /ícono/);
});

test("hay 60 íconos con claves únicas (8 base y 52 nuevos)", async () => {
  const { ICONOS } = await import("../src/iconos.js");
  const claves = ICONOS.map((i) => i.clave);
  assert.equal(claves.length, 60);
  assert.equal(new Set(claves).size, 60);
});
