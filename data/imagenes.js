/* ============================================================================
   Allowlist de imágenes servidas por /img.
   Cada ruta debe corresponder a un archivo real dentro de img/.
   Al agregar una captura nueva, declárala aquí antes de usarla en una página.
   ============================================================================ */

"use strict";

/* Logos de herramientas del #stack (img/stack/<nombre>.svg). La lista es fija:
   agregar un logo exige declararlo aquí, nunca se lee la carpeta dinámicamente. */
function logosStack() {
  return [
    "aws", "arch", "bash", "express", "figma", "firebase", "git", "grafana",
    "html", "hibernate", "java", "javascript", "linux", "maven", "mongodb",
    "mysql", "neovim", "nestjs", "nodejs", "npm", "obsidian", "postgresql",
    "postman", "prisma", "python", "react", "supabase", "tailwind", "vite",
  ].map((nombre) => `/img/stack/${nombre}.svg`);
}

const imagenesPermitidas = [
  "/img/planificador_eventos/hoy.png",
  "/img/planificador_eventos/progreso.png",
  "/img/planificador_eventos/crearEvento.png",
  "/img/planificador_eventos/configuracion.png",
  "/img/planificador_eventos/login.png",
  ...logosStack(),
];

module.exports = { imagenesPermitidas };
