const sc=$('#stage'),doc=$('#doc'),live=$('#live'),lx=live.getContext('2d');
const D=Math.min(devicePixelRatio||1,3),BASE=6e6,qid=+new URLSearchParams(location.search).get('id');
let pdf,rec,store,pages=[],s=1,cur=null,temps=[],fade=0,busy=false,task=null,tm=0,saveT=0,now=1;
const vis=new Set(),PDF={txt:new Map(),n:1};
const ink={tool:'none',ts:Object.assign(defTS('#1d4ed8'),LS.get('sh.ts.pdf',{})),o:{saveTS:()=>LS.set('sh.ts.pdf',ink.ts)},
setTool(t){this.tool=t;cur=null;sc.classList.toggle('draw',t!=='none');req();this.o.onDraw&&dock.refresh()}};
let dock;
const io=new IntersectionObserver(es=>{es.forEach(e=>{const p=pages[e.target.dataset.n-1];if(e.isIntersecting)vis.add(p);else{vis.delete(p);free(p)}});later()},{root:sc,rootMargin:'80% 0px'});
function cv(cls,w,h){const c=document.createElement('canvas');c.className=cls;c.width=Math.max(1,w|0);c.height=Math.max(1,h|0);return c}
function drop(c){if(c){c.width=c.height=0;c.remove()}}
function free(p){if(p.task){p.task.cancel();p.task=null}drop(p.base);drop(p.det);drop(p.ink);drop(p.hl);p.base=p.det=p.ink=p.hl=p.cov=null;p.at=0}
/* نأجل الرسم لحد ما السحب يهدى، عشان التمرير يفضل ناعم */
function later(ms=90){clearTimeout(tm);tm=setTimeout(pump,ms)}
/* الكتابة بتترسم للجزء الظاهر بس (وحواليه شوية) بدقة الشاشة الحقيقية، فتفضل حادة مهما كبّرت */
function seen(p,m){const a=sc.getBoundingClientRect(),b=p.el.getBoundingClientRect(),mx=a.width*m,my=a.height*m,
x0=Math.max(0,a.left-mx-b.left),y0=Math.max(0,a.top-my-b.top),x1=Math.min(b.width,a.right+mx-b.left),y1=Math.min(b.height,a.bottom+my-b.top);
return x1-x0>1&&y1-y0>1?[x0,y0,x1,y1]:null}
function paintInk(p){const list=store.pages[p.n]||[],r=seen(p,.25);p.cov=null;
for(const [key,part] of [['hl',list.filter(k=>k.hl||k.erase)],['ink',list.filter(k=>!k.hl)]]){if(!part.length||!r){drop(p[key]);p[key]=null;continue}
const [x0,y0,x1,y1]=r,w=x1-x0,h=y1-y0,q=Math.min(D,Math.sqrt(12e6/(w*h))),W=Math.ceil(w*q),H=Math.ceil(h*q);
if(!p[key]){p[key]=cv(key,W,H);p.el.append(p[key])}const el=p[key];if(el.width!==W||el.height!==H){el.width=W;el.height=H}
Object.assign(el.style,{left:x0/(p.w*s)*100+'%',top:y0/(p.h*s)*100+'%',width:W/q/(p.w*s)*100+'%',height:H/q/(p.h*s)*100+'%'});
const c=el.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,H);c.setTransform(q*s,0,0,q*s,-x0*q,-y0*q);part.forEach(k=>drawStroke(c,k));
p.cov=[x0/s,y0/s,x1/s,y1/s]}
thumbDot(p.n)}
/* لو التمرير كشف جزء لسه متكتبش، نعيد رسمه فورًا */
function coverInk(){for(const p of vis){if(!store?.pages[p.n]?.length)continue;const r=seen(p,0),c=p.cov;
if(r&&(!c||r[0]/s<c[0]-1||r[1]/s<c[1]-1||r[2]/s>c[2]+1||r[3]/s>c[3]+1))paintInk(p)}}
const repaintInk=()=>{if(store)vis.forEach(paintInk)};
async function render(p,det,low){const z=s;let x=0,y=0,w=p.w*z,h=p.h*z;
if(det){const a=sc.getBoundingClientRect(),b=p.el.getBoundingClientRect();x=Math.max(0,a.left-b.left);y=Math.max(0,a.top-b.top);w=Math.min(b.width,a.right-b.left)-x;h=Math.min(b.height,a.bottom-b.top)-y;if(w<2||h<2)return}
let q=Math.min(D*1.25,Math.sqrt(BASE/(w*h)));if(low)q*=.35;
const t=p.task=Engine.call('render',{n:p.n,scale:z*q,x:-x*q,y:-y*q,w:w*q,h:h*q});let r;
try{r=await t.promise}catch(e){if(!/cancel/i.test(e.message))throw e;return}finally{p.task=null}
if(r.pw!==p.w||r.ph!==p.h){p.w=r.pw;p.h=r.ph;p.el.style.setProperty('--w',p.w);p.el.style.setProperty('--h',p.h);r.img.close();return}
if(z!==s||!vis.has(p)){r.img.close();return}
const c=cv(det?'det':'base',r.img.width,r.img.height);c.getContext('2d',{alpha:false}).drawImage(r.img,0,0);r.img.close();
if(det){Object.assign(c.style,{left:x/(p.w*z)*100+'%',top:y/(p.h*z)*100+'%',width:w/(p.w*z)*100+'%',height:h/(p.h*z)*100+'%'});drop(p.det);p.det=c}
else{drop(p.base);p.base=c;if(!low){p.at=z;p.low=q<D*.95;loadText(p.n)}paintInk(p);
if(!low&&p.n===1&&!rec.thumb){const th=cv('',360,360*p.h/p.w);th.getContext('2d').drawImage(c,0,0,th.width,th.height);rec.thumb=th.toDataURL('image/jpeg',.82);DB.put('files',rec)}}
p.el.append(c)}
/* رسمة واحدة في المرة: الأقرب لعينك الأول */
async function pump(){if(busy||!pdf)return;busy=true;
const mid=sc.getBoundingClientRect().top+sc.clientHeight/2,dist=p=>{const r=p.el.getBoundingClientRect();return r.top>mid?r.top-mid:r.bottom<mid?mid-r.bottom:0};
const list=[...vis].sort((a,b)=>dist(a)-dist(b));let p=list.find(p=>!p.base),det=false;const low=!!p;p||=list.find(p=>p.at!==s);
if(!p&&list[0]&&list[0].low&&!list[0].det){p=list[0];det=true}
if(p){try{await render(p,det,low)}catch(e){console.error(e);p.at=s}}
busy=false;if(p)later(10)}
function setScale(n,cx,cy){n=Math.max(.3,Math.min(6,n));const a=sc.getBoundingClientRect();cx??=a.left+a.width/2;cy??=a.top+a.height/2;
const el=(document.elementFromPoint(cx,cy)?.closest('.pg'))||pages[now-1].el,r=el.getBoundingClientRect(),fx=(cx-r.left)/r.width,fy=(cy-r.top)/r.height;
s=n;doc.style.setProperty('--s',s);$('#zLbl').textContent=Math.round(s*100)+'%';const b=el.getBoundingClientRect();sc.scrollLeft+=b.left+fx*b.width-cx;sc.scrollTop+=b.top+fy*b.height-cy;
temps=[];vis.forEach(p=>{p.task?.cancel();drop(p.det);p.det=null});repaintInk();later(150)}
const fit=()=>setScale((sc.clientWidth-16)/pages[now-1].w);
function sizeLive(){const r=sc.getBoundingClientRect();Object.assign(live.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});live.width=r.width*D;live.height=r.height*D}
function onLive(p,k,al){const a=sc.getBoundingClientRect(),b=p.el.getBoundingClientRect();lx.setTransform(D*s,0,0,D*s,(b.left-a.left)*D,(b.top-a.top)*D);drawStroke(lx,k,al)}
function frame(){fade=0;lx.setTransform(1,0,0,1,0,0);lx.clearRect(0,0,live.width,live.height);
const t=performance.now(),hold=(ink.ts.temp.hold||.5)*1000+400;if(cur?.k.temp)temps.forEach(o=>o.t=t);temps=temps.filter(o=>t-o.t<hold);temps.forEach(o=>onLive(o.p,o.k,Math.min(1,(hold-(t-o.t))/400)));
if(cur&&ink.tool!=='eraser'){let k=cur.k;if(k.snap){k={...k,pts:k.pts.slice()};shape(cur.p,k)}onLive(cur.p,k,1)}
if(temps.length)req()}
function shape(p,k){PDF.n=p.n;pdfShapeHl(k)}
const req=()=>{fade||=requestAnimationFrame(frame)};
const pt=(p,e)=>{const r=p.el.getBoundingClientRect();return[(e.clientX-r.left)/s,(e.clientY-r.top)/s]};
/* ممحاة واقعية: بتمسح المساحة اللي بتعدي عليها بالظبط، وشكلها وزاويتها ظاهرين */
const rubs=new Map(),eraserR=()=>ink.ts.eraser.s*3+6;
function rub(id,cx,cy,r,l,deg){let o=rubs.get(id);if(!o){o={el:document.createElement('i')};o.el.className='ecur';document.body.append(o.el);rubs.set(id,o)}
const an=deg*Math.PI/180;Object.assign(o.el.style,{left:cx+'px',top:cy+'px',width:2*(r+l)+'px',height:2*r+'px',transform:`translate(-50%,-50%) rotate(${deg}deg)`});
const el=document.elementFromPoint(cx,cy)?.closest('.pg');if(!el){o.es=null;return}const p=pages[el.dataset.n-1],[x,y]=pt(p,{clientX:cx,clientY:cy});
if(!store.pages[p.n]?.some(q=>!q.erase))return;
if(!o.es||o.p!==p){o.p=p;o.es={erase:true,color:'#000',w:2*r/s,l:l/s,an:[an],pts:[x,y],bb:[-1e9,-1e9,1e9,1e9]};store.add(p.n,o.es)}else{o.es.pts.push(x,y);o.es.an.push(an)}
const t=o.es,seg={...t,pts:t.pts.slice(-4),an:t.an.slice(-2)};for(const c of[p.hl,p.ink])if(c)drawStroke(c.getContext('2d'),seg)}
function rubEnd(){if(!rubs.size)return;rubs.forEach(o=>o.el.remove());rubs.clear();save()}
sc.addEventListener('pointerdown',e=>{const el=e.target.closest('.pg');const tool=ink.tool;if(tool==='none'||!el||!e.isPrimary)return;const p=pages[el.dataset.n-1],[x,y]=pt(p,e);
sc.setPointerCapture(e.pointerId);dock.close?.();ink.o.onDraw?.();const st=ink.ts[tool],k={pts:[x,y,x+.01,y],w:(st.s*(tool==='hl'?3.5:1))/s,color:st.c,hl:tool==='hl',snap:tool==='hl'&&st.mode!=='free',temp:tool==='temp'};
cur={p,k,id:e.pointerId};if(tool==='eraser')rub('p',e.clientX,e.clientY,eraserR(),0,0);req()});
sc.addEventListener('pointermove',e=>{if(!cur||e.pointerId!==cur.id)return;for(const ev of e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e]){const[x,y]=pt(cur.p,ev);if(ink.tool==='eraser')rub('p',ev.clientX,ev.clientY,eraserR(),0,0);else cur.k.pts.push(x,y)}req()});
function end(){rubEnd();if(!cur)return;const{p,k}=cur;cur=null;store.grp=false;
if(k.temp)temps.push({p,k,t:performance.now()});else if(ink.tool!=='eraser'){if(k.snap)shape(p,k);bbox(k);store.add(p.n,k);paintInk(p)}save();req()}
sc.addEventListener('pointerup',end);sc.addEventListener('pointercancel',()=>{if(!palm)rubEnd();cur=null;store.grp=false;req()});
/* إصبعين: لازقين في بعض = تحريك بس، متفرقين = تحريك وتكبير */
let g=null;const two=e=>{const[a,b]=e.touches;return{x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2,d:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)||1}};
sc.addEventListener('touchstart',e=>{if(e.touches.length!==2||!e.cancelable)return;e.preventDefault();rubEnd();cur=null;if(store)store.grp=false;temps=[];req();
const m=two(e),r=doc.getBoundingClientRect();g={a:m,b:m,near:m.d<TWO_NEAR,l:sc.scrollLeft,t:sc.scrollTop};if(!g.near)doc.style.transformOrigin=`${m.x-r.left}px ${m.y-r.top}px`},{passive:false});
sc.addEventListener('touchmove',e=>{if(!g||e.touches.length!==2)return;e.preventDefault();g.b=two(e);const dx=g.b.x-g.a.x,dy=g.b.y-g.a.y;
if(g.near){sc.scrollLeft=g.l-dx;sc.scrollTop=g.t-dy}else doc.style.transform=`translate(${dx}px,${dy}px) scale(${g.b.d/g.a.d})`},{passive:false});
function gEnd(e){if(!g||e.touches.length>1)return;const{a,b,near}=g;g=null;if(near)return;doc.style.transform='';sc.scrollLeft-=b.x-a.x;sc.scrollTop-=b.y-a.y;if(Math.abs(b.d/a.d-1)>.03)setScale(s*b.d/a.d,a.x,a.y);else coverInk()}
sc.addEventListener('touchend',gEnd);sc.addEventListener('touchcancel',gEnd);
let sr=0;sc.addEventListener('scroll',()=>{temps=[];req();vis.forEach(p=>{if(p.det){drop(p.det);p.det=null}});later(120);
sr||=requestAnimationFrame(()=>{sr=0;coverInk();const a=sc.getBoundingClientRect(),y=a.top+a.height/2;for(const p of vis){const r=p.el.getBoundingClientRect();if(r.top<=y&&r.bottom+10>=y){now=p.n;ui();const m=LS.get('sh.pdf.pos',{});m[qid]=now;LS.set('sh.pdf.pos',m);break}}})},{passive:true});
function save(){clearTimeout(saveT);saveT=setTimeout(flush,600)}
function flush(){if(store)DB.put('kv',{id:'ann:'+qid,pages:store.pages})}
function step(k){if(k==null)return;paintInk(pages[k-1]);save()}
function ui(){PDF.n=now;const n=pages.length;if(document.activeElement!==$('#pNum'))$('#pNum').value=now;$('#pTot').textContent='/ '+n;$('#pMeta').textContent=`صفحة ${now} من ${n}`;
$('#pRange').value=now;$('#zLbl').textContent=Math.round(s*100)+'%';$('#pPrev').disabled=now<=1;$('#pNext').disabled=now>=n;
$$('#thumbs .pt').forEach((d,i)=>d.classList.toggle('on',i===now-1))}
const jump=n=>{now=Math.max(1,Math.min(pages.length,n|0||1));pages[now-1].el.scrollIntoView();ui()};
const on=(id,f)=>{const el=$('#'+id);if(el)el.onclick=f};
on('pUndo',()=>step(store.undo()));on('pRedo',()=>step(store.redo()));
on('pClr',()=>{if(store.clearPage(now)){step(now);toast('اتمسحت كتابة الصفحة، تقدر تتراجع')}else toast('مفيش كتابة على الصفحة دي')});
on('zIn',()=>setScale(s*1.25));on('zOut',()=>setScale(s/1.25));on('zFit',fit);
on('zFitP',()=>{const p=pages[now-1];setScale(Math.min((sc.clientWidth-16)/p.w,(sc.clientHeight-100)/p.h));jump(now)});
on('pPrev',()=>jump(now-1));on('pNext',()=>jump(now+1));$('#pNum').onchange=e=>{e.target.blur();jump(+e.target.value)};
on('pBack',()=>{flush();setTimeout(()=>go('pdf'),120)});on('pFs',()=>$('#fsBtn').click());
const relayout=()=>setTimeout(()=>{sizeLive();repaintInk();later()},250);
$('#pFocus').innerHTML=icon('focus');
on('pFocus',()=>{$('#pFocus').classList.toggle('on',document.body.classList.toggle('zen'));$('#vmore').hidden=true;relayout()});
/* المصغرات: بتترسم وقت ما تظهر بس */
let thumbsOn=LS.get('sh.pdf.ui',{}).thumbs??innerWidth>=900,thChain=Promise.resolve();
const tio=new IntersectionObserver(es=>es.forEach(e=>{const d=e.target;if(!e.isIntersecting||d.dataset.done)return;d.dataset.done=1;
thChain=thChain.then(async()=>{while(busy)await new Promise(r=>setTimeout(r,120));const p=pages[d.dataset.n-1],r=await Engine.call('render',{n:p.n,scale:200/p.w,x:0,y:0,w:200}).promise,c=cv('',r.img.width,r.img.height);c.getContext('2d').drawImage(r.img,0,0);r.img.close();d.prepend(c)}).catch(()=>{})}),{root:$('#thumbs')});
function showThumbs(x){thumbsOn=x;LS.set('sh.pdf.ui',{thumbs:x});$('#thumbs').classList.toggle('on',x);$('#pThumbs').classList.toggle('on',x);relayout()}
function thumbDot(n){$('#thumbs .pt[data-n="'+n+'"]')?.classList.toggle('has',!!store.pages[n]?.length)}
function buildThumbs(){$('#thumbs').innerHTML=pages.map(p=>`<button class="pt" data-n="${p.n}"><i></i><span>${p.n}</span></button>`).join('');$$('#thumbs .pt').forEach(d=>{tio.observe(d);thumbDot(+d.dataset.n)});showThumbs(thumbsOn)}
on('pThumbs',()=>showThumbs(!thumbsOn));$('#thumbs').onclick=e=>{const b=e.target.closest('.pt');if(b)jump(+b.dataset.n)};
addEventListener('keydown',e=>{if(e.target.matches('input')||!store)return;const k={KeyP:'pen',KeyH:'hl',KeyE:'eraser',KeyT:'temp',Escape:'none'}[e.code];
if(e.ctrlKey&&e.code==='KeyZ'){e.preventDefault();step(e.shiftKey?store.redo():store.undo())}else if(!e.ctrlKey&&k){ink.setTool(k);dock.refresh()}});
on('pPng',async()=>{const p=pages[now-1],n=now,q=Math.min(3,Math.sqrt(12e6/(p.w*p.h))),r=await Engine.call('render',{n,scale:q,x:0,y:0,w:p.w*q,h:p.h*q}).promise,o=cv('',r.img.width,r.img.height),k=cv('',o.width,o.height),c=o.getContext('2d');
c.drawImage(r.img,0,0);r.img.close();const kc=k.getContext('2d');kc.scale(q,q);(store.pages[n]||[]).forEach(x=>drawStroke(kc,x));c.drawImage(k,0,0);
o.toBlob(b=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=rec.name.replace(/\.pdf$/i,'')+'-'+n+'.png';a.click()})});
addEventListener('resize',()=>{sizeLive();repaintInk();later(200)});addEventListener('pagehide',flush);
(async()=>{try{rec=await DB.get('files',qid);if(!rec)return go('pdf');
const info=await Engine.call('open',{blob:rec.blob}).promise;pdf=info;
const saved=await DB.get('kv','ann:'+qid);store=new Store(saved&&saved.pages);
const v={width:info.w,height:info.h};s=(sc.clientWidth-16)/v.width;doc.style.setProperty('--s',s);
const f=document.createDocumentFragment();for(let n=1;n<=info.n;n++){const el=document.createElement('div');el.className='pg pgwrap';el.dataset.n=n;el.style.setProperty('--w',v.width);el.style.setProperty('--h',v.height);f.append(el);pages.push({n,el,w:v.width,h:v.height,at:0})}
doc.append(f);$('#pTitle').textContent=rec.name;$('#pRange').max=pages.length;hydrate();dock=mkBar(mkDock($('#pdfDock'),ink));buildThumbs();sizeLive();dock.refresh();
now=Math.min(LS.get('sh.pdf.pos',{})[qid]||1,pages.length);ui();pages[now-1].el.scrollIntoView();pages.forEach(p=>io.observe(p.el));
rec.last=Date.now();rec.N=info.n;DB.put('files',rec);$('#pdfBusy').classList.remove('on')
}catch(e){console.error(e);$('#pdfBusy').textContent='تعذر فتح الملف. حدّث المتصفح واتأكد إن الملف سليم ('+(e.message||e).toString().slice(0,120)+')'}})();

