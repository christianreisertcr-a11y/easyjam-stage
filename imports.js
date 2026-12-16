// Plan against a private working copy. Only exclusive() may commit the completed plan.
const supported = /\.(txt|rtf|pdf|png|jpe?g)$/i;
const ignored = (f) => /^(?:~\$|\.|desktop\.ini$|thumbs\.db$)/i.test(f.name);
const canonical = (s) => s.normalize("NFC").toLowerCase();
function source(f, mode) {
  const [root, ...parts] = f.webkitRelativePath.split("/");
  if (!root || !parts.length)
    throw Error("Keine Ordnerpfade verfügbar. Bitte Einzeldateien auswählen.");
  parts.pop();
  if (mode === "single") return { name: root, path: root };
  const set = /^set\s*\d+\b/i.test(parts[0] || "");
  const name = set ? parts[0] : ["Sonstiges", ...parts].join(" / ");
  return { name, path: [root, ...(set ? [parts[0]] : parts)].join("/") };
}
function review(title, lines, options = []) {
  return new Promise((resolve) => {
    const p = panel33(title),
      bar = document.createElement("div");
    bar.className = "actions";
    p.append(bar);
    function done(v) {
      p.remove();
      resolve(v);
    }
    btn33(
      bar,
      title === "Listen-PDFs auswählen"
        ? "Weiter zur Prüfung"
        : "Änderungen speichern",
      () => done(true),
    );
    btn33(bar, "Abbrechen", () => done(false));
    for (const [text, change, checked] of options) {
      const label = document.createElement("label"),
        box = document.createElement("input");
      box.type = "checkbox";
      box.checked = checked;
      box.onchange = () => change(box.checked);
      label.style.display = "block";
      label.append(box, " " + text);
      p.append(label);
    }
    for (const line of lines) {
      const d = document.createElement("p");
      d.textContent = line;
      p.append(d);
    }
  });
}
async function songImport(list, mode) {
  const lines = [],
    groups = new Map(),
    options = [],
    skipped = [],
    known = new Set();
  let same = 0,
    changed = 0,
    acceptAll = false,
    sort = false;
  let filtered = list.filter((f) => {
    if (ignored(f) || !supported.test(f.name)) {
      skipped.push(f.name + " – temporär oder nicht unterstützt");
      return false;
    }
    return true;
  });
  const lists = filtered.filter(
    (f) => /\.pdf$/i.test(f.name) && /(?:set|song)[ _-]*list/i.test(f.name),
  );
  if (lists.length) {
    const keep = new Set();
    if (
      !(await review(
        "Listen-PDFs auswählen",
        [
          "Nur markierte Listen werden als Songs importiert. Danach folgt die Gesamtvorschau.",
        ],
        lists.map((f) => [
          f.name,
          (on) => (on ? keep.add(f) : keep.delete(f)),
          false,
        ]),
      ))
    )
      throw cancelled;
    filtered = filtered.filter((f) => {
      if (!lists.includes(f) || keep.has(f)) return true;
      skipped.push(f.name + " – Liste");
      return false;
    });
  }
  if (mode === "files" && !current()) {
    const name = prompt("Name des neuen Sets");
    if (!name) throw cancelled;
    sid = crypto.randomUUID();
    state.sets.push({ id: sid, name, ids: [] });
  }
  for (const f of filtered) {
    const src =
      mode === "files" ? { name: current().name, path: "" } : source(f, mode);
    const id = canonical(src.path);
    if (!groups.has(id)) groups.set(id, { ...src, items: [] });
    groups.get(id).items.push(f);
  }
  const plans = [];
  for (const { name, path, items } of groups.values()) {
    let candidates =
      mode === "files"
        ? [current()]
        : state.sets.filter((s) =>
            s.sourcePath
              ? canonical(s.sourcePath) === canonical(path) &&
                (!s.sourceMode ||
                  s.sourceMode === (mode === "single" ? "single" : "main"))
              : canonical(s.sourceFolder || s.name) === canonical(name),
          );
    if (!candidates.length && mode === "all" && path.includes("/")) {
      // Folders selected individually have no parent path in the File API.
      candidates = state.sets.filter(
        (s) =>
          s.sourceMode === "single" &&
          canonical(s.sourcePath) === canonical(path.split("/").at(-1)),
      );
    }
    if (candidates.length > 1 || candidates.some((s) => known.has(s.id)))
      throw Error("Mehrdeutige Set-Zuordnung für " + name);
    let set = candidates[0];
    if (!set) {
      if (mode === "all") {
        skipped.push(
          path + " – kein verknüpftes Set (" + items.length + " Dateien)",
        );
        continue;
      }
      set = { id: crypto.randomUUID(), name, sourceFolder: name, ids: [] };
      state.sets.push(set);
      lines.push("Neues Set · " + name);
    }
    if (mode !== "files" && !(mode === "all" && set.sourceMode === "single")) {
      set.sourcePath = path;
      set.sourceMode = mode === "single" ? "single" : "main";
    }
    known.add(set.id);
    const incoming = new Set(),
      added = [];
    for (const f of items) {
      const title = f.name.replace(/\.[^.]+$/, ""),
        ext = f.name.split(".").pop().toLowerCase();
      const matches = set.ids.filter(
        (k) => norm(state.songs[k].name) === norm(title),
      );
      const exact = matches.filter(
        (k) => canonical(state.songs[k].name) === canonical(title),
      );
      let k =
        exact.length === 1
          ? exact[0]
          : matches.length === 1
            ? matches[0]
            : null;
      if (!k && matches.length) {
        skipped.push(name + " · " + title + " – mehrdeutig");
        continue;
      }
      if (k && incoming.has(k)) {
        skipped.push(name + " · " + title + " – weitere gleichnamige Datei");
        continue;
      }
      k ??= set.id + ":" + crypto.randomUUID();
      incoming.add(k);
      const old = state.songs[k],
        data = await read(f);
      if (old && old.data === data && old.name === title) {
        same++;
        continue;
      }
      const next = {
        ...old,
        name: title,
        ext,
        data,
        text: /^(txt|rtf)$/.test(ext) ? await f.text() : null,
      };
      if (old && !acceptAll) {
        const choice = await compare33(
          set.name + " · " + title,
          old,
          next,
          songPreview,
        );
        if (choice === "cancel") throw cancelled;
        if (choice === "no") {
          lines.push(set.name + " · " + title + " – beibehalten");
          continue;
        }
        acceptAll = choice === "all";
      }
if(!old)added.push(k);
      state.songs[k] = next;
      changed++;
      lines.push(
        set.name + " · " + title + (old ? " – aktualisiert" : " – neu"),
      );
    }
    if (mode !== "files")
      for (const k of set.ids)
        if (!incoming.has(k))
          lines.push(
            set.name +
              " · " +
              state.songs[k].name +
              " – fehlt, bleibt erhalten",
          );
    const order = (a, b) =>
      (num(state.songs[a].name) ?? Infinity) -
        (num(state.songs[b].name) ?? Infinity) ||
      state.songs[a].name.localeCompare(state.songs[b].name, "de", {
        numeric: true,
      });
    set.ids.push(...added.sort(order));
    plans.push(() => set.ids.sort(order));
  }
  if (mode === "all")
    for (const s of state.sets)
      if (!known.has(s.id))
        skipped.push(s.name + " – keine passende Quelle, unverändert");
  if (mode !== "files" && mode !== "all")
    state.sets.sort((a, b) =>
      a.name.localeCompare(b.name, "de", { numeric: true }),
    );
  const summary = [
    known.size +
      " Sets geprüft · " +
      same +
      " Songs unverändert · " +
      changed +
      " neu oder geändert",
    ...skipped,
    ...lines,
  ];
  if (!known.size) {
    report33("Keine passende Quelle", summary);
    return;
  }
  options.push([
    "Bestehende Reihenfolge nach Dateinummern neu sortieren",
    (on) => (sort = on),
    false,
  ]);
  if (!(await review("Import prüfen", summary, options))) throw cancelled;
  if (sort) plans.forEach((fn) => fn());
  return {
    title: "Import abgeschlossen",
    lines: summary,
    view: mode === "files" ? "setview" : "home",
  };
}
function selected(input, fn) {
  const list = Array.from(input.files);
  if (list.length)
    exclusive(() => fn(list)).finally(() => {
      input.value = "";
    });
}
files.onchange = () => selected(files, (list) => songImport(list, "files"));
folder.onchange = () => {
  const mode = refreshAll ? "all" : bulkMain ? "main" : "single";
  refreshAll = bulkMain = false;
  selected(folder, (list) => songImport(list, mode));
};
function importTabs(input, all) {
  selected(input, async (list) => {
    const lines = await tabBulk(
      list.filter((f) => !ignored(f)),
      all,
    );
    if (lines.some((l) => l.includes(" – Fehler: ")))
      throw Error(lines.filter((l) => l.includes(" – Fehler: ")).join("\n"));
    if (!(await review("Tab-Import prüfen", lines))) throw cancelled;
    return { title: "Tab-Import", lines, view: all ? "home" : "setview" };
  });
}
$("tabpack").onchange = () => {
  const all = document.body.classList.contains("home");
  importTabs($("tabpack"), all);
};
$("bulkTabs").onchange = () => importTabs($("bulkTabs"), true);
$("tabfile").onchange = () =>
  selected($("tabfile"), async ([f]) => {
    const k = key();
    if (!k || !supported.test(f.name)) throw Error("Song oder Dateityp fehlt");
    const ext = f.name.split(".").pop().toLowerCase();
    if (
      !confirm(
        f.name +
          " als Tab für " +
          song().name +
          " verwenden? Bisherige Tabs ersetzen?",
      )
    )
      throw cancelled;
    const notes = blocksFor(k).filter((b) => b.type === "text");
    (state.tabs ??= {})[k] = {
      ext,
      data: await read(f),
      text: /^(txt|rtf)$/.test(ext) ? await f.text() : null,
    };
    if (state.blocks) delete state.blocks[k];
    if (state.tabSources) delete state.tabSources[k];
    const blocks = ensureBlocks(k);
    for (const n of notes)
      if (!blocks.some((b) => b.type === "text" && b.text === n.text))
        blocks.push(n);
    return { view: "live" };
  });
