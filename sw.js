/* تخزين ملفات العارض عشان الفتحة التانية تبقى فورية */
const V='viewer-v10',FILES=['pdf.html','viewer.html','base.css','prayer.css','tools.css','pdf.css','lib.css','viewer.css','common.js','data.js','prayer.js','ink.js','tools.js','library.js','engine.js','viewer.js','render-worker.js','pdf.min.js','pdf.worker.min.js'];
self.oninstall=e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>skipWaiting()));
self.onactivate=e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim()));
self.onfetch=e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||!(u.origin===location.origin||/jsdelivr|fonts\.g/.test(u.host)))return;
e.respondWith(caches.open(V).then(async c=>{const hit=await c.match(e.request,{ignoreSearch:u.origin===location.origin});
const net=fetch(e.request).then(r=>{if(r.ok||r.type==='opaque')c.put(e.request,r.clone());return r});
if(hit){net.catch(()=>{});return hit}return net}))};
