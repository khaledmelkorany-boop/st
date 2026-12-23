const HM=['center','online'];
function homeNext(){const out=[];[TK.mode,TK.mode==='center'?'online':'center'].forEach(m=>SUBJ.forEach(([k])=>TK.data[m][k].forEach(x=>{if(!x.d)out.push({x,k,m})})));return out.sort((a,b)=>(!!b.x.s)-(!!a.x.s))[0]||null}
function renderHome(){const h=new Date().getHours();
$('#hello').textContent=h<5?'سهرة موفقة':h<12?'صباح الخير':h<18?'نهارك سعيد':'مساء الخير';
$('#today').textContent=new Date().toLocaleDateString('ar-EG',{weekday:'long',day:'numeric',month:'long'});
let d=0,t=0;HM.forEach(m=>{const s=tkStats(m);d+=s.d;t+=s.t});const left=t-d,nx=homeNext();
let c='var(--brand)',hero;
if(!t)hero=`<div class="h-kick">ابدأ من هنا</div><div class="h-task">مفيش مهام لسه. اكتب أول مهمة وابدأ.</div><div class="h-acts"><button class="h-go" data-go="tasks">${icon('tasks')}ضيف مهمة</button></div>`;
else if(!nx)hero=`<div class="h-kick">كل حاجة خلصت</div><div class="h-task">خلصت كل مهامك. عاش!</div><div class="h-acts"><button class="h-go" data-go="timer">${icon('play')}ابدأ جلسة مذاكرة</button><button class="h-ok" data-go="tasks">${icon('tasks')}مهام جديدة</button></div>`;
else{c=subjOf(nx.k)[2];const run=TM.running&&TM.phase==='study';
hero=`<div class="h-kick">مهمتك الجاية<span class="h-tag">${esc(sjName(nx.k))}</span><span>${nx.m==='center'?'سنتر':'أونلاين'}</span></div><div class="h-task">${esc(nx.x.t)}</div><div class="h-acts"><button class="h-go" data-hstart="${nx.k}">${icon('play')}${run?'كمّل الجلسة':'ابدأ جلسة'}</button><button class="h-ok" data-hdone="${nx.x.id}" data-k="${nx.k}" data-m="${nx.m}">${icon('tasks')}تمّت</button></div>`}
const H=$('#hHero');H.style.setProperty('--c',c);H.innerHTML=hero;
const lg=TLOG[dayKey()]||{n:0,s:{}},tot=Object.values(lg.s).reduce((a,b)=>a+b,0),rows=SUBJ.filter(([id])=>lg.s[id]>0);
$('#hDay').innerHTML=`<div class="h-dl">مذاكرة النهارده</div><div class="h-dv">${fmtDur(tot)}</div>${rows.length?rows.map(([id,,cc])=>`<div class="h-dr" style="--c:${cc}"><div class="h-drl"><span><i></i>${esc(sjName(id))}</span><b>${fmtDur(lg.s[id])}</b></div><div class="h-drb"><u style="width:${lg.s[id]/tot*100}%"></u></div></div>`).join(''):'<p class="h-note">لسه مذاكرتش النهارده. أول جلسة هتتحسب هنا.</p>'}<div class="h-dm"><span>${lg.n} جلسة</span><span>${left} متبقية</span></div>`;
$('#hSubs').innerHTML=SUBJ.map(([id,,cc])=>{let dn=0,tt=0;HM.forEach(m=>{const a=TK.data[m][id];tt+=a.length;dn+=a.filter(x=>x.d).length});const r=tt-dn;
return`<button class="h-sub" style="--c:${cc}" data-hsub="${id}"><span class="h-sn"><i></i>${esc(sjName(id))}</span><span class="h-sv"><b>${r}</b><span>${tt?(r?'متبقية':'خلصت كلها'):'فاضية'}</span></span><span class="h-sp"><u style="width:${tt?dn/tt*100:0}%"></u></span></button>`}).join('');
$('#hTasks').textContent=t?`${d} من ${t} مكتملة`:'ابدأ بإضافة مهامك';$('#hTasksV').textContent=left||'';
renderPray();DB.all('files').then(f=>{if(f.length)$('#hPdf').textContent=`${f.length} ملف حديث`})}
$('#v-home').addEventListener('click',e=>{let b;
if(b=e.target.closest('[data-hstart]')){TMS.subj=b.dataset.hstart;LS.set('sh.timer',TMS);location.href='timer.html?start=1';return}
if(b=e.target.closest('[data-hdone]')){const x=TK.data[b.dataset.m][b.dataset.k].find(t=>String(t.id)===b.dataset.hdone);if(x){x.d=true;saveTK();renderHome()}return}
if(b=e.target.closest('[data-hsub]')){const k=b.dataset.hsub,rem=m=>TK.data[m][k].filter(x=>!x.d).length,o=TK.mode==='center'?'online':'center';
if(!rem(TK.mode)&&rem(o))TK.mode=o;TK.sel=k;saveTK();go('tasks')}});
renderHome();
(function tick(){const s=LS.get('sh.timer.st',null);if(s){const run=s.running&&s.endAt>Date.now();$('#hTimer').textContent=fmt(run?s.endAt-Date.now():s.left);$('#hTimerP').textContent=run?(s.phase==='break'?'راحة شغالة':'مذاكرة شغالة'):'جاهز للبدء'}setTimeout(tick,1000)})();
