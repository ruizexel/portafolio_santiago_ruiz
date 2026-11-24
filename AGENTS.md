# AGENTS.md

Portafolio personal de Santiago Ruiz: Express + HTML semántico + Tailwind CSS v4 + JavaScript vanilla.
Sin frameworks de UI ni bundler. Las pruebas usan el runner nativo de Node. El CSS propio vive en carpetas con atomic design.
Las páginas de proyecto se sirven con Express: HTML propio o template dinámico.

## Comandos

- Instalar dependencias: `npm install`
- Compilar CSS en modo watch: `npm run dev`
- Compilar CSS para publicar: `npm run build`
- Levantar el sitio: `npm start` → http://localhost:3000
- Servidor con recarga: `npm run dev:server`
- Pruebas: `npm test` (runner nativo `node --test`, sin dependencias; los archivos viven en `test/`). Cubren la estructura de `index.html`, la lógica pura del typewriter, el servidor y las reglas de CSS. Además, abrir la página y revisar la consola. No hay lint ni typecheck.

`npm run build` genera `styles/build.css`. Ese archivo **se commitea**: el host sirve el CSS ya compilado.

## Estructura

```
index.html                  landing; secciones #inicio, #sobre-mi, #stack, #proyectos, #faq, #contacto
index.js                    módulos init*() del cliente, llamados desde DOMContentLoaded;
                            exporta la lógica pura del typewriter solo cuando corre en Node
server.js                   Express: cabeceras, assets allowlisted, /img y fallback al index
routes/index.js             rutas de presentación del landing
routes/proyectos.js         definición de rutas y conexión con middleware/controlador
middleware/validarProyecto.js valida el slug desde req.params contra data/proyectos.js
controllers/proyectos.js    redirección y respuesta HTML de páginas de proyecto
data/proyectos.js           datos de tarjetas, pager y páginas dinámicas
data/imagenes.js            allowlist de rutas servidas por /img (capturas y logos del stack)
img/stack/                  logos SVG de herramientas usados en #stack (set uniforme con fondo propio)
views/proyectos/
  detalle.js                plantilla SSR dinámica; escapa todos los valores
  planificador-eventos.html página completa y personalizada del Planificador
package.json                scripts dev/build/start/test y dependencias
test/                       pruebas con node --test (html, typewriter, servidor, css, perfil, build.css)
styles/
  main.css                  entrada: @import "tailwindcss" + todos los parciales
  build.css                 salida compilada y minificada (se commitea)
  tokens/theme.css          @theme: colores, fuentes y radios + reglas de paleta
  base/                     reset.css, typography.css
  layouts/                  container, header, section, footer
  components/atoms/         button, badge, tag, status-dot, icon, field
  components/molecules/     brand, nav-link, stack-card, project-card, contact-item,
                            spec-list, form-field, terminal, faq-item,
                            code-panel, principle-list
  components/organisms/     hero, about, contact, mobile-menu, project-detail
  utilities/                animations.css, helpers.css
AGENTS.md                   este archivo
```

## Reglas de HTML

- Usa etiquetas semánticas: `header`, `nav`, `main`, `section`, `article`, `footer`,
  `figure`, `figcaption`, `dl`, `dt`, `dd`, `address`, `ul`, `li`.
- `div` solo cuando no exista una etiqueta especializada para el bloque.
- Los `id` son **solo** para anclas (`#inicio`, `#stack`…) y destinos de ARIA.
  Nunca para estilar.
- El estilo va por clases; el JS se comunica por hooks `data-*`, no por clases.
- Cada sección se referencia con `aria-labelledby` y su título lleva `id`.
- Iconos: SVG inline con `aria-hidden="true"` y `focusable="false"`. No uses Material Symbols ni CDNs de iconos.

## Reglas de CSS

- **Atomic design por carpetas**: átomo → molécula → organismo. Un componente nuevo entra en la carpeta que le corresponde y se importa desde `styles/main.css`.
- **Tailwind para layout puntual** (flex, grid, gap, spacing, breakpoints) dentro del HTML; **CSS propio para patrones repetidos** (botones, cards, badges, campos) dentro de `@layer components`. Ejemplo: las grillas de stack/proyectos y la fila del header usan utilidades; las tarjetas conservan su CSS.
- Los tokens de marca van en `styles/tokens/theme.css` con `@theme`. No crees `tailwind.config.js`: Tailwind v4 se configura en CSS.
- Paleta anti-“loop AI”, documentada en `tokens/theme.css`:
  - Un solo acento jade (`--color-accent`) para interacción, foco, estado activo, fondo de botón en `:hover`, la palabra serif destacada (`.hero__highlight`, en el `h1` del hero y en el `h2` de `#sobre-mi`), el prompt/cursor de la terminal del hero y `.code-panel__caret`.
  - Los botones parten de negro sólido (`--color-button`); el acento nunca es su color base.
  - Un color señal ámbar (`--color-signal`) solo para metadatos (versiones, avisos).
  - Prohibido: gradientes, sombras, `backdrop-blur`, glassmorphism, glow.
  - Radios permitidos: 2, 4, 6 y 8 px. Nada de píldoras (`999px`).
  - Tipografía serif (`--font-serif`, Instrument Serif itálica): solo para la palabra destacada del `h1` del hero (`.hero__highlight`).
  - Logos de marca (`img/stack/*.svg`): conservan sus colores, fondos y degradados originales porque son contenido de marca, no estilo propio. Se muestran solo como `<img class="tag__icon" alt="">` dentro de `.tag`; las prohibiciones de arriba aplican al CSS del sitio.
  - La cuadrícula del hero es un SVG en data URI (líneas de 1px), no un gradiente; permitido por `img-src data:` de la CSP.
  - Jerarquía por escala tipográfica y espacio, no por color.
