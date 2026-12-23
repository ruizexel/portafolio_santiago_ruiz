"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const { initTypewriter } = require("../index.js");

const PHRASES = ["ab", "xyz", "q"];

/* DOM falso mínimo + inyección de dependencias. Cuenta los timers pendientes. */
function setup({ hidden = false, reduce = false, phrases = PHRASES } = {}) {
  const listeners = { doc: {}, mql: {} };
  const classes = new Set();
  const pending = new Set();
  let maxPending = 0;
  let writes = 0;

  const output = {
    _text: phrases[0],
    get textContent() {
      return this._text;
    },
    set textContent(value) {
      writes += 1;
      this._text = value;
    },
  };

  const root = {
    classList: {
      add: (name) => classes.add(name),
      remove: (name) => classes.delete(name),
      contains: (name) => classes.has(name),
    },
    querySelector: () => output,
    querySelectorAll: () => phrases.map((text) => ({ textContent: ` ${text} ` })),
  };

  const mql = {
    matches: reduce,
    addEventListener: (type, fn) => (listeners.mql[type] = fn),
  };

  const doc = {
    hidden,
    querySelector: () => root,
    addEventListener: (type, fn) => (listeners.doc[type] = fn),
  };

  const win = {
    matchMedia: () => mql,
    setTimeout: (fn, ms) => {
      const id = setTimeout(() => {
        pending.delete(id);
        fn();
      }, ms);
      pending.add(id);
      maxPending = Math.max(maxPending, pending.size);
      return id;
    },
    clearTimeout: (id) => {
      pending.delete(id);
      clearTimeout(id);
    },
  };

  return {
    init: () => initTypewriter(doc, win),
    output,
    classes,
    pending,
    writes: () => writes,
    maxPending: () => maxPending,
    setHidden: (value) => {
      doc.hidden = value;
      listeners.doc.visibilitychange();
    },
    setReduce: (value) => {
      mql.matches = value;
      listeners.mql.change({ matches: value });
    },
  };
}

test.beforeEach((t) => t.mock.timers.enable({ apis: ["setTimeout"] }));

test("nunca hay más de un timer pendiente", (t) => {
  const env = setup();
  env.init();
  for (let i = 0; i < 40; i += 1) {
    t.mock.timers.tick(200);
    assert.ok(env.pending.size <= 1);
  }
  env.setHidden(true);
  env.setHidden(false);
  env.setHidden(false);
  assert.equal(env.maxPending(), 1);
});

test("con la pestaña oculta al cargar no se programa nada", (t) => {
  const env = setup({ hidden: true });
  env.init();
  assert.equal(env.pending.size, 0);
  t.mock.timers.tick(10000);
  assert.equal(env.writes(), 0);

  env.setHidden(false);
  assert.equal(env.pending.size, 1);
  assert.ok(env.classes.has("is-typing"));
});

test("al ocultar la pestaña se pausa y al volver se reanuda sin saltos", (t) => {
  const env = setup();
  env.init();
  t.mock.timers.tick(55 * 4);
  const before = env.output.textContent;
  env.setHidden(true);
  assert.equal(env.pending.size, 0);
  t.mock.timers.tick(5000);
  assert.equal(env.output.textContent, before);

  env.setHidden(false);
  assert.equal(env.output.textContent, before, "no avanza al instante");
  assert.equal(env.pending.size, 1);
});

test("con movimiento reducido al cargar no se toca el DOM", (t) => {
  const env = setup({ reduce: true });
  env.init();
  t.mock.timers.tick(10000);
  assert.equal(env.writes(), 0);
  assert.equal(env.classes.size, 0);
  assert.equal(env.pending.size, 0);
  assert.equal(env.output.textContent, PHRASES[0]);
});

test("ida y vuelta de movimiento reducido deja estado y clase coherentes", (t) => {
  const env = setup();
  env.init();
  t.mock.timers.tick(1000);
  assert.ok(env.classes.has("is-typing"));

  env.setReduce(true);
  assert.ok(!env.classes.has("is-typing"));
  assert.equal(env.output.textContent, PHRASES[0]);
  assert.equal(env.pending.size, 0);

  env.setReduce(false);
  assert.ok(env.classes.has("is-typing"));
  assert.equal(env.pending.size, 1);

  /* Cambiar de pestaña después ya no corrompe nada y reinicia desde la primera frase. */
  env.setHidden(true);
  env.setHidden(false);
  t.mock.timers.tick(55 * 2 + 350);
  assert.ok(env.classes.has("is-typing"));
  assert.ok(PHRASES[0].startsWith(env.output.textContent) || env.output.textContent === "");
  assert.ok(env.pending.size <= 1);
});

test("reduce activo y luego cambio de pestaña no arranca la animación", (t) => {
  const env = setup();
  env.init();
  env.setReduce(true);
  env.setHidden(true);
  env.setHidden(false);
  assert.equal(env.pending.size, 0);
  assert.ok(!env.classes.has("is-typing"));
});

test("WCAG 2.2.2: tras una vuelta completa se detiene en la primera frase sin cursor", (t) => {
  const env = setup();
  env.init();
  /* Los timers se reprograman solos; se avanza en pasos cortos como en un reloj real. */
  for (let i = 0; i < 2000; i += 1) t.mock.timers.tick(50);
  assert.equal(env.pending.size, 0);
  assert.ok(!env.classes.has("is-typing"));
  assert.equal(env.output.textContent, PHRASES[0]);

  /* Una vez terminada, cambiar de pestaña no la reinicia. */
  env.setHidden(true);
  env.setHidden(false);
  assert.equal(env.pending.size, 0);
});

test("antes de completar la vuelta sigue animando", (t) => {
  const env = setup();
  env.init();
  t.mock.timers.tick(3000);
  assert.ok(env.classes.has("is-typing"));
  assert.equal(env.pending.size, 1);
});
