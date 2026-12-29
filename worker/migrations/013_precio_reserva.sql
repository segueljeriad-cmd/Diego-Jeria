-- Guarda el precio del servicio en cada reserva, para que no cambie si después cambia el precio del servicio.
ALTER TABLE reservas ADD COLUMN precio INTEGER;

-- Reservas anteriores: se les asigna el precio actual de su servicio (si el nombre coincide).
UPDATE reservas SET precio = (SELECT precio FROM servicios WHERE servicios.nombre = reservas.servicio) WHERE precio IS NULL;
