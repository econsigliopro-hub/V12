
self.addEventListener('install',e=>{e.waitUntil(caches.open('noobs-v1').then(c=>c.addAll([
  './','./index.html','./styles.css','./app.js','./manifest.json','./logo.png','./favicon.png','./apple-touch-icon.png',
  './background.wav','./win.wav','./shot.wav'
])))});
self.addEventListener('fetch',e=>{e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)))});
