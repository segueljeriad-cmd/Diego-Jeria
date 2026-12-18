Define las reglas globales del proyecto, el stack y los límites del agente. No debe exceder de 30 a 40 líneas.
# AGENTS.md Diego Seguel · Masajes y terapias complementarias
Sitio de Diego Seguel, masoterapeuta y terapeuta complementario, para hombres y mujeres. Objetivo principal: que las personas agenden una hora y conozcan y compren sus servicios.

## Stack y estructura
- Sitio público: HTML, CSS y JavaScript sin frameworks ni dependencias (GitHub Pages, rama `main`).
- API y panel `/agenda`: Cloudflare Workers (`worker/src/`), base de datos Cloudflare D1, correos con Resend.
- Correo de recepción `reservas@diegoseguel.cl`: Cloudflare Email Routing hacia `segueljeriad@gmail.com`.
- Calendario: Google Apps Script (`worker/apps-script/calendario.gs`).
- Detalle en README.md (funcionalidades, estructura, comandos y despliegue).

## Comandos
- Sitio local: `npm run dev` (http://localhost:8000).
- Pruebas: `npm test` (equivale a `node --test "worker/test/*.test.js"`).
- Despliegue del Worker: `npx wrangler deploy` desde `worker/`.

## Convenciones
- Idioma: código en inglés; interfaz, textos del sitio, correos y documentación en español.
- Código simple, nombres descriptivos.
- Los colores y tipografías del proyecto están en `css/styles.css` (`:root`). Títulos: Fraunces. Párrafos y menús: DM Sans.

## Reglas
- Lee docs/constitution.md y la spec activa (specs/NNN-*/) antes de tocar código.
- Respeta la compatibilidad de datos hacia atrás: las reservas existentes no se modifican.
- Los datos de clientes nunca se eliminan automáticamente: solo el administrador confirma la eliminación, después de descargar el respaldo.
- No hagas commit ni push sin que el usuario lo pida.

## Forma de trabajar
- Haz solo lo que se pide: no agregues funcionalidades fuera de spec.
- Cambios pequeños y enfocados; no reescribas lo que ya funciona.
- Al terminar cada fase o tarea, actualiza MEMORY.md.

## Límites
- Siempre: respetar la constitución, la spec activa y actualizar MEMORY.md al terminar cada tarea.
- Pregunta antes: crear archivos nuevos o cambiar formatos de datos o esquemas de la base de datos.
- Nunca: añadir dependencias, frameworks o modificar código sin una spec aprobada. Nunca escribir claves o secretos en el código ni en el chat.

## Verificación
Después de cada cambio, ejecuta `npm test`. Para cambios visuales, revisa el sitio en escritorio y en móvil (375 px).
