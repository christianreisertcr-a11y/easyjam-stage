const RELEASE="2f7d8e19df8c2077", FILES={
  "index.html": "55a07615c74d0d6a1b0357cde39fec5c80a616e92a6c8f85eb8fbcc6b5747b7f",
  "stage.js": "c29a2dd154ca2448c6614d68260ecf07ae1e8114c3cda5b6a76fb557ed45c426",
  "stage.css": "db093dd31da4970d2d9b0327fc06dd46f4f0ed9630f12a298724dc65587c7bba",
  "desk.js": "5576dd8f934c5ba769cc0cf58a072f974d3893f502a5a959242ee70cd101d1fb",
  "tempo.js": "108ea0ca1bde24dedbb51504a63262a43764676fcf40667429a13439f623435b",
  "band.js": "ad9ff7b15301a9a98c496ea795e68a90503274cb589a8db66884c3d25184412f",
  "player.js": "fd3bf2fa9dbdb1c9ce5abf828a9f802447a8ce0df87264d9dfd150b9a66149ba",
  "reader.js": "45f8be45a994ff92e4e11fc0cb55a79216bbb9b85cb854f4bc692e071d0670b4",
  "catalog.js": "671050c29c3195e3dd5762b87b1614096fcaa0b2f4333a95f103c30e2aa08cf8",
  "click-worklet.js": "490428d2dd195ff1ac3919296a1f0772772db6f16be44159eb6c88a9afd0d9c2",
  "metronome.js": "06e6ad2a121f5cfbae3d1260bbc18c0e621b9691cebd714b7cde5bd3855c759a",
  "mapping.js": "d78b5579aa7dae63818f89a6da7ef33345f83be7c95587a932cc5dd1c82f5408",
  "print.js": "1d96cfb5929e11e7558a4f405f2b900223457c07e748ed21af9199b2a71e3697",
  "storage.js": "8f902bd5c9fd72f75b67ed09901469ff51dda97bd62097086aedeeea38085cbd",
  "imports.js": "28f809374d5d42d0540de323b534938767ca9b9e11b54b8fbe43a14d5901bbbb",
  "sync.js": "615b6bf1ab34b93f354626e33a2f6d33a022b429445f8ec8d964f46c7917d4c8",
  "offline.js": "8f7eca9931dd5c1fcb6ee783136caf40f9a18af902b60f582e82de63faadbdea",
  "manifest.json": "7ee9802414b6de6248af7af0f02d72c0be2efb6751ccb31459e4d4a4b937a013",
  "icon.png": "5a24c0c4e3e955d84d5d06fa2b5614b4c4e3826c2927c91e197244a9e9b11283",
  "icon512.png": "4f9d1941b95f373ed17323f0a99d2ef9a53371921783e0efce72988fd44b11a5",
  "pdf.mjs": "04886637d6b9a8318015a339d65741494f60ed8bda339faa5be4f56e072d92a2",
  "pdf.worker.mjs": "7239924abe724a50f532655d2fe32a86a52e47e7bc30a8d6ef0a4790737e3b38"
};
const scope = self.registration.scope;
const prefix = "stage035:" + encodeURIComponent(scope) + ":";
const cacheName = prefix + RELEASE;
const local = (name) => new URL(name, scope).href;
async function verify(name, response) {
  if (!response?.ok || response.redirected) throw Error(name);
  const hash = await crypto.subtle.digest(
    "SHA-256",
    await response.clone().arrayBuffer(),
  );
  if (
    [...new Uint8Array(hash)]
      .map((x) => x.toString(16).padStart(2, "0"))
      .join("") !== FILES[name]
  )
    throw Error(name);
}
self.addEventListener("install", (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      for (const name of Object.keys(FILES)) {
        const ctrl = new AbortController(),
          timeout = setTimeout(() => ctrl.abort(), 30000);
        try {
          const response = await fetch(local(name), {
            signal: ctrl.signal,
            cache: "no-store",
            redirect: "error",
          });
          await verify(name, response);
          if (
            /\.m?js$/.test(name) &&
            !/(java|ecma)script/i.test(
              response.headers.get("content-type") || "",
            )
          )
            throw Error("MIME " + name);
          await cache.put(local(name), response);
        } finally {
          clearTimeout(timeout);
        }
      }
      await cache.put(local("installed"), new Response(String(Date.now())));
    })(),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      await self.clients.claim();
      const old = [];
      for (const k of await caches.keys())
        if (k.startsWith(prefix) && k !== cacheName) {
          const r = await (await caches.open(k)).match(local("installed"));
          old.push([k, r ? Number(await r.text()) : 0]);
        }
      for (const [k] of old.sort((a, b) => b[1] - a[1]).slice(1))
        await caches.delete(k);
    })(),
  ),
);
self.addEventListener("message", (event) =>
  event.waitUntil(
    (async () => {
      const reply = (data) => event.ports[0]?.postMessage(data);
      try {
        if (event.data === "activate") {
          const candidate = await caches.open(cacheName);
          for (const name of Object.keys(FILES))
            await verify(name, await candidate.match(local(name)));
          const windows = (
            await self.clients.matchAll({
              includeUncontrolled: true,
              type: "window",
            })
          ).filter((c) => c.url.startsWith(scope));
          if (windows.length > 1)
            return reply({
              error: "Bitte zuerst die anderen App-Fenster schließen.",
            });
          await self.skipWaiting();
          return reply({ ok: true });
        }
        const cache = await caches.open(cacheName);
        for (const name of Object.keys(FILES))
          await verify(name, await cache.match(local(name)));
        reply({ ok: true, release: RELEASE });
      } catch (e) {
        reply({ error: e.message });
      }
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const req = event.request,
    u = new URL(req.url);
  if (req.method !== "GET" || !req.url.startsWith(scope)) return;
  const name =
    req.mode === "navigate"
      ? "index.html"
      : u.pathname.slice(new URL(scope).pathname.length);
  if (!Object.hasOwn(FILES, name)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName);
      const hit = await cache.match(local(name));
      if (hit) return hit;
      const response = await fetch(local(name), { cache: "reload" });
      await verify(name, response);
      await cache.put(local(name), response.clone());
      return response;
    })(),
  );
});
