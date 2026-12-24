const PDFM={};
const openRec=id=>{nav('viewer.html?id='+encodeURIComponent(id))};
async function addFiles(files){let last=null;for(const f of files){if(!/pdf$/i.test(f.name)&&f.type!=='application/pdf')continue;const all=await DB.all('files');let rec=all.find(r=>r.name===f.name&&r.size===f.size);
if(rec){rec.last=Date.now();await DB.put('files',rec);last=rec.id}else{const id=await DB.put('files',{name:f.name,size:f.size,added:Date.now(),last:Date.now(),blob:f,page:1,thumb:''});last=id}}
if(last==null){toast('اختار ملف PDF');return}
const all=(await DB.all('files')).sort((a,b)=>b.last-a.last);for(const r of all.slice(20))await DB.del('files',r.id);
if(window.DB_FAIL){toast('الملف متحفظش: المساحة مش كفاية أو المتصفح مانع التخزين');return}
openRec(last)}
async function renderLib(){const all=(await DB.all('files')).map(r=>({...r,page:LS.get('sh.pdf.pos',{})[r.id]||r.page})).sort((a,b)=>b.last-a.last);($('#hPdf')||{}).textContent=all.length?`${all.length} ملف حديث`:'افتح ملفاتك واكتب عليها بالأقلام';
const pct=r=>r.N?Math.min(100,Math.round((r.page||1)/r.N*100)):0;
const cov=r=>`<div class="cov" style="${r.thumb?`background-image:url(${r.thumb})`:''}">${r.thumb?'':icon('pdf')}${r.N?`<span class="bd">${r.page||1} / ${r.N}</span>`:''}</div>`;
const ct=$('#cont');
if(all.length){const r=all[0];ct.classList.add('on');ct.dataset.id=r.id;ct.innerHTML=`${cov(r)}<div class="ci"><span class="ck">كمّل من حيث وقفت</span><div class="cn">${esc(r.name)}</div><div class="cm">${r.N?`صفحة ${r.page||1} من ${r.N} · ${pct(r)}%`:'جاهز للفتح'}</div><div class="pb"><i style="width:${pct(r)}%"></i></div><span class="btn pri cgo">تابع القراءة</span></div>`}
else{ct.classList.remove('on');delete ct.dataset.id;ct.innerHTML=''}
$('#lsec').style.display=all.length?'flex':'none';
const q=$('#libQ');q.style.display=all.length>5?'block':'none';const term=q.value.trim().toLowerCase();const list=term?all.filter(r=>r.name.toLowerCase().includes(term)):all;
$('#fgrid').innerHTML=list.map(r=>`<div class="card fcard" data-id="${r.id}" role="button" tabindex="0">${cov(r)}<div class="nm">${esc(r.name)}</div><div class="pb"><i style="width:${pct(r)}%"></i></div><div class="mt">${(r.size/1048576).toFixed(1)} MB · ${new Date(r.last).toLocaleDateString('ar-EG',{day:'numeric',month:'short'})}</div><button class="x" data-del="${r.id}" title="حذف من القائمة">×</button></div>`).join('')||(all.length?'<p class="sub">مفيش نتائج للبحث ده.</p>':'')}
$('#libQ').addEventListener('input',()=>renderLib());
$('#lib').addEventListener('click',async e=>{const d=e.target.closest('[data-del]');if(d){e.stopPropagation();if(confirm('تحذف الملف وكتابتك عليه من القائمة؟')){await DB.del('files',+d.dataset.del);await DB.del('kv','ann:'+d.dataset.del);renderLib()}return}const c=e.target.closest('.fcard,.cont');if(c&&c.dataset.id)openRec(+c.dataset.id)});
$('#lib').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.target.closest('[data-del]')){const c=e.target.closest('.fcard');if(c)openRec(+c.dataset.id)}});
$('#pickBtn').onclick=()=>$('#pickIn').click();$('#pickIn').onchange=e=>{addFiles([...e.target.files]);e.target.value=''};
const dz=$('#drop');dz.addEventListener('click',e=>{if(e.target.id!=='pickIn')$('#pickIn').click()});dz.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('#pickIn').click()}});
['dragenter','dragover'].forEach(n=>dz.addEventListener(n,e=>{e.preventDefault();dz.classList.add('over')}));['dragleave','drop'].forEach(n=>dz.addEventListener(n,e=>{e.preventDefault();dz.classList.remove('over')}));dz.addEventListener('drop',e=>addFiles([...e.dataTransfer.files]));
PDFM.enter=()=>{if(!PDF.doc)renderLib();else showPage(PDF.n,true)};

navigator.storage?.persist?.();renderLib();
navigator.serviceWorker?.register('sw.js').catch(()=>{});
