/* Keeps the site working without internet after the first visit. Raise the number when you change files. */
const V = 'tahs-2';
const FILES = ['./', 'index.html', 'privacy.html', 'manifest.json', 'icon.svg', 'icon-192.png', 'icon-512.png', 'css/app.css',
  ...['config', 'app', 'ui', 'lab', 'store', 'content', 'pseudo', 'flow', 'logic', 'numbers', 'runners', 'life', 'past', 'figures', 'photos'].map(f => `js/${f}.js`),
  ...['g8', 'g9', 'o', 'as', 'py', 'tasks', 'papers'].map(f => `content/${f}.txt`),
  ...['firebase-app-compat.js', 'firebase-auth-compat.js', 'firebase-firestore-compat.js', 'skulpt.min.js', 'skulpt-stdlib.js', 'sql-wasm.js', 'sql-wasm.wasm'].map(f => 'vendor/' + f),
  ...['ahn-400', 'ahn-700', 'ahm-400', 'ahm-700', 'bricolage'].map(f => `fonts/${f}.woff2`)];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('tahs-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/__/') || u.pathname.includes('/docs/')) return; /* Google sign-in pages and guides are never kept */
  /* network first, so updates arrive; the saved copy when there is no internet */
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
