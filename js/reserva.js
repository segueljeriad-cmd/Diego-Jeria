/* ==========================================================================
   Reserva de sesión: horarios desde la API y envío de la reserva.
   La API valida todo en el servidor; aquí solo se ayuda al usuario.
   ========================================================================== */

const API_RESERVAS = "https://diego-agenda-api.diego-masajes.workers.dev/reservas";

// Tercer día hábil (lunes a viernes) después de hoy: primera fecha que se puede agendar.
function fechaMinimaLocal() {
  const d = new Date();
  let contados = 0;
  while (contados < 3) {
    d.setDate(d.getDate() + 1);
    const dia = d.getDay();
    if (dia !== 0 && dia !== 6) contados++;
  }
  return fechaLocalISO(d);
}

// Fecha de hoy en formato AAAA-MM-DD, en hora local del navegador.
function fechaLocalISO(fecha = new Date()) {
  const y = fecha.getFullYear();
  const m = String(fecha.getMonth() + 1).padStart(2, "0");
  const d = String(fecha.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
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

// Fecha corta para el aviso: "jueves, 17 de diciembre"
function fechaSinAnio(fechaISO) {
  return new Date(`${fechaISO}T12:00:00`).toLocaleDateString("es-CL", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).replace(",", "");
}

// Aviso reutilizable: título, texto y botones de cerrar (X y "Cerrar").
function mostrarAviso(titulo, parrafos, destacado) {
  const aviso = document.getElementById("modalAviso");
  if (!aviso) return;
  document.getElementById("tituloAviso").textContent = titulo;
  const contenedor = document.getElementById("textoAviso");
  const nodos = [];
  if (destacado) {
    const caja = document.createElement("div");
    caja.className = "aviso-destacado";
    caja.textContent = destacado;
    nodos.push(caja);
  }
  for (const texto of [parrafos].flat()) {
    const p = document.createElement("p");
    p.textContent = texto;
    nodos.push(p);
  }
  contenedor.replaceChildren(...nodos);
  aviso.querySelectorAll("[data-cerrar-aviso]").forEach((b) => {
    b.onclick = () => aviso.close();
  });
  aviso.showModal();
}

// Devuelve el motivo por el que el correo no es válido, o "" si lo es.
function motivoErrorCorreo(valor) {
  const v = valor.trim();
  if (v === "") return "";
  if (/\s/.test(v)) return "El correo no puede contener espacios.";
  if (v.length > 254) return "El correo no puede superar los 254 caracteres.";
  const partes = v.split("@");
  if (partes.length !== 2) return "Ingresa un correo electrónico válido.";
  const [local, dominio] = partes;
  if (!/^[A-Za-z0-9_%+-]+(\.[A-Za-z0-9_%+-]+)*$/.test(local)) return "Ingresa un correo electrónico válido.";
  if (!/^[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/.test(dominio)) return "Ingresa un correo electrónico válido.";
  return "";
}

document.addEventListener("DOMContentLoaded", () => {
  const modal = document.getElementById("modalReserva");
  const form = document.getElementById("formReserva");
  function configurarObligatorios(form) {
    var revisores = [];
    var anclaDe = function (campo) {
      if (campo.type === "checkbox") return campo.closest("label") || campo;
      return campo.closest(".telefono-grupo") || campo;
    };
    var textoDe = function (campo) {
      return campo.type === "checkbox" ? "Debes aceptar la Política de Privacidad para agendar." : campo.name === "nombre" ? "Ingresa tu nombre y apellido" : campo.name === "telefono" || campo.name === "telefono_digitos" ? "Ingresa un teléfono válido" : campo.name === "email" ? "Ingresa un correo electrónico válido." : campo.name === "servicio" ? "Selecciona un servicio." : campo.name === "hora" ? "Selecciona un horario." : "Este campo es obligatorio.";
    };
    var mensajeDe = function (campo) {
      var ancla = anclaDe(campo);
      var msg = ancla.nextElementSibling;
      if (!msg || !msg.classList.contains("campo-error")) {
        msg = document.createElement("small");
        msg.className = "campo-error";
        msg.style.cssText = "display:none;text-align:right;color:#b0553a;font-size:0.85rem;font-weight:500;margin-top:4px";
      msg.textContent = textoDe(campo);
        ancla.insertAdjacentElement("afterend", msg);
      }
      return msg;
    };
    var vacio = function (campo) {
      return campo.type === "checkbox" ? !campo.checked : campo.value.trim() === "";
    };
    form.querySelectorAll("[required]").forEach(function (campo) {
      // Campos de texto y listas: el mensaje va dentro del campo y el borde se pone rojo.
      // Las casillas siguen mostrando el mensaje debajo.
      var esSelect = campo.tagName === "SELECT";
      campo.dataset.textoOriginal = esSelect ? (campo.options[0] ? campo.options[0].textContent : "") : (campo.placeholder || "");
      // El nombre muestra su aviso solo al pulsar "Confirmar reserva" (forzar = true).
      var soloAlEnviar = campo.name === "nombre";
      var revisar = function (forzar) {
        var motivo = campo.type === "email" && !vacio(campo) ? motivoErrorCorreo(campo.value) : "";
        var faltaAhora = vacio(campo) || motivo !== "";
        if (soloAlEnviar && forzar !== true) {
          if (!faltaAhora) {
            campo.classList.remove("campo-invalido");
            campo.placeholder = campo.dataset.textoOriginal;
          }
          return;
        }
        if (campo.type === "checkbox" || (campo.type === "email" && !vacio(campo))) {
          var msgCampo = mensajeDe(campo);
          msgCampo.textContent = motivo || textoDe(campo);
          msgCampo.style.display = faltaAhora ? "block" : "none";
          if (campo.type === "checkbox") return;
          campo.classList.toggle("campo-invalido", faltaAhora);
          return;
        }
        campo.classList.toggle("campo-invalido", faltaAhora);
        if (esSelect) {
          if (campo.options[0]) campo.options[0].textContent = faltaAhora ? textoDe(campo) : campo.dataset.textoOriginal;
        } else {
          campo.placeholder = faltaAhora ? textoDe(campo) : campo.dataset.textoOriginal;
        }
      };
      revisores.push(function () { revisar(true); });
      if (campo.type === "email") {
        campo.addEventListener("input", function () {
          var pos = campo.selectionStart;
          var minusculas = campo.value.toLowerCase();
          if (minusculas !== campo.value) {
            campo.value = minusculas;
            campo.setSelectionRange(pos, pos);
          }
        });
      }
      campo.addEventListener("blur", revisar);
      campo.addEventListener("change", revisar);
      campo.addEventListener("input", function () {
        if (campo.type !== "checkbox" && !vacio(campo) && (campo.type !== "email" || campo.classList.contains("campo-invalido"))) revisar();
      });
    });
    // Muestra el mensaje en todos los obligatorios vacíos y enfoca el primero.
    return function revisarTodos() {
      revisores.forEach(function (r) { r(); });
      var primero = Array.prototype.find.call(form.querySelectorAll("[required]"), function (c) { return vacio(c); });
      if (primero) primero.focus();
      return Boolean(primero);
    };
  }

  var revisarObligatorios = configurarObligatorios(form);

  // Nombre: solo letras y espacios, en mayúsculas, máximo 30 caracteres.
  const inputNombre = form.querySelector("input[name=nombre]");
  // Formato fijo: primera letra de cada palabra en mayúscula, el resto en minúscula.
  function formatearNombreCampo() {
    inputNombre.value = inputNombre.value
      .trim()
      .replace(/\s+/g, " ")
      .toLocaleLowerCase("es-CL")
      .replace(/(^|\s)(\S)/gu, (_, espacio, letra) => espacio + letra.toLocaleUpperCase("es-CL"));
  }
  inputNombre.addEventListener("blur", formatearNombreCampo);

  inputNombre.addEventListener("input", () => {
    const pos = inputNombre.selectionStart;
    const antes = inputNombre.value.length;
    // Mientras escribe: solo letras y espacios, con la primera letra de cada palabra en mayúscula.
    // No se quitan espacios aquí para no borrar el espacio que el cliente acaba de escribir.
    const limpio = inputNombre.value
      .replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ ]/g, "")
      .slice(0, 30)
      .toLocaleLowerCase("es-CL")
      .replace(/(^|\s)(\S)/gu, (_, espacio, letra) => espacio + letra.toLocaleUpperCase("es-CL"));
    inputNombre.value = limpio;
    const quitados = antes - limpio.length;
    inputNombre.setSelectionRange(Math.max(0, pos - quitados), Math.max(0, pos - quitados));
  });
  if (!modal || !form) return;

  const inputFecha = document.getElementById("fecha");
  const contenedorHoras = document.getElementById("horas");
  const btnReservar = document.getElementById("btnReservar");
  const msgHora = document.createElement("small");
  msgHora.className = "campo-error";
  msgHora.style.cssText = "display:none;text-align:right;color:#b0553a;font-size:0.85rem;font-weight:500;margin-top:4px";
  msgHora.textContent = "Selecciona un horario.";
  contenedorHoras.insertAdjacentElement("afterend", msgHora);
  const mensaje = document.getElementById("mensajeReserva");

  let horaElegida = null;
  let cargando = false;

  const mostrarMensaje = (texto, tipo = "") => {
    mensaje.textContent = texto;
    mensaje.className = `mensaje ${tipo}`.trim();
  };

  const actualizarBoton = () => {
    if (horaElegida) msgHora.style.display = "none";
    btnReservar.disabled = cargando;
  };

  const abrir = () => {
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    inputFecha.min = fechaMinimaLocal();
    // Recupera lo escrito antes de una actualización (solo rellena campos vacíos).
    const borrador = leerBorrador();
    if (!form.nombre.value && borrador.nombre) form.nombre.value = borrador.nombre;
    if (!form.telefono.value && borrador.telefono) form.telefono.value = borrador.telefono;
    if (!form.email.value && borrador.email) form.email.value = String(borrador.email).toLowerCase();
    if (!inputFecha.value && borrador.fecha && borrador.fecha >= fechaMinimaLocal()) {
      inputFecha.value = borrador.fecha;
      cargarHoras(borrador.fecha);
    }
    if (!form.servicio.value && borrador.servicio) {
      form.servicio.value = borrador.servicio;
      form.servicio.dispatchEvent(new Event("change"));
    }
    actualizarBoton();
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

  // Las horas de cada día vienen de la API (son las mismas reglas que valida el servidor).
  const dibujarHoras = (horas, ocupadas, fechaISO) => {
    contenedorHoras.replaceChildren();
    if (!horas.length) {
      return limpiarHoras("Ese día no atendemos. Atendemos de martes a viernes.");
    }
    horas.forEach((hora) => {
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
    limpiarHoras("Cargando horarios…");
    try {
      const res = await fetch(`${API_RESERVAS}?fecha=${encodeURIComponent(fechaISO)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const datos = await res.json();
      dibujarHoras(datos.horas ?? [], datos.ocupadas ?? [], fechaISO);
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

  // Desde la ventana de servicio: abre la reserva con el servicio ya elegido
  document.addEventListener("abrir-reserva", (e) => {
    const servicio = e.detail?.servicio;
    const select = form.querySelector("select[name='servicio']");
    if (servicio && select) select.value = servicio;
    select.dispatchEvent(new Event("change"));
    actualizarBoton();
    abrir();
  });

  // Borrador: guarda lo escrito en esta pestaña para que no se pierda si la página se actualiza.
  const CLAVE_BORRADOR = "reservaBorrador";
  const leerBorrador = () => {
    try {
      return JSON.parse(sessionStorage.getItem(CLAVE_BORRADOR) || "{}");
    } catch {
      return {};
    }
  };
  const guardarBorrador = () => {
    try {
      sessionStorage.setItem(
        CLAVE_BORRADOR,
        JSON.stringify({
          nombre: form.nombre.value,
          telefono: form.telefono.value,
          email: form.email.value,
          fecha: inputFecha.value,
          servicio: form.servicio.value,
        })
      );
    } catch {}
  };
  const borrarBorrador = () => {
    try {
      sessionStorage.removeItem(CLAVE_BORRADOR);
    } catch {}
  };
  form.addEventListener("input", guardarBorrador);
  form.addEventListener("change", guardarBorrador);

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

  // Muestra la duración del servicio elegido (viene de data-duracion en su tarjeta)
  const selectServicio = form.querySelector("select[name='servicio']");
  const ayudaDuracion = document.getElementById("duracionReserva");
  const mostrarDuracion = () => {
    const opcion = selectServicio.selectedOptions[0];
    const duracion = opcion?.dataset.duracion;
    const precio = opcion?.dataset.precio;
    ayudaDuracion.hidden = !duracion;
    ayudaDuracion.replaceChildren();
    if (!duracion) return;
    ayudaDuracion.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
    ayudaDuracion.append(document.createTextNode(` ${duracion} min aprox.`));
    if (precio) {
      const sep = document.createElement("span");
      sep.className = "duracion-separador";
      sep.textContent = "·";
      const pr = document.createElement("strong");
      pr.className = "duracion-precio";
      pr.textContent = precio;
      ayudaDuracion.append(sep, document.createTextNode("Precio "), pr);
    }
  };
  selectServicio.addEventListener("change", mostrarDuracion);

  // Teléfono: solo dígitos, sin empezar con 0, 1 ni 2; máximo 8, con un espacio después de los 4 primeros ("9123 4567")
  const inputTelefono = form.querySelector("input[name='telefono']");
  inputTelefono.addEventListener("input", () => {
    const digitos = inputTelefono.value.replace(/\D/g, "").replace(/^[012]+/, "").slice(0, 8);
    inputTelefono.value = digitos.length > 4 ? `${digitos.slice(0, 4)} ${digitos.slice(4)}` : digitos;
  });

  form.addEventListener("submit", async (e) => {
    formatearNombreCampo();
    e.preventDefault();
    mostrarMensaje("");

    if (!form.checkValidity() || !horaElegida) {
      if (!horaElegida) msgHora.style.display = "block";
      if (!revisarObligatorios()) form.reportValidity();
      return;
    }

    const datos = {
      fecha: inputFecha.value,
      hora: horaElegida,
      nombre: form.nombre.value,
      telefono: `+569${form.telefono.value.replace(/\D/g, "")}`,
      email: form.email.value.trim().toLowerCase(),
      servicio: form.servicio.value,
      politicaAceptada: form.politica.checked,
      ofertas: form.ofertas.checked,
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
          [
            "Te recomendamos llegar 15 minutos antes para comenzar con calma.",
            "Te enviamos los detalles y la ubicación a tu correo.",
            "Si no lo ves en unos minutos, revisa tu carpeta de spam o correo no deseado.",
          ],
          `Te esperamos el ${fechaSinAnio(datos.fecha)} a las ${datos.hora} hrs.`
        );
        form.reset();
        inputFecha.value = "";
        borrarBorrador();
        limpiarHoras("Elige una fecha para ver los horarios.");
      } else if (res.status === 409) {
        mostrarMensaje("");
        mostrarAviso("Horario no disponible", ["Ese horario acaba de ser reservado. Elige otro."]);
        cargarHoras(datos.fecha);
      } else {
        mostrarMensaje("");
        const detalle = respuesta.detalles?.join(", ");
        mostrarAviso("Revisa los datos", [detalle ? `${detalle}.` : "No pudimos guardar la reserva. Intenta de nuevo."]);
      }
    } catch {
      mostrarMensaje("");
      mostrarAviso("Sin conexión", ["No hay conexión con el servidor. Intenta de nuevo."]);
    } finally {
      cargando = false;
      actualizarBoton();
    }
  });

  actualizarBoton();
});
