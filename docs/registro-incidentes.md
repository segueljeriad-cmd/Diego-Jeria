Procedimiento y registro de vulneraciones de seguridad de datos personales
Diego Seguel · Masajes y terapias complementarias
Base legal: artículo 14 sexies y artículo 14 quinquies de la Ley N° 21.719.

# Qué es una vulneración

Cualquier incidente que destruya, filtre, pierda o altere datos personales de clientes, o permita acceder a ellos sin autorización. Ejemplos: que alguien entre al panel con la clave, que se envíe por error un correo con datos de otro cliente, que se pierda un archivo de respaldo, o que una cuenta de Cloudflare, Gmail o GitHub sea accedida sin permiso.

# Qué hacer, paso a paso

1. **Contener.** Cambiar las claves afectadas (`ADMIN_PASSWORD`, `RESEND_API_KEY`, etc. con `wrangler secret put`) y revocar accesos sospechosos.
2. **Registrar.** Anotar el incidente en la tabla de abajo el mismo día que se detecta, aunque aún no se conozcan todos los detalles.
3. **Evaluar el riesgo.** Si puede causar un riesgo razonable para los derechos de las personas, hay que avisar. Si es un riesgo mínimo (por ejemplo, un error que no sacó datos fuera del sistema), basta con registrarlo y documentar las medidas.
4. **Avisar a la Agencia de Protección de Datos Personales** sin dilaciones indebidas, por los medios que la Agencia habilite.
5. **Avisar a los titulares afectados.** El aviso debe ser claro y sencillo: qué datos se vieron, qué consecuencias pueden tener y qué medidas se tomaron. Si los datos son sensibles o de menores, o si involucran obligaciones económicas, bancarias o comerciales, el aviso es obligatorio. Se envía por correo a cada titular; si no es posible, se publica un aviso en un medio de alcance nacional.
6. **Corregir y prevenir.** Anotar la causa y la medida que evita que se repita.

# Registro de incidentes

| Fecha de detección | Descripción | Tipo de datos afectados | Número aproximado de titulares | Riesgo (bajo / alto) | Avisado a la Agencia (fecha) | Avisado a titulares (fecha) | Medidas adoptadas | Estado |
|---|---|---|---|---|---|---|---|---|
| | | | | | | | | |

Guardar este registro fuera del repositorio público si incluye datos personales. Este archivo solo debe tener descripciones, nunca nombres, correos ni teléfonos de clientes.
