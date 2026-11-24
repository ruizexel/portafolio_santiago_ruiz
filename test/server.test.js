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
