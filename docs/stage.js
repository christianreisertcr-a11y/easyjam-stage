// Compatibility for Safari without Promise.withResolvers
if(!Promise.withResolvers)Promise.withResolvers=function(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject}};
const $ = (id) => document.getElementById(id),
  files = $("files"),
  folder = $("folder"),
  restore = $("restore");
let db,
  state = { sets: [], songs: {}, notes: {}, zoom: {} },
  sid = null,
  idx = 0,
  url = null;
let queue = Promise.resolve();
function current() {
  return state.sets.find((s) => s.id === sid);
}
function song() {
  return state.songs[current()?.ids[idx]];
}
function key() {
  return current()?.ids[idx];
}
function newSet() {
  let n = prompt("Name des Sets");
  if (!n) return;
  sid = crypto.randomUUID();
  state.sets.push({ id: sid, name: n, ids: [] });
  idx = 0;
  persist();
  render();
}
function renameSet() {
  let s = current();
  if (!s) return;
  let n = prompt("Setname", s.name);
  if (n) {
    s.name = n;
    persist();
    render();
  }
}
function deleteSet() {
  if (
    current() &&
    confirm("Nur dieses Set löschen? Songdateien und Notizen bleiben erhalten.")
  ) {
    state.sets = state.sets.filter((s) => s.id !== sid);
    sid = state.sets[0]?.id;
    idx = 0;
    persist(true);
    render();
  }
}
$("sets").onchange = (e) => {
  sid = e.target.value;
  idx = 0;
  render();
};
function step(d) {
  let a = current()?.ids || [],
    n = idx + d;
  while (
    n >= 0 &&
    n < a.length &&
    document.body.classList.contains("live") &&
    !!current().sourcePath && !current().libraryIds?.includes(a[n]) &&
    a.some((k) => num(state.songs[k].name) !== null) &&
    num(state.songs[a[n]].name) === null
  )
    n += d;
  if (n >= 0 && n < a.length) {
    idx = n;
    render();
  }
}
function move(i, d) {
  let a = current().ids,
    j = i + d;
  if (j < 0 || j >= a.length) return;
  [a[i], a[j]] = [a[j], a[i]];
  idx = j;
  persist();
  render();
}
function remove(i) {
  if (confirm("Song nur aus diesem Set entfernen?")) {
    current().ids.splice(i, 1);
    idx = Math.max(0, Math.min(idx, current().ids.length - 1));
    persist(true);
    render();
  }
}
function read(f) {
  return new Promise((ok, no) => {
    let r = new FileReader();
    const timer=setTimeout(()=>r.abort(),60000);
    r.onloadend=()=>clearTimeout(timer);
    r.onabort=()=>no(Error(f.name+" konnte nicht geladen werden. Bitte offline verfügbar machen und erneut wählen."));
    r.onload = () => ok(r.result);
    r.onerror = () => no(Error(f.name+" kann nicht gelesen werden. Bitte in Dateien vollständig laden."));
    r.readAsDataURL(f);
  });
}
function num(n) {
  let m = n.match(/^\s*(\d+)(?=\s|[.\-–]|[A-Za-zÄÖÜäöü])/);
  return m ? +m[1] : null;
}
function norm(n) {
  return n
    .replace(/^\s*\d+(?=[A-Za-zÄÖÜäöü])/, "")
    .replace(/^\s*\d+\s*[.\-–]?\s+/, "")
    .replace(/^\s*\d+[.\-–]\s*/, "")
    .replace(/_+$/, "")
    .trim()
    .normalize("NFC")
    .toLowerCase();
}
function rtf(t) {
  let out = [],
    stack = [],
    st = { skip: false, uc: 1, cf: 0, b: false, i: false },
    colors = [...t.matchAll(/\\red(\d+)\\green(\d+)\\blue(\d+)/g)].map(
      (m) => `rgb(${m[1]},${m[2]},${m[3]})`,
    ),
    fallback = 0;
  let pre = document.createElement("pre"),
    span = null,
    last = "";
  function emit(v) {
    if (st.skip) return;
    if (fallback) {
      fallback--;
      return;
    }
    let sig = [st.cf, st.b, st.i].join();
    if (sig !== last || !span) {
      span = document.createElement("span");
      let c = colors[st.cf - 1];
      if (
        c &&
        !/rgb\((?:0|16),(?:0|16),(?:0|18)\)/.test(c) &&
        c !== "rgb(255,255,255)"
      )
        span.style.color = c;
      span.style.fontWeight = st.b ? "bold" : "normal";
      span.style.fontStyle = st.i ? "italic" : "normal";
      pre.append(span);
      last = sig;
    }
    span.append(document.createTextNode(v));
  }
  for (let m of t.matchAll(
    /\{|\}|\\(?:'[0-9a-fA-F]{2}|[a-zA-Z]+-?\d* ?|\r?\n|[^a-zA-Z])|[^{}\\\r\n]+/g,
  )) {
    let v = m[0];
    if (v === "{") {
      stack.push({ ...st });
      continue;
    }
    if (v === "}") {
      st = stack.pop() || st;
      continue;
    }
    if (v[0] !== "\\") {
      for (let c of v) emit(c);
      continue;
    }
    if (
      /^\\(?:fonttbl|colortbl|stylesheet|info|pict|object|\*)\b/.test(v) ||
      v === "\\*"
    ) {
      st.skip = true;
      continue;
    }
    if (st.skip) continue;
    if (/^\\'/.test(v)) {
      emit(
        new TextDecoder("windows-1252").decode(
          Uint8Array.of(parseInt(v.slice(2), 16)),
        ),
      );
      continue;
    }
    if (/^\\\r?\n$/.test(v)) {
      emit("\n");
      continue;
    }
    let a = v.match(/^\\([a-z]+)(-?\d+)?/i);
    if (!a) {
      if (["\\{", "\\}", "\\\\"].includes(v)) emit(v[1]);
      continue;
    }
    let n = +a[2];
    switch (a[1]) {
      case "par":
      case "line":
        emit("\n");
        break;
      case "tab":
        emit("\t");
        break;
      case "uc":
        st.uc = n;
        break;
      case "u":
        emit(String.fromCharCode(n & 65535));
        fallback = st.uc;
        break;
      case "cf":
        st.cf = n;
        break;
      case "b":
        st.b = n !== 0;
        break;
      case "i":
        st.i = n !== 0;
        break;
      case "plain":
        st.cf = 0;
        st.b = st.i = false;
        break;
    }
  }
  return pre;
}
function render() {
  renderHome();
  let s = current();
  $("sets").replaceChildren(...state.sets.map((x) => new Option(x.name, x.id)));
  if (s) $("sets").value = s.id;
  let l = $("list");
  l.replaceChildren();
  (s?.ids || []).forEach((k, i) => {
    let row = document.createElement("li");
    row.className =
      (i === idx ? "active " : "") +
      (s.sourcePath && !s.libraryIds?.includes(k) && num(state.songs[k].name) === null &&
      s.ids.some((j) => num(state.songs[j].name) !== null)
        ? "reserve"
        : "");
    let title = document.createElement("div");
    title.textContent = state.songs[k].name;
    title.onclick = () => {
      idx = i;
      render();
    };
    row.append(title);
    for (let [label, fn] of [
      ["↑", () => move(i, -1)],
      ["↓", () => move(i, 1)],
      ["×", () => remove(i)],
    ]) {
      let b = document.createElement("button");
      b.textContent = label;
      b.onclick = fn;
      row.append(b);
    }
    l.append(row);
  });
  if(s)btn33(l,"＋ Songs aus Bibliothek hinzufügen",pickLibrary).id="addExisting";
  syncNotes();openPage();
}
function renderSheet(){let x=song();
  let sh = $("sheet");
  sh.replaceChildren();
  if (url) {
    URL.revokeObjectURL(url);
    url = null;
  }
  if (!x) {
    sh.textContent = "Importiere eure Songdateien.";
    return;
  }

  let z = state.zoom[key()] || 1;
  if (["txt", "rtf"].includes(x.ext)) {
    let pre = x.ext === "rtf" ? rtf(x.text) : document.createElement("pre");
    if (x.ext === "txt") pre.textContent = x.text;
    pre.style.fontSize = 18 * z + "px";
    sh.append(wrapSong(pre.textContent, 18 * z));
  } else if (x.ext === "pdf") {
    let bytes = Uint8Array.from(atob(x.data.split(",")[1]), (c) =>
      c.charCodeAt(0),
    );
    url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
    let frame = document.createElement("iframe");
    frame.src = url;
    frame.style.width = 100 * z + "%";
    sh.append(frame);
    let a = document.createElement("a");
    a.href = url;
    a.textContent = "PDF separat öffnen";
    sh.append(a);
  } else {
    let im = document.createElement("img");
    im.src = x.data;
    im.style.width = 100 * z + "%";
    sh.append(im);
  }
  if([15,30,50].includes(x.leadSpace)&&x.ext!=="pdf")sh.firstElementChild.style.marginTop=Math.round(sh.clientHeight*x.leadSpace/100)+"px";
}
let div = $("divider");
div.onpointerdown = (e) => {
  div.setPointerCapture(e.pointerId);
};
div.onpointermove = (e) => {
  if (!div.hasPointerCapture(e.pointerId)) return;
  let r = document.querySelector("article").getBoundingClientRect();
  $("notearea").style.width =
    Math.max(20, Math.min(75, ((r.right - e.clientX) / r.width) * 100)) + "%";
};

function view(v) {
  if(v!=="live"){Player.stop(); Metro.leave()}
  document.body.classList.remove("home", "setview", "live");
  document.body.classList.add(v);
  if(v==="live")render();if(v==="home")renderHome();
}
function pdfLines(items) {
  let rows = [];
  for (let i of items) {
    if (!i.str?.trim()) continue;
    let x = i.transform[4],
      y = i.transform[5],
      r = rows.find((r) => Math.abs(r.y - y) < 2);
    if (!r) {
      r = { x, y, height: i.height, parts: [] };
      rows.push(r);
    }
    r.x = Math.min(r.x, x);
    r.height = Math.max(r.height, i.height);
    r.parts.push({ x, str: i.str, width: i.width });
  }
  return rows.map((r) => ({
    ...r,
    str: r.parts
      .sort((a, b) => a.x - b.x)
      .map((p) => p.str)
      .join(" ")
      .replace(/\s+/g, " ")
      .trim(),
  }));
}
function wrapSong(text, size) {
  let root = document.createElement("div");
  root.style.fontSize = size + "px";
  root.style.fontFamily = "monospace";
  const lines=Player.lines(text);
  const isChord=l=>!state.hideChords&&Player.parse(l).pure;
  for (let i = 0; i < lines.length; i++) {
    let l = lines[i],
      next = lines[i + 1];
    if (isChord(l) && next?.trim() && !Player.parse(next).tokens.length && !/^\s*\[/.test(next)) {
      let row = document.createElement("div");
      row.className = "pair";
      let tokens = [...l.matchAll(/\S+/g)],
        words = [...next.matchAll(/\S+\s*/g)];
      for (let j = 0; j < words.length; j++) {
        let w = words[j],
          end = words[j + 1]?.index ?? Infinity;
        let cs = tokens.filter(
          (t) => t.index < end && (j === 0 || t.index >= w.index),
        );
        let el = document.createElement("span");
        el.className = "word";
        let c = document.createElement("span");
        c.className = "chord";
        c.textContent = cs.map((t) => t[0]).join(" ");
        let a = document.createElement("span");
        a.className = "lyric";
        a.textContent = w[0];
        el.append(c, a);
        row.append(el);
      }
      root.append(row);
      i++;
      continue;
    }
    let p = document.createElement("pre");
    Player.paint(p,l);
    if (/^\s*\[/.test(l)) p.className = "sectionline";
    else if (isChord(l)) p.style.color = "#83e5c1";
    root.append(p);
  }
  return root;
}
function blocksFor(k) {
  return state.blocks?.[tabKey(k)] || [];
}
function editKey() {
  return $("editSong").value;
}
function ensureBlocks(k) {
  k=tabKey(k);
  state.blocks ??= {};
  if (!state.blocks[k]) {
    let a = state.tabs?.[k],
      b = [];
    if (a?.images || a?.ext?.match(/^(png|jpg|jpeg)$/))
      for (let src of a.images || [a.data])
        b.push({ type: "image", src, width: 100, title: "" });
    else if (a?.ext === "txt" || a?.ext === "rtf")
      b.push({
        type: "tab",
        text: a.ext === "rtf" ? rtf(a.text).textContent : a.text,
        title: "",
      });
    else if (a?.ext === "pdf") b.push({ type: "pdf", src: a.data, title: "" });
    state.blocks[k] = b;
  }
  return state.blocks[k];
}
function openEditor(only = false) {
  Player.stop();
  let sel = $("editSong");
  sel.replaceChildren(
    ...Object.keys(state.songs)
      .filter((k) => !only || hasNotes(k))
      .map((k) => new Option(state.songs[k].name, k)),
  );
  if (!sel.options.length) {
    alert("Zuerst Songs importieren.");
    return;
  }
  if (key() && [...sel.options].some((o) => o.value === key()))
    sel.value = key();
  editorScroll = [$("sheet").scrollTop, $("tabview").scrollTop];
  $("editor").hidden = false;
  showEditor();
}
function closeEditor() {
  $("editor").hidden = true;
  persist();
  render();
  $("sheet").scrollTop = editorScroll[0];
  $("tabview").scrollTop = editorScroll[1];
}
function updateBlocks(){persist()}
function addBlock(type) {
  ensureBlocks(editKey()).push({
    type,
    title: "",
    text:
      type === "tab"
        ? "e|----------------|\nB|----------------|\nG|----------------|\nD|----------------|\nA|----------------|\nE|----------------|"
        : "",
  });
  updateBlocks();
  showEditor();
}
function showEditor() {
  let k = editKey();
  if (!k) return;
  let a = ensureBlocks(k),
    v = $("editBlocks");
  v.replaceChildren();
  linkControl(v,k);
  a.forEach((b, i) => {
    let d = document.createElement("div");
    d.className = "block";
    let title = document.createElement("input");
    title.type = "text";
    title.placeholder = "Abschnitt, z. B. Solo";
    title.value = b.title || "";
    title.oninput = () => {
      b.title = title.value;
      updateBlocks();
    };
    d.append(title);
    if (b.type === "image") {
      let im = document.createElement("img");
      im.src = b.src;
      im.style.width = (b.width || 100) + "%";
      d.append(im);
      btn33(d,"Bild als Text-Tab lesen",()=>TabReader.open(im,b,k));
      let r = document.createElement("input");
      r.type = "range";
      r.min = 20;
      r.max = 100;
      r.value = b.width || 100;
      r.oninput = () => {
        b.width = +r.value;
        im.style.width = r.value + "%";
        updateBlocks();
      };
      d.append(r);
    } else if (b.type === "pdf") {
      let a = document.createElement("a");
      a.href = b.src;
      a.textContent = "Original-PDF öffnen";
      a.target = "_blank";
      d.append(a);
    } else {
      if (b.type === "tab") d.append(gridEditor(b));
      let t = document.createElement("textarea");
      t.rows = b.type === "tab" ? 8 : 4;
      t.value = b.text || "";
      t.oninput = () => {
        b.text = t.value;
        delete b.gridCells;
        updateBlocks();
      };
      d.append(t);
    }
    for (let [label, fn] of [
      [
        "↑",
        () => {
          if (i > 0) [a[i - 1], a[i]] = [a[i], a[i - 1]];
        },
      ],
      [
        "↓",
        () => {
          if (i < a.length - 1) [a[i + 1], a[i]] = [a[i], a[i + 1]];
        },
      ],
      [
        "Löschen",
        () => {
          if (confirm("Abschnitt löschen?")) a.splice(i, 1);
        },
      ],
    ]) {
      let x = document.createElement("button");
      x.textContent = label;
      x.onclick = () => {
        fn();
        updateBlocks();
        showEditor();
      };
      d.append(x);
    }
    v.append(d);
  });
}
function drawBlocks(v, blocks, z = 1) {
  for (let b of blocks) {
    let d = document.createElement("div");
    if (b.title) {
      let h = document.createElement("div");
      h.className = "blocktitle";
      h.textContent = b.title;
      d.append(h);
    }
    if (b.type === "image") {
      let im = document.createElement("img");
      im.src = b.src;
      im.style.width = (b.width || 100) * z + "%";
      d.append(im);
    } else if (b.type === "pdf") {
      let a = document.createElement("a");
      a.href = b.src;
      a.textContent = "PDF öffnen";
      d.append(a);
    } else {
      let p = document.createElement("pre");
      p.textContent = b.text || "";
      p.style.fontSize = 14 * z + "px";
      d.append(p);
    }
    v.append(d);
  }
}
let shotImage, rect, anchor;
async function loadShot(input) {
  let f = input.files[0];
  if (!f) return;
  shotImage = new Image();
  shotImage.onload = () => {
    let c = $("cropcanvas");
    c.width = shotImage.width;
    c.height = shotImage.height;
    rect = null;
    paintCrop();
    $("cropbox").hidden = false;
  };
  shotImage.src = await read(f);
  input.value = "";
}
function paintCrop() {
  let c = $("cropcanvas"),
    g = c.getContext("2d");
  g.drawImage(shotImage, 0, 0);
  if (rect) {
    g.strokeStyle = "#00dd88";
    g.lineWidth = Math.max(2, c.width / 300);
    g.strokeRect(...rect);
  }
}
function point(e) {
  let c = $("cropcanvas"),
    r = c.getBoundingClientRect();
  return [
    ((e.clientX - r.left) * c.width) / r.width,
    ((e.clientY - r.top) * c.height) / r.height,
  ];
}
let cc = $("cropcanvas");
cc.onpointerdown = (e) => {
  cc.setPointerCapture(e.pointerId);
  anchor = point(e);
};
cc.onpointermove = (e) => {
  if (!anchor) return;
  let p = point(e);
  rect = [
    Math.min(p[0], anchor[0]),
    Math.min(p[1], anchor[1]),
    Math.abs(p[0] - anchor[0]),
    Math.abs(p[1] - anchor[1]),
  ];
  paintCrop();
};
cc.onpointerup = () => (anchor = null);
function takeCrop() {
  if (!rect || rect[2] < 3 || rect[3] < 3) {
    alert("Bitte zuerst einen Bereich markieren.");
    return;
  }
  let c = document.createElement("canvas");
  c.width = rect[2];
  c.height = rect[3];
  c.getContext("2d").drawImage(shotImage, ...rect, 0, 0, c.width, c.height);
  ensureBlocks(editKey()).push({
    type: "image",
    src: c.toDataURL(),
    width: 100,
    title: "",
  });
  updateBlocks();
  showEditor();
  rect = null;
  paintCrop();
}
let refreshAll = false,
  editorScroll = [0, 0];
function hasNotes(k){return !!(state.notes[k]?.trim()||blocksFor(k).length||state.tabs?.[tabKey(k)]||state.pages?.[k]?.ink?.length)}
function syncNotes() {
  let k = key(),
    yes = hasNotes(k);
  $("noteButton").className = yes ? "yes" : "no";

  let x = song();
  let m = x?.text?.match(
    /(?:^|\n)\s*(?:key|tonart)\s*[:=]\s*([A-GH][#b]?(?:m| major| minor| Dur| Moll)?)/i,
  );
  $("keyButton").textContent = "Key: " + (x?.key || m?.[1] || "—");
}
function setKey() {
  if (!song()) return;
  let v = prompt("Tonart (z. B. Am, C, F#)", song().key || "");
  if (v !== null) {
    song().key = v.trim();
    persist();
    syncNotes();
  }
}
for (let t of ["gesturestart", "gesturechange", "gestureend"])
  document.addEventListener(t, (e) => e.preventDefault(), { passive: false });
function gridEditor(b) {
  let root = document.createElement("div"),
    r = 0,
    c = 0,
    page = 0,
    history = [],
    future = [];
  let lines = b.text.split("\n"),
    m = lines.map((l) => l.match(/^\s*[eEBGDA]\s*\|([\d\- ]+)\|?\s*$/));
  if (lines.length > 6 || m.some((x) => !x)) {
    root.textContent = "Freitext-Tab: unten bearbeiten.";
    return root;
  }
  let cells = b.gridCells?.length===lines.length
    ? structuredClone(b.gridCells)
    : m.map((x) => {
        let a = [];
        for (let t of x[1].match(/\d+|[- ]/g) || [])
          a.push(/^\d/.test(t) ? t : "");
        return a;
      });
  let size = Math.max(16, ...cells.map((a) => a.length));
  cells.forEach((a) => {
    while (a.length < size) a.push("");
  });
  let grid = document.createElement("div");
  grid.className = "grid";
  let controls = document.createElement("div");
  root.append(grid, controls);
  function save() {
    let len = Math.max(16, ...cells.map((a) => a.length));
    cells.forEach((a) => {
      for (let j = 0; j < len; j++) a[j] ??= "";
    });
    b.gridCells = structuredClone(cells);
    let labels=lines.map(l=>l.trim()[0]);
    b.text = cells
      .map(
        (a, i) =>
          labels[i] +
          "|" +
          a
            .map(
              (v, j) =>
                v.padEnd(
                  Math.max(1, ...cells.map((x) => x[j]?.length || 0)),
                  "-",
                ) || "-",
            )
            .join("") +
          "|",
      )
      .join("\n");
    updateBlocks();
    let t = root.parentElement?.querySelector("textarea");
    if (t) t.value = b.text;
    draw();
  }
  function change(fn) {
    history.push(JSON.stringify(cells));
    future = [];
    fn();
    save();
  }
  function draw() {
    grid.replaceChildren();
    for (let i = 0; i < cells.length; i++) {
      let label = document.createElement("span");
      label.textContent = lines[i].trim()[0];
      grid.append(label);
      for (let j = page * 16; j < page * 16 + 16; j++) {
        let x = document.createElement("button");
        x.textContent = cells[i][j] || "–";
        if (i === r && j === c) x.className = "selected";
        x.onclick = () => {
          r = i;
          c = j;
          draw();
        };
        grid.append(x);
      }
    }
  }
  function button(label, fn) {
    let x = document.createElement("button");
    x.textContent = label;
    x.onclick = fn;
    controls.append(x);
  }
  for (let i = 0; i <= 24; i++)
    button(i, () =>
      change(() => {
        cells[r][c] = String(i);
        c++;
        page = Math.floor(c / 16);
      }),
    );
  button("⌫", () => change(() => (cells[r][c] = "")));
  button("←", () => {
    c = Math.max(0, c - 1);
    page = Math.floor(c / 16);
    draw();
  });
  button("→", () => {
    c++;
    page = Math.floor(c / 16);
    draw();
  });
  button("↑", () => {
    r = Math.max(0, r - 1);
    draw();
  });
  button("↓", () => {
    r = Math.min(cells.length-1, r + 1);
    draw();
  });
  button("+ Spalte", () =>
    change(() => cells.forEach((a) => a.splice(c, 0, ""))),
  );
  button("− Spalte", () => change(() => cells.forEach((a) => a.splice(c, 1))));
  button("Rückgängig", () => {
    if (history.length) {
      future.push(JSON.stringify(cells));
      cells = JSON.parse(history.pop());
      save();
    }
  });
  button("Wiederholen", () => {
    if (future.length) {
      history.push(JSON.stringify(cells));
      cells = JSON.parse(future.pop());
      save();
    }
  });
  draw();
  return root;
}
let bulkMain = false;
function pickFolder(all, main) {
  refreshAll = all;
  bulkMain = main;
  folder.value = "";
  folder.click();
}
for (const el of document.querySelectorAll("input[type=file]"))
  el.addEventListener("click", () => {
    el.value = "";
  });
function panel33(title) {
  document.getElementById("review33")?.remove();
  let p = document.createElement("section");
  p.id = "review33";
  let h = document.createElement("h2");
  h.textContent = title;
  p.append(h);
  document.body.append(p);
  return p;
}
function btn33(p, t, fn) {
  let b = document.createElement("button");
  b.textContent = t;
  b.onclick = fn;
  p.append(b);
  return b;
}
function compare33(title, old, newer, draw, extra = false) {
  return new Promise((resolve) => {
    let p = panel33(title),
      done = (v) => {
        p.remove();
        resolve(v);
      };
    for (let [t, v] of [
      ["Übernehmen / Ersetzen", "yes"],
      ["Beibehalten", "no"],
      ["Alle übernehmen", "all"],
      ["Abbrechen", "cancel"],
      ...(extra ? [["Ergänzen", "add"]] : []),
    ])
      btn33(p, t, () => done(v));
    let row = document.createElement("div");
    row.className = "compare";
    for (let [t, x, y] of [
      ["Aktuell", old, newer],
      ["Neu", newer, old],
    ]) {
      let d = document.createElement("div"),
        h = document.createElement("h3");
      h.textContent = t;
      d.append(h);
      draw(d, x, y, t === "Neu");
      row.append(d);
    }
    p.append(row);
  });
}
function songPreview(d, x, y, isNew) {
  if (!x) return;
  if (x.text != null) {
    let a = x.ext === "rtf" ? rtf(x.text).textContent : x.text,
      b =
        y?.text == null
          ? ""
          : y.ext === "rtf"
            ? rtf(y.text).textContent
            : y.text,
      other = new Set(b.split(/\r?\n/));
    for (let l of a.split(/\r?\n/)) {
      let q = document.createElement("pre");
      q.textContent = l || " ";
      if (!other.has(l)) q.style.background = isNew ? "#176c43" : "#792e36";
      d.append(q);
    }
  } else if (x.ext === "pdf") {
    let a = document.createElement("a");
    a.href = x.data;
    a.textContent = "PDF öffnen";
    a.target = "_blank";
    d.append(a);
  } else {
    let im = new Image();
    im.src = x.data;
    d.append(im);
  }
}
const originalOpen = openEditor;
openEditor = function (only = false) {
  originalOpen(only);
  let sel = $("editSong"),
    chosen = sel.value;
  sel.replaceChildren();
  for (let st of state.sets) {
    let g = document.createElement("optgroup");
    g.label = st.name;
    for (let k of st.ids)
      if (!only || hasNotes(k)) g.append(new Option(state.songs[k].name, k));
    if (g.children.length) sel.append(g);
  }
  if ([...sel.options].some((o) => o.value === chosen)) sel.value = chosen;
  showEditor();
};
function autoKey(x) {
  if (!x?.text) return "—";
  let t = x.ext === "rtf" ? rtf(x.text).textContent : x.text,
    notes = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"],
    flat = { Db: "C#", Eb: "D#", Gb: "F#", Ab: "G#", Bb: "A#", H: "B" },
    ch = [];
  const tokens=t.split("\n").flatMap(l=>Player.parse(l).tokens)
  const german=tokens.some(m=>/^H/i.test(m.token))
  for(const {token} of tokens){
    const m=token.replace(/♯/g,"#").replace(/♭/g,"b").match(/^([A-H])(is|es|s|#|b)?(.*)/i)
    if(!m)continue
    const base=m[1].toUpperCase(),alt=/sus/i.test(token)&&m[2]==="s"?"":m[2]?.toLowerCase()
    const offset=alt==="is"||alt==="#"?1:alt?-1:0
    const pitch=base==="B"&&german&&!alt?10:notes.indexOf(flat[base]||base)
    ch.push([(pitch+offset+12)%12,/^(?:-?moll|m(?!aj))/i.test(m[3])?1:0])
  }
  if (ch.length < 2) return "—";
  let scores = [];
  for (let i = 0; i < 12; i++)
    for (let minor of [0, 1]) {
      let scale = minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11],
        quality = minor ? [1, 2, 0, 1, 1, 0, 0] : [0, 1, 1, 0, 0, 1, 2],
        score = 0;
      for (let [n, m] of ch) {
        let d = (n - i + 12) % 12,
          j = scale.indexOf(d);
        score += j < 0 ? -2 : quality[j] === m ? 2 : 0;
        if (d === 0 && m === minor) score += 1;
      }
      if (ch[0][0] === i) score += 1;
      if (ch.at(-1)[0] === i) score += 2;
      scores.push({ i, minor, score });
    }
  scores.sort((a, b) => b.score - a.score);
  let a = scores[0];
  return (
    notes[a.i] +
    (a.minor ? "m" : "") +
    " (auto" +
    (a.score - scores[1].score < 3 ? "?" : "") +
    ")"
  );
}
const syncOld = syncNotes;
syncNotes = function () {
  syncOld();
  let x = song();
  if (x && !x.key) {
    let t = x.ext === "rtf" ? rtf(x.text || "").textContent : x.text || "",
      m = t.match(
        /(?:^|\n)\s*(?:key|tonart)\s*[:=]\s*([A-GH][#b]?(?:m| major| minor| Dur| Moll)?)/i,
      );
    $("keyButton").textContent = "Key: " + (m ? m[1] + " (auto)" : autoKey(x));
  }
};
function pickTabs() {
  let p = panel33("Tab-Upload");node(p,"p","Text, Screenshots oder PDF-Sammlungen auswählen. Eindeutige Titel werden direkt zugeordnet.");
  btn33(p, "Dateien auswählen", () => {
    p.remove();
    $("tabpack").click();
  });
  if(Band.direct)btn33(p, "Ordner auswählen", () => {
    p.remove();
    $("bulkTabs").click();
  });
  btn33(p, "Abbrechen", () => p.remove());
}

function pickLibrary(){
 exclusive(async()=>{
  const set=current()
  const chosen=await new Promise(resolve=>{
   const p=importPanel("Songs hinzufügen")
   node(p,"p","Für "+set.name+" auswählen. Songs bleiben beim Entfernen aus dem Set in der Bibliothek.")
   const find=node(p,"input");find.type="search";find.placeholder="Song oder Set suchen";find.id="libraryFind"
   const list=node(p,"div",null,"libResults")
   const picked=new Set(),origins=new Map(),existing=new Set(set.ids.map(k=>canonical(state.songs[k].name)))
   for(const s of state.sets)for(const k of s.ids)origins.set(k,[...(origins.get(k)||[]),s.name])
   const entries=Object.entries(state.songs).sort((a,b)=>a[1].name.localeCompare(b[1].name,"de",{numeric:true}))
   const bar=node(p,"div",null,"actions")
   const ok=btn33(bar,"Hinzufügen",()=>closeImport(p,resolve,[...picked]))
   btn33(bar,"Abbrechen",()=>closeImport(p,resolve,null))
   function update(){
    ok.disabled=!picked.size;ok.textContent=picked.size+" hinzufügen"
    const taken=new Set([...picked].map(k=>canonical(state.songs[k].name)))
    for(const box of list.querySelectorAll("input"))box.disabled=!box.checked&&taken.has(box.dataset.name)
   }
   function paint(){
    list.replaceChildren()
    const terms=find.value.trim().split(/\s+/).map(Tempo.clean)
    for(const [k,s] of entries){
      const name=canonical(s.name),origin=origins.get(k)?.join(" · ")||"Ohne Set"
      if(existing.has(name)||!terms.every(t=>Tempo.clean(s.name+" "+origin).includes(t)))continue
      const box=choose(list,s.name+" · "+origin,picked.has(k),on=>{if(on)picked.add(k);else picked.delete(k);update()})
      box.dataset.name=name
    }
    if(!list.children.length)node(list,"p","Keine weiteren Songs gefunden.")
    update()
   }
   find.oninput=paint;paint();find.focus()
  })
  if(!chosen?.length)throw cancelled
  set.ids.push(...chosen)
  set.libraryIds=[...new Set([...(set.libraryIds||[]),...chosen])]
  return {view:"setview"}
 })
}

