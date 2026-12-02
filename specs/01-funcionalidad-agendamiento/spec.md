Define el QUÉ y el POR QUÉ. No incluye nombres de archivos ni diseño de base de datos.
Prompt / Comando (/sdd-spec 001-mi-funcionalidad <idea>):
NO escribas código en ningún momento. Vamos a redactar la especificación de una nueva funcionalidad. Lee docs/constitution.md y MEMORY.md, y usa la skill sdd.

Idea inicial: CREAR AGENDAMIENTO SIN NECESIDAD DE USAR BASES DE DATOS.

Tu trabajo:
1. Hazme preguntas de UNA en UNA para eliminar ambigüedades (casos límite, comportamiento ante errores y qué queda explícitamente fuera de esta versión). Máximo 5 preguntas.
2. Con mis respuestas, genera specs/001-nombre/spec.md con la plantilla oficial:
   - Contexto y objetivo
   - Usuarios / actores
   - Historias de usuario (Como... quiero... para...)
   - Requisitos funcionales numerados (RF-x) redactados estrictamente en sintaxis EARS en español (CUANDO..., SI... ENTONCES..., MIENTRAS..., EL SISTEMA...)
   - Requisitos no funcionales
   - Casos límite
   - Fuera de alcance
   - Criterios de finalización
   - Dudas abiertas ([NECESITA ACLARACIÓN])
3. Enfréntate únicamente al QUÉ y al POR QUÉ. Nada de stack ni arquitectura. Deja el estado en "Estado: borrador".
