const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const html=fs.readFileSync(process.argv[2]||'index.html','utf8');
const between=(a,b)=>{let i=html.indexOf(a),j=html.indexOf(b,i);assert.ok(i>=0&&j>i);return html.slice(i,j)};
const engine=between('const groups=','let x=0')+between('const domains=',';')+';'+between('function physicsReason','const importInput')+between('/* BUILD_KNOWLEDGE_START */','/* BUILD_KNOWLEDGE_END */');
const ctx=vm.createContext({console,fetch:async path=>{if(!fs.existsSync(path))return {ok:false};return {ok:true,json:async()=>JSON.parse(fs.readFileSync(path,'utf8')),arrayBuffer:async()=>{let b=fs.readFileSync(path);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}}}});
vm.runInContext(engine+'\nthis.ask=answerQuestion;',ctx);
const m=JSON.parse(fs.readFileSync('knowledge/atlas/manifest.json','utf8'));let n=0;
for(const [k,v] of Object.entries(m.shards)){let b=fs.readFileSync('knowledge/atlas/'+k+'.bin');let meta=JSON.parse(fs.readFileSync('knowledge/atlas/'+k+'.json','utf8'));assert.equal(b.length,v.count*64);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),v.sha256);let coverage=0;for(const [start,count] of Object.values(meta.index)){assert.ok(start>=0&&start+count<=v.count);coverage+=count}assert.equal(coverage,v.count);for(let p=0;p<b.length;p+=64)for(let j=2;j<13;j++)assert.ok(b.readUInt32LE(p+j*4)<meta.strings.length);n+=v.count}assert.equal(n,m.count);assert.equal(m.coreBytes,n*64);
const cases=[
 ['Physics','what are thermodynamics',/heat.*work.*temperature/is],
 ['Physics','why is the sky blue',/shorter visible wavelengths/i],
 ['Physics','what is the difference between heat and temperature',/energy transferred[\s\S]*state variable/i],
 ['Physics','how does gravity work',/inversely proportional/i],
 ['Mathematics','how does multiplication work',/repeated addition.*scaling/i],
 ['Mathematics',"why can't you divide by zero",/zero times any finite real number/i],
 ['Mathematics','explain mathematics',/axioms.*proofs/i],
 ['Mathematics','what is the formula for square root',/√x × √x = x/],
 ['Mathematics','what is the difference between derivative and integral',/rate of change[\s\S]*accumulating/i],
 ['Chemistry','how does an ionic bond work',/cations and anions/i],
 ['Chemistry','compare covalent bond and ionic bond',/shared electron[\s\S]*oppositely charged/i],
 ['Biology','how does photosynthesis work',/water and carbon dioxide/i],
 ['Biology','explain natural selection',/reproductive success/i],
 ['Engineering','how does buckling happen',/instability|unstable/i],
 ['Engineering','how does a lever work',/effort arm/i],
 ['Engineering','what are the limitations of finite element analysis',/not automatically a verified/i],
 ['Engineering','how is buckling related to strain',/buckling.*related to[\s\S]*strain/i],
 ['Computing','how does binary search work',/discard the impossible half/i],
 ['Computing','how does recursion work',/base case/i],
 ['Medicine','explain homeostasis',/negative feedback/i],
 ['Medicine','how does the circulatory system work',/pressure differences/i],
 ['Astronomy','how does stellar fusion work',/lower total rest mass/i],
 ['Astronomy','explain redshift',/wavelength/i],
 ['Geography','how does the water cycle work',/evaporation.*condensation/i],
 ['Geography','what is plate tectonics',/lithospheric plates/i],
 ['History','explain the industrial revolution',/mechanized production/i],
 ['History','what is the renaissance',/classical learning/i],
 ['Language','compare syntax and semantics',/grammatical structures[\s\S]*meaning/i],
 ['Language','what is linguistics',/scientific study of language/i],
 ['Psychology','how does classical conditioning work',/neutral stimulus/i],
 ['Psychology','what is working memory',/limited-capacity/i],
 ['Economics','what is opportunity cost',/best alternative forgone/i],
 ['Economics','how does inflation work',/purchasing power/i],
 ['Law and civics','explain separation of powers',/allocation of government authority/i],
 ['Law and civics','what is the rule of law',/legal accountability/i],
 ['Materials','what is the formula for elasticity',/σ = E ε/],
 ['Materials','how does manufacturing work',/forming.*machining/i],
 ['Arts','how does perspective work',/vanishing points/i],
 ['Arts','explain rhythm',/duration.*accent/i],
 ['Environmental science','how does the greenhouse effect work',/outgoing infrared radiation/i],
 ['Environmental science','what is an ecosystem',/physical environment/i],
 ['Philosophy','compare deduction and induction',/necessarily[\s\S]*generalizations/i],
 ['Philosophy','what is logic',/valid inference/i],
 ['Everyday knowledge','how does a refrigerator work',/evaporation absorbs heat/i],
 ['Everyday knowledge','how does a gear work',/tooth counts/i],
 ['CAD and spatial geometry','how does boolean difference work',/inside the first solid but outside/i],
 ['CAD and spatial geometry','what is the equation for extrusion',/V = A × L/],
 ['CAD and spatial geometry','what is CAD',/computer-aided design/i],
 // Held-back challenge questions: do not declare unsupported answers correct.
 ['Physics','why do heavier objects not necessarily fall faster',/acceleration.*mass|mass.*acceleration/i],
 ['Mathematics','why does a negative times a negative produce a positive',/distributive|additive inverse/i],
 ['Chemistry','why does sodium chloride dissolve in water',/hydration|ion.*polar/i],
 ['Biology','how does a ribosome translate messenger RNA',/codon|amino acid/i],
 ['Engineering','what causes fatigue cracks under cyclic loading',/cyclic.*crack|stress.*crack/i],
 ['Computing','how does a compiler optimize a loop',/optimization|invariant/i],
 ['Medicine','how does the kidney regulate acid base balance',/bicarbonate|hydrogen ions/i],
 ['Astronomy','why does the moon show phases',/sunlight.*geometry|illuminat/i],
 ['Geography','what causes ocean currents',/wind.*density|density.*wind/i],
 ['History','why did the printing press spread ideas',/print.*access|reproduc/i],
 ['Language','how does a metaphor differ from a simile',/literal|like or as/i],
 ['Psychology','what causes the spacing effect',/retrieval|distributed practice/i],
 ['Economics','how do interest rates affect bond prices',/inverse|rise.*fall/i],
 ['Law and civics','how does judicial review work',/constitution|legality/i],
 ['Materials','why does work hardening strengthen a metal',/dislocation/i],
 ['Arts','how does chiaroscuro create depth',/light.*shadow/i],
 ['Environmental science','what causes eutrophication',/nutrient.*algae|algal/i],
 ['Philosophy','what is the difference between validity and soundness',/valid.*true premises/is],
 ['Everyday knowledge','how does a heat pump heat a house',/refrigerant|heat transfer/i],
 ['CAD and spatial geometry','how does a fillet differ from a chamfer',/rounded.*bevel|bevel.*rounded/is],
];
(async()=>{let stats={},failures=[];for(const [d,q,re] of cases){let r=await ctx.ask(q);let ok=['solved','explanation'].includes(r.status)&&re.test(r.message);let row=stats[d]??={pass:0,total:0};row.total++;if(ok)row.pass++;else failures.push({d,q,status:r.status,message:r.message.slice(0,230)})}
 let pass=cases.length-failures.length;let r=await ctx.ask('What is thermodynamics');let f=await ctx.ask('How does it work?',r.topic);let follow=/entropy/i.test(f.message)&&f.status==='explanation';
 console.log(JSON.stringify({records:n,coreBytes:m.coreBytes,metadataBytes:m.metadataBytes,pass,total:cases.length,follow,stats,failures},null,2));
 // Curated acceptance subset, independent challenge failures reported rather than blocking deployment.
 if(failures.some(x=>cases.findIndex(c=>c[1]===x.q)<48)||!follow)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
