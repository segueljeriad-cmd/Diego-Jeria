/* ==========================================================================
   Reserva de sesión: horarios desde la API y envío de la reserva.
   La API valida todo en el servidor; aquí solo se ayuda al usuario.
   ========================================================================== */

const API_RESERVAS = "https://diego-agenda-api.diego-masajes.workers.dev/reservas";

// Mismo horario que el Worker (lunes a viernes, bloques de una hora desde las 08:00 hasta las 19:00).
const HORAS_ATENCION = [
  "08:00", "09:00", "10:00", "11:00", "12:00", "13:00",
  "14:00", "15:00", "16:00", "17:00", "18:00", "19:00",
];

// Fecha de hoy en formato AAAA-MM-DD, en hora local del navegador.
function fechaLocalISO(fecha = new Date()) {
  const y = fecha.getFullYear();
  const m = String(fecha.getMonth() + 1).padStart(2, "0");
  const d = String(fecha.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function esDiaAtendido(fechaISO) {
  // Se fija a mediodía local para evitar desfases de zona horaria.
  const dia = new Date(`${fechaISO}T12:00:00`).getDay();
  return dia >= 1 && dia <= 5;
}

function horaYaPasada(fechaISO, hora) {
  const ahora = new Date();
  if (fechaISO !== fechaLocalISO(ahora)) return false;
  const [h, m] = hora.split(":").map(Number);
  const minutosHora = h * 60 + m;
  const minutosAhora = ahora.getHours() * 60 + ahora.getMinutes();
  return minutosHora <= minutosAhora;
}

// Fecha en español para los avisos: "miércoles 9 de diciembre de 2026"
function fechaLegible(fechaISO) {
  return new Date(`${fechaISO}T12:00:00`).toLocaleDateString("es-CL", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// Aviso reutilizable: título, texto y botones de cerrar (X y "Cerrar").
function mostrarAviso(titulo, texto) {
  const aviso = document.getElementById("modalAviso");
  if (!aviso) return;
  document.getElementById("tituloAviso").textContent = titulo;
  document.getElementById("textoAviso").textContent = texto;
  aviso.querySelectorAll("[data-cerrar-aviso]").forEach((b) => {
    b.onclick = () => aviso.close();
  });
  aviso.showModal();
}

document.addEventListener("DOMContentLoaded", () => {
  const modal = document.getElementById("modalReserva");
  const form = document.getElementById("formReserva");
  if (!modal || !form) return;

  const inputFecha = document.getElementById("fecha");
  const contenedorHoras = document.getElementById("horas");
  const btnReservar = document.getElementById("btnReservar");
  const mensaje = document.getElementById("mensajeReserva");

  let horaElegida = null;
  let cargando = false;

  const mostrarMensaje = (texto, tipo = "") => {
    mensaje.textContent = texto;
    mensaje.className = `mensaje ${tipo}`.trim();
  };

  const actualizarBoton = () => {
    btnReservar.disabled = cargando || !inputFecha.value || !horaElegida || !form.checkValidity();
  };

  const abrir = () => {
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    inputFecha.min = fechaLocalISO();
    form.querySelector("input[name='nombre']").focus();
  };

  const cerrar = () => {
    modal.hidden = true;
    document.body.style.overflow = "";
  };

  const limpiarHoras = (texto) => {
    horaElegida = null;
    contenedorHoras.replaceChildren();
    const p = document.createElement("p");
    p.className = "ayuda";
    p.textContent = texto;
    contenedorHoras.append(p);
    actualizarBoton();
  };

  const dibujarHoras = (ocupadas, fechaISO) => {
    contenedorHoras.replaceChildren();
    HORAS_ATENCION.forEach((hora) => {
      const boton = document.createElement("button");
      boton.type = "button";
      boton.className = "hora-btn";
      boton.textContent = hora;
      boton.setAttribute("aria-pressed", "false");

      const bloqueada = ocupadas.includes(hora) || horaYaPasada(fechaISO, hora);
      boton.disabled = bloqueada;
      if (bloqueada) boton.title = "No disponible";

      boton.addEventListener("click", () => {
        horaElegida = hora;
        contenedorHoras.querySelectorAll(".hora-btn").forEach((b) => b.setAttribute("aria-pressed", "false"));
        boton.setAttribute("aria-pressed", "true");
        actualizarBoton();
      });

      contenedorHoras.append(boton);
    });
    actualizarBoton();
  };

  const cargarHoras = async (fechaISO) => {
    horaElegida = null;
    if (!fechaISO) return limpiarHoras("Elige una fecha para ver los horarios.");
    if (!esDiaAtendido(fechaISO)) {
      return limpiarHoras("Atendemos de lunes a viernes. Elige otro día.");
    }

    limpiarHoras("Cargando horarios…");
    try {
      const res = await fetch(`${API_RESERVAS}?fecha=${encodeURIComponent(fechaISO)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const datos = await res.json();
      dibujarHoras(datos.ocupadas ?? [], fechaISO);
    } catch {
      limpiarHoras("No pudimos cargar los horarios. Intenta de nuevo.");
    }
  };

  // Botones que abren la ventana
  document.querySelectorAll("[data-abrir-reserva]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      abrir();
    });
  });

  // Cerrar: botón X, fondo oscuro o tecla Escape
  modal.querySelectorAll("[data-cerrar-reserva]").forEach((el) => el.addEventListener("click", cerrar));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.hidden) cerrar();
  });

  inputFecha.addEventListener("change", () => {
    mostrarMensaje("");
    cargarHoras(inputFecha.value);
  });

  form.addEventListener("input", actualizarBoton);

  // Teléfono: solo dígitos, sin empezar con 0, 1 ni 2; máximo 8, con un espacio después de los 4 primeros ("9123 4567")
  const inputTelefono = form.querySelector("input[name='telefono']");
  inputTelefono.addEventListener("input", () => {
    const digitos = inputTelefono.value.replace(/\D/g, "").replace(/^[012]+/, "").slice(0, 8);
    inputTelefono.value = digitos.length > 4 ? `${digitos.slice(0, 4)} ${digitos.slice(4)}` : digitos;
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    mostrarMensaje("");

    if (!form.checkValidity() || !horaElegida) {
      form.reportValidity();
      return mostrarMensaje("Completa todos los datos y elige un horario.", "error");
    }

    const datos = {
      fecha: inputFecha.value,
      hora: horaElegida,
      nombre: form.nombre.value,
      telefono: `+569${form.telefono.value.replace(/\D/g, "")}`,
      email: form.email.value.trim(),
      servicio: form.servicio.value,
    };

    cargando = true;
    actualizarBoton();
    mostrarMensaje("Reservando…");

    try {
      const res = await fetch(API_RESERVAS, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
      });
      const respuesta = await res.json().catch(() => ({}));

      if (res.status === 201) {
        mostrarMensaje("");
        mostrarAviso(
          "¡Reserva confirmada!",
          `Tu sesión quedó reservada para el ${fechaLegible(datos.fecha)} a las ${datos.hora}. Te enviamos un correo con los detalles.`
        );
        form.reset();
        inputFecha.value = "";
        limpiarHoras("Elige una fecha para ver los horarios.");
      } else if (res.status === 409) {
        mostrarMensaje("Ese horario acaba de ser reservado. Elige otro.", "error");
        cargarHoras(datos.fecha);
      } else {
        const detalle = respuesta.detalles?.join(", ");
        mostrarMensaje(detalle ? `Revisa los datos: ${detalle}.` : "No pudimos guardar la reserva. Intenta de nuevo.", "error");
      }
    } catch {
      mostrarMensaje("Sin conexión con el servidor. Intenta de nuevo.", "error");
    } finally {
      cargando = false;
      actualizarBoton();
    }
  });

  actualizarBoton();
});
