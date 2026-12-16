-- Imagen opcional por servicio (se guarda en la base de datos y se sirve desde el Worker).
ALTER TABLE servicios ADD COLUMN imagen BLOB;
ALTER TABLE servicios ADD COLUMN imagen_tipo TEXT;
