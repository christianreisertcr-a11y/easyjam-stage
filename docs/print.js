async function exportTabs(single = false, includeInk = true, all = false) {
  let keys = single ? [editKey()] : current()?.ids || [],
    panel = document.createElement("section");
  panel.id = "pdfPanel";
  document.body.append(panel);
  let back = document.createElement("button");
  back.textContent = "← Zurück";
  back.onclick = () => panel.remove();
  panel.append(back);
  btn33(panel, includeInk ? "Ohne Handschrift" : "Mit Handschrift", () => {
    back.onclick();
    exportTabs(single, !includeInk, all);
  });
  let status = document.createElement("p");
  status.textContent = "PDF wird erstellt …";
  panel.append(status);
  try {
    const pages = [];
    let canvas,
      g,
      y,
      songName,
      printed = false;
    function flush() {
      if (!canvas) return;
      g.fillStyle = "#64707b";
      g.font = "20px sans-serif";
      g.fillText("EasyJam Stage   /   " + (pages.length + 1), 65, 1712);
      const bytes = Uint8Array.from(
        atob(canvas.toDataURL("image/jpeg", 0.93).split(",")[1]),
        (x) => x.charCodeAt(0),
      );
      pages.push(bytes);
      canvas.width = canvas.height = 0;
    }
    function page() {
      flush();
      canvas = document.createElement("canvas");
      canvas.width = 1240;
      canvas.height = 1754;
      g = canvas.getContext("2d");
      g.fillStyle = "white";
      g.fillRect(0, 0, 1240, 1754);
      y = 66;
      printed = false;
    }
    function room(height, title) {
      if (!canvas || y + height + (printed ? 0 : 60) + (title ? 44 : 0) > 1665)
        page();
      if (!printed) {
        g.fillStyle = "#124c42";
        g.font = "bold 34px sans-serif";
        g.fillText(songName, 65, y + 30, 1110);
        y += 60;
        printed = true;
      }
      g.fillStyle = "#151a20";
      if (title) {
        g.font = "bold 26px sans-serif";
        g.fillText(title, 65, y + 24, 1110);
        y += 44;
      }
    }
    function image(im, b) {
      const iw = im.naturalWidth || im.width,
        ih = im.naturalHeight || im.height;
      let h = ih;
      // Discard only blank bottom rows; keep coordinates for annotations.
      if (!b.ink?.length && iw * ih < 10000000) {
        let probe = document.createElement("canvas");
        probe.width = iw;
        probe.height = ih;
        const ctx = probe.getContext("2d");
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, iw, ih);
        ctx.drawImage(im, 0, 0);
        const pixels = ctx.getImageData(0, 0, iw, ih).data;
        let j = pixels.length - 4;
        while (
          j >= 0 &&
          pixels[j] > 232 &&
          pixels[j + 1] > 232 &&
          pixels[j + 2] > 232
        )
          j -= 4;
        if (j >= 0) h = Math.min(ih, Math.ceil(j / (4 * iw)) + 22);
        probe.width = probe.height = 0;
      }
      let w = Math.min((1110 * (b.width || 100)) / 100, 1110, (1460 * iw) / h),
        height = (w * h) / iw;
      room(height, b.title);
      g.drawImage(im, 0, 0, iw, h, 65, y, w, height);
      if (includeInk && b.ink?.length) drawInk(b.ink, 0, w, height);
      y += height + 18;
    }
    function drawInk(ink, offset, width, height) {
      g.save();
      g.beginPath();
      g.rect(65, y, width, height);
      g.clip();
      g.translate(65, y);
      g.scale(width / 1000, width / 1000);
      g.translate(0, -offset);
      g.lineCap = "round";
      g.lineJoin = "round";
      for (const s of ink) {
        g.strokeStyle = s.color;
        g.lineWidth = s.mode === "marker" ? 23 : 5;
        g.globalAlpha = s.mode === "marker" ? 0.34 : 1;
        g.beginPath();
        for (const [x, y] of s.points) g.lineTo(x, y);
        g.stroke();
      }
      g.restore();
    }
    for (const { k, set } of all
      ? state.sets.flatMap((s) => s.ids.map((k) => ({ k, set: s.name })))
      : keys.map((k) => ({ k }))) {
      if (!panel.isConnected) return;
      songName = (all ? set + " · " : "") + state.songs[k].name;
      printed = false;
      const blocks = blocksFor(k).filter(
        (b) => !all || b.type === "text" || (includeInk && b.ink?.length),
      );
      if (state.notes[k]?.trim())
        blocks.unshift({ type: "text", text: state.notes[k] });
      for (const b of blocks) {
        if (b.type === "image") {
          let im = new Image();
          im.src = b.src;
          await im.decode();
          image(im, b);
        } else if (b.type === "pdf")
          await pdfPages(
            Uint8Array.from(atob(b.src.split(",")[1]), (c) => c.charCodeAt(0)),
            async (c) => image(c, b),
          );
        else if (b.text?.trim() || b.title) {
          let title = b.title;
          for (let line of (b.text || "")
            .replace(/\t/g, "    ")
            .split(/\r?\n/)) {
            do {
              const mono = b.type === "tab";
              const max = mono ? 74 : 66;
              let n = line.length <= max ? line.length : max;
              if (!mono && line.length > max) {
                const split = line.lastIndexOf(" ", max);
                if (split > 28) n = split + 1;
              }
              room(36, title);
              title = "";
              g.font = mono ? "24px monospace" : "26px sans-serif";
              g.fillText(line.slice(0, n), 65, y + 25, 1110);
              line = line.slice(n);
              y += 36;
            } while (line);
          }
          y += 15;
        }
      }
      const ink = state.pages?.[k]?.ink;
      if (includeInk && ink?.length) {
        let min = Infinity,
          max = 0;
        for (const s of ink)
          for (const p of s.points) {
            min = Math.min(p[1], min);
            max = Math.max(p[1], max);
          }
        for (let top = Math.max(0, min - 24); top < max + 24; top += 1280) {
          const height = Math.min(1280, max + 24 - top) * 1.11;
          room(height);
          drawInk(ink, top, 1110, height);
          y += height + 18;
        }
      }
      if (printed) y += 25;
    }
    if (!canvas) {
      status.textContent = "Keine Tabs oder Notizen zum Exportieren.";
      return;
    }
    flush();
    if (!panel.isConnected) return;

    let chunks = [],
      offsets = [0],
      length = 0;
    function put(x) {
      let a = typeof x === "string" ? new TextEncoder().encode(x) : x;
      chunks.push(a);
      length += a.length;
    }
    function obj(i, x) {
      offsets[i] = length;
      put(i + " 0 obj\n");
      put(x);
      put("\nendobj\n");
    }
    put("%PDF-1.4\n");
    obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
    obj(
      2,
      "<< /Type /Pages /Count " +
        pages.length +
        " /Kids [" +
        pages.map((_, i) => 3 + i * 3 + " 0 R").join(" ") +
        "] >>",
    );
    for (let [i, c] of pages.entries()) {
      let n = 3 + i * 3,
        bytes = c;
      obj(
        n,
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im ${n + 1} 0 R >> >> /Contents ${n + 2} 0 R >>`,
      );
      offsets[n + 1] = length;
      put(
        `${n + 1} 0 obj\n<< /Type /XObject /Subtype /Image /Width 1240 /Height 1754 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>\nstream\n`,
      );
      put(bytes);
      put("\nendstream\nendobj\n");
      let cmd = "q 595 0 0 842 0 0 cm /Im Do Q";
      obj(n + 2, `<< /Length ${cmd.length} >>\nstream\n${cmd}\nendstream`);
    }
    let xref = length;
    put(
      "xref\n0 " +
        offsets.length +
        "\n0000000000 65535 f \n" +
        offsets
          .slice(1)
          .map((n) => String(n).padStart(10, "0") + " 00000 n \n")
          .join("") +
        "trailer\n<< /Size " +
        offsets.length +
        " /Root 1 0 R >>\nstartxref\n" +
        xref +
        "\n%%EOF",
    );
    let blob = new Blob(chunks, { type: "application/pdf" }),
      url = URL.createObjectURL(blob),
      name = all
        ? "EasyJam-Notizen.pdf"
        : (single ? state.songs[keys[0]].name : current()?.name || "EasyJam") +
          " Tabs.pdf";
    let a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.textContent = "PDF speichern";
    a.style.margin = "16px";
    panel.append(a);
    let share = document.createElement("button");
    share.textContent = "Teilen";
    share.onclick = async () => {
      try {
        await navigator.share({
          files: [new File([blob], name, { type: "application/pdf" })],
        });
      } catch (e) {
        if (e.name !== "AbortError") alert("Bitte PDF speichern verwenden.");
      }
    };
    if (
      navigator.canShare?.({
        files: [new File([blob], name, { type: "application/pdf" })],
      })
    )
      panel.append(share);
    back.onclick = () => {
      URL.revokeObjectURL(url);
      for (const pic of panel.querySelectorAll("img"))
        URL.revokeObjectURL(pic.src);
      panel.remove();
    };
    status.textContent = pages.length + " Seiten";
    for (let c of pages) {
      let im = document.createElement("img");
      im.loading = "lazy";
      im.src = URL.createObjectURL(new Blob([c], { type: "image/jpeg" }));
      panel.append(im);
    }
  } catch (e) {
    status.textContent = "PDF-Export fehlgeschlagen: " + e;
  }
}
