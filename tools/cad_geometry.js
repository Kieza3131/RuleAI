// Local CAD request parser and mesh kernel. No external libraries or network calls.
// Geometry units are millimetres; all generated solids are educational geometry, not engineered load-bearing specifications.
function cadRequest(input){
 let q=cleanUtterance(input).replace(/^(?:can|could|would) you\s+/i,'').replace(/^please\s+/i,'').replace(/\s+(?:please|for me)$/i,'');
 let cmd=q.match(/^(?:create|generate|make|build|model|design|draw|show|render)(?: me)?\s+(?:a |an |the )?(?:(?:3d|three dimensional|cad)\s+(?:model|object|shape)\s+(?:of\s+)?(?:a |an |the )?)?(.+)$/i);
 if(!cmd)return null;
 let s=cmd[1].trim().toLowerCase().replace(/\bmillimet(?:er|re)s?\b/g,'mm').replace(/\bcentimet(?:er|re)s?\b/g,'cm').replace(/\bmet(?:er|re)s?\b/g,'m').replace(/\s+/g,' ');
 const name='(hollow cylinder|hollow tube|rectangular prism|rectangular block|rectangular box|cuboid|cylinder|sphere|cube|block|box|tube|pipe|cone)';
 const num='(-?\\d+(?:\\.\\d+)?)',unit='(mm|cm|m)?',len=num+'\\s*'+unit+'(?![a-z])';
 const scale=(n,u)=>Number(n)*({mm:1,cm:10,m:1000}[u||'mm']);
 let m=s.match(new RegExp('^'+name+'(?:\\s+(.+))?$','i')),shape,desc;
 if(m){shape=m[1];desc=(m[2]||'').trim()}
 else if((m=s.match(new RegExp('^'+len+'\\s+'+name+'$','i')))){
  shape=m[3];desc=m[1]+' '+(m[2]||'mm');
 }else return null;
 shape=({'rectangular prism':'cuboid','rectangular block':'cuboid','rectangular box':'cuboid',block:'cuboid',box:'cuboid','hollow tube':'tube','hollow cylinder':'tube',pipe:'tube'})[shape]||shape;
 // Refuse unsupported geometry modifiers instead of silently making another shape.
 if(/\b(?:except|without|not|bevel|chamfer|fillet|thread|bolt|load|tonne|stress|force|cut|slot|holes?|hollow)\b/i.test(desc))return semReply('unsupported','I can generate this primitive, but the additional feature or load requirement is not supported yet. Specify the basic dimensions only.');
 let p={},assumptions=[],m2;const defaults={cube:{size:20},cuboid:{x:40,y:25,z:20},sphere:{r:15},cylinder:{r:15,h:30},cone:{r:15,h:30},tube:{outer:30,inner:20,h:40}};
 desc=desc.replace(/^(?:with\s+|measuring\s+|of\s+|with dimensions\s+)+/,'').replace(/^dimensions(?: of)?\s+/,'').replace(/\s+(?:on each side|on every side|side length|sides?|wide)$/,'').trim();
 if(!desc){p={...defaults[shape]};assumptions.push('Example dimensions were chosen because none were specified. All units are millimetres.')}
 else if(shape==='cube'||shape==='sphere'){
  m2=desc.match(new RegExp('^(?:(side(?: length)?|radius|diameter)(?: of)?\\s+)?'+len+'(?:\\s+(radius|diameter))?$','i'));
  if(!m2)return semReply('missing','Specify one '+(shape==='cube'?'side length':'radius or diameter')+', for example '+(shape==='cube'?'20 mm':'diameter 30 mm')+'.');
  const v=scale(m2[2],m2[3]),label=m2[1]||m2[4]||'';
  if(shape==='cube'&&/radius|diameter/.test(label))return semReply('invalid','A cube requires a side length, not a radius or diameter.');
  if(shape==='cube')p={size:v};else {p={r:/radius/.test(label)?v:v/2};if(!label)assumptions.push('The supplied sphere size was interpreted as its diameter.')}
  if(!m2[3])assumptions.push('Unspecified units interpreted as millimetres.');
 }else if(shape==='cuboid'){
  m2=desc.match(new RegExp('^'+len+'\\s*(?:x|×|by)\\s*'+len+'\\s*(?:x|×|by)\\s*'+len+'$','i'));
  if(m2){const u=m2[6]||m2[4]||m2[2]||'mm';p={x:scale(m2[1],m2[2]||u),y:scale(m2[3],m2[4]||u),z:scale(m2[5],m2[6]||u)};if(!m2[2]&&!m2[4]&&!m2[6])assumptions.push('Unspecified units interpreted as millimetres.')}
 }else if(shape==='cylinder'||shape==='cone'||shape==='tube'){
  // Read named dimensions in any order; every character outside names, separators and units must be consumed.
  const field=new RegExp('(outer diameter|inner diameter|wall thickness|radius|diameter|height|length)\\s*(?:of\\s+|is\\s+|=\\s*)?'+len,'gi');
  let rest=desc.replace(field,(_,key,n,u)=>{const k=key.toLowerCase();if(Object.hasOwn(p,k))p.conflict=true;p[k]=scale(n,u);if(!u&&!assumptions.length)assumptions.push('Unspecified units interpreted as millimetres.');return ' '}).replace(/\b(?:and|with)\b/g,'').replace(/[,;\s]+/g,'');
  if(rest||p.conflict)p={};
  else if(shape==='tube'){
   const o=p['outer diameter'],i=p['inner diameter']??(o!=null&&p['wall thickness']!=null?o-2*p['wall thickness']:undefined),h=p.height??p.length;
   if(o!=null&&i!=null&&h!=null&&Object.keys(p).every(k=>['outer diameter','inner diameter','wall thickness','height','length'].includes(k))&&!(p.height!=null&&p.length!=null)&&!(p['inner diameter']!=null&&p['wall thickness']!=null))p={outer:o,inner:i,h};else p={};
  }else{
   const r=p.radius??(p.diameter!=null?p.diameter/2:undefined),h=p.height??p.length;
   if(r!=null&&h!=null&&Object.keys(p).every(k=>['radius','diameter','height','length'].includes(k))&&!(p.radius!=null&&p.diameter!=null)&&!(p.height!=null&&p.length!=null))p={r,h};else p={};
  }
 }
 if(!Object.keys(p).length)return semReply('missing','Specify '+({cuboid:'three dimensions (e.g. 50 x 30 x 20 mm)',cylinder:'diameter or radius and height',cone:'base diameter or radius and height',tube:'outer diameter, inner diameter and height'}[shape]||'the required dimensions')+'.');
 if(!defaults[shape]||Object.keys(p).length!==Object.keys(defaults[shape]).length||Object.values(p).some(v=>!Number.isFinite(v)||v<=0||v>1e6))return semReply('invalid','All dimensions must be positive finite lengths up to 1,000,000 mm.');
 if(shape==='tube'&&p.inner>=p.outer)return semReply('invalid','The inner diameter must be smaller than the outer diameter.');
 let code,volume,steps;
 switch(shape){
  case 'cube':code='cube('+p.size+');';volume=p.size**3;steps=['Sketch a square.','Extrude to the same side length.'];break;
  case 'cuboid':code='cube(['+[p.x,p.y,p.z].join(', ')+']);';volume=p.x*p.y*p.z;steps=['Sketch a rectangle.','Extrude to the specified height.'];break;
  case 'sphere':code='sphere(r='+p.r+', $fn=64);';volume=4*Math.PI*p.r**3/3;steps=['Define a sphere from radius.','Tessellate the surface.'];break;
  case 'cylinder':code='cylinder(r='+p.r+', h='+p.h+', $fn=64);';volume=Math.PI*p.r*p.r*p.h;steps=['Sketch a circle.','Extrude to height.'];break;
  case 'cone':code='cylinder(r1='+p.r+', r2=0, h='+p.h+', $fn=64);';volume=Math.PI*p.r*p.r*p.h/3;steps=['Sketch a base circle.','Loft to an apex.'];break;
  case 'tube':code='difference() {\n  cylinder(d='+p.outer+', h='+p.h+', $fn=64);\n  translate([0,0,-0.01]) cylinder(d='+p.inner+', h='+(p.h+.02)+', $fn=64);\n}';volume=Math.PI*(p.outer*p.outer-p.inner*p.inner)*p.h/4;steps=['Create concentric profiles.','Extrude and subtract the inner cylinder.'];break;
 }
 const label=shape==='tube'?'Hollow cylinder':shape[0].toUpperCase()+shape.slice(1);
 const plan={format:'openscad',kind:shape,units:'mm',params:p,steps,code};
 return semReply('solved',label+' generated. Ideal volume: '+Number(volume.toPrecision(8))+' mm³. '+assumptions.join(' ')+'\n\nOpenSCAD:\n'+code,[{id:'lang_bind',msg:'Bind dimensions in millimetres.'},{id:'inf_goal',msg:'Select '+shape+' primitive.'},...steps.map(msg=>({id:'inf_forward',msg})),{id:'val_domain',msg:'Validate geometry dimensions.'}],{result:{v:volume,u:'mm³',source:'geo_box'}},assumptions,{plan});
}
function cadTriangles(plan){
 if(!plan?.params)return [];
 const p=plan.params,T=[],N=64,tri=(a,b,c)=>T.push([a,b,c]),quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d)};
 const ring=(r,z)=>Array.from({length:N},(_,i)=>[r*Math.cos(i*2*Math.PI/N),r*Math.sin(i*2*Math.PI/N),z]);
 if(plan.kind==='cube'||plan.kind==='cuboid'){
  const [x,y,z]=plan.kind==='cube'?[p.size,p.size,p.size]:[p.x,p.y,p.z];
  const v=[[0,0,0],[x,0,0],[x,y,0],[0,y,0],[0,0,z],[x,0,z],[x,y,z],[0,y,z]];
  for(const f of [[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])quad(...f.map(i=>v[i]));
 }else if(plan.kind==='cylinder'||plan.kind==='tube'||plan.kind==='cone'){
  const hollow=plan.kind==='tube',cone=plan.kind==='cone',r=hollow?p.outer/2:p.r,h=p.h,lo=ring(r,0),hi=ring(r,h),il=hollow?ring(p.inner/2,0):null,ih=hollow?ring(p.inner/2,h):null;
  for(let i=0;i<N;i++){const j=(i+1)%N;
   if(cone){tri(lo[i],lo[j],[0,0,h]);tri([0,0,0],lo[j],lo[i]);continue}
   quad(lo[i],lo[j],hi[j],hi[i]);
   if(hollow){quad(il[j],il[i],ih[i],ih[j]);quad(lo[i],il[i],il[j],lo[j]);quad(hi[i],hi[j],ih[j],ih[i])}
   else {tri([0,0,0],lo[j],lo[i]);tri([0,0,h],hi[i],hi[j])}
  }
 }else if(plan.kind==='sphere'){
  const rings=[],L=32,r=p.r; for(let i=1;i<L;i++){const a=-Math.PI/2+i*Math.PI/L;rings.push(ring(r*Math.cos(a),r*Math.sin(a)))}
  for(let i=0;i<N;i++){const j=(i+1)%N;tri([0,0,-r],rings[0][j],rings[0][i]);for(let k=0;k<rings.length-1;k++)quad(rings[k][i],rings[k][j],rings[k+1][j],rings[k+1][i]);tri(rings.at(-1)[i],rings.at(-1)[j],[0,0,r])}
 }
 return T
}
function cadNormal(t){
 const [a,b,c]=t,u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n);
 return l?n.map(x=>x/l):[0,0,0]
}
function cadSTL(triangles){
 const b=new ArrayBuffer(84+triangles.length*50),v=new DataView(b);v.setUint32(80,triangles.length,true);
 triangles.forEach((t,i)=>{const a=[...cadNormal(t),...t.flat()];a.forEach((n,j)=>v.setFloat32(84+i*50+j*4,n,true))});return b
}
