"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { execFileSync } = require("node:child_process");
const { releaseFiles } = require("./release-files");
const { verifyRelease } = require("./check-package");

async function buildRelease(target) {
  const { root, name, files } = releaseFiles(target);
  const dist = path.join(root, "dist");
  fs.mkdirSync(dist, { recursive: true });
  const staging = fs.mkdtempSync(path.join(dist, "build-"));
  try {
    const archive = path.join(staging, name);
    execFileSync("zip", ["-X", "-q", archive, "-@"], {
      cwd: root, input: files.join("\n") + "\n",
    });
    const digest = createHash("sha256").update(fs.readFileSync(archive)).digest("hex");
    fs.writeFileSync(archive + ".sha256", digest + "  " + name + "\n");

    // Conservar la última entrega si la nueva no supera las pruebas.
    await verifyRelease(target, staging);
    for (const file of [name, name + ".sha256"]) {
      fs.renameSync(path.join(staging, file), path.join(dist, file));
    }
    console.log(`dist/${name} · ${files.length} archivos · SHA-256 ${digest}`);
  } finally {
    fs.rmSync(staging, { recursive: true, force: true });
  }
}

buildRelease(process.argv[2]).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
