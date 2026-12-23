"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const root = path.join(__dirname, "..");
const publicDir = path.join(root, "public");
const read = (file) => fs.readFileSync(path.join(root, file));
const readText = (file) => fs.readFileSync(path.join(root, file), "utf8");
const exists = (file) => fs.existsSync(path.join(root, file));

const { imagenesPermitidas } = require("../data/imagenes");
const { proyectos } = require("../data/proyectos");
const { renderProyecto } = require("../views/proyectos/detalle");

const assetVersion = (() => {
  const match = readText("views/proyectos/detalle.js").match(/ASSET_VERSION = "(\d+)"/);
  assert.ok(match, "ASSET_VERSION debe existir en views/proyectos/detalle.js");
  return match[1];
})();

function listFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(full));
    else out.push(full);
  }
  return out;
}

test("public/ contiene index.html, index.js y styles/build.css idénticos a la fuente", () => {
  for (const file of ["index.html", "index.js", "styles/build.css"]) {
    const dest = path.join("public", file);
    assert.ok(exists(dest), `Falta ${dest}`);
    assert.deepEqual(read(dest), read(file), `${dest} debe ser idéntico byte a byte a ${file}`);
  }
});

test("los assets versionados en public/index.html coinciden con ASSET_VERSION", () => {
  const html = readText("public/index.html");
  const matches = [...html.matchAll(/\/(?:styles\/build\.css|index\.js)\?v=(\d+)/g)];
  assert.ok(matches.length >= 2, "public/index.html debe versionar CSS y JS");
  for (const match of matches) {
    assert.equal(match[1], assetVersion, `La versión esperada es ${assetVersion}`);
  }
});

test("public/ contiene las 4 fichas de proyecto con el contenido esperado", () => {
  for (const proyecto of proyectos) {
    const dest = path.join("public", `${proyecto.slug}.html`);
    assert.ok(exists(dest), `Falta ${dest}`);
    const actual = readText(dest);
    const expected = proyecto.html
      ? readText(proyecto.html)
      : renderProyecto(proyecto, proyectos);
    assert.equal(actual, expected, `${dest} no coincide con la fuente de verdad`);
  }
});

test("public/ contiene las 67 imágenes permitidas con el mismo contenido", () => {
  assert.equal(imagenesPermitidas.length, 67, "La allowlist debe tener 67 imágenes");
  for (const src of imagenesPermitidas) {
    const relative = src.replace(/^\/+/, "");
    const dest = path.join("public", relative);
    const source = path.join(root, relative);
    assert.ok(exists(dest), `Falta ${dest}`);
    assert.deepEqual(fs.readFileSync(path.join(publicDir, relative)), fs.readFileSync(source), `${dest} debe ser idéntico a ${relative}`);
  }
});

test("public/ no tiene archivos sobrantes ni .gitkeep", () => {
  const expected = new Set([
    path.join(publicDir, "index.html"),
    path.join(publicDir, "index.js"),
    path.join(publicDir, "styles", "build.css"),
    path.join(publicDir, "healthz"),
    ...proyectos.map((p) => path.join(publicDir, `${p.slug}.html`)),
    ...imagenesPermitidas.map((src) => path.join(publicDir, src.replace(/^\/+/, ""))),
  ]);

  const actual = new Set(listFiles(publicDir));
  const extra = [...actual].filter((file) => !expected.has(file)).map((file) => path.relative(publicDir, file));
  const missing = [...expected].filter((file) => !actual.has(file)).map((file) => path.relative(publicDir, file));

  assert.deepEqual(extra, [], `No debe haber archivos sobrantes en public/: ${extra.join(", ")}`);
  assert.deepEqual(missing, [], `Faltan archivos en public/: ${missing.join(", ")}`);
  assert.ok(!exists("public/.gitkeep"), "public/.gitkeep no debe existir");
});

test("public/healthz contiene exactamente la sonda esperada", () => {
  assert.equal(readText("public/healthz"), '{"status":"ok"}');
});

