const pw = require("playwright"),
  fs = require("node:fs"),
  http = require("node:http"),
  assert = require("node:assert/strict"),
  crypto = require("node:crypto");
process.chdir(__dirname + "/../docs");
let version = 0,
  broken = false,
  offline = false;
const server = http.createServer((req, res) => {
  if (offline) return req.socket.destroy();
  if(!req.url.startsWith("/EasyJamStage/"))return res.writeHead(404).end();let name=req.url.slice("/EasyJamStage/".length) || "index.html";
  if (
    !/^(?:stage\.css|index\.html|manifest\.json|icon(?:512)?\.png|(?:sync|sw|band|player|reader|catalog|tempo|click-worklet|metronome|desk|mapping|print|stage|storage|imports|offline)\.js|pdf(?:\.worker)?\.mjs)$/.test(
      name,
    )
  )
    return res.writeHead(404).end();
  let body = fs.readFileSync(name);
  if (version) {
    const old = fs.readFileSync("index.html"),
      next = Buffer.from(
        old.toString().replace("EasyJam Stage</title", "Testrelease</title"),
      );
    const sum = (b) => crypto.createHash("sha256").update(b).digest("hex");
    if (name === "index.html" && !broken) body = next;
    if (name === "sw.js")
      body = Buffer.from(
        body
          .toString()
          .replace(sum(old), sum(next))
          .replace(
            /const RELEASE="[^"]+"/,
            'const RELEASE="test' + version + '"',
          ),
      );
  }
  res.setHeader(
    "content-type",
    name.endsWith("css")?"text/css":name.endsWith("js")
      ? "application/javascript"
      : name.endsWith("html")
        ? "text/html; charset=utf-8"
        : name.endsWith("png")
          ? "image/png"
          : "application/json",
  );
  res.setHeader("Cache-Control", "no-store");
  res.end(body);
});
const root = "../../Testmaterial/Set ListeEasyJam_aktuell",
  tabs = "../../Testmaterial/EasyJam Eigene Tabs/";
