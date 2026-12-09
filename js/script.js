/* ==========================================================================
   Diego · Masajes — interacciones
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const navbar = document.getElementById("navbar");
  const navToggle = document.getElementById("navToggle");
  const navMenu = document.getElementById("navMenu");
  const navBackdrop = document.getElementById("navBackdrop");
  const navLinks = document.querySelectorAll(".nav-link");

  /* ---------- Navbar: fondo al hacer scroll ---------- */
  const onScroll = () => {
    navbar.classList.toggle("scrolled", window.scrollY > 40);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Menú móvil ---------- */
  const setMenu = (isOpen) => {
    navMenu.classList.toggle("open", isOpen);
    navToggle.classList.toggle("open", isOpen);
    navBackdrop.classList.toggle("open", isOpen);
    navToggle.setAttribute("aria-expanded", String(isOpen));
    navToggle.setAttribute("aria-label", isOpen ? "Cerrar menú" : "Abrir menú");
    document.body.style.overflow = isOpen ? "hidden" : "";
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
