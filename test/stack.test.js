"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const app = require("../server.js");
const { imagenesPermitidas } = require("../data/imagenes");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");

const LOGOS = [
  "aws", "arch", "bash", "express", "figma", "firebase", "git", "grafana",
  "html", "hibernate", "java", "javascript", "linux", "maven", "mongodb",
  "mysql", "neovim", "nestjs", "nodejs", "npm", "obsidian", "postgresql",
  "postman", "prisma", "python", "react", "supabase", "tailwind", "vite",
];

const stackSection = () => {
  const from = html.indexOf('id="stack"');
  assert.notEqual(from, -1, "No se encontró #stack");
  return html.slice(from, html.indexOf("</section>", from));
};

for (const name of LOGOS) {
  test(`logo ${name}.svg existe, está permitido y es seguro`, () => {
    const src = `/img/stack/${name}.svg`;
    const file = path.join(root, src);
    assert.ok(fs.existsSync(file), `Falta ${src}`);
    assert.ok(imagenesPermitidas.includes(src), `${src} no está en data/imagenes.js`);

    const svg = fs.readFileSync(file, "utf8");
    assert.match(svg, /^\s*<svg[\s>]/);
    assert.doesNotMatch(svg, /<script/i);
    assert.doesNotMatch(svg, /\son\w+\s*=/i);
    /* Solo referencias internas (#id) o datos embebidos; nada externo. */
    for (const [, ref] of svg.matchAll(/href="([^"]*)"/g)) {
      assert.ok(ref.startsWith("#") || ref.startsWith("data:image/"), `${name}: href externo ${ref.slice(0, 40)}`);
    }
  });
}

test("cada <img> de #stack apunta a la allowlist y tiene alt vacío", () => {
  const imgs = [...stackSection().matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
  assert.ok(imgs.length >= 20, `Se esperaban al menos 20 logos en #stack, hay ${imgs.length}`);

  for (const img of imgs) {
    const src = img.match(/src="([^"]+)"/);
    assert.ok(src && imagenesPermitidas.includes(src[1]), `src no permitido: ${img}`);
    assert.match(img, /alt=""/);
    assert.match(img, /width="16"/);
    assert.match(img, /height="16"/);
  }
});

test("#stack tiene la quinta tarjeta Entorno y herramientas", () => {
  const section = stackSection();
  const cards = section.match(/<article class="stack-card/g) || [];
  assert.equal(cards.length, 5);
  assert.match(section, /Entorno y herramientas/);
});

test.describe("servidor de logos", () => {
  let server;
  let base;

  test.before(async () => {
    await new Promise((resolve) => {
      server = app.listen(0, "127.0.0.1", resolve);
    });
    base = `http://127.0.0.1:${server.address().port}`;
  });

  test.after(() => new Promise((resolve) => server.close(resolve)));

  test("un logo permitido responde 200 como image/svg+xml", async () => {
    const res = await fetch(`${base}/img/stack/react.svg`);
    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-type"), /^image\/svg\+xml/);
  });

  test("un logo inexistente responde 404", async () => {
    const res = await fetch(`${base}/img/stack/noexiste.svg`);
    assert.equal(res.status, 404);
  });
});
