// Conservative chord tokens: ambiguous natural-language words require musical context.
const Player = (() => {
  const root = "(?:[A-H](?:is|es|#|b|♯|♭)?|As|Es)";
  const re = new RegExp(
    "^(?:" +
      root +
      "(?:maj|min|moll|dur|sus|add|dim|aug|[0-9+#b♭♯°øΔm()-]|,|no)*(?:/" +
      root +
      "|/\\d+)?|N\\.?C\\.?)$",
    "i",
  );
  function parse(l) {
    const found = [];
    for (const m of l.matchAll(/\[[^\[\]\s]+\]|[^\s|:;\[\]]+/g)) {
      const token = m[0]
        .replace(/^[[(]+|[\],.]+$/g, "")
        .replace(/\)$/, (s) => (m[0].slice(1).includes("(") ? s : ""));
      const pieces = token.split(/(?=[A-H])/);
      if (
        token === m[0] &&
        !token.includes("/") &&
        pieces.length > 1 &&
        pieces.every((t) =>
          /^[A-H](?:is|es|b|#|♭|♯)?(?:m|maj|min|sus|add|dim|aug)?\d*$/.test(t),
        ) &&
        (l.split(/[\s|]+/).filter((t) => t && re.test(t)).length >= 2 ||
          (l.trim() === token && /m|\d/.test(token)))
      ) {
        let start = m.index;
        for (const piece of pieces) {
          found.push({
            start,
            end: start + piece.length,
            raw: piece,
            token: piece,
            joined: true,
          });
          start += piece.length;
        }
        continue;
      }
      if (
        token &&
        re.test(token) &&
        !/^(?:hmm|bam|cam|dam|gag|ham|hab|gab|dem|he|be|emmm|bbq)$/i.test(token)
      ) {
        found.push({
          start: m.index,
          end: m.index + m[0].length,
          raw: m[0],
          token,
        });
      }
    }
    function strip(tokens) {
      let s = l;
      for (const m of tokens.slice().reverse())
        s = s.slice(0, m.start) + " ".repeat(m.end - m.start) + s.slice(m.end);
      return s;
    }
    const music =
      /\b(pause|break|fill|stop|intro|verse|refrain|solo|bridge|chorus|dum|takt|repeat|outro|einsatz|rit|drums|instrumental|strophe|mal)\b|\d+\s*x|x\s*\d+|\|/i;
    const other = strip(found);
    const context = music.test(other) || !/[a-zäöü]/i.test(other);
    const run =
      found.length > 1 &&
      found.some((m) => !/^(am|es|as|ab|a)$/i.test(m.token));
    const tokens = found.filter(
      (m) =>
        ((context || run) &&
          !(
            /^(am|es|as|ab|a)$/i.test(m.token) &&
            /\b(abend|morgen|ende|anfang|montag|dienstag|mittag|tag|ist|war|the|little|love)\b/i.test(
              other,
            )
          )) ||
        /^\[.+\]$/.test(m.raw) ||
        (found.length > 1 && !/^(am|es|as|ab|a)$/i.test(m.token)) ||
        /[0-9#♯♭/]|maj|sus|dim|aug|add/i.test(m.token),
    );
    const rest = strip(tokens);
    const pure = !!tokens.length && !rest.replace(/[\s|:–-]/g, "");
    return {
      tokens,
      pure,
      rest: pure
        ? ""
        : tokens
            .reduceRight((s, m) => s.slice(0, m.start) + s.slice(m.end), l)
            .replace(/^[ |:]+|[ |:]+$/g, "")
            .replace(/ {2,}/g, " "),
    };
  }
  function lines(text) {
    const raw = text.replace(/\t/g, "    ").split(/\r?\n/);
    const out = [];
    for (const l of raw) {
      const p = parse(l);
      if (state.hideChords && p.tokens.length) {
        if (p.rest) out.push(p.rest);
        continue;
      }
      out.push(l);
    }
    return out;
  }
  function paint(p, l) {
    const { tokens } = parse(l);
    if (!tokens.length || state.hideChords) {
      p.textContent = l || " ";
      return;
    }
    let i = 0;
    for (const m of tokens) {
      p.append(m.joined && i === m.start && i > 0 ? " " : l.slice(i, m.start));
      const b = document.createElement("span");
      b.style.color = "#83e5c1";
      b.textContent = m.raw;
      p.append(b);
      i = m.end;
    }
    p.append(l.slice(i));
  }
  const bar = document.createElement("div");
  bar.id = "ride";
  bar.hidden = true;
  bar.innerHTML =
    '<button id="slower" aria-label="Langsamer">−</button><output id="rideRate"></output><button id="rideRun">Start</button><button id="faster" aria-label="Schneller">+</button><button id="rideChords">Akkorde</button><button id="rideHide" aria-label="Leiste schließen">×</button>';
  document.querySelector("nav").after(bar);
  for (const id of ["rideRun", "rideChords"]) {
    $(id).classList.add("liveonly");
    $("scrollOpen").before($(id));
  }
  $("rideHide").insertAdjacentHTML(
    "beforebegin",
    '<label>Vorlauf <select id="leadSpace"><option value="0">Aus</option><option value="15">15 %</option><option value="30">30 %</option><option value="50">50 %</option></select></label>',
  );
  $("leadSpace").onchange = () => {
    if (!song()) return;
    song().leadSpace = Number($("leadSpace").value);
    pause();
    renderSheet();
    sc.scrollTop = 0;
    persist();
  };
  let frame,
    active,
    prev = 0,
    pos = 0,
    actual = 0,
    drag = false;
  const sc = $("sheet");
  const rate = () => song()?.speed || 1;
  const bpm = () => {
    const r = state.tempos?.[song()?.tempoId];
    return r?.live || r?.bpm;
  };
  function draw() {
    $("rideRate").textContent = Math.round(rate() * 100) + " %";
    $("scrollOpen").setAttribute("aria-expanded", String(!bar.hidden));
    $("scrollOpen").title = "Scrolltempo und Vorlauf";
    $("leadSpace").value = String(song()?.leadSpace || 0);
    $("rideRun").textContent = frame ? "Ⅱ" : "▶";
    $("rideRun").setAttribute(
      "aria-label",
      frame ? "Scrollen pausieren" : "Scrollen starten",
    );
    $("rideChords").textContent = state.hideChords ? "Akkorde +" : "Akkorde −";
    $("rideChords").title = state.hideChords
      ? "Akkorde zeigen"
      : "Akkorde ausblenden";
    $("rideRun").title =
      (bpm() || 100) + " BPM" + (bpm() ? "" : " · Ersatztempo");
  }
  function pause() {
    cancelAnimationFrame(frame);
    frame = 0;
    prev = 0;
    draw();
  }
  function stop() {
    pause();
    bar.hidden = true;
    draw();
  }
  function sync(k) {
    if (active !== k) {
      stop();
      active = k;
    }
    draw();
  }
  function tick(now) {
    const dt = prev ? Math.min(80, now - prev) : 0;
    prev = now;
    if (drag || actual !== sc.scrollTop) pos = sc.scrollTop;
    if (!drag) {
      pos += (dt * (bpm() || 100) * rate()) / 8000;
      sc.scrollTop = pos;
      actual = sc.scrollTop;
      if (actual + sc.clientHeight >= sc.scrollHeight - 1) {
        pause();
        return;
      }
    }
    frame = requestAnimationFrame(tick);
  }
  function toggle(on) {
    state.hideChords = on;

    const ratio = sc.scrollTop / Math.max(1, sc.scrollHeight - sc.clientHeight);
    if (song() && ["txt", "rtf"].includes(song().ext)) {
      renderSheet();
      sc.scrollTop = ratio * (sc.scrollHeight - sc.clientHeight);
    }
    draw();
    persist();
  }
  function open() {
    bar.hidden = !bar.hidden;
    draw();
  }
  $("rideHide").onclick = () => {
    bar.hidden = true;
    draw();
  };
  $("rideChords").onclick = () => toggle(!state.hideChords);
  $("rideRun").onclick = () => {
    if (frame) return pause();
    if (!song() || song().ext === "pdf")
      return alert("Automatisches Scrollen ist für Text und Bilder verfügbar.");
    if (sc.scrollHeight <= sc.clientHeight + 1)
      return alert("Der Song passt bereits ins Fenster.");
    if (sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 1) sc.scrollTop = 0;
    pos = actual = sc.scrollTop;
    frame = requestAnimationFrame(tick);
    draw();
  };
  for (const [id, d] of [
    ["slower", -1],
    ["faster", 1],
  ])
    $(id).onclick = () => {
      if (song()) {
        song().speed = Math.min(
          8,
          Math.max(0.1, Math.round(rate() * 10 + d) / 10),
        );
        persist();
        draw();
      }
    };
  sc.addEventListener("touchstart", () => (drag = true), { passive: true });
  for (const event of ["touchend", "touchcancel"])
    sc.addEventListener(event, (e) => (drag = !!e.touches.length));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });
  return { open, stop, sync, parse, paint, lines, toggle };
})();
