"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");

const start = html.indexOf('id="sobre-mi"');
const perfil = html.slice(start, html.indexOf("</section>", start));

const decode = (text) =>
  text
    .replace(/<[^>]+>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");

test("el h2 conserva su id y destaca 'nadie ve' con la clase serif", () => {
  assert.match(perfil, /aria-labelledby="sobre-mi-title"/);
  const h2 = perfil.match(/<h2[^>]*id="sobre-mi-title"[^>]*>([\s\S]*?)<\/h2>/);
  assert.ok(h2, "Debe existir el h2 con id sobre-mi-title");
  assert.match(h2[1], /<span class="hero__highlight">nadie ve<\/span>/);
});

test("hay exactamente 3 principios, cada uno con su prueba", () => {
  const list = perfil.match(/<ol[^>]*>([\s\S]*?)<\/ol>/);
  assert.ok(list, "Debe existir un <ol>");
  const items = [...list[1].matchAll(/<li[\s>][\s\S]*?<\/li>/g)];
  assert.equal(items.length, 3);
  for (const [item] of items) {
    assert.match(item, /class="principle__proof-label"[^>]*>prueba</);
  }
});

test("el panel ahora.json tiene nombre accesible, rótulo aria-hidden y el JSON", () => {
  const fig = perfil.match(/<figure[^>]*aria-label="[^"]+"[^>]*>[\s\S]*?<\/figure>/);
  assert.ok(fig, "El figure debe tener aria-label");
  assert.match(fig[0], /<[^>]*aria-hidden="true"[^>]*>ahora\.json</);
  assert.match(fig[0], /act\. nov 2026/);
  const code = fig[0].match(/<pre[^>]*><code[^>]*>([\s\S]*?)<\/code><\/pre>/);
  assert.ok(code, "Debe haber <pre><code>");
  const text = decode(code[1]);
  for (const needle of ["React Native", "deny", "2027-1"]) {
    assert.ok(text.includes(needle), `El JSON debe contener ${needle}`);
  }
  assert.doesNotThrow(() => JSON.parse(text), "El texto del panel debe ser JSON válido");
});

test("la franja de datos tiene 4 pares dt/dd", () => {
  const dl = perfil.match(/<dl[\s\S]*?<\/dl>/);
  assert.ok(dl, "Debe existir un <dl>");
  assert.equal([...dl[0].matchAll(/<dt>/g)].length, 4);
  assert.equal([...dl[0].matchAll(/<dd[\s>]/g)].length, 4);
});

test("el perfil no usa estilos en línea", () => {
  assert.doesNotMatch(perfil, /style=/);
});

test("los CSS nuevos del perfil no usan gradientes, sombras, blur ni píldoras", () => {
  const files = ["components/molecules/principle-list.css", "components/molecules/code-panel.css"];
  for (const file of files) {
    const css = fs
      .readFileSync(path.join(root, "styles", file), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "");
    assert.doesNotMatch(css, /(linear|radial|conic)-gradient/, file);
    assert.doesNotMatch(css, /backdrop-filter|blur\(/, file);
    assert.doesNotMatch(css, /\b9{3,4}px|border-radius:\s*50%/, file);
    assert.doesNotMatch(css, /box-shadow\s*:\s*(?!none)/, file);
    assert.doesNotMatch(css, /text-shadow|drop-shadow/, file);
  }
  const main = fs.readFileSync(path.join(root, "styles", "main.css"), "utf8");
  assert.match(main, /molecules\/principle-list\.css/);
  assert.match(main, /molecules\/code-panel\.css/);
});