/* ضبط الهايلايت على سطر الكلام */
/* مواضع سطور النص في الصفحة (من pdf.js) عشان الهايلايت يتظبط عليها */
async function loadText(n){if(PDF.txt.has(n))return;PDF.txt.set(n,[]);try{PDF.txt.set(n,await Engine.call('text',{n}).promise)}catch{}}
function pdfShapeHl(s){const p=s.pts,n=p.length/2;let sy=0,mn=1e9,mx=-1e9;
for(let i=0;i<n;i++){sy+=p[2*i+1];if(p[2*i]<mn)mn=p[2*i];if(p[2*i]>mx)mx=p[2*i]}
const my=sy/n,items=PDF.txt.get(PDF.n)||[];let best=null,bd=1e9;
for(const it of items){if(mx<it.x1||mn>it.x2)continue;const h=it.bot-it.top,d=Math.abs(my-(it.top+it.bot)/2);if(d<h*.9&&d<bd){bd=d;best=it}}
if(!best){straightStroke(s);return}
const mid=(best.top+best.bot)/2,bh=best.bot-best.top;let top=best.top,bot=best.bot;
for(const it of items){if(mx<it.x1||mn>it.x2)continue;if(Math.abs((it.top+it.bot)/2-mid)<bh*.4){if(it.top<top)top=it.top;if(it.bot>bot)bot=it.bot}}
const y=(top+bot)/2;s.pts=[mn,y,mx,y];s.w=bot-top}
$('#pRange').oninput=e=>{$('#pNum').value=e.target.value};$('#pRange').onchange=e=>jump(+e.target.value);
var BDM={resize(){}},PDFM={refit:()=>{if(pages.length)relayout()}};
navigator.serviceWorker?.register('sw.js').catch(()=>{});

