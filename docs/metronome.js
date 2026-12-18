const Metro = (() => {
  const layer = document.createElement("div");
  layer.id = "tempoLayer";
  layer.hidden = true;
  layer.innerHTML = `
 <div id="tempoShelf" class="tempoCard">
 <div class="tRow"><h2>BPM-Verwaltung</h2><button id="tDone">Fertig</button></div>
 <div class="tRow tFilters"><input type="search" placeholder="Song suchen" id="tQuery"><select id="tSet" aria-label="Set"></select><select id="tStatus" aria-label="Tempo-Status"><option value="">Alle Songs</option><option value="missing">Ohne BPM</option><option value="review">Noch zu prüfen</option><option value="manual">Bestätigt</option></select></div>
 <div class="tRow tFilters"><button id="tCsv" onclick="Catalog.pick()">BPM-Liste laden</button><button id="tScan">Fehlende BPM suchen</button><small id="tProgress" role="status"></small></div>
 <div id="tRows"></div></div>
 <div id="tempoEdit" class="tempoCard" hidden>
 <div class="tRow"><strong id="tName"></strong><button id="tClose">Schließen</button></div>
 <div class="tScroll">
 <div class="tRow"><button id="tLess" aria-label="Langsamer">−</button><input id="tValue" type="number" inputmode="numeric" min="30" max="300" placeholder="BPM" aria-label="Klicktempo"><button id="tMore" aria-label="Schneller">+</button><button class="primary" id="tStart">Start</button></div>
 <div class="tRow"><button id="tTap">TAP</button><button id="tTake" disabled>Als Songtempo</button></div>
 <div class="tRow"><select id="tMeter" aria-label="Taktart"></select><small id="tUnit"></small></div>
 <div id="tJump" class="tRow"></div>
 <details id="tSong"><summary>Songtempo</summary>
 <div id="tInfo"></div><details id="tLinks"><summary>Zugeordnete Dateien</summary><div id="tLinked"></div></details><div class="tRow" id="tSuggestions"></div>
 <div class="tRow"><label>Song-BPM<input id="tBase" type="number" inputmode="numeric" placeholder="—"></label><label>Live-BPM<input id="tLive" type="number" inputmode="numeric" placeholder="optional"></label></div>
 <div class="tRow"><button id="tUse">Klick → Song</button><button id="tUseLive">Klick → Live</button></div>
 <div id="tParts"></div><button id="tAdd">＋ Abschnitt</button>
 <div class="tRow"><button id="tFind">Lokal suchen</button><button id="tSave" class="primary">Bestätigen & speichern</button></div><small id="tResult" role="status"></small>
 </details>
 <details><summary>Klick & Songwechsel</summary>
 <label><input id="tBoost" type="checkbox"> Bühnenpegel · zuerst leise einstellen</label><label>Betont<input id="tEmphasis" type="range" min="0" max="100"></label><label>Normal<input id="tNormal" type="range" min="0" max="100"></label><label>Lautstärke<input id="tVolume" type="range" min="0" max="100"></label>
 <div class="tRow"><label><input id="tVisual" type="checkbox"> Nur visuell</label><label><input id="tAccent" type="checkbox"> Eins akzentuieren</label></div>
 <div class="tRow"><label>Klang<select id="tSound"><option>Holz</option><option>Ping</option><option>Tick</option></select></label>
 <label>Pro Beat<select id="tDivision"><option value="1">1 Klick</option><option value="2">2 Klicks</option><option value="3">3 Klicks</option><option value="4">4 Klicks</option></select></label></div>
 <button id="tTest">Pegeltest · 8 Schläge</button><label>Vorzähler<select id="tCount"><option value="0">Aus</option><option value="1">1 Takt</option><option value="2">2 Takte</option></select></label>
 <label>Songwechsel<select id="tChange"><option value="stop">Stoppen</option><option value="next">Neues Songtempo</option><option value="hold">Tempo halten</option></select></label>
 </details></div></div>`;
  const panic = document.createElement("button");
  panic.id = "tStop";
  panic.hidden = true;
  const alertBox = document.createElement("button");
  alertBox.id = "tAlert";
  alertBox.hidden = true;
  alertBox.onclick = () => (alertBox.hidden = true);
  document.body.append(layer, panic, alertBox);
  const on = (id, fn) => ($(id).onclick = fn);
  const button = (label, fn) => {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = fn;
    return b;
  };
  const prefs = () => state.metroPrefs;
  let session,
    ctx,
    loaded,
    wake,
    activeSong,
    activeRecord,
    editing,
    fromLibrary = false,
    batch,
    tempo,
    meter;
  const record = (k) => state.tempos[state.songs[k].tempoId];
  const live = () => document.body.classList.contains("live");
  const config = () => ({ ...prefs(), bpm: tempo, beats: Tempo.meters[meter] });
  function display() {
    $("tempoChip").textContent = "♩ " + (tempo || "BPM");
    $("tempoChip").classList.toggle("running", !!session);
    $("tStart").textContent = session ? "Stopp" : "Start";
    panic.hidden = !session;
  }
  function volume() {
    if (session?.gain)
      session.gain.gain.setTargetAtTime(
        prefs().visual ? 0 : prefs().volume / 100,
        ctx.currentTime,
        0.004,
      );
  }
  function update() {
    if (!Tempo.valid(tempo)) return;
    if (!session?.test) session?.node?.port.postMessage(config());
    display();
  }
  function stop(reason) {
    const s = session;
    session = null;
    if (s) {
      clearTimeout(s.flash);
      panic.classList.remove("pulse");
      s.unlock?.();
      clearTimeout(s.timeout);
      if (s.node) {
        const { node, gain } = s;
        node.port.onmessage = null;
        gain.gain.setTargetAtTime(0, ctx.currentTime, 0.002);
        setTimeout(() => {
          node.port.postMessage({ stop: true });
          node.disconnect();
          gain.disconnect();
        }, 30);
      }
    }
    wake?.release().catch(() => {});
    wake = null;
    display();
    if (reason) {
      alertBox.textContent = reason + " · Schließen";
      alertBox.hidden = false;
    }
  }
  panic.onclick = () => stop();
  async function keepAwake(s) {
    if (!navigator.wakeLock || document.hidden) return;
    try {
      const lock = await navigator.wakeLock.request("screen");
      if (session === s && !wake) wake = lock;
      else await lock.release();
    } catch {}
  }
  function claim(s) {
    if (!navigator.locks) return true;
    return new Promise((ok, fail) =>
      navigator.locks
        .request("stage-click", { ifAvailable: true }, (lock) => {
          if (!lock || s !== session) return ok(false);
          return new Promise((release) => {
            s.unlock = release;
            ok(true);
          });
        })
        .catch(fail),
    );
  }
  function pulse(s, d) {
    if (s !== session) return;
    panic.textContent =
      "■ Stopp   " + (d.lead ? "Einzählen · " : "") + d.beat + " · " + d.bpm;
    panic.dataset.strong = d.beat === 1 ? "yes" : "no";
    panic.classList.add("pulse");
    clearTimeout(s.flash);
    s.flash = setTimeout(() => {
      if (session === s) panic.classList.remove("pulse");
    }, 90);
    clearTimeout(s.timeout);
    s.timeout = setTimeout(() => {
      if (session === s) stop("Klick unterbrochen – erneut starten");
    }, 3500);
  }
  // Silent mode needs no audio permissions. Keep a monotonic beat deadline.
  function visualClock(s) {
    s.silent = true;
    let next = performance.now(),
      beat = 0,
      beats = config().beats,
      lead = beats * prefs().count;
    function frame(now) {
      if (session !== s) return;
      if (now >= next) {
        if (beats !== config().beats) {
          beats = config().beats;
          beat = lead = 0;
        }
        const period = 60000 / tempo;
        const elapsed = Math.floor((now - next) / period);
        beat = (beat + elapsed) % beats;
        lead = Math.max(0, lead - elapsed);
        pulse(s, { lead, beat: beat + 1, bpm: tempo });
        next += (1 + elapsed) * period;
        beat = (beat + 1) % beats;
        if (lead) lead--;
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    keepAwake(s);
  }
  async function start(test = false) {
    if (session || !live() || (!test && !Tempo.valid(tempo))) return;
    const s = (session = { test });
    panic.textContent = "■ Stopp · Start …";
    alertBox.hidden = true;
    display();
    s.timeout = setTimeout(() => {
      if (session === s) stop("Audio nicht verfügbar");
    }, 7000);
    try {
      if (prefs().visual) {
        visualClock(s);
        return;
      }
      if (!ctx || ctx.state === "closed") {
        ctx = new AudioContext({ latencyHint: "interactive" });
        loaded = null;
        ctx.onstatechange = () => {
          if (session?.node && ctx.state !== "running")
            stop("Audio unterbrochen – erneut starten");
        };
      }
      await ctx.resume();
      if (s !== session) return;
      if (!(await claim(s))) {
        if (session === s) stop("Klick in anderem Fenster aktiv");
        return;
      }
      if (session !== s) return;
      if (!ctx.audioWorklet) throw Error();
      await (loaded ??= ctx.audioWorklet
        .addModule("./click-worklet.js")
        .catch((e) => {
          loaded = null;
          throw e;
        }));
      if (session !== s) return;
      if (ctx.state !== "running") throw Error();
      const node = (s.node = new AudioWorkletNode(ctx, "stage-click", {
        numberOfInputs: 0,
        numberOfOutputs: 1,
        outputChannelCount: [1],
        processorOptions: test
          ? {
              ...prefs(),
              bpm: 120,
              beats: 4,
              count: 0,
              division: 1,
              test: true,
            }
          : config(),
      }));
      s.gain = ctx.createGain();
      s.gain.gain.value = 0;
      node.port.onmessage = (e) => {
        if (session === s) {
          if (e.data.end) stop();
          else pulse(s, e.data);
        }
      };
      node.onprocessorerror = () => {
        if (session === s) stop("Klick unterbrochen");
      };
      node.connect(s.gain).connect(ctx.destination);
      volume();
      keepAwake(s);
    } catch {
      if (session === s)
        stop(
          "Audio nicht verfügbar – Offline-Installation und Audiofreigabe prüfen",
        );
    }
  }
  addEventListener("pagehide", () => stop());
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && session) stop("Klick im Hintergrund gestoppt");
  });
  function close() {
    if (batch) batch.cancel = true;
    layer.hidden = true;
    editing = null;
    fromLibrary = false;
  }
  function leave() {
    stop();
    close();
    activeSong = activeRecord = null;
    alertBox.hidden = true;
  }
  function sync() {
    if (!live()) return;
    const k = key(),
      r = k && record(k);
    if (activeSong === k && activeRecord === r) return;
    close();
    activeSong = k;
    activeRecord = r;
    if (session?.test || !r || prefs().change === "stop") stop();
    if (!session || prefs().change !== "hold") {
      tempo = r?.live || r?.bpm || null;
      meter = r?.meter || "4/4";
      if (!tempo && session) stop("Kein Tempo hinterlegt");
      update();
    }
    $("tempoChip").disabled = !r;
    display();
  }

  function groups() {
    const map = new Map();
    for (const s of state.sets)
      for (const k of s.ids) {
        const id = state.songs[k].tempoId;
        if (!map.has(id))
          map.set(id, { r: record(k), keys: new Set(), sets: new Set() });
        const g = map.get(id);
        g.keys.add(k);
        g.sets.add(s);
      }
    for (const k in state.songs) {
      const id = state.songs[k].tempoId;
      if (!map.has(id))
        map.set(id, { r: record(k), keys: new Set(), sets: new Set() });
      map.get(id).keys.add(k);
    }
    return map;
  }
  const status = (r) =>
    r.status === "manual"
      ? "Bestätigt"
      : r.status === "auto"
        ? "Automatisch"
        : r.candidates.length
          ? "Bitte auswählen"
          : "Offen";
  function list() {
    const q = Tempo.clean($("tQuery").value),
      filter = $("tStatus").value,
      set = $("tSet").value;
    const rows = $("tRows");
    rows.replaceChildren();
    for (const g of groups().values()) {
      const { r, sets, keys } = g;
      if (set && ![...sets].some((s) => s.id === set)) continue;
      if (
        (filter === "missing" && r.bpm) ||
        (filter === "manual" && r.status !== "manual") ||
        (filter === "review" && (r.status === "manual" || !r.candidates.length))
      )
        continue;
      const names = [...keys].map((k) =>
        [state.songs[k].name, state.songs[k].tempoLabel]
          .filter(Boolean)
          .join(" · "),
      );
      if (q && !names.some((n) => Tempo.clean(n).includes(q))) continue;
      const k = [...keys][0];
      const b = button("", () => edit(k));
      const info = document.createElement("span"),
        sub = document.createElement("small"),
        value = document.createElement("b");
      info.textContent = names[0];
      sub.textContent = [...sets].map((s) => s.name).join(" · ") || "Ohne Set";
      info.append(sub);
      value.textContent =
        (r.bpm || "—") +
        "  ·  " +
        r.meter +
        (r.live ? "  / Live " + r.live : "");
      const tag = document.createElement("small");
      tag.textContent = status(r);
      value.append(tag);
      b.append(info, value);
      rows.append(b);
    }
    if (!rows.children.length) rows.textContent = "Keine passenden Songs";
  }
  function library() {
    fromLibrary = true;
    editing = null;
    layer.hidden = false;
    layer.classList.remove("compact");
    $("tempoShelf").hidden = false;
    $("tempoEdit").hidden = true;
    $("tSet").replaceChildren(
      new Option("Alle Sets", ""),
      ...state.sets.map((s) => new Option(s.name, s.id)),
    );
    $("tProgress").textContent = groups().size + " Songs · Suche in Dateien";
    list();
  }
  function scan(g) {
    Tempo.research(
      g.r,
      [...g.keys].map((k) => Tempo.describe(state.songs[k], k)),
      true,
      Catalog.index(state.bpmTable),
    );
  }
  async function collect() {
    if (batch) {
      batch.cancel = true;
      return;
    }
    const job = (batch = { cancel: false }),
      todo = [...groups().values()].filter((g) => !g.r.bpm);
    let n = 0;
    $("tCsv").disabled = true;
    $("tScan").textContent = "Abbrechen";
    $("tRows").inert = true;
    try {
      for (const g of todo) {
        if (job.cancel) break;
        scan(g);
        $("tProgress").textContent = ++n + " / " + todo.length;
        if (n % 5 === 1)
          await new Promise((resolve) => setTimeout(resolve, 30));
      }
      if (n) await persist();
      $("tProgress").textContent =
        (job.cancel ? "Abgebrochen · " : "Geprüft · ") +
        n +
        " / " +
        todo.length +
        " · " +
        todo.filter((g) => g.r.bpm).length +
        " eindeutig";
    } finally {
      $("tCsv").disabled = false;
      batch = null;
      $("tRows").inert = false;
      $("tScan").textContent = "Fehlende BPM suchen";
      list();
    }
  }
  on("tScan", collect);
  on("tDone", close);
  for (const id of ["tQuery", "tSet", "tStatus"]) $(id).oninput = list;
  function part(p = {}) {
    const row = document.createElement("div");
    row.className = "tRow";
    row.innerHTML =
      '<input placeholder="Abschnitt" maxlength="70"><input type="number" placeholder="BPM" inputmode="numeric">';
    row.children[0].value = p.name || "";
    row.children[1].value = p.bpm || "";
    row.append(button("×", () => row.remove()));
    $("tParts").append(row);
  }
  function choose(n) {
    if (!Tempo.valid(n)) return;
    $("tValue").value = n;
    if (!fromLibrary) {
      tempo = n;
      update();
    }
  }
  function unit() {
    $("tUnit").textContent = $("tMeter").value.endsWith("/8")
      ? "BPM je punktierter Viertel · 3 Klicks für Achtel"
      : "BPM je Viertelnote";
  }
  function info() {
    const r = record(editing);
    const group = groups().get(state.songs[editing].tempoId);
    $("tLinks").hidden = !fromLibrary || group.keys.size < 2;
    $("tLinked").replaceChildren();
    if (!$("tLinks").hidden)
      for (const k of group.keys) {
        const label =
          state.songs[k].name +
          " · " +
          ([...group.sets]
            .filter((s) => s.ids.includes(k))
            .map((s) => s.name)
            .join(", ") || "Ohne Set");
        $("tLinked").append(
          button(label + " · Trennen", () => {
            if (
              !confirm(
                label +
                  " künftig separat verwalten? Bisherige Werte werden kopiert. Ungespeicherte Eingaben werden verworfen.",
              )
            )
              return;
            const id = "own:" + crypto.randomUUID();
            state.tempos[id] = structuredClone(r);
            state.songs[k].tempoId = id;
            const all = groups();
            scan(all.get(id));
            scan(
              all.get(
                state.songs[[...group.keys].find((other) => other !== k)]
                  .tempoId,
              ),
            );
            persist(true);
            edit(k);
          }),
        );
      }
    $("tInfo").textContent =
      status(r) +
      (r.source ? " · " + r.source : "") +
      " · " +
      group.sets.size +
      " Sets";
    $("tSong").querySelector("summary").textContent =
      "Songtempo · " + (r.bpm || "—") + " · " + status(r);
    $("tSuggestions").replaceChildren(
      ...r.candidates.map((c) =>
        button(c.bpm + " · " + c.source, () => {
          $("tBase").value = c.bpm;
          choose(c.bpm);
        }),
      ),
    );
    $("tJump").replaceChildren();
    if (r.parts.length && !fromLibrary) {
      if (r.live || r.bpm)
        $("tJump").append(
          button("Basis " + (r.live || r.bpm), () => choose(r.live || r.bpm)),
        );
      for (const p of r.parts)
        $("tJump").append(button(p.name + " " + p.bpm, () => choose(p.bpm)));
    }
  }
  function edit(k = key()) {
    if (!k || batch) return;
    if (!fromLibrary && editing === k && !layer.hidden) return close();
    editing = k;
    const r = record(k);
    layer.hidden = false;
    layer.classList.toggle("compact", !fromLibrary);
    $("tempoShelf").hidden = true;
    $("tempoEdit").hidden = false;
    $("tempoEdit").querySelector(".tScroll").scrollTop = 0;
    $("tName").textContent = [state.songs[k].name, state.songs[k].tempoLabel]
      .filter(Boolean)
      .join(" · ");
    $("tLinks").open = false;
    $("tUse").parentElement.hidden = fromLibrary;
    $("tValue").parentElement.hidden = fromLibrary;
    $("tValue").value = (fromLibrary ? r.live || r.bpm : tempo) || "";
    $("tBase").value = r.bpm || "";
    $("tLive").value = r.live || "";
    $("tMeter").value = fromLibrary ? r.meter : meter;
    $("tTest").hidden = fromLibrary;
    $("tStart").hidden = fromLibrary;
    $("tempoEdit").querySelector("details:last-child").open = false;
    $("tSong").open = fromLibrary;
    $("tResult").textContent = "";
    $("tParts").replaceChildren();
    r.parts.forEach(part);
    info();
    unit();
    const tap = Tempo.tap();
    $("tTake").disabled = true;
    $("tTap").textContent = "TAP";
    function hit() {
      const n = tap(performance.now());
      $("tTap").textContent = "TAP · " + (n || "…");
      $("tTake").disabled = !n;
      if (n) {
        $("tTake").dataset.bpm = n;
        choose(n);
      }
    }
    $("tTap").onpointerdown = (e) => {
      if (e.isPrimary && e.button === 0) hit();
    };
    $("tTap").onclick = (e) => {
      if (!e.detail) hit();
    };
    for (const [id, field] of Object.entries(options)) {
      const el = $("t" + id);
      el[el.type === "checkbox" ? "checked" : "value"] = prefs()[field];
    }
  }
  const options = {
    Boost: "boost",
    Normal: "normal",
    Emphasis: "emphasis",
    Volume: "volume",
    Visual: "visual",
    Accent: "accent",
    Sound: "sound",
    Division: "division",
    Count: "count",
    Change: "change",
  };
  for (const [id, field] of Object.entries(options)) {
    const el = $("t" + id);
    el.oninput = () => {
      if (
        (field === "boost" || (session?.test && field !== "volume")) &&
        session
      )
        stop();
      prefs()[field] =
        el.type === "checkbox"
          ? el.checked
          : typeof prefs()[field] === "number"
            ? +el.value
            : el.value;
      if (session?.silent && !prefs().visual) stop("Für Ton erneut starten");
      volume();
      update();
    };
    el.onchange = () => persist();
  }
  function save(origin) {
    const r = record(editing);
    const bpm = +$("tBase").value || null,
      liveValue = +$("tLive").value || null;
    const parts = Array.from($("tParts").children, (row) => ({
      name: row.children[0].value.trim(),
      bpm: +row.children[1].value,
    }));
    if (
      ["tBase", "tLive"].some(
        (id) =>
          $(id).validity.badInput ||
          ($(id).value && !Tempo.valid(+$(id).value)),
      ) ||
      parts.some((p) => !p.name || !Tempo.valid(p.bpm))
    ) {
      $("tResult").textContent =
        "Bitte 30–300 BPM und Abschnittsnamen eingeben";
      return;
    }
    const same = bpm === r.bpm;
    if (
      origin === "tap" &&
      r.status === "manual" &&
      !same &&
      !confirm("Bestätigte " + r.bpm + " BPM durch " + bpm + " BPM ersetzen?")
    )
      return;
    Object.assign(r, {
      bpm,
      live: liveValue,
      meter: $("tMeter").value,
      parts,
      status: bpm ? "manual" : "pending",
      source: bpm
        ? origin === "tap"
          ? "Tap"
          : same && r.source
            ? r.source
            : r.candidates.find((c) => c.bpm === bpm)?.source || "Manuell"
        : "",
    });
    persist();
    if (!fromLibrary) {
      meter = r.meter;
      tempo = r.live || r.bpm;
      if (!tempo) stop();
      $("tValue").value = tempo || "";
      choose(tempo);
      display();
    }
    info();
    $("tResult").textContent = "Übernommen · gilt in allen zugeordneten Sets";
  }
  on("tSave", save);
  on("tTake", () => {
    $("tBase").value = $("tTake").dataset.bpm;
    $("tSong").open = true;
    save("tap");
  });
  on("tUse", () => ($("tBase").value = $("tValue").value));
  on("tUseLive", () => ($("tLive").value = $("tValue").value));
  on("tAdd", () => part());
  on("tFind", () => {
    const g = groups().get(state.songs[editing].tempoId);
    scan(g);
    persist();
    info();
    if (g.r.status === "auto") $("tBase").value = g.r.bpm;
    $("tResult").textContent = g.r.candidates.length
      ? "Treffer siehe oben"
      : "Keine eindeutige BPM-Angabe";
  });
  $("tMeter").replaceChildren(
    ...Object.keys(Tempo.meters).map((m) => new Option(m, m)),
  );
  $("tMeter").onchange = () => {
    unit();
    if (!fromLibrary) {
      meter = $("tMeter").value;
      update();
    }
  };
  for (const [id, d] of [
    ["tLess", -1],
    ["tMore", 1],
  ])
    on(id, () => choose((+$("tValue").value || tempo || 100) + d));
  $("tValue").onchange = () => choose(+$("tValue").value);
  on("tTest", () => {
    if (session) return stop();
    if (prefs().visual) return alert("Nur visuell ausschalten.");
    start(true);
  });
  on("tStart", () => {
    if (session) return stop();
    if (!Tempo.valid(+$("tValue").value)) {
      $("tValue").focus();
      $("tValue").placeholder = "30–300";
      return;
    }
    choose(+$("tValue").value);
    start();
  });
  on("tClose", () => {
    if (!fromLibrary) return close();
    editing = null;
    $("tempoEdit").hidden = true;
    $("tempoShelf").hidden = false;
    list();
  });
  layer.onclick = (e) => {
    if (e.target === layer) close();
  };
  return { library, sync, leave, edit };
})();
