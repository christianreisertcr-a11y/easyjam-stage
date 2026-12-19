const assert = require("node:assert/strict"),
  fs = require("fs");
module.exports = async ({ p, c, ev, click, wait, log, ready, engine }) => {
  const out = process.env.STAGE_PROOFS;
  const shot = async (n) => {
    if (out)
      await p.screenshot({ path: out + "/" + engine + "-40-" + n + ".png" });
  };
  const rows = await ev(() =>
    [
      "C/G D/F# Am/E H7 Bbm7 F♯sus4 Es-Dur Cis7 Gadd9 Ddim7 Caug Am7(b5)",
      "Am Abend geht es los",
      "A little bit of love",
      "Am Pause D/F# dum dum H7 Fill 2x",
      "[C]Hallo [G]Welt",
      "D Am C G",
      "N.C.",
    ].map((l) => Player.parse(l)),
  );
  log(rows.map((x) => [x.tokens.length, x.rest]));
  assert.equal(rows[0].tokens.length, 12);
  assert.equal(rows[1].tokens.length, 0);
  assert.equal(rows[2].tokens.length, 0);
  assert.equal(rows[4].rest, "Hallo Welt");
  assert.equal(rows[3].rest, "Pause dum dum       Fill 2x".replace(/ +/g, " "));
  const tab = await ev(async () => {
    const cv = document.createElement("canvas");
    cv.width = 620;
    cv.height = 200;
    const g = cv.getContext("2d");
    g.fillStyle = "white";
    g.fillRect(0, 0, 620, 200);
    g.fillStyle = "black";
    g.font = "22px monospace";
    for (const [i, t] of [..."eBGDAE"].entries())
      g.fillText(t + "|---0--12--3h5--7--9--|", 12, 28 + i * 29);
    return { src: cv.toDataURL(), text: await TabReader.scan(cv) };
  });
  log("OCR", tab.text);
  assert.equal(tab.text.split("\n").length, 6);
  await p.setViewportSize({ width: 390, height: 844 });
  await shot("home");
  await click("#primaryLoad");
  await shot("pick");

  await ev(async () => {
    const file = (path, text) => {
      const f = new File([text], path.split("/").pop(), { type: "text/plain" });
      Object.defineProperty(f, "webkitRelativePath", { value: "Band/" + path });
      return f;
    };
    const files = [
      file(
        "Set 1/1 Hello.txt",
        "C/G Pause D/F# Fill\n" + "G Am D\nLyrics line\n".repeat(90),
      ),
      file("Set 1/2 More.txt", "G Am"),
      file(
        "Protokolle für WebApp/EasyJam-BPM.csv",
        "Titel;Interpret;BPM\nHello;;125",
      ),
      file("Protokolle für WebApp/Info.txt", "No song"),
    ];
    bulkMain = true;
    Object.defineProperty(folder, "files", {
      value: files,
      configurable: true,
    });
    folder.dispatchEvent(new Event("change"));
  });
  const finish = async () => {
    await click("#review33 .actions button");
    await wait(() => !busy);
    await click("#review33 button");
  };
  await finish();
  assert.deepEqual(
    await ev(() => [
      state.sets.length,
      current().ids.length,
      state.tempos[song().tempoId].bpm,
    ]),
    [1, 2, 125],
  );
  await ev(async (src) => {
    state.notes[key()] = "private";
    state.blocks = { [key()]: [{ type: "image", src, width: 100 }] };
    await persist();
  }, tab.src);
  await click("#settings summary");
  const dl = p.waitForEvent("download");
  await click("#shareBand");
  const buffer = fs.readFileSync(await (await dl).path());
  assert.ok(!buffer.toString().includes("private"));
  await p.setInputFiles("#bandFile", {
    name: "Band.json",
    mimeType: "application/json",
    buffer,
  });
  await finish();
  assert.equal(await ev(() => state.notes[key()]), "private");
  await click("#settings summary");
  await click("#tiles .tile");
  await shot("set");
  await click(".setonly.primary");
  await click("#rideRun");await wait(()=>$("sheet").scrollTop>2);await click("#rideRun");
  await click("#scrollOpen");await p.selectOption("#leadSpace","30");assert.ok(await ev(()=>parseInt($("sheet").firstElementChild.style.marginTop)>0));
  await click("#rideChords");
  await click("#faster");
  await click("#rideRun");
  await wait(() => $("sheet").scrollTop > 7);
  await shot("live");
  await click("#rideRun");
  await click("#rideRun");
  await ev(() => step(1));
  assert.ok(!(await p.isVisible("#ride")));
  await ev(() => step(-1));
  assert.equal(await ev(()=>song().leadSpace),30);
  await click("#noteButton");
  await ev(() => openEditor());
  await p.getByText("Bild als Text-Tab lesen").click();
  await p.waitForFunction(() => !document.querySelector(".ocrText").disabled);
  await shot("ocr");
  await p.fill(".ocrText", "e|---12---|");
  await click("#review33 .actions button");
  assert.deepEqual(await ev(() => state.blocks[key()].map((b) => b.type)), [
    "image",
    "tab",
  ]);
  await ev(() => closeEditor());
  await p.setViewportSize({ width: 844, height: 390 });
  await click("#tempoChip");
  await shot("wide");
  await ev(() => queue);
  await c.setOffline(true);
  await p.reload();
  await ready();
  assert.deepEqual(
    await ev(() => [
      state.hideChords,
      song().speed,
      state.notes[key()],
      state.blocks[key()][1].text,
    ]),
    [true, 1.1, "private", "e|---12---|"],
  );
  await ev(() => Band.got([new File(["x"], "Song.txt")]));
  assert.match(await p.innerText(".lead"), /Ordnerpfade/);
  await ev(() => {
    const dir = (name, ...children) => ({
      name,
      isDirectory: true,
      createReader() {
        let parts = [children, []];
        return {
          readEntries(ok) {
            ok(parts.shift());
          },
        };
      },
    });
    const song = {
      name: "2 More.txt",
      file(ok) {
        ok(new File(["G Am"], this.name, { type: "text/plain" }));
      },
    };
    const root = dir("Band", dir("Set 1", song));
    document
      .querySelector(".importBody")
      .ondrop({
        preventDefault() {},
        dataTransfer: { items: [{ webkitGetAsEntry: () => root }] },
      });
  });
  await finish();
  await click("#tiles .tile");
  await p.setInputFiles("#files", {
    name: "3 More.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("G Am"),
  });
  await finish();
  assert.equal(await ev(() => current().ids.length), 2);
  await ev(() => view("home"));
  if (process.env.STAGE_FIXTURE) {
    await p.setInputFiles("#bandFile", process.env.STAGE_FIXTURE);
    await p
      .locator(".pick input")
      .check({ timeout: 2000 })
      .catch(() => {});
    await ev(() =>
      document.querySelectorAll(".pick input").forEach((i) => {
        if (!i.checked) i.click();
      }),
    );
    await finish();
    assert.equal(await ev(() => state.sets.length), 23);
    assert.equal(await ev(() => Object.keys(state.songs).length), 218);
  }
  await c.setOffline(false);
  log("Practice PASS");
};
