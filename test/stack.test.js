"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const app = require("../server.js");
const { imagenesPermitidas } = require("../data/imagenes");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");

const LOGOS = fs.readdirSync(path.join(root, "img/stack"))
  .filter((file) => file.endsWith(".svg"))
  .map((file) => path.basename(file, ".svg"));

const stackSection = () => {
  const from = html.indexOf('id="stack"');
  assert.notEqual(from, -1, "No se encontró #stack");
  return html.slice(from, html.indexOf('id="proyectos"', from));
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
  for (const logo of ["java", "javascript", "python", "nodejs", "nestjs", "mysql", "postgresql",
    "mongodb", "html", "react", "git", "lambda", "supabase", "figma"]) {
    assert.ok(imgs.some((img) => img.includes(`/img/stack/${logo}.svg`)), `Falta el logo de ${logo}`);
  }

  for (const img of imgs) {
    const src = img.match(/src="([^"]+)"/);
    assert.ok(src && imagenesPermitidas.includes(src[1]), `src no permitido: ${img}`);
    assert.match(img, /alt=""/);
    assert.match(img, /width="64"/);
    assert.match(img, /height="64"/);
  }
});

test("#stack agrupa las tecnologías del CV debajo de cada categoría", () => {
  const groups = [...stackSection().matchAll(/<h3 id="stack-[^"]+">([^<]+)<\/h3>\s*<ul[^>]*>([\s\S]*?)<\/ul>/g)];
  assert.deepEqual(groups.map(([, title]) => title), [
    "Lenguajes", "Backend", "Bases de datos", "Frontend", "Herramientas",
    "Inteligencia artificial", "Nube", "Despliegue y servicios", "Diseño UX/UI", "Analítica web",
  ]);
  const examples = ["TypeScript", "Spring Boot", "MariaDB", "Thymeleaf", "Docker",
    "MCP", "AWS Lambda", "Heroku", "Google Stitch", "GA4"];
  groups.forEach(([, title, items], index) => {
    const logos = [...items.matchAll(/<li class="tag stack-logo">([\s\S]*?)<\/li>/g)];
    assert.ok(logos.length >= 2, title);
    for (const [, logo] of logos) {
      assert.match(logo, /<img class="tag__icon"/);
      assert.match(logo, /<span class="stack-logo__name">[^<]+<\/span>/);
    }
    assert.ok(items.includes(examples[index]), `Falta ${examples[index]} en ${title}`);
  });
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
