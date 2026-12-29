/* ==========================================================================
   Diego · Masajes — interacciones
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const navbar = document.getElementById("navbar");
  const navToggle = document.getElementById("navToggle");
  const navMenu = document.getElementById("navMenu");
  const navBackdrop = document.getElementById("navBackdrop");
  const navLinks = document.querySelectorAll(".nav-link");

  let scrollBloqueado = 0; // posición de scroll mientras el menú móvil está abierto
  /* ---------- Navbar: fondo al hacer scroll ---------- */
  const onScroll = () => {
    const y = navMenu.classList.contains("open") ? scrollBloqueado : window.scrollY;
    navbar.classList.toggle("scrolled", y > 40);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Menú móvil ---------- */
  /* Bloqueo de scroll: fijar el body conserva la posición y funciona también en iOS Safari */
  const setMenu = (isOpen) => {
    const yaAbierto = navMenu.classList.contains("open");
    if (isOpen && !yaAbierto) {
      scrollBloqueado = window.scrollY;
      document.body.style.position = "fixed";
      document.body.style.top = -scrollBloqueado + "px";
      document.body.style.left = "0";
      document.body.style.right = "0";
      document.body.style.overflow = "hidden";
    } else if (!isOpen && yaAbierto) {
      document.body.style.position = "";
      document.body.style.top = "";
      document.body.style.left = "";
      document.body.style.right = "";
      document.body.style.overflow = "";
      window.scrollTo(0, scrollBloqueado);
    }
    navMenu.classList.toggle("open", isOpen);
    navToggle.classList.toggle("open", isOpen);
    navBackdrop.classList.toggle("open", isOpen);
    navToggle.setAttribute("aria-expanded", String(isOpen));
    navToggle.setAttribute("aria-label", isOpen ? "Cerrar menú" : "Abrir menú");
  };

  const closeMenu = () => setMenu(false);

  navToggle.addEventListener("click", () => {
    setMenu(!navMenu.classList.contains("open"));
  });

  // Cierra tocando el fondo oscuro
  navBackdrop.addEventListener("click", closeMenu);

  // Si se agranda la pantalla con el menú abierto, lo cierra
  window.addEventListener("resize", () => {
    if (window.innerWidth > 760) closeMenu();
  });

  // Cierra el menú al elegir una opción
  navMenu.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));

  /* ---------- Enlace activo según la sección visible ---------- */
  const sections = document.querySelectorAll("main section[id]");
  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((link) => {
          link.classList.toggle("active", link.getAttribute("href") === `#${entry.target.id}`);
        });
      });
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );
  sections.forEach((section) => sectionObserver.observe(section));

  /* ---------- Animación al aparecer ---------- */
  const revealElements = document.querySelectorAll(".reveal");

  // Escalonado para las tarjetas de servicios
  document.querySelectorAll(".services-grid .reveal").forEach((card, index) => {
    card.style.transitionDelay = `${index * 80}ms`;
  });

  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        el.classList.add("visible");
        observer.unobserve(el);

        // Quita el retardo una vez mostrado, para que el hover responda al instante
        el.addEventListener("transitionend", () => { el.style.transitionDelay = ""; }, { once: true });
      });
    },
    { threshold: 0.15 }
  );
  revealElements.forEach((el) => revealObserver.observe(el));

  /* ---------- Contadores animados ---------- */
  const counters = document.querySelectorAll(".stat-number");

  const animateCounter = (el) => {
    const target = Number(el.dataset.target);
    const duration = 1600;
    const start = performance.now();

    const step = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
      el.textContent = Math.round(eased * target);
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  const counterObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        animateCounter(entry.target);
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.5 }
  );
  counters.forEach((counter) => counterObserver.observe(counter));

  /* ---------- Filtro de servicios ---------- */
  const filterButtons = document.querySelectorAll(".filter-btn");

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter;

      filterButtons.forEach((btn) => {
        const isActive = btn === button;
        btn.classList.toggle("active", isActive);
        btn.setAttribute("aria-selected", String(isActive));
      });

      // Se buscan al hacer clic: las tarjetas se cargan desde la API después de la carga de la página.
      document.querySelectorAll(".service-card").forEach((card) => {
        const show = filter === "todos" || card.dataset.category === filter;
        card.classList.toggle("hide", !show);
      });
    });
  });

  /* ---------- Cierre del menú con la tecla Escape ---------- */
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeMenu();
  });
});

/* ---------- Carrusel del inicio ---------- */
document.addEventListener("DOMContentLoaded", () => {
  const slides = document.querySelectorAll(".hero-slide");
  const dots = document.querySelectorAll(".hero-dot");
  const contador = document.querySelector(".hero-contador");
  const btnPrev = document.querySelector(".hero-flecha-prev");
  const btnNext = document.querySelector(".hero-flecha-next");
  const btnPausa = document.querySelector(".hero-pausa");
  if (!slides.length) return;

  const TIEMPO = 6000;
  const ICONO_PAUSA = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
  const ICONO_PLAY = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5l12 7-12 7z"/></svg>';
  const dosDigitos = (n) => String(n).padStart(2, "0");
  let actual = 0;
  let timer = null;
  let pausado = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function mostrar(n) {
    actual = (n + slides.length) % slides.length;
    slides.forEach((s, i) => {
      s.classList.toggle("is-active", i === actual);
      s.setAttribute("aria-hidden", i === actual ? "false" : "true");
    });
    dots.forEach((d, i) => {
      d.classList.toggle("is-active", i === actual);
      d.setAttribute("aria-current", i === actual ? "true" : "false");
    });
    if (contador) contador.textContent = dosDigitos(actual + 1) + " / " + dosDigitos(slides.length);
  }

  function arrancar() {
    clearInterval(timer);
    timer = pausado ? null : setInterval(() => mostrar(actual + 1), TIEMPO);
  }

  function sincronizarPausa() {
    if (!btnPausa) return;
    btnPausa.innerHTML = pausado ? ICONO_PLAY : ICONO_PAUSA;
    btnPausa.setAttribute("aria-label", pausado ? "Reanudar" : "Pausar");
  }

  dots.forEach((d, i) => d.addEventListener("click", () => { mostrar(i); arrancar(); }));
  if (btnPrev) btnPrev.addEventListener("click", () => { mostrar(actual - 1); arrancar(); });
  if (btnNext) btnNext.addEventListener("click", () => { mostrar(actual + 1); arrancar(); });
  if (btnPausa) btnPausa.addEventListener("click", () => {
    pausado = !pausado;
    sincronizarPausa();
    arrancar();
  });

  mostrar(0);
  sincronizarPausa();
  arrancar();
});
