const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8'),between=(a,b)=>{let i=html.indexOf(a),j=html.indexOf(b,i);assert.ok(i>=0&&j>i);return html.slice(i,j)};
const engine=between('const groups=','let x=0')+between('const domains=',';')+';'+between('function physicsReason','const importInput')+between('/* BUILD_KNOWLEDGE_START */','/* BUILD_KNOWLEDGE_END */');
const ctx=vm.createContext({console,fetch:async path=>{if(!fs.existsSync(path))return {ok:false};return {ok:true,json:async()=>JSON.parse(fs.readFileSync(path,'utf8')),arrayBuffer:async()=>{let b=fs.readFileSync(path);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}}}});
vm.runInContext(engine+'\nthis.ask=answerQuestion;this.entity=entityFirst;this.title=entTitleRows;',ctx);
const probes=[
 ['Where is England',/England.*United Kingdom.*Great Britain/i],
 ['What is the metric to measure radiation',/becquerel.*gray.*sievert/is],
 ['Explain wormholes',/wormhole.*theoretical.*(?:space|time)/is]
];
const units=[
 ['What units are used to measure electric charge?',/coulomb \(C\)/i],
 ['What is pressure measured in?',/pascal \(Pa\)/i],
 ['What is the SI unit of thermal conductivity?',/watts per metre kelvin/i],
 ['What is the unit for measuring torque?',/newton metre/i],
 ['What is the metric used to measure frequency?',/hertz \(Hz\)/i],
 ['What unit is used to measure capacitance?',/farad \(F\)/i],
 ['Which units measure absorbed dose?',/gray \(Gy\)/i],
 ['What units are used to measure light?',/candela.*lumen.*lux/is],
 ['What is the metric to measure mass flow rate?',/kilograms per second/i],
 ['What is the unit of catalytic activity?',/katal \(kat\)/i],
 ['What is the metric to measure time?',/second \(s\)/i],
 ['What are sound pressure levels measured in?',/decibel \(dB\)/i],
 ['What is acceleration measured in?',/metres per second squared/i]
];
const geo=[
 ['Where is Tasmania?',/Tasmania.*Australia/is],
 ['Where is Osaka, Japan?',/Osaka.*Japan/is],
 ['Where is Bavaria?',/Bavaria.*Germany/is],
 ['Where is Scotland?',/Scotland.*United Kingdom.*Great Britain/is],
 ['Where is Queensland?',/Queensland.*Australia/is],
 ['Where is Helsinki?',/Helsinki.*Finland/is],
 ['Where is Nairobi?',/Nairobi.*Kenya/is],
 ['Where is Alberta?',/Alberta.*Canada/is],
 ['Where is Corsica?',/Corsica.*France/is],
 ['Where is Patagonia?',/Patagonia.*(?:Argentina|Chile)/is],
 ['Where is Nepal?',/Nepal.*Asia/is]
];
// New article discovery probes are intentionally not seeded into the source corpus.
const explanations=[
 ['Explain black holes',/black hole.*(?:gravity|light|escape)/is],
 ['Explain photosynthesis',/photosynthesis.*(?:light|energy|plants|glucose)/is],
 ['Explain plate tectonics',/(?:plate|tectonic).*(?:Earth|crust|lithosphere)/is],
 ['Explain a Möbius strip',/(?:m.bi[uü]s|mobius).*(?:surface|side|edge|strip)/is],
 ['Explain auroras',/aurora.*(?:light|atmosphere|Sun|particle)/is],
 ['Explain buoyancy',/buoyan.*(?:force|fluid|float)/is],
 ['Explain a capacitor',/capacitor.*(?:charge|energy|electric)/is],
 ['Explain osmosis',/osmosis.*(?:water|membrane|solvent)/is],
 ['Explain the Doppler effect',/doppler.*(?:frequency|wave|motion)/is],
 ['Explain resonance',/resonance.*(?:frequency|vibrat|oscillat)/is]
];
(async()=>{
 const full=fs.existsSync('knowledge/entities/manifest.json');
 let rows=[],fail=[];
 for(const [suite,questions] of [['reported-three',full?probes:[probes[1]]],['unit-transfer',units],['geo-transfer',full?geo:[]],['entity-transfer',full?explanations:[]]]){
  for(const [prompt,expected] of questions){const r=await ctx.ask(prompt,null);const ok=['explanation','solved'].includes(r.status)&&expected.test(r.message);const row={suite,prompt,expected:String(expected),status:r.status,response:r.message,pass:ok,evidence:r.evidence||null};rows.push(row);console.log('ENTITY_ROW '+JSON.stringify(row));if(!ok&&suite==='reported-three')fail.push(row)}
 }
 if(full){
  const m=JSON.parse(fs.readFileSync('knowledge/entities/manifest.json'));const a=JSON.parse(fs.readFileSync('knowledge/atlas/manifest.json'));
  assert.ok(m.articles>=100000&&m.regions>=2500&&m.cities>=15000);assert.equal(m.files.length,256);assert.ok(m.files.every(p=>a.offlineFiles.includes(p)));
  let hit=await ctx.title('wormholes');assert.ok(hit.exact&&hit.rows.some(r=>r[1]==='Wormhole'));assert.ok(!hit.rows.some(r=>r[1]==='Through the Wormhole'));
  const absent=await ctx.ask('Where is Xyzzytown Zzq?',null);assert.ok(!['solved','explanation'].includes(absent.status),'Do not invent a place');
 }
 const guard=await ctx.ask('What is the capital of France excluding Paris?',null);assert.equal(guard.status,'unknown');
 const summary={full,groups:{}};for(const row of rows){const o=summary.groups[row.suite] ||= {pass:0,total:0};o.total++;o.pass+=Number(row.pass)}
 console.log('ENTITY_TESTS '+JSON.stringify(summary));fs.writeFileSync('entity-benchmark.json',JSON.stringify({summary,rows},null,2));if(fail.length){console.error('Three reported questions must pass',fail);process.exitCode=1;}
})().catch(e=>{console.error(e);process.exitCode=1});
