// File inputs are the only required capability. Never infer a folder from a flat file list.
const Band = (() => {
  const apple =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const version = navigator.userAgent.match(/(?:OS |Version\/)(\d+)[._](\d+)/);
  const old =
    apple &&
    version &&
    (+version[1] < 18 || (+version[1] === 18 && +version[2] < 4));
  const direct = !old && "webkitdirectory" in folder;
  let last = "Noch keine Auswahl",
    attempt = 0;
  function info() {
    return (
      (direct
        ? "Ordnerauswahl gemeldet · Pfade erst nach Auswahl prüfbar"
        : "Ordnerauswahl fehlt · auf Apple-Mobilgeräten ab Safari 18.4") +
      " · " +
      (navigator.standalone ? "Home-Bildschirm" : "Browser") +
      " · " +
      last
    );
  }
  async function drop(e) {
    e.preventDefault();
    const entries = Array.from(e.dataTransfer.items, (i) =>
      i.webkitGetAsEntry?.(),
    ).filter(Boolean);
    if (entries.length !== 1 || !entries[0].isDirectory)
      return show(
        "Kein lesbarer Ordner übergeben. Wähle eine Importdatei oder aktualisiere einzelne Songs im Set.",
      );
    $("review33")?.remove();
    await exclusive(async () => {
      const list = [];
      async function visit(item, path, depth) {
        if (depth > 32 || list.length >= 5000)
          throw Error("Ordner zu tief oder zu viele Dateien.");
        if (item.name.startsWith(".")) return;
        const full = path + item.name;
        if (item.isDirectory) {
          const reader = item.createReader();
          while (true) {
            const next = await new Promise((ok, no) =>
              reader.readEntries(ok, no),
            );
            if (!next.length) break;
            for (const child of next) await visit(child, full + "/", depth + 1);
          }
        } else {
          const f = await new Promise((ok, no) => item.file(ok, no));
          Object.defineProperty(f, "webkitRelativePath", { value: full });
          list.push(f);
          $("busy").textContent = "Ordner lesen · " + list.length;
        }
      }
      await visit(entries[0], "", 0);
      last = list.length + " Dateien per Ziehen";
      return songImport(list, state.sets.length ? "all" : "main");
    });
  }
  function show(reason = "") {
    if (!reason) return pick();
    const panel = importPanel("Hauptordner laden");
    panel.ondragover = (e) => e.preventDefault();
    panel.ondrop = drop;
    node(
      panel,
      "div",
      "Hauptordner aus Dateien hierher ziehen · falls unterstützt",
      "dropRoot",
    );
    function action(label, fn, primary) {
      const b = btn33(panel, label, () => {
        panel.closest("#review33").remove();
        fn();
      });
      if (primary) b.className = "primary";
    }
    node(
      panel,
      "p",
      reason ||
        (!direct
          ? "Dieses Gerät liefert möglicherweise nur Dateien. Wähle die von EasyJam erstellte Importdatei aus „Protokolle für WebApp“."
          : "Wähle den gemeinsamen Ordner mit allen Sets. Änderungen werden vor dem Speichern geprüft."),
      "lead",
    );
    if (state.sets.length)
      node(
        panel,
        "p",
        "Nur einzelne Änderungen? Im betroffenen Set „Songs hinzufügen / aktualisieren“ wählen.",
      );
    if (direct) action("Ordner auswählen", pick, true);
    action("Importdatei laden", () => $("bandFile").click(), !direct);
    if (!direct) action("Ordnerauswahl trotzdem versuchen", pick);
    node(panel, "p", "Importdatei im gemeinsamen iCloud-Ordner auswählen.");
    node(panel, "small", info());
    action("Schließen", () => {});
  }
  function pick() {
    const ticket = ++attempt;
    last = "Warte auf Ordnerpfade";
    pickFolder(!!state.sets.length, !state.sets.length);
    // Some mobile pickers return to the page without dispatching change or cancel.
    const check = () =>
      setTimeout(() => {
        if (
          ticket === attempt &&
          !busy &&
          !folder.files.length &&
          !$("review33") &&
          document.body.classList.contains("home")
        ) {
          attempt++;
          last = "Keine Dateien zurückgegeben";
          show(
            "Keine Dateien erhalten. Ordner in Dateien vollständig laden oder die Importdatei auswählen.",
          );
        }
      }, 1800);
    window.addEventListener("focus", check, { once: true });
    setTimeout(check, 12000);
  }
  function got(files) {
    attempt++;
    const paths = files.filter((f) =>
      f.webkitRelativePath?.includes("/"),
    ).length;
    last = files.length + " Dateien · " + paths + " mit Ordnerpfad";
    if (!files.length || paths !== files.length) {
      show(
        "Der Dateidialog hat keine vollständigen Ordnerpfade geliefert. Die bisherigen Sets bleiben unverändert.",
      );
      return false;
    }
    $("review33")?.remove();
    return true;
  }
  folder.addEventListener("cancel", () => {
    attempt++;
    last = "Auswahl abgebrochen";
  });

  const limit = 96 * 1024 * 1024;
  const tableOf = (table) =>
    table?.map(({ title, artist, bpm }) => ({ title, artist, bpm }));
  const tempoOf = ({ bpm, live, meter, parts }) => ({
    bpm,
    live,
    meter,
    parts: parts.map(({ name, bpm }) => ({ name, bpm })),
  });
  async function exportFile() {
    const count = state.sets.reduce((n, s) => n + s.ids.length, 0);
    if (!count) return alert("Zuerst Songs laden.");
    if (count > 5000) return alert("Maximal 5000 Songs pro Importdatei.");
    if (
      !confirm(
        count +
          " Songs aus allen aktiven Sets inklusive lokaler Songs und BPM teilen? Notizen, Tabs und Einstellungen bleiben privat. In iCloud unter „Protokolle für WebApp / Importdateien“ sichern.",
      )
    )
      return;
    const createdAt = new Date().toISOString();
    const sets = state.sets.map(
      ({ name, sourcePath, sourceMode, sourceFolder, ids }) => ({
        name,
        sourcePath,
        sourceMode,
        sourceFolder,
        songs: ids.map((k) => {
          const { name, ext, data, tempoId } = state.songs[k];
          return { name, ext, data, tempo: tempoOf(state.tempos[tempoId]) };
        }),
      }),
    );
    const blob = new Blob(
      [
        JSON.stringify({
          format: "EasyJam-Band-2",
          createdAt,
          sets,
          table: tableOf(state.bpmTable),
        }),
      ],
      { type: "application/json" },
    );
    if (blob.size > limit)
      return alert("Importdatei über 96 MB. Bitte Hauptordner verwenden.");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download =
      "EasyJam-Import_" +
      createdAt.replace("T", "_").replaceAll(":", "-").replace(".", "-") +
      ".json";
    if (apple && navigator.share) {
      try {
        const files = [new File([blob], a.download, { type: blob.type })];
        if (navigator.canShare?.({ files })) {
          await navigator.share({ files });
          URL.revokeObjectURL(a.href);
          return;
        }
      } catch (e) {
        if (e.name === "AbortError") {
          URL.revokeObjectURL(a.href);
          return;
        }
      }
    }
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  function legacy(files) {
    const groups = new Map();
    for (const { path, data } of files) {
      requireValid(
        typeof path === "string" &&
          supported.test(path) &&
          path.split("/").every((x) => x && !x.startsWith(".")),
        "Songpfad",
      );
      const src = source({ webkitRelativePath: path }, "main");
      if (!groups.has(src.path))
        groups.set(src.path, {
          name: src.name,
          sourcePath: src.path,
          sourceMode: "main",
          songs: [],
        });
      const name = path.split("/").pop();
      groups
        .get(src.path)
        .songs.push({
          name: name.replace(/\.[^.]+$/, ""),
          ext: name.split(".").pop().toLowerCase(),
          data,
        });
    }
    return [...groups.values()];
  }
  async function newest(files) {
    let best;
    for (const file of files) {
      if (file.size > limit)
        throw Error("Importdatei zu groß (maximal 96 MB).");
      const x = JSON.parse(await file.text());
      const old = x.format === "EasyJam-Band-1";
      if (!old && x.format !== "EasyJam-Band-2")
        throw Error(
          "Nur EasyJam-Importdateien auswählen. Persönliche Backups unter Einstellungen laden.",
        );
      const at = old ? file.lastModified : Date.parse(x.createdAt);
      requireValid(
        Number.isFinite(at) &&
          at > 0 &&
          (old || new Date(at).toISOString() === x.createdAt),
        "Exportdatum",
      );
      if (!best || (!old && best.old) || (old === best.old && at > best.at))
        best = { x, at, old, file };
      else if (at === best.at && old === best.old) best.tied = true;
    }
    if (best.tied)
      throw Error("Gleicher Zeitstempel. Bitte nur eine Datei wählen.");
    return best;
  }
  async function load(files) {
    const { x, at, old, file } = await newest(files);
    const sets = old ? legacy(x.files) : x.sets;
    requireValid(
      Array.isArray(sets) &&
        sets.length <= 5000 &&
        sets.every(
          (s) =>
            s &&
            typeof s.name === "string" &&
            s.name.trim() &&
            Array.isArray(s.songs),
        ),
      "Sets",
    );
    const count = sets.reduce((n, s) => n + s.songs.length, 0);
    requireValid(count > 0 && count <= 5000, "Songanzahl");
    Catalog.index(x.table);
    const date = (n) => new Date(n).toLocaleString("de-DE");
    const prev = Math.max(state.bandSongsAt || 0, state.bandTempoAt || 0);
    let songs = true,
      bpm = !Object.keys(state.songs).length;
    const canTempo = !old || !!x.table?.length;
    if (!canTempo) bpm = false;
    const ok = await new Promise((resolve) => {
      const p = importPanel("Importdatei prüfen");
      node(p, "p", sets.length + " Sets · " + count + " Songs", "lead");
      node(
        p,
        "p",
        (files.length > 1
          ? "Neueste Auswahl mit Vorrang für datierte Exporte · "
          : "") + file.name,
      );
      node(
        p,
        "p",
        (old ? "Alte Datei ohne Exportdatum · Dateidatum " : "Exportiert am ") +
          date(at),
      );
      if (prev) node(p, "p", "Zuletzt übernommener Export · " + date(prev));
      if (at <= prev || at > Date.now() + 300000)
        node(
          p,
          "p",
          at < prev
            ? "Achtung, älterer Export! Neuere Inhalte könnten überschrieben werden."
            : at === prev
              ? "Dieser Zeitstempel wurde bereits geladen."
              : "Zeitstempel liegt in der Zukunft.",
          "warn",
        );
      const update = () => (submit.disabled = !songs && !bpm);
      choose(p, "Songs aktualisieren", true, (v) => {
        songs = v;
        update();
      });
      if (canTempo)
        choose(p, "BPM übernehmen", bpm, (v) => {
          bpm = v;
          update();
        });
      node(
        p,
        "p",
        "Fehlende Songs, eigene Tabs und Notizen bleiben erhalten. " +
          (canTempo
            ? "Mit BPM werden lokale Tempi, Live-BPM, Takt, Songteile und die enthaltene BPM-Liste aktualisiert. Ohne Songs nur für vorhandene Titel."
            : ""),
      );
      const bar = node(p, "div", null, "actions");
      const submit = btn33(bar, "Übernehmen", () =>
        closeImport(p, resolve, true),
      );
      btn33(bar, "Abbrechen", () => closeImport(p, resolve, false));
    });
    if (!ok) throw cancelled;
    const before = structuredClone(state.tempos || {}),
      used = new Set(),
      pending = [],
      lines = [];
    let added = 0,
      updated = 0;
    for (const src of sets) {
      const { name, sourcePath, sourceMode, sourceFolder } = src;
      let hits = sourcePath
        ? state.sets.filter(
            (s) =>
              s.sourcePath && canonical(s.sourcePath) === canonical(sourcePath),
          )
        : [];
      if (!hits.length)
        hits = state.sets.filter(
          (s) =>
            canonical(s.name) === canonical(name) &&
            (!s.sourcePath ||
              !sourcePath ||
              s.sourceMode === "single" ||
              sourceMode === "single"),
        );
      if (hits.length > 1 || used.has(hits[0]))
        throw Error("Mehrdeutiges Set · " + name);
      let set = hits[0];
      if (!set) {
        if (!songs) continue;
        set = { name, id: crypto.randomUUID(), ids: [] };
        if (sourcePath) {
          set.sourcePath = sourcePath;
          set.sourceMode = sourceMode || "main";
        }
        if (sourceFolder) set.sourceFolder = sourceFolder;
        state.sets.push(set);
      }
      used.add(set);
      const incoming = new Set(),
        names = new Set();
      for (const row of src.songs) {
        const { name, ext, data, tempo } = row;
        requireValid(
          typeof name === "string" &&
            name.trim() &&
            !names.has(canonical(name)) &&
            typeof ext === "string" &&
            supported.test("." + ext),
          "Song oder doppelter Titel · " + name,
        );
        names.add(canonical(name));
        const match = set.ids.filter(
          (k) => norm(state.songs[k].name) === norm(name),
        );
        let k = match.find(
          (k) => canonical(state.songs[k].name) === canonical(name),
        );
        if (
          !k &&
          match.length === 1 &&
          src.songs.filter((t) => norm(t.name) === norm(name)).length === 1
        )
          k = match[0];
        if (
          !k &&
          match.length > 1 &&
          src.songs.filter((t) => norm(t.name) === norm(name)).length === 1
        )
          throw Error("Mehrdeutiger Titel · " + name);
        if (!k && !songs) continue;
        k ??= set.id + ":" + crypto.randomUUID();
        requireValid(!incoming.has(k), "Doppelte Zuordnung");
        incoming.add(k);
        if (songs) {
          requireValid(
            typeof data === "string" && /^data:[^,]*;base64,/.test(data),
            "Songdaten",
          );
          const bytes = atob(data.slice(data.indexOf(",") + 1));
          requireValid(bytes.length, "Leere Datei");
          const text = /^(txt|rtf)$/.test(ext)
            ? new TextDecoder().decode(
                Uint8Array.from(bytes, (c) => c.charCodeAt(0)),
              )
            : null;
          const prior = state.songs[k];
          if (!prior) added++;
          else if (
            prior.data !== data ||
            prior.name !== name ||
            prior.ext !== ext
          )
            updated++;
          state.songs[k] = { ...prior, name, ext, data, text };
        }
        if (bpm && tempo) pending.push([k, tempoOf(tempo)]);
      }
      if (songs) {
        if (!set.sourcePath && sourcePath) {
          set.sourcePath = sourcePath;
          set.sourceMode = sourceMode || "main";
        }
        set.ids = [...incoming, ...set.ids.filter((k) => !incoming.has(k))];
      }
    }
    if (!used.size)
      throw Error("Keine passenden Sets. Bitte auch Songs auswählen.");
    if (bpm && x.table) state.bpmTable = tableOf(x.table);
    Tempo.prepare(state);
    if (!bpm)
      for (const [id, r] of Object.entries(before))
        state.tempos[id] = { ...r, checked: state.tempos[id].checked };
    const byId = new Map();
    for (const [k, t] of pending) {
      const id = state.songs[k].tempoId;
      if (byId.has(id) && JSON.stringify(byId.get(id)) !== JSON.stringify(t))
        byId.set(id, null);
      else byId.set(id, t);
    }
    let tempos = 0;
    for (const [id, t] of byId) {
      if (!t) {
        lines.push(id + " · widersprüchliche Tempi, lokale Werte behalten");
        if (before[id])
          state.tempos[id] = {
            ...before[id],
            checked: state.tempos[id].checked,
          };
        continue;
      }
      if (
        t.bpm === null &&
        t.live === null &&
        !t.parts.length &&
        t.meter === "4/4"
      )
        continue;
      Object.assign(state.tempos[id], t, {
        status: t.bpm === null ? "pending" : "manual",
        source: "Importdatei",
      });
      tempos++;
    }
    if (!songs && !pending.length && !x.table?.length)
      throw Error("Keine passenden Songs für den BPM-Abgleich.");
    if (songs) state.bandSongsAt = Math.max(at, state.bandSongsAt || 0);
    if (bpm) state.bandTempoAt = Math.max(at, state.bandTempoAt || 0);
    last = file.name;
    return {
      title: "Import abgeschlossen",
      check: songs?{root:file.name,count:used.size,exportedAt:at}:null,
      lines: [
        added +
          " neu · " +
          updated +
          " aktualisiert · " +
          (bpm ? tempos + " Songtempi übernommen" : "lokale BPM behalten"),
        ...lines,
      ],
    };
  }
  $("bandFile").onchange = () => {
    const input=$("bandFile");
    const [f]=input.files;
    if(input.files.length===1 && /\.zip$/i.test(f.name)){
      input.value="";
      return StageSync.processPacket(f);
    }
    selected(input,load);
  };
  return { show, got, info, exportFile, direct };
})();
