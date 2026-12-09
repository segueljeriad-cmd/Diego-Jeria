// Script de Google Apps Script para crear y borrar eventos en el calendario de Diego.
// Se publica desde la cuenta segueljeriad@gmail.com (script.google.com → Nuevo proyecto).
//
// Configuración (Configuración del proyecto → Propiedades de la secuencia de comandos):
//   TOKEN        → clave compartida con el Worker (la misma que APPS_SCRIPT_TOKEN).
//   CALENDAR_ID  → opcional. Vacío = calendario principal de la cuenta.
//
// Publicación: Implementar → Nueva implementación → Tipo: Aplicación web
//   Ejecutar como: Yo    |    Quién tiene acceso: Cualquiera
// La URL resultante es la que se guarda en el Worker como APPS_SCRIPT_URL.

const ZONA_HORARIA = "America/Santiago";

function doPost(e) {
  try {
    const propiedades = PropertiesService.getScriptProperties();
    const datos = JSON.parse(e.postData.contents);

    if (!datos.token || datos.token !== propiedades.getProperty("TOKEN")) {
      return responder({ error: "No autorizado" });
    }

    const idCalendario = propiedades.getProperty("CALENDAR_ID");
    const calendario = idCalendario
      ? CalendarApp.getCalendarById(idCalendario)
      : CalendarApp.getDefaultCalendar();

    if (datos.accion === "crear") {
      // La fecha y hora llegan en hora de Chile; Apps Script las interpreta con esa zona.
      const inicio = Utilities.parseDate(`${datos.fecha} ${datos.hora}`, ZONA_HORARIA, "yyyy-MM-dd HH:mm");
      const fin = new Date(inicio.getTime() + (Number(datos.duracionMinutos) || 60) * 60 * 1000);
      const evento = calendario.createEvent(`${datos.servicio} · ${datos.nombre}`, inicio, fin, {
        description: [
          `Servicio: ${datos.servicio}`,
          `Cliente: ${datos.nombre}`,
          `Teléfono: ${datos.telefono}`,
          `Correo: ${datos.email}`,
        ].join("\n"),
      });
      return responder({ id: evento.getId() });
    }

    if (datos.accion === "borrar") {
      const evento = calendario.getEventById(datos.id);
      if (evento) evento.deleteEvent();
      return responder({ ok: true });
    }

    return responder({ error: "Acción desconocida" });
  } catch (err) {
    return responder({ error: String(err) });
  }
}

function responder(objeto) {
  return ContentService.createTextOutput(JSON.stringify(objeto)).setMimeType(ContentService.MimeType.JSON);
}
