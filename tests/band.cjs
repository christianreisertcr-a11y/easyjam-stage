const assert = require("node:assert/strict"),
  fs = require("node:fs");
module.exports = async ({ p, c, ev, wait, click, ready, log }) => {
  const result = await ev(async () => {
    const text = "Dm B B C FA\nDas ist ein Text\n".repeat(55);
    const a = {
      name: "1 Test",
      ext: "txt",
      text,
      data: "data:text/plain;base64," + btoa(text),
    };
    state.sets = [
      { id: "s", ids: ["a"], name: "Set 1" },
      { id: "z", ids: ["b", "c"], name: "Lokal" },
    ];
    state.songs = {
      a,
      b: { ...a, name: "05 Test" },
      c: { ...a, name: "Test (Akustik)" },
    };
    sid = "s";
    idx = 0;
    validate(state);
    Object.assign(state.tempos[a.tempoId], {
      bpm: 113,
      live: 117,
      meter: "3/4",
      status: "manual",
      parts: [{ name: "Solo", bpm: 91 }],
    });
    state.notes.a = "privateNote";
    state.zoom.a = 1.5;
    pageFor("a").ink.push({
      color: "#abcd12",
      points: [
        [5, 1],
        [10, 100],
      ],
    });
    const file = (n, t) => new File([t], n, { type: "text/plain" });
    const tabs = [
      file("Test.txt", "G|----5---|"),
      file("Test Tabs.txt", "G|----5---|\r\n"),
    ];
    await tabBulk(tabs, true);
    const shared = ensureBlocks("a") === ensureBlocks("b");
    ensureBlocks("b")[0].text = "privateEdit";
    await tabBulk(tabs, true);
    const split = [
      "Dm B B C FA",
      "AmG",
      "DmGC",
      "CGAmF",
      "Am Abend",
      "C/G",
    ].map((l) =>
      Player.parse(l)
        .tokens.map((t) => t.token)
        .join(" "),
    );
    render();
    await persist();
    return [shared, blocksFor("a").length, blocksFor("c").length, split];
  });
  assert.deepEqual(result, [
    true,
    1,
    0,
    ["Dm B B C F A", "Am G", "Dm G C", "C G Am F", "", "C/G"],
  ]);
  const dl = p.waitForEvent("download");
  await click("#shareBand");
  const d = await dl;
  assert.match(
    d.suggestedFilename(),
    /^EasyJam-Import_\d{4}-\d\d-\d\d_\d\d-\d\d-\d\d-\d{3}Z\.json$/,
  );
  const raw = fs.readFileSync(await d.path(), "utf8"),
    x = JSON.parse(raw);
  assert.ok(
    !/privateNote|privateEdit|abcd12|tabOwner|zoom|blocks|notes|metroPrefs/.test(
      raw,
    ),
  );
  assert.equal(x.sets.length, 2);
  const older = structuredClone(x);
  older.createdAt = "2023-02-01T10:00:00.000Z";
  const item = x.sets[0].songs[0];
  item.name = "03 Test";
  item.data =
    "data:text/plain;base64," +
    Buffer.from("aktuell BPM 133").toString("base64");
  Object.assign(item.tempo, { bpm: 143, live: 145 });
  x.sets[1].songs[0].tempo = item.tempo;
  const load = async (...files) =>
    p.setInputFiles(
      "#bandFile",
      files.map((f, i) => ({
        name: i + ".json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(f)),
      })),
    );
  const finish = async () => {
    await click("#review33 .actions button");
    await wait(() => !busy);
    await click("#review33 button");
  };
  await load(x, older);
  assert.match(await p.innerText(".importBody"), /0.json/);
  const boxes = p.locator(".pick input");
  assert.equal(await boxes.nth(1).isChecked(), false);
  await finish();
  const status = () =>
    ev(() => [
      state.songs.a.text,
      state.notes.a,
      state.pages.a.ink.length,
      state.zoom.a,
      blocksFor("a")[0].text,
      state.tempos[state.songs.a.tempoId].live,
      current().ids.length,
    ]);
  const expected = [
    "aktuell BPM 133",
    "privateNote",
    1,
    1.5,
    "privateEdit",
    117,
    1,
  ];
  assert.deepEqual(await status(), expected);
  await load(older);
  assert.match(await p.innerText(".warn"), /älterer Export/);
  await click("#review33 .actions button:last-child");
  await wait(() => !busy);
  assert.deepEqual(await status(), expected);
  item.data = older.sets[0].songs[0].data;
  await load(x);
  await boxes.nth(0).uncheck();
  await boxes.nth(1).check();
  await finish();
  expected[5] = 145;
  assert.deepEqual(await status(), expected);
  await click("#settings summary");
  await click("#allNotes");
  const pdf = p.waitForEvent("download");
  await click("#pdfPanel a");
  const doc = await pdf;
  assert.equal(doc.suggestedFilename(), "EasyJam-Notizen.pdf");
  assert.equal(
    fs
      .readFileSync(await doc.path())
      .subarray(0, 4)
      .toString(),
    "%PDF",
  );
  await click("#pdfPanel button");
  await c.setOffline(true);
  await p.reload();
  await ready();
  assert.deepEqual(await status(), expected);
  const bad = structuredClone(x);
  bad.sets[1].songs[1].data = "bad";
  await load(bad);
  await click("#review33 .actions button");
  await wait(() => !busy);
  assert.deepEqual(await status(), expected);
  await ev(() => {
    view("home");
    $("settings").open = false;
  });
  await p.setInputFiles(
    "#tabpack",
    ["A", "B", "C", "D"].map((t, i) => ({
      name: "Unknown" + t + ".txt",
      mimeType: "text/plain",
      buffer: Buffer.from(i === 1 ? "part0" : "part" + i),
    })),
  );
  await click(".mapRow input");
  await p.locator(".mapRow input").nth(1).click();
  await p.locator(".batch select").selectOption("a");
  await click(".batch button");
  await click(".batch button:last-child");
  await finish();
  assert.equal(await ev(() => blocksFor("a").length), 2);
  log(
    "Band roundtrip, permissions, rollback, notes PDF, shared tabs, batch PASS",
  );
};
