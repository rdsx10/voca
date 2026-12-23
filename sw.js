const C = 'voca-v15';
const SHELL = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './dict.txt', './routine.txt'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin === location.origin) {
    if (e.request.mode === 'navigate') {
      e.respondWith(
        fetch(e.request, { cache:'no-store' })
          .then(r => { const cp = r.clone(); caches.open(C).then(c => c.put('./index.html', cp)); return r; })
          .catch(() => caches.match('./index.html'))
      );
      return;
    }
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
    return;
  }
  // Firebase 라이브러리는 캐시해서 오프라인에서도 앱이 열리게 함
  if (u.hostname === 'www.gstatic.com') {
    e.respondWith(
      caches.match(e.request).then(r => r || fetch(e.request).then(res => {
        const cp = res.clone(); caches.open(C).then(c => c.put(e.request, cp)); return res;
      }))
    );
  }
});

// 알림을 누르면 앱을 열거나 앞으로 가져옴
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type:'window', includeUncontrolled:true }).then(cs => {
    for (const c of cs) if ('focus' in c) return c.focus();
    return self.clients.openWindow('./');
  }));
});
