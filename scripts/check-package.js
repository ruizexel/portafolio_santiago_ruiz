"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const net = require("node:net");
const os = require("node:os");
const path = require("node:path");
const { once } = require("node:events");
const { execFileSync, spawn } = require("node:child_process");
const { createHash } = require("node:crypto");
const { releaseFiles, awsConfig } = require("./release-files");
const { imagenesPermitidas } = require("../data/imagenes");
const { proyectos } = require("../data/proyectos");

async function freePort(host) {
  const probe = net.createServer().listen(0, host);
  await once(probe, "listening");
  const port = probe.address().port;
  await new Promise(resolve => probe.close(resolve));
  return port;
}

async function checkServer(cwd, target) {
  const host = "127.0.0.1";
  const port = await freePort(host);
  const base = `http://${host}:${port}`;
  const settings = target === "aws"
    ? JSON.parse(fs.readFileSync(path.join(cwd, awsConfig), "utf8")).option_settings
    : {};
  const env = settings["aws:elasticbeanstalk:application:environment"] ?? { NODE_ENV: "production" };
  const health = settings["aws:elasticbeanstalk:environment:process:default"]?.HealthCheckPath ?? "/healthz";
  const child = spawn(process.execPath, ["server.js"], {
    cwd, env: { ...env, PORT: String(port), BIND_ADDRESS: host },
    stdio: ["ignore", "pipe", "inherit"],
  });
  const exit = once(child, "exit");
  try {
    const started = await Promise.race([
      once(child.stdout, "data", { signal: AbortSignal.timeout(10000) }),
      exit.then(() => null),
    ]);
    assert.ok(started, "El servidor terminó antes de escuchar");
    const get = async (route, type) => {
      const res = await fetch(base + route, { redirect: "error", signal: AbortSignal.timeout(5000) });
      assert.equal(res.status, 200, route);
      assert.ok(res.headers.get("content-type").startsWith(type), route);
      assert.equal(res.headers.get("x-content-type-options"), "nosniff", route);
      const body = Buffer.from(await res.arrayBuffer());
      assert.ok(body.length, route);
      return body;
    };
    assert.deepEqual(JSON.parse(await get(health, "application/json")), { status: "ok" });
    assert.match((await get("/", "text/html")).toString(), /id="inicio"/);
    for (const project of proyectos) {
      const html = await get("/" + project.slug, "text/html");
      assert.match(html.toString(), /id="proyecto-title"/);
    }
    await get("/styles/build.css", "text/css");
    await get("/index.js", "text/javascript");
    for (const src of imagenesPermitidas) await get(src, "image/");
  } finally {
    if (child.kill("SIGTERM")) {
      const timer = setTimeout(() => child.kill("SIGKILL"), 5000);
      try {
        assert.deepEqual(await exit, [0, null], "El servidor no terminó limpiamente");
      } finally {
        clearTimeout(timer);
      }
    }
  }
  console.log(`Node ${process.version} · ${proyectos.length} proyectos · ${imagenesPermitidas.length} imágenes · cierre SIGTERM correcto`);
}

async function verifyRelease(target, directory = path.resolve(__dirname, "../dist")) {
  const { root, name, files } = releaseFiles(target);
  const zip = path.join(directory, name);
  const checksum = fs.readFileSync(zip + ".sha256", "utf8").split(" ")[0];
  assert.equal(createHash("sha256").update(fs.readFileSync(zip)).digest("hex"), checksum);
  const entries = execFileSync("unzip", ["-Z1", zip], { encoding: "utf8" }).trim().split("\n");
  assert.deepEqual(entries.sort(), files, "El contenido del ZIP no coincide con la lista permitida");

  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "portafolio-"));
  try {
    execFileSync("unzip", ["-q", zip], { cwd });
    for (const file of files) {
      const dest = path.join(cwd, file);
      assert.ok(fs.lstatSync(dest).isFile(), file);
      assert.ok(fs.readFileSync(dest).equals(fs.readFileSync(path.join(root, file))), "Archivo desactualizado: " + file);
    }
    execFileSync("npm", ["ci", "--omit=dev", "--ignore-scripts", "--no-audit", "--no-fund"], { cwd, stdio: "inherit" });
    await checkServer(cwd, target);
  } finally {
    fs.rmSync(cwd, { recursive: true, force: true });
  }
}

if (require.main === module) {
  verifyRelease(process.argv[2]).catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}

module.exports = { verifyRelease };
