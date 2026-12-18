const RELEASE="262aeeaa3f821289", FILES={
  "index.html": "baa43fab60b7dc21fe4714e7bc7b2da4568e40d5ce387bf57d573406b38cfd10",
  "stage.js": "416b0b345e3a760129ebd0ec0fe8fdaf7f05e78ebf6032f2ef66ae134baa06c4",
  "stage.css": "b0c2439decbf228886cb8ae3f66996ddea792ef1074d810745102fd33e7cc735",
  "desk.js": "fd1b99437c74ce123d2417892d044880f5d37a6b0ecf9718c49b9a150dab6e88",
  "tempo.js": "108ea0ca1bde24dedbb51504a63262a43764676fcf40667429a13439f623435b",
  "band.js": "352f74316c4b9f94ee75330c98bc8fab8387ca084fb38d90b44d7b40c9131083",
  "player.js": "62bdd355f2ef8c547c6e2b4cc1f11e2e1da01ef325426e667bf7a55a2cc9e15b",
  "reader.js": "46bc27d598bec5a40c5907a543a0ac14a70ee3de9366a3f47e378d31c1589568",
  "catalog.js": "671050c29c3195e3dd5762b87b1614096fcaa0b2f4333a95f103c30e2aa08cf8",
  "click-worklet.js": "490428d2dd195ff1ac3919296a1f0772772db6f16be44159eb6c88a9afd0d9c2",
  "metronome.js": "06e6ad2a121f5cfbae3d1260bbc18c0e621b9691cebd714b7cde5bd3855c759a",
  "mapping.js": "71203a091fab296b9472f462f912afa2160a582276b5f339161ed3e87812a40d",
  "print.js": "83d69876b7e5f8c1a33dc5c8917c5b0fd85ce4a699a9095e882e778a50fccc4d",
  "storage.js": "cdd257f0d2467e0298061df6826e08f6e5e2db2653d00b658516db81d2737b00",
  "imports.js": "d945b1c3fed0e7cbcf2dd4111253e05f28c4d74209188d7638eebca1a5c9c82b",
  "sync.js": "cdcdfa23f87943842276d56a3bddc6cdc864aecb6935c4a8a9e2b0522d61f400",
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
