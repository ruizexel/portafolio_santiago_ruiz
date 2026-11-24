"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

/* Devuelve el bloque entre dos marcadores, para no depender de un parser HTML. */
const between = (start, end) => {
  const from = html.indexOf(start);
  assert.notEqual(from, -1, `No se encontró: ${start}`);
  const to = html.indexOf(end, from);
  assert.notEqual(to, -1, `No se encontró: ${end}`);
  return html.slice(from, to);
};

test("el h1 del hero destaca una palabra con su clase", () => {
  const h1 = between('<h1 class="hero__title"', "</h1>");
  assert.match(h1, /<em class="hero__highlight">[^<]+<\/em>/);
});

test("el typewriter tiene hook, frases en el HTML y versión accesible", () => {
  const box = between('class="terminal"', "</section>");
  assert.match(box, /data-typewriter/);

  const phrases = [...box.matchAll(/<li[^>]*data-typewriter-phrase[^>]*>([^<]+)<\/li>/g)];
  assert.ok(phrases.length >= 3, "Debe haber al menos 3 frases");

  assert.match(box, /aria-hidden="true"[^>]*data-typewriter-output|data-typewriter-output[^>]*aria-hidden="true"/);
  assert.match(box, /class="sr-only"/);
});

test("existe #faq con aria-labelledby válido y al menos 4 details", () => {
  const section = between('<section class="section" id="faq"', "</section>");
  const label = section.match(/aria-labelledby="([^"]+)"/);
  assert.ok(label, "La sección necesita aria-labelledby");
  assert.match(html, new RegExp(`id="${label[1]}"`));

  const details = section.match(/<details[\s>]/g) || [];
  assert.ok(details.length >= 4, "Debe haber al menos 4 <details>");
  assert.equal((section.match(/<summary[\s>]/g) || []).length, details.length);
});

test("#faq va antes de #contacto", () => {
  assert.ok(html.indexOf('id="faq"') < html.indexOf('id="contacto"'));
});

test("el nav de escritorio y el móvil enlazan #faq", () => {
  const desktop = between('aria-label="Navegación principal"', "</nav>");
  const mobile = between('aria-label="Navegación móvil"', "</nav>");
  assert.match(desktop, /href="#faq"/);
  assert.match(mobile, /href="#faq"/);
});

test("carga la fuente serif de Google Fonts con display=swap", () => {
  assert.match(html, /fonts\.googleapis\.com\/css2\?[^"]*family=Instrument\+Serif[^"]*display=swap/);
});
