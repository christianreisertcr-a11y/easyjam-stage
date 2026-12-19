// Small optical reader for monospaced ASCII tablature. Match individual ink boxes,
// using local system fonts, then recover columns from the recurring dash pitch.
const TabReader = (() => {
  const N = 16;
  let templates;
  function glyph(mask, w, left, right, top, bottom) {
    let x0 = right,
      x1 = left,
      y0 = bottom,
      y1 = top;
    for (let y = top; y < bottom; y++)
      for (let x = left; x < right; x++)
        if (mask[y * w + x]) {
          x0 = Math.min(x, x0);
          x1 = Math.max(x, x1);
          y0 = Math.min(y, y0);
          y1 = Math.max(y, y1);
        }
    const width = x1 - x0 + 1,
      height = y1 - y0 + 1;
    if (width <= 0 || height <= 0) return null;
    const data = new Uint8Array(N * N);
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++)
        data[y * N + x] =
          mask[
            (y0 + Math.floor(((y + 0.5) * height) / N)) * w +
              x0 +
              Math.floor(((x + 0.5) * width) / N)
          ];
    return {
      data,
      ratio: width / height,
      x: (x0 + x1) / 2,
      y: (y0 + y1) / 2,
      width,
      height,
    };
  }
  function samples() {
    const a = [],
      canvas = document.createElement("canvas");
    canvas.width = canvas.height = 48;
    const c = canvas.getContext("2d", { willReadFrequently: true });
    for (const font of ["monospace", "Courier New", "Menlo"])
      for (const size of [16, 22, 30])
        for (const char of "0123456789hpbtrxs~/\\()<>^*eBGDAE") {
          c.clearRect(0, 0, 48, 48);
          c.font = size + "px " + font;
          c.fillText(char, 5, 36);
          const pixels = c.getImageData(0, 0, 48, 48).data;
          const g = glyph(
            Uint8Array.from(
              { length: 2304 },
              (_, i) => +(pixels[4 * i + 3] > 95),
            ),
            48,
            0,
            48,
            0,
            48,
          );
          if (g) a.push({ ...g, char });
        }
    return a;
  }
  function identify(g, first) {
    if (g.ratio > 2.3) return "-";
    if (g.ratio < 0.18) return "|";
    let best = 0.31,
      result = "?";
    templates ??= samples();
    for (const a of templates) {
      if (!first && /[eBGDAE]/.test(a.char)) continue;
      let dist = Math.abs(Math.log(g.ratio / a.ratio)) * 0.17;
      if (dist >= best) continue;
      for (let i = 0; i < N * N; i++) dist += (a.data[i] ^ g.data[i]) / (N * N);
      if (dist < best) {
        best = dist;
        result = a.char;
      }
    }
    return result;
  }
  async function scan(image, alive = () => true) {
    const iw = image.naturalWidth || image.width,
      ih = image.naturalHeight || image.height;
    const scale = Math.min(
      1,
      1800 / iw,
      2400 / ih,
      Math.sqrt(2300000 / (iw * ih)),
    );
    const cv = document.createElement("canvas"),
      w = (cv.width = Math.floor(iw * scale)),
      h = (cv.height = Math.floor(ih * scale));
    const c = cv.getContext("2d", { willReadFrequently: true });
    c.fillStyle = "white";
    c.fillRect(0, 0, w, h);
    c.drawImage(image, 0, 0, w, h);
    const rgba = c.getImageData(0, 0, w, h).data,
      mask = new Uint8Array(w * h);
    cv.width = cv.height = 1;
    let sum = 0,
      min = 255,
      max = 0;
    for (let i = 0; i < mask.length; i++) {
      const v = (mask[i] =
        (rgba[4 * i] + 2 * rgba[4 * i + 1] + rgba[4 * i + 2]) / 4);
      sum += v;
      min = Math.min(v, min);
      max = Math.max(v, max);
    }
    const bg = sum / mask.length,
      dark = bg < 128,
      threshold = dark ? bg + 0.4 * (max - bg) : bg - 0.4 * (bg - min);
    const ink = new Uint16Array(h);
    for (let i = 0; i < mask.length; i++) {
      mask[i] = +(dark ? mask[i] > threshold : mask[i] < threshold);
      ink[Math.floor(i / w)] += mask[i];
    }
    const rows = [],
      steps = [];
    for (let y = 0; y < h && rows.length < 96;) {
      if (!ink[y]) {
        y++;
        continue;
      }
      const top = y;
      let peak = 0;
      while (y < h && ink[y]) peak = Math.max(peak, ink[y++]);
      if (peak < 12 || y - top > 100) continue;
      const boxes = [];
      for (let x = 0; x < w;) {
        const has = (col) => {
          for (let j = top; j < y; j++) if (mask[j * w + col]) return true;
          return false;
        };
        if (!has(x)) {
          x++;
          continue;
        }
        const start = x;
        while (x < w && has(x)) x++;
        const box = glyph(mask, w, start, x, top, y);
        if (box) boxes.push(box);
      }
      const dashes = boxes.filter((g) => g.ratio > 2.3);
      if (dashes.length < 3) continue;
      for (let i = 1; i < dashes.length; i++) {
        const gap = dashes[i].x - dashes[i - 1].x;
        if (gap > 3 && gap < dashes[i].width * 2.35) steps.push(gap);
      }
      rows.push(boxes);
    }
    if (!rows.length || !steps.length) return "";
    const pitch = steps.sort((a, b) => a - b)[steps.length >> 1];
    const origin = Math.min(...rows.map((r) => r[0].x));
    const result = [];
    for (const boxes of rows) {
      if (!alive()) return "";
      const line = [];
      for (const [i, g] of boxes.entries()) {
        const col = Math.max(line.length, Math.round((g.x - origin) / pitch));
        if (col > 260) break;
        while (line.length < col) line.push(" ");
        const label = i === 0 && boxes[1]?.ratio < 0.18;
        const ch = identify(g, i === 0);
        line.push(label && !/[eEBGDA]/.test(ch) ? "?" : ch);
      }
      result.push(line.join(""));
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
    // A wrapped tab can contain multiple systems of the same strings.
    // Require two confirmed labels and consistent separators before joining.
    for (let n = 2; n <= 6; n++) {
      if (result.length <= n || result.length % n) continue;
      const first = result.slice(0, n);
      if (
        !first.every((l) => /^[eEBGDA]\|/.test(l)) ||
        new Set(first.map((l) => l[0])).size !== n
      )
        continue;
      const merged = first.slice();
      let valid = true;
      for (let j = n; j < result.length; j += n) {
        const more = result.slice(j, j + n);
        if (
          more.filter((l, i) => l[0] === first[i][0]).length < 2 ||
          more.some(
            (l, i) => l[1] !== "|" || (l[0] !== "?" && l[0] !== first[i][0]),
          )
        ) {
          valid = false;
          break;
        }
        const width = Math.max(...merged.map((l) => l.length));
        more.forEach(
          (l, i) =>
            (merged[i] =
              merged[i].padEnd(width) +
              l.slice(merged[i].endsWith("|") ? 2 : 1)),
        );
      }
      if (valid) return merged.join("\n");
    }
    return result.join("\n");
  }
  async function open(im, block, k) {
    const panel = importPanel("Text-Tab prüfen");
    const source = node(panel, "img");
    source.src = im.src;
    source.style.width = "100%";
    const status = node(panel, "p", "Lese Bild lokal …");
    const t = node(panel, "textarea");
    t.className = "ocrText";
    t.wrap = "off";
    t.spellcheck = false;
    t.disabled = true;
    const bar = node(panel, "div", null, "actions");
    const close = () => panel.closest("#review33")?.remove();
    const add = btn33(bar, "Als neuen Tab ergänzen", () => {
      const blocks = ensureBlocks(k),
        i = blocks.indexOf(block);
      if (i < 0 || !t.value.trim()) return;
      blocks.splice(i + 1, 0, {
        type: "tab",
        title: block.title || "",
        text: t.value,
      });
      close();
      persist(true);
      showEditor();
      renderTabs();
    });
    add.disabled = true;
    btn33(bar, "Abbrechen", close);
    try {
      await source.decode();
      if (!panel.isConnected) return;
      t.value = await scan(source, () => panel.isConnected);
      status.textContent = t.value
        ? "Entwurf · Saiten und Spalten prüfen. ? markiert unsichere Zeichen. Das Bild bleibt erhalten."
        : "Keine deutlichen Tab-Zeilen. Enger zuschneiden oder hier selbst eingeben.";
    } catch {
      status.textContent =
        "Bild nicht lesbar. Text kann manuell eingegeben werden.";
    }
    t.disabled = false;
    t.oninput = () => (add.disabled = !t.value.trim());
    t.oninput();
  }
  return { scan, open };
})();
