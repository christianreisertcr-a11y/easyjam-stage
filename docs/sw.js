const RELEASE="aa97434e74d8c915", FILES={
  "index.html": "f17d73631684533526824a4c8a00576d9f7b5c2428a36da4bca72d2a0610e3f0",
  "stage.js": "ec26e6dda0ecc416d09bfb970e98a6c3395d7044991a88dce3a3896da2b12c81",
  "stage.css": "79c0c4a7582503e4d411c001d753f6694d07d9fa78404e135a3081fd6c9fb9e2",
  "desk.js": "cd6de027bd3afa07eff843ac7e918a417f082d80a1e628adb578f43f3caf5b53",
  "tempo.js": "c639c67317743930718bd2dbb70960297435d45a44acb7fdd01e8d172f83c59e",
  "catalog.js": "671050c29c3195e3dd5762b87b1614096fcaa0b2f4333a95f103c30e2aa08cf8",
  "click-worklet.js": "7590840d36c2b995d48d9a4a6bf0c9cd5d5d7a447669a7e7d441ba86e8bb73fc",
  "metronome.js": "5c780817bebadfc6520225d4026e3a6c86b2fae308e3a347493a64c69318b1de",
  "mapping.js": "0908f2787c47209616acbe115f284f58c0d0b966967bce0e3fa3713558eadb0d",
  "print.js": "83d69876b7e5f8c1a33dc5c8917c5b0fd85ce4a699a9095e882e778a50fccc4d",
  "storage.js": "bbb8c4dcb58024a975429d30a27774c1d803de4bd946256467bb6d315b32a6a1",
  "imports.js": "b7965086a10d74eecaee111c343e1923dcdf960da41b9ddf31e8ad7a2b9461eb",
  "sync.js": "9fe34f8393bf5bd836f13db3b38d586e504747408465dba80434326d86142e83",
  "offline.js": "7014bad4d6c0d79e5a37e16c368286c7c4da1b0398848391e23c3a6ebb471945",
  "manifest.json": "7ee9802414b6de6248af7af0f02d72c0be2efb6751ccb31459e4d4a4b937a013",
  "icon.png": "5a24c0c4e3e955d84d5d06fa2b5614b4c4e3826c2927c91e197244a9e9b11283",
  "icon512.png": "4f9d1941b95f373ed17323f0a99d2ef9a53371921783e0efce72988fd44b11a5",
  "pdf.mjs": "a209a2124baa35cbb9015b809926f1bcec9dd1c247296290e205dd9d76cb9128",
  "pdf.worker.mjs": "7c237f83fa56bce645d8af51d183c9c56ba7b2d2928ff42754dc7020bea36323"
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
        const response = await fetch(local(name), {
          cache: "no-store",
          redirect: "error",
        });
        await verify(name, response);
        if (
          /\.m?js$/.test(name) &&
          !/(java|ecma)script/i.test(response.headers.get("content-type") || "")
        )
          throw Error("MIME " + name);
        await cache.put(local(name), response);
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
