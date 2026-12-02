-- Agrega el correo del cliente y la marca de recordatorio enviado.
ALTER TABLE reservas ADD COLUMN email TEXT;
ALTER TABLE reservas ADD COLUMN recordatorio_enviado INTEGER NOT NULL DEFAULT 0;
