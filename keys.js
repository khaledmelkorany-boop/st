let spaceDown=false;
const KT={KeyP:'pen',KeyH:'hl',KeyE:'eraser',KeyT:'temp'};
addEventListener('keydown',e=>{const tg=e.target;if(tg.matches&&tg.matches('input,textarea,[contenteditable]'))return;
const pdfOn=!!$('#viewer')&&!!PDF.doc,bdOn=!!$('#bdStage');
if(e.code==='Space'&&bdOn){spaceDown=true;e.preventDefault()}
if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();if(bdOn)bdUndo(e.shiftKey);else if(pdfOn)doUndo(e.shiftKey)}
if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&(pdfOn||bdOn)){const ink=pdfOn?pdfInk:bdInk,tb=pdfOn?pdfTb:bdTb,t=KT[e.code];
if(e.code==='KeyS'){const h=ink.ts.hl;h.mode=h.mode==='free'?'line':'free';ink.o.saveTS();ink.setTool('hl');tb.refresh();toast(h.mode==='free'?'هايلايت حر':'هايلايت مستقيم');return}
if(t){ink.setTool(ink.tool===t?'none':t);tb.refresh();return}
if(e.code==='Escape'){if(document.body.classList.contains('focus'))setFocus(false);else{ink.setTool('none');tb.refresh()}return}}
if(pdfOn&&!e.ctrlKey&&!e.metaKey){const k=e.key;
if(k==='PageDown'||k==='ArrowLeft')showPage(PDF.n+1);else if(k==='PageUp'||k==='ArrowRight')showPage(PDF.n-1);
else if(k==='Home'){e.preventDefault();showPage(1)}else if(k==='End'){e.preventDefault();showPage(PDF.N)}
else if(k==='+'||k==='=')zoomTo(PDF.zoom*1.15);else if(k==='-')zoomTo(PDF.zoom/1.15)}});
addEventListener('keyup',e=>{if(e.code==='Space')spaceDown=false});
