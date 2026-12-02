-- Tabla de reservas. Solo puede haber UNA reserva activa por fecha y hora
-- (índice parcial). Las anuladas se conservan y no bloquean el horario.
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
  anulada_en            TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_reservas_token ON reservas (token);
CREATE UNIQUE INDEX IF NOT EXISTS idx_reservas_activa_fecha_hora ON reservas (fecha, hora) WHERE estado = 'activa';
