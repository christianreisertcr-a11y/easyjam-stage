// Run after changing any shipped file, before deploying the complete directory.
const fs = require("node:fs"),
  crypto = require("node:crypto");
process.chdir(__dirname);
const assets = [
  "index.html",
  "stage.js","stage.css","desk.js","tempo.js","band.js","player.js","reader.js","catalog.js","click-worklet.js","metronome.js","mapping.js","print.js",
  "storage.js",
  "imports.js","sync.js",
  "offline.js",
  "manifest.json",
  "icon.png",
  "icon512.png",
  "pdf.mjs",
  "pdf.worker.mjs",
];
const hash = (data) => crypto.createHash("sha256").update(data).digest("hex");
const files = Object.fromEntries(
  assets.map((name) => [name, hash(fs.readFileSync("docs/"+name))]),
);
const template = fs.readFileSync("worker.template.js", "utf8");
const release = hash(JSON.stringify(files) + template).slice(0, 16);
fs.writeFileSync(
  "docs/sw.js",
  "const RELEASE=" +
    JSON.stringify(release) +
    ", FILES=" +
    JSON.stringify(files, null, 2) +
    ";\n" +
    template,
);
console.log("EasyJam Stage", release);
