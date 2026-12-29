# Diego Seguel · Masajes y terapias complementarias

Sitio web de Diego Seguel, masoterapeuta y terapeuta complementario, con agenda de horas en línea.
Permite ver los servicios, reservar una hora, recibir confirmación y recordatorios por correo, sincronizar la hora con Google Calendar y administrar reservas, servicios y clientes desde un panel privado.

## Funcionalidades

### Sitio público (`index.html`)

- **Portada con carrusel** de cuatro imágenes (masajes, Reiki, Tameana y péndulo), con botones de anterior, siguiente y pausa. Se pausa con `prefers-reduced-motion`.
- **Servicios**: tarjetas con foto (o solo ícono si el servicio no tiene foto), duración y botón «Ver detalle». El detalle se abre solo desde ese botón y muestra la descripción del servicio. Los servicios y su precio vienen de la API (`GET /servicios`).
- **Reserva de hora** en una ventana (modal):
  - Fecha y horarios disponibles según el día (ver «Horario de atención»).
  - Las horas ya reservadas no aparecen.
  - Regla de anticipación: la primera fecha posible es el tercer día hábil después de hoy.
  - Al elegir un servicio se muestra su duración («45 min aprox.») y su precio.
  - Casilla obligatoria «He leído y acepto la Política de Privacidad» (abre en otra pestaña) y casilla opcional «Quiero recibir ofertas especiales sobre los servicios».
  - Validación de campos: si falta un dato, el mensaje aparece dentro del campo (o debajo, en las casillas) y el borde se pone rojo. Al enviar, se muestran todos los campos obligatorios vacíos.
  - Validación del correo: espacios, longitud máxima de 254 caracteres, formato usuario@dominio, sin puntos al inicio o final de la parte local ni puntos seguidos. El correo se muestra y se envía siempre en minúsculas.
  - Teléfono chileno: prefijo +569 fijo y 8 dígitos.
  - El borrador del formulario se guarda en la sesión del navegador (no la hora elegida).
- **Confirmación** en la misma ventana: «¡Reserva confirmada!», fecha y hora, y el aviso de revisar la carpeta de spam.
- **Política de Privacidad** (`privacidad.html`): con la misma barra de navegación y pie de página. Enlace en el pie de página y en el formulario.
- **Pie de página** con horario, teléfono (texto, no enlace), dirección y enlace a la política.
- **Indexación**: `robots.txt` (permite el sitio y bloquea `/agenda`, `/anular`, `/mantener` y `/confirmar`), `sitemap.xml` y datos estructurados (JSON-LD) en la portada.

### Correos (Resend)

Desde `reservas@diegoseguel.cl`, con respuesta a `reservas@diegoseguel.cl` (Reply-To). Cada correo tiene versión HTML y texto.

- **Confirmación** al reservar: servicio, fecha, hora, duración («aproximadamente»), precio, dirección con botón «Cómo llegar» (Google Maps), oficina (se envía un día antes) y enlace para anular.
- **Recordatorio** el día anterior a la sesión, a las 14:00 UTC (11:00 en Chile en verano). Incluye la oficina si ya está asignada, y un botón «Confirmar».
- **Anulación** desde el enlace del correo o desde el panel. Se libera el horario y se borra el evento del calendario.

Para que los correos lleguen a la bandeja de entrada y no a spam, el dominio necesita DKIM (de Resend), SPF y DMARC. La recepción de respuestas usa Cloudflare Email Routing (ver «Configuración de correo»).

### Panel `/agenda`

Acceso con `ADMIN_PASSWORD`. Tiene tres pestañas:

- **Reservas**: listado de las horas con estado (activa, anulada, confirmada). Permite:
  - Agregar una hora manualmente (sin las reglas de anticipación ni la casilla de política; queda marcada como «Manual» en ofertas).
  - Anular una hora.
  - Asignar la oficina y enviar el recordatorio (el botón se habilita solo con oficina asignada).
  - Ver el aviso de los datos antes de enviarlo, con botón de editar la oficina dentro del mismo modal.
