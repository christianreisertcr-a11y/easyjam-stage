let registration,
  switching = false;
function workerRequest(worker, message) {
  return new Promise((ok, no) => {
    const ch = new MessageChannel();
    const timeout = setTimeout(() => no(Error("Zeitüberschreitung")), 15000);
    ch.port1.onmessage = (e) => {
      clearTimeout(timeout);
      ch.port1.close();
      if (e.data.error) no(Error(e.data.error));
      else ok(e.data);
    };
    worker.postMessage(message, [ch.port2]);
  });
}
async function pdfProbe() {
  const lib = await import("./pdf.mjs");
  lib.GlobalWorkerOptions.workerSrc = new URL(
    "./pdf.worker.mjs",
    location.href,
  ).href;
  let text = "%PDF-1.4\n",
    xref = "xref\n0 4\n0000000000 65535 f \n";
  const objects = [
    "/Type /Catalog /Pages 2 0 R",
    "/Type /Pages /Kids [3 0 R] /Count 1",
    "/Type /Page /Parent 2 0 R /MediaBox [0 0 10 10] /Resources << >>",
  ];
  objects.forEach((value, i) => {
    xref += String(text.length).padStart(10, "0") + " 00000 n \n";
    text += i + 1 + " 0 obj\n<< " + value + " >>\nendobj\n";
  });
  text +=
    xref +
    "trailer\n<< /Size 4 /Root 1 0 R >>\nstartxref\n" +
    text.length +
    "\n%%EOF";
  const job = lib.getDocument({ data: new TextEncoder().encode(text) });
  try {
    const doc = await job.promise,
      page = await doc.getPage(1);
    const canvas = document.createElement("canvas");
    await page.render({
      canvasContext: canvas.getContext("2d"),
      viewport: page.getViewport({ scale: 1 }),
    }).promise;
  } finally {
    await job.destroy();
  }
}
const offlineText = (text) => ($("offlineState").textContent = text);
async function checkOffline() {
  try {
    await storageReady;
    if (!initialized || blocked) throw Error("Lokaler Speicher nicht bereit");
    const controller = navigator.serviceWorker.controller;
    if (!controller) throw Error("Installation noch nicht aktiv");
    const { release } = await workerRequest(controller, "verify");
    await loadRecord("revision");
    try{await pdfProbe()}catch{offlineText("App und Daten offline geprüft · PDF-Import auf diesem Gerät nicht bestätigt");return}
    offlineText(
      "Offline bereit ✓ · App-Dateien, Speicher und PDF geprüft · " +
        release.slice(0, 8),
    );
  } catch (e) {
    offlineText("Offline nicht bestätigt · " + e.message);
  }
}
function offer() {
  if (registration?.waiting && navigator.serviceWorker.controller)
    $("update").textContent = "Update bereit · neu starten";
}
async function checkUpdate() {
  try {
    if (!registration) throw Error("Installation noch nicht verfügbar");
    if (registration.waiting) {
      if (!document.body.classList.contains("home") || busy || blocked) return;
      if (!confirm("App nach dem Speichern neu starten?")) return;
      lockUI(true);
      await queue;
      if (blocked) return;
      switching = true;
      await workerRequest(registration.waiting, "activate");
      return;
    }
    $("update").textContent = "Prüfe …";
    await registration.update();
    if ($("update").textContent === "Prüfe …")
      $("update").textContent = registration.installing
        ? "Update wird geladen …"
        : "Erneut auf Updates prüfen";
    offer();
    await checkOffline();
  } catch (e) {
    if (switching) lockUI(false);
    switching = false;
    $("update").textContent = "App-Update prüfen";
    offer();
    alert("Update nicht möglich. " + e.message);
  }
}
async function startOffline() {
  try {
    if (!("serviceWorker" in navigator))
      throw Error("HTTPS oder localhost erforderlich");
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (switching) {
        busy = false;
        location.reload();
      } else {
        $("update").textContent = "App-Update prüfen";
        checkOffline();
      }
    });
    registration = await navigator.serviceWorker.register("./sw.js", {
      updateViaCache: "none",
    });
    function watch() {
      const worker = registration.installing;
      if (worker)
        worker.addEventListener("statechange", () => {
          if (worker.state === "installed") offer();
          if (worker.state === "redundant")
            $("update").textContent =
              "Installation fehlgeschlagen · erneut prüfen";
        });
    }
    registration.addEventListener("updatefound", watch);
    watch();
    offer();
    if (navigator.serviceWorker.controller) await checkOffline();
    else offlineText("Offline-Installation läuft …");
  } catch (e) {
    if(navigator.serviceWorker?.controller){await checkOffline();return}
    offlineText("Offline nicht bereit · " + e.message);
  }
}
startOffline();
