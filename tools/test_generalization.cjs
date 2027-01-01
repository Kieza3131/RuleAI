const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8');
const between=(a,b)=>{let i=html.indexOf(a),j=html.indexOf(b,i);assert.ok(i>=0&&j>i);return html.slice(i,j)};
const engine=between('const groups=','let x=0')+between('const domains=',';')+';'+between('function physicsReason','const importInput')+between('/* BUILD_KNOWLEDGE_START */','/* BUILD_KNOWLEDGE_END */');
const ctx=vm.createContext({console,fetch:async path=>{if(!fs.existsSync(path))return {ok:false};return {ok:true,json:async()=>JSON.parse(fs.readFileSync(path,'utf8')),arrayBuffer:async()=>{let b=fs.readFileSync(path);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}}}});
vm.runInContext(engine+'\nthis.ask=answerQuestion;',ctx);
const guard=[
 ['If a colony triples every four days, how long will it take to become 27 times as large?',12],
 ['If a culture doubles every 5 hours, how long will it take to become 16 times larger?',20],
 ['If a sample halves every two hours, how long will it take to reach 0.125 times the original amount?',6],
 ['If a population doubles every three years, how long will it take to become eight times larger?',9]
];
const q=[
 'Why did the Roman Empire split into eastern and western halves?',
 'How do octopuses change their colour?',
 'If a population doubles every three years, how long will it take to become eight times larger?',
 'Why are expansion joints used in bridges?',
 'Why does diamond have different physical properties from graphite?',
 'Which countries border the Caspian Sea?',
 'What is the etymology of the word architecture?',
 'Why does Venus rotate in the opposite direction to most planets?',
 'What is the difference between encryption and hashing?',
 'Generate a rectangular plate measuring 100 × 60 × 10 mm with four 8 mm diameter holes, each positioned 10 mm from its nearest two edges.'
];
(async()=>{for(const [q,value] of guard){const r=await ctx.ask(q,null);assert.equal(r.status,'solved',q+' '+r.message);assert.ok(Math.abs(r.facts.result.v-value)<1e-8,q+' '+r.message)}
 for(const prompt of q){const r=await ctx.ask(prompt,null);console.log('RETEST '+JSON.stringify({prompt,status:r.status,response:r.message,plan:r.plan||null}))}
 console.log('GENERALIZATION_CHECKS 4 PASS');
})().catch(e=>{console.error(e);process.exitCode=1});
