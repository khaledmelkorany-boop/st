/* ---------- drawing engine (shared by PDF + whiteboard) ---------- */
const hexA=(h,a)=>{const n=parseInt(h.slice(1),16);return`rgba(${n>>16&255},${n>>8&255},${n&255},${a})`};
function bbox(s){const p=s.pts;let a=1e9,b=1e9,c=-1e9,d=-1e9;for(let i=0;i<p.length;i+=2){if(p[i]<a)a=p[i];if(p[i]>c)c=p[i];if(p[i+1]<b)b=p[i+1];if(p[i+1]>d)d=p[i+1]}const h=s.w/2;s.bb=[a-h,b-h,c+h,d+h]}
function dseg(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy;let t=l?((px-ax)*dx+(py-ay)*dy)/l:0;t=Math.max(0,Math.min(1,t));return Math.hypot(px-(ax+t*dx),py-(ay+t*dy))}
function hitStroke(s,x,y,r){const rr=r+s.w/2;if(s.bb&&(x<s.bb[0]-r||x>s.bb[2]+r||y<s.bb[1]-r||y>s.bb[3]+r))return false;const p=s.pts;if(p.length<4)return Math.hypot(x-p[0],y-p[1])<=rr;for(let i=0;i<p.length-2;i+=2)if(dseg(x,y,p[i],p[i+1],p[i+2],p[i+3])<=rr)return true;return false}
function strokePath(ctx,s,color,w){const p=s.pts;ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=w;
if(p.length<4){ctx.beginPath();ctx.arc(p[0],p[1],w/2,0,6.2832);ctx.fill()}
else{ctx.beginPath();ctx.moveTo(p[0],p[1]);let i=2;for(;i<p.length-2;i+=2)ctx.quadraticCurveTo(p[i],p[i+1],(p[i]+p[i+2])/2,(p[i+1]+p[i+3])/2);ctx.lineTo(p[i],p[i+1]);ctx.stroke()}}
/* بدون أي ظل/توهج للقلم المؤقت: خط عادي */
function drawStroke(ctx,s,al=1){ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
if(s.erase){ctx.globalCompositeOperation='destination-out';ctx.globalAlpha=1;
if(s.an){ctx.fillStyle=ctx.strokeStyle='#000';ctx.lineWidth=s.w;const p=s.pts,m=p.length/2;for(let i=0;i<Math.max(1,m-1);i++){const j=Math.min(i+1,m-1),ux=Math.cos(s.an[i])*s.l,uy=Math.sin(s.an[i])*s.l,vx=Math.cos(s.an[j])*s.l,vy=Math.sin(s.an[j])*s.l;ctx.beginPath();ctx.moveTo(p[2*i]+ux,p[2*i+1]+uy);ctx.lineTo(p[2*j]+vx,p[2*j+1]+vy);ctx.lineTo(p[2*j]-vx,p[2*j+1]-vy);ctx.lineTo(p[2*i]-ux,p[2*i+1]-uy);ctx.closePath();ctx.fill();ctx.stroke()}}
else strokePath(ctx,s,'#000',s.w);ctx.restore();return}
ctx.globalAlpha=al*(s.hl?.38:1);
if(s.temp){strokePath(ctx,s,s.color,s.w*2.1);strokePath(ctx,s,'#ffffff',s.w*.85)}
else strokePath(ctx,s,s.color,s.w);ctx.restore()}
function splitStroke(s,x,y,r){if(!hitStroke(s,x,y,r))return null;const rr=r+s.w/2,p=s.pts,step=Math.max(rr*.5,.5),q=[];
for(let i=0;i<p.length;i+=2){q.push(p[i],p[i+1]);if(i+3<p.length){const dx=p[i+2]-p[i],dy=p[i+3]-p[i+1],n=Math.floor(Math.hypot(dx,dy)/step);for(let j=1;j<=n;j++)q.push(p[i]+dx*j/(n+1),p[i+1]+dy*j/(n+1))}}
const out=[];let cur=[];
for(let i=0;i<q.length;i+=2){if(Math.hypot(q[i]-x,q[i+1]-y)<=rr){if(cur.length){out.push(cur);cur=[]}}else cur.push(q[i],q[i+1])}
if(cur.length)out.push(cur);
return out.map(pts=>{const n={...s,pts};bbox(n);return n})}