test("vercel.json está configurado para despliegue estático en public/", () => {
  const config = JSON.parse(readText("vercel.json"));

  assert.equal(config.outputDirectory, "public");
  assert.equal(config.cleanUrls, true);
  assert.equal(config.buildCommand, "npm run build:public");
  assert.equal(config.framework, null);
  const rewrites = config.rewrites || [];
  assert.ok(!rewrites.some((r) => r.destination === "/api" || r.destination === "/api/"), "No debe redirigir todo a /api");
  assert.ok(!("functions" in config), "No debe declarar funciones serverless para este despliegue");

  const sources = (config.headers || []).map((entry) => entry.source);
  assert.equal(new Set(sources).size, sources.length, "No debe repetirse ninguna regla de headers");

  const headersBySource = new Map((config.headers || []).map((entry) => [entry.source, entry.headers]));
  const getHeader = (source, key) => {
    const headers = headersBySource.get(source) || [];
    const found = headers.find((h) => h.key.toLowerCase() === key.toLowerCase());
    return found ? found.value : undefined;
  };

  const securitySources = ["/(.*)"];

  const csp = [
    "default-src 'self'",
    "style-src 'self' https://fonts.googleapis.com",
    "font-src https://fonts.gstatic.com",
    "img-src 'self' data:",
    "script-src 'self'",
    "connect-src 'none'",
    "frame-src 'none'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'self'",
  ].join("; ");

  for (const source of securitySources) {
    assert.ok(headersBySource.has(source), `Faltan headers para ${source}`);
    assert.equal(getHeader(source, "X-Content-Type-Options"), "nosniff", source);
    assert.equal(getHeader(source, "X-Frame-Options"), "SAMEORIGIN", source);
    assert.equal(getHeader(source, "X-XSS-Protection"), "0", source);
    assert.equal(getHeader(source, "Referrer-Policy"), "strict-origin-when-cross-origin", source);
    assert.equal(
      getHeader(source, "Permissions-Policy"),
      "camera=(), microphone=(), geolocation=(), payment=(), usb=(), magnetometer=(), gyroscope=(), accelerometer=()",
      source
    );
    assert.equal(getHeader(source, "Cross-Origin-Opener-Policy"), "same-origin", source);
    assert.equal(getHeader(source, "Cross-Origin-Resource-Policy"), "same-origin", source);
    assert.equal(getHeader(source, "Strict-Transport-Security"), "max-age=31536000; includeSubDomains", source);
    assert.equal(getHeader(source, "Content-Security-Policy"), csp, source);
    assert.equal(getHeader(source, "Cache-Control"), "no-cache", source);
  }

  assert.equal(getHeader("/index.js", "Cache-Control"), "public, max-age=31536000, immutable");
  assert.equal(getHeader("/styles/build.css", "Cache-Control"), "public, max-age=31536000, immutable");
  assert.equal(getHeader("/img/(.*)", "Cache-Control"), "public, max-age=86400");
  assert.equal(getHeader("/healthz", "Cache-Control"), "no-store");
  assert.equal(getHeader("/healthz", "Content-Type"), "application/json; charset=utf-8");

  const redirects = config.redirects || [];
  const has = (source, destination) =>
    redirects.some((r) => r.source === source && r.destination === destination && r.statusCode === 301);
  assert.ok(has("/proyectos", "/#proyectos"), "Debe redirigir /proyectos con 301");
  assert.ok(has("/proyectos/:slug", "/:slug"), "Debe redirigir /proyectos/:slug con 301");
  assert.ok(
    redirects.some((r) => r.source === "/api/:path*" && r.destination === "/"),
    "Debe apartar /api antes de que Vercel active la función residual"
  );

  // Fallback a portada para rutas desconocidas (cleanUrls activo, sin .html en destino)
  const hasFallback =
    (config.rewrites || []).some((r) => r.source === "/(.*)" && r.destination === "/index") ||
    redirects.some((r) => r.source === "/:path*" && r.destination === "/" && r.permanent === false) ||
    redirects.some((r) => r.source === "/(.*)" && r.destination === "/" && r.permanent === false);
  assert.ok(hasFallback, "Debe tener fallback a la portada para rutas desconocidas");
});

test("scripts/build-public.js regenera public/ sin huérfanos y de forma idempotente", () => {
  const { build } = require("../scripts/build-public");
  assert.equal(typeof build, "function", "build-public debe exportar build() para poder probarlo");

  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "portafolio-public-"));
  try {
    const sources = [
      "index.html",
      "index.js",
      "styles/build.css",
      ...proyectos.map((p) => p.html).filter(Boolean),
      ...imagenesPermitidas.map((src) => src.replace(/^\/+/, "")),
    ];
    for (const relative of sources) {
      const dest = path.join(tempRoot, relative);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.symlinkSync(path.join(root, relative), dest);
    }

    const tempPublic = path.join(tempRoot, "public");
    fs.mkdirSync(tempPublic, { recursive: true });
    fs.writeFileSync(path.join(tempPublic, "huérfano.txt"), "sobra");

    build({ root: tempRoot, publicDir: tempPublic });

    const first = listFiles(tempPublic).map((file) => [
      path.relative(tempPublic, file),
      fs.readFileSync(file),
    ]);
    assert.ok(!fs.existsSync(path.join(tempPublic, "huérfano.txt")), "Debe borrar archivos huérfanos");
    assert.deepEqual(first.map(([name]) => name).sort(), listFiles(publicDir).map((file) => path.relative(publicDir, file)).sort());

    build({ root: tempRoot, publicDir: tempPublic });
    const second = listFiles(tempPublic).map((file) => [
      path.relative(tempPublic, file),
      fs.readFileSync(file),
    ]);
    assert.deepEqual(second, first, "Regenerar dos veces debe dar el mismo resultado");
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});
