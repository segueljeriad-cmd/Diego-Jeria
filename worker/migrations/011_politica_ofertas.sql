-- Registra la aceptación de la Política de privacidad y la preferencia de ofertas especiales.
ALTER TABLE reservas ADD COLUMN politica_aceptada_en TEXT;
ALTER TABLE reservas ADD COLUMN ofertas INTEGER NOT NULL DEFAULT 0;
