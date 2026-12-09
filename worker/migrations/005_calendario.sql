-- Guarda el id del evento creado en Google Calendar, para poder borrarlo al anular.
-- Las reservas anteriores quedan sin id (NULL) y no se sincronizan.
ALTER TABLE reservas ADD COLUMN gcal_id TEXT;
