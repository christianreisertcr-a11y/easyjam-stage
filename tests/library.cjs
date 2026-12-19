const assert = require("node:assert/strict"),
  fs = require("fs");
module.exports = async ({
  p,
  c,
  ev,
  click,
  wait,
  log,
  ready,
  tabs,
  engine,
}) => {
  const checks = await ev(async () => {
    const result = [];
    for (const labels of ["G", "BG", "eBG", "GDAE", "eBGDAE"]) {
      const cv = document.createElement("canvas");
      cv.width = 520;
      cv.height = 230;
      const g = cv.getContext("2d");
      g.fillStyle = "white";
      g.fillRect(0, 0, 520, 230);
      g.fillStyle = "black";
      g.font = "22px monospace";
      for (const [i, t] of [...labels].entries())
        g.fillText(t + "|---9-10-12--5---|", 12, 29 + i * 30);
      result.push(
        (await TabReader.scan(cv))
          .split("\n")
          .map((t) => t[0])
          .join(""),
      );
    }
    return result;
  });
  assert.deepEqual(checks, ["G", "BG", "eBG", "GDAE", "eBGDAE"]);
  const files = process.env.STAGE_FULL
    ? fs.readdirSync(tabs, { recursive: true }).filter((f) => /\.pdf$/i.test(f))
    : ["Set 1 Tabs (final).pdf", "alt/Set 1 Tabs.pdf", "Set 1 TabsTesz.pdf"];
  const load = () =>
    p.setInputFiles(
      "#tabpack",
      files.map((f) => ({
        name: f.split("/").pop(),
        mimeType: "application/pdf",
        buffer: fs.readFileSync(tabs + f),
      })),
    );
  await load();
  async function review() {
    await p.waitForSelector("#review33 h2", { timeout: 120000 });
    if (await p.locator(".tabQueue").count()) {
      await p.getByText("Alle übrigen überspringen").click();
      await click("#review33 .actions button");
    }
    await wait(() => !!document.querySelector(".compare42") || !busy);
  }
  await review();
  const names = await p.locator(".compare42 h3").allTextContents();
  log("Possible duplicates", names);
  assert.ok(names.some((t) => /gehört/i.test(t)));
  if (process.env.STAGE_PROOFS)
    await p.screenshot({
      path: process.env.STAGE_PROOFS + "/" + engine + "-compare.png",
    });
  await click(".importBody > .pick input");
  await click("#review33 .actions button");
  await wait(() => !busy);
  await click("#review33 button");
  const count = () =>
    ev(() =>
      state.sets[0].ids
        .filter((k) => /Cordula|gehört/i.test(state.songs[k].name))
        .map((k) => blocksFor(k).length),
    );
  log("after", await count());
  assert.deepEqual(await count(), [1, 1]);
  if (process.env.STAGE_FULL) return;
  await ev(async () => {
    const k = state.sets[0].ids[0];
    state.notes[k] = "personal";
    const set = { id: "playlist", name: "Gig", ids: [] };
    state.sets.push(set);
    sid = set.id;
    idx = 0;
    render();
    view("setview");
    await persist();
  });
  const add = async () => {
    await click("#addExisting");
    await p.fill("#libraryFind", "cordula grun");
    await click(".libResults input");
    await click("#review33 .actions button");
    await wait(() => !busy);
    assert.deepEqual(
      await ev(() => [
        current().ids.length,
        state.notes[key()],
        blocksFor(key()).length,
      ]),
      [1, "personal", 1],
    );
  };
  await add();
  await click("#list li button:last-child");
  await ev(() => queue);
  assert.deepEqual(
    await ev(() => [current().ids.length, Object.keys(state.songs).length]),
    [0, 216],
  );
  await add();
  await ev(() => view("home"));
  await click("#settings summary");
  await click("#resetApp");
  await click("#review33 .actions button");
  await wait(() => !busy);
  assert.equal(await ev(() => Object.keys(state.songs).length), 216);
  await c.setOffline(true);
  await click("#resetApp");
  const dl = p.waitForEvent("download");
  await click("#review33 button");
  const backup = fs.readFileSync(await (await dl).path());
  assert.match(backup.toString(), /personal/);
  await Promise.all([p.waitForEvent("load"), click("#review33 .danger42")]);
  await ready();
  assert.deepEqual(
    await ev(async () => [
      state.sets.length,
      Object.keys(state.songs).length,
      !!(await loadRecord("previous")),
      $("recover").disabled,
    ]),
    [0, 0, false, true],
  );
  await p.setInputFiles("#restore", {
    name: "backup.json",
    mimeType: "application/json",
    buffer: backup,
  });
  await wait(() => !busy && state.sets.length === 23);
  assert.deepEqual(await count(), [1, 1]);
  log("OCR, duplicates, library, offline reset and restore PASS");
};