- **Servicios**: alta, edición y eliminación. Cada servicio tiene nombre, categoría, descripción, precio, duración (15 a 240 minutos), ícono, y una imagen opcional (JPG, PNG o WebP, máximo 400 KB, se puede arrastrar al recuadro). Sin imagen, la tarjeta usa la foto del sitio o solo el ícono. Los cambios se ven en el sitio sin desplegar.
- **Clientes**: base de todos los clientes que han reservado, incluidas las anulaciones, con:
  - Resumen: total de horas activas, anuladas, clientes únicos, clientes con más de un servicio, y quiénes aceptan ofertas (Sí / No / Manual).
  - Gráfico de barras por servicio.
  - Tabla paginada de 15 en 15 con fecha, servicio, teléfono, correo, estado y aceptación de ofertas.
  - Descarga en CSV de la lista de clientes y de un respaldo completo (incluye fecha de aceptación de la política).
  - Eliminación definitiva: nunca es automática. El administrador debe descargar el respaldo y confirmar con dos casillas. Solo se eliminan las anulaciones y las reservas con más de 12 meses de antigüedad.

### Calendario de Google

Cada reserva confirmada crea un evento en Google Calendar mediante Apps Script (`worker/apps-script/calendario.gs`). Si el calendario falla, la reserva se guarda igual.

## Partes del proyecto

| Parte | Dónde está | Tecnología | Dónde corre |
|---|---|---|---|
| Sitio público | `index.html`, `privacidad.html`, `css/`, `js/`, `img/` | HTML, CSS y JavaScript sin frameworks | GitHub Pages (rama `main`) |
| API y panel `/agenda` | `worker/src/` | Cloudflare Workers | Cloudflare |
| Base de datos | `worker/migrations/`, `worker/schema.sql` | Cloudflare D1 (SQLite) | Cloudflare |
| Correos | `worker/src/correos.js`, `worker/src/recordatorios.js` | Resend | Servicio externo |
| Calendario de Google | `worker/apps-script/calendario.gs` | Google Apps Script | Cuenta de Google |
| Servidor local del sitio | `scripts/servidor.js` | Node.js sin dependencias | Tu computadora |
| Pruebas | `worker/test/` | `node --test` | Tu computadora |

## Requisitos

- Node.js 22 o superior (`node -v`).
- Una cuenta de Cloudflare con Workers y D1 habilitados.
- Una cuenta de Resend con una clave de API y el dominio `diegoseguel.cl` verificado.
- La cuenta de Google que tendrá el calendario de las horas (segueljeriad@gmail.com).
- Una cuenta de GitHub con acceso al repositorio.

No hace falta `npm install`: el proyecto no tiene dependencias. Wrangler se descarga solo la primera vez que usas `npx wrangler`.

## Levantar el sitio en tu computadora

```
cd 1.Diego-Masajes
npm run dev
```

Abre http://localhost:8000. Si el puerto está ocupado:

```
PORT=8123 npm run dev
```

Los puertos 8000 y 5500 (Live Server de VS Code) están permitidos por la API. Otros puertos sirven la página, pero las reservas y los servicios no cargarán desde la API.

La página usa la API de producción (`https://diego-agenda-api.diego-masajes.workers.dev`), definida en `js/reserva.js` y `js/servicios.js`. Para probar contra un Worker local, cambia esas dos URL.

## Pruebas

```
npm test
```

Ejecuta las pruebas de `worker/test/` (44 pruebas). Deben pasar todas antes de subir cambios.

## Reconstruir el proyecto desde cero

Estos pasos crean una base de datos nueva y un Worker nuevo. Si solo quieres mantener el proyecto existente, ve a «Operación del día a día».

### 1. Base de datos D1

Desde `worker/`:

```
npx wrangler d1 create diego-agenda
```

Copia el `database_id` que muestra el comando y reemplázalo en `worker/wrangler.toml` (campo `database_id`).

Luego aplica el esquema, **un solo comando**, en una base vacía:

```
npx wrangler d1 execute diego-agenda --remote --file=schema.sql
```

`schema.sql` crea las tablas `reservas` y `servicios`, incluye el ícono de cada servicio, las columnas de confirmación, oficina y política/ofertas, y carga los 8 servicios con sus precios.

**Pendiente en `schema.sql`:** no incluye las columnas de imagen de servicio de la migración `012_imagen_servicio.sql` (`imagen` e `imagen_tipo`). En una base nueva hay que ejecutar también ese archivo, o agregar sus dos columnas a `schema.sql`. En la base de producción la migración 012 debe estar aplicada para que las imágenes de servicios funcionen.

