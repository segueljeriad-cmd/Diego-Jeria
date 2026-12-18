Almacena el estado persistente y las decisiones de diseño entre sesiones (máximo ~50 líneas).
# MEMORY.md
Diego Seguel · Masajes y terapias complementarias
Memoria del proyecto entre sesiones. Máximo ~50 líneas.

## Estado actual
- Sitio público (GitHub Pages, `main`): portada con carrusel de 4 imágenes, servicios con foto desde la API, modal de detalle (solo por «Ver detalle»), reserva por horas, política de privacidad (`privacidad.html`), robots.txt y sitemap.xml.
- Reserva: casilla obligatoria de política y opcional de ofertas; validación de campos y de correo (formato, espacios, 254 caracteres, puntos); correo siempre en minúsculas; mensajes dentro del campo o debajo; aviso de revisar spam tras confirmar.
- Panel `/agenda` con pestañas Reservas, Servicios y Clientes. Clientes: resumen, gráfico, tabla de 15 por página, CSV, respaldo y eliminación confirmada por el administrador.
- Correos (Resend, `reservas@diegoseguel.cl`, Reply-To al mismo): confirmación con precio y botón «Cómo llegar», recordatorio diario (cron 14:00 UTC) y anulación.
- Servicios en D1 (`GET /servicios`); imagen opcional por servicio en D1 (`GET /servicios/imagen/:id`).
- Horario: martes a jueves 19:15 y 20:15; viernes 17:15, 18:15, 19:15 y 20:15. Sesiones de 45 minutos.
- Precios en producción: Reiki 30.000, Tameana 25.000, Descontracturante 25.000, Piedras calientes 30.000, Relajación 20.000, Masaje reductivo 20.000, Masaje de drenaje linfático 20.000, Desbloqueo y alineación de chakras 20.000.
- Migraciones: 002 a 011 aplicadas en producción; 012 (imagen de servicio) pendiente de confirmar. `schema.sql` no incluye la 012.
- Pruebas: 44, en verde.

## Decisiones (y por qué)
- Sitio estático sin frameworks: el proyecto debe poder editarse sin instalar nada.
- Cloudflare Workers + D1: API y base de datos gratuitas para este volumen, con cron incluido.
- Apps Script para el calendario: la política de la organización de Google bloquea crear claves de cuenta de servicio.
- Grilla de horas en punto y cuarto: cada sesión ocupa su hora de inicio; sin solapamientos.
- Duración de 45 minutos para todos los servicios, guardada por servicio en D1.
- Servicios en base de datos: el dueño cambia precios, descripciones, íconos e imágenes desde el panel, sin desplegar.
- Clientes: se guarda todo el historial, también anulaciones; la eliminación nunca es automática y exige respaldo y confirmación.
- Cloudflare Email Routing para `reservas@`: evita crear un buzón nuevo y reenvía a Gmail.
- Colores: verde bosque #2E4736 (estructura y botones), verde salvia #94B08E (footer y gráficos), terracota #C86446 (solo CTA principales), verde oliva claro #DCE4D7 (etiquetas), gris carbón #1F2421 y gris cálido #626661 (textos).
- Teléfono del footer como texto, no como enlace `tel:`: en computadoras con Zoom abría el aviso de Zoom.

## Aprendizajes y errores a evitar
- Ejecutar `npx wrangler` desde la carpeta equivocada crea un proyecto nuevo o falla. Siempre desde `worker/`.
- `wrangler d1 execute` de una migración ya aplicada falla con «duplicate column name»: no es un daño, pero no la repitas.
- Los secretos y las migraciones no requieren desplegar; el código sí (`npx wrangler deploy`).
- Apps Script: la implementación debe ser «Cualquiera», no «Cualquier persona con cuenta de Google» (401).
- Si el calendario no muestra eventos, revisa `npx wrangler tail` y las Ejecuciones de Apps Script; la reserva se guarda igual.
- Los cambios del sitio no aparecen hasta subirlos a `main`; el navegador puede guardar CSS antiguo (Ctrl+Shift+R).
- El Worker publicado puede ir atrasado respecto al código: confirma con `npx wrangler deployments list`.
- Correos a spam: el DMARC en `_dmarc` debe estar creado; revisar encabezados `Authentication-Results` del correo.
- D1 devuelve los BLOB como arreglo de números: la ruta de imágenes debe convertirlos a `Uint8Array`.
- Git: `git add .` solo agrega lo que está dentro de la carpeta desde la que se ejecuta; los archivos del sitio (`js/`, `css/`) están fuera de `worker/`.

## Próximos pasos
- Confirmar que la migración 012 está aplicada en producción y agregarla a `schema.sql` o documentarla como paso aparte.
- Confirmar el registro DMARC y probar que los correos lleguen a Recibidos en Gmail, Outlook y Yahoo.
- Verificación visual en móvil de las tarjetas de servicios (dos columnas a 480 px o menos).
- Pendiente: `docs/constitution.md` y las specs de `specs/01-funcionalidad-agendamiento/` siguen como plantillas; requieren aprobación antes de completarse.
