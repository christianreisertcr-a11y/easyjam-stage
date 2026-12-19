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
  c.height = end - top + 16;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(canvas, 0, top, c.width, end - top, 0, 8, c.width, end - top);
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
      const heads = [],
        references = [];
      // Split on the white row above the actual heading instead of the font box.
      const ctx = c.getContext("2d", { willReadFrequently: true });
      const rgba = ctx.getImageData(0, 0, c.width, c.height).data;
      const ink = new Uint8Array(c.height);
      for (let y = 0; y < c.height; y++) {
        for (let j = y * c.width * 4, end = j + c.width * 4; j < end; j += 4) {
          if (Math.min(rgba[j], rgba[j + 1], rgba[j + 2]) < 235) {
            ink[y] = 1;
            break;
          }
        }
      }
      function boundary(l) {
        const h = l.height * vp.scale,
          base = vp.convertToViewportPoint(l.x, l.y)[1];
        let y = Math.max(0, Math.floor(base - h * 0.82));
        while (y > 0 && ink[y]) y--;
        return y;
      }
      for (const l of lines) {
        const title = l.str.replace(/^(\d)\s+(\d)(?=\s*[-–—.])/, "$1$2");
        if (
          /^\s*\(\s*\d/.test(title) &&
          (title.match(/\d+\s*[-–—.]\s*[^\s\d-]/g) || []).length >= 2
        ) {
          references.push({
            start: boundary(l),
            end: Math.ceil(
              vp.convertToViewportPoint(l.x, l.y)[1] +
                l.height * vp.scale * 0.35,
            ),
          });
          continue;
        }
        if (
          l.height < 10 ||
          (!/^\d{1,3}\s*[-–—.:)]\s*[^\d\s-]/.test(title) &&
            !(l.height >= 13 && title.length > 5 && suggest(title, keys).exact))
        )
          continue;
        const y = boundary(l);
        if (y < c.height) heads.push({ y, title, ...suggest(title, keys) });
      }
      heads.sort((a, b) => a.y - b.y);
      let top = 0;
      const cut = (end) => {
        for (const ref of references
          .slice()
          .sort((a, b) => b.start - a.start)) {
          if (
            ref.start > top &&
            ref.start < end &&
            !ink.subarray(ref.end, end).some(Boolean)
          )
            end = ref.start;
        }
        while (top < end && !ink[top]) top++;
        while (end > top && !ink[end - 1]) end--;
        if (end - top < 3) return;
        const printed = lines.filter((l) => {
          const y = vp.convertToViewportPoint(l.x, l.y)[1];
          return y >= top && y <= end + l.height * vp.scale * 0.35;
        });
        if (
          printed.length === 1 &&
          end - top < printed[0].height * vp.scale * 1.5
        ) {
          const text = printed[0].str;
          if (
            /^set\s+\d+$/i.test(text) ||
            text === active.title ||
            /^\d{1,3}\s*[-–—.:)]\s*[^\d\s-]/.test(text)
          )
            return;
        }
        rows.push({
          ...active,
          source: f.name + " · S. " + i,
          b: cropBlock(c, top, end),
        });
      };
      for (const h of heads) {
        if (h.y > top && (h.y - top > 100 || top > 0)) {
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
async function tabHash(b, profiles) {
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
        // Exact comparison keeps all nonwhite pixels, independent of blank margins.
        let left = w,
          right = -1,
          top = h,
          bottom = -1;
        const bands = [];
        for (let y = 0; y < h; y++) {
          let band;
          for (let x = 0; x < w; x++) {
            const j = (y * w + x) * 4;
            if (
              rgba[j] === 255 &&
              rgba[j + 1] === 255 &&
              rgba[j + 2] === 255 &&
              rgba[j + 3] === 255
            )
              continue;
            left = Math.min(x, left);
            right = Math.max(x, right);
            top = Math.min(top, y);
            bottom = y;
            const darkness =
              ((255 - Math.min(rgba[j], rgba[j + 1], rgba[j + 2])) *
                rgba[j + 3]) /
              255;
            if (!profiles || darkness < 35) continue;
            if (!band) {
              band = bands.at(-1);
              if (!band || y > band.end + 2) {
                band = { start: y, end: y, bins: new Float32Array(48) };
                bands.push(band);
              }
              band.end = y;
            }
            band.bins[Math.floor((x * 48) / w)] += darkness;
          }
        }
        if (profiles)
          profiles.set(b, bands.filter((a) => a.end > a.start).slice(0, 90));
        if (right >= left) {
          const stride = (right - left + 1) * 4;
          input = new Uint8Array(4 + stride * (bottom - top + 1));
          new DataView(input.buffer).setUint32(0, right - left + 1);
          for (let y = top; y <= bottom; y++) {
            const j = (w * y + left) * 4;
            input.set(rgba.subarray(j, j + stride), 4 + (y - top) * stride);
          }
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
  const profiles = new Map(),
    sources = new Map();
  const seen = new Map();
  let duplicates = 0,
    added = 0;
  for (const { k, b, source } of rows) {
    if (!k) continue;
    const blocks = ensureBlocks(k);
    if (!seen.has(k)) {
      const hashes = new Set();
      for (const old of blocks) {
        hashes.add(await tabHash(old, profiles));
        if (old.importHash) hashes.add(old.importHash);
      }
      seen.set(k, hashes);
    }
    const hashes = seen.get(k),
      hash = await tabHash(b, profiles);
    if (hashes.has(hash)) {
      duplicates++;
      continue;
    }
    hashes.add(hash);
    b.importHash = hash;
    sources.set(b, source);
    blocks.push(b);
    added++;
    lines.push(state.songs[k].name + " · ergänzt");
  }
  const removed = await reviewSimilar(seen.keys(), profiles, sources);
  for (const b of removed) if (sources.has(b)) added--;
  return [
    removed.size +
      " nach Vergleich entfernt · " +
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
    const profiles = new Map();
    const remove = new Set(),
      details = [];
    for (const k of new Set(state.sets.flatMap((s) => s.ids).map(tabKey))) {
      const seen = new Set();
      for (const b of blocksFor(k)) {
        if (b.type === "text" || b.ink?.length || b.title || b.gridCells)
          continue;
        const hash = (await tabHash(b, profiles)) + ":" + (b.width || 100);
        if (seen.has(hash)) {
          remove.add(b);
          details.push(state.songs[k].name + " · " + b.type);
        }
        seen.add(hash);
      }
    }
    const similar = await reviewSimilar(
      new Set(state.sets.flatMap((s) => s.ids).map(tabKey)),
      profiles,
      null,
      remove,
    );
    if (!remove.size && similar.size)
      return {
        title: "Tabs geprüft",
        lines: [similar.size + " nach Vergleich entfernt"],
      };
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
    return {
      title: "Bereinigt",
      lines: [remove.size + similar.size + " Duplikate entfernt"],
    };
  });
}

// Compare the horizontal ink distribution of successive printed lines.
// This only nominates pairs for human review, never for automatic deletion.
function likelySame(a, b) {
  if (!a?.length || !b?.length) return false;
  if (a.length > b.length) return likelySame(b, a);
  if (a.length < 2 || a.length / b.length < 0.55) return false;
  const score = (r, s) => {
    const h = r.end - r.start + 1,
      g = s.end - s.start + 1;
    if (Math.min(h, g) / Math.max(h, g) < 0.55) return 0;
    let ab = 0,
      aa = 0,
      bb = 0;
    for (let j = 0; j < 48; j++) {
      const x = r.bins[j],
        y = s.bins[j];
      ab += x * y;
      aa += x * x;
      bb += y * y;
    }
    return ab / Math.sqrt(aa * bb || 1);
  };
  let dp = new Uint8Array(b.length + 1);
  for (const line of a) {
    const next = new Uint8Array(dp.length);
    for (let j = 0; j < b.length; j++)
      next[j + 1] = Math.max(
        next[j],
        dp[j + 1],
        dp[j] + Number(score(line, b[j]) > 0.935),
      );
    dp = next;
  }
  return dp[b.length] >= Math.max(2, Math.ceil(a.length * 0.63));
}
async function reviewSimilar(keys, profiles, sources, excluded = new Set()) {
  const groups = [],
    removed = new Set();
  for (const k of keys) {
    const clusters = [];
    for (const block of blocksFor(k)) {
      if (!profiles.get(block)?.length || excluded.has(block)) continue;
      const group = clusters.find((g) =>
        likelySame(profiles.get(g[0]), profiles.get(block)),
      );
      if (group) group.push(block);
      else clusters.push([block]);
    }
    for (const blocks of clusters)
      if (blocks.length > 1 && (!sources || blocks.some((b) => sources.has(b))))
        groups.push({ k, blocks });
  }
  if (!groups.length) return removed;
  const ok = await new Promise((resolve) => {
    const p = importPanel("Ähnliche Tabs vergleichen");
    node(
      p,
      "p",
      groups.length +
        " Gruppen · Markiere die Bilder, die du weglassen möchtest. Ohne Auswahl bleiben alle erhalten.",
      "lead",
    );
    if (sources) {
      for (const { blocks } of groups)
        blocks.sort((a, b) => {
          const rank = (x) =>
            !sources.has(x) ? 0 : /\bfinal\b/i.test(sources.get(x)) ? 1 : 2;
          return rank(a) - rank(b);
        });
    }
    const selectAll = [];
    choose(
      p,
      "Je Gruppe nur das erste Bild behalten" +
        (sources ? " · vorhandene Bilder bleiben geschützt" : ""),
      false,
      (on) => {
        for (const set of selectAll) set(on);
      },
    );
    const list = node(p, "div", null, "compare42");
    const bar = node(p, "div", null, "actions");
    const submit = btn33(bar, "Alle behalten", () =>
      closeImport(p, resolve, true),
    );
    btn33(bar, sources ? "Import abbrechen" : "Abbrechen", () =>
      closeImport(p, resolve, false),
    );
    for (const { k, blocks } of groups) {
      node(list, "h3", state.songs[k].name);
      const grid = node(list, "div", null, "pairs42"),
        boxes = [];
      function update() {
        const last = blocks.filter((b) => !removed.has(b)).length === 1;
        for (const box of boxes) box.disabled = last && !box.checked;
        submit.textContent = removed.size
          ? removed.size + " weglassen und speichern"
          : "Alle behalten";
      }
      selectAll.push((on) => {
        for (const box of boxes) {
          box.checked = on && box.item !== blocks[0];
          if (box.checked) removed.add(box.item);
          else removed.delete(box.item);
        }
        update();
      });
      for (const [i, b] of blocks.entries()) {
        const cell = node(grid, "div");
        node(cell, "small", sources?.get(b) || "Vorhanden · " + (i + 1));
        const im = node(cell, "img");
        im.loading = "lazy";
        im.alt = "Tab " + (i + 1);
        im.src = b.src;
        im.onclick = () => cell.classList.toggle("wide42");
        if (
          b.ink?.length ||
          b.title ||
          b.gridCells ||
          (sources && !sources.has(b))
        ) {
          node(cell, "small", "Bleibt erhalten");
        } else {
          const box = choose(cell, "Weglassen", false, (on) => {
            if (on) removed.add(b);
            else removed.delete(b);
            update();
          });
          box.item = b;
          boxes.push(box);
        }
      }
    }
  });
  if (!ok) throw cancelled;
  for (const { k } of groups)
    state.blocks[k] = state.blocks[k].filter((b) => !removed.has(b));
  return removed;
}
