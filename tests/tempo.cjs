const assert = require("node:assert/strict"),
  fs = require("fs");
module.exports = async ({ p, c, ev, wait, ready, click, log, engine }) => {
  const song = (name, text) => ({
    name,
    text,
    ext: "txt",
    data: "data:text/plain;base64," + Buffer.from(text).toString("base64"),
  });
  const x = {
    sets: [
      { name: "1 Test", id: "a", ids: ["a", "b", "m", "u"] },
      { name: "2 Test", id: "b", ids: ["c"] },
    ],
    songs: {
      a: song("01. Häppy Day", "Tempo: 119\n" + "Am   G\nTest\n".repeat(200)),
      b: song("02 Bye 135 BPM", "G"),
      c: song("7 Happy-Day", "G"),
      m: song("03 Hitmix", "130 BPM\nTempo: 140"),
      u: song("04 Ohne", "G"),
    },
    notes: { a: "Notiz" },
    zoom: {},
  };
  const restore = async (data) => {
    const rev = await ev(() => revision);
    await p.setInputFiles("#restore", {
      name: "alt.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(data)),
    });
    await p.waitForFunction((old) => !busy && revision > old, rev);
  };
  await restore(x);
  assert.deepEqual(
    await ev(() => [
      state.songs.a.tempoId === state.songs.c.tempoId,
      state.tempos[state.songs.a.tempoId].bpm,
      state.tempos[state.songs.m.tempoId].candidates.length,
    ]),
    [true, 119, 2],
  );
  await click("#tempoList");
  if (process.env.STAGE_PROOFS)
    await p.screenshot({
      path: process.env.STAGE_PROOFS + "/" + engine + "-tempos.png",
    });
  assert.equal(await p.locator("#tRows button").count(), 4);
  await p.selectOption("#tStatus", "missing");
  assert.equal(await p.locator("#tRows button").count(), 2);
  await ev(() => {
    $("tScan").click();
    $("tScan").click();
  });
  await wait(() => $("tProgress").textContent.includes("Abgebrochen"));
  await click("#tScan");
  await wait(() => $("tProgress").textContent.includes("Geprüft"));
  await p.selectOption("#tStatus", "review");
  await click("#tRows button");
  await p.fill("#tBase", "121");
  await p.fill("#tLive", "125");
  await p.selectOption("#tMeter", "6/8");
  await click("#tAdd");
  await p.fill("#tParts input:first-child", "Chorus");
  await p.fill("#tParts input:nth-child(2)", "150");
  await click("#tSave");
  await click("#tClose");
  await click("#tDone");
  const download = p.waitForEvent("download");
  await ev(() => backup());
  const y = JSON.parse(fs.readFileSync(await (await download).path()));
  assert.equal(y.tempos[y.songs.c.tempoId].bpm, 121);
  y.songs.a = song("01. Häppy Day", "BPM: 99\n" + "Am   G\nTest\n".repeat(200));
  await restore(y);
  assert.equal(await ev(() => state.tempos[state.songs.a.tempoId].bpm), 121);
  await c.setOffline(true);
  await p.reload();
  await ready();
  const audio = await ev(() => !!window.AudioContext);
  if (audio)
    await ev(() => {
      const Original = window.AudioContext;
      window.AudioContext = class extends Original {
        constructor(o) {
          super(o);
          window.testCtx = this;
        }
      };
    });
  await click("#tiles .tile");
  await click(".setonly.primary");
  assert.match(await p.innerText("#tempoChip"), /125/);
  await click("#tempoChip");
  const beats = async (n) =>
    p
      .waitForFunction(
        (n) =>
          (!$("tStop").hidden && $("tStop").textContent.includes("· " + n)) ||
          !$("tAlert").hidden,
        n,
        { timeout: 8500 },
      )
      .then(async () =>
        assert.equal(
          await p.isVisible("#tAlert"),
          false,
          await p.textContent("#tAlert"),
        ),
      );
  if (!audio) {
    await click("#tStart");
    await wait(() => !$("tAlert").hidden);
    await click("#tAlert");
    await click("#tempoEdit details:last-child summary");
    await click("#tVisual");
    log("No Web Audio, visual mode");
  }
  if (process.env.STAGE_PROOFS)
    await p.screenshot({
      path: process.env.STAGE_PROOFS + "/" + engine + "-panel.png",
    });
  await click("#tStart");
  await beats(125);
  await click("#tJump button:last-child");
  await beats(150);
  await click("#tClose");
  for (const width of [768, 1024]) {
    await p.setViewportSize({ width, height: width === 768 ? 1024 : 768 });
    log(
      "nav",
      width,
      await ev(() => document.querySelector("nav").offsetHeight),
    );
    await ev(() => {
      for (let i = 0; i < 10; i++) {
        zoom(i % 2 ? 0.15 : -0.15);
        $("sheet").scrollTop += 40;
      }
    });
    assert.ok(await p.isVisible("#tStop"));
    assert.ok(await ev(() => document.querySelector("nav").offsetHeight < 76));
  }
  await click('button[onclick="step(1)"]');
  assert.ok(!(await p.isVisible("#tStop")));
  assert.match(await p.innerText("#tempoChip"), /135/);
  await click("#tempoChip");
  for (let i = 0; i < 3; i++) {
    await click("#tStart");
    await beats(135);
    await click("#tStop");
  }
  await click("#tStart");
  await beats(135);
  if (audio) {
    await ev(() => testCtx.suspend());
    await wait(() => !$("tAlert").hidden && $("tStop").hidden);
    await click("#tAlert");
    await click("#tStart");
    await beats(135);
  }
  await ev(() => {
    state.metroPrefs.change = "next";
    step(-1);
  });
  await beats(125);
  await ev(() => {
    state.metroPrefs.change = "hold";
    step(1);
  });
  await beats(125);
  await click("#tStop");
  if(audio){
 await click("#tempoChip")
 await click("#tempoEdit details:last-child summary")
 await click("#tBoost")
 await click("#tTest")
 await beats(120)
 await wait(()=>$("tStop").hidden)
 assert.equal(await p.isVisible("#tAlert"),false)
 log("8-click test PASS")
 }
 await ev(()=>view("home"));
  await click("#tempoList");
  await click("#tRows button");
  await click("#tLinks summary");
  await click("#tLinked button");
  assert.ok(await ev(() => state.songs.a.tempoId !== state.songs.c.tempoId));
  await c.setOffline(false);
  log("Tempo PASS");
};
