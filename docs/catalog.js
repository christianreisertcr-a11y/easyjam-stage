// Optional, private CSV. No URL from a file is opened by the app.
const Catalog = (() => {
  const accepts = (name) => /^easyjam-bpm\.csv$/i.test(name);
  function parse(input) {
    const text = input
      .replace(/^\uFEFF/, "")
      .replace(/\r\n?/g, "\n")
      .trim();
    const sep = text.split("\n")[0].includes(";") ? ";" : ",";
    const rows = [];
    let row = [],
      field = "",
      quoted = false,
      closed = false;
    for (let i = 0; i <= text.length; i++) {
      const c = text[i] ?? "\n";
      if (quoted) {
        if (c !== '"') field += c;
        else if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          quoted = false;
          closed = true;
        }
      } else if (c === sep || c === "\n") {
        row.push(field.trim());
        field = "";
        closed = false;
        if (c === "\n") {
          if (row.some(Boolean)) rows.push(row);
          row = [];
        }
      } else if (c === '"' && !field && !closed) quoted = true;
      else if (closed || c === '"')
        throw Error(
          "CSV-Anführungszeichen in Zeile " + (rows.length + 1) + " prüfen.",
        );
      else field += c;
    }
    if (quoted || text.includes("\uFFFD"))
      throw Error("Bitte als gültige UTF-8-CSV exportieren.");
    const header = rows.shift()?.map((s) => s.toLowerCase()) || [];
    const title = header.indexOf("titel"),
      artist = header.indexOf("interpret"),
      tempo = header.indexOf("bpm");
    if (title < 0 || tempo < 0 || new Set(header).size !== header.length)
      throw Error(
        "BPM-Liste braucht eindeutige Spalten Titel, Interpret und BPM.",
      );
    const result = rows.map((r, i) => {
      if (
        r.length !== header.length ||
        !r[title] ||
        (r[tempo] && (!/^\d{2,3}$/.test(r[tempo]) || !Tempo.valid(+r[tempo])))
      )
        throw Error(
          "BPM-Liste · Zeile " +
            (i + 2) +
            " prüfen. BPM von 30 bis 300 oder leer.",
        );
      return {
        title: r[title],
        artist: r[artist] || "",
        bpm: +r[tempo] || null,
      };
    });
    index(result);
    if (!result.some((r) => r.bpm)) throw Error("Keine BPM in der Liste.");
    return result;
  }
  function index(rows = []) {
    requireValid(Array.isArray(rows) && rows.length <= 10000, "BPM-Liste");
    const map = new Map();
    for (const r of rows) {
      requireValid(
        r &&
          typeof r.title === "string" &&
          r.title.length <= 300 &&
          Tempo.clean(r.title) &&
          typeof r.artist === "string" &&
          r.artist.length <= 300 &&
          (r.bpm === null || Tempo.valid(r.bpm)),
        "BPM-Zeile",
      );
      const id = Tempo.clean(r.title);
      if (!map.has(id)) map.set(id, new Map());
      const matches = map.get(id),
        artist = Tempo.clean(r.artist);
      if (matches.has(artist)) throw Error("Doppelte BPM-Zeile für " + r.title);
      matches.set(artist, r);
    }
    return map;
  }
  function match(d, map) {
    const name = d.file
      .replaceAll("_", " ")
      .replace(/\s+Kopie(?:\s*\d+)?\s*$/i, "")
      .trim();
    const title = name.replace(
      /^(?:\d+\.\d+\s+|0*\d{1,2}[. –-]+|0*\d{1,2}(?=[a-z]))/i,
      "",
    );
    const keys = [name, title, d.title].map(Tempo.clean);
    const group = keys.map((k) => map.get(k)).find(Boolean);
    if (!group) return;
    const artist = Tempo.clean(d.artist);
    if (artist) return group.get(artist) || group.get("");
    if (group.size === 1) return group.values().next().value;
  }
  async function apply(file) {
    if (file.size > 2e6) throw Error("BPM-Liste größer als 2 MB.");
    const rows = parse(await file.text());
    const table = index(rows),
      matched = new Set(),
      locked = new Set();
    for (const [k, s] of Object.entries(state.songs)) {
      const row = match(Tempo.describe(s, k), table);
      if (!row?.bpm) continue;
      matched.add(row);
      if (state.tempos[s.tempoId]?.status === "manual") locked.add(s.tempoId);
    }
    state.bpmTable = rows;
    return (
      "BPM-Liste · " +
      matched.size +
      " von " +
      rows.filter((r) => r.bpm).length +
      " Angaben zugeordnet · " +
      locked.size +
      " bestätigte Werte geschützt"
    );
  }
  function pick() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".csv,text/csv";
    input.onchange = () => {
      const file = input.files[0];
      if (!file) return;
      exclusive(async () => {
        const summary = await apply(file);
        if (
          !(await review(
            "BPM-Liste übernehmen?",
            [
              summary,
              "Die Tabelle ersetzt die bisherige lokale Liste. Fehlende Vorschläge entfallen. Bestätigte Werte und Live-Tempi bleiben erhalten.",
            ],
            [],
            "Liste übernehmen",
          ))
        )
          throw cancelled;
        return { lines: [summary], title: "BPM-Liste", view: "home" };
      });
    };
    input.click();
  }
  return { accepts, index, match, apply, pick, parse };
})();
