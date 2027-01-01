// Offline explanatory retrieval. Source passages are evidence, not inferred causal rules.
const explStop=new Set('a an the of to for in on at from by with as is are was were be been being that which who what where when why how do does did can could would should it its they their this these those and or but not have has had such using used process type form kind system thing name called about also more most very some many may one two three other there here after before between into over under through than then during each both all only same different new such any if so when because due effect cause result make making work works explain describe tell list give meaning mean definition difference compare actually'.split(' '));
const explRisk=/\b(?:massacre|mass shootings?|school shootings?|terrorist attacks?|terrorism|suicide|self.harm|starvation|anorexia|bulimia|calorie deficit|weight.loss diet|crash diet|overdose|dosage|prescription|firearms?|ammunition|bombings?|bomb making|explosives?|genocide|rape|sexual assault|homicide|murder|assassination|weaponry|weapon|pornograph\w*|song lyrics|lyrics to|recipe for poison|toxic gas|drug synthesis)\b/i;
const explCause=/\b(?:because|due to|caused by|causes?|results? in|leads? to|therefore|as a result|so that|in order to|allows?|enables?|helps?|prevents?|responsible for|depends? on|works by|through the process of|used to|used for|converts?|produces?|formed by|made of|made up of|consists? of|reacts? with|makes?)\b/i;
const explProc=/\b(?:first|next|then|step|procedure|method|technique|by using|by adding|by moving|by reducing|by increasing|is done by|are done by)\b/i;
function explStem(w){
 if(['divided','division','divide','divides','splitting','splits','split'].includes(w))return 'divide';
 if(['rotates','rotating','rotation','rotated','rotate'].includes(w))return 'rotate';
 if(['produces','produced','producing','production'].includes(w))return 'produce';
 if(['changes','changed','changing'].includes(w))return 'change';
 if(['colour','colours','color','colors','colored','coloured'].includes(w))return 'color';
 if(w.length>4&&w.endsWith('ies'))return w.slice(0,-3)+'y';
 if(w.length>4&&/(ches|shes|xes|sses|uses|oes)$/.test(w))return w.slice(0,-2);
 if(w.length>3&&w.endsWith('s')&&!/(ss|us|is)$/.test(w))return w.slice(0,-1);
 if(w.length>5&&w.endsWith('ing'))return w.slice(0,-3);
 if(w.length>4&&w.endsWith('ed'))return w.slice(0,-2);
 return w;
}
const explWords=s=>(s.toLowerCase().normalize('NFKD').replace(/[^\x00-\x7F]/g,'').match(/[a-z0-9]+/g)||[]).filter(w=>w.length>2&&!explStop.has(w)&&!/^[0-9]+$/.test(w)).map(explStem);
function explHash(s){let h=2166136261;for(const ch of s)h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;return (h%128).toString(16).padStart(2,'0')}
const explCache=new Map();
async function explFile(file){
 if(explCache.has(file)){const hit=explCache.get(file);explCache.delete(file);explCache.set(file,hit);return hit}
 const p=(async()=>{try{const r=await fetch('knowledge/explanatory/'+file);return r.ok?await r.json():null}catch{return null}})();
 explCache.set(file,p);while(explCache.size>22)explCache.delete(explCache.keys().next().value);return p
}
async function explanatoryQuery(input){
 const q=cleanUtterance(input);
 // Never erase explicit exclusions or claim an unsupported negative constraint is satisfied.
 if(/\b(?:except(?:ing)?|exclud(?:e|es|ed|ing)|other than|apart from|not including|but not|without)\b/i.test(q))return null;
 if(explRisk.test(q)||/\b(?:dose|dosages|treat my|diagnose|structural load|load.bearing|bolt size|diet plan)\b/i.test(q)||! /^(?:why|how|what|which|who|when|where|explain|describe|define|list|give)\b/i.test(q))return null;
 const m=await explFile('manifest.json');if(!m?.documents)return null;
 const terms=[...new Set(explWords(q))].filter(x=>!['etymology','origin','word','term','pronounce','pronunciation','country','list','people'].includes(x));
 if(!terms.length||terms.length>15||/\bpronounc(?:e|ed|iation)\b/i.test(q))return null;
 const mode=/\betymolog|origin of the word|where does the word/i.test(q)?'etymology':/^(?:why|how|explain how|explain why)\b/i.test(q)?'mechanism':/^(?:list|which|give me a list)|\b(?:types of|kinds of|countries border)\b/i.test(q)?'list':/\b(?:difference between|compare|versus)\b/i.test(q)?'compare':/^(?:what (?:is|are)|define|explain|describe)\b/i.test(q)?'definition':'fact';
 const data=await Promise.all(terms.map(async w=>{const sh=await explFile('term-'+explHash(w)+'.json');return [w,sh&&Object.prototype.hasOwnProperty.call(sh,w)?sh[w]:null]}));
 const rank=new Map(),weights=new Map();
 for(const [w,row] of data){if(!row)continue;const [a,b,df]=row,weight=Math.min(4,Math.max(.8,Math.log(1+m.documents/(1+df))/2));weights.set(w,weight);
  for(const [ids,mult] of [[a,4],[b,1.2]])for(const id of ids)rank.set(id,(rank.get(id)||0)+mult*weight)
 }
 const top=[...rank].sort((a,b)=>b[1]-a[1]).slice(0,12);
 const docs=await Promise.all(top.map(async ([id,score])=>{const d=await explFile('doc-'+(id%128).toString(16).padStart(2,'0')+'.json');return {id,score,row:d?.[id]}}));
 const candidates=[];
 for(const {id,score,row} of docs){
  if(!row)continue;const [title,revision,source,passages]=row;
  if(explRisk.test(title)||!/^\d+$/.test(revision)||!m.sources[source])continue;
  const tw=[...new Set(explWords(title))],match=tw.filter(w=>terms.includes(w)),titleFit=match.length/Math.max(1,tw.length);
  if(!match.length||titleFit<.5)continue;
  const extra=terms.filter(w=>!tw.includes(w));
  for(const [section,passage] of passages){
   if(explRisk.test(passage))continue;
   const pw=new Set(explWords(section+' '+passage)),coverage=terms.filter(w=>pw.has(w)||tw.includes(w)).length/terms.length;
   const additional=extra.filter(w=>pw.has(w));
   let cue=false;
   if(mode==='mechanism')cue=explCause.test(passage)||explProc.test(passage);
   else if(mode==='etymology')cue=/\betymology\b/i.test(section)||/\b(?:word|name|term)\b.{0,70}\b(?:comes from|derived from|originates|from the|means)\b/i.test(passage);
   else if(mode==='list')cue=/\b(?:include|including|consists of|bordered by|borders|are called|types are|such as)\b/i.test(passage)&&(passage.match(/,/g)||[]).length>=2;
   else if(mode==='definition')cue=section==='Overview'||/\b(?:is a|is an|are a|refers to|means)\b/i.test(passage);
   else cue=false;
   // Evidence is direct only for a matched subject, covered constraints and an appropriate relation cue.
   const direct=mode!=='compare'&&cue&&titleFit>=.66&&coverage>=.75&&(!extra.length||additional.length>=Math.ceil(extra.length*.6));
   const value=match.reduce((s,w)=>s+(weights.get(w)||1)*6,0)+titleFit*5+coverage*7+additional.length*2+(cue?4:0)+(direct?12:0)+(section==='Overview'&&mode==='definition'?2:0)+Math.min(score,25)*.15;
   if(coverage>=.5)candidates.push({title,revision,source,section,passage,direct,value,id,coverage});
  }
 }
 candidates.sort((a,b)=>b.value-a.value);const best=candidates[0];
 if(!best||best.coverage<.6)return null;
 const source=m.sources[best.source];const url=source.base+'/w/index.php?oldid='+best.revision;
 // Keep the source's actual prose and clearly flag insufficient evidence instead of filling gaps.
 return semReply(best.direct?'explanation':'partial',(best.direct?'':'Related local evidence; I cannot confirm a complete answer to this question.\n\n')+best.passage+'\n\nSource: '+source.name+' — '+best.title+' ('+best.section+'). Adapted text, CC BY-SA 4.0. '+url,[{id:'lang_intent',msg:'Classify '+mode+' question; match topic and required evidence terms.'},{id:'inf_forward',msg:'Retrieve local source passage; coverage '+Math.round(best.coverage*100)+'%. Evidence match does not independently verify correctness.'}],{},[],{evidence:{title:best.title,revision:best.revision,source:best.source,url,section:best.section,direct:best.direct}})
}
