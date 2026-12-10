// Íconos de línea de los servicios (estilo Lucide). El panel de administración los muestra
// para elegir uno, y la API envía el SVG listo para el sitio.
// Cada ícono puede usarlo un solo servicio a la vez.

const ICONOS_BASE = [
  { clave: "mano", nombre: "Mano", trazos: `<path d="M18 11V6a2 2 0 0 0-4 0v5"/><path d="M14 10V4a2 2 0 0 0-4 0v7"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-6-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>` },
  { clave: "hoja", nombre: "Hoja", trazos: `<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>` },
  { clave: "llama", nombre: "Llama", trazos: `<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>` },
  { clave: "regla", nombre: "Regla", trazos: `<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"/><path d="m14.5 12.5 2-2"/><path d="m11.5 9.5 2-2"/><path d="m8.5 6.5 2-2"/><path d="m17.5 15.5 2-2"/>` },
  { clave: "gota", nombre: "Gota", trazos: `<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>` },
  { clave: "destello", nombre: "Destello", trazos: `<path d="M9.94 15.5A2 2 0 0 0 8.5 14.06l-6.14-1.58a.5.5 0 0 1 0-.96L8.5 9.94A2 2 0 0 0 9.94 8.5l1.58-6.14a.5.5 0 0 1 .96 0l1.58 6.14a2 2 0 0 0 1.44 1.44l6.14 1.58a.5.5 0 0 1 0 .96l-6.14 1.58a2 2 0 0 0-1.44 1.44l-1.58 6.14a.5.5 0 0 1-.96 0z"/>` },
  { clave: "luna", nombre: "Luna", trazos: `<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>` },
  { clave: "flor", nombre: "Flor", trazos: `<circle cx="12" cy="12" r="2.2"/><circle cx="12" cy="7" r="2.8"/><circle cx="12" cy="17" r="2.8"/><circle cx="7" cy="12" r="2.8"/><circle cx="17" cy="12" r="2.8"/>` },
];

