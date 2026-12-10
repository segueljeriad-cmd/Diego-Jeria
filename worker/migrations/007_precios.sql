-- Precios de los servicios y pack de chakras (un solo servicio).
-- Los servicios sin precio indicado quedan en NULL («Por definir»).

UPDATE servicios SET precio = 30000 WHERE nombre = 'Reiki';
UPDATE servicios SET precio = 25000 WHERE nombre = 'Tameana';
UPDATE servicios SET precio = 25000 WHERE nombre = 'Descontracturante';
UPDATE servicios SET precio = 30000 WHERE nombre = 'Piedras calientes';

-- Desbloqueo y alineación pasan a ser un solo servicio con un solo precio.
UPDATE servicios
   SET nombre = 'Desbloqueo y alineación de chakras',
       descripcion = 'A través de un péndulo se evalúa en qué situación se encuentran los chakras del consultante. Con la situación clara, se libera cada bloqueo con la ayuda de una plantilla. Luego se evalúa si el flujo energético de cada nodo está sobrecargado o con hipofunción, y se equilibra con el péndulo para dejarlo en condiciones óptimas.',
       precio = 20000
 WHERE nombre = 'Desbloqueo de chakras';

DELETE FROM servicios WHERE nombre = 'Alineación de chakras';

UPDATE servicios SET precio = 20000 WHERE nombre = 'Relajación';
UPDATE servicios SET precio = 20000 WHERE nombre IN ('Masaje reductivo', 'Masaje de drenaje linfático');
