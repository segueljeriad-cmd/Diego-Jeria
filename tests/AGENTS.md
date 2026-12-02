Define las reglas globales del proyecto, el stack y los límites del agente. No debe exceder de 30 a 40 líneas.
# AGENTS.md [Nombre del Proyecto]
[Descripción es una web de un terapeuta y masajista , para hombres y mujeros y su objetivo principal es lograr agendamieto y vender sus servicios.]

## Stack y estructura
Javascript, CSS, HTML

## Comandos
Tests: node --test

## Convenciones
- Idioma: código en inglés; interfaz y documentación en español.
- Código simple, nombres descriptivos.

## Reglas
- Lee docs/constitution.md y la spec activa (specs/NNN-*/) antes de tocar código.
- Respeta la compatibilidad de datos hacia atrás.

## Forma de trabajar
- Haz solo lo que se pide: no agregues funcionalidades fuera de spec.
- Cambios pequeños y enfocados; no reescribas lo que ya funciona.
- Al terminar cada fase o tarea, actualiza MEMORY.md.

## Límites
- Siempre: respetar la constitución, la spec activa y actualizar MEMORY.md al terminar cada tarea.
- Pregunta antes: crear archivos nuevos o cambiar formatos de datos.
- Nunca: añadir dependencias, frameworks o modificar código sin una spec aprobada.

## Verificación
No hay tests automáticos ciegos. Después de cada cambio, verifica con node --test y el MCP de Chrome DevTools (consola y vista móvil a 375 px).



