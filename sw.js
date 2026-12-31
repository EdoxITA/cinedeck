// Network-only service worker: never cache or transmit a private camera feed or private account data.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',()=>{ /* Browser uses its ordinary authenticated request path. */ });
