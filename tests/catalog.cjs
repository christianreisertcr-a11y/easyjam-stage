const assert = require("node:assert/strict");
module.exports = async ({ p, ev, wait, click, log }) => {
  const csv = require("node:fs").readFileSync(process.env.STAGE_CSV, "utf8");
  const result = await ev((text) => {
    const rows = Catalog.parse(text),
      map = Catalog.index(rows),
      hits = new Set(),
      missing = [];
    for (const [k, s] of Object.entries(state.songs)) {
      const row = Catalog.match(Tempo.describe(s, k), map);
      if (!row) missing.push(s.name);
      else hits.add(row.title);
    }
    const test = structuredClone(state);
    test.bpmTable = rows;
    validate(test);
    const count = Object.values(test.songs).filter(
      (s) => test.tempos[s.tempoId].bpm,
    ).length;
    const song = Object.values(test.songs).find((s) =>
      s.name.includes("Locked out"),
    );
    const r = test.tempos[song.tempoId];
    const before = r.bpm;
    Object.assign(r, { bpm: 143, status: "manual", source: "Tap" });
    validate(test);
    let rejected = 0;
    for (const bad of [
      "Titel;BPM\nA;12",
      "Titel;BPM\nTest;170\nTest;180",
      "X;Y\nA;140",
    ])
      try {
        Catalog.parse(bad);
      } catch {
        rejected++;
      }
    return { hits: hits.size, missing, count, before, after: r.bpm, rejected };
  }, csv);
  log("CSV", result);
  assert.equal(result.hits, 164);
  assert.equal(result.count, 200);
  assert.equal(result.before, 144);
  assert.equal(result.after, 143);
  assert.equal(result.rejected, 3);
  await click("#tempoList");
  const select = p.waitForEvent("filechooser");
  await click("#tCsv");
  await (await select).setFiles(process.env.STAGE_CSV);
  await p.waitForSelector("#review33 .lead");
  assert.match(await p.innerText("#review33"), /152 von 152/);
  await click("#review33 .actions button");
  await wait(() => !busy);
  await click("#review33 button");
  if(process.env.STAGE_BAND&&p.context().browser().browserType().name()==="chromium"){await ev(()=>$("settings").open=true);const download=p.waitForEvent("download");await click("#shareBand");await (await download).saveAs(process.env.STAGE_BAND);await ev(()=>$("settings").open=false)}
  assert.equal(
    await ev(async () => (await loadRecord("state")).bpmTable.length),
    164,
  );
};
