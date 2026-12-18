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
