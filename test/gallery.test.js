"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { initGallery } = require("../index");

function fixture(size) {
  function element() {
    return Object.assign(new EventTarget(), {
      children: [], style: {}, classList: new Set(),
      append(item) { this.children.push(item); },
      setAttribute(name, value) { this[name] = value; },
      contains() { return false; },
    });
  }
  const slides = Array.from({ length: size }, () => ({
    inert: false, querySelector: () => ({ src: "/img/test.png", alt: "Ejemplo" }),
  }));
  const track = element();
  const controls = { hidden: true };
  const count = {};
  const previous = new EventTarget();
  const next = new EventTarget();
  const gallery = element();
  const elements = {
    "[data-gallery-track]": track,
    "[data-gallery-controls]": controls,
    "[data-gallery-count]": count,
    "[data-gallery-prev]": previous,
    "[data-gallery-next]": next,
  };
  gallery.querySelector = (key) => elements[key];
  gallery.querySelectorAll = (key) => key === "[data-gallery-slide]" ? slides : [];
  initGallery({ createElement: element, querySelector: (key) => key === "[data-gallery]" ? gallery : null });
  return { gallery, track, slides, controls, count, previous, next };
}

test("las flechas recorren las capturas en ambos sentidos y actualizan el contador", () => {
  const { gallery, slides, controls, count, previous, next } = fixture(3);
  function check(active) {
    assert.equal(count.textContent, `${active + 1} / 3`);
    slides.forEach((slide, index) => assert.equal(slide.inert, index !== active));
  }
  assert.equal(controls.hidden, false);
  check(0);
  previous.dispatchEvent(new Event("click"));
  check(2);
  next.dispatchEvent(new Event("click"));
  check(0);
  for (const [key, position] of [["ArrowRight", 1], ["Enter", 1], ["ArrowLeft", 0]]) {
    gallery.dispatchEvent(Object.assign(new Event("keydown"), { key }));
    check(position);
  }
});

test("sin galería o con una sola captura no se activan los controles", () => {
  initGallery({ querySelector: () => null });
  const { slides, controls } = fixture(1);
  assert.equal(controls.hidden, true);
  assert.equal(slides[0].inert, false);
});

test("las miniaturas y el gesto horizontal desplazan la misma tira de fotos", () => {
  const { gallery, track, count } = fixture(4);
  const thumbnails = gallery.children[0].children;
  thumbnails[2].dispatchEvent(new Event("click"));
  assert.equal(track.style.translate, "-200% 0");
  assert.equal(thumbnails[2]["aria-pressed"], "true");
  function swipe(x, y) {
    track.dispatchEvent(Object.assign(new Event("touchstart"), { touches: [{ clientX: 200, clientY: 100 }] }));
    track.dispatchEvent(Object.assign(new Event("touchend"), { changedTouches: [{ clientX: x, clientY: y }] }));
  }
  swipe(100, 110);
  assert.equal(count.textContent, "4 / 4");
  assert.equal(thumbnails[2]["aria-pressed"], "false");
  swipe(150, 300);
  assert.equal(count.textContent, "4 / 4");
  swipe(300, 105);
  assert.equal(count.textContent, "3 / 4");
});