server.listen(0, "127.0.0.1", async () => {
  for (const engine of process.argv.slice(2).length
    ? process.argv.slice(2)
    : ["chromium", "webkit"]) {
    let b, p;
    version = 0;
    broken = offline = false;
    try {
      b = await pw[engine].launch(
        engine === "chromium" ? { channel: "chrome" } : {},
      );
      const c = await b.newContext({
        hasTouch: true,
        isMobile: true,
        viewport: { width: 1024, height: 768 },
      });
      p = await c.newPage();
      p.setDefaultTimeout(14000);
      let log = (...a) => console.log(engine, ...a),
        ev = (fn, arg) => p.evaluate(fn, arg),
        click = (s) => p.locator(s).first().click(),
        wait = (fn) => p.waitForFunction(fn),
        url = "http://127.0.0.1:" + server.address().port + "/EasyJamStage/",
        errors = [],
        external = [];
      c.on("request", (r) => {
        if (/^https?:/.test(r.url()) && !r.url().startsWith(url))
          external.push(r.url());
      });
      p.on("pageerror", (e) => {
        errors.push(e.message);
        log("error", e.message);
      });
      p.on("dialog", (d) => {
        log(d.message().slice(0, 120));
        d.accept();
      });
      const ready = () =>
        wait(
          () =>
            initialized &&
            $("offlineState").textContent.includes("Offline bereit"),
        );
      await p.goto(url);
      await ready();
      assert.equal(await p.textContent("#update"), "App-Update prüfen");
      log(b.version(), await p.innerText("#offlineState"));
      if(process.env.STAGE_BAND){await require("./band.cjs")({p,c,ev,click,wait,ready,engine,log});assert.deepEqual(errors,[]);continue}
      if(process.env.STAGE_PRACTICE){await require("./practice.cjs")({p,c,ev,click,wait,ready,engine,log});assert.deepEqual(errors,[]);continue}
      if(process.env.STAGE_TEMPO){await require("./tempo.cjs")({p,c,ev,wait,ready,click,log,engine});assert.deepEqual(errors,[]);assert.deepEqual(external,[]);continue} 
      async function folder(main) {
        await click("#primaryLoad");
        if (engine === "chromium") await p.setInputFiles("#folder", root);
        else
          await ev(
            (a) => {
              let files = a.map(([path, data]) => {
                let f = new File(
                  [Uint8Array.from(atob(data), (c) => c.charCodeAt(0))],
                  path.split("/").pop(),
                );
                Object.defineProperty(f, "webkitRelativePath", { value: path });
                return f;
              });
              Object.defineProperty(folder, "files", {
                value: files,
                configurable: true,
              });
              folder.dispatchEvent(new Event("change"));
            },
            fs
              .readdirSync(root, { recursive: true })
              .filter((x) => fs.statSync(root + "/" + x).isFile())
              .map((x) => [
                root.split("/").pop() + "/" + x.replaceAll("\\", "/"),
                fs.readFileSync(root + "/" + x).toString("base64"),
              ]),
          );

        await p.waitForSelector('.importBody .lead')
        log(await p.innerText('.importBody .lead'))
        if(main){
          assert.equal(await p.locator('.importBody details[open]').count(),0)
          await click('.importBody details:nth-of-type(2) summary')
          const toggle=p.locator('.importBody details:nth-of-type(2) input').first()
          await toggle.uncheck()
          assert.match(await p.innerText('.importBody .lead'),/^87 /)
          await toggle.check()
          await click('.importBody details:nth-of-type(2) summary')
          if(process.env.STAGE_PROOFS)await p.screenshot({path:process.env.STAGE_PROOFS+'/'+engine+'-folders.png'})
        }
        await click('#review33 .actions button')
        await wait(()=>!busy)
        await click('#review33 button')
        assert.match(await p.innerText('#syncTime'),/22 Sets/)
      }
      await folder(true);
      const count = await ev(() => Object.keys(state.songs).length);
      assert.equal(count, 216);
      if(process.env.STAGE_LIBRARY){await require("./library.cjs")({p,c,ev,click,wait,ready,engine,log,tabs});assert.deepEqual(errors,[]);continue}
      if(process.env.STAGE_CSV)await require("./catalog.cjs")({p,ev,wait,click,log});
      if(process.env.STAGE_ROUNDTRIP){
        if(process.env.STAGE_PROOFS)await p.screenshot({path:process.env.STAGE_PROOFS+'/'+engine+'-library.png'})
        const dl=p.waitForEvent('download')
        await click('#shareBand')
        const buffer=fs.readFileSync(await (await dl).path())
        const snap=()=>state.sets.map(s=>[s.name,s.ids.map(k=>[state.songs[k].name,state.songs[k].data.length,state.tempos[state.songs[k].tempoId].bpm])])
        const second=await b.newPage()
        await second.goto(url)
        await second.waitForFunction(()=>initialized&&$('offlineState').textContent.includes('Offline bereit'))
        await second.setInputFiles('#bandFile',{name:'Probe.json',mimeType:'application/json',buffer})
        await second.click('#review33 .actions button')
        await second.waitForFunction(()=>!busy&&state.sets.length===22)
        assert.deepEqual(await second.evaluate(snap),await ev(snap))
        log('216 songs JSON roundtrip PASS',buffer.length)
        await second.close()
        continue
      }
      await ev(async () => {
        move(0, 1);
        await queue;
      });
      const order = await ev(() => current().ids.slice());
      const rev = await ev(() => revision);
      await folder(false);
      assert.deepEqual(await ev(() => current().ids), order);
      assert.equal(await ev(() => revision), rev);
      await require("./sync.cjs")({p,ev,click,wait,engine,root,log});
      assert.deepEqual(await ev(() => current().ids), order);
      // Exercise a changed nested file under Sonstiges without touching the fixture.
      const nested = await ev(() => {
        const s = state.sets.find((s) => s.name === "Sonstiges / Ideen");
        return [s.sourcePath, s.ids[0], state.songs[s.ids[0]].name];
      });
      await ev(([path, id, name]) => {
        let f = new File(["UPDATED"], name + ".txt", { type: "text/plain" });
        Object.defineProperty(f, "webkitRelativePath", {
          value: path + "/" + f.name,
        });
        exclusive(() => songImport([f], "all"));
      }, nested);
      await click("#review33 button");
      await click("#review33 .actions button");
      await wait(() => !busy);
      await click("#review33 button");
      assert.equal(
        await ev((id) => state.songs[id].text, nested[1]),
        "UPDATED",
      );
      await ev(()=>$("settings").open=true);await click("#recover");
      await wait(() => !busy);
      assert.notEqual(
        await ev((id) => state.songs[id].text, nested[1]),
        "UPDATED",
      );
      log("nested update OK");
      offline = true;
      await c.setOffline(true);
      await p.reload();
      await ready();
      log("offline", await ev(() => [navigator.onLine, state.sets.length]));
      await click("#upload");
      await click("#review33 button");
      await p.setInputFiles(
        "#tabpack",
        fs
          .readdirSync(tabs)
          .filter((f) => f.includes("final"))
          .map((name) => ({
            name,
            mimeType: "application/pdf",
            buffer: fs.readFileSync(tabs + name),
          })),
      );
      await p.waitForSelector(".mapRow",{timeout:45000})

      assert.match(await p.innerText('.lead'),/42 zugeordnet · 3 zu prüfen/)
      while(await p.locator('.mapRow button').count())await click('.mapRow button');
      if(await p.getByText('Alle übrigen überspringen').isEnabled())await p.getByText('Alle übrigen überspringen').click();
      await click('#review33 .actions button')
      await wait(() => !busy);
      await click("#review33 button");
      log(
        "tabs",
        await ev(() =>
          state.sets
            .slice(0, 6)
            .map((s) => s.ids.filter((k) => blocksFor(k).length).length),
        ),
      );
      assert.ok(
        await ev(() =>
          state.sets
            .slice(0, 6)
            .reduce((n,s) => n+s.ids.filter((k) => blocksFor(k).length).length,0),
        ),
        "Tabs fehlen",
      );
      const cordula=await ev(async()=>{let k=Object.keys(state.songs).find(k=>/cordula/i.test(state.songs[k].name));return Promise.all(blocksFor(k).map(async b=>{const im=new Image();im.src=b.src;await im.decode();return TabReader.scan(im)}))});
      assert.deepEqual(cordula[0].split("\n\n").map(g=>g.split("\n").map(l=>l[0])),[["e","B","G"],["e","B","G"]]);log("Cordula OCR 3 rows PASS")
      assert.deepEqual(await ev(()=>state.sets.slice(0,6).map(s=>s.ids.filter(k=>blocksFor(k).length).length)),[4,7,8,8,7,11]);
      const download = p.waitForEvent("download");
      await ev(()=>$("settings").open=true);await click("#saveBackup");
      const raw = fs.readFileSync(await (await download).path());
      const restore = (x) =>
        p.setInputFiles("#restore", {
          name: "backup.json",
          mimeType: "application/json",
          buffer: Buffer.from(JSON.stringify(x)),
        });
      const before = await ev(() => revision);
      await restore({
        sets: [{ name: "bad", id: "s", ids: ["missing"] }],
        songs: {},
        zoom: {},
        notes: {},
      });
      await wait(() => !busy);
      assert.equal(await ev(() => revision), before);
      const legacy = JSON.parse(raw);
      delete legacy.schema;
      legacy.sets[0].name = "Legacy";
      await restore(legacy);
      await wait(() => !busy);
      assert.equal(await ev(() => current().name), "Legacy");
      await ev(()=>$("settings").open=true);await click("#recover");
      await wait(() => !busy);
      assert.equal(
        await ev((x) => JSON.stringify(state) === x, raw.toString()),
        true,
      );
      log("backup, legacy, rollback OK");
      await click("#tiles button");
      await p.setInputFiles("#files", {
        name: "1 Cordula Grün.txt",
        mimeType: "text/plain",
        buffer: Buffer.from("changed"),
      });
      await click("#review33 button:nth-of-type(4)");
      await wait(() => !busy);
      assert.equal(
        await ev((x) => JSON.stringify(state) === x, raw.toString()),
        true,
      );
      await ev(() => view("home"));
      await require('./workspace.cjs')({p,c,engine,ev,click,wait,log,assert,ready})
      offline = false;
      await c.setOffline(false);
      let q = await c.newPage();
      await q.goto(url);
      await q.waitForFunction(() => initialized);
      await ev(async () => {
        song().key = "Am";
        await persist();
      });
      await q.evaluate(async () => {
        current().name = "Conflict";
        await persist();
      });
      assert.equal(await q.isVisible("#warning"), true);
      await q.close();
      await p.reload();
      await ready();
      assert.equal(await ev(() => song().key), "Am");
      log("conflict OK");
      if (engine === "chromium") {
        version = 1;
        broken = true;
        await ev(()=>$("settings").open=true);await click("#update");
        await wait(() => $("update").textContent.includes("fehlgeschlagen"));
        await p.reload();
        await ready();
        assert.equal(await p.title(), "EasyJam Stage");
        log("incomplete release rejected");
        version = 2;
        broken = false;
        await ev(()=>$("settings").open=true);await click("#update");
        await wait(
          () =>
            registration.waiting && $("update").textContent.includes("bereit"),
        );
        assert.equal(await p.title(), "EasyJam Stage");
        await Promise.all([p.waitForEvent("load"), click("#update")]);
        await ready();
        assert.equal(await p.title(), "Testrelease");
        assert.equal(await ev(() => song().key), "Am");
        log("update OK");
      }
      // Simulated quota error after the checkpoint write must abort the whole transaction.
      const stored = await ev(async () => [
        revision,
        (await loadRecord("previous")).date,
      ]);
      await ev(async () => {
        const put = IDBObjectStore.prototype.put;
        IDBObjectStore.prototype.put = function (value, key) {
          if (key === "state")
            throw new DOMException("Full", "QuotaExceededError");
          return put.call(this, value, key);
        };
        try {
          song().key = "Failed";
          await persist(true);
        } finally {
          IDBObjectStore.prototype.put = put;
        }
      });
      assert.match(await p.innerText("#warning"), /Speicher voll/);
      await p.reload();
      await ready();
      assert.deepEqual(
        await ev(async () => [revision, (await loadRecord("previous")).date]),
        stored,
      );
      assert.equal(await ev(() => song().key), "Am");
      log("atomic abort OK");
      assert.deepEqual(errors, []);
      assert.deepEqual(external, []);
      log("PASS");
    } catch (e) {
      console.error(String(e).slice(0, 700), e.stack.split("\n").slice(-2));
      if (p)
        console.log((await p.innerText("body").catch(() => "")).slice(0, 450));
      process.exitCode = 1;
    } finally {
      await b?.close();
    }
  }
  server.close();
});


