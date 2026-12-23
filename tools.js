const ONOTE={free:'ارسم بحرية فوق أي جزء من الصفحة',line:'الخط بيتظبط تلقائياً على سطر النص ويطلع مستقيم'};
function mkDock(root,ink){let open=false;
root.innerHTML=`<div class="dock">${['none','pen','hl','eraser','temp'].map(t=>`<button class="dk" data-tool="${t}" title="${TNAME[t]} (${TKEY[t]})">${icon(t)}<em>${TNAME[t]}</em></button>`).join('')}<i class="dsep"></i><button class="dk dtg" data-toggle="1" title="إظهار/إخفاء الإعدادات">${icon('chev')}<em>إعدادات</em></button></div><div class="opts"><div class="orow" data-r="c"><span class="olb">اللون</span><div class="colors"></div></div><div class="orow" data-r="s"><span class="olb">السُمك</span><input type="range" min="1" max="24" value="3"><span class="pv"><i class="dot"></i></span></div><div class="orow" data-r="m"><span class="olb">النمط</span><div class="seg2"><button data-mode="free">${icon('free')}حر</button><button data-mode="line">${icon('line')}مستقيم</button></div></div><p class="ohint" data-r="m"></p><div class="orow" data-r="h"><span class="olb">يختفي بعد</span><div class="seg2">${[.5,1,2].map(h=>`<button data-h="${h}">${h===.5?'½':h} ث</button>`).join('')}</div></div></div>`;
const op=$('.opts',root),cc=$('.colors',op),rg=$('input[type=range]',op),dot=$('.dot',op),tg=$('.dtg',root),ds=$('.dsep',root);
function refresh(){const t=ink.tool,ts=ink.ts[t];
$$('.dk[data-tool]',root).forEach(b=>b.classList.toggle('on',b.dataset.tool===t));
tg.style.display=ds.style.display=ts?'':'none';tg.classList.toggle('shut',!open);op.hidden=!ts||!open;if(!ts)return;
if(t==='temp'&&!LASER.includes(ts.c))ts.c='#ff1a1a';if(t==='hl'&&!HLC.includes(ts.c))ts.c=HLC[0];
const show={c:t!=='eraser',s:true,m:t==='hl',h:t==='temp'};$$('[data-r]',op).forEach(el=>{el.hidden=!show[el.dataset.r]});
cc.innerHTML=(t==='temp'?LASER:t==='hl'?HLC:COLORS).map(c=>`<button class="sw ${c===ts.c?'on':''}" data-c="${c}" style="--sw:${c}" title="${c}"></button>`).join('');
rg.max=t==='eraser'?30:24;rg.value=ts.s;
const md=ts.mode==='free'?'free':'line',d=Math.max(4,Math.min(28,t==='eraser'?ts.s*.8+4:ts.s*(t==='hl'?3.5:1)));
dot.style.cssText=`display:block;width:${t==='hl'?40:d}px;height:${d}px;border-radius:${t==='hl'&&md==='line'?'3px':'99px'};background:${t==='eraser'?'transparent':ts.c};border:${t==='eraser'?'1.5px solid var(--muted)':'0'};opacity:${t==='hl'?.55:1};box-shadow:none`;
$$('[data-mode]',op).forEach(b=>b.classList.toggle('on',b.dataset.mode===md));$('.ohint',op).textContent=ONOTE[md];
$$('[data-h]',op).forEach(b=>b.classList.toggle('on',+b.dataset.h===(ts.hold||.5)))}
root.addEventListener('click',e=>{let b;
if(b=e.target.closest('[data-h]')){ink.ts.temp.hold=+b.dataset.h;ink.o.saveTS();refresh();return}
if(b=e.target.closest('[data-mode]')){ink.ts.hl.mode=b.dataset.mode;ink.o.saveTS();refresh();return}
if(e.target.closest('[data-toggle]')){open=!open;refresh();return}
if(b=e.target.closest('[data-tool]')){const same=ink.tool===b.dataset.tool;ink.setTool(same?'none':b.dataset.tool);refresh();return}
if(b=e.target.closest('.sw')){ink.ts[ink.tool].c=b.dataset.c;ink.o.saveTS();refresh()}});
rg.addEventListener('input',()=>{const ts=ink.ts[ink.tool];if(!ts)return;ts.s=+rg.value;ink.o.saveTS();refresh()});
ink.o.onDraw=()=>{if(open){open=false;refresh()}};
return{refresh}}
