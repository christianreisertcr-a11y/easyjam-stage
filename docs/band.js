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
        "Kein lesbarer Ordner übergeben. Wähle eine Banddatei oder aktualisiere einzelne Songs im Set.",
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
          ? "Dieses Gerät liefert möglicherweise nur Dateien. Wähle die von EasyJam erstellte Banddatei aus „Protokolle für WebApp“."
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
    action("Banddatei laden", () => $("bandFile").click(), !direct);
    action("Ein Set aus Dateien laden", () => $("flatSet").click());
    if (!direct) action("Ordnerauswahl trotzdem versuchen", pick);
    node(
      panel,
      "p",
      "Keine Banddatei? Auf einem Gerät mit Ordnerzugriff den Hauptordner laden und unter Einstellungen die Banddatei sichern. Alternativ alle Dateien eines einzelnen Sets auswählen.",
    );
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
            "Keine Dateien erhalten. Ordner in Dateien vollständig laden oder die Banddatei auswählen.",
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
  const rootOf = (s) => s.sourcePath?.split("/")[0];
  function exportFile() {
    const sets = state.sets.filter(
      (s) => s.sourceMode === "main" && s.sourcePath,
    );
    const roots = [...new Set(sets.map(rootOf))];
    if (!sets.length)
      return alert("Bitte zuerst einen Hauptordner importieren.");
    const root =
      roots.length === 1
        ? roots[0]
        : prompt(
            "Welchen Hauptordner exportieren?\n" + roots.join("\n"),
            roots[0],
          );
    if (!roots.includes(root)) return;
    const files = [];
    for (const s of sets.filter((s) => rootOf(s) === root))
      for (const k of s.ids) {
        const { name, ext, data } = state.songs[k];
        files.push({ path: s.sourcePath + "/" + name + "." + ext, data });
      }
    if (
      !files.length ||
      !confirm(
        files.length +
          " Songdateien aus " +
          root +
          " und die importierte BPM-Liste teilen? Auch lokal hinzugefügte Songs dieser Sets sind enthalten. Persönliche Notizen, Tabs und Einstellungen bleiben hier.",
      )
    )
      return;
    const blob = new Blob(
      [
        JSON.stringify({
          format: "EasyJam-Band-1",
          files,
          table: state.bpmTable,
        }),
      ],
      { type: "application/json" },
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "EasyJam-Band.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  async function load([file]) {
    if (file.size > 96 * 1024 * 1024)
      throw Error("Banddatei zu groß (maximal 96 MB).");
    const x = JSON.parse(await file.text());
    if (
      x.format !== "EasyJam-Band-1" ||
      !Array.isArray(x.files) ||
      !x.files.length ||
      x.files.length > 5000
    )
      throw Error(
        "Bitte EasyJam-Band.json auswählen. Persönliche Backups unter Einstellungen laden.",
      );
    const list = [],
      seen = new Set();
    let root;
    for (const { path, data } of x.files) {
      if (
        typeof path !== "string" ||
        !supported.test(path) ||
        /[\\\x00-\x1f]/.test(path) ||
        path.split("/").some((part) => !part || part.startsWith(".")) ||
        !path.includes("/") ||
        seen.has(canonical(path)) ||
        !/^data:[^,]*;base64,[A-Za-z0-9+/]+=*$/.test(data)
      )
        throw Error("Ungültige oder doppelte Banddatei-Zeile.");
      seen.add(canonical(path));
      root ??= path.split("/")[0];
      if (!path.startsWith(root + "/"))
        throw Error("Mehrere Hauptordner in einer Datei.");
      const bytes = Uint8Array.from(atob(data.split(",")[1]), (c) =>
        c.charCodeAt(0),
      );
      const f = new File([bytes], path.split("/").pop(), {
        type: data.slice(5, data.indexOf(";")),
      });
      Object.defineProperty(f, "webkitRelativePath", { value: path });
      list.push(f);
    }
    if (x.table !== undefined) {
      Catalog.index(x.table);
      state.bpmTable = x.table.map(({ title, artist, bpm }) => ({
        title,
        artist,
        bpm,
      }));
    }
    last = list.length + " Songs in Banddatei";
    return songImport(list, state.sets.length ? "all" : "main", "band");
  }
  $("bandFile").onchange = () => selected($("bandFile"), load);
  $("flatSet").onchange = () =>
    selected($("flatSet"), async (fs) => {
      const title = prompt(
        "Setname wie im Hauptordner. Gleicher Name aktualisiert das vorhandene Set.",
      );
      if (!title?.trim()) throw cancelled;
      const sets = state.sets.filter(
        (s) => canonical(s.name) === canonical(title.trim()),
      );
      if (sets.length > 1) throw Error("Mehrere Sets mit diesem Namen.");
      if (!sets.length)
        state.sets.push({
          id: crypto.randomUUID(),
          ids: [],
          name: title.trim(),
        });
      sid = (sets[0] || state.sets.at(-1)).id;
      return songImport(fs, "files");
    });
  return { show, got, info, exportFile, direct };
})();
