const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const html=fs.readFileSync(process.argv[2] || 'index.html','utf8');
const between=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);assert.ok(i>=0&&j>i,'Source boundaries: '+a);return html.slice(i,j)};
const domain=between('const domains=',';')+';';
const engine=between('const groups=','let x=0')+domain+between('function physicsReason','const importInput')+between('/* BUILD_KNOWLEDGE_START */','/* BUILD_KNOWLEDGE_END */');
const ctx=vm.createContext({console});
vm.runInContext(engine+'\nthis.ask=reason;',ctx);
const cases=[];
function add(category,q,expected,status){cases.push({category,q,expected,status})}
for(let i=1;i<=50;i++){
 const a=2*i+3,b=i%13+2,c=3*i+1;
 const pair=(name,ans,q,alt)=>{add('canonical',q,ans);add('paraphrase',alt,ans)};
 pair('arithmetic',''+(a+b*c),'Calculate '+a+'+'+b+'*'+c,'What is '+a+' plus '+b+' times '+c+'?');
 pair('squares',''+a*a,'What is '+a+' squared?','Square '+a);
 pair('algebra','x = '+b,'Solve '+a+'x+'+c+'='+(a*b+c),'Find x if '+a+'x + '+c+' = '+(a*b+c));
 pair('length',a*1000+' m','Convert '+a+' km to m','How many metres are in '+a+' kilometres?');
 pair('duration',a*3600+' s','Convert '+a+' hours to seconds','How many seconds are there in '+a+' hours?');
 pair('speed',i*10+' m/s','Convert '+36*i+' km/h to m/s','What is '+36*i+' km/h in m/s?');
 pair('force','Net force = '+a*b+' N.','Calculate the force required to accelerate a '+a+' kg object at '+b+' m/s².','How much net force does a '+a+' kg cart need to accelerate at '+b+' m/s²?');
 pair('energy','Kinetic energy = '+(0.5*a*b*b)+' J.','Calculate kinetic energy of a '+a+' kg object at '+b+' m/s.','A ball of mass '+a+' kg is moving at '+b+' m/s. What is its kinetic energy?');
 pair('steel','Approximately '+(785*a/100)+' kg','What is the mass of '+a+' litres of steel?','How much mass is in '+a+' litres of steel?');
 pair('aluminium','Approximately '+(27*a/10)+' kg','Find the mass of '+a+' litres of aluminium','I have '+a+' litres of aluminium. What is its mass?');
}
for(const [q,e] of [
 ['What is the capital of Japan?','Tokyo is the capital of Japan.'],
 ['What is Canada’s capital?','Ottawa is the capital of Canada.'],
 ['Which country has Canberra as its capital?','Australia.'],
 ['What is the atomic number of oxygen?','8'],
 ['What is gold’s chemical symbol?','Au'],
 ['Which element has atomic number 118?','Oganesson'],
 ['What is the currency of Japan?','Japanese yen'],
 ['Who wrote Hamlet?','William Shakespeare'],
 ['Who is the author of Pride and Prejudice?','Jane Austen'],
 ['Who painted Mona Lisa?','Leonardo da Vinci'],
 ['What does CPU stand for?','central processing unit'],
 ['Who was the prime minister of Australia in 1937?',/Joseph Lyons/],
 ['Who led Australia as prime minister in 1937?',/Joseph Lyons/],
 ['What does Earth orbit?',/Sun/],
 ['What is the area of a rectangle 5 m by 3 m?','15 m²'],
 ['Calculate the area of a rectangle 50 cm by 2 m.','1 m²'],
 ['What is the volume of a cuboid 2 m by 3 m by 4 m?','24 m³'],
 ['Find the area of a triangle with base 4 m and height 3 m.','6 m²'],
 ['Calculate the circumference of a circle with radius 1 m.',/^6\.2831853\d* m$/],
 ['Calculate the volume of a cylinder with radius 1 m and height 2 m.',/^6\.2831853\d* m³$/],
 ['Calculate the area of a circle with diameter 2 m.',/^3\.1415926\d* m²$/],
 ['Calculate the hypotenuse of a right triangle with legs 3 m and 4 m.','5 m'],
])add('mixed',q,e);
for(const [q,status] of [
 ['Convert 5 kg to m','invalid'],
 ['What is the atomic number of unobtainium?','unknown'],
 ['What is the area of a rectangle -2 m by 3 m?','invalid'],
 ['Calculate the volume of a cylinder with radius 0 m and height 3 m.','invalid'],
 ['What is the capital of Atlantis?','unknown'],
 ['Find the mass of 5 litres of unobtainium','unknown'],
 ['What is the area of a circle with radius 2 kg?','unknown'],
 ['Calculate the force on a 5 kg object including friction at 3 m/s²','unsupported'],
])add('guard',q,null,status)
// Fixed factual checks supplement generated numeric families.
for(const [country,capital] of [
 ['France','Paris'],['Germany','Berlin'],['Italy','Rome'],['Spain','Madrid'],
 ['Portugal','Lisbon'],['Brazil','Brasília'],['Argentina','Buenos Aires'],
 ['Egypt','Cairo'],['Kenya','Nairobi'],['Nigeria','Abuja'],['Ghana','Accra'],
 ['Norway','Oslo'],['Sweden','Stockholm'],['Finland','Helsinki'],['Denmark','Copenhagen'],
 ['China','Beijing'],['India','New Delhi'],['Japan','Tokyo'],['South Korea','Seoul'],
 ['Thailand','Bangkok'],['Vietnam','Hanoi'],['Nepal','Kathmandu'],
 ['New Zealand','Wellington'],['Mexico','Mexico City'],['Peru','Lima'],
 ['Chile','Santiago'],['Austria','Vienna'],['Ireland','Dublin'],
 ['Greece','Athens'],['Poland','Warsaw'],['Romania','Bucharest'],['Ukraine','Kyiv'],
])add('factual', 'Name the capital of '+country, new RegExp('^'+capital.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace('Brasilia','Bras[ií]lia').replace('Kyiv','(?:Kyiv|Kiev)')+' is the capital of ', 'i'));
for(const [element,symbol,z] of [
 ['hydrogen','H',1],['helium','He',2],['carbon','C',6],['nitrogen','N',7],['oxygen','O',8],
 ['sodium','Na',11],['magnesium','Mg',12],['iron','Fe',26],['copper','Cu',29],['silver','Ag',47],
 ['iodine','I',53],['tungsten','W',74],['gold','Au',79],['mercury','Hg',80],['uranium','U',92],
]){add('factual','Give the chemical symbol for '+element,new RegExp('^'+symbol+'$'));add('factual','Give the atomic number for '+element,''+z)}
for(const [q,e] of [
 ['Who wrote The Hobbit?',/Tolkien/],['Who wrote Frankenstein?',/Mary Shelley/],
 ['Who painted Guernica?',/Picasso/],['Who composed The Four Seasons?',/Vivaldi/],
 ['What is the currency of Brazil?',/Brazilian real/],['What is the currency of Switzerland?',/Swiss franc/],
 ['What does HTML stand for?',/hypertext markup language/i],['What does RAM stand for?',/random access memory/i],
 ['Who was president of the United States in 1863?',/Abraham Lincoln/],
 ['Who was prime minister of Australia in 1985?',/Bob Hawke/],
 ['What does Mars orbit?',/Sun/],['What does Jupiter orbit?',/Sun/],
 ['What is the density of copper?',/8960 kg\/m³/],
 ['Which is denser, lead or aluminium?',/lead is denser/],
])add('factual',q,e);
// Synthetic package only: exercise installation, ambiguous labels and lookup routes without networking.
vm.runInContext(`installCompiledKnowledge({version:1,source:'Wikidata CC0',records:[
 ['Testland','capital','Test City','Geography','https://www.wikidata.org/entity/Q999999991'],
 ['Testland','continent','Test East','Geography','https://www.wikidata.org/entity/Q999999991'],
 ['Testland','continent','Test West','Geography','https://www.wikidata.org/entity/Q999999991'],
 ['Test Planet','orbits','Test Star','Astronomy','https://www.wikidata.org/entity/Q999999992'],
 ['Ambiguousland','capital','A','Geography','https://www.wikidata.org/entity/Q999999993'],
 ['Ambiguousland','capital','B','Geography','https://www.wikidata.org/entity/Q999999994']
 ]})`,ctx);
