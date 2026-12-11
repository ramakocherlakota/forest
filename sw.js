// This app has moved to https://ramakocherlakota.github.io/playtime/.
// Clear the old offline copy and stop handling this address.
self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // Only this app's old copy: the other apps on this site keep theirs.
      for (const key of await caches.keys()) if (key.startsWith('forest-')) await caches.delete(key);
      await self.registration.unregister();
      for (const client of await self.clients.matchAll({ type: 'window' })) client.navigate(client.url);
    })()
  );
});
