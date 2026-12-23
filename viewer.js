const PDF={dpr:DPR,sz:'',doc:null,id:null,n:1,N:0,zoom:1,pw:612,ph:792,tok:0,fit:'w',rt:null,store:new Store(),rec:null,txt:new Map()};
const PDFS=Object.assign({thumbs:innerWidth>=900},LS.get('sh.pdf.ui',{}));
const PDFM={};
const stage=$('#stage'),wrap=$('#pgWrap'),pcv=$('#pdfCv'),acv=$('#annCv'),fcv=$('#fxCv'),hcv=$('#hlCv');
let pdfTS=Object.assign(defTS('#1d4ed8'),LS.get('sh.ts.pdf',{}));
const pdfInk=new Ink({fx:fcv,ts:pdfTS,tool:'none',store:PDF.store,key:()=>PDF.n,under:pcv,shapeHl:s=>pdfShapeHl(s),
toScene:(cx,cy)=>{const r=fcv.getBoundingClientRect();return[(cx-r.left)/PDF.zoom+(PDF.reg?.x0||0),(cy-r.top)/PDF.zoom+(PDF.reg?.y0||0)]},
scale:()=>PDF.zoom,dpr:()=>PDF.dpr,applyXf:c=>xf(c),
redrawBase:()=>drawAnnReq(),
/* الهايلايت بيترسم على طبقة تحت الـ PDF، والباقي فوقه */
addToBase:s=>{const c=(s.hl?hcv:acv).getContext('2d');xf(c);drawStroke(c,s)},
changed:()=>{saveAnnSoon();updDots()},saveTS:()=>LS.set('sh.ts.pdf',pdfTS),
onTool:t=>{fcv.style.pointerEvents=t==='none'?'none':'auto'},
onPan:(dx,dy)=>{stage.scrollLeft-=dx;stage.scrollTop-=dy},
onGesture:g=>{stage.scrollLeft-=g.dx;stage.scrollTop-=g.dy;if(Math.abs(g.ratio-1)>.002)zoomTo(PDF.zoom*g.ratio,false,g.cx,g.cy)}});
fcv.style.pointerEvents='none';
// the store is replaced per file, keep ink pointing at the current one
Object.defineProperty(pdfInk.o,'store',{get:()=>PDF.store,configurable:true});
const pdfTb=mkDock($('#pdfDock'),pdfInk);
function drawAnn(){const c=acv.getContext('2d'),h=hcv.getContext('2d');[c,h].forEach(x=>{x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,acv.width,acv.height);xf(x)});(PDF.store.pages[PDF.n]||[]).forEach(s=>{if(s.erase){drawStroke(h,s);drawStroke(c,s)}else drawStroke(s.hl?h:c,s)})}
let annQ=0;function drawAnnReq(){if(annQ)return;annQ=requestAnimationFrame(()=>{annQ=0;drawAnn()})}
let annT;function saveAnnSoon(){clearTimeout(annT);annT=setTimeout(saveAnn,600)}
function saveAnn(){if(PDF.id!=null)DB.put('kv',{id:'ann:'+PDF.id,pages:PDF.store.pages})}
async function loadPdfJs(){if(window.pdfjsLib)return window.pdfjsLib;await new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';s.onload=res;s.onerror=()=>rej(new Error('offline'));document.head.appendChild(s)});pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';return pdfjsLib}
/* مواضع سطور النص في الصفحة (من pdf.js) عشان الهايلايت يتظبط عليها */
async function loadText(page,n){if(PDF.txt.has(n))return;PDF.txt.set(n,[]);const doc=PDF.doc;
try{const tc=await page.getTextContent(),vp=page.getViewport({scale:1}),out=[];
for(const it of tc.items){if(!it.str||!it.str.trim())continue;const t=it.transform;if(Math.abs(t[1])>.01||Math.abs(t[2])>.01)continue;
const h=Math.hypot(t[2],t[3])||it.height,w=it.width;if(!w||!h)continue;const[x,yb]=vp.convertToViewportPoint(t[4],t[5]);
out.push({x1:x,x2:x+w,top:yb-h*.9,bot:yb+h*.3})}
if(doc===PDF.doc)PDF.txt.set(n,out)}catch{}}
function pdfShapeHl(s){const p=s.pts,n=p.length/2;let sy=0,mn=1e9,mx=-1e9;
for(let i=0;i<n;i++){sy+=p[2*i+1];if(p[2*i]<mn)mn=p[2*i];if(p[2*i]>mx)mx=p[2*i]}
const my=sy/n,items=PDF.txt.get(PDF.n)||[];let best=null,bd=1e9;
for(const it of items){if(mx<it.x1||mn>it.x2)continue;const h=it.bot-it.top,d=Math.abs(my-(it.top+it.bot)/2);if(d<h*.9&&d<bd){bd=d;best=it}}
if(!best){straightStroke(s);return}
const mid=(best.top+best.bot)/2,bh=best.bot-best.top;let top=best.top,bot=best.bot;
for(const it of items){if(mx<it.x1||mn>it.x2)continue;if(Math.abs((it.top+it.bot)/2-mid)<bh*.4){if(it.top<top)top=it.top;if(it.bot>bot)bot=it.bot}}
const y=(top+bot)/2;s.pts=[mn,y,mx,y];s.w=bot-top}
/* لون الخلفية حوالين الصفحة يتاخد من لون الورقة نفسها (اللون الغالب على أطرافها) */
function paperTone(cv){try{const w=28,h=Math.max(10,Math.round(w*cv.height/cv.width)),t=document.createElement('canvas');t.width=w;t.height=h;const c=t.getContext('2d',{willReadFrequently:true});c.drawImage(cv,0,0,w,h);const d=c.getImageData(0,0,w,h).data,B=new Map();
for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(x>1&&x<w-2&&y>1&&y<h-2)continue;const i=(y*w+x)*4;if(d[i+3]<200)continue;const k=(d[i]>>4)<<8|(d[i+1]>>4)<<4|(d[i+2]>>4),e=B.get(k)||[0,0,0,0];e[0]+=d[i];e[1]+=d[i+1];e[2]+=d[i+2];e[3]++;B.set(k,e)}
let best=null;B.forEach(e=>{if(!best||e[3]>best[3])best=e});if(!best)return;
const f=.94,r=Math.round(best[0]/best[3]*f),g=Math.round(best[1]/best[3]*f),b=Math.round(best[2]/best[3]*f);
$('#viewer').style.setProperty('--stg',`rgb(${r},${g},${b})`)}catch{}}
let pgT;function savePageSoon(){clearTimeout(pgT);pgT=setTimeout(()=>{if(!PDF.rec)return;const p=LS.get('sh.pdf.pos',{});p[PDF.rec.id]=PDF.n;LS.set('sh.pdf.pos',p)},300)}
function markThumb(){const box=$('#thumbs');if(!box.classList.contains('on'))return;const prev=$('.pt.cur',box);if(prev&&+prev.dataset.p===PDF.n)return;if(prev)prev.classList.remove('cur');const d=box.children[PDF.n-1];if(d){d.classList.add('cur');box.scrollTo({top:d.offsetTop-box.clientHeight/2+d.offsetHeight/2})}}
function updDots(){$$('#thumbs .pt').forEach(d=>d.classList.toggle('has',(PDF.store.pages[d.dataset.p]||[]).some(q=>!q.erase)));updHist()}
function updHist(){const u=$('#pUndo'),r=$('#pRedo');if(u)u.disabled=!PDF.store.u.length;if(r)r.disabled=!PDF.store.r.length}
function updNav(){$('#pNum').value=PDF.n;$('#pTot').textContent='/ '+PDF.N;$('#pMeta').textContent='صفحة '+PDF.n+' من '+PDF.N;$('#zLbl').textContent=Math.round(PDF.zoom*100)+'%';
$('#pgProg i').style.width=(PDF.N?PDF.n/PDF.N*100:0)+'%';$('#pPrev').disabled=PDF.n<=1;$('#pNext').disabled=PDF.n>=PDF.N;
const ef=PDF.fit==='a'?(innerWidth>innerHeight?'p':'w'):PDF.fit;$('#zFit').classList.toggle('on',ef==='w');$('#zFitP').classList.toggle('on',ef==='p');
stage.style.overflow=ef==='p'?'hidden':'auto';markThumb()}
$('#zIn').onclick=()=>zoomTo(PDF.zoom*1.2);$('#zOut').onclick=()=>zoomTo(PDF.zoom/1.2);$('#zFit').onclick=()=>zoomTo(0,'w');$('#zFitP').onclick=()=>zoomTo(0,'p');
$('#pPrev').onclick=()=>showPage(PDF.n-1);$('#pNext').onclick=()=>showPage(PDF.n+1);
$('#pNum').onchange=e=>showPage(+e.target.value||1);
/* تكبير بـ Ctrl + عجلة الماوس، وبإصبعين لما تكون الأداة "يد" */
stage.addEventListener('wheel',e=>{if(!PDF.doc||!(e.ctrlKey||e.metaKey))return;e.preventDefault();zoomTo(PDF.zoom*Math.exp(-e.deltaY*.01),false,e.clientX,e.clientY)},{passive:false});
let pinch=null;const tdist=e=>Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);
stage.addEventListener('touchstart',e=>{if(e.touches.length===2&&pdfInk.tool==='none')pinch=tdist(e)},{passive:true});
stage.addEventListener('touchmove',e=>{if(pinch&&e.touches.length===2&&pdfInk.tool==='none'){e.preventDefault();const d=tdist(e);zoomTo(PDF.zoom*d/pinch,false,(e.touches[0].clientX+e.touches[1].clientX)/2,(e.touches[0].clientY+e.touches[1].clientY)/2);pinch=d}},{passive:false});
stage.addEventListener('touchend',()=>{pinch=null});
function setThumbs(v){PDFS.thumbs=!!v;LS.set('sh.pdf.ui',PDFS);$('#thumbs').classList.toggle('on',PDFS.thumbs);$('#pThumbs').classList.toggle('on',PDFS.thumbs);markThumb();setTimeout(()=>PDFM.refit(),80)}
const TH={obs:null,q:[],busy:false,doc:null};
function buildThumbs(){const box=$('#thumbs');box.innerHTML='';TH.doc=PDF.doc;TH.q=[];
for(let i=1;i<=PDF.N;i++){const d=document.createElement('button');d.className='pt';d.dataset.p=i;d.innerHTML='<div class="tc"><canvas></canvas></div><span>'+i+'</span><u></u>';box.appendChild(d)}
if(TH.obs)TH.obs.disconnect();
TH.obs=new IntersectionObserver(es=>{es.forEach(en=>{if(en.isIntersecting){TH.obs.unobserve(en.target);TH.q.push(en.target);pumpThumbs()}})},{root:box,rootMargin:'300px'});
$$('.pt',box).forEach(d=>TH.obs.observe(d));updDots()}
/* المصغرات بتستنى لحد ما الصفحة الحالية تخلص رسم وبتشتغل بالتدريج */
async function pumpThumbs(){if(TH.busy)return;TH.busy=true;const doc=TH.doc;
while(TH.q.length&&doc===PDF.doc){while($('#pdfBusy').classList.contains('on')&&doc===PDF.doc)await new Promise(r=>setTimeout(r,200));await new Promise(r=>setTimeout(r,80));if(doc!==PDF.doc||!TH.q.length)break;const d=TH.q.shift();try{const pg=await doc.getPage(+d.dataset.p),v0=pg.getViewport({scale:1}),vp=pg.getViewport({scale:130/v0.width*DPR}),cv=$('canvas',d);cv.width=Math.round(vp.width);cv.height=Math.round(vp.height);$('.tc',d).style.aspectRatio='auto';await pg.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise}catch{}}
TH.busy=false;if(TH.q.length&&TH.doc===PDF.doc)pumpThumbs()}
$('#thumbs').addEventListener('click',e=>{const b=e.target.closest('.pt');if(!b)return;showPage(+b.dataset.p);if(innerWidth<=700)setThumbs(false)});
$('#pdfTb').addEventListener('click',e=>{const t=id=>e.target.closest('#'+id);
if(t('pBack'))closePdf();else if(t('pUndo'))doUndo(false);else if(t('pRedo'))doUndo(true);
else if(t('pThumbs'))setThumbs(!PDFS.thumbs);else if(t('pFocus'))setFocus(!document.body.classList.contains('focus'));else if(t('pPng'))savePng();
else if(t('pFs'))$('#fsBtn').click();
else if(t('pClr')){if(PDF.store.clearPage(PDF.n)){pdfInk.clearTemp();drawAnn();saveAnnSoon();updDots();toast('اتمسحت كتابة الصفحة — تقدر تتراجع')}else toast('مفيش كتابة على الصفحة دي')}});
function doUndo(redo){const st=PDF.store;if(PDF.id==null)return;const k=redo?st.redo():st.undo();if(k==null)return;if(+k!==PDF.n)showPage(+k);else drawAnn();saveAnnSoon();updDots()}
/* ===== محرك العرض: بيرسم الجزء الظاهر بس بدقة الشاشة الكاملة (خفيف وحاد مهما كبّرت) ===== */
const Q=Math.min(Math.max(window.devicePixelRatio||1,2),3),MAXPX=12e6,MAXZ=8,layers=[pcv,hcv,acv,fcv];
PDF.reg=null;PDF.pt=0;
function xf(c){const k=PDF.dpr*PDF.zoom;c.setTransform(k,0,0,k,-(PDF.reg?.x0||0)*k,-(PDF.reg?.y0||0)*k)}
function fitZoom(mode){if(mode==='a')mode=innerWidth>innerHeight?'p':'w';const s=getComputedStyle(stage),aw=(stage.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight))/PDF.pw,ah=(stage.clientHeight-parseFloat(s.paddingTop)-parseFloat(s.paddingBottom))/PDF.ph;return Math.max(.2,Math.min(MAXZ,mode==='p'?Math.min(aw,ah):aw))}
function place(){const z=PDF.zoom,r=PDF.reg||{x0:0,y0:0,x1:PDF.pw,y1:PDF.ph};wrap.style.width=PDF.pw*z+'px';wrap.style.height=PDF.ph*z+'px';
[...layers,pdfInk.live].forEach(c=>{Object.assign(c.style,{left:r.x0*z+'px',top:r.y0*z+'px',width:(r.x1-r.x0)*z+'px',height:(r.y1-r.y0)*z+'px'})})}
function visRect(){const s=stage.getBoundingClientRect(),w=wrap.getBoundingClientRect(),z=PDF.zoom;return{x0:Math.max(0,s.left-w.left)/z,y0:Math.max(0,s.top-w.top)/z,x1:Math.min(w.width,s.right-w.left)/z,y1:Math.min(w.height,s.bottom-w.top)/z}}
function region(){const z=PDF.zoom,w=PDF.pw*z,h=PDF.ph*z;if(w*h*Q*Q<=MAXPX&&Math.max(w,h)*Q<=8192)return null;
const v=visRect(),mx=(v.x1-v.x0)*.2,my=(v.y1-v.y0)*.2;return{x0:Math.max(0,v.x0-mx),y0:Math.max(0,v.y0-my),x1:Math.min(PDF.pw,v.x1+mx),y1:Math.min(PDF.ph,v.y1+my)}}
async function paint(page,n,preview){
const id=++PDF.pt,z=PDF.zoom,reg=region(),r=reg||{x0:0,y0:0,x1:PDF.pw,y1:PDF.ph},w=(r.x1-r.x0)*z,h=(r.y1-r.y0)*z;if(w<1||h<1)return;
const q=preview?1:Math.min(Q,Math.sqrt(MAXPX/(w*h)),8192/Math.max(w,h)),off=document.createElement('canvas');
off.width=Math.max(1,Math.round(w*q));off.height=Math.max(1,Math.round(h*q));
try{PDF.rt&&PDF.rt.cancel()}catch{}
PDF.rt=page.render({canvasContext:off.getContext('2d',{alpha:false}),viewport:page.getViewport({scale:z*q,offsetX:-r.x0*z*q,offsetY:-r.y0*z*q})});
try{await PDF.rt.promise}catch{off.width=off.height=0;return}
if(id!==PDF.pt||n!==PDF.n||z!==PDF.zoom){off.width=off.height=0;return}
PDF.reg=reg;PDF.dpr=q;place();
layers.forEach(c=>{if(c.width!==off.width||c.height!==off.height){c.width=off.width;c.height=off.height}});
pcv.getContext('2d').drawImage(off,0,0);drawAnn();pdfInk.fxHas=true;pdfInk.render();
if(!reg){paperTone(off);if(!preview&&PDF.rec&&!PDF.rec.thumb){const t=document.createElement('canvas');t.width=360;t.height=Math.round(360*off.height/off.width);t.getContext('2d').drawImage(off,0,0,t.width,t.height);PDF.rec.thumb=t.toDataURL('image/jpeg',.82);DB.put('files',PDF.rec)}}
off.width=off.height=0;return true}
async function showPage(n,keep){if(!PDF.doc)return;n=Math.max(1,Math.min(PDF.N,n|0||1));const my=++PDF.tok,fresh=n!==PDF.n||!keep;PDF.n=n;$('#pdfBusy').classList.add('on');savePageSoon();
const page=await PDF.doc.getPage(n);if(my!==PDF.tok)return;loadText(page,n);
const v=page.getViewport({scale:1});PDF.pw=v.width;PDF.ph=v.height;if(PDF.fit)PDF.zoom=fitZoom(PDF.fit);
if(fresh){PDF.reg=null;pdfInk.clearTemp();[hcv,acv,fcv].forEach(c=>c.getContext('2d').clearRect(0,0,1e5,1e5));[hcv,acv,fcv].forEach(c=>{c.width=c.width})}
place();if(!keep)stage.scrollTop=0;PDF.sz=stage.clientWidth+'x'+stage.clientHeight;updNav();
if(fresh)await paint(page,n,true); /* معاينة فورية وبعدها النسخة الحادة */
if(my!==PDF.tok)return;await paint(page,n);if(my===PDF.tok)$('#pdfBusy').classList.remove('on')}
function zoomTo(z,fit,ax,ay){if(!PDF.doc)return;const old=PDF.zoom;PDF.fit=fit||false;PDF.zoom=fit?fitZoom(fit):Math.max(.2,Math.min(MAXZ,z));place();updNav();
if(!fit&&ax!=null){const r=stage.getBoundingClientRect(),f=PDF.zoom/old;stage.scrollLeft=(stage.scrollLeft+ax-r.left)*f-(ax-r.left);stage.scrollTop=(stage.scrollTop+ay-r.top)*f-(ay-r.top)}
clearTimeout(zT);zT=setTimeout(()=>showPage(PDF.n,true),120)}
let rpT=0,zT;stage.addEventListener('scroll',()=>{if(!PDF.reg||rpT)return;rpT=setTimeout(async()=>{rpT=0;const v=visRect(),r=PDF.reg;
if(r&&!pdfInk.cur&&(v.x0<r.x0||v.y0<r.y0||v.x1>r.x1||v.y1>r.y1)){const n=PDF.n;await paint(await PDF.doc.getPage(n),n)}},90)},{passive:true});
async function savePng(){if(!PDF.doc)return;const pg=await PDF.doc.getPage(PDF.n),s=Math.min(4,Math.sqrt(16e6/(PDF.pw*PDF.ph)));
const mk=()=>{const c=document.createElement('canvas');c.width=Math.round(PDF.pw*s);c.height=Math.round(PDF.ph*s);return c},o=mk(),hl=mk(),ink=mk(),c=o.getContext('2d');
await pg.render({canvasContext:c,viewport:pg.getViewport({scale:s})}).promise;
const hc=hl.getContext('2d'),ic=ink.getContext('2d');hc.scale(s,s);ic.scale(s,s);(PDF.store.pages[PDF.n]||[]).forEach(k=>{if(k.erase){drawStroke(hc,k);drawStroke(ic,k)}else drawStroke(k.hl?hc:ic,k)});
c.globalCompositeOperation='multiply';c.drawImage(hl,0,0);c.globalCompositeOperation='source-over';c.drawImage(ink,0,0);
o.toBlob(b=>{if(!b)return;const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=PDF.rec.name.replace(/\.pdf$/i,'')+'-p'+PDF.n+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)})}
/* فتح الملفات التقيلة: pdf.js بيطلب الأجزاء اللي محتاجها بس من الملف بدل ما يحمّله كله في الرام */
async function openRec(id){let rec;try{rec=await DB.get('files',id);if(!rec)return go('pdf');const lib=await loadPdfJs();
const range=new lib.PDFDataRangeTransport(rec.blob.size,null);
range.requestDataRange=(a,b)=>rec.blob.slice(a,b).arrayBuffer().then(d=>range.onDataRange(a,new Uint8Array(d)));
const cdn='https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/';
PDF.doc=await lib.getDocument({range,rangeChunkSize:1<<20,disableAutoFetch:true,disableStream:true,isEvalSupported:false,cMapUrl:cdn+'cmaps/',cMapPacked:true,standardFontDataUrl:cdn+'standard_fonts/'}).promise
}catch(e){console.error(e);toast('تعذر فتح الملف. اتأكد من الإنترنت وإن الملف سليم');return}
const saved=await DB.get('kv','ann:'+id);PDF.store=new Store(saved&&saved.pages);PDF.id=id;PDF.rec=rec;PDF.N=PDF.doc.numPages;PDF.fit='w';PDF.txt=new Map();
const start=LS.get('sh.pdf.pos',{})[id]||rec.page||1;rec.last=Date.now();rec.N=PDF.N;$('#pTitle').textContent=rec.name;document.title=rec.name;
pdfInk.tool='none';fcv.style.pointerEvents='none';pdfTb.refresh();setFocus(true);buildThumbs();setThumbs(PDFS.thumbs);PDF.n=0;await showPage(Math.min(start,PDF.N));DB.put('files',rec)}
function closePdf(){clearTimeout(annT);saveAnn();setTimeout(()=>go('pdf'),150)}
PDFM.refit=()=>{if(PDF.doc)showPage(PDF.n,true)};
addEventListener('resize',()=>{clearTimeout(zT);zT=setTimeout(PDFM.refit,150)});
addEventListener('pagehide',saveAnn);document.addEventListener('visibilitychange',()=>{if(document.hidden)saveAnn()});
const qid=new URLSearchParams(location.search).get('id');if(qid)openRec(+qid);else go('pdf');