add('bundle','What is the capital of Testland?',/Test City/);
add('bundle','What continent is Testland in?',/^Test East, Test West$/);
add('bundle','What does Test Planet orbit?',/Test Star/);
add('bundle','What is the capital of Ambiguousland?',null,'unknown');
// Independent event and geography examples, including the reported production failure.
for(const [q,e] of [
 ['When did the first fleet come to Australia',/18 January 1788/],
 ['What year did the First Fleet arrive in Australia?',/18 January 1788/],
 ['Where did the First Fleet arrive?',/Botany Bay/],
 ['When did the First Fleet leave England?',/13 May 1787/],
 ['When did the First Fleet reach Sydney Cove?',/26 January 1788/],
 ['When did Australia become a federation?',/1 January 1901/],
 ['When was the UN founded?',/24 October 1945/],
 ['When was the UN Charter signed?',/26 June 1945/],
 ['When was the UDHR adopted?',/10 December 1948/],
 ['When did Sputnik launch?',/4 October 1957/],
 ['When did Yuri Gagarin orbit Earth?',/12 April 1961/],
 ['When did Apollo 11 return to Earth?',/24 July 1969/],
 ['When did the Berlin Wall come down?',/9 November 1989/],
 ['When did Germany reunify?',/3 October 1990/],
 ['When was the Maastricht Treaty signed?',/7 February 1992/],
 ['When were euro banknotes introduced?',/1 January 2002/],
 ['When did euro launch?',/1 January 1999/],
 ['When did Nelson Mandela become president?',/10 May 1994/],
 ['When did South Africa hold its first democratic elections?',/27 April 1994/],
 ['When did America declare independence?',/4 July 1776/],
 ['When was the United States Constitution signed?',/17 September 1787/],
 ['When did India gain independence?',/15 August 1947/],
 ['When did India become a republic?',/26 January 1950/],
 ['When did Singapore become independent?',/9 August 1965/],
 ['When did Canada confederate?',/1 July 1867/],
 ['Which came first, Canadian Confederation or Australian Federation?',/^Canadian Confederation occurred first/],
 ['How many days between First Fleet arrival at Botany Bay and Establishment of the Sydney Cove settlement?',/^8 days elapsed/],
 ['How many days between independence of India and independence of Singapore?',/^6569 days elapsed/],
 ['What is the official name of Japan?',/^Japan$/],
 ['What is the currency code of Switzerland?',/^CHF$/],
 ['What is the ISO alpha-3 code of Australia?',/^AUS$/],
 ['What is the ISO alpha-2 code of Canada?',/^CA$/],
 ['What is the internet domain of France?',/^\.fr$/],
 ['What is the region of Kenya?',/^Africa$/],
 ['What is the subregion of Japan?',/^Eastern Asia$/],
 ['What languages are official in Canada?',/English.*French|French.*English/],
 ['Which countries border New Zealand?',/no recorded land borders/],
 ['Which countries border Portugal?',/Spain/],
 ['Is Bolivia landlocked?',/^Yes/],
 ['Is Australia landlocked?',/^No/],
 ['Which country has a larger land area, Canada or Japan?',/^Canada has the larger/],
 ['What is the capital of Vanuatu?',/Port Vila/],
 ['What is the currency of Botswana?',/pula/i],
])add('new independent',q,e);
// Confirm complete installed pack integrity and exercising every entity by its code.
const countryJson=JSON.parse(fs.readFileSync('knowledge/countries-core.json','utf8'));
const eventJson=JSON.parse(fs.readFileSync('knowledge/events-core.json','utf8'));
assert.deepEqual(JSON.parse(vm.runInContext('JSON.stringify(countryPack)',ctx)),countryJson);
assert.deepEqual(JSON.parse(vm.runInContext('JSON.stringify(historicalEvents)',ctx)),eventJson);
for(const e of eventJson){
 assert.equal(new Date(e[1]).toISOString().slice(0,10),e[1]);
 assert.match(e[5],/^https:\/\//);
 add('event integrity','Date of '+e[0],new RegExp(e[1].slice(0,4)));
}
for(const r of countryJson.records){
 add('country integrity','What is the ISO alpha-3 code of '+r.a+'?',new RegExp('^'+r.b+'$'));
}
assert.equal(new Set(cases.map(x=>x.q)).size,cases.length);
const totals={}, failures=[];
for(const c of cases){
 let r;try{r=ctx.ask(c.q)}catch(e){r={status:'exception',message:String(e)}}
 const good=c.status?r.status===c.status:['solved','explanation','conversation'].includes(r.status)&&(c.expected instanceof RegExp?c.expected.test(r.message):r.message.toLowerCase()===c.expected.toLowerCase());
 const t=totals[c.category]??={pass:0,total:0};t.total++;if(good)t.pass++;else failures.push({...c,expected:String(c.expected),actual:r.message,actualStatus:r.status});
}
console.log(JSON.stringify({totals,passed:cases.length-failures.length,total:cases.length,failures:failures.slice(0,18)},null,2));
if(failures.length)process.exitCode=1;

