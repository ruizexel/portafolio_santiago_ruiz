"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const build = fs.readFileSync(path.join(root, "styles", "build.css"), "utf8");

/* Detecta un `npm run build` olvidado: toda clase propia del Perfil usada en el
   HTML debe existir como selector en el CSS compilado. */
test("build.css contiene los selectores del Perfil usados en index.html", () => {
  const used = new Set();
  for (const match of html.matchAll(/class="([^"]*)"/g)) {
    match[1]
      .split(/\s+/)
      .filter((name) => /^(code-panel|principle)/.test(name))
      .forEach((name) => used.add(name));
  }

  assert.ok(used.size > 5, "No se encontraron clases del Perfil en index.html");
  const missing = [...used].filter((name) => !build.includes(`.${name}`));
  assert.deepEqual(missing, [], `Faltan en build.css (¿corriste npm run build?): ${missing}`);
});
