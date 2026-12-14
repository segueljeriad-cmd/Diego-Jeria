// Servicios del sitio: se cargan desde la API y se muestran como tarjetas, en las opciones
// del formulario de reserva y en la ventana de detalle (título, descripción, duración,
// precio y botón para agendar).
const API_SERVICIOS = "https://diego-agenda-api.diego-masajes.workers.dev/servicios";

const CATEGORIA_TITULO = { masajes: "Masajes", terapias: "Terapias complementarias" };
const CATEGORIA_ETIQUETA = { masajes: "Masaje", terapias: "Terapia complementaria" };
const grid = document.getElementById("servicesGrid");
const selectServicio = document.querySelector("select[name='servicio']");

function crearElemento(etiqueta, clase, texto) {
  const el = document.createElement(etiqueta);
  if (clase) el.className = clase;
  if (texto !== undefined) el.textContent = texto;
  return el;
}

function crearTarjeta(s) {
  const tarjeta = document.createElement("article");
  tarjeta.className = "service-card reveal";
  tarjeta.dataset.category = s.categoria;
  tarjeta.dataset.servicio = s.nombre;
  tarjeta.dataset.descripcion = s.descripcion || "";
  tarjeta.dataset.precio = s.precioTexto;
  tarjeta.dataset.duracion = s.duracion;
  tarjeta.setAttribute("role", "button");
  tarjeta.tabIndex = 0;

  const icono = crearElemento("span", "service-icon");
  icono.setAttribute("aria-hidden", "true");
  // El SVG viene de la API (worker/src/iconos.js); solo contiene trazos fijos.
  icono.innerHTML = s.iconoSvg || "";

  tarjeta.append(
    icono,
    crearElemento("span", "service-tag", CATEGORIA_ETIQUETA[s.categoria] ?? ""),
    crearElemento("h3", null, s.nombre),
    crearElemento("p", "service-duracion", `Duración: ${s.duracion} minutos`)
  );
  return tarjeta;
}

// Animación de aparición para las tarjetas recién creadas.
function animarTarjetas(tarjetas) {
  const observador = new IntersectionObserver(
    (entradas, obs) => {
      entradas.forEach((entrada) => {
        if (!entrada.isIntersecting) return;
        entrada.target.classList.add("visible");
        obs.unobserve(entrada.target);
        entrada.target.addEventListener("transitionend", () => { entrada.target.style.transitionDelay = ""; }, { once: true });
      });
    },
    { threshold: 0.15 }
  );
  tarjetas.forEach((t, i) => {
    t.style.transitionDelay = `${i * 80}ms`;
    observador.observe(t);
  });
}

function llenarOpciones(servicios) {
  if (!selectServicio) return;
  selectServicio.replaceChildren(
    crearElemento("option", null, "Selecciona un servicio")
  );
  selectServicio.firstChild.value = "";
  selectServicio.firstChild.disabled = true;
  selectServicio.firstChild.selected = true;

  ["masajes", "terapias"].forEach((categoria) => {
    const del = servicios.filter((s) => s.categoria === categoria);
    if (!del.length) return;
    const grupo = document.createElement("optgroup");
    grupo.label = CATEGORIA_TITULO[categoria];
    del.forEach((s) => {
      const opcion = crearElemento("option", null, s.nombre);
      opcion.value = s.nombre;
      opcion.dataset.duracion = s.duracion;
      grupo.append(opcion);
    });
    selectServicio.append(grupo);
  });
}

function mostrarServicios(servicios) {
  grid.replaceChildren();
  if (!servicios.length) {
    grid.append(crearElemento("p", "servicios-aviso", "Pronto publicaremos los servicios disponibles."));
    llenarOpciones([]);
    return;
  }
  const tarjetas = servicios.map(crearTarjeta);
  grid.append(...tarjetas);
  llenarOpciones(servicios);
  animarTarjetas(tarjetas);
}

function mostrarErrorCarga() {
  grid.replaceChildren(crearElemento("p", "servicios-aviso", "No pudimos cargar los servicios. Intenta de nuevo más tarde."));
  if (selectServicio) selectServicio.replaceChildren(crearElemento("option", null, "No disponible"));
}

// Ventana de detalle: se abre al presionar una tarjeta.
function iniciarVentanaServicio() {
  const modal = document.getElementById("modalServicio");
  if (!modal) return;

  const titulo = document.getElementById("tituloServicio");
  const descripcion = document.getElementById("descripcionServicio");
  const duracion = document.getElementById("duracionServicio");
  const precio = document.getElementById("precioServicio");
  const btnAgendar = document.getElementById("btnAgendarServicio");
  let servicioActual = "";

  const abrir = (tarjeta) => {
    servicioActual = tarjeta.dataset.servicio;
    titulo.textContent = servicioActual;
    descripcion.textContent = tarjeta.dataset.descripcion || "Descripción próximamente.";
    duracion.textContent = `${tarjeta.dataset.duracion} minutos (aproximadamente)`;
    precio.textContent = tarjeta.dataset.precio;
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    btnAgendar.focus();
  };

  const cerrar = () => {
    modal.hidden = true;
    document.body.style.overflow = "";
  };

  // Delegación: funciona también con las tarjetas que se crean después.
  grid.addEventListener("click", (e) => {
    const tarjeta = e.target.closest(".service-card[data-servicio]");
    if (tarjeta) abrir(tarjeta);
  });
  grid.addEventListener("keydown", (e) => {
    const tarjeta = e.target.closest(".service-card[data-servicio]");
    if (tarjeta && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      abrir(tarjeta);
    }
  });

  modal.querySelectorAll("[data-cerrar-servicio]").forEach((el) => el.addEventListener("click", cerrar));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.hidden) cerrar();
  });

  // Agendar: cierra esta ventana y abre el formulario de reserva con el servicio ya elegido.
  btnAgendar.addEventListener("click", () => {
    cerrar();
    document.dispatchEvent(new CustomEvent("abrir-reserva", { detail: { servicio: servicioActual } }));
  });
}

document.addEventListener("DOMContentLoaded", () => {
  if (grid) {
    grid.replaceChildren(crearElemento("p", "servicios-aviso", "Cargando servicios…"));
  }
  iniciarVentanaServicio();

  fetch(API_SERVICIOS)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then((datos) => mostrarServicios(datos.servicios ?? []))
    .catch(() => mostrarErrorCarga());
});
