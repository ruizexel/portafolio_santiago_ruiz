/* ============================================================================
   Datos de los proyectos.
   - Alimenta las tarjetas del index, el pager y las páginas dinámicas.
   - Los slugs forman una allowlist: una ruta solo existe si está en este arreglo.
   - Un proyecto con `html` sirve su propia página desde routes/proyectos.js.
   ============================================================================ */

"use strict";

const proyectos = [
  {
    slug: "planificador-eventos",
    title: "Planificador de Eventos",
    html: "views/proyectos/planificador-eventos.html",
  },
  {
    slug: "victus-caf",
    title: "Victus CAF",
    period: "2026",
    status: "Proyecto académico",
    summary:
      "Plataforma para gestionar los contratos, los pagos y el acceso de los clientes de un gimnasio, junto con sus evaluaciones físicas y entrenadores.",
    context:
      "En recepción importa saber si un cliente puede entrar. En el área de entrenamiento interesa consultar sus evaluaciones y quién lo acompaña. Las dos consultas parten de la misma ficha de cliente.",
    role: "Desarrollo full stack con énfasis en el backend.",
    challenge:
      "Relacionar los datos de cada cliente con sus contratos, pagos y evaluaciones, y controlar el acceso a la aplicación.",
    solution:
      "Desarrollé el backend en Java con Spring Boot y Spring Security. Los datos se almacenan en una base relacional PostgreSQL alojada en Supabase.",
    result:
      "El equipo del gimnasio puede consultar la información comercial y el seguimiento físico de sus clientes en una misma plataforma.",
    tags: ["Java", "Spring Boot", "Spring Security", "PostgreSQL"],
    stack: ["Java", "Spring Boot", "Spring Security", "PostgreSQL", "Supabase"],
    gallery: [
      {
        src: "/img/victus-caf/victus-ingreso.png",
        alt: "Ingreso a Victus CAF con documento y contraseña.",
        caption: "Inicio de sesión",
      },
      {
        src: "/img/victus-caf/victus-registro.png",
        alt: "Formulario para crear una cuenta y elegir el tipo de membresía.",
        caption: "Registro de clientes",
      },
    ],
  },
  {
    slug: "crm-ospina",
    title: "CRM para Ospina Catering",
    period: "2026",
    status: "Prototipo de hackatón",
    summary:
      "Desarrollé un CRM para preparar cotizaciones, administrar el catálogo y consultar el rendimiento de la página comercial durante la hackatón de la Universidad del Valle.",
    context:
      "Para cotizar un evento, el equipo comercial necesita consultar qué productos y recursos puede ofrecer. También necesita saber cómo llegan los posibles clientes a la página.",
    role: "Desarrollo del CRM e integración de una API de inteligencia artificial.",
    challenge:
      "Reunir la preparación de cotizaciones y el análisis de la página comercial en el mismo flujo de trabajo.",
    solution:
      "Conecté la gestión de productos y recursos con la generación de cotizaciones. Añadí un panel para administrar la página, revisar métricas de SEO y solicitar análisis y respuestas a través de una API de IA.",
    result:
      "El prototipo permite preparar una cotización a partir del catálogo y consultar las métricas de la página sin salir del CRM.",
    tags: ["CRM", "API de IA", "SEO"],
    stack: ["Integración de API de IA", "Analítica web", "SEO"],
    repo: "https://github.com/ruizexel/ospina-crm-prototipo",
    gallery: [
      {
        src: "/img/crm-ospina/crm-inicio.png",
        alt: "Panel de clientes, cotizaciones y próximos eventos.",
        caption: "Prototipo · Resumen comercial",
      },
      {
        src: "/img/crm-ospina/crm-precios.png",
        alt: "Catálogo de platos con costos, precios y márgenes.",
        caption: "Prototipo · Precios y reglas",
      },
      {
        src: "/img/crm-ospina/crm-herramientas.png",
        alt: "Panel de conexiones con servicios externos y el asistente de IA.",
        caption: "Prototipo · Herramientas",
      },
      {
        src: "/img/crm-ospina/crm-trafico.png",
        alt: "Gráfico de visitas diarias e indicadores de búsqueda y conversión.",
        caption: "Prototipo · Tráfico de la web",
      },
    ],
  },
  {
    slug: "kirologo",
    title: "KiroLogo",
    period: "2026",
    status: "Código abierto",
    summary:
      "Colaboré en el desarrollo y las pruebas de Fractales, el quinto mundo de un juego que enseña a programar dibujando con instrucciones en español.",
    context:
      "El juego muestra cómo una tortuga traza una figura. El jugador escribe un programa inspirado en Logo para reproducirla. El equipo compartió el proyecto con la comunidad de AWS.",
    role: "Desarrollo y pruebas en equipo del mundo 5, Fractales.",
    challenge:
      "Convertir la recursión en algo que se pueda ver y probar. En un árbol, por ejemplo, cada rama vuelve a dibujar una versión más pequeña del mismo patrón.",
    solution:
      "Trabajé en los retos y las pruebas del mundo 5. Los niveles incluyen espirales, el copo de Koch y un árbol binario. Las pruebas comprueban las soluciones de referencia y las variantes que genera el juego.",
    result:
      "El mundo reúne cinco retos en los que el jugador puede comparar su dibujo con el modelo y ajustar las instrucciones hasta reproducirlo.",
    tags: ["TypeScript", "Canvas 2D", "Vitest"],
    stack: ["TypeScript", "Canvas 2D", "Vite", "Vitest"],
    demo: "https://kirologo.derocox.cloud",
    repo: "https://github.com/derocox-cloud/KiroLogo",
    gallery: [
      {
        src: "/img/kirologo/captura-demo.png",
        alt: "Interfaz de KiroLogo con el dibujo de referencia, el editor y el lienzo del jugador.",
        caption: "Vista del juego KiroLogo. © 2026 derocox.cloud, licencia MIT.",
      },
      {
        src: "/img/kirologo/kirologo-mundos.png",
        alt: "Selector de mundos de KiroLogo con los niveles iniciales y el mundo de fractales.",
        caption: "Mundos y niveles · © 2026 derocox.cloud, licencia MIT.",
      },
    ],
  },
];

const bySlug = new Map(proyectos.map((proyecto) => [proyecto.slug, proyecto]));

/**
 * Devuelve el proyecto solo si el slug está en la allowlist.
 * No se usa el slug para construir rutas de archivos ni consultas.
 */
function getProyecto(slug) {
  if (typeof slug !== "string") return null;
  return bySlug.get(slug) ?? null;
}

module.exports = { proyectos, getProyecto };
