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

const ICONO_RELOJ = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';

function crearTarjeta(s) {
  // Reiki, Tameana, Desbloqueo, Masaje descontracturante, Piedras calientes, Relajación, Drenaje linfático y Reductivo usan la tarjeta con foto; el resto conserva el diseño original.
  const src = s.imagenUrl || FOTOS_SERVICIO.find((f) => f.patron.test(s.nombre ?? ""))?.src;
  if (src) return crearTarjetaConFoto(s, src);

  const tarjeta = document.createElement("div");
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

// Fotos de las tarjetas con imagen.
const FOTOS_SERVICIO = [
  { patron: /reiki/i, src: "img/reiki_servicio.webp" },
  { patron: /tameana/i, src: "img/tameana_servicio.webp" },
  { patron: /desbloqueo/i, src: "img/desbloqueo-alineacion.webp" },
  { patron: /descontracturante/i, src: "img/descontracturante.webp" },
  { patron: /piedras/i, src: "img/piedras_calientes.webp" },
  { patron: /relajaci[oó]n/i, src: "img/masaje_relajacion.webp" },
  { patron: /linf[aá]tico/i, src: "img/masaje_linfatico.webp" },
  { patron: /reductivo/i, src: "img/masaje_reductivo.webp" },
];

// Tarjeta con foto (Reiki y Tameana).
function crearTarjetaConFoto(s, src) {
  const tarjeta = document.createElement("div");
  tarjeta.className = "service-card service-card--foto reveal";
  tarjeta.dataset.category = s.categoria;
  tarjeta.dataset.servicio = s.nombre;
  tarjeta.dataset.descripcion = s.descripcion || "";
  tarjeta.dataset.precio = s.precioTexto;
  tarjeta.dataset.duracion = s.duracion;
  tarjeta.setAttribute("role", "button");
  tarjeta.tabIndex = 0;

  const media = crearElemento("div", "service-media");
  const img = document.createElement("img");
  img.src = src;
  img.alt = "";
  img.width = 640;
  img.height = 480;
  img.loading = "lazy";
  img.decoding = "async";
  img.loading = "lazy";
  img.decoding = "async";
  media.append(img, crearElemento("span", "service-tag", CATEGORIA_ETIQUETA[s.categoria] ?? ""));

  const icono = crearElemento("span", "service-icon");
  icono.setAttribute("aria-hidden", "true");
  icono.innerHTML = s.iconoSvg || "";

  const duracion = crearElemento("span", "service-duracion");
  duracion.innerHTML = ICONO_RELOJ + " " + s.duracion + " min";
  const meta = crearElemento("div", "service-meta");
  meta.append(duracion);

  const cuerpo = crearElemento("div", "service-cuerpo");
  const verDetalle = crearElemento("button", "service-ver", "Ver detalle →");
  verDetalle.type = "button";
  cuerpo.append(crearElemento("h3", null, s.nombre), meta, verDetalle);

  tarjeta.append(media, icono, cuerpo);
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
      opcion.dataset.precio = s.precioTexto ?? "";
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
  // Tarjetas con foto: el detalle se abre solo con el botón «Ver detalle». El resto: al hacer clic en la tarjeta.
  grid.addEventListener("click", (e) => {
    const tarjeta = e.target.closest(".service-card[data-servicio]");
    if (!tarjeta) return;
    if (tarjeta.classList.contains("service-card--foto")) {
      if (e.target.closest(".service-ver")) abrir(tarjeta);
      return;
    }
    abrir(tarjeta);
  });
  grid.addEventListener("keydown", (e) => {
    const tarjeta = e.target.closest(".service-card[data-servicio]");
    if (tarjeta && tarjeta.classList.contains("service-card--foto") && !e.target.closest(".service-ver")) return;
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
