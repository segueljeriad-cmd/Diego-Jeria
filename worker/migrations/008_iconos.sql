-- Ícono elegido para cada servicio (clave de worker/src/iconos.js). NULL = ícono por categoría.
ALTER TABLE servicios ADD COLUMN icono TEXT;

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
