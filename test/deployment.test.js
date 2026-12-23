"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { releaseFiles, awsConfig } = require("../scripts/release-files");

test("AWS añade únicamente el comando de arranque y la configuración del entorno", () => {
  const generic = releaseFiles("node");
  const aws = releaseFiles("aws");
  assert.deepEqual(aws.files, [...generic.files, "Procfile", awsConfig].sort());
  assert.equal(generic.files.includes(awsConfig), false);
  assert.equal(generic.files.includes("Procfile"), false);
  assert.throws(() => releaseFiles("otro"), /desconocido/);
});

test("el paquete de producción excluye archivos de desarrollo y credenciales", () => {
  const { files } = releaseFiles();
  assert.equal(new Set(files).size, files.length);
  for (const file of files) {
    assert.doesNotMatch(file, /(?:^|\/)\.|^(?:scripts|test|node_modules|dist)\/|borradores|\.(?:key|pem)$/);
  }
});

test("Beanstalk arranca el mismo servidor y verifica el estado de Express", () => {
  const { root } = releaseFiles("aws");
  const read = file => fs.readFileSync(path.join(root, file), "utf8");
  const command = JSON.parse(read("package.json")).scripts.start;
  assert.equal(command, "node server.js");
  assert.equal(read("Procfile").trim(), "web: " + command);
  const settings = JSON.parse(read(awsConfig)).option_settings;
  assert.deepEqual(settings["aws:elasticbeanstalk:application:environment"], {
    NODE_ENV: "production", PORT: "5000",
  });
  assert.deepEqual(settings["aws:elasticbeanstalk:environment:process:default"], {
    HealthCheckPath: "/healthz", MatcherHTTPCode: "200",
  });
});
