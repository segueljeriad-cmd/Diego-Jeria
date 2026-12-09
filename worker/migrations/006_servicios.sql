-- Servicios que se muestran en el sitio y se eligen al reservar.
-- Precio en pesos chilenos; NULL = "Por definir". Duración en minutos.
CREATE TABLE IF NOT EXISTS servicios (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre           TEXT NOT NULL UNIQUE,
  categoria        TEXT NOT NULL CHECK (categoria IN ('masajes', 'terapias')),
  descripcion      TEXT NOT NULL DEFAULT '',
  precio           INTEGER,
  duracion_minutos INTEGER NOT NULL DEFAULT 45,
  orden            INTEGER NOT NULL DEFAULT 0
);

INSERT INTO servicios (nombre, categoria, descripcion, precio, duracion_minutos, orden) VALUES ('Reiki', 'terapias', 'Es una práctica que se origina en Japón, consta de la anteposición de manos en diferentes puntos del cuerpo para lograr el bienestar del consultante.', NULL, 45, 1);
INSERT INTO servicios (nombre, categoria, descripcion, precio, duracion_minutos, orden) VALUES ('Tameana', 'terapias', 'Es una práctica energética y vibracional la cual se realiza con cristales de cuarzo cristal, combinando geometría sagrada y diferentes simbologías que ayudan con el proceso de sanación del consultante.', NULL, 45, 2);
INSERT INTO servicios (nombre, categoria, descripcion, precio, duracion_minutos, orden) VALUES ('Alineación de chakras', 'terapias', 'A través de una plantilla y con un péndulo se puede evaluar si el flujo energético de uno de estos nodos está sobrecargado o con hipofunción. Se trabaja con un péndulo para dejar en condiciones óptimas cada uno de estos.', NULL, 45, 3);
INSERT INTO servicios (nombre, categoria, descripcion, precio, duracion_minutos, orden) VALUES ('Desbloqueo de chakras', 'terapias', 'A través de un péndulo se puede evaluar en qué situación se encuentran los chakras del consultante. Una vez evaluado y con la situación clara, se procede al trabajo de desbloqueo con la ayuda de una plantilla, con la cual se liberan los bloqueos en cada uno de estos.', NULL, 45, 4);
INSERT INTO servicios (nombre, categoria, descripcion, precio, duracion_minutos, orden) VALUES ('Descontracturante', 'masajes', 'Son el conjunto de técnicas manuales para conseguir la relajación de la musculatura y disminuir la tensión en tejido conectivo y tejido blando, quitando contracturas, dolencias y malestar.', NULL, 45, 5);
INSERT INTO servicios (nombre, categoria, descripcion, precio, duracion_minutos, orden) VALUES ('Relajación', 'masajes', 'Son el conjunto de técnicas manuales para conseguir la relajación de la musculatura y disminuir la tensión en tejido conectivo y tejido blando, quitando contracturas, dolencias y malestar.', NULL, 45, 6);
INSERT INTO servicios (nombre, categoria, descripcion, precio, duracion_minutos, orden) VALUES ('Piedras calientes', 'masajes', 'Son el conjunto de técnicas manuales para conseguir la relajación de la musculatura y disminuir la tensión en tejido conectivo y tejido blando, quitando contracturas, dolencias y malestar.', NULL, 45, 7);
INSERT INTO servicios (nombre, categoria, descripcion, precio, duracion_minutos, orden) VALUES ('Masaje reductivo', 'masajes', 'Son el conjunto de técnicas manuales para conseguir la relajación de la musculatura y disminuir la tensión en tejido conectivo y tejido blando, quitando contracturas, dolencias y malestar.', NULL, 45, 8);
INSERT INTO servicios (nombre, categoria, descripcion, precio, duracion_minutos, orden) VALUES ('Masaje de drenaje linfático', 'masajes', 'Son el conjunto de técnicas manuales para conseguir la relajación de la musculatura y disminuir la tensión en tejido conectivo y tejido blando, quitando contracturas, dolencias y malestar.', NULL, 45, 9);
