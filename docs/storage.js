// Separate from the unversioned 0.3.3 database. All writes compare revisions inside one transaction.
let revision = 0,
  busy = false,
  blocked = false,
  initialized = false,
  pending = 0;
const cancelled = Symbol("cancel");
function requireValid(value, label) {
  if (!value) throw Error("Ungültiger Bestand – " + label);
}
function validate(x) {
  const object = (v) =>
    v !== null && typeof v === "object" && !Array.isArray(v);
  const string = (v) => typeof v === "string";
  const safe = (v) => string(v) && !(v in Object.prototype);
  const media = (url, pdf) => {
    requireValid(
      string(url) &&
        /^data:(?:application\/(?:pdf|octet-stream)|image\/[\w.+-]+)?;base64,[A-Za-z0-9+/]+=*$/.test(
          url,
        ),
      "Mediendaten",
    );
    const bytes = atob(url.slice(url.indexOf(",") + 1));
    requireValid(
      pdf
        ? bytes.slice(0, 1024).includes("%PDF-")
        : /^(?:\x89PNG\r\n\x1a\n|\xff\xd8\xff|GIF8|RIFF....WEBP|BM|.{4}ftyp)/s.test(
            bytes,
          ),
      "Dateiformat",
    );
  };
  requireValid(
    object(x) &&
      (x.schema === undefined || x.schema === 1 || x.schema === 2) &&
      Array.isArray(x.sets),
    "Backup-Version oder Sets",
  );
  for (const field of [
    "songs",
    "zoom",
    "notes",
    "blocks",
    "tabs",
    "ink",
    "tabSources",
    "pages",
  ]) {
    if (!["songs", "zoom", "notes"].includes(field) && x[field] === undefined)
      continue;
    requireValid(object(x[field]) && Object.keys(x[field]).every(safe), field);
  }
  const seen = new Set();
  for (const s of x.sets) {
    requireValid(
      object(s) &&
        safe(s.id) &&
        s.id &&
        !seen.has(s.id) &&
        string(s.name) &&
        Array.isArray(s.ids) &&
        (s.libraryIds === undefined ||
          (Array.isArray(s.libraryIds) && s.libraryIds.every(string))) &&
        (!("sourceFolder" in s) || string(s.sourceFolder)) &&
        (!("sourcePath" in s) || string(s.sourcePath)) &&
        (!("sourceMode" in s) ||
          (["main", "single"].includes(s.sourceMode) && string(s.sourcePath))),
      "Set",
    );
    seen.add(s.id);
    for (const k of s.ids)
      requireValid(safe(k) && Object.hasOwn(x.songs, k), "fehlender Song " + k);
  }
  for (const [k, s] of Object.entries(x.songs)) {
    requireValid(
      object(s) &&
        string(s.name) &&
        safe(norm(s.name)) &&
        string(s.ext) &&
        /^(txt|rtf|pdf|png|jpe?g)$/.test(s.ext) &&
        (s.key === undefined || string(s.key)),
      "Song " + k,
    );
    if (["txt", "rtf"].includes(s.ext))
      requireValid(
        string(s.text) && string(s.data) && s.data.startsWith("data:"),
        "Text " + k,
      );
    else media(s.data, s.ext === "pdf");
  }
  for (const [k, t] of Object.entries(x.tabs || {})) {
    requireValid(object(t) && Object.hasOwn(x.songs, k), "Tab");
    if (Array.isArray(t.images)) t.images.forEach((src) => media(src, false));
    else if (["txt", "rtf"].includes(t.ext))
      requireValid(string(t.text), "Tab-Text");
    else media(t.data, t.ext === "pdf");
  }
  for (const [k, blocks] of Object.entries(x.blocks || {})) {
    requireValid(
      Array.isArray(blocks) && Object.hasOwn(x.songs, k),
      "Tab-Zuordnung",
    );
    for (const b of blocks) {
      requireValid(
        object(b) &&
          ["image", "pdf", "tab", "text"].includes(b.type) &&
          (b.title === undefined || string(b.title)) &&
          (b.width === undefined || Number.isFinite(b.width)),
        "Tab-Block",
      );
      if (["image", "pdf"].includes(b.type)) media(b.src, b.type === "pdf");
      else requireValid(string(b.text), "Blocktext");
      if (b.gridCells !== undefined)
        requireValid(
          Array.isArray(b.gridCells) &&
            b.gridCells.length >= 1 &&
            b.gridCells.length <= 6 &&
            b.gridCells.every((row) => Array.isArray(row) && row.every(string)),
          "Tab-Raster",
        );
    }
  }
  function checkInk(a) {
    requireValid(
      Array.isArray(a) &&
        a.every(
          (s) =>
            object(s) &&
            /^#[0-9a-f]{6}$/i.test(s.color) &&
            Array.isArray(s.points) &&
            s.points.every(
              (p) =>
                Array.isArray(p) && p.length === 2 && p.every(Number.isFinite),
            ),
        ),
      "Stiftspuren",
    );
  }
  for (const a of Object.values(x.ink || {})) checkInk(a);
  for (const s of x.sets)
    requireValid(
      s.pinned === undefined || typeof s.pinned === "boolean",
      "Favorit",
    );
  if (x.splitWidth !== undefined)
    requireValid(
      Number.isFinite(x.splitWidth) && x.splitWidth >= 20 && x.splitWidth <= 75,
      "Spaltenbreite",
    );
  for (const [k, p] of Object.entries(x.pages || {})) {
    requireValid(
      Object.hasOwn(x.songs, k) &&
        object(p) &&
        Number.isFinite(p.height) &&
        p.height >= 0 &&
        Number.isFinite(p.z) &&
        p.z >= 0.5 &&
        p.z <= 4,
      "Notizseite",
    );
    checkInk(p.ink);
  }
  for (const blocks of Object.values(x.blocks || {}))
    for (const b of blocks) if (b.ink !== undefined) checkInk(b.ink);
  if (x.schema !== 2)
    for (const [k, s] of Object.entries(x.songs)) {
      const old = x.ink?.[norm(s.name)];
      if (old?.length)
        (x.pages ??= {})[k] ??= {
          ink: structuredClone(old),
          height: 1000,
          z: 1,
        };
      if (
        x.notes[k] &&
        x.blocks?.[k]?.some((b) => b.type === "text" && b.text === x.notes[k])
      )
        delete x.notes[k];
    }
  for (const [k, z] of Object.entries(x.zoom))
    requireValid(
      Object.hasOwn(x.songs, k) && Number.isFinite(z) && z > 0,
      "Zoom",
    );
  for (const [k, n] of Object.entries(x.notes))
    requireValid(Object.hasOwn(x.songs, k) && string(n), "Notiz");
  requireValid(Object.values(x.tabSources || {}).every(string), "Tab-Quellen");
  requireValid(
    x.hideChords === undefined || typeof x.hideChords === "boolean",
    "Akkordanzeige",
  );
  for (const s of Object.values(x.songs))
    requireValid(
      s.speed === undefined ||
        (Number.isFinite(s.speed) && s.speed >= 0.1 && s.speed <= 8),
      "Scrolltempo",
    );
  for (const stamp of [x.bandSongsAt, x.bandTempoAt])
    requireValid(
      stamp === undefined ||
        (Number.isFinite(stamp) && stamp > 0 && stamp < 8.64e15),
      "Importdatum",
    );
  Tempo.prepare(x);
  linkTabs(x);
  x.schema = 2;
  return x;
}
function lockUI(on) {
  if (on) {
    Player.stop();
    Metro.leave();
  } else $("busy").textContent = "Bitte warten …";
  busy = on;
  for (const el of document.querySelectorAll(
    "body > section:not(#review33),body > main,body > header,body > nav",
  ))
    el.inert = on || blocked;
  $("busy").hidden = !on;
}
function status(text) {
  $("status").textContent = $("lastSave").textContent = text;
}
function backup(snapshot = state) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(snapshot)], { type: "application/json" }),
  );
  a.download =
    "EasyJam-0.4.2-" + new Date().toISOString().replaceAll(":", "-") + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
