/* ============================================================================
   Santiago Ruiz — Portafolio
   JavaScript vanilla (ES2022+), cero dependencias.
   Cada módulo es una función pequeña llamada desde el bootstrap final.
   Se comunican con el DOM por hooks data-*, nunca por clases de estilo.
   ============================================================================ */

"use strict";

/* ---------------------------------------------------------- 1. NAV SCROLL STATE */
/* Agrega `.is-scrolled` a [data-nav] cuando la página deja de estar arriba. */
function initNavScrollState() {
  const nav = document.querySelector("[data-nav]");
  if (!nav) return;

  const update = () => {
    nav.classList.toggle("is-scrolled", window.scrollY > 12);
  };

  update();
  window.addEventListener("scroll", update, { passive: true });
}

/* ---------------------------------------------------------- 2. MOBILE MENU */
/* Abre/cierra el menú móvil y mantiene sincronizados los atributos ARIA. */
function initMobileMenu() {
  const toggle = document.querySelector("[data-menu-toggle]");
  const menu = document.querySelector("[data-mobile-menu]");
  if (!toggle || !menu) return;

  const setOpen = (open) => {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
    menu.classList.toggle("is-open", open);
    document.body.classList.toggle("menu-open", open);

    if (open) {
      const firstLink = menu.querySelector("a");
      if (firstLink) firstLink.focus();
    }
  };

  toggle.addEventListener("click", () => {
    setOpen(toggle.getAttribute("aria-expanded") !== "true");
  });

  menu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setOpen(false));
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
      setOpen(false);
      toggle.focus();
    }
  });

  const desktop = window.matchMedia("(min-width: 48rem)");
  desktop.addEventListener("change", (event) => {
    if (event.matches) setOpen(false);
  });
}

