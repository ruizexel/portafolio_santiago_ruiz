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
  assert.match(h1, /<span class="hero__highlight">[^<]+<\/span>/);
  assert.doesNotMatch(h1, /<em/);
});

test("el typewriter tiene hook, frases en el HTML y versión accesible", () => {
  const box = between("data-typewriter", "</figure>");
  assert.match(box, /data-typewriter/);

  const phrases = [...box.matchAll(/<li[^>]*data-typewriter-phrase[^>]*>([^<]+)<\/li>/g)];
  assert.ok(phrases.length >= 3, "Debe haber al menos 3 frases");

  assert.match(box, /aria-hidden="true"[^>]*data-typewriter-output|data-typewriter-output[^>]*aria-hidden="true"/);
  assert.match(box, /class="visually-hidden"/);
  assert.doesNotMatch(box, /sr-only/);

  /* El texto estático (sin JS / movimiento reducido) es la primera frase. */
  const output = box.match(/data-typewriter-output[^>]*>([^<]*)</);
  assert.ok(output, "Debe existir data-typewriter-output");
  assert.equal(output[1].trim(), phrases[0][1].trim());
});

test("la terminal tiene nombre accesible útil y su rótulo no se anuncia", () => {
  const figure = between('<figure class="terminal"', "</figure>");
  assert.match(figure.split(">")[0], /aria-label="Qué hago"/);
  assert.match(figure, /<span class="terminal__label" aria-hidden="true">/);
});

test("la respuesta de contacto del FAQ apunta a enlaces directos y está marcada", () => {
  const section = between('<section class="section" id="faq"', "</section>");
  const answer = section.match(/<p class="faq-item__answer" data-todo="contacto">([\s\S]*?)<\/p>/);
  assert.ok(answer, "Falta data-todo=\"contacto\"");
  assert.doesNotMatch(answer[1], /formulario/i);
  assert.match(answer[1], /href="#contacto"/);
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

test("las respuestas de modalidad y aprendizaje ya no están pendientes", () => {
  const section = between('<section class="section" id="faq"', "</section>");
  assert.doesNotMatch(section, /data-todo="(modalidad|aprendizaje)"/);
  assert.match(section, /remota, presencial o híbrida/);
  for (const tema of ["React Native", "harnesses", "permisos"]) {
    assert.ok(section.includes(tema), `Falta el tema: ${tema}`);
  }
});
