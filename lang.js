const LGS=Object.assign({speed:'fast',acc:'us',recent:[]},LS.get('sh.lang',{}));
const saveLG=()=>LS.set('sh.lang',LGS);
const LGC=LS.get('sh.lang.cache',{});let lgCT;
function lgCacheSet(k,v){LGC[k]=v;const ks=Object.keys(LGC);if(ks.length>400)delete LGC[ks[0]];clearTimeout(lgCT);lgCT=setTimeout(()=>LS.set('sh.lang.cache',LGC),800)}
const isAr=s=>/[\u0600-\u06FF]/.test(s);
const stripAr=s=>s.replace(/[\u064B-\u0652\u0640]/g,'');
const jget=async u=>{const r=await fetch(u);if(!r.ok)throw new Error('http');return r.json()};
let lgTok=0,lgLast=null;

const GC=new Map();
async function gt(text,from,to){const k=from+to+text;if(GC.has(k))return GC.get(k);
const c=new AbortController(),t=setTimeout(()=>c.abort(),5000);
try{const r=await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&dt=bd&sl='+from+'&tl='+to+'&q='+encodeURIComponent(text),{signal:c.signal});if(!r.ok)throw new Error('http');
const j=await r.json(),v={segs:(j[0]||[]).filter(s=>s&&s[0]!=null),dict:j[1]||[]};GC.set(k,v);return v}finally{clearTimeout(t)}}
const joinSegs=r=>r.segs.map(s=>s[0]).join('').replace(/\s+/g,' ').trim();
const mmRaw=(text,from,to)=>jget('https://api.mymemory.translated.net/get?q='+encodeURIComponent(text)+'&langpair='+from+'|'+to);
const mmBad=(t,j)=>!t||/MYMEMORY|INVALID|QUERY LENGTH/i.test(t)||+j.responseStatus===429;
async function mm(text,from,to){const k=from+to+':'+text.toLowerCase();if(LGC[k])return LGC[k];
const wantAr=to==='ar',seen=new Set(),alts=[];
const ok=t=>t&&t.split(/\s+/).length<=3&&t.length<=32&&(wantAr?isAr(t):/^[a-z' -]+$/i.test(t));
const push=t=>{t=wantAr?stripAr(String(t||'')):String(t||'').toLowerCase();t=t.replace(/[.!؟?،,]+$/,'').trim();if(ok(t)&&!seen.has(t)){seen.add(t);alts.push(t)}};
let main='';
try{const r=await gt(text,from,to);main=joinSegs(r);push(main);r.dict.forEach(e=>(e[1]||[]).forEach(push))}
catch{const j=await mmRaw(text,from,to);main=(j.responseData&&j.responseData.translatedText)||'';if(mmBad(main,j))throw new Error('limit');
push(main);(j.matches||[]).slice().sort((a,b)=>(+b.match||0)-(+a.match||0)).forEach(m=>push(m.translation))}
const v={main:alts[0]||(wantAr?stripAr(main):main),alts:alts.slice(0,6)};if(v.main)lgCacheSet(k,v);return v}
async function sentTr(text,from,to){try{return joinSegs(await gt(text,from,to))}catch{const j=await mmRaw(text,from,to),t=(j.responseData&&j.responseData.translatedText)||'';if(mmBad(t,j))throw new Error('limit');return t.trim()}}
async function wordsTr(list){const res=new Map(),need=[];
list.forEach(w=>{const c=LGC['w:'+w];if(c)res.set(w,c);else need.push(w)});
if(need.length){try{const r=await gt(need.join('\n'),'en','ar');r.segs.forEach(s=>{const o=String(s[1]||'').trim().toLowerCase(),t=stripAr(String(s[0]||'')).trim();if(o&&t&&need.includes(o)){res.set(o,t);lgCacheSet('w:'+o,t)}})}catch{}}
return res}

const WSTOP=new Set('a an the is am are was were be been being do does did have has had will would can could shall should may might must to of and or but if so as at by for in on with from into than then that this these those it its he she they we you i me my your his her our their them us him not no yes there here what which who whom when where why how'.split(' '));
const PREPS=new Set('in on at to for from of with about by into over under against among between through during without within toward towards upon off out up down across after before behind beyond'.split(' '));
const PM={};('depend:on/upon;rely:on;count:on;insist:on;focus:on;concentrate:on;comment:on;agree:with/to;listen:to;look:at/for/after;wait:for;search:for;ask:for;apply:for/to;belong:to;believe:in;succeed:in;participate:in;specialize:in;join:in;consist:of;approve:of;accuse:of;think:of/about;dream:of/about;talk:about/to;speak:to/about;worry:about;care:about/for;complain:about;argue:with/about;laugh:at;smile:at;shout:at;arrive:at/in;suffer:from;benefit:from;escape:from;differ:from;protect:from;prevent:from;stop:from;result:in/from;contribute:to;lead:to;refer:to;reply:to;respond:to;happen:to;hope:for;prepare:for;wish:for;vote:for;fight:for/against;experiment:with;cooperate:with;deal:with;compare:to/with;prefer:to;congratulate:on;spend:on;waste:on;pay:for;thank:for;blame:for;apologize:for;punish:for;forgive:for;divide:into;translate:into/from;interested:in;good:at;bad:at;excellent:at;afraid:of;scared:of;proud:of;fond:of;full:of;capable:of;aware:of;tired:of;sure:of/about;famous:for;responsible:for;ready:for;late:for;sorry:for/about;angry:with/at;pleased:with;satisfied:with;busy:with;different:from;similar:to;married:to;kind:to;polite:to;close:to;used:to;addicted:to;keen:on;based:on;concerned:about;excited:about;worried:about;surprised:at;shocked:at;important:to/for;necessary:for;useful:for;difference:between;reason:for;solution:to;answer:to;key:to;access:to;demand:for;need:for;effect:on;impact:on;influence:on;attention:to;interest:in;increase:in;decrease:in;advantage:of;cause:of;lack:of;example:of;member:of;fan:of;trouble:with').split(';').forEach(x=>{const[a,b]=x.split(':');PM[a]=b.split('/')});
function curated(w){for(const k of lgRoots(w))if(PM[k])return PM[k];return null}
async function bga(w){const k='bga:'+w;if(LGC[k])return LGC[k];const l=await jget('https://api.datamuse.com/words?rel_bga='+encodeURIComponent(w)+'&max=40'),r=l.map(o=>o.word).filter(x=>PREPS.has(x)).slice(0,2);lgCacheSet(k,r);return r}
async function getPreps(w){const c=curated(w);if(c)return{p:c,src:'c'};
try{let r=await bga(w);if(!r.length){const b=lgRoots(w)[1];if(b&&b!==w)r=await bga(b)}return{p:r,src:'d'}}catch{return{p:[],src:'d'}}}
const ppHtml=(w,r)=>r&&r.p.length?`<span class="lbl">${r.src==='c'?'حرف الجر':'غالباً بعدها'}:</span>${r.p.map(p=>`<span class="chip pp en">${esc(w)} <b>${p}</b></span>`).join('')}`:'';

async function dict(w){try{const j=await jget('https://api.dictionaryapi.dev/api/v2/entries/en/'+encodeURIComponent(w));const e=j[0];let ph='';
(e.phonetics||[]).forEach(p=>{if(!ph&&p.text)ph=p.text});ph=ph||e.phonetic||'';
const ms=(e.meanings||[]).map(m=>({pos:m.partOfSpeech,defs:(m.definitions||[]).slice(0,3).map(d=>({d:d.definition,ex:d.example||''})),syn:(m.synonyms||[]).slice(0,6)}));
return{ph,ms}}catch{return null}}

const SUF=new Set('s es ed d ing ings er ers or ors ion ions ation ations ition itions ive ively ivity ness nesses ity ities ment ments able ably ible ibly ful fully less lessly ly al ally ial ic ical ically ous ously ish ist ists ism ize ized izes izing ise ised ises ising ify ified ifies ifying ent ence ency ant ance ancy ies ied ier iest iness ily ator ators ate ated ates ating e y'.split(' '));
const PREF=new Set('un re dis in im il ir mis over under pre non anti de out sub inter super self co counter fore mid semi up'.split(' '));
function lgRoots(w){const r=new Set([w]);
const m=w.match(/^(.{4,}?)(ization|isation|ations?|itions?|ments?|ness|fully|ful|lessly|less|ings?|ers?|ors?|ively|ive|ity|ously|ous|ally|ly|ical|ic|al|ion|ied|ies|ed|es|s|y|e)$/);
const b=m?m[1]:w;r.add(b);if(/(.)\1$/.test(b))r.add(b.slice(0,-1));if(b.endsWith('i'))r.add(b.slice(0,-1));
if(/[ey]$/.test(w))r.add(w.slice(0,-1));
return[...r].filter(x=>x.length>=3)}
function sufOk(rem){if(SUF.has(rem))return true;for(let i=3;i<rem.length-1;i++){const a=rem.slice(0,i),b=rem.slice(i);if(SUF.has(a)&&SUF.has(b)&&a.length>2&&b.length>=2)return true}return false}
async function lgDerivs(w){const roots=lgRoots(w);
const reqs=roots.map(r=>jget('https://api.datamuse.com/words?sp='+r+'*&max=300&md=p').catch(()=>[]));
reqs.push(jget('https://api.datamuse.com/words?sp=*'+w+'&max=120&md=p').catch(()=>[]));
const res=await Promise.all(reqs),pre=res.pop(),out=new Map();
const tag=o=>(o.tags&&o.tags[0])||'u';
res.forEach((list,i)=>{const r=roots[i];list.forEach(o=>{const x=o.word;if(x===w||out.has(x)||!/^[a-z]+$/.test(x)||!x.startsWith(r))return;
let rem=x.slice(r.length);if(!rem)return;let ok=sufOk(rem);
if(!ok&&rem[0]===r.slice(-1)&&sufOk(rem.slice(1)))ok=true;
if(ok&&(rem==='e'||rem==='y')&&r===w)ok=false;
if(ok)out.set(x,tag(o))})});
pre.forEach(o=>{const x=o.word;if(x===w||out.has(x)||!/^[a-z]+$/.test(x)||!x.endsWith(w))return;if(PREF.has(x.slice(0,x.length-w.length)))out.set(x,tag(o))});
return[...out].slice(0,60).map(([word,tag])=>({word,tag}))}

let VOX=[];const loadV=()=>{VOX=speechSynthesis.getVoices()||[]};
if('speechSynthesis' in window){loadV();speechSynthesis.addEventListener('voiceschanged',loadV)}
function pickVoice(l){const L=l.toLowerCase().replace('_','-'),p=L.split('-')[0];const n=v=>v.lang.toLowerCase().replace('_','-');return VOX.find(v=>n(v)===L)||VOX.find(v=>n(v).startsWith(p))||null}
function speak(text,lang,btn){if(!('speechSynthesis' in window)){toast('المتصفح دا مش بيدعم النطق');return}
const l=lang==='ar'?'ar-SA':(LGS.acc==='uk'?'en-GB':'en-US'),v=pickVoice(l);
if(lang==='ar'&&!v&&VOX.length)toast('جهازك مفيهوش صوت عربي — ضيفه من إعدادات اللغة والصوت في الجهاز');
speechSynthesis.cancel();$$('.spk.on').forEach(b=>b.classList.remove('on'));
const u=new SpeechSynthesisUtterance(text);u.lang=v?v.lang:l;if(v)u.voice=v;u.rate=LGS.speed==='slow'?.55:1.15;
if(btn){btn.classList.add('on');u.onend=u.onerror=()=>btn.classList.remove('on')}
lgLast={text,lang};setTimeout(()=>speechSynthesis.speak(u),40)}

const POSAR={noun:'اسم',verb:'فعل',adjective:'صفة',adverb:'ظرف',pronoun:'ضمير',preposition:'حرف جر',conjunction:'حرف عطف',interjection:'تعجب',exclamation:'تعجب'};
const GRP=[['n','أسماء'],['v','أفعال'],['adj','صفات'],['adv','ظروف'],['u','أخرى']];
const spk=(t,l,c='')=>`<button class="spk ${c}" data-say="${esc(t)}" data-lang="${l}" title="نطق" aria-label="نطق">${icon('speaker')}</button>`;
function meaningsHtml(d){return d.ms.map(m=>`<div class="lgpos"><span class="pos">${esc(m.pos)}${POSAR[m.pos]?' · '+POSAR[m.pos]:''}</span><ol class="defs en">${m.defs.map(x=>`<li>${esc(x.d)}${x.ex?`<div class="ex"><span>“${esc(x.ex)}”</span>${spk(x.ex,'en','sm')}</div>`:''}</li>`).join('')}</ol>${m.syn.length?`<div class="syn"><span class="lbl">مرادفات:</span>${m.syn.map(s=>`<button class="chip en" data-q="${esc(s)}">${esc(s)}</button>`).join('')}</div>`:''}</div>`).join('')}
function derivHtml(list){if(!list.length)return'';
const g=GRP.map(([t,n])=>[n,list.filter(x=>(['n','v','adj','adv'].includes(x.tag)?x.tag:'u')===t)]).filter(a=>a[1].length);
return`<div class="card lgsec"><h3>مشتقات الكلمة <small>(${list.length})</small></h3>${g.map(([n,a])=>`<div class="dgrp"><div class="dgt">${n}</div><div class="dlist">${a.map(x=>`<div class="dchip" data-w="${x.word}"><div class="dtop"><button class="dw en" data-q="${x.word}">${x.word}</button>${spk(x.word,'en','sm')}</div><small class="dtr"></small></div>`).join('')}</div></div>`).join('')}</div>`}
async function fillTr(my){const els=$$('#lgOut .dchip');let i=0;
const run=async()=>{while(i<els.length&&my===lgTok){const el=els[i++];try{const t=await mm(el.dataset.w,'en','ar');if(my===lgTok&&t.main)$('.dtr',el).textContent=t.main}catch(e){if(e.message==='limit')return}}};
await Promise.all([run(),run(),run()])}
const lgEmpty=m=>`<div class="emp">${m}</div>`;
function lgIntro(){const ex=['I am interested in learning English','He depends on his parents','education','نجاح','أنا أحب القراءة كل يوم'];
$('#lgOut').innerHTML=`<div class="emp">اكتب كلمة أو جملة كاملة وهتظهر ترجمتها وكل كلمة فيها.<div class="lgrec" style="justify-content:center;margin-top:12px">${ex.map(x=>`<button class="chip ${isAr(x)?'':'en'}" data-q="${x}">${x}</button>`).join('')}</div></div>`}

async function showEn(w,my){const out=$('#lgOut'),one=/^[a-z]+$/.test(w);
const [t,d,dv,pp]=await Promise.all([mm(w,'en','ar').catch(e=>{if(e.message==='limit')throw e;return{main:'',alts:[]}}),one?dict(w):null,one?lgDerivs(w):[],one?getPreps(w):null]);
if(my!==lgTok)return;
if(!t.main&&!d&&!dv.length){out.innerHTML=lgEmpty('مالقيتش الكلمة دي. راجع الإملاء أو جرّب كلمة تانية.');return}
out.innerHTML=`<div class="card lghead"><div class="lgdir">إنجليزي ← عربي</div><div class="lgword"><h2 class="en">${esc(w)}</h2>${spk(w,'en')}${d&&d.ph?`<span class="lgph en">${esc(d.ph)}</span>`:''}</div>
${t.main?`<div class="lgtr"><span>${esc(t.main)}</span>${spk(t.main,'ar','sm')}</div>`:''}
${t.alts.length>1?`<div class="lgalts"><span class="lbl">معاني تانية:</span>${t.alts.slice(1).map(a=>`<span class="chip">${esc(a)}</span>`).join('')}</div>`:''}
${pp&&pp.p.length?`<div class="lgalts">${ppHtml(w,pp)}</div>`:''}</div>
${d&&d.ms.length?`<div class="card lgsec">${meaningsHtml(d)}</div>`:''}${derivHtml(dv)}`;
fillTr(my)}

async function showDetails(w,my){const det=$('#lgDet'),one=/^[a-z]+$/.test(w);
const [d,dv]=await Promise.all([one?dict(w):null,one?lgDerivs(w):[]]);if(my!==lgTok||!det)return;
let h='';
if(d&&d.ms.length)h+=`<div class="card lgsec"><div class="lgword"><h3 class="en" style="margin:0;font-size:24px">${esc(w)}</h3>${spk(w,'en','sm')}${d.ph?`<span class="lgph en">${esc(d.ph)}</span>`:''}</div>${meaningsHtml(d)}</div>`;
else h+=`<div class="card lgsec"><div class="lgword"><h3 class="en" style="margin:0;font-size:24px">${esc(w)}</h3>${spk(w,'en','sm')}</div></div>`;
h+=derivHtml(dv);det.innerHTML=h;fillTr(my)}

async function showAr(q,t,my){const out=$('#lgOut'),pick=t.main;
const chips=p=>t.alts.map(a=>`<button class="chip en ${a===p?'on':''}" data-pick="${esc(a)}">${esc(a)}</button>`).join('');
out.innerHTML=`<div class="card lghead"><div class="lgdir">عربي ← إنجليزي</div><div class="lgword"><h2>${esc(q)}</h2>${spk(q,'ar')}</div><div class="lgalts"><span class="lbl">الترجمات:</span>${chips(pick)}</div></div><div id="lgDet">${lgEmpty('جارٍ التحميل…')}</div>`;
await showDetails(pick,my)}

async function showSentence(q,my){const out=$('#lgOut'),fromAr=isAr(q);let en=fromAr?'':q,ar=fromAr?q:'',wp;
const toks=s=>(s.match(/[A-Za-z]+(?:'[A-Za-z]+)?/g)||[]).slice(0,40);
const startWords=s=>{wp=wordsTr([...new Set(toks(s).map(x=>x.toLowerCase()))])};
if(fromAr){en=await sentTr(q,'ar','en');if(my!==lgTok)return;startWords(en)}
else{startWords(en);ar=await sentTr(q,'en','ar');if(my!==lgTok)return}
if(!en||!ar){out.innerHTML=lgEmpty('مقدرتش أترجم الجملة دي. جرّب تاني.');return}
const tk=toks(en);
out.innerHTML=`<div class="card lghead"><div class="lgdir">${fromAr?'عربي ← إنجليزي':'إنجليزي ← عربي'}</div>
<div class="lgword"><div class="sent en">${esc(en)}</div>${spk(en,'en')}</div>
<div class="lgtr"><span>${esc(ar)}</span>${spk(ar,'ar','sm')}</div></div>
${tk.length?`<div class="card lgsec"><h3>الجملة كلمة بكلمة <small>(${tk.length})</small></h3><div class="wgrid en">${tk.map(w=>{const l=w.toLowerCase();return`<div class="wc" data-w="${esc(l)}"><div class="dtop"><button class="dw en" data-q="${esc(l)}">${esc(w)}</button>${spk(w,'en','sm')}</div><small class="dtr">…</small><div class="wpp"></div></div>`}).join('')}</div></div>`:''}`;
const els=$$('#lgOut .wc');
els.forEach(el=>{const w=el.dataset.w;if(WSTOP.has(w)||PREPS.has(w)||w.length<3)return;getPreps(w).then(r=>{if(my===lgTok)$('.wpp',el).innerHTML=ppHtml(w,r)})});
const map=await wp;if(my!==lgTok)return;
els.forEach(el=>{const t=map.get(el.dataset.w);if(t)$('.dtr',el).textContent=t;else mm(el.dataset.w,'en','ar').then(r=>{if(my===lgTok)$('.dtr',el).textContent=r.main||'—'}).catch(()=>{$('.dtr',el).textContent='—'})})}

async function lgSearch(raw){const q=stripAr(String(raw||'')).replace(/\s+/g,' ').trim();if(!q)return;const my=++lgTok,out=$('#lgOut');
$('#lgQ').value=q;addRecent(q);out.innerHTML=lgEmpty('جارٍ البحث…');
try{if(q.includes(' '))await showSentence(q,my);
else{const w=q.replace(/[.!?؟،,]+$/,'');
if(isAr(w)){const t=await mm(w,'ar','en');if(my!==lgTok)return;if(!t.main){out.innerHTML=lgEmpty('مالقيتش ترجمة للكلمة دي. جرّب كلمة واحدة وبدون أخطاء إملائية.');return}await showAr(w,t,my)}
else await showEn(w.toLowerCase(),my)}}
catch(e){if(my===lgTok)out.innerHTML=lgEmpty(e.message==='limit'?'وصلت للحد المجاني للترجمة مؤقتاً، جرّب بعد شوية.':'تعذر الاتصال. تأكد من الإنترنت وجرّب تاني.')}}

function addRecent(q){LGS.recent=[q,...LGS.recent.filter(x=>x!==q)].slice(0,12);saveLG();renderRecent()}
function renderRecent(){const r=LGS.recent;$('#lgRec').innerHTML=r.length?`<span class="lbl">آخر بحث:</span>${r.map(x=>`<button class="chip ${isAr(x)?'':'en'}" data-q="${esc(x)}">${esc(x.length>30?x.slice(0,30)+'…':x)}</button>`).join('')}<button class="link" data-rclr>مسح</button>`:''}
function lgUI(){$$('#lgSpeed button').forEach(b=>b.classList.toggle('on',b.dataset.s===LGS.speed));$$('#lgAcc button').forEach(b=>b.classList.toggle('on',b.dataset.a===LGS.acc))}
$('#lgForm').onsubmit=e=>{e.preventDefault();lgSearch($('#lgQ').value)};
$('#lgSpeed').onclick=e=>{const b=e.target.closest('button');if(!b)return;LGS.speed=b.dataset.s;saveLG();lgUI();if(lgLast)speak(lgLast.text,lgLast.lang)};
$('#lgAcc').onclick=e=>{const b=e.target.closest('button');if(!b)return;LGS.acc=b.dataset.a;saveLG();lgUI();if(lgLast&&lgLast.lang==='en')speak(lgLast.text,'en')};
$('#v-lang').addEventListener('click',e=>{let b;
if(b=e.target.closest('[data-say]')){speak(b.dataset.say,b.dataset.lang,b);return}
if(b=e.target.closest('[data-pick]')){const my=++lgTok;$$('[data-pick]').forEach(c=>c.classList.toggle('on',c===b));$('#lgDet').innerHTML=lgEmpty('جارٍ التحميل…');showDetails(b.dataset.pick,my);return}
if(b=e.target.closest('[data-q]')){lgSearch(b.dataset.q);window.scrollTo({top:0,behavior:'smooth'});return}
if(e.target.closest('[data-rclr]')){LGS.recent=[];saveLG();renderRecent()}});
lgUI();renderRecent();lgIntro();
