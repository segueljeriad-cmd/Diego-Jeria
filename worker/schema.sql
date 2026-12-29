-- Esquema completo de la base D1 "diego-agenda" (estado actual de producción).
-- Para una base NUEVA basta con ejecutar este archivo una sola vez:
--   npx wrangler d1 execute diego-agenda --remote --file=schema.sql
-- Las migraciones de migrations/ ya están incluidas aquí; no las ejecutes encima.

-- Reservas. Solo puede haber UNA reserva activa por fecha y hora (índice parcial).
-- Las anuladas se conservan y no bloquean el horario.
CREATE TABLE IF NOT EXISTS reservas (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  fecha                 TEXT NOT NULL,
  hora                  TEXT NOT NULL,
  nombre                TEXT NOT NULL,
  telefono              TEXT NOT NULL,
  email                 TEXT,
  servicio              TEXT NOT NULL,
  recordatorio_enviado  INTEGER NOT NULL DEFAULT 0,
  token                 TEXT,
  estado                TEXT NOT NULL DEFAULT 'activa',
  creado_en             TEXT NOT NULL DEFAULT (datetime('now')),
  anulada_en            TEXT,
  gcal_id               TEXT,
  oficina               TEXT,
  confirmada_en         TEXT,
  politica_aceptada_en  TEXT,
  ofertas               INTEGER NOT NULL DEFAULT 0,
  precio                INTEGER
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_reservas_token ON reservas (token);
CREATE UNIQUE INDEX IF NOT EXISTS idx_reservas_activa_fecha_hora ON reservas (fecha, hora) WHERE estado = 'activa';

-- Servicios que se muestran en el sitio y se eligen al reservar.
-- Precio en pesos chilenos; NULL = "Por definir". Duración en minutos.
CREATE TABLE IF NOT EXISTS servicios (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre           TEXT NOT NULL UNIQUE,
  categoria        TEXT NOT NULL CHECK (categoria IN ('masajes', 'terapias')),
  descripcion      TEXT NOT NULL DEFAULT '',
  precio           INTEGER,
  duracion_minutos INTEGER NOT NULL DEFAULT 45,
  orden            INTEGER NOT NULL DEFAULT 0,
  icono            TEXT
);

-- Servicios iniciales (estado de producción). Se pueden cambiar después desde el panel /admin.
INSERT INTO servicios (nombre, categoria, descripcion, precio, duracion_minutos, orden) VALUES ('Reiki', 'terapias', 'Es una práctica que se origina en Japón, consta de la anteposición de manos en diferentes puntos del cuerpo para lograr el bienestar del consultante.', 30000, 45, 1);
INSERT INTO servicios (nombre, categoria, descripcion, precio, duracion_minutos, orden) VALUES ('Tameana', 'terapias', 'Es una práctica energética y vibracional la cual se realiza con cristales de cuarzo cristal, combinando geometría sagrada y diferentes simbologías que ayudan con el proceso de sanación del consultante.', 25000, 45, 2);
INSERT INTO servicios (nombre, categoria, descripcion, precio, duracion_minutos, orden) VALUES ('Desbloqueo y alineación de chakras', 'terapias', 'A través de un péndulo se evalúa en qué situación se encuentran los chakras del consultante. Con la situación clara, se libera cada bloqueo con la ayuda de una plantilla. Luego se evalúa si el flujo energético de cada nodo está sobrecargado o con hipofunción, y se equilibra con el péndulo para dejarlo en condiciones óptimas.', 20000, 45, 4);
INSERT INTO servicios (nombre, categoria, descripcion, precio, duracion_minutos, orden) VALUES ('Descontracturante', 'masajes', 'Son el conjunto de técnicas manuales para conseguir la relajación de la musculatura y disminuir la tensión en tejido conectivo y tejido blando, quitando contracturas, dolencias y malestar.', 25000, 45, 5);
INSERT INTO servicios (nombre, categoria, descripcion, precio, duracion_minutos, orden) VALUES ('Relajación', 'masajes', 'Son el conjunto de técnicas manuales para conseguir la relajación de la musculatura y disminuir la tensión en tejido conectivo y tejido blando, quitando contracturas, dolencias y malestar.', 20000, 45, 6);
INSERT INTO servicios (nombre, categoria, descripcion, precio, duracion_minutos, orden) VALUES ('Piedras calientes', 'masajes', 'Son el conjunto de técnicas manuales para conseguir la relajación de la musculatura y disminuir la tensión en tejido conectivo y tejido blando, quitando contracturas, dolencias y malestar.', 30000, 45, 7);
INSERT INTO servicios (nombre, categoria, descripcion, precio, duracion_minutos, orden) VALUES ('Masaje reductivo', 'masajes', 'Son el conjunto de técnicas manuales para conseguir la relajación de la musculatura y disminuir la tensión en tejido conectivo y tejido blando, quitando contracturas, dolencias y malestar.', 20000, 45, 8);
INSERT INTO servicios (nombre, categoria, descripcion, precio, duracion_minutos, orden) VALUES ('Masaje de drenaje linfático', 'masajes', 'Son el conjunto de técnicas manuales para conseguir la relajación de la musculatura y disminuir la tensión en tejido conectivo y tejido blando, quitando contracturas, dolencias y malestar.', 20000, 45, 9);

-- Ícono de cada servicio (clave de worker/src/iconos.js).
UPDATE servicios SET icono = 'mano' WHERE nombre = 'Descontracturante';
UPDATE servicios SET icono = 'hoja' WHERE nombre = 'Relajación';
UPDATE servicios SET icono = 'llama' WHERE nombre = 'Piedras calientes';
UPDATE servicios SET icono = 'regla' WHERE nombre = 'Masaje reductivo';
UPDATE servicios SET icono = 'gota' WHERE nombre = 'Masaje de drenaje linfático';
UPDATE servicios SET icono = 'destello' WHERE nombre = 'Reiki';
UPDATE servicios SET icono = 'luna' WHERE nombre = 'Tameana';
UPDATE servicios SET icono = 'flor' WHERE nombre = 'Desbloqueo y alineación de chakras';

-- Un ícono solo puede usarlo un servicio.
CREATE UNIQUE INDEX IF NOT EXISTS idx_servicios_icono ON servicios (icono) WHERE icono IS NOT NULL;
