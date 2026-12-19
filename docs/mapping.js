// Match only within the selected set or an unambiguous numbered source set.
function titleKey(t) {
  return Tempo.clean(
    norm(
      t
        .replace(
          /\s*\((?:[^()]*(?:solo|lead|chorus|steht in chords)[^()]*|[ +-]+\d+)\)\s*$/i,
          "",
        )
        .replace(/[_]+/g, " ")
        .replace(/^\s*(?:guitar\s*)?tabs?[\s:.-]+/i, "")
        .replace(/(?:\s*[-–(]?\s+(?:guitar\s*)?tabs?\)?|\s*\(tabs?\))$/i, "")
        .replace(/^99\s+luftballons/i, "ninetynine Luftballons"),
    ),
  );
}
function similarity(a, b) {
  if (!a || !b) return 0;
  if (a === b) return 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 0; i < a.length; i++) {
    const row = [i + 1];
    for (let j = 0; j < b.length; j++)
      row.push(
        Math.min(row[j] + 1, prev[j + 1] + 1, prev[j] + Number(a[i] !== b[j])),
      );
    prev = row;
  }
  return 1 - prev[b.length] / Math.max(a.length, b.length);
}
function suggest(title, keys) {
  const target = titleKey(title);
  const ranked = [...new Set(keys.map(tabKey))]
    .map((k) => ({
      k,
      score: similarity(target, titleKey(state.songs[k].name)),
    }))
    .sort((a, b) => b.score - a.score);
  if (
    !ranked.length ||
    ranked[0].score < 0.62 ||
    ranked[0].score === ranked[1]?.score
  )
    return {};
  return { k: ranked[0].k, exact: ranked[0].score === 1 };
}
async function pdfPages(bytes, handle) {
  const lib = await import("./pdf.mjs");
  lib.GlobalWorkerOptions.workerSrc = new URL(
    "./pdf.worker.mjs",
    location.href,
  ).href;
  const job = lib.getDocument({ data: bytes });
  try {
    const doc = await job.promise;
    for (let i = 1; i <= doc.numPages; i++) {
      const p = await doc.getPage(i),
        vp = p.getViewport({
          scale: Math.min(2, 1750 / p.getViewport({ scale: 1 }).width),
        }),
        c = document.createElement("canvas");
      c.width = vp.width;
      c.height = vp.height;
      try {
        await p.render({ canvasContext: c.getContext("2d"), viewport: vp })
          .promise;
        await handle(c, p, vp, i);
      } finally {
        p.cleanup();
        c.width = c.height = 0;
      }
    }
  } finally {
    await job.destroy();
  }
}
function cropBlock(canvas, top, end) {
  const c = document.createElement("canvas");
  c.width = canvas.width;
  c.height = end - top;
  c.getContext("2d").drawImage(
    canvas,
    0,
    top,
    c.width,
    c.height,
    0,
    0,
    c.width,
    c.height,
  );
  const src = c.toDataURL();
  c.width = c.height = 0;
  return { type: "image", src, width: 100, title: "" };
}
async function sections(f, sets) {
  const setNumber = (
    f.webkitRelativePath
      ?.split("/")
      .reverse()
      .find((p) => /^set\s*\d+/i.test(p)) || f.name
  ).match(/^set\s*0*(\d+)\b/i)?.[1];
  const scoped = setNumber
    ? sets.filter(
        (s) => s.name.match(/^(?:set\s*)?0*(\d+)\b/i)?.[1] === setNumber,
      )
    : [];
  const keys = [
    ...new Set((scoped.length === 1 ? scoped : sets).flatMap((s) => s.ids)),
  ];
  const base = f.name.replace(/\.[^.]+$/, ""),
    ext = f.name.split(".").pop().toLowerCase();
  let rows = [],
    active = { title: base, ...suggest(base, keys) };
  if (ext === "pdf") {
    await pdfPages(await f.arrayBuffer(), async (c, p, vp, i) => {
      const lines = pdfLines((await p.getTextContent()).items);
      const heads = [];
      for (const l of lines) {
        const title = l.str.replace(/^(\d)\s+(\d)(?=\s*[-–—.])/, "$1$2");
        if (
          l.height < 10 ||
          (!/^\d{1,3}\s*[-–—.:)]\s*[^\d\s-]/.test(title) &&
            !(l.height >= 13 && title.length > 5 && suggest(title, keys).exact))
        )
          continue;
        const y = Math.max(
          0,
          Math.floor(
            vp.convertToViewportPoint(l.x, l.y)[1] - l.height * vp.scale - 6,
          ),
        );
        if (y < c.height) heads.push({ y, title, ...suggest(title, keys) });
      }
      heads.sort((a, b) => a.y - b.y);
      let top = 0;
      const cut = (end) => {
        if (end - top < 3) return;
        rows.push({
          ...active,
          source: f.name + " · S. " + i,
          b: cropBlock(c, top, end),
        });
      };
      for (const h of heads) {
        if (h.y - top > 100 || top > 0) {
          const pixels = c
            .getContext("2d")
            .getImageData(0, top, c.width, h.y - top).data;
          if (pixels.some((x, j) => j % 4 !== 3 && x < 210)) cut(h.y);
        }
        active = h;
        top = h.y;
      }
      cut(c.height);
    });
  } else if (supported.test(f.name)) {
    const b = ["txt", "rtf"].includes(ext)
      ? {
          type: "tab",
          text:
            ext === "rtf" ? rtf(await f.text()).textContent : await f.text(),
          title: "",
        }
      : { type: "image", src: await read(f), width: 100, title: "" };
    if (b.text) {
      const heading = b.text
        .trim()
        .split(/\r?\n/)[0]
        .replace(/^(?:titel|title|song)\s*[:=]\s*/i, "");
      const hint = suggest(heading, keys);
      if (hint.exact) {
        if (active.exact && active.k !== hint.k) active.exact = false;
        else active = { title: heading, ...hint };
      }
    }
    rows.push({ ...active, b, source: f.name });
  }
  return rows;
}