Notas importantes:
- Las migraciones de `worker/migrations/` (002 a 012) son el historial de cambios ya aplicados en producción. **Para una base nueva no las ejecutes**, salvo la 012 como se indica arriba: volver a correr una migración ya aplicada falla («duplicate column name») o duplica datos.
- Los cambios de servicios (precios, textos, duración, imagen) se hacen desde el panel `/agenda`, no volviendo a ejecutar el esquema.

### 2. Secretos del Worker

Desde `worker/`, cada comando pide el valor por consola (no lo escribas en el chat ni en archivos del proyecto):

```
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put APPS_SCRIPT_URL
npx wrangler secret put APPS_SCRIPT_TOKEN
```

- `RESEND_API_KEY`: clave de Resend.
- `ADMIN_PASSWORD`: clave para entrar al panel `/agenda`. Elige una clave larga.
- `APPS_SCRIPT_URL`: URL de la aplicación web de Apps Script (termina en `/exec`). Ver el paso 4.
- `APPS_SCRIPT_TOKEN`: la misma clave que la propiedad `TOKEN` de Apps Script. Puedes generarla con `openssl rand -hex 24`.

Las variables que no son secretos están en `worker/wrangler.toml` (`ALLOWED_ORIGIN`, `EMAIL_FROM`, `PUBLIC_API_URL`).

### 3. Desplegar el Worker

Desde `worker/` (importante: en otra carpeta Wrangler intenta crear un proyecto nuevo):

```
npx wrangler deploy
```

Verifica que la API responda:

```
curl https://diego-agenda-api.diego-masajes.workers.dev/servicios
```

El Worker se ejecuta cada día a las 14:00 UTC para enviar los recordatorios. Está configurado en `wrangler.toml` (`crons`).

Rutas del Worker en el dominio `diegoseguel.cl`: `www.diegoseguel.cl/agenda*`, `/anular*`, `/mantener*` y `/confirmar*`.

### 4. Calendario de Google (Apps Script)

1. Entra a https://script.google.com con la cuenta del calendario.
2. Crea un proyecto nuevo, borra el código de ejemplo y pega el contenido de `worker/apps-script/calendario.gs`.
3. En **Configuración del proyecto → Propiedades de la secuencia de comandos** agrega:
   - `TOKEN`: el mismo valor que `APPS_SCRIPT_TOKEN`.
   - `CALENDAR_ID` (opcional): vacío usa el calendario principal de la cuenta.
4. Ejecuta cualquier función una vez desde el editor y acepta los permisos de Calendar.
5. **Implementar → Nueva implementación → Aplicación web**. Configura:
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquiera** (si eliges «Cualquier persona que tenga una Cuenta de Google», la API recibe 401).
6. Copia la URL que termina en `/exec` y guárdala como `APPS_SCRIPT_URL` (paso 2).

Si cambias el código del script, hay que crear una nueva versión de la implementación; la URL no cambia.

### 5. Configuración de correo

**Resend (envío):** el dominio `diegoseguel.cl` está verificado en Resend. Resend usa el subdominio `send.diegoseguel.cl` para el SPF de envío, y el registro DKIM `resend._domainkey`.

**Cloudflare Email Routing (recepción de `reservas@diegoseguel.cl`):** en Cloudflare, dentro de `diegoseguel.cl` → **Email → Email Routing**:
- Registros MX de Cloudflare (`route1`, `route2`, `route3`) y TXT SPF `v=spf1 include:_spf.mx.cloudflare.net ~all`.
- Destino verificado: `segueljeriad@gmail.com`.
- Regla: `reservas@diegoseguel.cl` → enviar a `segueljeriad@gmail.com` (activa).

**DMARC (pendiente de confirmar):** registro TXT en `_dmarc.diegoseguel.cl` con `v=DMARC1; p=none; rua=mailto:segueljeriad@gmail.com`. Empieza sin bloquear correos; ayuda a que los proveedores no envíen los correos a spam.

El envío usa `reply_to: reservas@diegoseguel.cl` (en `worker/src/recordatorios.js`).

### 6. Publicar el sitio