class Store{
constructor(pages){this.pages=pages||{};this.u=[];this.r=[];this.grp=false;Object.values(this.pages).forEach(a=>a.forEach(s=>{if(!s.bb)bbox(s)}))}
arr(k){return this.pages[k]||(this.pages[k]=[])}
add(k,s){this.arr(k).push(s);this.u.push({t:'a',k,s});if(this.u.length>200)this.u.shift();this.r=[]}
eraseAt(k,x,y,r){const a=this.pages[k];if(!a||!a.length)return false;const items=[];
for(let i=a.length-1;i>=0;i--){const to=splitStroke(a[i],x,y,r);if(to){items.push({i,from:a[i],to});a.splice(i,1,...to)}}
if(!items.length)return false;
if(this.grp)this.u[this.u.length-1].items.push(...items);else{this.u.push({t:'e',k,items});this.grp=true;this.r=[]}return true}
clearPage(k){const a=this.pages[k];if(!a||!a.length)return false;this.u.push({t:'c',k,old:a.slice()});this.pages[k]=[];this.r=[];return true}
undo(){const o=this.u.pop();if(!o)return null;
if(o.t==='c'){this.pages[o.k]=o.old.slice();this.r.push(o);return o.k}
const a=this.arr(o.k);if(o.t==='a'){const i=a.indexOf(o.s);if(i>=0)a.splice(i,1)}else[...o.items].reverse().forEach(h=>a.splice(h.i,h.to.length,h.from));this.r.push(o);return o.k}
redo(){const o=this.r.pop();if(!o)return null;
if(o.t==='c'){this.pages[o.k]=[];this.u.push(o);return o.k}
const a=this.arr(o.k);if(o.t==='a')a.push(o.s);else o.items.forEach(h=>a.splice(h.i,1,...h.to));this.u.push(o);return o.k}
clearAll(){Object.keys(this.pages).forEach(k=>this.pages[k]=[]);this.u=[];this.r=[]}}