- Después de tocar cualquier CSS: `npm run build` y subir el `?v=N` de `index.html`, de `views/proyectos/planificador-eventos.html` y `ASSET_VERSION` de `views/proyectos/detalle.js`. Los tres deben coincidir: `test/versions.test.js` lo exige.

## Gotchas

- El host sirve `styles/build.css` e `index.js` con cache largo. Al cambiarlos, sube el `?v=N` de `index.html`, de `views/proyectos/planificador-eventos.html` y `ASSET_VERSION` de `views/proyectos/detalle.js` (siempre el mismo número).
- `.reveal--armed` la agrega `index.js` solo si existe `IntersectionObserver` y el usuario no pidió movimiento reducido. Sin JS el contenido queda visible; mantén ese patrón.
- Hooks `data-*` en uso: `data-nav`, `data-menu-toggle`, `data-mobile-menu`, `data-nav-link`, `data-reveal`, `data-contact-form`, `data-form-status`, `data-form-message`, `data-year`, `data-typewriter`, `data-typewriter-output`, `data-typewriter-phrase`. Cada `init*()` sale temprano si su hook no existe.
- Typewriter del hero: las frases viven en el HTML (`[data-typewriter-phrase]`, lista `visually-hidden` que además es la versión para lectores de pantalla); el texto animado va en `[data-typewriter-output]` con `aria-hidden`. `initTypewriter(doc, win)` recibe sus dependencias para probarse en Node; no hace nada con movimiento reducido o sin JS (queda la primera frase estática), pausa con la pestaña oculta y se detiene tras una vuelta completa (WCAG 2.2.2). La lógica pura (`nextTypewriterState`) se exporta con `module.exports` solo si existe `module`, así `index.js` sigue siendo un script clásico en el navegador y se prueba en Node.
- `#faq` usa `<details>`/`<summary>` nativos, sin JS. Las respuestas con datos personales pendientes llevan `data-todo` (hoy solo `contacto`).
- `styles/build.css` trae `backdrop-filter` interno de Tailwind (variables sin uso); por eso `test/css.test.js` revisa las fuentes de `styles/` y solo busca gradientes, píldoras y `box-shadow` en el compilado.
- `.hero__highlight` es una clase compartida: la usan el `h1` del hero y el `h2` de `#sobre-mi`. `test/perfil.test.js` cubre el Perfil y `test/build-css.test.js` falla si `build.css` no trae los selectores `code-panel`/`principle` usados en `index.html` (build olvidado).
- `.about__copy` y `.about__specs` en `about.css` quedaron sin uso tras el rediseño del Perfil. No se borran hasta tener el OK del dueño.
- El menú móvil se controla con `aria-expanded`, `aria-controls="mobile-menu"` y la clase `is-open`; el breakpoint es `48rem`.
- Cada proyecto se sirve en `/:proyecto`. `routes/proyectos.js` conecta la ruta con `middleware/validarProyecto.js`, que valida `req.params.proyecto` contra la allowlist en `data/proyectos.js` antes de llamar `controllers/proyectos.js`. El controlador sirve la página propia indicada por los datos o renderiza la plantilla dinámica; un slug fuera de la allowlist redirige 302 al index de presentación (`/`) y las rutas de varios segmentos no reconocidas continúan al fallback del index. `/proyectos/:proyecto` redirige 301 a `/:proyecto` y `/proyectos` a `/#proyectos`. Los enlaces de proyecto usan esa ruta pública; `views/proyectos/detalle.js` escapa todos los valores antes de renderizar.
- Las imágenes se sirven por `/img` solo si su ruta está declarada en `data/imagenes.js`; cualquier otra responde 404. Para agregar imágenes, decláralas primero en ese archivo. Los logos del stack viven en `img/stack/<nombre>.svg` y se declaran en la lista fija `logosStack()` del mismo archivo; un logo nuevo exige: guardar el SVG (sin `<script>`, sin atributos `on*` ni `href` externos), declararlo y usarlo con `alt=""` porque el nombre va escrito al lado. `test/stack.test.js` lo verifica.
- Campos opcionales de proyecto para páginas dinámicas: `gallery` (`src`, `alt`, `caption`), `highlights` (`title`, `description`), `stackGroups` (`label`, `items`) y `extraLinks` (`label`, `href`, `todo`). `views/proyectos/detalle.js` solo los renderiza si existen; `data-todo` se emite únicamente cuando la clave no está vacía.
- `index.html` tiene placeholders marcados con `data-todo` (CV, correo, GitHub, LinkedIn, GPG, demos y repos de proyectos). Santiago los completa personalmente antes de publicar.
- El formulario solo valida y muestra un mensaje local; no envía datos. Para producción hay que conectarlo a Formspree, Netlify Forms o un endpoint propio.
- El sitio se sirve con Express (`npm start`) en un host Node (Render, Railway, VPS). El dominio apunta al host. GitHub Pages ya no cubre `/:proyecto`; para volver a estático habría que generar esas páginas.
- Seguridad base en `server.js`: `x-powered-by` desactivado, CSP, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, assets con allowlist explícita, `/img` limitado a `data/imagenes.js` y fallback al index. No se sirve el resto del repositorio (`server.js`, `data/`, `views/`).
- Commits en español, siguiendo el estilo de los mensajes existentes.

## Convenciones

- Contenido y textos en español (es-CO); `lang="es"`.
- JavaScript del cliente en `"use strict"`, ES2022+, cero dependencias. Express se usa solo en el servidor.
- No agregues frameworks de UI, bundlers ni CDNs sin pedirlo. Las dependencias actuales son Tailwind (build), Express (servidor) y Google Fonts (Inter + JetBrains Mono + Instrument Serif).
