const TKS={edit:null,ren:false,open:true,addSub:'ar',undo:null,undoT:0};
const tkSvg=(p,f)=>`<svg viewBox="0 0 24 24" fill="${f?'currentColor':'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const TKI={star:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',del:'<path d="M5 7h14M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',chev:'<path d="M6 9l6 6 6-6"/>'};
const tkWord=n=>n===1?'مهمة':n<=10?'مهام':'مهمة';
function renderTasks(){
const root=$('#tkRoot');if(!root)return;
const oi=$('.t-add input',root),draft=oi?oi.value:'',had=oi&&document.activeElement===oi;
const m=TK.mode,D=TK.data[m];
if(TK.sel!=='all'&&!subjOf(TK.sel))TK.sel='all';
const k=TK.sel,all=k==='all',col=all?'var(--brand)':subjOf(k)[2],st=tkStats(m),left=st.t-st.d;
$$('#tkMode button').forEach(b=>{b.classList.toggle('on',b.dataset.m===m);b.setAttribute('aria-pressed',b.dataset.m===m)});
const items=[];SUBJ.forEach(([id])=>{if(all||id===k)D[id].forEach(x=>items.push({x,k:id}))});
const todo=items.filter(i=>!i.x.d).sort((p,q)=>(!!q.x.s)-(!!p.x.s)),done=items.filter(i=>i.x.d);
const strip=st.t?SUBJ.map(([id,,c])=>{const a=D[id];if(!a.length)return'';const dn=a.filter(t=>t.d).length;
return`<button class="t-grp" style="--c:${c};flex-grow:${a.length};opacity:${all||id===k?1:.35}" data-sel="${id}" aria-label="${esc(sjName(id))}: ${dn} من ${a.length}">${a.map(t=>`<i class="t-seg${t.d?' d':''}"></i>`).join('')}</button>`}).join(''):'<div class="t-none"></div>';
const hero=!st.t?`<div class="t-line"><span class="t-lbl">لسه مفيش مهام. ابدأ بأول واحدة.</span></div>`
:left===0?`<div class="t-line"><span class="t-lbl">خلصت كل المهام. عاش!</span><span class="t-done">${st.d} من ${st.t} مكتملة</span></div>`
:`<div class="t-line"><span class="t-lbl">باقي</span><span class="t-num">${left}</span><span class="t-lbl">${tkWord(left)}</span><span class="t-done">أنجزت ${st.d} من ${st.t}</span></div>`;
const tabs=[['all','الكل',null,left],...SUBJ.map(([id,,c])=>[id,sjName(id),c,D[id].filter(t=>!t.d).length])];
const row=({x,k:rk})=>{const c=subjOf(rk)[2],ed=TKS.edit===String(x.id);
return`<li class="t-row${x.d?' done':''}" style="--c:${c}" data-id="${x.id}" data-k="${rk}"><button class="t-chk" data-act="tog" role="checkbox" aria-checked="${!!x.d}" aria-label="${esc(x.t)}"></button>${ed?`<input class="t-edit" data-edit value="${esc(x.t)}" maxlength="120" aria-label="تعديل المهمة">`:`<span class="t-txt">${esc(x.t)}</span>`}${all&&!ed?`<span class="t-tag">${esc(sjName(rk))}</span>`:''}<span class="t-acts"><button class="t-ico${x.s?' on':''}" data-act="star" aria-pressed="${!!x.s}" aria-label="تمييز كمهمة مهمة" title="مهم">${tkSvg(TKI.star,x.s)}</button><button class="t-ico" data-act="edit" aria-label="تعديل" title="تعديل">${tkSvg(TKI.edit)}</button><button class="t-ico del" data-act="del" aria-label="حذف" title="حذف">${tkSvg(TKI.del)}</button></span></li>`};
const empty=!items.length?(all?'لسه مفيش مهام. اكتب أول مهمة فوق.':`لسه مفيش مهام في ${esc(sjName(k))}. اكتب أول مهمة فوق.`):'خلصت كل المهام هنا.';
const subhd=all?`<div class="t-subhd"><h2>كل المواد</h2></div>`:`<div class="t-subhd" style="--c:${col}">${TKS.ren&&k==='sp'?`<input class="t-rin" data-ren value="${esc(TK.names.sp)}" maxlength="24" aria-label="اسم المادة">`:`<h2>${esc(sjName(k))}</h2>${k==='sp'?'<button class="t-ren" data-ren-go>غيّر الاسم</button>':''}`}</div>`;
root.innerHTML=`<div class="t-hero">${hero}<div class="t-strip">${strip}</div></div>
<div class="t-tabs" role="tablist">${tabs.map(([id,n,c,r])=>`<button class="t-tab${id===k?' on':''}" role="tab" aria-selected="${id===k}" data-sel="${id}"${c?` style="--c:${c}"`:''}>${c?'<i></i>':''}${esc(n)}<b aria-label="${r} متبقية">${r}</b></button>`).join('')}</div>
${subhd}
<form class="t-add" style="--c:${col}">${all?`<select aria-label="المادة">${SUBJ.map(([id])=>`<option value="${id}"${id===TKS.addSub?' selected':''}>${esc(sjName(id))}</option>`).join('')}</select>`:''}<input placeholder="${all?'أضف مهمة…':`أضف مهمة في ${esc(sjName(k))}…`}" maxlength="120" aria-label="مهمة جديدة" value="${esc(draft)}"><button>إضافة</button></form>
<div class="t-sec">المتبقي<b>${todo.length}</b></div>
<ul class="t-list">${todo.map(row).join('')||`<li class="t-empty">${empty}</li>`}</ul>
${done.length?`<div class="t-sec"><button class="t-fold" data-fold aria-expanded="${TKS.open}">${tkSvg(TKI.chev)}المنجز</button><b>${done.length}</b><button class="link" data-clr>حذف المنجز</button></div>${TKS.open?`<ul class="t-list">${done.map(row).join('')}</ul>`:''}`:''}`;
if(had){const ni=$('.t-add input',root);ni.focus();ni.setSelectionRange(ni.value.length,ni.value.length)}}
function tkUndo(msg,fn){TKS.undo=fn;const u=$('#tkUndo');$('span',u).textContent=msg;u.classList.add('on');clearTimeout(TKS.undoT);TKS.undoT=setTimeout(()=>{u.classList.remove('on');TKS.undo=null},6000)}
$('#tkUndo button').onclick=()=>{const f=TKS.undo;TKS.undo=null;clearTimeout(TKS.undoT);$('#tkUndo').classList.remove('on');if(f){f();saveTK();renderTasks()}};
$('#tkMode').onclick=e=>{const b=e.target.closest('button');if(!b)return;TK.mode=b.dataset.m;TKS.edit=null;saveTK();renderTasks()};
const tkRoot=$('#tkRoot');
function tkCommitEdit(el){if(TKS.edit===null)return;const id=TKS.edit;TKS.edit=null;const v=el.value.trim(),row=el.closest('li');
if(row&&v){const x=TK.data[TK.mode][row.dataset.k].find(t=>String(t.id)===id);if(x){x.t=v;saveTK()}}renderTasks()}
tkRoot.addEventListener('click',e=>{const t=e.target;let b;
if(b=t.closest('[data-sel]')){TK.sel=b.dataset.sel;TKS.edit=null;TKS.ren=false;saveTK();renderTasks();return}
if(t.closest('[data-fold]')){TKS.open=!TKS.open;renderTasks();return}
if(t.closest('[data-ren-go]')){TKS.ren=true;renderTasks();const i=$('[data-ren]',tkRoot);if(i){i.focus();i.select()}return}
if(t.closest('[data-clr]')){const D=TK.data[TK.mode],gone=[];
SUBJ.forEach(([id])=>{if(TK.sel!=='all'&&id!==TK.sel)return;D[id].forEach((x,i)=>{if(x.d)gone.push({id,x,i})});D[id]=D[id].filter(x=>!x.d)});
if(!gone.length)return;saveTK();renderTasks();const mode=TK.mode;
tkUndo(`اتحذفت ${gone.length} ${tkWord(gone.length)}`,()=>{gone.forEach(g=>TK.data[mode][g.id].splice(g.i,0,g.x))});return}
if(b=t.closest('[data-act]')){const li=b.closest('li'),L=TK.data[TK.mode][li.dataset.k],i=L.findIndex(x=>String(x.id)===li.dataset.id);if(i<0)return;const x=L[i],a=b.dataset.act;
if(a==='tog')x.d=!x.d;
else if(a==='star')x.s=!x.s;
else if(a==='edit'){TKS.edit=String(x.id);renderTasks();const inp=$('[data-edit]',tkRoot);if(inp){inp.focus();inp.select()}return}
else{L.splice(i,1);const mode=TK.mode,kk=li.dataset.k;saveTK();renderTasks();tkUndo('اتحذفت المهمة',()=>{TK.data[mode][kk].splice(i,0,x)});return}
saveTK();renderTasks()}});
tkRoot.addEventListener('submit',e=>{e.preventDefault();const f=e.target,i=$('input',f),v=i.value.trim();if(!v)return;
const s=$('select',f),k=s?s.value:TK.sel;TK.data[TK.mode][k].push({id:Date.now()+Math.random(),t:v,d:false});saveTK();i.value='';renderTasks();$('.t-add input',tkRoot).focus()});
tkRoot.addEventListener('change',e=>{if(e.target.matches('.t-add select'))TKS.addSub=e.target.value});
tkRoot.addEventListener('keydown',e=>{const t=e.target;
if(t.matches('[data-edit]')){if(e.key==='Enter'){e.preventDefault();tkCommitEdit(t)}else if(e.key==='Escape'){TKS.edit=null;renderTasks()}}
if(t.matches('[data-ren]')){if(e.key==='Enter'){e.preventDefault();t.blur()}else if(e.key==='Escape'){TKS.ren=false;renderTasks()}}});
tkRoot.addEventListener('focusout',e=>{const t=e.target;
if(t.matches('[data-edit]'))tkCommitEdit(t);
if(t.matches('[data-ren]')&&TKS.ren){TKS.ren=false;TK.names.sp=t.value.trim()||'مادة التخصص';saveTK();renderTasks()}});

renderTasks();
