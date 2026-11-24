"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

const htmlFiles = ["index.html"].concat(
  fs
    .readdirSync(path.join(root, "views", "proyectos"))
    .filter((file) => file.endsWith(".html"))
    .map((file) => `views/proyectos/${file}`)
);

test("todos los HTML y ASSET_VERSION usan el mismo ?v=", () => {
  const versions = new Map();

  for (const file of htmlFiles) {
    const found = [...read(file).matchAll(/\/(?:styles\/build\.css|index\.js)\?v=(\d+)/g)];
    assert.ok(found.length >= 2, `${file} debe versionar CSS y JS`);
    found.forEach((match) => versions.set(`${file}:${match[0]}`, match[1]));
  }

  const asset = read("views/proyectos/detalle.js").match(/ASSET_VERSION = "(\d+)"/);
  assert.ok(asset, "No se encontró ASSET_VERSION");
  versions.set("detalle.js:ASSET_VERSION", asset[1]);

  assert.equal(new Set(versions.values()).size, 1, JSON.stringify([...versions], null, 1));
});