/* ترتيب الشريط: اللون، القلم، الهايلايت، الممحاة، السبورة، الإضافات (الأول على اليمين) */
function mkBar(d){
const root=$('#pdfDock'),bar=$('.dock',root),col=$('.dtg',root),more=$('#vmore');
if(!more)return d; /* لو صفحة قديمة لسه في الكاش */
const 
btn=(html,label)=>{const b=document.createElement('button');b.className='dk';b.title=label;b.innerHTML=html+'<em>'+label+'</em>';bar.append(b);return b};
col.title='اللون';bar.prepend(col);
const bd=btn(icon('board'),'السبورة'),mb=btn('<span class="dots">…</span>','الإضافات');
const paint=()=>{const t=ink.ts[ink.tool]&&ink.tool!=='eraser'?ink.tool:'pen';col.innerHTML=`<i class="cdot" style="--c:${ink.ts[t].c}"></i><em>اللون</em>`;$('#pTemp').classList.toggle('on',ink.tool==='temp');['pen','hl'].forEach(n=>$('[data-tool='+n+']',bar).style.setProperty('--c',ink.ts[n].c))};
const refresh=()=>{d.refresh();paint()};
/* رسومات الأدوات: السن بياخد لون القلم الحالي */
const art=b=>`<svg class="tool3d" viewBox="0 0 36 80" aria-hidden="true">${b}<path class="shade" d="M24 30h5v50h-5z"/></svg>`;
for(const [n,s] of Object.entries({
pen:'<path class="barrel" d="M7 30h22v50H7z"/><path class="wood" d="M7 30 15 9h6l8 21z"/><path class="ink" d="M15 9 17 3.5q1-2 2 0L21 9z"/><path class="ink" d="M7 38h22v7H7z"/>',
hl:'<path class="barrel" d="M5 34q0-6 6-6h14q6 0 6 6v46H5z"/><path class="wood" d="M10 17h16l2 11H8z"/><path class="ink" d="M12 17V9l12-5v13z"/><path class="ink" d="M5 40h26v14H5z"/>',
eraser:'<path class="rubber" d="M7 24V14q0-8 11-8t11 8v10z"/><path class="metal" d="M7 24h22v12H7z"/><path class="line" d="M7 28h22M7 32h22"/><path class="barrel" d="M7 36h22v44H7z"/>'
})){const b=$('[data-tool='+n+']',bar);b.innerHTML=art(s);b.setAttribute('aria-label',b.title)}
const showMore=x=>{more.hidden=!x;mb.classList.toggle('on',x)};
/* لو مفيش قلم مختار، زر اللون يختار القلم ويفتح ألوانه */
col.addEventListener('click',()=>{showMore(false);if(ink.tool==='none'||ink.tool==='eraser'){ink.setTool('pen');d.refresh()}});
root.addEventListener('click',paint);root.addEventListener('input',paint);
mb.onclick=()=>{ink.o.onDraw?.();showMore(more.hidden)};
bd.onclick=()=>{flush();setTimeout(()=>nav('board.html?from='+qid),120)};
$('#pTemp').onclick=()=>{ink.setTool(ink.tool==='temp'?'none':'temp');refresh();showMore(false)};
$('#stage').addEventListener('pointerdown',()=>showMore(false));
refresh();
return{refresh}}

