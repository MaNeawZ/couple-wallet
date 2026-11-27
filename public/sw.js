const CACHE = "couple-static-v1";
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        cache.addAll([
          "/offline",
          "/icons/icon-192.png",
          "/icons/icon-512.png",
        ]),
      ),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});
self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === "/share-target" && event.request.method === "POST") {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch("/api/finance/identity", {
            cache: "no-store",
          });
          if (!response.ok)
            return Response.redirect(
              new URL("/login?error=ShareRequiresLogin", self.location.origin),
              303,
            );
          const { data } = await response.json();
          const form = await event.request.formData();
          const images = form
            .getAll("images")
            .filter(
              (f) =>
                f instanceof File &&
                ["image/jpeg", "image/png", "image/webp"].includes(f.type) &&
                f.size <= 3 * 1024 * 1024,
            )
            .slice(0, 10);
          if (!images.length)
            return Response.redirect(
              new URL("/?share=unsupported", self.location.origin),
              303,
            );
          const db = await new Promise((resolve, reject) => {
            const r = indexedDB.open("couple-wallet-share-inbox", 1);
            r.onupgradeneeded = () =>
              r.result.createObjectStore("images", { keyPath: "id" });
            r.onsuccess = () => resolve(r.result);
            r.onerror = () => reject(r.error);
          });
          await new Promise((resolve, reject) => {
            const tx = db.transaction("images", "readwrite");
            for (const file of images)
              tx.objectStore("images").put({
                id: crypto.randomUUID(),
                userId: data.id,
                file,
                createdAt: Date.now(),
              });
            tx.oncomplete = resolve;
            tx.onerror = () => reject(tx.error);
          });
          db.close();
          return Response.redirect(
            new URL("/?share=received", self.location.origin),
            303,
          );
        } catch {
          return Response.redirect(
            new URL("/?share=unsupported", self.location.origin),
            303,
          );
        }
      })(),
    );
    return;
  }
  // Never cache authenticated HTML, API responses or private attachments.
  if (event.request.mode === "navigate" && event.request.method === "GET") {
    event.respondWith(
      fetch(event.request).catch(() => caches.match("/offline")),
    );
    return;
  }
  if (
    event.request.method === "GET" &&
    (url.pathname.startsWith("/_next/static/") ||
      url.pathname.startsWith("/icons/"))
  ) {
    event.respondWith(
      caches.match(event.request).then(
        (hit) =>
          hit ||
          fetch(event.request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches
                .open(CACHE)
                .then((cache) => cache.put(event.request, copy));
            }
            return response;
          }),
      ),
    );
  }
});
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data.json();
  } catch {}
  event.waitUntil(
    self.registration.showNotification("Couple Wallet", {
      body: "มีการแจ้งเตือนใหม่ เปิดแอปเพื่อดูรายละเอียด",
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      tag: data.tag || "wallet",
      data: {
        url:
          typeof data.url === "string" &&
          data.url.startsWith("/") &&
          !data.url.startsWith("//")
            ? data.url
            : "/notifications",
      },
    }),
  );
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.openWindow(
      new URL(
        event.notification.data?.url || "/notifications",
        self.location.origin,
      ).href,
    ),
  );
});
