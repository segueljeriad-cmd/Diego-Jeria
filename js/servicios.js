// Servicios del sitio: se cargan desde la API y se muestran como tarjetas, en las opciones
// del formulario de reserva y en la ventana de detalle (título, descripción, duración,
// precio y botón para agendar).
const API_SERVICIOS = "https://diego-agenda-api.diego-masajes.workers.dev/servicios";

const CATEGORIA_TITULO = { masajes: "Masajes", terapias: "Terapias complementarias" };
const CATEGORIA_ETIQUETA = { masajes: "Masaje", terapias: "Terapia complementaria" };
// Íconos de línea (estilo Lucide) para cada servicio. Se eligen por el nombre del servicio;
// si el nombre no coincide con ninguno, se usa un ícono de su categoría.
const SVG_TRAZOS = {
  mano: `<path d="M18 11V6a2 2 0 0 0-4 0v5"/><path d="M14 10V4a2 2 0 0 0-4 0v7"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-6-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>`,
  hoja: `<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>`,
  llama: `<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>`,
  regla: `<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"/><path d="m14.5 12.5 2-2"/><path d="m11.5 9.5 2-2"/><path d="m8.5 6.5 2-2"/><path d="m17.5 15.5 2-2"/>`,
  gota: `<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>`,
  destello: `<path d="M9.94 15.5A2 2 0 0 0 8.5 14.06l-6.14-1.58a.5.5 0 0 1 0-.96L8.5 9.94A2 2 0 0 0 9.94 8.5l1.58-6.14a.5.5 0 0 1 .96 0l1.58 6.14a2 2 0 0 0 1.44 1.44l6.14 1.58a.5.5 0 0 1 0 .96l-6.14 1.58a2 2 0 0 0-1.44 1.44l-1.58 6.14a.5.5 0 0 1-.96 0z"/>`,
  luna: `<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>`,
  flor: `<circle cx="12" cy="12" r="2.2"/><circle cx="12" cy="7" r="2.8"/><circle cx="12" cy="17" r="2.8"/><circle cx="7" cy="12" r="2.8"/><circle cx="17" cy="12" r="2.8"/>`,
};
const ICONO_CATEGORIA = { masajes: "hoja", terapias: "destello" };

function iconoDeServicio(s) {
  const nombre = s.nombre.toLowerCase();
  const claves = [
    ["descontract", "mano"], ["relaj", "hoja"], ["piedras", "llama"], ["reductivo", "regla"],
    ["drenaje", "gota"], ["reiki", "destello"], ["tameana", "luna"], ["chakra", "flor"],
  ];
  const coincide = claves.find(([texto]) => nombre.includes(texto));
  const clave = coincide ? coincide[1] : ICONO_CATEGORIA[s.categoria] ?? "destello";
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SVG_TRAZOS[clave]}</svg>`;
}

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
  icono.innerHTML = iconoDeServicio(s);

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
    duracion.textContent = `${tarjeta.dataset.duracion} minutos`;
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
