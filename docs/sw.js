const RELEASE="157aa2208a99cd9c", FILES={
  "index.html": "a0c6301b7523fcb2ff935d5d31ee79a04e71eddaf9bbe1b92c26be85454969a4",
  "stage.js": "c2130cc7c70e850a072bd92f40259a36b22f7a0baed394f9e49ef11e5b2e0e53",
  "stage.css": "4eb07df58809eed14d53fa607c086c42c91ab1279e574cc92f16c7555ee04e62",
  "desk.js": "6b2b41113758e8458688e40cecbe9eb7fa93ab56ee2c8f9405f0bbe8332e1d78",
  "mapping.js": "0908f2787c47209616acbe115f284f58c0d0b966967bce0e3fa3713558eadb0d",
  "print.js": "83d69876b7e5f8c1a33dc5c8917c5b0fd85ce4a699a9095e882e778a50fccc4d",
  "storage.js": "4998573be756533ed20dac65f0ffbcae2c990a2ba269ee29c54e0d3d0975d9cd",
  "imports.js": "cf7b07ad898bfcf9b87d60dcb9751fba3064af7c9d7753d7255adcc440e2dadb",
  "sync.js": "0a42709a2baf5cce1de42a06d9db659fe61e4c5e6f6269122341d5de8b82f998",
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
