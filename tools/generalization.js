// Reusable exponential-change reasoning and constrained plate feature planner.
function growthNumber(s){
 const words={zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,twenty:20,thirty:30,forty:40,fifty:50,hundred:100};
 return Object.hasOwn(words,s.toLowerCase())?words[s.toLowerCase()]:Number(s)
}
function growthQuery(input){
 const q=cleanUtterance(input),n='(\\d+(?:\\.\\d+)?|zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|thirty|forty|fifty|hundred)';
 const u='(seconds?|minutes?|hours?|days?|weeks?|months?|years?)',rx=new RegExp('^(?:if |given that )?(?:a |an |the )?([a-z][a-z ]*?) (doubles|triples|quadruples|halves) every '+n+' '+u+',?\\s*(?:then )?(?:how long (?:will it take|does it take|until|before)(?:\\s+(?:for it )?to)? (?:become|reach|grow to|fall to|be) '+n+' (?:times (?:larger|as large|its original size|the original size|the original amount|larger than its original size)|fold)(?: (?:in size|its initial size))?)$','i');
 let m=q.match(rx);
 if(!m)return null;
 const factor=({doubles:2,triples:3,quadruples:4,halves:.5})[m[2].toLowerCase()],period=growthNumber(m[3]),unit=m[4],target=growthNumber(m[5]);
 if(!(period>0&&target>0)||!Number.isFinite(period*target))return semReply('invalid','Growth interval and target multiplier must be positive.');
 const cycles=Math.log(target)/Math.log(factor),time=period*cycles;
 if(!Number.isFinite(time)||time<0)return semReply('invalid','The requested multiplier is not reachable in forward time under the stated model.');
 const plural=unit.replace(/s$/,'')+(Math.abs(time-1)<1e-9?'':'s'),show=Number(time.toPrecision(10));
 return semReply('solved',show+' '+plural+'. The multiplier is '+factor+' each '+period+' '+unit+'. Solve '+factor+'^(t/'+period+') = '+target+', giving t = '+period+' × log('+target+') / log('+factor+').'+(/times larger/i.test(q)?' Interpreting “times larger” as a multiple of the original size.':''),[{id:'lang_bind',msg:'Bind growth multiplier, period and requested ratio.'},{id:'math_expr',msg:'Exponential change: final/initial = factor^(time/period).'}, {id:'math_inverse',msg:'Invert the exponential relation using logarithms.'},{id:'val_model',msg:'Assume the given repeating proportional change continues.'}],{result:{v:time,u:plural,source:'math_inverse'}},['Constant proportional growth or decay.'])
}
function plateRequest(input){
 let q=cleanUtterance(input).replace(/^(?:can|could|would) you\s+/i,'').replace(/^(?:please )?/i,'');
 let m=q.match(/^(?:generate|create|make|build|model|design|draw)(?: me)?\s+(?:a |an |the )?(?:(?:3d|cad) model of (?:a |an |the )?)?(?:rectangular )?plate\b(?:\s+(.*))?$/i);
 if(!m)return null;
 const text=(m[1]||'').replace(/\bmillimet(?:er|re)s?\b/gi,'mm').replace(/\bcentimet(?:er|re)s?\b/gi,'cm').trim();
 const n='(\\d+(?:\\.\\d+)?)',u='(mm|cm|m)?',d=n+'\\s*'+u,sep='\\s*(?:x|×|by)\\s*',mm=(a,b)=>+a*({mm:1,cm:10,m:1000}[b||'mm']);
 // Every clause must match supported grammar; unsupported features are not silently ignored.
 const dimensions=new RegExp('^(?:measuring |with dimensions (?:of )?|dimensions (?:of )?)?'+d+sep+d+sep+d+'(?:\\s+with\\s+(.+))?$','i');
 const dm=text.match(dimensions);
 if(!dm)return semReply('missing','Specify the plate length × width × thickness, for example 100 x 60 x 10 mm, and any supported corner-hole pattern.');
 const shared=dm[6]||dm[4]||dm[2]||'mm',p={x:mm(dm[1],dm[2]||shared),y:mm(dm[3],dm[4]||shared),z:mm(dm[5],dm[6]||shared)};
 if(Object.values(p).some(x=>!(x>0&&x<=1e6)))return semReply('invalid','All plate dimensions must be positive and finite.');
 let kind='cuboid',volume=p.x*p.y*p.z,steps=['Sketch the rectangular plate.','Extrude to thickness.'],code='cube(['+[p.x,p.y,p.z].join(', ')+']);';
 if(dm[7]){
  const h=dm[7].match(new RegExp('^(?:four|4) '+d+'(?: diameter)? holes(?:,?\\s+(?:each )?(?:positioned|located|centred|centered|set))? '+d+' from (?:its |their |the )?(?:nearest )?(?:two |2 )?edges$','i'));
  if(!h)return semReply('unsupported','This plate feature is not supported yet. Use four equal-diameter round through-holes, each at the same inset from its two nearest edges.');
  p.d=mm(h[1],h[2]||shared);p.inset=mm(h[3],h[4]||shared);const r=p.d/2;
  if(!(r>0&&p.inset>r&&p.x/2-p.inset>r&&p.y/2-p.inset>r))return semReply('invalid','The holes must stay inside the plate and not intersect each other.');
  kind='corner-plate';volume-=4*Math.PI*r*r*p.z;
  steps.push('Locate the four centres from the nearest two edges.','Subtract four coaxial through-holes.');
  code='difference() {\n  cube(['+[p.x,p.y,p.z].join(', ')+']);\n  for (x=['+[p.inset,p.x-p.inset].join(',')+']) for (y=['+[p.inset,p.y-p.inset].join(',')+'])\n    translate([x,y,-0.01]) cylinder(d='+p.d+', h='+(p.z+.02)+', $fn=64);\n}';
 }
 const plan={format:'openscad',kind,units:'mm',params:p,steps,code};
 return semReply('solved','Rectangular plate generated. Ideal volume: '+Number(volume.toPrecision(8))+' mm³.\n\nOpenSCAD:\n'+code,[{id:'lang_bind',msg:'Bind all dimensions; preserve hole diameter and inset.'},...steps.map(msg=>({id:'inf_forward',msg})),{id:'val_domain',msg:'Validate hole clearance and dimensional constraints.'}],{result:{v:volume,u:'mm³',source:'geo_box'}},[],{plan})
}
// Four identical symmetric corner hole cells tile the full plate without intersecting surfaces.
function plateTriangles(plan){
 const {x,y,z,d,inset}=plan.params,T=[],r=d/2,eps=1e-9,tri=(a,b,c)=>T.push([a,b,c]),quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d)};
 const cells=[[0,x/2,0,y/2,inset,inset],[x/2,x,0,y/2,x-inset,inset],[0,x/2,y/2,y,inset,y-inset],[x/2,x,y/2,y,x-inset,y-inset]];
 for(const [x0,x1,y0,y1,cx,cy] of cells){
  const ang=[...Array.from({length:64},(_,i)=>2*Math.PI*i/64),...[ [x0,y0],[x0,y1],[x1,y0],[x1,y1] ].map(([a,b])=>(Math.atan2(b-cy,a-cx)+2*Math.PI)%(2*Math.PI))].sort((a,b)=>a-b).filter((a,i,A)=>i===0||a-A[i-1]>eps);
  const inner=[],outer=[];
  for(const a of ang){const vx=Math.cos(a),vy=Math.sin(a),tx=vx>eps?(x1-cx)/vx:vx<-eps?(x0-cx)/vx:Infinity,ty=vy>eps?(y1-cy)/vy:vy<-eps?(y0-cy)/vy:Infinity,t=Math.min(tx,ty);inner.push([cx+r*vx,cy+r*vy]);outer.push([cx+t*vx,cy+t*vy])}
  const at=(v,h)=>[v[0],v[1],h],onOuter=(a,b)=>[[0,x],[1,y]].some(([i,max])=>(Math.abs(a[i])<eps&&Math.abs(b[i])<eps)||(Math.abs(a[i]-max)<eps&&Math.abs(b[i]-max)<eps));
  for(let i=0;i<ang.length;i++){const j=(i+1)%ang.length,a=outer[i],b=outer[j],c=inner[j],d=inner[i];
   quad(at(a,z),at(b,z),at(c,z),at(d,z));quad(at(a,0),at(d,0),at(c,0),at(b,0));
   quad(at(c,0),at(d,0),at(d,z),at(c,z));if(onOuter(a,b))quad(at(a,0),at(b,0),at(b,z),at(a,z));
  }
 }
 return T
}
