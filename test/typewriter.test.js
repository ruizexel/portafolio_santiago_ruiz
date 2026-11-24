"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const { nextTypewriterState, INITIAL_TYPEWRITER_STATE } = require("../index.js");

const phrases = ["ab", "xyz"];

/* Avanza n pasos y devuelve el texto visible tras cada uno. */
const run = (steps) => {
  let state = INITIAL_TYPEWRITER_STATE;
  const seen = [];
  for (let i = 0; i < steps; i += 1) {
    state = nextTypewriterState(state, phrases);
    seen.push(phrases[state.phraseIndex].slice(0, state.charCount));
  }
  return { seen, state };
};

test("escribe letra por letra, borra y pasa a la siguiente frase", () => {
  const { seen } = run(9);
  assert.deepEqual(seen, ["a", "ab", "a", "", "x", "xy", "xyz", "xy", "x"]);
});

test("al terminar la última frase vuelve a la primera", () => {
  const { seen } = run(2 + 2 + 3 + 3 + 1);
  assert.equal(seen.at(-1), "a");
});

test("hace una pausa larga con la frase completa y una corta al cambiar", () => {
  const typing = nextTypewriterState(INITIAL_TYPEWRITER_STATE, phrases);
  const full = nextTypewriterState(typing, phrases);
  assert.ok(full.delay > typing.delay, "pausa con la frase completa");

  let state = full;
  state = nextTypewriterState(state, phrases);
  state = nextTypewriterState(state, phrases);
  assert.equal(state.charCount, 0);
  assert.ok(state.delay > 0);
});

test("no muta el estado de entrada", () => {
  const before = { ...INITIAL_TYPEWRITER_STATE };
  nextTypewriterState(INITIAL_TYPEWRITER_STATE, phrases);
  assert.deepEqual(INITIAL_TYPEWRITER_STATE, before);
});

test("cargar index.js en Node no exige navegador", () => {
  assert.equal(typeof nextTypewriterState, "function");
});
