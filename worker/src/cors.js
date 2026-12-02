// Decide qué origen se devuelve en Access-Control-Allow-Origin.
// listaTexto: orígenes permitidos separados por coma, por ejemplo
// "https://usuario.github.io,http://localhost:8000".
// Si el origen de la petición está en la lista, se devuelve ese mismo origen;
// si no, se devuelve el primero de la lista (el navegador lo bloqueará).
export function origenPermitido(origenPeticion, listaTexto) {
  const lista = String(listaTexto ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (origenPeticion && lista.includes(origenPeticion)) return origenPeticion;
  return lista[0] ?? "null";
}
