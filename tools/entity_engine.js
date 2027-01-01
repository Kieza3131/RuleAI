// Entity-first query plan: distinguish the entity, requested property and evidence.
// Title matching retains all words, including "through", "of" and "the" within actual titles.
const entNormal=s=>s.toLowerCase().normalize('NFKD').replace(/[^\x00-\x7F]/g,'').match(/[a-z0-9]+/g)?.join(' ')||'';
const entName=s=>s.trim().replace(/^(?:the |a |an )/i,'').replace(/[?!.]+$/,'').trim();
function entForms(s){
 const full=entNormal(s),forms=[full],words=full.split(' '),end=words.pop()||'';
 // Exact title always wins over morphological fallback. Never strip s from a recognized title.
 let stem=end;
 if(/ies$/.test(end)&&end.length>4)stem=end.slice(0,-3)+'y';
 else if(/(?:ches|shes|xes|sses|oes|uses)$/.test(end)&&end.length>4)stem=end.slice(0,-2);
 else if(/s$/.test(end)&&!/(ss|us|is|ics)$/.test(end)&&end.length>3)stem=end.slice(0,-1);
 if(stem!==end)forms.push([...words,stem].join(' '));
 const irregular={people:'person',men:'man',women:'woman',children:'child',teeth:'tooth',feet:'foot',mice:'mouse',geese:'goose',octopuses:'octopus',phenomena:'phenomenon',criteria:'criterion'};
 if(irregular[end])forms.push([...words,irregular[end]].join(' '));
 return [...new Set(forms.filter(Boolean))];
}
const entCache=new Map();
async function entFile(file){
 if(entCache.has(file)){const p=entCache.get(file);entCache.delete(file);entCache.set(file,p);return p}
 const p=(async()=>{try{const r=await fetch('knowledge/entities/'+file);return r.ok?await r.json():null}catch{return null}})();entCache.set(file,p);
 while(entCache.size>18)entCache.delete(entCache.keys().next().value);return p;
}
async function entIndex(prefix,key){const o=await entFile(prefix+'-'+explHash(key)+'.json');return o&&Object.prototype.hasOwnProperty.call(o,key)?o[key]:[]}
function entPlan(input,context=null){
 const q=cleanUtterance(input),bad=/\b(?:except(?:ing)?|exclud(?:e|es|ed|ing)|other than|apart from|not including|but not|without)\b/i;if(bad.test(q))return null;
 let m;
 if(context?.kind==='entity'&&/^(?:where is it|where is that|where are they)$/i.test(q))return {property:'location',subject:context.subject,input:q};
 if(context?.kind==='entityCandidates'&&/^[\p{L} .'-]{2,70}$/u.test(q)&&! /^(?:what|where|why|how|which|who|when|explain|describe|define|list|show|tell)\b/i.test(q))return {property:'location',subject:context.subject+', '+q,input:q};
 if((m=q.match(/^where\s+(?:is|are|can i find)\s+(.+?)(?:\s+(?:located|situated|found))?$/i)))return {property:'location',subject:entName(m[1]),input:q};
 if((m=q.match(/^(?:what|which)\s+(?:is|are)\s+(?:the\s+)?(?:si\s+|metric\s+)?(?:units?|measurements?|metrics?|scale)\s+(?:(?:used\s+)?(?:to\s+measure|for\s+measuring|for|of|in|to\s+quantify))\s+(.+)$/i))||
    (m=q.match(/^(?:what|which)\s+(?:si\s+|metric\s+)?(?:units?|metrics?|measures?)\s+(?:(?:is|are)\s+)?(?:used\s+)?(?:to\s+measure|measure|measuring|for)\s+(.+)$/i))||
    (m=q.match(/^(?:what|which)\s+(?:si\s+|metric\s+)?units?\s+(?:is|are)\s+(.+?)\s+measured\s+in$/i))||
    (m=q.match(/^what\s+(?:is|are)\s+(.+?)\s+measured\s+in$/i))||
    (m=q.match(/^how\s+(?:is|are)\s+(.+?)\s+measured$/i)))return {property:'unit',subject:entName(m[1]),input:q};
 if((m=q.match(/^(?:explain|describe|define|tell me about|what is|what are)\s+(.+)$/i))&&!/\b(?:how|why|where|when|which|versus|difference|used for|equation|formula|limitations|role of|purpose of|(?:capital|birthplace|population|cause|effects?|types?|kinds?|components?|parts?|unit|metric|function|origin|meaning) of|how many)\b/i.test(m[1])&&!/\d/.test(m[1]))return {property:/^(?:explain|describe|tell me about)/i.test(q)?'explain':'definition',subject:entName(m[1]),input:q};
 if(context?.kind==='entity'&&/^(?:where is it|where is that|where are they)$/i.test(q))return {property:'location',subject:context.subject,input:q};
 return null;
}
// SI registry: each entry represents a quantity → unit relationship, not merely a word match.
// Standard names and symbols from BIPM SI Brochure; broad topics intentionally resolve to multiple quantities.
const entUnitRows=[
 ['length|distance|height|width|depth|displacement|wavelength|radius|diameter','Length','metre (m)','SI base unit'],
 ['mass','Mass','kilogram (kg)','SI base unit'],
 ['time|duration|period','Time','second (s)','SI base unit'],
 ['electric current|current|amperage','Electric current','ampere (A)','SI base unit'],
 ['thermodynamic temperature|temperature','Thermodynamic temperature','kelvin (K)','SI base unit; degrees Celsius (°C) are also commonly used'],
 ['amount of substance','Amount of substance','mole (mol)','SI base unit'],
 ['luminous intensity','Luminous intensity','candela (cd)','SI base unit'],
 ['area|surface area','Area','square metre (m²)',''],
 ['volume|capacity','Volume','cubic metre (m³)','litre (L) is accepted for use with SI'],
 ['velocity|speed','Speed or velocity','metres per second (m/s)',''],
 ['acceleration','Acceleration','metres per second squared (m/s²)',''],
 ['density|mass density','Mass density','kilograms per cubic metre (kg/m³)',''],
 ['force|weight','Force','newton (N)','weight is gravitational force, not mass'],
 ['pressure|stress','Pressure or stress','pascal (Pa)','1 Pa = 1 N/m²'],
 ['energy|work|heat|heat energy','Energy, work or heat','joule (J)',''],
 ['power','Power','watt (W)','1 W = 1 J/s'],
 ['frequency','Frequency','hertz (Hz)','1 Hz = 1 cycle per second'],
 ['electric charge|charge','Electric charge','coulomb (C)','1 C = 1 A·s'],
 ['electric potential|potential difference|voltage|emf','Electric potential difference','volt (V)',''],
 ['electrical resistance|electric resistance|resistance','Electrical resistance','ohm (Ω)',''],
 ['electrical conductance|conductance','Electrical conductance','siemens (S)',''],
 ['capacitance','Capacitance','farad (F)',''],
 ['inductance','Inductance','henry (H)',''],
 ['magnetic flux','Magnetic flux','weber (Wb)',''],
 ['magnetic flux density|magnetic field strength b','Magnetic flux density','tesla (T)','magnetic field strength H is measured in A/m'],
 ['magnetic field strength|magnetic field intensity','Magnetic field strength','ampere per metre (A/m)',''],
 ['luminous flux','Luminous flux','lumen (lm)',''],
 ['illuminance','Illuminance','lux (lx)',''],
 ['angle|plane angle','Plane angle','radian (rad)','degrees are also commonly used'],
 ['solid angle','Solid angle','steradian (sr)',''],
 ['radioactivity|radioactive activity|activity of a radioactive source|decay rate','Radioactive activity','becquerel (Bq)','1 Bq = 1 decay per second'],
 ['absorbed dose|absorbed radiation dose|radiation absorbed dose','Absorbed radiation dose','gray (Gy)','1 Gy = 1 J/kg'],
 ['equivalent dose|dose equivalent|effective dose|biological radiation dose','Equivalent or effective dose','sievert (Sv)','accounts for radiation weighting and, for effective dose, tissue weighting'],
 ['radiation exposure|ionising radiation exposure|ionizing radiation exposure','Exposure in air','coulomb per kilogram (C/kg)',''],
 ['irradiance|radiant flux density','Irradiance','watts per square metre (W/m²)','radiant power per area'],
 ['radiant flux|radiant power','Radiant flux','watt (W)',''],
 ['radiance','Radiance','watts per square metre per steradian (W/(m²·sr))',''],
 ['catalytic activity','Catalytic activity','katal (kat)','1 kat = 1 mol/s'],
 ['dynamic viscosity|viscosity','Dynamic viscosity','pascal-second (Pa·s)','kinematic viscosity is measured in m²/s'],
 ['kinematic viscosity','Kinematic viscosity','square metres per second (m²/s)',''],
 ['torque|moment of force','Torque','newton metre (N·m)','not interchangeable with the joule as a named quantity'],
 ['angular velocity','Angular velocity','radians per second (rad/s)',''],
 ['angular acceleration','Angular acceleration','radians per second squared (rad/s²)',''],
 ['volumetric flow rate|volume flow rate|flow rate','Volumetric flow rate','cubic metres per second (m³/s)','mass flow rate uses kg/s'],
 ['mass flow rate','Mass flow rate','kilograms per second (kg/s)',''],
 ['thermal conductivity','Thermal conductivity','watts per metre kelvin (W/(m·K))',''],
 ['specific heat capacity','Specific heat capacity','joules per kilogram kelvin (J/(kg·K))',''],
 ['heat capacity','Heat capacity','joules per kelvin (J/K)',''],
 ['molar mass','Molar mass','kilograms per mole (kg/mol)',''],
 ['concentration|amount concentration|molar concentration','Amount concentration','moles per cubic metre (mol/m³)','mol/L is also commonly used'],
 ['sound pressure','Sound pressure','pascal (Pa)',''],
 ['sound pressure level|sound level|noise level','Sound pressure level','decibel (dB)','a logarithmic level relative to a reference, not an SI base unit'],
 ['entropy','Entropy','joules per kelvin (J/K)',''],
 ['momentum','Momentum','kilogram metres per second (kg·m/s)',''],
 ['surface tension','Surface tension','newtons per metre (N/m)',''],
 ['strain','Strain','dimensionless (m/m)','percentage or microstrain also commonly used'],
 ['ph|acidity','pH','dimensionless logarithmic scale','pH is not a physical unit']
];
const entUnitIndex=new Map(entUnitRows.flatMap(row=>row[0].split('|').map(x=>[entNormal(x),row])));
const entFamilies=[
 ['radiation|ionising radiation|ionizing radiation|nuclear radiation',['radioactive activity','absorbed dose','equivalent dose','radiation exposure','irradiance']],
 ['electricity|electrical quantities',['electric current','voltage','electric charge','electrical resistance','power','energy']],
 ['magnetism|magnetic field',['magnetic flux density','magnetic field strength','magnetic flux']],
 ['light|lighting|brightness',['luminous intensity','luminous flux','illuminance','irradiance','radiance']],
 ['sound|acoustics',['sound pressure','sound pressure level','frequency']],
 ['fluid flow',['volumetric flow rate','mass flow rate','velocity','pressure']],
 ['heat transfer|thermal transfer',['power','energy','thermal conductivity','temperature']]
];
const entFamilyIndex=new Map(entFamilies.flatMap(([k,v])=>k.split('|').map(x=>[entNormal(x),v])));
function entUnit(plan){
 const keys=entForms(plan.subject),direct=keys.map(k=>entUnitIndex.get(k)).find(Boolean),family=keys.map(k=>entFamilyIndex.get(k)).find(Boolean),rows=direct?[direct]:family?family.map(x=>entUnitIndex.get(entNormal(x))).filter(Boolean):null;
 if(!rows?.length)return null;
 const message=(family?'There is no single unit for '+plan.subject+'; it depends on the quantity being measured.\n':'')+rows.map(r=>r[1]+': '+r[2]+(r[3]?' — '+r[3]:'.')).join('\n')+'\nSource: BIPM, International System of Units (SI), https://www.bipm.org/en/publications/si-brochure';
 return semReply('explanation',message,[{id:'lang_intent',msg:'Bind topic to requested quantity and unit, not a mathematical metric.'},{id:'kn_fact',msg:'Retrieve typed quantity → unit relationships; distinguish different physical quantities.'}],{},[],{topic:{kind:'entity',subject:plan.subject},evidence:{type:'unit registry',source:'BIPM SI Brochure'}});
}
const entUK={'GB.ENG':['England','Great Britain'],'GB.SCT':['Scotland','Great Britain'],'GB.WLS':['Wales','Great Britain'],'GB.NIR':['Northern Ireland','the island of Ireland']};
function entCountry(code){return countryPack.records.find(c=>c.a===code)}
function entCountryLocation(c){return c.n+' is in '+(c.s||c.r||'the region recorded in the local country database')+(c.s&&c.r&&c.s!==c.r?' ('+c.r+')':'')+'.'+(c.k?.length?' Capital: '+c.k.join(', ')+'.':'')}
async function entPlace(plan){
 const subject=plan.subject;if(!subject||/^(?:it|they|he|she|that|this|you|we|i)$/i.test(subject))return null;
 // An explicit country or region qualifier disambiguates places with the same name.
 const parts=subject.split(/,\s*|\s+in\s+/i),name=parts.shift(),qualifier=parts.join(', '),key=entNormal(name);
 const country=countryDataIndex.get(normalizeEntity(name));if(country&&!qualifier)return semReply('explanation',entCountryLocation(country)+'\nSource: World Countries (ODbL 1.0).',[{id:'kn_lookup',msg:'Exact country entity → region / subregion.'}],{},[],{topic:{kind:'entity',subject:country.n},evidence:{type:'country',source:countryPack.source}});
 let rows=await entIndex('geo',key);if(!rows.length)return null;
 if(qualifier){const q=entNormal(qualifier);rows=rows.filter(r=>{const c=entCountry(r[2]);return [r[3],c?.n,c?.o,c?.a,c?.b].some(x=>x&&entNormal(x)===q)})}
 if(!rows.length)return semReply('unknown','I found no matching place for '+subject+' with that qualifier.',[{id:'lang_intent',msg:'Do not silently discard the geographic qualifier.'}]);
 // Select an exact named administrative region before similarly named counties or cities only when unique.
 const distinct=[...new Map(rows.map(r=>[r[7],r])).values()],regions=distinct.filter(r=>r[1]==='region');
 let row=distinct.length===1?distinct[0]:regions.length===1?regions[0]:null;
 if(!row){const cities=distinct.filter(r=>r[1]==='city').sort((a,b)=>b[6]-a[6]);if(cities.length===1&&distinct.length===1)row=cities[0];else if(cities.length>1&&cities[0][6]>20*Math.max(1,cities[1][6])&&cities[0][6]>250000)row=cities[0];}
 if(!row){const names=distinct.slice(0,6).map(r=>r[0]+' — '+[r[3],entCountry(r[2])?.n||r[2]].filter(Boolean).join(', '));return semReply('missing','Which '+name+' did you mean? '+names.join('; ')+'.',[{id:'lang_intent',msg:'Multiple exact place identities; request clarification.'}],{},[],{topic:{kind:'entityCandidates',subject:name}})}
 const [n,type,cc,admin,lat,lon,pop,id,code]=row,c=entCountry(cc);if(!c)return null;
 const uk=entUK[code];let message=uk?uk[0]+' is a constituent country of the United Kingdom, on '+uk[1]+', in Northern Europe.':n+' is '+(type==='city'?'a city or populated place':type==='region'?'an administrative region':'an administrative district')+' in '+[admin,c.n].filter(Boolean).join(', ')+(c.s?', '+c.s:'')+'.';
 if(Number.isFinite(lat)&&Number.isFinite(lon))message+=' Approximate coordinates: '+lat.toFixed(3)+'°, '+lon.toFixed(3)+'°.';
 message+='\nSource: GeoNames (CC BY 4.0), https://www.geonames.org/'+id;
 if(uk)message+='; UK Office for National Statistics, https://www.ons.gov.uk/census/2011census/2011ukcensuses/ukcensusesfrequentlyaskedquestions.';
 return semReply('explanation',message,[{id:'kn_lookup',msg:'Exact named place → administrative parent → country → region.'},{id:'inf_forward',msg:'Compose place hierarchy; no keyword substitute.'}],{},[],{topic:{kind:'entity',subject:n},evidence:{type:'place',id,source:'GeoNames'}});
}
async function entTitleRows(subject){
 const full=entNormal(subject),keys=[...new Set([full,...entForms(subject)])];let qualifiers=[];
 for(const k of keys){const rows=await entIndex('title',k);const exact=rows.filter(r=>r[3]==='exact');if(exact.length)return {key:k,rows:exact,exact:true};if(rows.length)qualifiers.push(...rows)}
 return {key:full,rows:qualifiers,exact:false};
}
function entSourceReply(plan,m,row,text,sections,direct=true){
 const [title,revision,source]=row,info=m.sources[source];if(!info||!/^\d+$/.test(revision))return null;
 const url=info.base+'/w/index.php?oldid='+revision;
 return semReply(direct?'explanation':'partial',text+'\n\nSource: '+info.name+' — '+title+' ('+[...new Set(sections)].join(', ')+'). Adapted text, CC BY-SA 4.0. '+url,[{id:'lang_intent',msg:'Identify exact entity and requested '+plan.property+' relation.'},{id:'kn_lookup',msg:'Select matching article identity: '+title+'.'},{id:'inf_forward',msg:'Use supporting '+(direct?'property evidence':'incomplete evidence')+' from the identified entity only.'}],{},[],{topic:{kind:'entity',subject:title},evidence:{title,revision,source,url,direct,property:plan.property}});
}
async function entArticle(plan){
 const found=await entTitleRows(plan.subject);if(!found.rows.length)return null;
 if(!found.exact){
  // A qualified title is not the same entity. Ask rather than treating a TV show or a company as a concept.
  if(found.rows.length>1)return semReply('missing','Which meaning of '+plan.subject+' did you intend? '+found.rows.slice(0,6).map(r=>r[1]).join('; ')+'.',[{id:'lang_intent',msg:'Qualified article identities are ambiguous.'}]);
  return null;
 }
 const m=await explFile('manifest.json');if(!m?.documents)return null;
 const articles=await Promise.all(found.rows.slice(0,4).map(async ([id])=>(await explFile('doc-'+(id%128).toString(16).padStart(2,'0')+'.json'))?.[id]));
 articles.sort((a,b)=>(a?.[2]==='simplewiki'?-1:1)-(b?.[2]==='simplewiki'?-1:1));
 for(const row of articles){
  if(!row||explRisk.test(row[0]))continue;const [title,revision,source,pp]=row;
  const safe=pp.filter(([s,t])=>!explRisk.test(t)&&!/^File:|^Image:/.test(t));if(!safe.length)continue;
  const terms=entForms(title).map(x=>x.split(' ').filter(w=>w.length>1).join(' '));
  const nameIn=t=>terms.some(k=>(' '+entNormal(t)+' ').includes(' '+k+' '));
  if(plan.property==='location'){
   // Extract only sentences explicitly stating the subject and a location relation, not any mention of another place.
   for(const [section,t] of safe){const ss=t.split(/(?<=[.!?])\s+/);for(const sentence of ss){
    if(nameIn(sentence)&&/\b(?:located|situated|lies|stands|is found|is (?:a|an|the) (?:city|town|village|country|region|river|lake|mountain|island|state|province|district|valley|desert|ocean|sea))\b/i.test(sentence)&&/\b(?:in|on|near|within|between|of)\b/i.test(sentence))return entSourceReply(plan,m,row,sentence,[section]);
   }}continue;
  }
  if(plan.property==='definition'||plan.property==='explain'){
   const def=safe.find(([section,t])=>section==='Overview'&&nameIn(t.split(/(?<=[.!?])\s+/)[0])&&/\b(?:is|are|was|were|refers to|means|describes|consists of)\b/i.test(t.split(/(?<=[.!?])\s+/)[0]));
   if(!def)continue;let passages=[def];
   if(plan.property==='explain'){
    const more=safe.find(p=>p!==def&&nameIn(p[1])&&(explCause.test(p[1])||/\b(?:theoretical|works|mechanism|formed|involves|used|example|function|can|cannot|depends)\b/i.test(p[1])));if(more)passages.push(more);
   }
   return entSourceReply(plan,m,row,passages.map(p=>p[1]).join('\n\n'),passages.map(p=>p[0]));
  }
 }
 return null;
}
// The loose retrieval path is now restricted to complex questions; never confuse an exact
// named entity or requested relation with a merely co-occurring article title.
async function entityFirst(input,context=null,early=false){
 const p=entPlan(input,context);if(!p||!p.subject||explRisk.test(p.subject))return null;
 if(p.property==='unit')return entUnit(p)||semReply('unknown','I do not have a verified quantity-to-unit relationship for '+p.subject+'. If you mean a particular physical quantity, specify it.',[{id:'lang_intent',msg:'Unknown measurement property; do not substitute a mathematical definition.'}]);
 if(p.property==='location')return await entPlace(p)||(early?null:await entArticle(p));
 if(early)return null;
 return entArticle(p);
}
async function explanatoryQuery(input){
 const plan=entPlan(input);
 if(plan){
  const exact=await entityFirst(input,null);
  if(exact)return exact;
  // An exact request with missing property evidence should never fall back to a different entity.
  if(['location','unit','definition','explain'].includes(plan.property))return null;
 }
 return explanatoryLooseQuery(input);
}