/* ظهر الإيد أو جنبها = ممحاة. صغّر PALM لو مش بتتلقط، وكبّره لو بتتفعل وانت بتكتب */
const PALM=23;let palm=false;
const isHand=q=>{const a=Math.max(q.radiusX,q.radiusY),b=Math.min(q.radiusX,q.radiusY);return a>=PALM||(a>=17&&a>=b*1.6)};
function palmMove(e){const t=[...e.touches];if(!store||!t.length)return;
if(!palm){if(!(t.length>=3||t.some(isHand)))return;rubEnd();palm=true}
g=null;cur=null;temps=[];doc.style.transform='';e.stopImmediatePropagation();if(e.cancelable)e.preventDefault();
for(const q of t){const a=Math.max(q.radiusX,q.radiusY),b=Math.max(14,Math.min(q.radiusX,q.radiusY));
rub(q.identifier,q.clientX,q.clientY,b,Math.max(0,a-b),(q.rotationAngle||0)+(q.radiusY>q.radiusX?90:0))}req()}
for(const n of['touchstart','touchmove'])sc.addEventListener(n,palmMove,{capture:true,passive:false});
for(const n of['touchend','touchcancel'])sc.addEventListener(n,e=>{if(!palm)return;e.stopImmediatePropagation();if(!e.touches.length){palm=false;rubEnd()}},true);
