"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { imagenesPermitidas } = require("../data/imagenes");
const { proyectos } = require("../data/proyectos");

const root = path.resolve(__dirname, "..");
const awsConfig = ".ebextensions/portafolio.config";

function releaseFiles(target = "node") {
  if (!["node", "aws"].includes(target)) throw new Error("Destino de entrega desconocido");
  const files = [
    "package.json", "package-lock.json", "server.js", "index.html", "index.js",
    "styles/build.css", "routes/index.js", "routes/proyectos.js",
    "middleware/validarProyecto.js", "controllers/proyectos.js",
    "data/imagenes.js", "data/proyectos.js", "views/proyectos/detalle.js",
    "img/kirologo/LICENSE", "img/stack/FUENTES.md",
    ...proyectos.filter(p => p.html).map(p => p.html),
    ...imagenesPermitidas.map(src => src.slice(1)),
  ];
  if (target === "aws") files.push("Procfile", awsConfig);

  for (const file of files) {
    const full = path.join(root, file);
    const ordinary = /^(?:[\w-]+\/)*[\w-]+(?:\.[\w-]+)*$/.test(file);
    if ((!ordinary && file !== awsConfig) || fs.realpathSync(full) !== full || !fs.statSync(full).isFile()) {
      throw new Error("Archivo no permitido en el paquete: " + file);
    }
  }
  return { root, files: files.sort(), name: "portafolio-" + target + ".zip" };
}

module.exports = { releaseFiles, awsConfig };
