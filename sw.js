const RELEASE="e1940ac140417440", FILES={
  "index.html": "56e062c3e3aefb3f766c340457419ee392c82bf4337d461dbb647ca637308980",
  "stage.js": "fca9ff20c9940bb2b2ccb9c5d4a097ac68c9d6eba7c92f07df1f720fff3f5633",
  "stage.css": "47e147ba0d493ed592142b543deb404b9145cc21b96f39a863f4c59edf10e0d9",
  "desk.js": "00142e459d88c682e0c539110b00cea184d39a701253b766e422d57e38625e43",
  "mapping.js": "122d9c4e9c6393281d21f001909f99c5d4650b07121e3743ebf51189c8ef4ca2",
  "print.js": "83d69876b7e5f8c1a33dc5c8917c5b0fd85ce4a699a9095e882e778a50fccc4d",
  "storage.js": "c0c8058845a259fd4cf95d209b5dac411c12efc4adf7be300c69c719b76801c2",
  "imports.js": "b06f29a4143ba5536f38826c4de3ec90af504b202bfd29be23c96ff0ece07749",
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
