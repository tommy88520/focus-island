// 只用來發番茄鐘通知的 service worker：Android 的 Chrome 不讓頁面直接 new Notification()，要透過 service worker 發。
// 不快取、不攔網路請求（沒有 fetch 事件），網站永遠拿最新版；啟用時順便清掉 Vercel 時期 PWA 留下的快取。
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

// 點通知：回到開著的那個分頁，沒有就開新的
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const win = wins[0];
      if (win) return win.focus();
      return self.clients.openWindow('/');
    })(),
  );
});