function failure(e) {
  Metro.leave();
  blocked = true;
  lockUI(false);
  const w = $("warning");
  w.hidden = false;
  w.textContent =
    "Bearbeitung angehalten. " +
    (e?.name === "QuotaExceededError"
      ? "Speicher voll. Bitte Speicher freigeben."
      : e?.message || String(e)) +
    " Ungesicherte Änderungen vor dem Neuladen exportieren. ";
  const draft = state;
  if (initialized) btn33(w, "Entwurf exportieren", () => backup(draft));
  btn33(w, "Gespeicherten Stand neu laden", () => location.reload());
}
function loadRecord(key) {
  return new Promise((ok, no) => {
    const r = db.transaction("data").objectStore("data").get(key);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
}
function commit(snapshot, checkpoint, reset = false) {
  return new Promise((ok, no) => {
    const tx = db.transaction("data", "readwrite"),
      store = tx.objectStore("data"),
      r = store.get("revision");
    let error;
    function abort(e) {
      error = e;
      tx.abort();
    }
    tx.onabort = () =>
      no(error || tx.error || Error("Speichervorgang abgebrochen"));
    tx.oncomplete = () => {
      revision++;
      if (checkpoint) $("recover").disabled = false;
      ok();
    };
    r.onsuccess = () => {
      if ((r.result ?? 0) !== revision)
        return abort(
          Error(
            "Ein anderes Fenster hat bereits gespeichert. Dieser Stand wurde nicht überschrieben.",
          ),
        );
      function write(old) {
        try {
          if (checkpoint)
            store.put(
              {
                date: Date.now(),
                state: old || {
                  schema: 1,
                  sets: [],
                  songs: {},
                  notes: {},
                  zoom: {},
                },
              },
              "previous",
            );
          if (reset) store.clear();
          store.put(snapshot, "state");
          store.put(revision + 1, "revision");
        } catch (e) {
          abort(e);
        }
      }
      if (checkpoint) {
        const prev = store.get("state");
        prev.onsuccess = () => write(prev.result);
      } else write();
    };
  });
}
let tailWrite = null;
function persist(checkpoint = false) {
  if (blocked || busy) return;
  if (!checkpoint && tailWrite) {
    tailWrite.snapshot = structuredClone(state);
    return queue;
  }
  const write = { snapshot: structuredClone(state) };
  tailWrite = checkpoint ? null : write;
  pending++;
  status("Speichern …");
  queue = queue
    .then(() => {
      if (tailWrite === write) tailWrite = null;
      if (!blocked) return commit(write.snapshot, checkpoint);
    })
    .catch(failure)
    .finally(() => {
      if (!--pending && !blocked) status("Lokal gespeichert");
    });
  return queue;
}
window.addEventListener("beforeunload", (e) => {
  if (pending || busy) {
    e.preventDefault();
    e.returnValue = "";
  }
});
async function exclusive(operation) {
  if (busy || blocked || !initialized) return;
  lockUI(true);
  const original = state,
    oldSid = sid,
    oldIdx = idx;
  let committed = false;
  try {
    await queue;
    if (blocked) return;
    state = structuredClone(original);
    const result = await operation();
    if (!result) throw cancelled;
    validate(state);
    if (result.lines && JSON.stringify(original) === JSON.stringify(state)) {
      if (result.check) markChecked(result.check);
      report33("Keine Änderungen gespeichert", result.lines);
      return;
    }
    try {
      await commit(state, !result.reset, result.reset);
    } catch (e) {
      failure(e);
      return;
    }
    committed = true;
    if (result.check) markChecked(result.check);
    if (result.reset) {
      try {
        for (const k of Object.keys(localStorage))
          if (/^stage035-(check$|sheet-|tabview-)/.test(k))
            localStorage.removeItem(k);
      } catch {}
      queueMicrotask(() => location.reload());
      return;
    }
    sid = current()?.id || state.sets[0]?.id;
    idx = 0;
    inkRedo = [];
    undo = [];
    activeKey = null;
    render();
    view(result.view || "home");
    status("Lokal gespeichert · Rücksicherung verfügbar");
    if (result.lines) report33(result.title, result.lines);
  } catch (e) {
    $("review33")?.remove();
    if (committed) failure(e);
    else if (e !== cancelled)
      alert("Keine Änderungen gespeichert. " + e.message);
  } finally {
    if (!committed) {
      state = original;
      sid = oldSid;
      idx = oldIdx;
    }
    lockUI(false);
  }
}
function replaceFrom(x, label) {
  validate(x);
  if (
    !confirm(
      label +
        " · " +
        x.sets.length +
        " Sets, " +
        Object.keys(x.songs).length +
        " Songs. Aktuellen Stand ersetzen? Eine lokale Rücksicherung wird angelegt.",
    )
  )
    throw cancelled;
  state = x;
  sid = x.sets[0]?.id;
  return { check: { reset: true } };
}
restore.onchange = () => {
  const file = restore.files[0];
  if (file)
    exclusive(async () =>
      replaceFrom(JSON.parse(await file.text()), file.name),
    ).finally(() => {
      restore.value = "";
    });
};
function recover() {
  exclusive(async () => {
    const prev = await loadRecord("previous");
    return replaceFrom(
      prev.state,
      "Stand vom " + new Date(prev.date).toLocaleString(),
    );
  });
}
async function initialize() {
  lockUI(true);
  try {
    db = await new Promise((ok, no) => {
      const req = indexedDB.open("easyjam-stage-035", 1);
      req.onupgradeneeded = () => req.result.createObjectStore("data");
      req.onsuccess = () => ok(req.result);
      req.onerror = () => no(req.error);
      req.onblocked = () =>
        no(Error("Datenbank blockiert. Andere Fenster schließen."));
    });
    db.onversionchange = () => {
      db.close();
      failure(Error("Datenbankversion geändert."));
    };
    // Schedule together in a single readonly transaction to avoid mixed revisions.
    const store = db.transaction("data").objectStore("data");
    const [saved, rev, prevKey] = await Promise.all(
      [store.get("state"), store.get("revision"), store.getKey("previous")].map(
        (r) =>
          new Promise((ok, no) => {
            r.onsuccess = () => ok(r.result);
            r.onerror = () => no(r.error);
          }),
      ),
    );
    revision = rev ?? 0;
    $("recover").disabled = !prevKey;
    let needsTempoMigration = saved && saved.tempos === undefined;
    try {
      state = validate(saved ?? state);
    } catch (e) {
      if (!prevKey) throw e;
      const previous = await loadRecord("previous");
      validate(previous.state);
      if (!confirm(e.message + ". Letzte gültige Sicherung wiederherstellen?"))
        throw e;
      await commit(previous.state, false);
      state = previous.state;
      needsTempoMigration = false;
    }
    if (needsTempoMigration) await commit(state, false);
    sid = state.sets[0]?.id;
    render();
    view("home");
    initialized = true;
    status("Lokaler Speicher bereit");
    lockUI(false);
  } catch (e) {
    failure(e);
  }
}
const storageReady = initialize();

function factoryReset() {
  exclusive(async () => {
    const confirmed = await new Promise((resolve) => {
      const p = importPanel("Auf Werkszustand zurücksetzen");
      node(p, "p", "Vorher ein persönliches Backup sichern?", "lead");
      node(
        p,
        "p",
        "Alle lokalen Songs, Sets, Tabs, Notizen, BPM, Einstellungen und die Rücksicherung werden gelöscht. Die App bleibt offline verfügbar. Dateien in iCloud bleiben erhalten.",
      );
      const save = btn33(p, "Backup exportieren", () => {
        backup();
        node(
          p,
          "p",
          "Bitte vor dem Zurücksetzen prüfen, ob die JSON-Datei vollständig gespeichert wurde.",
        );
        save.disabled = true;
        reset.textContent = "Backup geprüft · weiter";
      });
      const bar = node(p, "div", null, "actions");
      btn33(bar, "Abbrechen", () => closeImport(p, resolve, false));
      const reset = btn33(bar, "Ohne Backup weiter", () =>
        closeImport(p, resolve, true),
      );
      reset.className = "danger42";
    });
    if (
      !confirmed ||
      !confirm(
        "Wirklich alle lokalen EasyJam-Daten einschließlich der Rücksicherung endgültig löschen?",
      )
    )
      throw cancelled;
    state = { schema: 2, sets: [], songs: {}, notes: {}, zoom: {} };
    return { reset: true };
  });
}
