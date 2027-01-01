// v0.26: typed semantic retrieval, provenance-backed inverse edges and guarded inference.
// Derived indexes hold pointers, never new factual claims.
const semanticCache=new Map(),semanticPending=new Map();
const SEM_STOP=new Set('a an the of to for in on at from by with as is are was were be been being that which who what where when why how do does did can could would should it its they their this these those and or but not have has had such using used process type form kind system thing name called'.split(' '));
function semanticWords(s){return atlasKey(s).split(' ').filter(w=>w.length>2&&!SEM_STOP.has(w))}
function semanticForms(s){
 const k=atlasSubject(s);if(!k)return [];
 const a=[k]; // Keep exact identity first. Morphological forms are fallbacks, never broad fuzzy replacements.
 if(k.endsWith('ies'))a.push(k.slice(0,-3)+'y');
 if(/(?:ches|shes|xes|sses)$/.test(k))a.push(k.slice(0,-2));
 if(k.endsWith('s')&&!/(?:ss|us|is)$/.test(k))a.push(k.slice(0,-1));
 return [...new Set(a)]
}
async function semanticIndex(kind,key){
 const part=kind+'-'+atlasShard(key);
 if(!semanticCache.has(part)){
  if(!semanticPending.has(part))semanticPending.set(part,(async()=>{try{const r=await fetch('knowledge/semantic/'+part+'.json');if(!r.ok)return null;const d=await r.json();semanticCache.set(part,d);if(semanticCache.size>12)semanticCache.delete(semanticCache.keys().next().value);return d}catch{return null}finally{semanticPending.delete(part)}})());
  const d=await semanticPending.get(part);return d&&Object.hasOwn(d,key)?d[key]:null;
 }
 const d=semanticCache.get(part);return Object.hasOwn(d,key)?d[key]:null
}
async function semanticEntity(subject){
 for(const key of semanticForms(subject)){
  const rows=await atlasRecords(key);if(rows.length)return {key,rows};
 }return null
}
function semReply(status,message,trace=[],facts={},assumptions=[],extra={}){
 return {status,message,trace:[{id:'lang_intent',msg:'Interpret a typed request; preserve its constraints.'},...trace],facts,assumptions,...extra}
}
function semEvidence(r){return {id:'kn_fact',msg:r.s+' — '+r.p+' → '+r.o+' · '+r.source+(r.evidence?' · '+r.evidence:'')}}
function semanticIntent(input){
 const q=cleanUtterance(input);
 let m;
 if((m=q.match(/^(?:what|which) element (?:has|uses|is represented by) (?:the )?(?:chemical )?symbol ([A-Z][a-z]?)$/i)))return {kind:'elementSymbol',symbol:m[1]};
 if((m=q.match(/^(?:list|name|give me|show me|what are) (?:all |the )?(?:(\d+) )?(?:types|kinds|categories|subtypes|classes|varieties) of (.+)$/i)))return {kind:'inverse',predicate:['is a','broader concept'],subject:m[2],limit:m[1]?Math.min(50,+m[1]):25};
 if((m=q.match(/^(?:list|name|give me|show me|what are) (?:all |the )?(?:(\d+) )?(?:parts|components) of (.+)$/i)))return {kind:'inverse',predicate:['part of'],subject:m[2],limit:m[1]?Math.min(50,+m[1]):25};
 if((m=q.match(/^(?:who|which people) (?:was|were|are) born in (.+)$/i)))return {kind:'inverse',predicate:['birthplace','birth country'],subject:m[1],limit:25};
 if((m=q.match(/^is (?:a |an |the )?(.+?) (?:a|an) (?:kind|type|subtype|form|class) of (?:a |an |the )?(.+)$/i)))return {kind:'isa',subject:m[1],object:m[2]};
 if((m=q.match(/^(?:what is|what are) (?:the )?difference(?:s)? between (.+?) (?:and|versus|vs\.?) (.+)$/i)))return {kind:'compare',subject:m[1],object:m[2]};
 if((m=q.match(/^compare (.+?) (?:and|with|versus|vs\.?) (.+)$/i)))return {kind:'compare',subject:m[1],object:m[2]};
 if((m=q.match(/^(?:what does|what do) (.+?) do$/i)))return {kind:'role',subject:m[1]};
 if((m=q.match(/^(?:what is|what are) (?:the )?(?:main |primary )?(?:role|function|purpose|use) of (.+)$/i)))return {kind:'role',subject:m[1]};
 if((m=q.match(/^what (?:is|are) (?:the )?(?:process|phenomenon|concept|property|term) (?:called )?(?:that |by which |where |when )(.+)$/i)))return {kind:'identify',description:m[1]};
 if((m=q.match(/^what (?:do (?:you|we) call|is the name for|is the term for) (.+)$/i)))return {kind:'identify',description:m[1]};
 if((m=q.match(/^(?:what is|what are|define|explain) (.+)$/i))&&!/\b(?:except|excluding|without|not|versus|between|how|why|when|where|which)\b/i.test(m[1])&&!/\d/.test(m[1]))return {kind:'definition',subject:m[1]};
 return null
}
async function semanticReverse(intent){
 let refs=[];
 for(const k of semanticForms(intent.subject)){
  let r=await semanticIndex('reverse',k);if(r){refs=r.filter(x=>intent.predicate.includes(x[1]));if(refs.length)break}
 }
 if(!refs.length)return null;
 let rows=[],seen=new Set();
 for(const [s,p,o,source,id] of refs){
  if(seen.has(s+'|'+id))continue;seen.add(s+'|'+id);
  rows.push({s,p,o,source,evidence:id});if(rows.length>=intent.limit)break;
 }
 // These pointers were authenticated from the source records at compile time.
 const names=rows.map(r=>r.s);
 return semReply('explanation','Recorded '+(intent.predicate.includes('part of')?'parts of ':intent.predicate.includes('birthplace')?'people born in ':'subtypes of ')+intent.subject+' (showing '+names.length+' of '+new Set(refs.map(r=>r[0]+'|'+r[4])).size+' indexed matches):\n'+names.map((n,i)=>(i+1)+'. '+n).join('\n')+'\nThis is a source-backed list, not a claim of exhaustiveness.',[{id:'inf_search',msg:'Reverse lookup by exact object and typed predicate.'},...rows.slice(0,20).map(semEvidence)])
}
async function semanticIsA(intent){
 const targets=new Set(semanticForms(intent.object)),starts=semanticForms(intent.subject),queue=starts.map(k=>({k,path:[],seen:new Set([k])}));
 let budget=48;
 while(queue.length&&budget-->0){
  const {k,path,seen}=queue.shift();if(path.length>=4)continue;
  const edges=(await atlasRecords(k)).filter(r=>r.p==='is a'||r.p==='broader concept');
  const identities=new Set(edges.map(r=>r.identity));if(identities.size>1)continue;
  for(const e of edges.slice(0,20)){
   const key=atlasSubject(e.o);if(seen.has(key))continue;
   const p=[...path,e];
   if(targets.has(key)){
    const exact=p.every(x=>x.p==='is a');
    return semReply(exact?'explanation':'partial',(exact?'Yes. Recorded classification: ':'A broader thesaurus connection is recorded, not a strict taxonomic proof: ')+p.map(x=>x.s+' → '+x.o).join('; ')+'.',p.map(semEvidence))
   }
   queue.push({k:key,path:p,seen:new Set([...seen,key])});
  }
 }
 return null // Absence of a proof is not proof of a negative.
}
function semDefinitions(rows){
 const scientific=atlasPreferred(rows).filter(r=>['definition','scope note'].includes(r.p));
 if(scientific.length){const identities=new Set(scientific.map(r=>r.identity));return identities.size===1?scientific:[]}
 return rows.filter(r=>r.source==='Wordset / WordNet'&&r.p==='definition');
}
async function semanticIdentify(intent){
 const words=[...new Set(semanticWords(intent.description))].slice(0,12);if(words.length<3)return null;
 const scores=new Map();
 for(const word of words){
  const hits=await semanticIndex('terms',word);if(!hits||hits.length>240)continue;
  for(const k of hits)scores.set(k,(scores.get(k)||0)+1);
 }
 const top=[...scores].filter(([,n])=>n>=Math.max(3,Math.ceil(words.length*.65))).sort((a,b)=>b[1]-a[1]).slice(0,5);
 if(!top.length)return null;
 let choices=[];
 for(const [key,n] of top){
  const rows=await atlasRecords(key);
  for(const r of semDefinitions(rows)){
   if(r.source==='Wordset / WordNet')continue;
   const tokens=new Set(semanticWords(r.o+' '+r.s)),hits=words.filter(w=>tokens.has(w)).length;
   if(hits>=Math.max(3,Math.ceil(words.length*.65)))choices.push({r,hits})
  }
 }
 choices.sort((a,b)=>b.hits-a.hits);
 if(!choices.length)return null;
 const best=choices[0],exact=atlasKey(best.r.o)===atlasKey(intent.description);
 const r=best.r;
 if(!exact)return semReply('partial','Possible matching concept: '+r.s+' — '+r.o+'\nThe wording does not establish an exact identification.',[semEvidence(r)]);
 return semReply('explanation',r.s+' — '+r.o,[semEvidence(r)])
}
// Structured mathematical rules. Evaluation never executes user-supplied code.
const semanticNumericRules=[
 {id:'math_expr',label:'Square root',match:/^(?:what is|calculate|find|compute)?\s*(?:the )?(?:square root of|sqrt\s*\(?)\s*(-?\d+(?:\.\d+)?)\s*\)?$/i,bindings:m=>({n:+m[1]}),valid:v=>v.n>=0,evaluate:v=>Math.sqrt(v.n),formula:'r × r = n, r ≥ 0',units:''},
 {id:'math_expr',label:'Factorial',match:/^(?:what is|calculate|compute|find)?\s*(?:the )?(?:factorial of\s*(-?\d+)|(-?\d+)\s*(?:factorial|!))$/i,bindings:m=>({n:Number(m[1]??m[2])}),valid:v=>Number.isInteger(v.n)&&v.n>=0&&v.n<=170,evaluate:v=>{let x=1;for(let i=2;i<=v.n;i++)x*=i;return x},formula:'n! = product of integers 1 through n; 0! = 1',units:''},
 {id:'math_expr',label:'Percentage',match:/^(?:what is|calculate|find|compute)\s+(-?\d+(?:\.\d+)?)\s*(?:percent|%) of (-?\d+(?:\.\d+)?)$/i,bindings:m=>({rate:+m[1],base:+m[2]}),valid:()=>true,evaluate:v=>v.base*v.rate/100,formula:'result = base × rate / 100',units:''},
 {id:'math_expr',label:'Percentage change',match:/^(?:what is|calculate|find|compute)\s+(-?\d+(?:\.\d+)?)\s+(?:increased|decreased|reduced) by (-?\d+(?:\.\d+)?)\s*(?:percent|%)$/i,bindings:m=>({base:+m[1],rate:+m[2],direction:/increased/i.test(m[0])?1:-1}),valid:()=>true,evaluate:v=>v.base*(1+v.direction*v.rate/100),formula:'result = base × (1 ± rate / 100)',units:''},
 {id:'math_expr',label:'Price after discount',match:/^(?:a|an|the) .+? costs (\d+(?:\.\d+)?) (dollars?|euros?|pounds?) and (?:is discounted|is reduced|goes down) by (\d+(?:\.\d+)?)\s*(?:percent|%)\.?\s*(?:how much does it cost now|what is the (?:new|sale|final) price)$/i,bindings:m=>({base:+m[1],rate:+m[3],currency:m[2]}),valid:v=>v.base>=0&&v.rate>=0&&v.rate<=100,evaluate:v=>v.base*(1-v.rate/100),formula:'price = original × (1 − discount / 100)',units:v=>v.currency},
 {id:'math_expr',label:'Independent fair coin tosses',match:/^(?:what is the probability of (?:getting|flipping|tossing) )?(one|two|three|four|five|six|\d+) (heads|tails) in (one|two|three|four|five|six|\d+) (?:independent )?fair coin tosses$/i,bindings:m=>{const n=x=>({one:1,two:2,three:3,four:4,five:5,six:6}[x.toLowerCase()]??+x);return {k:n(m[1]),n:n(m[3])}},valid:v=>v.k>=0&&v.k<=v.n&&v.n<=100,evaluate:v=>{let c=1;for(let i=1;i<=v.k;i++)c*=((v.n-i+1)/i);return c*0.5**v.n*100},formula:'P(K = k) = choose(n,k) × (1/2)^n',units:'%'}
];
function semanticNumeric(input){
 let q=input.trim().replace(/[?.]+$/,'').replace(/[−]/g,'-').replace(/\s+/g,' ');
 for(const rule of semanticNumericRules){
  const m=q.match(rule.match);if(!m)continue;
  const vars=rule.bindings(m);
  if(!rule.valid(vars))return semReply('invalid','The input is outside the domain of '+rule.label.toLowerCase()+'.',[{id:'val_domain',msg:rule.formula}]);
  const value=rule.evaluate(vars);if(!Number.isFinite(value))return semReply('invalid','The calculation is not finite.');
  const units=typeof rule.units==='function'?rule.units(vars):rule.units,display=Number(value.toPrecision(12));
  return semReply('solved',rule.label+' = '+display+(units?' '+units:'')+'.',[{id:'lang_bind',msg:'Extract typed numeric variables: '+JSON.stringify(vars)},{id:rule.id,msg:rule.formula},{id:'math_eval',msg:'Evaluate the validated expression.'}],{result:{v:value,u:units,source:rule.id}});
 }
 return null
}
function semanticPhysical(input){
 const q=cleanUtterance(input),m=q.match(/^(?:what happens to (?:the )?pressure of (?:an? |the )?ideal gas (?:at constant temperature )?when (?:its |the )?volume (halves|doubles|triples|is halved|is doubled|is tripled)(?: at constant temperature)?|(?:if|when) (?:the )?volume of (?:an? |the )?ideal gas (halves|doubles|triples|is halved|is doubled|is tripled) at constant temperature,? what happens to (?:its |the )?pressure)$/i);
 if(m&&/constant temperature/i.test(q)){
  const ratio=/halv/i.test(m[1]||m[2])?.5:/doubl/i.test(m[1]||m[2])?2:3;
  return semReply('solved','The pressure '+(ratio===.5?'doubles':ratio===2?'halves':'becomes one-third of its original value')+'. P₁V₁ = P₂V₂, so P₂/P₁ = '+Number((1/ratio).toPrecision(8))+'.',[{id:'gas',msg:'Ideal gas law PV = nRT.'},{id:'val_model',msg:'Assume fixed amount of gas and stated constant temperature.'},{id:'math_inverse',msg:'Pressure is inversely proportional to volume.'}],{},['Fixed amount of gas. Ideal gas approximation.']);
 }
 // Recognise a target in a natural-language clause, with all quantities still present.
 const t=q.match(/^(.*)[.?,;]\s*(?:what|how much|how many)\s+(?:is (?:the )?|does (?:it |the )?)?(current|voltage|resistance|power|density|speed|distance|energy|momentum|force|volume)\b(?:\s+(?:flows|flow|is produced|does it have|is there|is required|is needed|will flow))?$/i);
 if(t&&/\d/.test(t[1])&&!/\b(?:not|without|except|ac|alternating|friction|losses|efficiency|temperature|unsafe)\b/i.test(t[1])){
  const target=t[2].toLowerCase(),context=t[1],hasCircuit=/\b(?:resistor|resistance|circuit|supply|battery|ohms?)\b/i.test(context);
  if(['current','voltage','resistance'].includes(target)&&!hasCircuit)return null;
  const r=engineeringQuery('Calculate '+target+' using '+context);
  if(r&&r.status==='solved'){r.trace.unshift({id:'lang_intent',msg:'Resolve the requested physical quantity from a separate problem clause.'});return r}
 }
 return null
}
// Decompose a tightly specified geometric goal into dimensioned sketch and solid operations.
// This is an executable OpenSCAD program for the supported primitives, not structural design.
function semanticCAD(input){
 const q=cleanUtterance(input),ask=q.match(/^(?:create|generate|model|design|build) (?:a |an |the )?(.+)$/i);
 const volume=q.match(/^(?:what is|calculate|find|compute) (?:the )?volume of (?:a |an |the )?(.+)$/i);
 if(!ask&&!volume)return null;
 const shape=(ask||volume)[1],d='(\\d+(?:\\.\\d+)?)\\s*(mm|cm|m)\\b',sep='\\s*(?:by|x|×)\\s*';
 let m,kind,params,program,amount,steps;
 const mm=(n,u)=>+n*({mm:1,cm:10,m:1000}[u.toLowerCase()]);
 if((m=shape.match(new RegExp('^(?:rectangular )?(?:block|cuboid|box) (?:with (?:sides |dimensions |dimensions of )?|measuring )?'+d+sep+d+sep+d+'$','i')))){
  kind='cuboid';params=m.slice(1).filter((_,i)=>i%2===0).map((n,i)=>mm(n,m[2+i*2]));
  amount=params.reduce((a,b)=>a*b,1);program='cube(['+params.join(', ')+']);';steps=['Create rectangle from length and width.','Extrude rectangle along height.'];
 }else if((m=shape.match(new RegExp('^cube (?:with (?:side(?: length)? of |sides of )?|measuring )?'+d+'(?: on each side| on every side)?$','i')))){
  kind='cube';const side=mm(m[1],m[2]);params=[side];amount=side**3;program='cube('+side+');';steps=['Create square with specified side.','Extrude square by the same side length.'];
 }else if((m=shape.match(new RegExp('^(?:solid )?cylinder (?:with )?radius '+d+' (?:and )?height '+d+'$','i')))){
  kind='cylinder';const r=mm(m[1],m[2]),h=mm(m[3],m[4]);params=[r,h];amount=Math.PI*r*r*h;program='cylinder(r='+r+', h='+h+', $fn=100);';steps=['Sketch circle of stated radius.','Extrude circle by height.'];
 }else if((m=shape.match(new RegExp('^(?:hollow cylinder|tube) (?:with )?outer diameter '+d+' (?:and )?inner diameter '+d+' (?:and )?height '+d+'$','i')))){
  kind='hollow cylinder';const outer=mm(m[1],m[2]),inner=mm(m[3],m[4]),h=mm(m[5],m[6]);if(inner>=outer)return semReply('invalid','The inner diameter must be smaller than the outer diameter.');
  params=[outer,inner,h];amount=Math.PI*(outer*outer-inner*inner)/4*h;program='difference() {\n  cylinder(d='+outer+', h='+h+', $fn=100);\n  translate([0, 0, -0.01]) cylinder(d='+inner+', h='+(h+0.02)+', $fn=100);\n}';steps=['Sketch concentric circles.','Extrude the outer profile.','Subtract the inner cylinder using Boolean difference.'];
 }else return null;
 if(params.some(x=>!Number.isFinite(x)||x<=0||x>1e9)||!Number.isFinite(amount))return semReply('invalid','All dimensions must be finite positive lengths within the model range.');
 const result=Number(amount.toPrecision(10));const trace=[{id:'lang_bind',msg:'Bind each explicit dimension and convert to millimetres.'},{id:'inf_goal',msg:'Resolve '+kind+' as a dimensional solid.'},...steps.map(msg=>({id:'inf_forward',msg})),{id:'val_domain',msg:'Verify positive dimensions and finite volume.'}];
 return semReply('solved',volume?'Volume = '+result+' mm³.':'OpenSCAD plan (millimetres):\n'+steps.map((x,i)=>(i+1)+'. '+x).join('\n')+'\n\n'+program+'\n\nVolume (ideal geometry): '+result+' mm³.',trace,{result:{v:amount,u:'mm³',source:'geo_box'}},[],{plan:{format:'openscad',kind,units:'mm',steps,code:program}});
}
async function semanticQuery(input){
 const num=semanticNumeric(input)||semanticPhysical(input)||semanticCAD(input);if(num)return num;
 const intent=semanticIntent(input);if(!intent)return null;
 if(intent.kind==='elementSymbol'){
  const hits=elementRows.filter(r=>r[1].toLowerCase()===intent.symbol.toLowerCase());
  return hits.length===1?semReply('explanation',hits[0][0]+'.',[{id:'chem_symbol',msg:'Reverse lookup in the periodic table: '+hits[0][1]+' → '+hits[0][0]}]):null
 }
 if(intent.kind==='inverse')return semanticReverse(intent);
 if(intent.kind==='isa')return semanticIsA(intent);
 if(intent.kind==='identify')return semanticIdentify(intent);
 const a=await semanticEntity(intent.subject);if(!a)return null;
 if(intent.kind==='role'){
  const rows=atlasPreferred(a.rows),r=rows.find(r=>r.p==='application')||rows.find(r=>r.p==='mechanism');
  if(r&&new Set(rows.map(r=>r.identity)).size===1)return semReply('explanation',r.s+': '+r.o,[semEvidence(r)],{},[],{topic:{kind:'atlas',subject:a.key}});
  return null
 }
 if(intent.kind==='compare'){
  const b=await semanticEntity(intent.object);if(!b)return null;
  const left=semDefinitions(a.rows),right=semDefinitions(b.rows);if(!left.length||!right.length||left.length>3||right.length>3)return null;
  return semReply(left.length===1&&right.length===1?'explanation':'partial',left[0].s+': '+left.map(r=>r.o).join('; ')+'\n'+right[0].s+': '+right.map(r=>r.o).join('; ')+(left.length>1||right.length>1?'\nMultiple recorded senses; specify the intended meaning.':''),[...left,...right].map(semEvidence))
 }
 if(intent.kind==='definition'){
  const defs=semDefinitions(a.rows);if(!defs.length)return null;
  return semReply('explanation',defs[0].s+':\n'+defs.slice(0,8).map((r,i)=>(i+1)+'. '+(r.condition?'('+r.condition+') ':'')+r.o).join('\n'),defs.slice(0,8).map(semEvidence),{},[],{topic:{kind:'atlas',subject:a.key}})
 }
 return null
}