/* ---------------------------------------------------------- 3. NAV ACTIVE LINK */
/* Marca con aria-current el enlace de la sección visible. */
function initNavActiveLink() {
  const links = Array.from(document.querySelectorAll("[data-nav-link]"));
  if (!links.length || !("IntersectionObserver" in window)) return;

  const sections = links
    .map((link) => link.getAttribute("href"))
    .filter((href) => href && href.startsWith("#"))
    .map((href) => document.querySelector(href))
    .filter(Boolean);

  if (!sections.length) return;

  const setActive = (id) => {
    links.forEach((link) => {
      if (link.getAttribute("href") === `#${id}`) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  };

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

      if (visible) setActive(visible.target.id);
    },
    { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
  );

  sections.forEach((section) => observer.observe(section));
}

/* ---------------------------------------------------------- 4. REVEAL ON SCROLL */
/* Arma la animación solo si hay IntersectionObserver y no hay movimiento reducido. */
function initReveal() {
  const elements = document.querySelectorAll("[data-reveal]");
  if (!elements.length) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  if (!("IntersectionObserver" in window) || reduceMotion.matches) {
    elements.forEach((element) => element.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
  );

  elements.forEach((element) => {
    element.classList.add("reveal--armed");
    observer.observe(element);
  });
}

/* ---------------------------------------------------------- 5. CONTACT FORM */
/* Validación local y mensaje de confirmación. No envía datos a ningún servidor. */
function initContactForm() {
  const form = document.querySelector("[data-contact-form]");
  if (!form) return;

  const status = form.querySelector("[data-form-status]");
  const message = form.querySelector("[data-form-message]");

  const showStatus = (text, isError) => {
    if (!status) return;
    status.classList.toggle("form-status--error", Boolean(isError));
    status.classList.add("is-visible");
    if (message) message.textContent = text;
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    // TODO: conectar con Formspree, Netlify Forms o un endpoint propio.
    showStatus("Mensaje registrado. Nos pondremos en contacto prontamente.", false);
    form.reset();
  });

  form.addEventListener("input", () => {
    if (status) status.classList.remove("is-visible");
  });
}

/* ---------------------------------------------------------- 6. FOOTER YEAR */
/* Rellena todos los [data-year] con el año actual. */
function initFooterYear() {
  const year = String(new Date().getFullYear());
  document.querySelectorAll("[data-year]").forEach((element) => {
    element.textContent = year;
  });
}

/* ---------------------------------------------------------- 7. TYPEWRITER */
/* Lógica pura: dado el estado y las frases, devuelve el siguiente estado y la
   espera (ms) antes del paso siguiente. Escribe, hace una pausa, borra y rota. */
const TYPEWRITER_TIMING = { type: 55, hold: 1800, erase: 28, next: 350 };
const INITIAL_TYPEWRITER_STATE = Object.freeze({
  phraseIndex: 0,
  charCount: 0,
  phase: "typing",
  delay: 0,
});

function nextTypewriterState(state, phrases) {
  const { phraseIndex, charCount, phase } = state;
  const length = phrases[phraseIndex].length;

  if (phase === "typing") {
    const count = charCount + 1;
    return count >= length
      ? { phraseIndex, charCount: length, phase: "erasing", delay: TYPEWRITER_TIMING.hold }
      : { phraseIndex, charCount: count, phase, delay: TYPEWRITER_TIMING.type };
  }

  const count = charCount - 1;
  return count > 0
    ? { phraseIndex, charCount: count, phase, delay: TYPEWRITER_TIMING.erase }
    : {
        phraseIndex: (phraseIndex + 1) % phrases.length,
        charCount: 0,
        phase: "typing",
        delay: TYPEWRITER_TIMING.next,
      };
}

/* Escribe y borra las frases de [data-typewriter-phrase] en [data-typewriter-output].
   - Con movimiento reducido o sin JS queda la primera frase estática del HTML.
   - Pausa en pestañas ocultas y se detiene tras una vuelta completa (WCAG 2.2.2),
     dejando la primera frase sin cursor.
   `doc` y `win` se inyectan para poder probarlo en Node sin navegador. */
function initTypewriter(doc = document, win = window) {
  const root = doc.querySelector("[data-typewriter]");
  if (!root) return;

  const output = root.querySelector("[data-typewriter-output]");
  const phrases = Array.from(root.querySelectorAll("[data-typewriter-phrase]"))
    .map((item) => item.textContent.trim())
    .filter(Boolean);
  if (!output || phrases.length < 2) return;

  const reduceMotion = win.matchMedia("(prefers-reduced-motion: reduce)");
  if (reduceMotion.matches) return;

  let state = INITIAL_TYPEWRITER_STATE;
  let timer;
  let running = false;
  let finished = false;

  const canRun = () => !doc.hidden && !reduceMotion.matches;
  const clearTimer = () => win.clearTimeout(timer);
  const schedule = (delay) => {
    clearTimer();
    timer = win.setTimeout(tick, delay);
  };

  function start() {
    state = INITIAL_TYPEWRITER_STATE;
    running = true;
    finished = false;
    root.classList.add("is-typing");
    output.textContent = "";
    schedule(TYPEWRITER_TIMING.next);
  }

  function stop() {
    clearTimer();
    state = INITIAL_TYPEWRITER_STATE;
    running = false;
    root.classList.remove("is-typing");
    output.textContent = phrases[0];
  }

  function tick() {
    state = nextTypewriterState(state, phrases);
    const wrapped = state.phraseIndex === 0 && state.charCount === 0;
    if (wrapped) {
      finished = true;
      stop();
      return;
    }
    output.textContent = phrases[state.phraseIndex].slice(0, state.charCount);
    schedule(state.delay);
  }

  doc.addEventListener("visibilitychange", () => {
    clearTimer();
    if (!canRun() || finished) return;
    if (running) schedule(state.delay);
    else start();
  });

  reduceMotion.addEventListener("change", () => {
    if (reduceMotion.matches) {
      stop();
      finished = false;
    } else if (canRun()) {
      start();
    }
  });

  if (canRun()) start();
}

/* ---------------------------------------------------------- BOOTSTRAP */
if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", () => {
    initNavScrollState();
    initMobileMenu();
    initNavActiveLink();
    initReveal();
    initContactForm();
    initFooterYear();
    initTypewriter();
  });
}

/* En el navegador es un script clásico; en Node (pruebas) exporta la lógica pura. */
if (typeof module !== "undefined" && module.exports) {
  module.exports = { nextTypewriterState, initTypewriter, INITIAL_TYPEWRITER_STATE };
}
