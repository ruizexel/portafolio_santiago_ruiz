"use strict";

const fs = require("node:fs");
const path = require("node:path");

const { imagenesPermitidas } = require("../data/imagenes");
const { proyectos } = require("../data/proyectos");
const { renderProyecto } = require("../views/proyectos/detalle");

function assertSource(file) {
  if (!fs.existsSync(file)) {
    throw new Error(`Archivo fuente faltante: ${path.basename(file)}`);
  }
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function copyFile(source, dest) {
  assertSource(source);
  ensureDir(path.dirname(dest));
  fs.copyFileSync(source, dest);
}

function writeFile(dest, content) {
  ensureDir(path.dirname(dest));
  fs.writeFileSync(dest, content);
}

function cleanPublic(publicDir) {
  fs.rmSync(publicDir, { recursive: true, force: true });
  fs.mkdirSync(publicDir, { recursive: true });
}

function build({
  root = path.join(__dirname, ".."),
  publicDir = path.join(root, "public"),
} = {}) {
  const core = ["index.html", "index.js", "styles/build.css"];
  const images = imagenesPermitidas.map((src) => src.replace(/^\/+/, ""));
  const ownPages = proyectos.map((p) => p.html).filter(Boolean);

  /* Valida todas las fuentes antes de borrar public/, para no dejar una carpeta parcial. */
  for (const relative of [...core, ...images, ...ownPages]) {
    assertSource(path.join(root, relative));
  }

  cleanPublic(publicDir);

  for (const relative of core) {
    copyFile(path.join(root, relative), path.join(publicDir, relative));
  }

  for (const relative of images) {
    copyFile(path.join(root, relative), path.join(publicDir, relative));
  }

  for (const proyecto of proyectos) {
    const dest = path.join(publicDir, `${proyecto.slug}.html`);
    if (proyecto.html) {
      copyFile(path.join(root, proyecto.html), dest);
    } else {
      writeFile(dest, renderProyecto(proyecto, proyectos));
    }
  }

  writeFile(path.join(publicDir, "healthz"), '{"status":"ok"}');

  const count = core.length + images.length + proyectos.length + 1;
  console.log(`public/ regenerado (${count} archivos).`);
}

if (require.main === module) build();

module.exports = { build };