El sitio se publica con GitHub Pages desde la rama `main`. Sube los cambios de `index.html`, `privacidad.html`, `css/`, `js/`, `img/`, `robots.txt` y `sitemap.xml` a esa rama. Los cambios del Worker (`worker/`) no se publican con GitHub Pages: van con `npx wrangler deploy`.

Si los estilos se ven antiguos, purga la caché de Cloudflare (Caching → Configuration → Purge Everything).

## Operación del día a día

| Tarea | Comando o lugar |
|---|---|
| Cambiar precios, descripciones, duraciones, íconos o imágenes de servicios | Panel `/agenda`, pestaña **Servicios** (no requiere desplegar) |
| Ver, agregar, anular reservas, asignar oficina y enviar recordatorios | Panel `/agenda`, pestaña **Reservas** |
| Ver clientes, descargar CSV o respaldo, eliminar datos antiguos | Panel `/agenda`, pestaña **Clientes** |
| Cambiar textos, colores o imágenes del sitio | Archivos de `index.html`, `css/` o `img/`; publicar en `main` |
| Cambiar la lógica del Worker (horarios, correos, validaciones) | Editar `worker/src/`, probar con `npm test`, desplegar con `npx wrangler deploy` |
| Ver errores en vivo | `npx wrangler tail` desde `worker/` |
| Revisar despliegues | `npx wrangler deployments list` desde `worker/` |

Para entrar al panel, abre https://www.diegoseguel.cl/agenda e ingresa `ADMIN_PASSWORD`. El panel no aparece enlazado en el sitio público, a propósito.

## Horario de atención

Las horas que se ofrecen están en `worker/src/validar.js` (`HORAS_POR_DIA`):

- Martes, miércoles y jueves: 19:15 y 20:15.
- Viernes: 17:15, 18:15, 19:15 y 20:15.
- Lunes, sábado y domingo: no se atiende.

Cada sesión dura 45 minutos. El texto del horario que ve el cliente está en el footer de `index.html` y en la ventana de reserva.

## Estructura de carpetas

```
index.html            Página principal
privacidad.html       Política de Privacidad
robots.txt            Reglas para buscadores y asistentes de IA
sitemap.xml           Mapa del sitio para buscadores
css/                  Estilos (styles.css: sitio; reserva.css: formulario y ventanas)
js/                   Scripts del sitio (servicios.js, reserva.js, script.js)
img/                  Fotos, logos e íconos
fonts/                Fuentes Fraunces y DM Sans alojadas en el sitio (sin consultar a Google)
scripts/servidor.js   Servidor local para `npm run dev`
package.json          Scripts: dev y test
worker/
  src/                Código del Worker (API, panel, correos, calendario, validaciones, clientes, servicios)
  migrations/         Cambios de base de datos (002 a 012)
  schema.sql          Esquema para una base nueva (ver nota en «Reconstruir»)
  apps-script/        Script para el calendario de Google
  test/               Pruebas automáticas
  wrangler.toml       Configuración del Worker, D1, cron y variables
docs/registro-incidentes.md  Procedimiento y registro de vulneraciones de seguridad (artículo 14 sexies)
specs/, docs/, tests/ Documentos de trabajo (especificaciones y memoria del proyecto)
```

## Cosas que no deben subirse al repositorio

El `.gitignore` ya las excluye: `worker/.dev.vars`, `.env`, `worker/.wrangler/` y cualquier archivo `backup*`. Los respaldos de datos de clientes van fuera del proyecto (por ejemplo, `~/respaldos-diego/`). Nunca pegues claves de API en el chat ni en el código.

---

# Paleta de marca

Verde bosque (principal): #2E4736. Botones principales, títulos destacados, barra de navegación.
Verde salvia (secundario): #94B08E. Pie de página y elementos secundarios.
Terracota (acento): #C86446. Llamadas a la acción principales, como «Reserva tu sesión».
Verde oliva claro: #DCE4D7. Etiquetas, bordes suaves y fondos de iconos.
Gris carbón: #1F2421. Texto principal, sin negro puro.
Gris cálido: #626661. Textos secundarios y metadatos.

Fondos y apoyo:
- Fondo de la página: #FAFBF8.
- Superficies (tarjetas): #FFFFFF.
- Verde bosque oscuro: #22382B. Variante para estados al pasar el mouse.

# Tipografía

- Títulos: Fraunces.
- Párrafos y menús: DM Sans.
