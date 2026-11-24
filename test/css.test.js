"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const stylesDir = path.join(__dirname, "..", "styles");

/* Archivos fuente (sin build.css). Tailwind base mete `backdrop-filter` en build.css
   como variables internas que nadie usa; por eso las reglas se revisan sobre las fuentes. */
const sources = fs
  .readdirSync(stylesDir, { recursive: true })
  .filter((file) => file.endsWith(".css") && path.basename(file) !== "build.css")
  .map((file) => ({ file, css: fs.readFileSync(path.join(stylesDir, file), "utf8") }));

/* Quita comentarios para que la documentación de las prohibiciones no dispare falsos positivos. */
const code = ({ css }) => css.replace(/\/\*[\s\S]*?\*\//g, "");

test("hay fuentes CSS que revisar", () => {
  assert.ok(sources.length > 10);
});

test("las fuentes no usan gradientes, blur ni píldoras", () => {
  for (const source of sources) {
    const css = code(source);
    assert.doesNotMatch(css, /(linear|radial|conic)-gradient/, source.file);
    assert.doesNotMatch(css, /backdrop-filter/, source.file);
    assert.doesNotMatch(css, /\b9{3,4}px/, source.file);
  }
});

test("las fuentes no declaran box-shadow distinto de none", () => {
  for (const source of sources) {
    for (const match of code(source).matchAll(/box-shadow\s*:\s*([^;}]+)/g)) {
      assert.equal(match[1].trim(), "none", source.file);
    }
  }
});

test("build.css compilado no trae gradientes ni píldoras", () => {
  const build = fs.readFileSync(path.join(stylesDir, "build.css"), "utf8");
  assert.doesNotMatch(build, /(linear|radial|conic)-gradient/);
  assert.doesNotMatch(build, /\b9{3,4}px/);
  for (const match of build.matchAll(/box-shadow:\s*([^;}]+)/g)) {
    assert.equal(match[1].trim(), "none");
  }
});

test("el tema registra la fuente serif", () => {
  const theme = fs.readFileSync(path.join(stylesDir, "tokens", "theme.css"), "utf8");
  assert.match(theme, /--font-serif:\s*"Instrument Serif"/);
});