function tabKey(k) {
  return state.songs[k]?.tabOwner || k;
}
// Only share a single collection when identity AND original song content agree.
function linkTabs(x) {
  const groups = new Map();
  for (const k of new Set(x.sets.flatMap((s) => s.ids))) {
    const s = x.songs[k];
    const same = (t) =>
      t &&
      t.tempoId === s.tempoId &&
      s.ext === t.ext &&
      (s.text?.trim() ? s.text.trim() === t.text?.trim() : s.data === t.data);
    if (s.tabOwner) {
      const o = s.tabOwner;
      requireValid(
        typeof o === "string" &&
          Object.hasOwn(x.songs, o) &&
          !x.songs[o].tabOwner,
        "Tab-Verknüpfung",
      );
      if (
        !same(x.songs[o]) ||
        s.tabSeparate ||
        x.blocks?.[k]?.length ||
        x.tabs?.[k]
      ) {
        if (!x.blocks?.[k]?.length && !x.tabs?.[k]) {
          if (x.blocks?.[o]) x.blocks[k] = structuredClone(x.blocks[o]);
          if (x.tabs?.[o]) x.tabs[k] = structuredClone(x.tabs[o]);
        }
        delete s.tabOwner;
      }
    }
    if (s.tabSeparate) continue;
    if (!groups.has(s.tempoId)) groups.set(s.tempoId, []);
    const options = groups.get(s.tempoId);
    let group = options.find((g) => same(x.songs[g[0]]));
    if (!group) options.push((group = []));
    group.push(k);
  }
  for (const options of groups.values())
    for (const group of options) {
      const populated = group.filter(
        (k) => x.blocks?.[k]?.length || x.tabs?.[k],
      );
      if (populated.length > 1) continue;
      const master = populated[0] || group.find((k) => !x.songs[k].tabOwner);
      if (!master || x.songs[master].tabOwner) continue;
      for (const k of group)
        if (k !== master && !x.songs[k].tabOwner) x.songs[k].tabOwner = master;
    }
}
function linkControl(v, k) {
  const owner = tabKey(k),
    members = Object.keys(state.songs).filter((t) => tabKey(t) === owner);
  if (members.length < 2) return;
  btn33(
    v,
    "Gemeinsame Tabs · " + members.length + " Vorkommen · eigene Kopie anlegen",
    () => {
      const next = members.find((t) => t !== k);
      const dest = k === owner ? next : k;
      state.blocks[dest] = structuredClone(ensureBlocks(owner));
      delete state.songs[dest].tabOwner;
      if (owner === k)
        for (const t of members)
          if (t !== k && t !== next) state.songs[t].tabOwner = next;
      state.songs[k].tabSeparate = true;
      updateBlocks();
      showEditor();
    },
  );
}
function assign(rows, sets) {
  return new Promise((resolve) => {
    const p = importPanel("Tabs zuordnen");
    p.classList.add("tabQueue");
    const names = new Map();
    for (const set of sets)
      for (const k of set.ids) {
        const key = tabKey(k);
        names.set(
          key,
          names.has(key)
            ? names.get(key) + " / " + set.name
            : set.name + " · " + state.songs[k].name,
        );
      }
    const lead = node(p, "p", "", "lead"),
      controls = node(p, "div", null, "batch");
    const find = node(controls, "input");
    find.type = "search";
    find.placeholder = "Song oder Set suchen";
    const target = node(controls, "select");
    function search() {
      target.replaceChildren(new Option("Ziel auswählen …", ""));
      const terms = canonical(find.value).split(/\s+/);
      for (const [k, name] of names)
        if (terms.every((t) => canonical(name).includes(t)))
          target.add(new Option(name, k));
    }
    find.oninput = () => {
      search();
      refresh();
    };
    search();
    const pending = node(p, "div"),
      done = fold(p, "Zugeordnet"),
      skipped = fold(p, "Übersprungen");
    const selected = new Set();
    const set = (items, k) => {
      for (const r of items) {
        r.k = k;
        r.checked = true;
      }
      selected.clear();
      draw();
    };
    const apply = btn33(controls, "Auswahl zuweisen", () =>
      set(selected, target.value),
    );
    const skip = btn33(controls, "Auswahl überspringen", () =>
      set(selected, null),
    );
    const rest = btn33(controls, "Alle übrigen überspringen", () =>
      set(
        rows.filter((r) => !r.checked),
        null,
      ),
    );
    const bar = node(p, "div", null, "actions");
    const ok = btn33(bar, "Zuordnung übernehmen", () =>
      closeImport(p, resolve, true),
    );
    btn33(bar, "Abbrechen", () => closeImport(p, resolve, false));
    function refresh() {
      lead.textContent = lead.textContent.replace(
        /\d+ ausgewählt$/,
        selected.size + " ausgewählt",
      );
      apply.disabled = !target.value || !selected.size;
      skip.disabled = !selected.size;
    }
    target.onchange = refresh;
    for (const r of rows) {
      r.checked = !!r.exact;
      r.hint = r.k;
    }
    function draw() {
      pending.replaceChildren();
      for (const d of [done, skipped]) d.replaceChildren(d.firstChild);
      let open = 0,
        count = 0;
      for (const r of rows) {
        const parent = !r.checked ? pending : r.k ? done : skipped;
        if (!r.checked) open++;
        else if (r.k) count++;
        const d = node(parent, "div", null, "mapRow");
        choose(d, r.title + " · " + r.source, selected.has(r), (v) => {
          if (v) selected.add(r);
          else selected.delete(r);
          refresh();
        });
        if (r.checked) node(d, "small", names.get(r.k) || "Übersprungen");
        else if (r.hint)
          btn33(d, "Vorschlag übernehmen · " + names.get(r.hint), () =>
            set([r], r.hint),
          );
        const preview = fold(d, "Vorschau");
        preview.ontoggle = () => {
          if (preview.open && preview.children.length === 1)
            drawBlocks(node(preview, "div", null, "preview"), [r.b]);
        };
      }
      lead.textContent =
        count +
        " zugeordnet · " +
        open +
        " zu prüfen · " +
        selected.size +
        " ausgewählt";
      done.firstChild.textContent = "Zugeordnet · " + count;
      skipped.firstChild.textContent =
        "Übersprungen · " + (rows.length - open - count);
      ok.disabled = !!open || !count;
      rest.disabled = !open;
      refresh();
    }
    draw();
  });
}
async function tabHash(b) {
  const data = b.src
    ? b.src.slice(b.src.indexOf(",") + 1)
    : (b.text || "")
        .replace(/\r\n?/g, "\n")
        .replace(/[ \t]+$/gm, "")
        .replace(/^\n+|\n+$/g, "");
  let input;
  if (b.type === "image") {
    const im = new Image();
    im.src = b.src;
    try {
      await im.decode();
      const w = im.naturalWidth,
        h = im.naturalHeight;
      if (w * h <= 8000000) {
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const ctx = c.getContext("2d");
        ctx.drawImage(im, 0, 0);
        const rgba = ctx.getImageData(0, 0, w, h).data;
        c.width = c.height = 0;
        // Ignore only completely white, trailing rows. Keep original image and ink coordinates.
        let j = rgba.length;
        while (
          j > 0 &&
          rgba[j - 1] === 255 &&
          rgba[j - 2] === 255 &&
          rgba[j - 3] === 255 &&
          rgba[j - 4] === 255
        )
          j -= 4;
        if (j) {
          const n = Math.ceil(j / (4 * w)) * 4 * w;
          input = new Uint8Array(n + 4);
          new DataView(input.buffer).setUint32(0, w);
          input.set(rgba.subarray(0, n), 4);
        }
      }
    } catch {
      /* fall back to original file bytes */
    }
  }
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    input || new TextEncoder().encode(b.type + ":" + data),
  );
  return Array.from(new Uint8Array(bytes), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}
