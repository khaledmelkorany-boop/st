const BGC={white:'#ffffff',cream:'#fbf5e6',black:'#15171a',green:'#1f4d3a'};
const BD={cam:{x:-30,y:-30,z:1},bg:'white',pat:'grid',store:new Store(),W:0,H:0,q:0};
const BDM={};
const bcv=$('#bdBase'),bfx=$('#bdFx'),bst=$('#bdStage');
let bdTS=Object.assign(defTS('#111827'),LS.get('sh.ts.board',{}));
const bdInk=new Ink({fx:bfx,ts:bdTS,tool:'pen',store:BD.store,key:()=>'b',handPan:true,shapeHl:s=>straightStroke(s),space:()=>spaceDown,
toScene:(cx,cy)=>{const r=bfx.getBoundingClientRect();return[(cx-r.left)/BD.cam.z+BD.cam.x,(cy-r.top)/BD.cam.z+BD.cam.y]},
scale:()=>BD.cam.z,applyXf:c=>{const z=BD.cam.z*DPR;c.setTransform(z,0,0,z,-BD.cam.x*z,-BD.cam.y*z)},
redrawBase:()=>bdReq(),addToBase:s=>{if(s.hl){bdReq();return}const c=bcv.getContext('2d'),k=BD.cam.z*DPR;c.setTransform(k,0,0,k,-BD.cam.x*k,-BD.cam.y*k);drawStroke(c,s)},changed:()=>{bdSaveSoon();bdHistUI()},saveTS:()=>LS.set('sh.ts.board',bdTS),
onPan:(dx,dy)=>{BD.cam.x-=dx/BD.cam.z;BD.cam.y-=dy/BD.cam.z;bdReq();bdSaveSoon()},
onGesture:g=>{const r=bst.getBoundingClientRect();BD.cam.x-=g.dx/BD.cam.z;BD.cam.y-=g.dy/BD.cam.z;bdZoom(g.ratio,g.cx-r.left,g.cy-r.top)}});
Object.defineProperty(bdInk.o,'store',{get:()=>BD.store,configurable:true});
const bdDark=()=>BD.bg==='black'||BD.bg==='green';
const bdTb=mkDock($('#bdDock'),bdInk);
bdTb.refresh();
function bdFmtUI(){$$('#bdPat .pat').forEach(b=>b.classList.toggle('on',b.dataset.v===BD.pat));$$('#bdBg .bgsw').forEach(b=>b.classList.toggle('on',b.dataset.v===BD.bg));bst.style.background=BGC[BD.bg]||BGC.white;$('#bzLbl').textContent=Math.round(BD.cam.z*100)+'%'}
function bdAdaptPen(){const dark=bdDark();['pen'].forEach(t=>{const s=bdTS[t];if(dark&&s.c==='#111827')s.c='#ffffff';if(!dark&&s.c==='#ffffff')s.c='#111827'});LS.set('sh.ts.board',bdTS);bdTb.refresh()}
function bdHistUI(){const st=BD.store,u=$('#bUndo'),r=$('#bRedo'),x=$('#bClear');if(u)u.disabled=!st.u.length;if(r)r.disabled=!st.r.length;if(x)x.disabled=!(st.pages.b||[]).some(q=>!q.erase)}
$('#bdPat').onclick=e=>{const b=e.target.closest('.pat');if(!b)return;BD.pat=b.dataset.v;bdFmtUI();bdReq();bdSaveSoon()};
$('#bdBg').onclick=e=>{const b=e.target.closest('.bgsw');if(!b)return;BD.bg=b.dataset.v;bdAdaptPen();bdFmtUI();bdReq();bdSaveSoon()};
$('#bBg').onclick=()=>{const p=$('#bdBgPop');p.hidden=!p.hidden;$('#bBg').classList.toggle('on',!p.hidden)};
document.addEventListener('pointerdown',e=>{const p=$('#bdBgPop');if(p.hidden||e.target.closest('#bdBgPop,#bBg'))return;p.hidden=true;$('#bBg').classList.remove('on')});
$('#bUndo').onclick=()=>bdUndo(false);$('#bRedo').onclick=()=>bdUndo(true);
$('#bClear').onclick=()=>{if(confirm('تمسح السبورة كلها؟ تقدر تتراجع بعدها.')){if(BD.store.clearPage('b')){bdInk.clearTemp();bdReq();bdSaveSoon()}}};
$('#bFocus').onclick=()=>setFocus(!document.body.classList.contains('focus'));
$('#bFs').onclick=()=>$('#fsBtn').click();
$('#bPng').onclick=()=>{if(!bcv.width)return;bcv.toBlob(b=>{if(!b)return;const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='سبورة.png';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast('اتحفظت السبورة كصورة')})};
function bdHome(){BD.cam.x=-30;BD.cam.y=-30;BD.cam.z=1;bdReq();bdSaveSoon()}
function bdFit(){const arr=(BD.store.pages.b||[]).filter(q=>!q.erase);if(!arr.length||!BD.W){bdHome();return}
let a=1e9,b=1e9,c=-1e9,d=-1e9;arr.forEach(s=>{if(!s.bb)bbox(s);if(s.bb[0]<a)a=s.bb[0];if(s.bb[1]<b)b=s.bb[1];if(s.bb[2]>c)c=s.bb[2];if(s.bb[3]>d)d=s.bb[3]});
const pad=90,w=Math.max(40,c-a),h=Math.max(40,d-b),z=Math.max(.25,Math.min(2,(BD.W-pad*2)/w,(BD.H-pad*2)/h));BD.cam.z=z;BD.cam.x=(a+c)/2-BD.W/2/z;BD.cam.y=(b+d)/2-BD.H/2/z;bdReq();bdSaveSoon()}
function bdUndo(redo){const k=redo?BD.store.redo():BD.store.undo();if(k!=null){bdReq();bdSaveSoon()}}
BDM.resize=()=>{const r=bst.getBoundingClientRect();if(!r.width||!r.height)return;BD.W=r.width;BD.H=r.height;[bcv,bfx].forEach(c=>{c.width=Math.round(r.width*DPR);c.height=Math.round(r.height*DPR)});bdReq()};
function bdReq(){if(BD.q)return;BD.q=requestAnimationFrame(()=>{BD.q=0;bdDraw();bdInk.render()})}
function bdDraw(){const c=bcv.getContext('2d'),z=BD.cam.z,cam=BD.cam;if(!bcv.width)return;
c.setTransform(DPR,0,0,DPR,0,0);c.fillStyle=BGC[BD.bg];c.fillRect(0,0,BD.W,BD.H);
const dark=bdDark();c.strokeStyle=dark?'rgba(255,255,255,.11)':'rgba(60,80,130,.17)';c.fillStyle=dark?'rgba(255,255,255,.3)':'rgba(60,80,130,.38)';c.lineWidth=1;
if(BD.pat!=='plain'){const sp=(BD.pat==='lines'?42:BD.pat==='dots'?30:34)*z;if(sp>7){const ox=-((cam.x*z)%sp),oy=-((cam.y*z)%sp);
if(BD.pat==='dots'){const r=Math.max(1,Math.min(2.3,z*1.3));c.beginPath();for(let y=oy;y<=BD.H+sp;y+=sp)for(let x=ox;x<=BD.W+sp;x+=sp){c.moveTo(x+r,y);c.arc(x,y,r,0,6.2832)}c.fill()}
else{c.beginPath();for(let y=oy;y<=BD.H;y+=sp){const yy=Math.round(y)+.5;c.moveTo(0,yy);c.lineTo(BD.W,yy)}
if(BD.pat==='grid')for(let x=ox;x<=BD.W;x+=sp){const xx=Math.round(x)+.5;c.moveTo(xx,0);c.lineTo(xx,BD.H)}c.stroke()}}}
const k=z*DPR;c.setTransform(k,0,0,k,-cam.x*k,-cam.y*k);
const x0=cam.x,y0=cam.y,x1=cam.x+BD.W/z,y1=cam.y+BD.H/z;
const vis=s=>{const b=s.bb;return!(b&&(b[2]<x0||b[0]>x1||b[3]<y0||b[1]>y1))};
const arr=BD.store.pages.b||[];
/* الهايلايت الأول (تحت)، وبعدين باقي الكتابة فوقه */
const hasE=arr.some(s=>s.erase&&vis(s));
if(!hasE){arr.forEach(s=>{if(s.hl&&vis(s))drawStroke(c,s)});arr.forEach(s=>{if(!s.hl&&!s.erase&&vis(s))drawStroke(c,s)})}
else[true,false].forEach(hl=>{const L=bdLayer(hl,arr,vis,k);c.setTransform(1,0,0,1,0,0);c.drawImage(L,0,0)});
$('#bzLbl').textContent=Math.round(z*100)+'%';bdHistUI()}
let bdLy=null;
function bdLayer(hl,arr,vis,k){const cam=BD.cam,L=bdLy||(bdLy=document.createElement('canvas'));if(L.width!==bcv.width||L.height!==bcv.height){L.width=bcv.width;L.height=bcv.height}const x=L.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,L.width,L.height);x.setTransform(k,0,0,k,-cam.x*k,-cam.y*k);arr.forEach(q=>{if(vis(q)&&(q.erase||!!q.hl===hl))drawStroke(x,q)});return L}
function bdZoom(ratio,px,py){const cam=BD.cam,wx=cam.x+px/cam.z,wy=cam.y+py/cam.z;cam.z=Math.max(.25,Math.min(6,cam.z*ratio));cam.x=wx-px/cam.z;cam.y=wy-py/cam.z;bdReq();bdSaveSoon()}
bfx.addEventListener('wheel',e=>{e.preventDefault();const r=bst.getBoundingClientRect();if(e.ctrlKey||e.metaKey)bdZoom(Math.exp(-e.deltaY*.01),e.clientX-r.left,e.clientY-r.top);else{BD.cam.x+=e.deltaX/BD.cam.z;BD.cam.y+=e.deltaY/BD.cam.z;bdReq();bdSaveSoon()}},{passive:false});
$('#bzIn').onclick=()=>bdZoom(1.2,BD.W/2,BD.H/2);$('#bzOut').onclick=()=>bdZoom(1/1.2,BD.W/2,BD.H/2);
$('#bzHome').onclick=bdHome;$('#bzFit').onclick=bdFit;
let bdT;function bdSaveSoon(){clearTimeout(bdT);bdT=setTimeout(()=>DB.put('kv',{id:'board',pages:BD.store.pages,cam:BD.cam,bg:BD.bg,pat:BD.pat}),700)}
let bdLoaded=false;
BDM.enter=async()=>{BDM.resize();if(!bdLoaded){bdLoaded=true;const s=await DB.get('kv','board');if(s){BD.store=new Store(s.pages);BD.cam=Object.assign(BD.cam,s.cam||{});BD.bg=s.bg||'white';BD.pat=s.pat||'grid';bdAdaptPen()}bdFmtUI();bdReq()}
setTimeout(()=>{$('#bdHint').style.opacity=0},7000)};
bdFmtUI();BDM.enter();addEventListener('resize',()=>BDM.resize());
/* لو جاي من ملف، زر يرجعك له */
const fromId=new URLSearchParams(location.search).get('from');
if(fromId){$('#bdFile').hidden=false;$('#bFile').onclick=async()=>{clearTimeout(bdT);await DB.put('kv',{id:'board',pages:BD.store.pages,cam:BD.cam,bg:BD.bg,pat:BD.pat});nav('viewer.html?id='+encodeURIComponent(fromId))}}
