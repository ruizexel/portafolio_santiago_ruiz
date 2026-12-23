"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const app = require("../server.js");

let server;
let base;

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, "127.0.0.1", resolve);
  });
  base = `http://127.0.0.1:${server.address().port}`;
});

test.after(() => new Promise((resolve) => server.close(resolve)));

test("/ responde 200 con cabeceras de seguridad", async () => {
  const res = await fetch(`${base}/`);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("x-content-type-options"), "nosniff");
  assert.equal(res.headers.get("x-frame-options"), "SAMEORIGIN");
  assert.equal(res.headers.get("referrer-policy"), "strict-origin-when-cross-origin");
  const csp = res.headers.get("content-security-policy");
  assert.match(csp, /script-src 'self'/);
  assert.match(csp, /img-src 'self' data:/);
  assert.match(csp, /style-src 'self' https:\/\/fonts\.googleapis\.com/);
  assert.match(csp, /font-src https:\/\/fonts\.gstatic\.com/);
  assert.equal(res.headers.get("x-powered-by"), null);
});

test("/ incluye los elementos nuevos", async () => {
  const body = await (await fetch(`${base}/`)).text();
  assert.match(body, /data-typewriter/);
  assert.match(body, /id="faq"/);
});

for (const asset of ["/styles/build.css", "/index.js"]) {
  test(`${asset} responde 200`, async () => {
    const res = await fetch(`${base}${asset}`);
    assert.equal(res.status, 200);
  });
}

test("los cuatro proyectos del CV tienen ficha, acceso al CV de diciembre y certificados", async () => {
  const home = await (await fetch(base)).text();
  const hero = home.match(/id="inicio"[\s\S]*?<\/section>/)[0];
  assert.doesNotMatch(hero, /href="\//);
  assert.match(hero, /href="#proyectos"/);
  const links = [...home.matchAll(/class="project-card__more" href="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(links, ["/planificador-eventos", "/kirologo", "/crm-ospina", "/victus-caf"]);
  for (const route of ["/", ...links]) {
    const res = await fetch(base + route, { redirect: "manual" });
    assert.equal(res.status, 200, route);
    const html = await res.text();
    assert.equal((html.match(/docs\.google\.com\/document\/d\/1cnS9LXwla1IFRqHVzbCqKfOa0NDwGuyP\//g) || []).length, 2, route);
    assert.equal(html.split("https://drive.google.com/drive/folders/1kaM6PxaIHWQbMsHMTxsODXJIsrgCW2sn?hl=es").length - 1, 2, route);
    assert.doesNotMatch(html, /href="#"|>undefined</, route);
    if (route !== "/") assert.match(html, /id="proyecto-title"/);
  }
});

test("las capturas solo se muestran dentro de la galería de cada ficha", async () => {
  const home = await (await fetch(base)).text();
  assert.doesNotMatch(home.match(/id="proyectos"[\s\S]*?<\/section>/)[0], /<img\b/);
  assert.doesNotMatch(home.match(/id="inicio"[\s\S]*?<\/section>/)[0], /<img\b/);
  for (const [slug, total] of Object.entries({
    "planificador-eventos": 5, kirologo: 2, "crm-ospina": 4, "victus-caf": 2,
  })) {
    const html = await (await fetch(`${base}/${slug}`)).text();
    assert.match(html, /data-gallery-prev/);
    assert.match(html, /data-gallery-next/);
    const images = [...html.matchAll(/<img src="([^"]+)" alt="[^"]+"/g)];
    assert.equal(images.length, total, slug);
    for (const [, src] of images) {
      const response = await fetch(base + src, { method: "HEAD" });
      assert.equal(response.status, 200, src);
      assert.equal(response.headers.get("content-type"), "image/png");
    }
  }
});

test("el Planificador presenta el acceso primero y enlaza los dos repositorios", async () => {
  const html = await (await fetch(base + "/planificador-eventos")).text();
  const images = [...html.matchAll(/<img src="\/img\/planificador_eventos\/([^"]+)"/g)];
  assert.deepEqual(images.map(([, file]) => file), [
    "login.png", "configuracion.png", "crearEvento.png", "progreso.png", "hoy.png",
  ]);
  const actions = html.match(/class="project-detail__actions">([\s\S]*?)<\/div>/)[1];
  for (const side of ["frontend", "backend"]) {
    const url = `https://github.com/univalle-team-proyecto-integrador/planificador-eventos-${side}`;
    assert.ok(actions.includes(`href="${url}"`));
    assert.ok(actions.includes(`Repo ${side}`));
  }
});
