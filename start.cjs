// Local preview only. Expose the release assets, never the parent folder or fixtures.
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const types = {css:"text/css",
  html: "text/html; charset=utf-8",
  json: "application/manifest+json",
  js: "text/javascript; charset=utf-8",
  mjs: "text/javascript; charset=utf-8",
  png: "image/png",
  txt: "text/plain; charset=utf-8",
};
const allowed = new Set([
  "index.html",
  "manifest.json",
  "icon.png",
  "icon512.png",
  "stage.js","stage.css","desk.js","tempo.js","band.js","player.js","reader.js","catalog.js","click-worklet.js","metronome.js","mapping.js","print.js",
  "storage.js",
  "imports.js","sync.js",
  "offline.js",
  "sw.js",
  "pdf.mjs",
  "pdf.worker.mjs",
  "PDFJS-LICENSE.txt",
]);
const server = http.createServer((req, res) => {
  const name = req.url.split("?")[0].slice(1) || "index.html";
  if (!allowed.has(name) || !["HEAD", "GET"].includes(req.method))
    return res.writeHead(404).end();
  fs.readFile(path.join(__dirname,"docs", name), (error, bytes) => {
    if (error) return res.writeHead(404).end();
    res.writeHead(200, {
      "Content-Type": types[name.split(".").pop()],
      "Content-Length": bytes.length,
      "Cache-Control": "no-cache",
    });
    res.end(req.method === "HEAD" ? undefined : bytes);
  });
});
function openPreview() {
  if (process.platform !== "win32" || !process.argv.includes("--open")) return;
  require("node:child_process").execFile(
    "cmd.exe", ["/d", "/c", "start", "", "http://127.0.0.1:8041/"],
    { windowsHide: true },
    (error) => { if (error) console.log("Bitte den Link oben im Browser öffnen."); },
  );
}
server.on("error", (error) => {
  console.error(error.code === "EADDRINUSE"
    ? "Port 8041 ist belegt. Falls EasyJam bereits läuft, öffne http://127.0.0.1:8041/ im Browser."
    : error.message);
  process.exitCode = 1;
});
server.listen(8041, "127.0.0.1", () => {
  console.log(
    "EasyJam Stage 0.4.1 · http://127.0.0.1:8041/ · Strg+C zum Beenden",
  );
  openPreview();
});