/* خط مستقيم من أول نقطة لآخر نقطة، ولو قريب من الأفقي يتظبط أفقي تمامًا */
function straightStroke(s){const p=s.pts,n=p.length/2;let ax=p[0],ay=p[1],bx=p[2*n-2],by=p[2*n-1];if(Math.abs(by-ay)<Math.abs(bx-ax)*.18){const m=(ay+by)/2;ay=by=m}s.pts=[ax,ay,bx,by]}
class Ink{
constructor(o){this.o=o;this.fx=o.fx;this.ctx=o.fx.getContext('2d');this.ts=o.ts;this.tool=o.tool||'none';this.temp=[];this.tempLast=0;this.cur=null;this.ptrs=new Map();this.gest=null;this.pan=null;this.erasing=false;this.er=null;this.hover=null;this.raf=0;this.fxHas=false;this.k=1;this.prev=[0,0];
const lv=document.createElement('canvas');lv.className='live';lv.style.pointerEvents='none';o.fx.parentNode.insertBefore(lv,o.fx);this.live=lv;this.lctx=lv.getContext('2d');
const f=this.fx;f.addEventListener('pointerdown',e=>this.down(e));f.addEventListener('pointermove',e=>this.move(e));
['pointerup','pointercancel'].forEach(n=>f.addEventListener(n,e=>this.up(e)));
f.addEventListener('pointerleave',()=>{if(this.hover){this.hover=null;this.render()}});f.addEventListener('contextmenu',e=>e.preventDefault())}
d(){return this.o.dpr?this.o.dpr():DPR}
setTool(t){this.tool=t;this.cur=null;this.clearLive();this.hover=null;this.fx.style.cursor=t==='temp'?'none':'';this.o.onTool&&this.o.onTool(t);this.render()}
gi(){const a=[...this.ptrs.values()];const [p,q]=a;return{cx:(p[0]+q[0])/2,cy:(p[1]+q[1])/2,d:Math.hypot(p[0]-q[0],p[1]-q[1])||1}}
cancel(){this.cur=null;this.clearLive();if(this.erasing){this.erasing=false;if(this.er){bbox(this.er);this.er=null}this.o.store.grp=false;this.o.redrawBase()}}
down(e){const f=this.fx;
if(e.pointerType==='touch'){this.ptrs.set(e.pointerId,[e.clientX,e.clientY]);if(this.ptrs.size===2){this.cancel();this.gest=this.gi();this.near=this.gest.d<TWO_NEAR;try{f.setPointerCapture(e.pointerId)}catch{}return}if(this.ptrs.size>2)return}
const panBtn=e.button===1||e.button===2||(this.o.space&&this.o.space());
if(panBtn||(this.tool==='none'&&this.o.handPan)){this.pan=[e.clientX,e.clientY,e.pointerId];try{f.setPointerCapture(e.pointerId)}catch{}e.preventDefault();return}
if(this.tool==='none')return;
e.preventDefault();try{f.setPointerCapture(e.pointerId)}catch{}
this.o.onDraw&&this.o.onDraw();
const [x,y]=this.o.toScene(e.clientX,e.clientY),sc=this.o.scale(),t=this.tool,st=this.ts[t];
if(t==='eraser'){const r=(this.ts.eraser.s*3+6)/sc,es={erase:true,color:'#000',w:r*2,pts:[x,y]};this.er=es;this.erasing=true;this.o.store.add(this.o.key(),es);this.eraseTmp(x,y,x,y,r);this.o.redrawBase()}
else{this.cur={color:st.c||'#ff1a1a',w:st.s*(t==='hl'?3.5:1)/sc,hl:t==='hl',snap:t==='hl'&&st.mode!=='free',temp:t==='temp',pts:[x,y]};if(t==='temp'){this.tempLast=performance.now();const r=f.getBoundingClientRect();this.hover=[e.clientX-r.left,e.clientY-r.top]}else this.startLive()}
this.loop()}
move(e){
if(e.pointerType==='touch'&&this.ptrs.has(e.pointerId))this.ptrs.set(e.pointerId,[e.clientX,e.clientY]);
if(this.gest){const g=this.gi();this.o.onGesture({dx:g.cx-this.gest.cx,dy:g.cy-this.gest.cy,ratio:this.near?1:g.d/this.gest.d,cx:g.cx,cy:g.cy});this.gest=g;return}
if(this.pan&&e.pointerId===this.pan[2]){this.o.onPan(e.clientX-this.pan[0],e.clientY-this.pan[1]);this.pan[0]=e.clientX;this.pan[1]=e.clientY;return}
const hv=this.tool==='eraser'?e.pointerType!=='touch':this.tool==='temp'&&(e.pointerType!=='touch'||!!this.cur);
if(hv){const r=this.fx.getBoundingClientRect();this.hover=[e.clientX-r.left,e.clientY-r.top]}
if(!this.cur&&!this.erasing){if(this.hover)this.render();return}
const sc=this.o.scale();let evs=e.getCoalescedEvents?e.getCoalescedEvents():[];if(!evs.length)evs=[e];
for(const ev of evs){const [x,y]=this.o.toScene(ev.clientX,ev.clientY);if(this.erasing)this.erase(x,y);else{const p=this.cur.pts,n=p.length;if(Math.hypot(x-p[n-2],y-p[n-1])*sc>.8)p.push(x,y)}}
this.loop()}
up(e){this.ptrs.delete(e.pointerId);if(e.pointerType==='touch'&&this.tool==='temp')this.hover=null;
if(this.gest){if(this.ptrs.size<2)this.gest=null;return}
if(this.pan&&e.pointerId===this.pan[2]){this.pan=null;return}
if(this.cur){const s=this.cur;this.cur=null;if(s.snap&&this.o.shapeHl)this.o.shapeHl(s);bbox(s);if(s.temp){this.temp.push(s);this.tempLast=performance.now()}else{this.o.store.add(this.o.key(),s);if(this.o.addToBase)this.o.addToBase(s);else this.o.redrawBase();this.clearLive();this.o.changed&&this.o.changed()}}
if(this.erasing){this.erasing=false;const es=this.er;this.er=null;if(es)bbox(es);this.o.store.grp=false;this.o.changed&&this.o.changed();this.o.redrawBase()}
this.loop()}
erase(x,y){const es=this.er;if(!es)return;const p=es.pts,n=p.length,lx=p[n-2],ly=p[n-1];if(Math.hypot(x-lx,y-ly)*this.o.scale()<.8)return;p.push(x,y);this.eraseTmp(lx,ly,x,y,es.w/2);this.o.redrawBase()}
/* القلم المؤقت بيتمسح بالقطع الهندسي (بيختفي لوحده فمش محتاج أرشفة) */
eraseTmp(ax,ay,bx,by,r){if(!this.temp.length)return;const d=Math.hypot(bx-ax,by-ay),st=Math.max(1,Math.ceil(d/(r*.5)));let list=this.temp;for(let i=1;i<=st;i++){const x=ax+(bx-ax)*i/st,y=ay+(by-ay)*i/st,nt=[];for(const q of list){const to=splitStroke(q,x,y,r);if(to)nt.push(...to);else nt.push(q)}list=nt}this.temp=list}
clearTemp(){this.temp=[];this.cur=null;this.clearLive();this.render()}
loop(){if(this.raf)return;const f=()=>{this.raf=0;this.render();if(this.temp.length||this.cur||this.erasing)this.raf=requestAnimationFrame(f)};this.raf=requestAnimationFrame(f)}
/* الهايلايت: الرسم اللحظي بيتحط تحت طبقة الـ PDF (o.under) عشان الكلمة تفضل ظاهرة فوقه */
startLive(){this.clearLive();this.k=1;this.prev=[this.cur.pts[0],this.cur.pts[1]];this.live.style.opacity=this.cur.hl?.38:1;
const ref=(this.cur.hl&&this.o.under)||this.fx;ref.parentNode.insertBefore(this.live,ref)}
clearLive(){const l=this.live;this.lctx.setTransform(1,0,0,1,0,0);this.lctx.clearRect(0,0,l.width,l.height)}
syncLive(){const l=this.live,f=this.fx;if(l.width!==f.width||l.height!==f.height){l.width=f.width;l.height=f.height}l.style.left=f.style.left;l.style.top=f.style.top;l.style.width=f.style.width;l.style.height=f.style.height}
liveStep(){const s=this.cur;if(!s||s.temp)return;
if(s.snap&&this.o.shapeHl){const t={...s,pts:s.pts.slice()};this.o.shapeHl(t);this.syncLive();const c=this.lctx;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,this.live.width,this.live.height);this.o.applyXf(c);c.lineCap='round';c.lineJoin='round';c.strokeStyle=t.color;c.lineWidth=t.w;c.beginPath();c.moveTo(t.pts[0],t.pts[1]);c.lineTo(t.pts[2],t.pts[3]);c.stroke();return}
this.syncLive();const c=this.lctx,p=s.pts,n=p.length/2;let i=this.k;if(i+1>=n)return;
this.o.applyXf(c);c.lineCap='round';c.lineJoin='round';c.strokeStyle=s.color;c.lineWidth=s.w;c.beginPath();c.moveTo(this.prev[0],this.prev[1]);
for(;i+1<n;i++){const mx=(p[2*i]+p[2*i+2])/2,my=(p[2*i+1]+p[2*i+3])/2;c.quadraticCurveTo(p[2*i],p[2*i+1],mx,my);this.prev=[mx,my]}this.k=i;c.stroke()}
render(){const c=this.ctx,cv=this.fx;if(!cv.width)return;this.liveStep();const need=this.temp.length>0||!!(this.cur&&this.cur.temp)||!!(this.hover&&(this.tool==='eraser'||this.tool==='temp'));if(!need&&!this.fxHas)return;this.fxHas=need;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);this.o.applyXf(c);const now=performance.now();
if(this.cur&&this.cur.temp)this.tempLast=now;
if(this.temp.length){const age=now-this.tempLast,hold=((this.ts.temp&&this.ts.temp.hold)||.5)*1000,t=Math.min(1,Math.max(0,(age-hold)/400)),a=1-t*t*(3-2*t);if(t>=1)this.temp=[];else this.temp.forEach(s=>drawStroke(c,s,a))}
if(this.cur&&this.cur.temp)drawStroke(c,this.cur,1);
if(this.hover&&this.tool==='temp'){const st=this.ts.temp,d=this.d(),x=this.hover[0]*d,y=this.hover[1]*d,r=Math.max(2,st.s/2)*d;c.setTransform(1,0,0,1,0,0);c.fillStyle=st.c||'#ff1a1a';c.beginPath();c.arc(x,y,r*1.05+1.5*d,0,6.2832);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(x,y,r*.45,0,6.2832);c.fill()}
if(this.hover&&this.tool==='eraser'){const d=this.d();c.setTransform(1,0,0,1,0,0);c.beginPath();c.arc(this.hover[0]*d,this.hover[1]*d,(this.ts.eraser.s*3+6)*d,0,6.2832);c.lineWidth=1.5*d;c.strokeStyle='rgba(120,120,120,.9)';c.stroke()}}}

