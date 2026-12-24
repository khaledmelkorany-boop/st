const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const DPR=Math.min(window.devicePixelRatio||1,3);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const LS={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const ICON={
none:'<path d="M18 11V6a2 2 0 0 0-4 0M14 10V4a2 2 0 0 0-4 0v2M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-5.9-2.4L3.4 16a2 2 0 0 1 3.2-2.4L8 15"/>',
home:'<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
tasks:'<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/>',
timer:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>',
pdf:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
board:'<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
lang:'<path d="M4 5h8M8 3v2M5 5c0 4 3 7 6 8M11 5c0 3-3 7-7 9"/><path d="m13 21 4-9 4 9M14.5 18h5"/>',
speaker:'<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
pen:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
hl:'<path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>',
eraser:'<path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/>',
temp:'<path d="M15.5 4.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/><path d="M12 20h2M17 20h4"/><path d="M5 3v3M3.5 4.5h3"/>',
fs:'<path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>',
fsx:'<path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/>',
undo:'<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-15-6.7L3 13"/>',
redo:'<path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 15-6.7L21 13"/>',
grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
img:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>',
focus:'<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
trash:'<path d="M3 6h18M8 6V4h8v2m-9 0 1 14h8l1-14"/>',
back:'<path d="M9 6l6 6-6 6"/>',
play:'<path d="M6 4l14 8-14 8z"/>',pause:'<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>',
reset:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
skip:'<path d="M5 4l10 8-10 8zM19 5v14"/>',
open:'<path d="M12 3v12m0 0-4-4m4 4 4-4"/><path d="M4 17v3h16v-3"/>',
chev:'<path d="m6 9 6 6 6-6"/>',bgi:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',free:'<path d="M3 16c2-9 4-9 5-4s3 5 5 0 4-8 8-3"/>',line:'<path d="M4 12h16M4 8v8M20 8v8"/>'};
const icon=n=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[n]}</svg>`;
function hydrate(r=document){$$('svg[data-i]',r).forEach(s=>{s.outerHTML=icon(s.dataset.i)})}
let toastT;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),3200)}

/* ---------- storage (IndexedDB with in-memory fallback) ---------- */
const DB=(()=>{let p;const mem={files:new Map(),kv:new Map()};let seq=1;
const open=()=>p||(p=new Promise((res,rej)=>{if(!window.indexedDB)return rej();const r=indexedDB.open('studyhub',1);r.onupgradeneeded=()=>{const d=r.result;d.createObjectStore('files',{keyPath:'id',autoIncrement:true});d.createObjectStore('kv',{keyPath:'id'})};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}));
const tx=async(s,m,f)=>{const d=await open();return new Promise((res,rej)=>{const t=d.transaction(s,m);const q=f(t.objectStore(s));t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)})};
const wrap=(fn,fb)=>async(...a)=>{try{return await fn(...a)}catch(e){window.DB_FAIL=1;return fb(...a)}};
return{
all:wrap(s=>tx(s,'readonly',st=>st.getAll()),s=>[...mem[s].values()]),
get:wrap((s,k)=>tx(s,'readonly',st=>st.get(k)),(s,k)=>mem[s].get(k)),
put:wrap((s,v)=>tx(s,'readwrite',st=>st.put(v)),(s,v)=>{if(s==='files'&&!v.id)v.id=seq++;mem[s].set(v.id,v);return v.id}),
del:wrap((s,k)=>tx(s,'readwrite',st=>st.delete(k)),(s,k)=>{mem[s].delete(k)})}})();

function setFocus(on){document.body.classList.toggle('focus',!!on);if(!on)$('#v-timer')?.classList.remove('zen');['#pFocus','#bFocus','#tmZen'].forEach(i=>{const b=$(i);if(b)b.classList.toggle('on',!!on)});setTimeout(()=>{if(typeof BDM!=='undefined')BDM.resize();if(typeof PDFM!=='undefined')PDFM.refit()},120)}
$('#fsBtn').onclick=async()=>{const d=document,el=d.documentElement,inFs=d.fullscreenElement||d.webkitFullscreenElement;
const fail=()=>toast('ملء الشاشة مش متاح هنا. افتح الملف في تبويب مستقل في المتصفح وجرّب تاني.');
try{if(inFs){await(d.exitFullscreen?d.exitFullscreen():d.webkitExitFullscreen())}
else if(el.requestFullscreen)await el.requestFullscreen();else if(el.webkitRequestFullscreen)el.webkitRequestFullscreen();else fail()}catch{fail()}};
['fullscreenchange','webkitfullscreenchange'].forEach(n=>document.addEventListener(n,()=>{$('#fsBtn').innerHTML=icon(document.fullscreenElement||document.webkitFullscreenElement?'fsx':'fs');setTimeout(()=>{if(typeof BDM!=='undefined')BDM.resize();if(typeof PDFM!=='undefined')PDFM.refit?.()},120)}));

const PAGES={home:'index.html',tasks:'tasks.html',timer:'timer.html',pdf:'pdf.html',board:'board.html',lang:'lang.html'};
const go=v=>nav(PAGES[v]||PAGES.home);
/* في ملء الشاشة بنفتح الصفحة التانية جوه إطار، عشان المتصفح ميقفلش ملء الشاشة */
function nav(url){const d=document;if(window!==top||!(d.fullscreenElement||d.webkitFullscreenElement)){location.href=url;return}
dispatchEvent(new Event('pagehide'));for(const n of['pagehide','beforeunload'])addEventListener(n,e=>e.stopImmediatePropagation(),true);
if(typeof store!=='undefined')store=null;for(let i=setTimeout(()=>{});i>0;i--){clearTimeout(i);clearInterval(i)}
const f=d.createElement('iframe');f.src=url;f.allow='fullscreen';f.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0;background:#fff';d.body.style.display='none';d.documentElement.append(f);f.onload=()=>f.focus()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b)go(b.dataset.go)});
hydrate();$('#fsBtn').innerHTML=icon('fs');
$$('nav [data-go]').forEach(b=>b.classList.toggle('on',b.dataset.go===document.body.dataset.page));
/* تنبيه انتهاء المؤقت وانت في صفحة تانية */
if(document.body.dataset.page!=='timer'){const st=LS.get('sh.timer.st',null);if(st&&st.running&&st.endAt>Date.now())setTimeout(()=>toast('المؤقت خلص، افتح صفحة المؤقت'),st.endAt-Date.now())}
/* زر ملء الشاشة والرجوع ليه بعد اختيار ملف */
(()=>{const d=document,el=d.documentElement,isFs=()=>d.fullscreenElement||d.webkitFullscreenElement,req=el.requestFullscreen||el.webkitRequestFullscreen,
picker=t=>t.closest('#pickBtn,#drop,input[type=file]');
if(window!==top){const b=$('#fsBtn');b.innerHTML=icon('fsx');b.onclick=()=>parent.postMessage('sh-fs','*');
d.addEventListener('click',e=>{if(!picker(e.target)&&!e.target.closest('#fsBtn,#tmFs')&&LS.get('sh.fs',false))parent.postMessage('sh-fs-on','*')},true);return}
const on=()=>{if(!isFs()&&req)Promise.resolve(req.call(el)).catch(()=>{})};
addEventListener('message',e=>{if(e.data==='sh-fs'){const was=isFs();LS.set('sh.fs',!was);if(was)(d.exitFullscreen||d.webkitExitFullscreen).call(d);else on()}else if(e.data==='sh-fs-on')on()});
d.addEventListener('click',e=>{const t=e.target;if(t.closest('#fsBtn')){LS.set('sh.fs',!isFs());return}if(!picker(t)&&!t.closest('#tmFs')&&LS.get('sh.fs',false))on()},true)})();
