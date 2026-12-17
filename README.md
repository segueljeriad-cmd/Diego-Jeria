# Diego Seguel · Masajes y terapias complementarias

Sitio web de Diego Seguel, masoterapeuta y terapeuta complementario, con agenda de horas en línea.
Permite ver los servicios, reservar una hora, recibir confirmación por correo y calendario, y administrar las reservas y los servicios desde un panel.

## Partes del proyecto

| Parte | Dónde está | Tecnología | Dónde corre |
|---|---|---|---|
| Sitio público | `index.html`, `css/`, `js/` | HTML, CSS y JavaScript sin frameworks | GitHub Pages (rama `main`) |
| API y panel `/admin` | `worker/src/` | Cloudflare Workers | Cloudflare |
| Base de datos | `worker/migrations/`, `worker/schema.sql` | Cloudflare D1 (SQLite) | Cloudflare |
| Correos | `worker/src/correos.js` | Resend | Servicio externo |
| Calendario de Google | `worker/apps-script/calendario.gs` | Google Apps Script | Cuenta de Google |
| Servidor local del sitio | `scripts/servidor.js` | Node.js sin dependencias | Tu computadora |
| Pruebas | `worker/test/` | `node --test` | Tu computadora |

## Requisitos

- Node.js 22 o superior (`node -v`).
- Una cuenta de Cloudflare con Workers y D1 habilitados.
- Una cuenta de Resend con una clave de API.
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

Ejecuta las pruebas de `worker/test/` (39 pruebas). Deben pasar todas antes de subir cambios.

## Reconstruir el proyecto desde cero

Estos pasos crean una base de datos nueva y un Worker nuevo. Si solo quieres mantener el proyecto existente, ve a «Operación del día a día».

### 1. Base de datos D1

Desde `worker/`:

```
npx wrangler d1 create diego-agenda
```

Copia el `database_id` que muestra el comando y reemplázalo en `worker/wrangler.toml` (campo `database_id`).

Luego aplica el esquema completo, **un solo comando**:

```
npx wrangler d1 execute diego-agenda --remote --file=schema.sql
```

`schema.sql` crea las tablas `reservas` y `servicios` y carga los 8 servicios con sus precios, tal como están hoy en producción. Ejecútalo una sola vez, en una base vacía.

Notas importantes:
- Las carpetas `worker/migrations/` (002 a 007) son el historial de cambios de la base de datos que ya se aplicó en producción. **Para una base nueva no las ejecutes**: `schema.sql` ya las incluye todas, y volverlas a correr falla o duplica datos.
- Si una base ya existente está al día, tampoco hace falta tocarla. Al repetir la 005 aparece «duplicate column name»: significa que ya estaba aplicada.
- Los cambios de servicios (precios, textos, duración) se hacen desde el panel `/admin`, no volviendo a ejecutar el esquema.

### 2. Secretos del Worker

Desde `worker/`, cada comando pide el valor por consola (no lo escribas en el chat ni en archivos del proyecto):

```
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put APPS_SCRIPT_URL
npx wrangler secret put APPS_SCRIPT_TOKEN
```

- `RESEND_API_KEY`: clave de Resend.
- `ADMIN_PASSWORD`: clave para entrar al panel `/admin`. Elige una clave larga.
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

El Worker se ejecuta cada día a las 14:00 UTC (11:00 en Chile en verano) para enviar los recordatorios. Está configurado en `wrangler.toml` (`crons`).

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

### 5. Publicar el sitio

El sitio se publica con GitHub Pages desde la rama `main`. Sube los cambios de `index.html`, `css/` y `js/` a esa rama. Los cambios del Worker (`worker/`) no se publican con GitHub Pages: van con `npx wrangler deploy`.

## Operación del día a día

| Tarea | Comando o lugar |
|---|---|
| Cambiar precios, descripciones o duraciones de servicios | Panel `/admin`, pestaña **Servicios** (no requiere desplegar) |
| Ver y anular/eliminar horas, reenviar recordatorios | Panel `/admin`, pestaña **Reservas** |
| Cambiar textos, colores o imágenes del sitio | Archivos de `index.html`, `css/` o `img/`; publicar en `main` |
| Cambiar la lógica del Worker (horarios, correos, validaciones) | Editar `worker/src/`, probar con `npm test`, desplegar con `npx wrangler deploy` |
| Ver errores en vivo | `npx wrangler tail` desde `worker/` |
| Revisar despliegues | `npx wrangler deployments list` desde `worker/` |

Para entrar al panel, abre https://diego-agenda-api.diego-masajes.workers.dev/admin e ingresa `ADMIN_PASSWORD`.

## Horario de atención

Las horas que se ofrecen están en `worker/src/validar.js` (`HORAS_POR_DIA`):

- Martes, miércoles y jueves: 19:15 y 20:15.
- Viernes: 17:15, 18:15, 19:15 y 20:15.
- Lunes, sábado y domingo: no se atiende.

Cada sesión dura 45 minutos. El texto del horario que ve el cliente está en el footer de `index.html` y en las ventanas de reserva.

## Estructura de carpetas

```
index.html            Página principal
css/                  Estilos (styles.css: sitio; reserva.css: formulario y ventanas)
js/                   Scripts del sitio (servicios.js, reserva.js, script.js)
img/                  Logos e íconos
scripts/servidor.js   Servidor local para `npm run dev`
package.json          Scripts: dev y test
worker/
  src/                Código del Worker (API, panel, correos, calendario, validaciones)
  migrations/         Cambios de base de datos (002 a 007)
  schema.sql          Esquema completo para una base nueva (reservas y servicios)
  apps-script/        Script para el calendario de Google
  test/               Pruebas automáticas
  wrangler.toml       Configuración del Worker, D1, cron y variables
specs/, docs/, tests/ Documentos de trabajo (especificaciones y memoria del proyecto)
```

## Cosas que no deben subirse al repositorio

El `.gitignore` ya las excluye: `worker/.dev.vars`, `.env`, `worker/.wrangler/` y cualquier archivo `backup*`. Los respaldos de datos de clientes van fuera del proyecto (por ejemplo, `~/respaldos-diego/`). Nunca pegues claves de API en el chat ni en el código.




#Paleta de marca

Verde bosque (principal): #2E4736. Botones principales, títulos destacados, barra de navegación.
Verde salvia (secundario): #94B08E. Pie de página y elementos secundarios.
Terracota (acento): #C86446. Llamadas a la acción principales, como «Reserva tu sesión».
Verde oliva claro: #DCE4D7. Etiquetas, bordes suaves y fondos de iconos.
Gris carbón: #1F2421. Texto principal, sin negro puro.
Gris cálido: #626661. Textos secundarios y metadatos.
Fondos y apoyo

Fondo de la página: #FAFBF8.
Superficies (tarjetas): #FFFFFF.
Verde bosque oscuro: #22382B. Variante para estados al pasar el mouse.
Tipografía

Títulos: Fraunces.
Párrafos y menús: DM Sans.