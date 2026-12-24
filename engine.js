/* واجهة محرك الرسم: Worker منفصل */
function localWorker(){const me={},port={postMessage:data=>me.onmessage({data})};window.RW_PORT=port;
const load=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(Error('ملف ناقص: '+src));document.head.append(s)});
const ready=['pdf.min.js','pdf.worker.min.js','render-worker.js'].reduce((p,f)=>p.then(()=>load(f)),Promise.resolve());
me.postMessage=m=>ready.then(()=>port.onmessage({data:m})).catch(e=>me.onmessage({data:{id:m.id,err:e.message}}));return me}
const Engine=(()=>{let w;try{w=new Worker('render-worker.js')}catch(e){console.warn(e);w=localWorker()}
const wait=new Map();let seq=0;
w.onmessage=({data:m})=>{const p=wait.get(m.id);if(!p)return;wait.delete(m.id);m.err?p.no(Error(m.err)):p.ok(m.r)};
w.onerror=e=>{wait.forEach(p=>p.no(Error(e.message)));wait.clear()};
const call=(type,a)=>{const id=++seq;return{promise:new Promise((ok,no)=>{wait.set(id,{ok,no});w.postMessage({...a,type,id})}),cancel:()=>w.postMessage({type:'cancel',id})}};
return{call}})();
