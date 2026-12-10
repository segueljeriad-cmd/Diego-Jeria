Almacena el estado persistente y las decisiones de diseño entre sesiones (máximo ~50 líneas).
# MEMORY.md
Diego Seguel · Masajes y terapias complementarias
Memoria del proyecto entre sesiones. Máximo ~50 líneas.

## Estado actual
- Sitio público (GitHub Pages, `main`): servicios, reserva por horas, modal de servicio, footer, logos PNG y SVG.
- Servicios cargados desde D1 (`GET /servicios`); el panel `/admin` tiene pestañas Reservas y Servicios (alta, edición y eliminación).
- Horario: martes a jueves 19:15 y 20:15; viernes 17:15, 18:15, 19:15 y 20:15. Sesiones de 45 minutos.
- Precios cargados: Reiki 30.000, Tameana 25.000, Descontracturante 25.000, Piedras calientes 30.000, Relajación 20.000, Masaje reductivo 20.000, Masaje de drenaje linfático 20.000, Desbloqueo y alineación de chakras 20.000.
- Calendario: cada reserva confirmada crea un evento en Google Calendar vía Apps Script; anular la borra.
- Correos: confirmación, recordatorio (cron diario 14:00 UTC) y anulación, con Resend.
- Migraciones aplicadas en producción: 002 a 007. `schema.sql` es el esquema completo para una base nueva (incluye 002 a 007).
- Pruebas: 39, en verde.
- Commits recientes en `main`: merges de feature/botones-hover (PR #9) y anteriores.

## Decisiones (y por qué)
- Sitio estático sin frameworks: el proyecto debe poder editarse sin instalar nada.
- Cloudflare Workers + D1: API y base de datos gratuitas para este volumen, con cron incluido.
- Apps Script para el calendario: la política de la organización de Google bloquea crear claves de cuenta de servicio.
- Grilla de horas en punto y cuarto: cada sesión ocupa su hora de inicio; sin solapamientos.
- Duración de 45 minutos para todos los servicios: se guarda por servicio en D1.
- Servicios en base de datos: el dueño cambia precios y descripciones desde el panel, sin desplegar.
- Colores: verde bosque #2E4736 (estructura y botones), verde salvia #94B08E (footer y gráficos), terracota #C86446 (solo CTA principales), verde oliva claro #DCE4D7 (etiquetas), gris carbón #1F2421 y gris cálido #626661 (textos).
- Teléfono del footer como texto, no como enlace `tel:`: en computadoras con Zoom abría el aviso de Zoom.

## Aprendizajes y errores a evitar
- Ejecutar `npx wrangler` desde la carpeta equivocada crea un proyecto nuevo o falla. Siempre desde `worker/`.
- `wrangler d1 execute` de una migración ya aplicada falla con «duplicate column name»: no es un daño, pero no la repitas.
- Los secretos y las migraciones no requieren desplegar; el código sí (`npx wrangler deploy`).
- Apps Script: la implementación debe ser «Cualquiera», no «Cualquier persona con cuenta de Google» (401).
- Si el calendario no muestra eventos, revisa `npx wrangler tail` y las Ejecuciones de Apps Script; la reserva se guarda igual.
- Los cambios del sitio no aparecen hasta subirlos a `main`; el navegador puede guardar CSS antiguo (recargar con Ctrl+Shift+R).
- El Worker publicado puede ir atrasado respecto al código: confirma con `npx wrangler deployments list`.

## Próximos pasos
- Confirmar la verificación visual en móvil de las tarjetas de servicios (dos columnas a 480 px o menos).
- Pendiente: `docs/constitution.md` y las specs de `specs/01-funcionalidad-agendamiento/` siguen como plantillas; requieren aprobación antes de completarse.
