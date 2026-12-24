/* كل تحليل ورسم الـ PDF هنا، بعيد عن واجهة الصفحة */
/* بيشتغل Worker، ولو المتصفح منع ده (فتح من ملف) بيشتغل جوه الصفحة */
(function(port){
if(typeof importScripts==='function')importScripts('pdf.min.js','pdf.worker.min.js');
const C='https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/',tasks=new Map();let pdf;
const make=(w,h)=>new OffscreenCanvas(Math.max(1,w|0),Math.max(1,h|0));
const canvasFactory={create(w,h){const canvas=make(w,h);return{canvas,context:canvas.getContext('2d')}},reset(o,w,h){o.canvas.width=w;o.canvas.height=h},destroy(o){o.canvas.width=o.canvas.height=0}};
const filterFactory={addFilter:()=>'none',addHCMFilter:()=>'none',addAlphaFilter:()=>'none',addLuminosityFilter:()=>'none',addHighlightHCMFilter:()=>'none',destroy(){}};
const api={
async open({blob}){const range=new pdfjsLib.PDFDataRangeTransport(blob.size,null);
range.requestDataRange=(a,b)=>blob.slice(a,b).arrayBuffer().then(d=>range.onDataRange(a,new Uint8Array(d)));
pdf=await pdfjsLib.getDocument({range,rangeChunkSize:1<<19,disableAutoFetch:true,disableStream:true,isEvalSupported:false,disableFontFace:true,useWorkerFetch:true,canvasFactory,filterFactory,cMapUrl:C+'cmaps/',cMapPacked:true,standardFontDataUrl:C+'standard_fonts/'}).promise;
const v=(await pdf.getPage(1)).getViewport({scale:1});return{n:pdf.numPages,w:v.width,h:v.height}},
async render({id,n,scale,x,y,w,h}){const page=await pdf.getPage(n),v=page.getViewport({scale:1}),c=make(w,h||v.height*scale);
const t=page.render({canvasContext:c.getContext('2d',{alpha:false}),viewport:page.getViewport({scale,offsetX:x,offsetY:y})});
t.onContinue=go=>setTimeout(go);tasks.set(id,t);try{await t.promise}finally{tasks.delete(id)}
return{img:c.transferToImageBitmap(),pw:v.width,ph:v.height}},
async text({n}){const page=await pdf.getPage(n),vp=page.getViewport({scale:1}),out=[];
for(const it of(await page.getTextContent()).items){const t=it.transform;if(!it.str?.trim()||Math.abs(t[1])>.01||Math.abs(t[2])>.01)continue;
const h=Math.hypot(t[2],t[3])||it.height,w=it.width;if(!w||!h)continue;const[x,b]=vp.convertToViewportPoint(t[4],t[5]);out.push({x1:x,x2:x+w,top:b-h*.9,bot:b+h*.3})}return out}};
port.onmessage=async({data:m})=>{if(!m||!m.type)return;if(m.type==='cancel'){tasks.get(m.id)?.cancel();return}
try{const r=await api[m.type](m);port.postMessage({id:m.id,r},r.img?[r.img]:[])}catch(e){port.postMessage({id:m.id,err:String(e&&e.stack||e)})}};
})(typeof importScripts==='function'?self:window.RW_PORT);