/* لو المسافة بين الصباعين وقت ما ينزلوا أقل من كده يبقوا لازقين: تحريك بس من غير تكبير. كبّر الرقم لو صوابعك مش بتتلقط */
const TWO_NEAR=140;

/* ---------- shared toolbar ---------- */
const COLORS=['#111827','#ef4444','#f97316','#facc15','#22c55e','#3b82f6','#8b5cf6','#ec4899','#ffffff'];
const LASER=['#ff1a1a','#f97316','#22c55e','#3b82f6','#a855f7','#ec4899'];
const HLC=['#facc15','#4ade80','#fb7185','#38bdf8','#fb923c','#c084fc'];
const TNAME={none:'يد',pen:'قلم',hl:'هايلايت',eraser:'ممحاة',temp:'قلم مؤقت'};
const TKEY={none:'Esc',pen:'P',hl:'H',eraser:'E',temp:'T'};
const defTS=(pc)=>({pen:{c:pc,s:3},hl:{c:'#facc15',s:5,mode:'line'},temp:{c:'#ff1a1a',s:3,hold:.5},eraser:{s:6}});
function mkTb(root,ink,{lead='',trail='',row2=''}={}){
root.innerHTML=`<div class="tb1">${lead}<div class="tools">${['none','pen','hl','eraser','temp'].map(t=>`<button class="tool" data-tool="${t}" title="${TNAME[t]} (${TKEY[t]})">${icon(t)}<span>${TNAME[t]}</span></button>`).join('')}</div><span class="sp"></span>${trail}</div><div class="tb2"><div class="colors"></div><label class="size"><input type="range" min="1" max="24" value="3"><span class="pv"><i class="dot"></i></span></label><div class="holdwrap" style="display:none"><span class="lbl">يختفي بعد</span><div class="seg">${[.5,1,2].map(h=>`<button data-h="${h}">${h===.5?'½':h} ث</button>`).join('')}</div></div><div class="holdwrap modewrap" style="display:none"><span class="lbl">نمط الهايلايت</span><div class="seg"><button data-mode="free">حر</button><button data-mode="line">مستقيم</button></div></div><span class="hint">وضع التصفح — اختر أداة للكتابة</span>${row2}</div>`;
const tb2=$('.tb2',root),hw=$('.holdwrap',root),mw=$('.modewrap',root),cc=$('.colors',root),rg=$('input[type=range]',root),dot=$('.dot',root);
function refresh(){const t=ink.tool;$$('.tool',root).forEach(b=>b.classList.toggle('on',b.dataset.tool===t));tb2.classList.toggle('idle',t==='none');hw.style.display=t==='temp'?'flex':'none';mw.style.display=t==='hl'?'flex':'none';const ts=ink.ts[t];if(!ts)return;if(t==='temp'&&!LASER.includes(ts.c))ts.c='#ff1a1a';if(t==='hl'&&!HLC.includes(ts.c))ts.c=HLC[0];$$('[data-mode]',mw).forEach(b=>b.classList.toggle('on',b.dataset.mode===(ts.mode==='free'?'free':'line')));$$('button',hw).forEach(b=>b.classList.toggle('on',+b.dataset.h===(ts.hold||.5)));dot.style.boxShadow='';
cc.style.display=(t==='eraser')?'none':'';cc.innerHTML=(t==='temp'?LASER:t==='hl'?HLC:COLORS).map(c=>`<button class="sw ${c===ts.c?'on':''}" data-c="${c}" style="--sw:${c}" title="${c}"></button>`).join('');
rg.max=t==='eraser'?30:24;rg.value=ts.s;const d=Math.max(4,Math.min(28,ts.s*(t==='hl'?3.5:1)));dot.style.width=dot.style.height=d+'px';
if(t==='eraser'){dot.style.background='transparent';dot.style.border='1.5px solid var(--muted)'}else if(t==='temp'){dot.style.background='#fff';dot.style.border='2px solid '+ts.c;dot.style.boxShadow='none'}else{dot.style.border='0';dot.style.background=ts.c}}
root.addEventListener('click',e=>{const hb=e.target.closest('[data-h]');if(hb){ink.ts.temp.hold=+hb.dataset.h;ink.o.saveTS();refresh();return}
const mb=e.target.closest('[data-mode]');if(mb){ink.ts.hl.mode=mb.dataset.mode;ink.o.saveTS();refresh();return}
const b=e.target.closest('.tool');if(b){ink.setTool(ink.tool===b.dataset.tool?'none':b.dataset.tool);refresh();return}
const s=e.target.closest('.sw');if(s){ink.ts[ink.tool].c=s.dataset.c;ink.o.saveTS();refresh()}});
rg.addEventListener('input',()=>{ink.ts[ink.tool].s=+rg.value;ink.o.saveTS();refresh()});
return{refresh}}

