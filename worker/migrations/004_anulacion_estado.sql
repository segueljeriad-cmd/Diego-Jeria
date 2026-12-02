-- Las reservas anuladas se conservan con estado 'anulada'.
-- La restricción de horario pasa a aplicar solo a reservas activas.
-- SQLite no permite quitar una restricción UNIQUE, por eso se reconstruye la tabla.

CREATE TABLE reservas_nueva (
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
  anulada_en            TEXT
);

INSERT INTO reservas_nueva (id, fecha, hora, nombre, telefono, email, servicio, recordatorio_enviado, token, creado_en)
SELECT id, fecha, hora, nombre, telefono, email, servicio, recordatorio_enviado, token, creado_en FROM reservas;

DROP TABLE reservas;
ALTER TABLE reservas_nueva RENAME TO reservas;

CREATE UNIQUE INDEX IF NOT EXISTS idx_reservas_token ON reservas (token);
CREATE UNIQUE INDEX IF NOT EXISTS idx_reservas_activa_fecha_hora ON reservas (fecha, hora) WHERE estado = 'activa';