async function tabBulk(fs, all, forced) {
  const sets = all ? state.sets : [current()].filter(Boolean);
  if (!sets.some((s) => s.ids.length)) throw Error("Zuerst Songs importieren.");
  const rows = [],
    lines = [];
  for (const [i, f] of fs.entries()) {
    $("busy").textContent =
      "Tabs lesen · " + (i + 1) + " / " + fs.length + " · " + f.name;
    try {
      rows.push(...(await sections(f, sets)));
    } finally {
      $("busy").textContent = "Bitte warten …";
    }
  }
  if (!rows.length) throw Error("Keine unterstützten Tabs gefunden.");
  if (forced)
    for (const r of rows) {
      r.k = tabKey(forced);
      r.exact = true;
    }
  if (rows.some((r) => !r.exact) && !(await assign(rows, sets)))
    throw cancelled;
  const seen = new Map();
  let duplicates = 0,
    added = 0;
  for (const { k, b } of rows) {
    if (!k) continue;
    const blocks = ensureBlocks(k);
    if (!seen.has(k)) {
      const hashes = new Set();
      for (const old of blocks) {
        hashes.add(await tabHash(old));
        if (old.importHash) hashes.add(old.importHash);
      }
      seen.set(k, hashes);
    }
    const hashes = seen.get(k),
      hash = await tabHash(b);
    if (hashes.has(hash)) {
      duplicates++;
      continue;
    }
    hashes.add(hash);
    b.importHash = hash;
    blocks.push(b);
    added++;
    lines.push(state.songs[k].name + " · ergänzt");
  }
  return [
    added +
      " ergänzt · " +
      duplicates +
      " doppelt · " +
      rows.filter((r) => !r.k).length +
      " übersprungen",
    ...lines,
  ];
}
function cleanTabs() {
  exclusive(async () => {
    const remove = new Set(),
      details = [];
    for (const k of new Set(state.sets.flatMap((s) => s.ids).map(tabKey))) {
      const seen = new Set();
      for (const b of blocksFor(k)) {
        if (b.type === "text" || b.ink?.length || b.title || b.gridCells)
          continue;
        const hash = (await tabHash(b)) + ":" + (b.width || 100);
        if (seen.has(hash)) {
          remove.add(b);
          details.push(state.songs[k].name + " · " + b.type);
        }
        seen.add(hash);
      }
    }
    if (!remove.size)
      return {
        title: "Tabs geprüft",
        lines: ["Keine sicheren Duplikate gefunden."],
      };
    if (
      !(await review(
        "Doppelte Tabs",
        [
          remove.size +
            " identische Abschnitte entfernen? Beschriftete und markierte Blöcke bleiben erhalten.",
          ...details,
        ],
        [],
        "Duplikate entfernen",
      ))
    )
      throw cancelled;
    for (const [k, blocks] of Object.entries(state.blocks))
      state.blocks[k] = blocks.filter((b) => !remove.has(b));
    return { title: "Bereinigt", lines: [remove.size + " Duplikate entfernt"] };
  });
}
