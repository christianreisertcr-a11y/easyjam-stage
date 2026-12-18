// Song keys belong to a set. A tempoId points to repertoire-wide metadata.
const Tempo = (() => {
  const meters = {
    "4/4": 4,
    "3/4": 3,
    "6/8": 2,
    "2/4": 2,
    "5/4": 5,
    "7/4": 7,
    "12/8": 4,
  };
  const defaults = {
    sound: "Holz",
    volume: 32,
    visual: false,
    accent: true,
    division: 1,
    count: 0,
    change: "stop",
  };
  const valid = (n) => Number.isInteger(n) && n >= 30 && n <= 300;
  const mark =
    /(?:\b(?:bpm|tempo|metronom)[\s_]*[:=–-]?[\s_]*|♩\s*=\s*)(\d{2,3})(?!\d|[.,]\d)|(?:^|[^\d.,])(\d{2,3})[\s_]*bpm(?=$|[^a-z])/giu;
  const clean = (s) =>
    s
      .normalize("NFKD")
      .toLowerCase()
      .replace(/ß/g, "ss")
      .replace(/&/g, "and")
      .replace(/[^\p{L}\d]/gu, "")
      .replace(/\p{M}/gu, "");
  function describe(s, k) {
    let text = s.text || "";
    if (s.ext === "rtf") {
      try {
        text = /bpm|tempo|artist|interpret|title|titel|metronom|\\u983/i.test(
          text,
        )
          ? rtf(text).textContent
          : "";
      } catch {
        text = "";
      }
    }
    const header = text.slice(0, 1200);
    const artist =
      header
        .match(
          /^[\s{[]*(?:artist|interpret|künstler)\s*[:=]\s*([^\n\r}\]]+)/im,
        )?.[1]
        ?.trim() || "";
    const file = s.name
      .replaceAll("_", " ")
      .replace(mark, " ")
      .replace(/[\s_()[\]-]+$/g, "");
    // Strip one ordering prefix only. Preserve numeric titles and isolate special versions.
    const name =
      /^\s*(\d{2,4}s\b|99\s+luftballons|500\s+miles|4\s+non blondes|\d+\s*$)/i.test(
        file,
      )
        ? file
        : norm(file);
    const title =
      header
        .match(/^[\s{[]*(?:title|titel)\s*[:=]\s*([^\n\r}\]]+)/im)?.[1]
        ?.trim() || name;
    const special =
      /medley|\bmix\b|90s no|broken holiday|black parade|hit[\s_-]*mix|(?:^|[^a-z])(?:live|remix|cover|acoustic|akustik|arrangement|mashup)(?:$|[^a-z])/i.test(
        file + " " + title,
      );
    const base =
      clean(title.replace(mark, " ").replace(/\s+kopie(?:\s*\d+)?$/i, "")) ||
      clean(name);
    const id =
      special || !base ? "version:" + k : "song:" + base + ":" + clean(artist);
    return { id, special, artist, title, file: s.name, text };
  }
  // Providers return evidence, never guesses based on genre or meter.
  const sources = [
    { name: "Dateiname", read: (d) => d.file.replaceAll("_", " ") },
    { name: "Chordsheet", read: (d) => d.text },
  ];
  function research(record, descriptions, force = false, table = new Map()) {
    const evidence = new Map();
    for (const d of descriptions)
      for (const source of sources) {
        const input = source.read(d);
        for (const m of input.matchAll(
          /(?:\b(?:bpm|tempo)\s*[:=]?\s*(\d{2,3})\s*[-–/]\s*(\d{2,3})|\b(\d{2,3})\s*[-–/]\s*(\d{2,3})\s*bpm\b)/giu,
        )) {
          for (const n of m.slice(1).map(Number))
            if (valid(n)) evidence.set(n, source.name);
        }
        for (const m of input.matchAll(mark)) {
          const n = +(m[1] || m[2]);
          if (valid(n) && !evidence.has(n)) evidence.set(n, source.name);
        }
      }
    for (const d of descriptions) {
      const entry = Catalog.match(d, table);
      if (entry?.bpm && !evidence.has(entry.bpm))
        evidence.set(
          entry.bpm,
          "BPM-Liste" + (entry.artist ? " · " + entry.artist : ""),
        );
    }
    const candidates = Array.from(evidence, ([bpm, source]) => ({
      bpm,
      source,
    }));
    const signature = JSON.stringify([
      descriptions.some((d) => d.special),
      candidates,
    ]);
    if (!force && record.checked === signature) return;
    record.checked = signature;
    record.candidates = candidates;
    if (record.status === "manual") return;
    const auto =
      candidates.length === 1 && !descriptions.some((d) => d.special);
    record.bpm = auto ? candidates[0].bpm : null;
    record.source = auto ? candidates[0].source : "";
    record.status = auto ? "auto" : "pending";
  }
  function check(r) {
    const value = (n) => n === null || valid(n);
    requireValid(
      r &&
        value(r.bpm) &&
        value(r.live) &&
        Object.hasOwn(meters, r.meter) &&
        typeof r.meter === "string" &&
        typeof r.source === "string" &&
        ["auto", "manual", "pending"].includes(r.status) &&
        (r.status === "pending" ? r.bpm === null : valid(r.bpm)) &&
        Array.isArray(r.parts) &&
        r.parts.every(
          (p) =>
            p && typeof p.name === "string" && p.name.trim() && valid(p.bpm),
        ) &&
        Array.isArray(r.candidates) &&
        r.candidates.every(
          (c) => c && valid(c.bpm) && typeof c.source === "string",
        ),
      "Tempo",
    );
  }
  function prepare(x) {
    if (x.tempos === undefined) x.tempos = {};
    if (x.metroPrefs === undefined) x.metroPrefs = { ...defaults };
    const p = x.metroPrefs;
    if(p){p.boost??=false;p.normal??=85;p.emphasis??=100}
    requireValid(
      p && typeof p.boost==='boolean'&&[p.normal,p.emphasis].every(v=>Number.isFinite(v)&&v>=0&&v<=100)&&
        typeof p.visual === "boolean" &&
        typeof p.accent === "boolean" &&
        ["Holz", "Ping", "Tick"].includes(p.sound) &&
        [1, 2, 3, 4].includes(p.division) &&
        [0, 1, 2].includes(p.count) &&
        ["stop", "next", "hold"].includes(p.change) &&
        Number.isFinite(p.volume) &&
        p.volume >= 0 &&
        p.volume <= 100,
      "Metronom",
    );
    requireValid(
      x.tempos && typeof x.tempos === "object" && !Array.isArray(x.tempos),
      "BPM",
    );
    for (const [id, r] of Object.entries(x.tempos)) {
      requireValid(/^(song|version|own):.+/.test(id), "Song-ID");
      check(r);
    }
    const groups = new Map(),
      table = Catalog.index(x.bpmTable);
    for (const [k, s] of Object.entries(x.songs)) {
      const d = describe(s, k);
      s.tempoLabel = d.artist || Catalog.match(d, table)?.artist || "";
      if (s.tempoId === undefined) s.tempoId = d.id;
      const id = s.tempoId;
      requireValid(
        typeof id === "string" && /^(song|version|own):.+/.test(id),
        "BPM-Zuordnung",
      );
      if (!groups.has(id)) groups.set(id, []);
      groups.get(id).push(d);
    }
    for (const [id, ds] of groups) {
      const r = (x.tempos[id] ??= {
        bpm: null,
        meter: "4/4",
        live: null,
        source: "",
        status: "pending",
        candidates: [],
        parts: [],
      });
      research(r, ds, false, table);
    }
    return x;
  }
  function tap() {
    let last = null,
      intervals = [];
    return (now) => {
      const gap = now - last;
      if (last === null || gap > 2200) {
        intervals = [];
        last = now;
        return null;
      }
      if (gap < 180) return null;
      last = now;
      intervals.push(gap);
      if (intervals.length > 9) intervals.shift();
      const sorted = intervals.slice().sort((a, b) => a - b);
      const median = sorted[Math.floor(sorted.length / 2)];
      const good = intervals.filter(
        (n) => Math.abs(n - median) <= median * 0.22,
      );
      const bpm = Math.round(
        (60000 * good.length) / good.reduce((a, b) => a + b, 0),
      );
      return valid(bpm) ? bpm : null;
    };
  }
  return { prepare, describe, research, tap, meters, valid, clean };
})();
