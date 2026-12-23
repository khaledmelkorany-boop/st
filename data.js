const SUBJ=[['ar','عربي','#16a34a'],['hi','تاريخ','#d97706'],['en','إنجليزي','#2563eb'],['sp','مادة التخصص','#9333ea']];
const blank=()=>({ar:[],hi:[],en:[],sp:[]});
const TK=Object.assign({mode:'center',sel:'all',names:{sp:'مادة التخصص'},data:{center:blank(),online:blank()}},LS.get('sh.tasks',{}));
const saveTK=()=>LS.set('sh.tasks',TK);
const subjOf=k=>SUBJ.find(s=>s[0]===k);
const sjName=k=>k==='sp'?TK.names.sp:subjOf(k)[1];
function tkStats(m){let d=0,t=0;SUBJ.forEach(([k])=>{TK.data[m][k].forEach(x=>{t++;if(x.d)d++})});return{d,t}}
const PRE={'25':[25,5],'50':[50,10],'90':[90,30]};
const TMS=Object.assign({preset:'25',fs:40,fb:10,auto:true,sound:true,subj:'ar'},LS.get('sh.timer',{}));
const TLOG=LS.get('sh.timer.log',{});
const dayKey=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
let tlT;const saveLog=()=>{clearTimeout(tlT);tlT=setTimeout(()=>{const ks=Object.keys(TLOG).sort();while(ks.length>40)delete TLOG[ks.shift()];LS.set('sh.timer.log',TLOG)},700)};
const todayW=()=>TLOG[dayKey()]||(TLOG[dayKey()]={n:0,s:{}});
const addStudy=ms=>{if(ms>0){const t=todayW();t.s[TMS.subj]=(t.s[TMS.subj]||0)+ms;saveLog()}};
const fmt=ms=>{const s=Math.ceil(ms/1000);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
const fmtDur=ms=>{const m=Math.round(ms/60000),h=Math.floor(m/60);return h?`${h} س ${m%60} د`:`${m} د`};
