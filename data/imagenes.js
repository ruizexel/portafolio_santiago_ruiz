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
    "typescript",
    "springboot",
    "nextjs",
    "mariadb",
    "dynamodb",
    "css",
    "angular",
    "primefaces",
    "thymeleaf",
    "docker",
    "github",
    "llm",
    "prompts",
    "agentes",
    "mcp",
    "s3",
    "rds",
    "lambda",
    "vercel",
    "render",
    "heroku",
    "stitch",
    "search-console",
    "analytics",
    "seo",
  ].map((nombre) => `/img/stack/${nombre}.svg`);
}

const imagenesPermitidas = [
  "/img/planificador_eventos/hoy.png",
  "/img/planificador_eventos/progreso.png",
  "/img/planificador_eventos/crearEvento.png",
  "/img/planificador_eventos/configuracion.png",
  "/img/planificador_eventos/login.png",
  "/img/kirologo/captura-demo.png",
  "/img/victus-caf/victus-ingreso.png",
  "/img/victus-caf/victus-registro.png",
  "/img/crm-ospina/crm-inicio.png",
  "/img/crm-ospina/crm-precios.png",
  "/img/crm-ospina/crm-herramientas.png",
  "/img/crm-ospina/crm-trafico.png",
  "/img/kirologo/kirologo-mundos.png",
  ...logosStack(),
];

module.exports = { imagenesPermitidas };
