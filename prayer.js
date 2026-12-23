const PR=[['fajr','الفجر'],['dhuhr','الظهر'],['asr','العصر'],['maghrib','المغرب'],['isha','العشاء']];
const PRS=Object.assign({on:true},LS.get('sh.pray',{}));
const CAIRO={lat:30.0444,lng:31.2357};
let PLOC=LS.get('sh.loc',null),PSTAT='',PD={key:''},PNEXT='';
const PFIRED=LS.get('sh.pray.fired',{});
const PT=(()=>{const R=Math.PI/180,sin=d=>Math.sin(d*R),cos=d=>Math.cos(d*R),tan=d=>Math.tan(d*R),asin=x=>Math.asin(x)/R,acos=x=>Math.acos(x)/R,atan2=(y,x)=>Math.atan2(y,x)/R,acot=x=>Math.atan(1/x)/R;
const fixA=a=>a-360*Math.floor(a/360),fixH=a=>a-24*Math.floor(a/24);
function jul(y,m,d){if(m<=2){y--;m+=12}const A=Math.floor(y/100),B=2-A+Math.floor(A/4);return Math.floor(365.25*(y+4716))+Math.floor(30.6001*(m+1))+d+B-1524.5}
function sun(jd){const D=jd-2451545,g=fixA(357.529+.98560028*D),q=fixA(280.459+.98564736*D),L=fixA(q+1.915*sin(g)+.02*sin(2*g)),e=23.439-3.6e-7*D,RA=fixH(atan2(cos(e)*sin(L),cos(L))/15);return{decl:asin(sin(e)*sin(L)),eqt:q/15-RA}}
/* الهيئة المصرية العامة للمساحة: الفجر 19.5° والعشاء 17.5° والعصر مثل واحد */
return(date,lat,lng)=>{const y=date.getFullYear(),m=date.getMonth()+1,d=date.getDate(),base=new Date(y,m-1,d,12).getTime(),tz=-new Date(base).getTimezoneOffset()/60,jd=jul(y,m,d)-lng/360;
const mid=t=>fixH(12-sun(jd+t).eqt);
const ang=(a,t,ccw)=>{const dc=sun(jd+t).decl,v=(-sin(a)-sin(dc)*sin(lat))/(cos(dc)*cos(lat));if(v<-1||v>1)return NaN;const h=acos(v)/15;return mid(t)+(ccw?-h:h)};
const asr=(f,t)=>{const dc=sun(jd+t).decl;return ang(-acot(f+tan(Math.abs(lat-dc))),t)};
const T={fajr:ang(19.5,5/24,1),dhuhr:mid(.5),asr:asr(1,13/24),maghrib:ang(.833,.75),isha:ang(17.5,.75)},o={};
for(const k in T){const h=T[k]+tz-lng/15;o[k]=isFinite(h)?Math.round((base+(h-12)*36e5)/6e4)*6e4:NaN}return o}})();
function prayDay(){const loc=PLOC||CAIRO,n=new Date(),k=dayKey()+'|'+loc.lat.toFixed(3)+'|'+loc.lng.toFixed(3);
if(PD.key!==k)PD={key:k,today:PT(n,loc.lat,loc.lng),tomorrow:PT(new Date(n.getFullYear(),n.getMonth(),n.getDate()+1,12),loc.lat,loc.lng)};return PD}
function prayNext(now){const D=prayDay();for(const[id,nm]of PR){if(D.today[id]>now)return{id,nm,t:D.today[id]}}return{id:'fajr',nm:'الفجر',t:D.tomorrow.fajr,tm:1}}
const p12=t=>{const d=new Date(t),h=d.getHours();return`${h%12||12}:${String(d.getMinutes()).padStart(2,'0')} ${h<12?'ص':'م'}`};
const pCd=ms=>{const s=Math.max(0,Math.ceil(ms/1000)),h=Math.floor(s/3600),m=Math.floor(s%3600/60),c=String(s%60).padStart(2,'0');return h?`${h}:${String(m).padStart(2,'0')}:${c}`:`${String(m).padStart(2,'0')}:${c}`};
function renderPray(){const el=$('#hPray');if(!el)return;const now=Date.now(),D=prayDay(),nx=prayNext(now);PNEXT=nx.id;
const st=PSTAT==='loading'?'بنحدد موقعك…':PLOC&&PLOC.src==='gps'?'المواقيت حسب موقعك الحالي':PSTAT==='denied'?'مقدرناش نحدد موقعك. بنستخدم القاهرة.':'موقعك مش متحدد. بنستخدم القاهرة.';
el.innerHTML=`<div class="p-main"><div class="p-next"><small>باقي على صلاة ${nx.nm}</small><div class="p-cd" id="pCd">${pCd(nx.t-now)}</div></div><div class="p-row">${PR.map(([id,nm])=>`<div class="p-c${id===nx.id?' next':D.today[id]<=now?' past':''}"><span>${nm}</span><b>${isFinite(D.today[id])?p12(D.today[id]):'—'}</b></div>`).join('')}</div></div>
<div class="p-ft"><span class="p-st">${st}</span>${!PLOC||PLOC.src!=='gps'?'<button class="p-btn" data-ploc>حدّد موقعي</button>':''}<button class="p-btn${PRS.on?' on':''}" data-pt aria-pressed="${PRS.on}">التنبيه الصوتي: ${PRS.on?'شغال':'متوقف'}</button><button class="p-btn" data-ptest>جرّب الصوت</button><button class="p-btn" data-adhan-download>تحميل أذان المنشاوي</button><button class="p-btn" data-adhan-import>اختيار ملف الأذان</button><span class="p-st" id="pAdhanStatus">${ADHAN_READY?'الأذان محفوظ على هذا الجهاز ✓':'حمّل الأذان مرة واحدة ليعمل بدون إنترنت'}</span><input id="pAdhanFile" type="file" accept="audio/mpeg,audio/mp3,audio/*" hidden></div>`}
let pAudio,ADHAN_READY=false,ADHAN_OBJECT_URL='',ADHAN_PLAYER=null;
const ADHAN_SOURCE='https://archive.org/download/90---azan---90---azan--many----sound----mp3---alazan/048-.mp3';
const ADHAN_DB='studyhub-local-media',ADHAN_STORE='audio';
function adhanDB(){return new Promise((resolve,reject)=>{const q=indexedDB.open(ADHAN_DB,1);q.onupgradeneeded=()=>{if(!q.result.objectStoreNames.contains(ADHAN_STORE))q.result.createObjectStore(ADHAN_STORE)};q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)})}
async function adhanSave(blob){const db=await adhanDB();await new Promise((resolve,reject)=>{const tx=db.transaction(ADHAN_STORE,'readwrite');tx.objectStore(ADHAN_STORE).put(blob,'minshawi-adhan');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});db.close();if(ADHAN_OBJECT_URL)URL.revokeObjectURL(ADHAN_OBJECT_URL);ADHAN_OBJECT_URL=URL.createObjectURL(blob);ADHAN_READY=true;adhanStatus('الأذان اتحفظ محليًا على الجهاز ✓')}
async function adhanLoad(){try{const db=await adhanDB();const blob=await new Promise((resolve,reject)=>{const q=db.transaction(ADHAN_STORE).objectStore(ADHAN_STORE).get('minshawi-adhan');q.onsuccess=()=>resolve(q.result||null);q.onerror=()=>reject(q.error)});db.close();if(blob){ADHAN_OBJECT_URL=URL.createObjectURL(blob);ADHAN_READY=true;adhanStatus('الأذان محفوظ على هذا الجهاز ✓')}}catch(e){console.warn('تعذر فتح التخزين المحلي للأذان',e)}}
function adhanStatus(msg){const el=$('#pAdhanStatus');if(el)el.textContent=msg}
async function adhanDownload(){const b=$('[data-adhan-download]');if(b){b.disabled=true;b.textContent='جاري تحميل الأذان…'}adhanStatus('جاري تنزيل الأذان وحفظه محليًا…');try{const r=await fetch(ADHAN_SOURCE,{mode:'cors',cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);const blob=await r.blob();if(!blob.type.includes('audio')&&blob.size<50000)throw Error('ملف الصوت غير صالح');await adhanSave(new Blob([blob],{type:blob.type||'audio/mpeg'}));if(typeof toast==='function')toast('تم حفظ أذان المنشاوي على جهازك')}catch(e){console.warn('تعذر التنزيل المباشر',e);adhanStatus('تعذر الحفظ المباشر. نزّل الملف ثم اختره من زر اختيار ملف الأذان.');const a=document.createElement('a');a.href=ADHAN_SOURCE;a.target='_blank';a.rel='noopener';a.download='adhan-minshawi.mp3';a.click()}finally{if(b){b.disabled=false;b.textContent='تحميل أذان المنشاوي'}}}
function adhanImport(){const f=$('#pAdhanFile');if(f)f.click()}
async function adhanPlay(){if(!ADHAN_READY||!ADHAN_OBJECT_URL)return false;try{if(ADHAN_PLAYER){ADHAN_PLAYER.pause();ADHAN_PLAYER.currentTime=0}else ADHAN_PLAYER=new Audio();ADHAN_PLAYER.src=ADHAN_OBJECT_URL;ADHAN_PLAYER.preload='auto';await ADHAN_PLAYER.play();return true}catch(e){console.warn('تعذر تشغيل الأذان',e);return false}}
function pChime(){try{pAudio=pAudio||new(window.AudioContext||window.webkitAudioContext)();const c=pAudio;if(c.state==='suspended')c.resume();[[659.25,0],[783.99,.45],[987.77,.9]].forEach(([f,d])=>{const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+d;o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.25,t+.04);g.gain.exponentialRampToValueAtTime(.001,t+1.2);o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+1.3)})}catch(e){}}
function pSpeak(txt){try{const sy=window.speechSynthesis;if(!sy)return;sy.cancel();const u=new SpeechSynthesisUtterance(txt),vs=sy.getVoices(),v=vs.find(v=>/^ar[-_]EG/i.test(v.lang))||vs.find(v=>/^ar/i.test(v.lang));if(v){u.voice=v;u.lang=v.lang}else u.lang='ar-SA';u.rate=.85;sy.speak(u)}catch(e){}}
let pBanT;
function prayAlert(nm,test){if(!ADHAN_READY){pChime();setTimeout(()=>pSpeak(test?'حان موعد الصلاة':`حان موعد صلاة ${nm}`),1800)}else{adhanPlay()}if(test)return;
const b=$('#pBanner');$('span',b).textContent=`حان موعد صلاة ${nm}`;b.classList.add('on');clearTimeout(pBanT);pBanT=setTimeout(()=>b.classList.remove('on'),90000);
try{if('Notification'in window&&Notification.permission==='granted')new Notification('حان موعد الصلاة',{body:`صلاة ${nm}`,tag:'prayer'})}catch(e){}}
$('#pBanner button').onclick=()=>{$('#pBanner').classList.remove('on');try{speechSynthesis.cancel()}catch(e){}};
function prayTick(){const now=Date.now(),D=prayDay();
if(PRS.on)PR.forEach(([id,nm])=>{const t=D.today[id],fk=dayKey()+id;if(t&&now>=t&&now-t<6e5&&!PFIRED[fk]){PFIRED[fk]=1;Object.keys(PFIRED).forEach(k=>{if(!k.startsWith(dayKey()))delete PFIRED[k]});LS.set('sh.pray.fired',PFIRED);prayAlert(nm)}});
const h=$('#v-home');if(h&&h.classList.contains('on')){const nx=prayNext(now),e=$('#pCd');if(!e||nx.id!==PNEXT||nx.tm&&!$('.p-c.next'))renderPray();else e.textContent=pCd(nx.t-now)}}
function prayLocate(){if(!navigator.geolocation){PSTAT='denied';renderPray();return}PSTAT='loading';renderPray();
navigator.geolocation.getCurrentPosition(g=>{PLOC={lat:g.coords.latitude,lng:g.coords.longitude,src:'gps',ts:Date.now()};LS.set('sh.loc',PLOC);PSTAT='';renderPray()},()=>{PSTAT='denied';renderPray()},{timeout:10000,maximumAge:36e5})}
$('#hPray')?.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
if(b.hasAttribute('data-ploc'))prayLocate();
else if(b.hasAttribute('data-ptest'))prayAlert('',true);
else if(b.hasAttribute('data-adhan-download'))adhanDownload();
else if(b.hasAttribute('data-adhan-import'))adhanImport();
else if(b.hasAttribute('data-pt')){PRS.on=!PRS.on;LS.set('sh.pray',PRS);renderPray();if(PRS.on){pChime();try{if('Notification'in window&&Notification.permission==='default')Notification.requestPermission()}catch(e){}}}});
$('#hPray')?.addEventListener('change',async e=>{if(e.target&&e.target.id==='pAdhanFile'&&e.target.files&&e.target.files[0]){const f=e.target.files[0];if(!f.type.startsWith('audio/')){adhanStatus('الملف المختار مش ملف صوتي');return}try{await adhanSave(f);if(typeof toast==='function')toast('تم حفظ الأذان محليًا')}catch(err){adhanStatus('تعذر حفظ الملف على هذا الجهاز')}}});
adhanLoad();
try{speechSynthesis.getVoices()}catch(e){}
setInterval(prayTick,1000);document.addEventListener('visibilitychange',prayTick);
if(!PLOC||Date.now()-(PLOC.ts||0)>864e5)setTimeout(prayLocate,400);

