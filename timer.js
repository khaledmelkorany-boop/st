const TM={study:25,brk:5,phase:'study',left:25*60000,running:false,endAt:0,cnt:0};
const saveST=()=>LS.set('sh.timer.st',{phase:TM.phase,left:TM.left,running:TM.running,endAt:TM.endAt,cnt:TM.cnt});
const tmDur=()=>(TM.phase==='study'?TM.study:TM.brk)*60000;
const TMC=2*Math.PI*132;let tmTk=0,AC=null;
$('#tmTicks').innerHTML=Array.from({length:60},(_,i)=>{const a=i*Math.PI/30,r1=146,r2=i%5?150:154;return`<line class="tk${i%5?'':' m'}" x1="${(160+r1*Math.sin(a)).toFixed(2)}" y1="${(160-r1*Math.cos(a)).toFixed(2)}" x2="${(160+r2*Math.sin(a)).toFixed(2)}" y2="${(160-r2*Math.cos(a)).toFixed(2)}"/>`}).join('');
function tmAudio(){try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume()}catch{}return AC}
function beep(){if(TMS.sound){try{const a=tmAudio(),t0=a.currentTime;[[0,660],[.28,880],[.56,1100]].forEach(([t,f])=>{const o=a.createOscillator(),g=a.createGain();o.type='sine';o.frequency.value=f;o.connect(g);g.connect(a.destination);g.gain.setValueAtTime(.0001,t0+t);g.gain.exponentialRampToValueAtTime(.28,t0+t+.03);g.gain.exponentialRampToValueAtTime(.0001,t0+t+.5);o.start(t0+t);o.stop(t0+t+.52)})}catch{}}
try{navigator.vibrate&&navigator.vibrate([200,100,200])}catch{}}
function countStudy(){if(TM.phase!=='study')return;const el=tmDur()-TM.left;if(el>TM.cnt){addStudy(el-TM.cnt);TM.cnt=el}}
function syncLeft(){if(TM.running){TM.left=Math.max(0,TM.endAt-Date.now());countStudy()}}
function applyPreset(k,keep){if(!keep)syncLeft();TMS.preset=k;if(k==='free'){TM.study=Math.max(1,+TMS.fs||40);TM.brk=Math.max(1,+TMS.fb||10)}else[TM.study,TM.brk]=PRE[k];
if(!keep){TM.running=false;TM.phase='study';TM.left=tmDur();TM.cnt=0;saveST()}LS.set('sh.timer',TMS);renderTM()}
function phaseEnd(){beep();if(TM.phase==='study'){todayW().n++;saveLog()}TM.phase=TM.phase==='study'?'break':'study';TM.left=tmDur();TM.cnt=0;if(TMS.auto)TM.endAt=Date.now()+TM.left;else TM.running=false;renderToday();saveST();toast(TM.phase==='break'?'خلصت المذاكرة — خد راحة':'يلا نرجع نذاكر')}
function renderTM(){const tot=tmDur(),brk=TM.phase==='break',p=Math.max(0,Math.min(1,TM.left/tot));
$('#v-timer').dataset.ph=TM.phase;
$('#tmTime').textContent=fmt(TM.left);$('#tmPhL').textContent=brk?'وقت الراحة':'وقت المذاكرة';
$('#tmSub').textContent=TM.running?'ينتهي '+new Date(TM.endAt).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):(TM.left<tot?'متوقف':(brk?'خد نفس واسترخي':sjName(TMS.subj)));
$('#tmArc').style.strokeDashoffset=TMC*(1-p);
const ang=(-90+360*p)*Math.PI/180,hd=$('#tmHead');hd.setAttribute('cx',(160+132*Math.cos(ang)).toFixed(2));hd.setAttribute('cy',(160+132*Math.sin(ang)).toFixed(2));hd.style.display=p>.002?'':'none';
$('#tmGo').innerHTML=icon(TM.running?'pause':'play');
$$('#tmPh button').forEach(b=>b.classList.toggle('on',b.dataset.ph===TM.phase));
$$('#tmPresets button').forEach(b=>b.classList.toggle('on',b.dataset.p===TMS.preset));
$('#tmFree').classList.toggle('on',TMS.preset==='free');
$('#tmAuto').checked=TMS.auto;$('#tmSound').checked=TMS.sound;
document.title=TM.running?`${fmt(TM.left)} — ${brk?'راحة':'مذاكرة'}`:'منصة المذاكرة — ثانية بكالوريا';
if($('#hTimer')){$('#hTimer').textContent=fmt(TM.left);$('#hTimerP').textContent=TM.running?(brk?'راحة شغالة':'مذاكرة شغالة'):'جاهز للبدء'}}
function renderSubj(){$('#tmSubj').innerHTML=SUBJ.map(([id,,c])=>`<button class="sjc ${id===TMS.subj?'on':''}" style="--c:${c}" data-s="${id}"><i></i>${esc(sjName(id))}</button>`).join('')}
function renderToday(){const t=TLOG[dayKey()]||{n:0,s:{}},tot=Object.values(t.s).reduce((a,b)=>a+b,0),rows=SUBJ.filter(([id])=>t.s[id]>0);
$('#tmTot').textContent=fmtDur(tot);$('#tmN').textContent=t.n;
$('#tmBars').innerHTML=rows.length?rows.map(([id,,c])=>`<div class="tbr" style="--c:${c}"><div class="tbl"><span>${esc(sjName(id))}</span><b>${fmtDur(t.s[id])}</b></div><div class="tbb"><i style="width:${tot?t.s[id]/tot*100:0}%"></i></div></div>`).join(''):'<p class="tmnone">لسه مذاكرتش النهارده — ابدأ أول جلسة 💪</p>';
$('#tmDots').innerHTML=[0,1,2,3].map(i=>`<i class="${i<t.n%4?'on':''}"></i>`).join('');
$('#tmCyc').textContent=t.n?`${t.n} جلسة النهارده`:'جلسة جديدة'}
function tmRestore(){const st=LS.get('sh.timer.st',null);TM.phase='study';TM.cnt=0;TM.running=false;TM.left=tmDur();
if(st&&(st.phase==='study'||st.phase==='break')){TM.phase=st.phase;TM.cnt=st.cnt||0;const tot=tmDur();
if(st.running&&st.endAt){const l=st.endAt-Date.now();
if(l>0&&l<=tot){TM.left=l;TM.endAt=st.endAt;TM.running=true}
else{if(TM.phase==='study'){addStudy(Math.max(0,tot-TM.cnt));todayW().n++;saveLog()}TM.phase=TM.phase==='study'?'break':'study';TM.left=tmDur();TM.cnt=0}}
else if(st.left>0&&st.left<=tot)TM.left=st.left}
renderTM();renderSubj();renderToday()}
function tmToggle(){if(TM.running){syncLeft();TM.running=false;renderToday()}else{if(TM.left<=0)TM.left=tmDur();tmAudio();TM.endAt=Date.now()+TM.left;TM.running=true}renderTM();saveST()}
function tmReset(){syncLeft();TM.running=false;TM.phase='study';TM.left=tmDur();TM.cnt=0;renderTM();renderToday();saveST()}
function tmSkip(){syncLeft();const was=TM.running;TM.phase=TM.phase==='study'?'break':'study';TM.left=tmDur();TM.cnt=0;TM.endAt=Date.now()+TM.left;TM.running=was;renderTM();renderToday();saveST()}
function tmZen(on){setFocus(on);$('#v-timer').classList.toggle('zen',!!on)}
setInterval(()=>{if(!TM.running)return;TM.left=Math.max(0,TM.endAt-Date.now());countStudy();if(TM.left<=0)phaseEnd();renderTM();if(TM.phase==='study'&&++tmTk%20===0){renderToday();saveST()}},250);
$('#tmGo').onclick=tmToggle;$('#tmReset').onclick=tmReset;$('#tmSkip').onclick=tmSkip;
$('#tmZen').onclick=()=>tmZen(!document.body.classList.contains('focus'));$('#tmFs').onclick=()=>$('#fsBtn').click();
$('#tmPh').onclick=e=>{const b=e.target.closest('button');if(!b||b.dataset.ph===TM.phase)return;syncLeft();TM.phase=b.dataset.ph;TM.left=tmDur();TM.cnt=0;TM.running=false;renderTM();renderToday();saveST()};
$('#tmPresets').onclick=e=>{const b=e.target.closest('button');if(b)applyPreset(b.dataset.p)};
$('#tmSubj').onclick=e=>{const b=e.target.closest('button');if(!b)return;syncLeft();TMS.subj=b.dataset.s;LS.set('sh.timer',TMS);renderSubj();renderTM()};
$('#tmAuto').onchange=e=>{TMS.auto=e.target.checked;LS.set('sh.timer',TMS)};
$('#tmSound').onchange=e=>{TMS.sound=e.target.checked;LS.set('sh.timer',TMS);if(TMS.sound)tmAudio()};
['fs1','fs2'].forEach((id,i)=>{const el=$('#'+id);el.value=i?TMS.fb:TMS.fs;el.onchange=()=>{const v=Math.max(1,Math.min(600,+el.value||1));el.value=v;TMS[i?'fb':'fs']=v;if(TMS.preset==='free'&&!TM.running)applyPreset('free');else LS.set('sh.timer',TMS)}});
addEventListener('keydown',e=>{if(e.code==='Escape'&&$('#v-timer').classList.contains('zen')){setFocus(false);return}const tg=e.target;if(tg.closest&&tg.closest('input,textarea,button,[contenteditable]'))return;if(!$('#v-timer').classList.contains('on')||e.ctrlKey||e.metaKey||e.altKey)return;
if(e.code==='Space'){e.preventDefault();tmToggle()}else if(e.code==='KeyR')tmReset();else if(e.code==='KeyS')tmSkip();else if(e.code==='KeyF')tmZen(!document.body.classList.contains('focus'));else if(e.code==='Escape'&&document.body.classList.contains('focus'))setFocus(false)});

applyPreset(TMS.preset,true);tmRestore();renderSubj();renderToday();
if(location.search.includes('start')&&!TM.running&&TM.phase==='study')tmToggle();
