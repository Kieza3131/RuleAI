// Viewer exists only in browser; the deterministic geometry kernel also runs in Node tests.
const cadPanel=document.createElement('section');
cadPanel.id='cad-view';cadPanel.hidden=true;cadPanel.setAttribute('aria-label','Generated 3D model');
cadPanel.innerHTML='<div class="cad-head"><b id="cad-title">3D model</b><span id="cad-meta"></span></div><canvas id="cad-canvas" aria-label="Interactive 3D model preview"></canvas><div class="cad-actions"><button type="button" id="cad-stl">STL</button><button type="button" id="cad-scad">OpenSCAD</button><button type="button" id="cad-reset">Reset view</button></div>';
$('output').insertBefore(cadPanel,$('answer'));
const cadCSS=document.createElement('style');cadCSS.textContent='#cad-view{opacity:0;transition:opacity .26s ease;background:#0b1019;border:1px solid #34445a;border-radius:9px;overflow:hidden;margin-bottom:7px}#cad-view.on{opacity:1}#cad-view[hidden]{display:none} .cad-head{display:flex;align-items:center;justify-content:space-between;padding:8px 10px;color:#dce8fa;font-size:12px}.cad-head span{color:#9fb2cb;font-size:11px}#cad-canvas{width:100%;height:clamp(160px,30dvh,300px);display:block;touch-action:none;cursor:grab;background:radial-gradient(ellipse,#1c2c3c,#0b1019 75%)}#cad-canvas:active{cursor:grabbing}.cad-actions{display:flex;gap:6px;padding:7px}.cad-actions button{font-size:11px;padding:6px 10px;flex:0 0 auto}';document.head.append(cadCSS);
const cadCanvas=$('cad-canvas'),cadCtx=cadCanvas.getContext('2d');let cadState=null,cadFade=0,az=.72,cadElevation=.55,zoomView=1,lastPointer=null;
function drawCAD(){
 if(!cadState||cadPanel.hidden||!cadCtx)return;
 const w=cadCanvas.clientWidth,h=cadCanvas.clientHeight;if(!w||!h)return;
 const dpr=Math.min(2,window.devicePixelRatio||1);cadCanvas.width=Math.round(w*dpr);cadCanvas.height=Math.round(h*dpr);cadCtx.setTransform(dpr,0,0,dpr,0,0);cadCtx.clearRect(0,0,w,h);
 const c=Math.cos(az),s=Math.sin(az),e=Math.cos(cadElevation),f=Math.sin(cadElevation),{center,extent,mesh}=cadState,k=Math.min(w,h)*.72/extent*zoomView;
 const rotate=v=>{const x=v[0]-center[0],y=v[1]-center[1],z=v[2]-center[2],a=c*x-s*y,b=s*x+c*y;return [a,b*f+z*e,-b*e+z*f]};
 const project=v=>[w/2+v[0]*k,h/2-v[1]*k];
 const faces=mesh.map(t=>{const v=t.map(rotate),n=cadNormal(v);return {v,n,z:v.reduce((a,b)=>a+b[2],0)/3}}).filter(t=>t.n[2]>-1e-8).sort((a,b)=>a.z-b.z);
 for(const t of faces){const pts=t.v.map(project),light=Math.max(0,.18*t.n[0]+.5*t.n[1]+.8*t.n[2]),b=.38+.62*light;cadCtx.fillStyle='rgb('+Math.round(68*b)+','+Math.round(174*b)+','+Math.round(245*b)+')';cadCtx.strokeStyle='rgba(12,29,48,.18)';cadCtx.lineWidth=.38;cadCtx.beginPath();cadCtx.moveTo(...pts[0]);cadCtx.lineTo(...pts[1]);cadCtx.lineTo(...pts[2]);cadCtx.closePath();cadCtx.fill();cadCtx.stroke()}
}
function showCAD(plan){
 const mesh=cadTriangles(plan);clearTimeout(cadFade);
 if(!mesh.length){cadPanel.classList.remove('on');cadFade=setTimeout(()=>{cadPanel.hidden=true;cadState=null},260);return}
 const points=mesh.flat(),min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];points.forEach(v=>v.forEach((n,i)=>{min[i]=Math.min(min[i],n);max[i]=Math.max(max[i],n)}));
 const center=min.map((n,i)=>(n+max[i])/2),extent=Math.max(...max.map((n,i)=>n-min[i]));cadState={mesh,plan,center,extent};az=.72;cadElevation=.55;zoomView=1;
 $('cad-title').textContent=plan.kind==='tube'?'Hollow cylinder':plan.kind[0].toUpperCase()+plan.kind.slice(1);$('cad-meta').textContent=max.map((n,i)=>Number((n-min[i]).toPrecision(5))).join(' × ')+' mm';cadPanel.hidden=false;requestAnimationFrame(()=>{cadPanel.classList.add('on');drawCAD()});
}
cadCanvas.onpointerdown=e=>{lastPointer=[e.clientX,e.clientY];cadCanvas.setPointerCapture(e.pointerId)};
cadCanvas.onpointermove=e=>{if(!lastPointer)return;az+=(e.clientX-lastPointer[0])*.012;cadElevation=Math.max(-1.48,Math.min(1.48,cadElevation+(e.clientY-lastPointer[1])*.012));lastPointer=[e.clientX,e.clientY];drawCAD()};
cadCanvas.onpointerup=cadCanvas.onpointercancel=()=>{lastPointer=null};
cadCanvas.onwheel=e=>{e.preventDefault();zoomView=Math.max(.45,Math.min(3,zoomView*Math.exp(-e.deltaY*.002)));drawCAD()};
$('cad-reset').onclick=()=>{az=.72;cadElevation=.55;zoomView=1;drawCAD()};
function cadDownload(data,type,ext){if(!cadState)return;const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=url;a.download='ruleai-'+cadState.plan.kind+'.'+ext;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
$('cad-stl').onclick=()=>cadState&&cadDownload(cadSTL(cadState.mesh),'model/stl','stl');
$('cad-scad').onclick=()=>cadState&&cadDownload(cadState.plan.code,'text/plain','scad');
window.addEventListener('resize',drawCAD);if(typeof ResizeObserver!=='undefined')new ResizeObserver(drawCAD).observe(cadCanvas);
