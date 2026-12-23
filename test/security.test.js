"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const app = require("../server");
const { proyectos } = require("../data/proyectos");
const { renderProyecto } = require("../views/proyectos/detalle");

let server;
let base;
const request = (path, method = "GET") => fetch(base + path, { method, redirect: "manual" });

test.before(async () => {
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  base = `http://127.0.0.1:${server.address().port}`;
});

test.after(() => new Promise((resolve) => server.close(resolve)));

test("la sonda devuelve solo el estado, sin caché ni datos de entorno", async () => {
  for (const method of ["GET", "HEAD"]) {
    const res = await request("/healthz", method);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("cache-control"), "no-store");
    assert.match(res.headers.get("content-type"), /^application\/json/);
    if (method === "HEAD") assert.equal(await res.text(), "");
    else assert.deepEqual(await res.json(), { status: "ok" });
  }
});

test("las cabeceras se conservan en páginas, recursos, redirecciones y errores", async () => {
  for (const [path, status] of [
    ["/", 200], ["/healthz", 200], ["/planificador-eventos", 200], ["/kirologo", 200],
    ["/index.js", 200], ["/styles/build.css", 200], ["/img/stack/java.svg", 200],
    ["/proyectos/kirologo", 301], ["/desconocido", 302], ["/img/privada.png", 404],
  ]) {
    const res = await request(path, "HEAD");
    assert.equal(res.status, status, path);
    const headers = res.headers;
    assert.equal(headers.get("x-powered-by"), null);
    assert.equal(headers.get("x-content-type-options"), "nosniff");
    assert.equal(headers.get("cross-origin-resource-policy"), "same-origin");
    assert.equal(headers.get("cross-origin-opener-policy"), "same-origin");
    assert.match(headers.get("strict-transport-security"), /max-age=31536000/);
    assert.match(headers.get("permissions-policy"), /camera=\(\)/);
    const directives = headers.get("content-security-policy").split("; ");
    for (const name of ["script-src", "default-src", "frame-ancestors"]) {
      assert.ok(directives.includes(`${name} 'self'`), path);
    }
    for (const name of ["object-src", "base-uri", "frame-src", "connect-src", "form-action"]) {
      assert.ok(directives.includes(`${name} 'none'`), path);
    }
  }
});

test("solo los recursos versionados reciben caché inmutable", async () => {
  for (const path of ["/index.js", "/styles/build.css"]) {
    assert.equal((await request(path, "HEAD")).headers.get("cache-control"), "public, max-age=31536000, immutable");
  }
  for (const path of ["/", "/planificador-eventos", "/crm-ospina"]) {
    assert.equal((await request(path, "HEAD")).headers.get("cache-control"), "no-cache");
  }
});

test("los archivos internos quedan fuera de las rutas públicas", async () => {
  for (const path of ["/server.js", "/package.json", "/package-lock.json", "/.env"]) {
    const res = await request(path);
    assert.equal(res.status, 302, path);
    assert.equal(res.headers.get("location"), "/");
    await res.body.cancel();
  }
  const home = await (await request("/")).text();
  for (const path of ["/data/proyectos.js", "/views/proyectos/detalle.js", "/dist/portafolio-node.zip"]) {
    assert.equal(await (await request(path)).text(), home, path);
  }
  for (const path of ["/img/stack/FUENTES.md", "/img/privada.png"]) {
    const res = await request(path);
    assert.equal(res.status, 404);
    assert.equal(await res.text(), "Not Found");
  }
});

test("no se admiten operaciones de escritura ni respuestas automáticas OPTIONS", async () => {
  for (const method of ["POST", "PUT", "PATCH", "DELETE", "OPTIONS"]) {
    for (const path of ["/", "/healthz", "/kirologo", "/index.js", "/img/stack/java.svg"]) {
      const res = await request(path, method);
      assert.equal(res.status, 404, method + " " + path);
      assert.equal(await res.text(), "Not Found");
    }
  }
});

test("la plantilla escapa el contenido y limita vínculos y capturas", () => {
  const project = proyectos.find((item) => item.gallery);
  const html = renderProyecto({
    ...project, title: 'Texto <uno> & "dos"', repo: "http://example.org/archivo",
    gallery: [project.gallery[0], { src: "/img/privada.png" }, { src: "https://example.org/foto.png" }],
  }, proyectos);
  assert.ok(html.includes("Texto &lt;uno&gt; &amp; &quot;dos&quot;"));
  assert.doesNotMatch(html, /example\.org|privada\.png/);
  assert.ok(html.includes(project.gallery[0].src));
  assert.equal(html.match(/data-gallery-slide\b/g)?.length, 1);
});

test("las fichas públicas recorren únicamente los proyectos del inicio", async () => {
  const home = await (await request("/")).text();
  const links = [...home.matchAll(/class="project-card__more" href="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(proyectos.map(p => "/" + p.slug).sort(), links.sort());
  for (const [i, project] of proyectos.entries()) {
    const path = "/" + project.slug;
    const legacy = await request("/proyectos" + path, "HEAD");
    assert.equal(legacy.status, 301);
    assert.equal(legacy.headers.get("location"), path);
    const html = await (await request(path)).text();
    const pager = html.match(/<nav class="project-detail__pager"[\s\S]*?<\/nav>/)[0];
    assert.deepEqual([...pager.matchAll(/href="([^"]+)"/g)].map(m => m[1]),
      [-1, 1].map(offset => "/" + proyectos[(i + offset + proyectos.length) % proyectos.length].slug));
  }
});
