const { chromium, webkit } = require("playwright");
const fs = require("node:fs"),
  http = require("node:http"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const scope = "/EasyJamStage/",
  old = path.resolve(__dirname, "../../EasyJam_Stage_0.3.9/docs"),
  release = path.resolve(__dirname, "../docs");
let dir = old;
const server = http.createServer((req, res) => {
  if (!req.url.startsWith(scope)) return res.writeHead(404).end();
  const name = req.url.slice(scope.length) || "index.html";
  if (!fs.readdirSync(release).includes(name)) return res.writeHead(404).end();
  res.setHeader(
    "content-type",
    name.endsWith("js")
      ? "text/javascript"
      : name.endsWith("css")
        ? "text/css"
        : name.endsWith("html")
          ? "text/html; charset=utf-8"
          : name.endsWith("png")
            ? "image/png"
            : "application/json",
  );
  res.setHeader("cache-control", "no-store");
  res.end(fs.readFileSync(path.join(dir, name)));
});
server.listen(0, "127.0.0.1", async () => {
  try {
    for (const engine of [chromium, webkit]) {
      dir = old;
      const b = await engine.launch(
        engine === chromium ? { channel: "chrome" } : {},
      );
      try {
        const p = await b.newPage();
        p.setDefaultTimeout(13000);
        p.on("dialog", (d) => d.accept());
        await p.goto("http://127.0.0.1:" + server.address().port + scope);
        const ready = () =>
          p.waitForFunction(
            () =>
              initialized &&
              $("offlineState").textContent.includes("Offline bereit"),
          );
        await ready();
        const before = await p.evaluate(async () => {
          sid = "probe";
          state.sets.push({
            id: sid,
            name: "Set 1 Test",
            ids: ["a"],
            pinned: true,
          });
          state.songs.a = {
            name: "1 Probe",
            ext: "txt",
            data: "data:text/plain;base64,QW0=",
            text: "Am",
          };
          state.notes.a = "Refrain";
          state.zoom.a = 1.5;
          pageFor("a").ink.push({
            color: "#223344",
            mode: "pen",
            points: [
              [20, 10],
              [100, 130],
            ],
          });
          validate(state);
          Object.assign(state.tempos[song().tempoId],{bpm:133,status:"manual",source:"Tap"});
          render();
          await persist();
          return JSON.stringify(state);
        });
        dir = release;
        await p.click("#update");
        await p.waitForFunction(
          () =>
            registration.waiting && $("update").textContent.includes("bereit"),
        );
        await Promise.all([p.waitForEvent("load"), p.click("#update")]);
        await ready();
        assert.match(await p.innerText(".foot"), /0\.4\.0/);
        assert.equal(
          await p.evaluate(() => {
            const x = structuredClone(state);delete x.metroPrefs.boost;delete x.metroPrefs.normal;delete x.metroPrefs.emphasis;

            return JSON.stringify(x);
          }),
          before,
        );
        assert.ok(
          await p.evaluate(
            async () => (await loadRecord("state")).tempos[song().tempoId],
          ),
        );
        await p.context().setOffline(true);
        await p.reload();
        await ready();
        assert.equal(
          await p.evaluate(() => {
            const x = structuredClone(state);delete x.metroPrefs.boost;delete x.metroPrefs.normal;delete x.metroPrefs.emphasis;

            return JSON.stringify(x);
          }),
          before,
        );
        console.log(engine.name(), "0.3.9 -> 0.4.0 offline PASS");
      } finally {
        await b.close();
      }
    }
  } finally {
    server.close();
  }
});
