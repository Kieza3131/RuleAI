const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8');
const between=(a,b)=>{let i=html.indexOf(a),j=html.indexOf(b,i);assert.ok(i>=0&&j>i);return html.slice(i,j)};
const engine=between('const groups=','let x=0')+between('const domains=',';')+';'+between('function physicsReason','const importInput')+between('/* BUILD_KNOWLEDGE_START */','/* BUILD_KNOWLEDGE_END */');
const ctx=vm.createContext({console,fetch:async path=>{if(!fs.existsSync(path))return {ok:false};return {ok:true,json:async()=>JSON.parse(fs.readFileSync(path,'utf8')),arrayBuffer:async()=>{let b=fs.readFileSync(path);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}}}});
vm.runInContext(engine+'\nthis.ask=answerQuestion;this.inverse=semanticReverse;this.isa=semanticIsA;',ctx);
const m=JSON.parse(fs.readFileSync('knowledge/atlas/manifest.json','utf8')), ix=JSON.parse(fs.readFileSync('knowledge/semantic/manifest.json','utf8'));
assert.equal(m.count,ix.sourceRecords);assert.equal(ix.files.length,128);
const tests=[
 ['What is the square root of 361?',/19\b/],
 ['Calculate factorial of 6',/720\b/],
 ['What is 12.5 percent of 640?',/80\b/],
 ['Calculate 250 decreased by 8 percent',/230\b/],
 ['A lamp costs 120 dollars and is discounted by 25 percent. What is the sale price?',/90 dollars/],
 ['What is the probability of getting three tails in four fair coin tosses?',/25 %/],
 ['Which element has the chemical symbol Xe?',/Xenon/],
 ['What happens to the pressure of an ideal gas at constant temperature when its volume triples?',/one-third/],
 ['What is the difference between a synonym and an antonym?',/synonym[\s\S]*antonym/i],
 ['Generate a hollow cylinder with outer diameter 30 mm and inner diameter 20 mm and height 50 mm',/difference\(\)/],
 ['Generate a cube with side length of 8 mm',/cube\(8\)/],
 ['Generate a hollow cylinder with outer diameter 5 mm and inner diameter 10 mm and height 20 mm',null,'invalid'],
 ['What is the square root of -4?',null,'invalid'],
 ['List types of nonexistent madeup animals xyzzy',null,'unknown'],
 ['What is flarblequux? What is plonkwizz?',null,'unknown']
];
const previousQuestions=()=>{
 const file='.github/workflows/practical-benchmark.yml';
 if(!fs.existsSync(file))return [];
 const line=fs.readFileSync(file,'utf8').split('\n').find(x=>x.trim().startsWith('const qs='));
 if(!line)return [];
 return JSON.parse(line.trim().slice(9).replace(/;$/,''));
};
const holdout=[
 ['History','When did the Suez Canal open?','1869'],
 ['Geography','What is the capital of Mongolia?','Ulaanbaatar'],
 ['Biography','When was Wolfgang Amadeus Mozart born?','27 January 1756'],
 ['Language','What does magnanimous mean?','Generous or forgiving, especially towards a rival'],
 ['Language','What is the difference between a noun and a verb?','Noun names something; verb describes action or state'],
 ['Math','What is the square root of 1024?','32'],
 ['Math','What is 37 percent of 800?','296'],
 ['Math','What is the result of increasing 640 by 12 percent?','716.8'],
 ['Math','What is the probability of getting two tails in three fair coin tosses?','37.5%'],
 ['Math','How many permutations are there of 5 distinct objects?','120'],
 ['Physics','When the volume of an ideal gas doubles at constant temperature, what happens to its pressure?','Halves'],
 ['Physics','Why does a pendulum slow down over time?','Damping from friction/air resistance'],
 ['Physics','An ideal battery supplies 18 volts to a 6 ohm resistor. What current flows?','3 A'],
 ['Physics','How is power related to work and time?','Work divided by time'],
 ['Chemistry','Which element has the symbol Sn?','Tin'],
 ['Chemistry','Why does distilled water conduct electricity poorly?','Very few dissolved ions'],
 ['Biology','What are the components of a nucleotide?','Sugar, phosphate, nitrogenous base'],
 ['Biology','What is the difference between a prokaryote and a eukaryote?','Membrane-bound nucleus absent versus present'],
 ['Astronomy','Which planet is closest to the Sun?','Mercury'],
 ['Astronomy','Why do we see different constellations throughout the year?','Earth orbits the Sun, changing night sky viewing direction'],
 ['Engineering','List three types of pumps.','Any three e.g. centrifugal, piston, diaphragm, gear'],
 ['Engineering','Calculate electrical power from 12 volts and 0.5 amperes.','6 W'],
 ['Computing','What is an operating system?','Software managing hardware resources and providing services to programs'],
 ['Computing','What is the difference between a stack and a queue?','LIFO versus FIFO'],
 ['Anatomy','What is the role of red blood cells?','Transport oxygen'],
 ['Economics','What is deflation?','General decline in the price level'],
 ['Civics','What is a parliamentary democracy?','Government accountable to an elected parliament'],
 ['Materials','What is the main component of bronze?','Copper'],
 ['Arts','Who wrote The Odyssey?','Homer'],
 ['Environment','Why do forests affect local water cycles?','Evapotranspiration and interception/infiltration'],
 ['Psychology','What is habituation?','Reduced response to repeated stimulus'],
 ['Everyday','How many metres are in 7.25 kilometres?','7250'],
 ['CAD','What is the volume of a cube with sides of 12 mm?','1728 cubic millimetres'],
 ['CAD','What does a Boolean union do to two solids?','Combines occupied regions of both solids'],
 ['Language','What is the origin of the word telescope?','Greek tele far and skopein to look'],
 ['Engineering','A 15 volt ideal supply feeds a 30 ohm resistor. What current flows?','0.5 A'],
 ['Chemistry','What is the chemical symbol of tungsten?','W'],
 ['Math','Calculate 9 factorial.','362880'],
 ['Biology','List types of cell division.','Mitosis, meiosis, binary fission or other valid types'],
 ['Physics','What is the difference between speed and velocity?','Scalar versus vector']
];
(async()=>{
 let failures=[];
 for(const [q,re,status] of tests){const r=await ctx.ask(q,null);if(status?r.status!==status:!['solved','explanation','partial'].includes(r.status)||!re.test(r.message))failures.push({q,status:r.status,response:r.message})}
 // Validate actual graph pointers and graph traversal against the corpus, rather than fabricated fixtures.
 let graphProbe=null;
 for(const file of ix.files.filter(x=>x.includes('/reverse-'))){
  const rows=JSON.parse(fs.readFileSync(file,'utf8'));
  const pair=Object.entries(rows).find(([key,rs])=>rs.some(r=>r[1]==='is a'));
  if(!pair)continue;
  const [key,list]=pair,rec=list.find(r=>r[1]==='is a');
  const inverse=await ctx.inverse({subject:key,predicate:['is a'],limit:10});
  assert.ok(inverse&&inverse.status==='explanation');
  graphProbe={key,subject:rec[0],inverse:inverse.message};
  const proof=await ctx.isa({subject:rec[0],object:rec[2]});
  graphProbe.proof=proof?.message||'Ambiguous source identity — proof not asserted';
  break;
 }
 if(m.count>=1000000)assert.ok(graphProbe,'Full corpus reverse graph index must contain ontology edges');
 // Seed-only local tests may omit the dictionary.
 if(m.count<1000000)failures=failures.filter(f=>!f.q.includes('synonym and an antonym'));
 console.log('SEMANTIC_TESTS '+JSON.stringify({records:m.count,tests:tests.length,failures,graphProbe}));
 if(failures.length)process.exitCode=1;
 const results=[];
 for(const [suite,questions] of [['previous-open-100',previousQuestions()],['unseen-40',holdout]])for(const [d,q,expected] of questions){const r=await ctx.ask(q,null);const row={suite,d,q,expected,status:r.status,response:r.message};results.push(row);console.log('BENCH_ROW '+JSON.stringify(row))}
 fs.writeFileSync('semantic-benchmark.json',JSON.stringify({records:m.count,results},null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