const ICONOS_NUEVOS = [
  { clave: "sol", nombre: "Sol", trazos: `<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>` },
  { clave: "corazon", nombre: "Corazón", trazos: `<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z"/>` },
  { clave: "estrella", nombre: "Estrella", trazos: `<path d="M12 2l3.1 6.3L22 9.3l-5 4.9 1.2 6.9L12 17.8l-6.2 3.3L7 14.2 2 9.3l6.9-1L12 2z"/>` },
  { clave: "loto", nombre: "Loto", trazos: `<path d="M12 21c-3-2-6-5-6-9 0-2 1-3 2-4 1 1 2 2 4 2s3-1 4-2c1 1 2 2 2 4 0 4-3 7-6 9Z"/><path d="M12 9V3"/>` },
  { clave: "nube", nombre: "Nube", trazos: `<path d="M17.5 19H9a7 7 0 1 1 6.7-9h1.8a4.5 4.5 0 1 1 0 9Z"/>` },
  { clave: "viento", nombre: "Viento", trazos: `<path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"/><path d="M9.6 4.6A2 2 0 1 1 11 8H2"/><path d="M12.6 19.4A2 2 0 1 0 14 16H2"/>` },
  { clave: "montana", nombre: "Montaña", trazos: `<path d="M3 20l6-10 4 6 2-3 6 7Z"/>` },
  { clave: "olas", nombre: "Olas", trazos: `<path d="M2 8c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2 2-2 4-2"/><path d="M2 13c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2 2-2 4-2"/><path d="M2 18c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2 2-2 4-2"/>` },
  { clave: "pluma", nombre: "Pluma", trazos: `<path d="M20.2 12.2a6 6 0 0 0-8.5-8.5L5 10.5V19h8.5z"/><path d="M16 8L2 22"/><path d="M17.5 15H9"/>` },
  { clave: "cristal", nombre: "Cristal", trazos: `<path d="M6 3h12l4 6-10 13L2 9z"/><path d="M11 3L8 9l4 13 4-13-3-6"/><path d="M2 9h20"/>` },
  { clave: "brote", nombre: "Brote", trazos: `<path d="M7 20h10"/><path d="M12 20v-8"/><path d="M12 12c0-4-3-6-7-6 0 4 3 6 7 6Z"/><path d="M12 14c0-3 2-6 6-6 0 3-2 6-6 6Z"/>` },
  { clave: "arbol", nombre: "Árbol", trazos: `<path d="M12 22v-7"/><path d="M12 15c-4 0-6-3-6-6 0-4 3-7 6-7s6 3 6 7c0 3-2 6-6 6Z"/>` },
  { clave: "mariposa", nombre: "Mariposa", trazos: `<path d="M12 12c-2-4-6-6-8-4s0 6 8 4Z"/><path d="M12 12c2-4 6-6 8-4s0 6-8 4Z"/><path d="M12 12c-2 3-5 6-6 4s1-4 6-4Z"/><path d="M12 12c2 3 5 6 6 4s-1-4-6-4Z"/><path d="M12 12V5"/>` },
  { clave: "ojo", nombre: "Ojo", trazos: `<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>` },
  { clave: "mandala", nombre: "Mandala", trazos: `<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/>` },
  { clave: "cama", nombre: "Cama", trazos: `<path d="M2 4v16"/><path d="M2 12h20"/><path d="M22 16V9a2 2 0 0 0-2-2h-8v5"/><circle cx="6" cy="10" r="2"/>` },
  { clave: "vela", nombre: "Vela", trazos: `<path d="M9 21h6v-12H9z"/><path d="M12 9V6"/><path d="M12 3c1 1 1 2 0 3-1-1-1-2 0-3Z"/>` },
  { clave: "banera", nombre: "Tina", trazos: `<path d="M4 12h16a1 1 0 0 1 1 1v1a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6v-1a1 1 0 0 1 1-1Z"/><path d="M6 12V5a2 2 0 0 1 4 0"/><path d="M7 20l-1 2M17 20l1 2"/>` },
  { clave: "copo", nombre: "Copo de nieve", trazos: `<path d="M12 2v20M3.3 7l17.4 10M3.3 17l17.4-10"/>` },
  { clave: "yin", nombre: "Equilibrio", trazos: `<circle cx="12" cy="12" r="9"/><path d="M12 3a4.5 4.5 0 0 1 0 9 4.5 4.5 0 0 0 0 9 9 9 0 0 1 0-18Z"/>` },
  { clave: "infinito", nombre: "Infinito", trazos: `<path d="M12 12c-2-2.5-4-4-6-4a4 4 0 0 0 0 8c2 0 4-1.5 6-4s4-4 6-4a4 4 0 0 1 0 8c-2 0-4-1.5-6-4Z"/>` },
  { clave: "brujula", nombre: "Brújula", trazos: `<circle cx="12" cy="12" r="10"/><path d="M16 8l-2 6-6 2 2-6 6-2Z"/>` },
  { clave: "ancla", nombre: "Ancla", trazos: `<circle cx="12" cy="5" r="2"/><path d="M12 7v14"/><path d="M8 11h8"/><path d="M5 15a7 7 0 0 0 14 0"/>` },
  { clave: "concha", nombre: "Concha", trazos: `<path d="M4 14a8 8 0 0 1 16 0"/><path d="M4 14h16"/><path d="M12 6v8"/><path d="M7 8l2 6"/><path d="M17 8l-2 6"/>` },
  { clave: "pez", nombre: "Pez", trazos: `<path d="M2 12c3-4 7-6 11-4 1 0 3 1 5 4-2 3-4 4-5 4-4 2-8 0-11-4Z"/><path d="M18 12l4-3v6z"/>` },
  { clave: "arcoiris", nombre: "Arcoíris", trazos: `<path d="M2 17a10 10 0 0 1 20 0"/><path d="M5 17a7 7 0 0 1 14 0"/><path d="M8 17a4 4 0 0 1 8 0"/>` },
  { clave: "paraguas", nombre: "Paraguas", trazos: `<path d="M3 12a9 9 0 0 1 18 0Z"/><path d="M12 12v7a2 2 0 0 1-4 0"/>` },
  { clave: "te", nombre: "Té", trazos: `<path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v5a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6Z"/><path d="M7 2v3M11 2v3M15 2v3"/>` },
  { clave: "campana", nombre: "Campana", trazos: `<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>` },
  { clave: "llave", nombre: "Llave", trazos: `<circle cx="7.5" cy="15.5" r="5.5"/><path d="M21 2l-9.6 9.6"/><path d="M15.5 7.5l3 3L22 7l-3-3"/>` },
  { clave: "escudo", nombre: "Escudo", trazos: `<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>` },
  { clave: "nota", nombre: "Nota musical", trazos: `<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>` },
  { clave: "sonrisa", nombre: "Sonrisa", trazos: `<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><path d="M9 9h.01M15 9h.01"/>` },
  { clave: "semilla", nombre: "Semilla", trazos: `<path d="M12 21c-4 0-7-4-7-8 0-4 3-8 7-8s7 4 7 8c0 4-3 8-7 8Z"/><path d="M12 5c0-2 1-3 3-3"/>` },
  { clave: "hojas", nombre: "Hojas", trazos: `<path d="M4 20c0-8 6-14 16-14 0 10-6 16-14 16"/><path d="M4 20l8-8"/>` },
  { clave: "sol-luna", nombre: "Sol y luna", trazos: `<path d="M14 3a7 7 0 1 0 7 10 6 6 0 0 1-7-10Z"/>` },
  { clave: "gotas", nombre: "Gotas", trazos: `<path d="M8 2s5 6 5 10a5 5 0 0 1-10 0c0-4 5-10 5-10Z"/><path d="M17 9s3 3.5 3 6a3 3 0 0 1-6 0c0-2.5 3-6 3-6Z"/>` },
  { clave: "piedra", nombre: "Piedra", trazos: `<path d="M12 2l5 5-5 15-5-15 5-5Z"/><path d="M7 7h10"/>` },
  { clave: "planeta", nombre: "Planeta", trazos: `<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20Z"/>` },
  { clave: "latido", nombre: "Latido", trazos: `<path d="M3 12h4l2-5 4 10 2-5h6"/>` },
  { clave: "respiracion", nombre: "Respiración", trazos: `<path d="M4 12h4a2 2 0 1 0-2-2"/><path d="M20 12h-4a2 2 0 1 1 2-2"/><path d="M12 4v16"/>` },
  { clave: "aceite", nombre: "Aceite", trazos: `<path d="M8 3h8l1 6H7l1-6Z"/><path d="M7 9a5 5 0 0 0 10 0"/><path d="M12 14v7"/>` },
  { clave: "hierbas", nombre: "Hierbas", trazos: `<path d="M12 22V10"/><path d="M12 10c-3 0-5-2-5-5 3 0 5 2 5 5Z"/><path d="M12 10c3 0 5-2 5-5-3 0-5 2-5 5Z"/><path d="M12 16c-3 0-5-2-5-4 3 0 5 2 5 4Z"/><path d="M12 16c3 0 5-2 5-4-3 0-5 2-5 4Z"/>` },
  { clave: "rombo", nombre: "Rombo", trazos: `<path d="M12 2l10 10-10 10L2 12 12 2Z"/>` },
  { clave: "espiral", nombre: "Espiral", trazos: `<path d="M12 12a2 2 0 1 1 2-2 4 4 0 1 1-6 3 6 6 0 1 1 9-5"/>` },
  { clave: "trebol", nombre: "Trébol", trazos: `<circle cx="12" cy="8" r="3"/><circle cx="8" cy="12" r="3"/><circle cx="16" cy="12" r="3"/><circle cx="12" cy="16" r="3"/><path d="M12 19v3"/>` },
  { clave: "sonido", nombre: "Ondas de sonido", trazos: `<path d="M2 12h2M6 8v8M10 4v16M14 7v10M18 10v4M22 12h0"/>` },
  { clave: "caracol", nombre: "Caracol", trazos: `<path d="M4 20h16"/><path d="M8 20a6 6 0 1 1 8-5.6 4 4 0 1 1-5 3"/>` },
  { clave: "gota-hoja", nombre: "Gota de hoja", trazos: `<path d="M12 2c4 4 6 8 6 12a6 6 0 0 1-12 0c0-4 2-8 6-12Z"/>` },
  { clave: "cuenco", nombre: "Cuenco", trazos: `<path d="M3 12h18a9 9 0 0 1-18 0Z"/><path d="M8 20h8"/>` },
  { clave: "candado", nombre: "Candado", trazos: `<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>` },
  { clave: "silla", nombre: "Silla", trazos: `<path d="M6 4v10h12V4"/><path d="M4 14h16"/><path d="M7 14v6"/><path d="M17 14v6"/>` },
];

export const ICONOS = [...ICONOS_BASE, ...ICONOS_NUEVOS];

const CLAVES = new Set(ICONOS.map((i) => i.clave));
// Ícono que se usa si el servicio no tiene uno elegido.
const POR_CATEGORIA = { masajes: "hoja", terapias: "destello" };

export function esIconoValido(clave) {
  return CLAVES.has(clave);
}

// SVG listo para insertar. Solo usa las trazas fijas de este archivo.
export function svgIcono(clave, categoria) {
  const elegido = ICONOS.find((i) => i.clave === clave)
    ?? ICONOS.find((i) => i.clave === POR_CATEGORIA[categoria])
    ?? ICONOS[0];
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${elegido.trazos}</svg>`;
}
