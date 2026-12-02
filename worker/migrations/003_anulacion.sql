-- Código secreto por reserva, usado en el enlace "Anular" del correo.
ALTER TABLE reservas ADD COLUMN token TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_reservas_token ON reservas (token);
