const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const html=fs.readFileSync(process.argv[2] || 'index.html','utf8');
const between=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);assert.ok(i>=0&&j>i,'Source boundaries: '+a);return html.slice(i,j)};
const domain=between('const domains=',';')+';';
const engine=between('const groups=','let x=0')+domain+between('function physicsReason','const importInput')+between('/* BUILD_KNOWLEDGE_START */','/* BUILD_KNOWLEDGE_END */');
const ctx=vm.createContext({console,fetch:async path=>{if(!fs.existsSync(path))return {ok:false};return {ok:true,json:async()=>JSON.parse(fs.readFileSync(path,'utf8')),arrayBuffer:async()=>{let b=fs.readFileSync(path);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}}}});
vm.runInContext(engine+'\nthis.ask=reason; this.askAsync=answerQuestion;',ctx);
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
// Test lexical routing with genuine samples from the declared open dictionaries.
const lexicalFixture={"a":{"algorithm":[[["noun","a precise rule (or set of rules) specifying how to solve some problem",["algorithmic rule","algorithmic program"]]],["AE1 L G ER0 IH2 DH AH0 M"]]},"e":{"etymology":[[["noun","the study of the sources and development of words",[]],["noun","a history of a word",[]]],["EH2 T AH0 M AA1 L AH0 JH IY0","EH2 T IH0 M AA1 L AH0 JH IY0"]]},"b":{"biology":[[["noun","the science that studies living organisms",["biological science"]],["noun","all the plant and animal life of a particular region",["biota"]],["noun","characteristic life processes and phenomena of living organisms",[]]],["B AY0 AA1 L AH0 JH IY0"]]},"t":{"telephone":[[["noun","electronic equipment that converts sound into electrical signals that can be transmitted over distances and then converts received signals back into sounds",["phone"]],["noun","transmitting speech at a distance",["telephony"]],["verb","get or try to get into communication (with someone) by telephone",["call"]]],["T EH1 L AH0 F OW2 N"]],"transport":[[["noun","the act of moving something from one location to another",["transfer"]],["noun","the commercial enterprise of moving goods and materials",["transportation"]],["noun","something that serves as a means of transportation",["conveyance"]],["noun","a mechanism that transports magnetic tape across the read/write heads of a tape playback/recorder",["tape drive","tape transport"]],["noun","an exchange of molecules (and their kinetic energy and momentum) across the boundary between adjacent layers of a fluid or across cell membranes",[]],["noun","a state of being carried away by overwhelming emotion",["exaltation","ecstasy","rapture","raptus"]],["verb","send from one person or place to another",["transfer"]],["verb","move while supporting, either in a vehicle or in one's hands or on one's body",["carry"]],["verb","hold spellbound",["delight","enchant","enrapture","enthrall","ravish","enthral"]],["verb","transport commercially",["ship","send"]],["verb","move something or somebody around",[]]],["T R AE0 N S P AO1 R T","T R AE1 N S P AO0 R T"]]},"q":{"quixotic":[[["adjective","not sensible about practical matters",["wild-eyed"]]],["K W IH0 K S AA1 T IH0 K"]]},"s":{"serendipity":[[["noun","good luck in making unexpected and fortunate discoveries",[]]],["S EH2 R AH0 N D IH1 P IH0 T IY0"]]},"u":{"ubiquitous":[[["adjective","being present everywhere at once",["omnipresent"]]],["Y UW0 B IH1 K W IH0 T AH0 S"]]},"l":{"lead":[[["verb","move ahead (of others) in time or space",["precede"]],["verb","travel in front of",["head"]],["verb","take somebody somewhere",["take"]],["verb","be in charge of",["head"]],["verb","be conducive to",["contribute"]],["verb","have as a result or residue",["leave"]],["verb","tend to or result in",[]],["verb","stretch out over a distance, space, time, or scope",["pass"]],["verb","lead, extend, or afford access",["go"]],["verb","cause something to pass or lead somewhere",["run"]],["verb","be ahead of others",["top"]],["noun","the playing of a card to start a trick in bridge",[]],["noun","a position of leadership, especially in the phrase 'take the lead'",[]],["noun","a jumper that consists of a short piece of wire",["jumper cable","jumper lead","booster cable"]],["noun","mixture of graphite with clay in different degrees of hardness",["pencil lead"]],["noun","thin strip of metal used to separate lines of type in printing",["leading"]],["noun","restraint consisting of a rope (or light chain) used to restrain an animal",["leash"]],["noun","the timing of ignition relative to the position of the piston in an internal-combustion engine",["spark advance"]],["noun","an advantage held by a competitor in a race",[]],["noun","evidence pointing to a possible solution",["track"]],["noun","the introductory section of a story",["lead-in","lede"]],["noun","a news story of major importance",["lead story"]],["noun","an indication of potential opportunity",["wind"]],["noun","in baseball or softball, the position taken by a base runner preparing to advance to the next base",[]],["noun","an actor who plays a principal role",["star","principal"]],["noun","(sports) the score by which a team or individual is winning",[]],["noun","the angle between the direction a gun is aimed and the position of a moving target (correcting for the flight time of the missile)",[]],["noun","a soft heavy toxic malleable metallic element",[]],["verb","cause to undertake a certain action",[]],["verb","preside over",["chair"]],["verb","lead, as in the performance of a composition",["conduct"]]],["L EH1 D","L IY1 D"]]},"r":{"read":[[["noun","something that is read",[]],["verb","make sense of a language",["translate","understand","interpret"]],["verb","to be a student of a certain subject",["study"]],["verb","to hear and understand",[]],["verb","interpret something in a certain way",["take"]],["verb","interpret something that is written or printed",[]],["verb","look at, interpret, and say out loud something that is written or printed",[]],["verb","interpret the significance of, as of palms, tea leaves, intestines, the sky",[]],["verb","obtain data from magnetic tapes",["scan"]],["verb","indicate a certain reading",["record"]],["verb","audition for a stage role by reading parts of a role",[]],["verb","have or contain a certain wording or form",["say"]]],["R EH1 D","R IY1 D"]],"run":[[["verb","be affected by",[]],["verb","have a particular form",["go"]],["verb","change or be different within limits",["range"]],["noun","a score in baseball made by a runner touching all four bases safely",["tally"]],["noun","the act of running",["running"]],["noun","a regular trip",[]],["noun","a short trip",[]],["noun","(American football) a play in which a player attempts to carry the ball through or past the opposing team",["running","running play","running game"]],["noun","the act of testing something",["test","trial"]],["noun","an unbroken chronological sequence",[]],["noun","the pouring forth of a fluid",["discharge"]],["noun","a row of unravelled stitches",["ladder","ravel"]],["noun","a race run on foot",["footrace","foot race"]],["noun","a race between candidates for elective office",["campaign","political campaign"]],["noun","an unbroken series of events",["streak"]],["noun","a small stream",["rill","rivulet","runnel","streamlet"]],["noun","the production achieved during a continuous period of operation (of a machine or factory etc.)",[]],["noun","unrestricted freedom to use",[]],["noun","the continuous period of time during which something (a machine or a factory) operates or continues in operation",[]],["verb","become undone",["unravel"]],["verb","come unraveled or undone as if by snagging",["ladder"]],["verb","reduce or cause to be reduced from a solid to a liquid state, usually by heating",["melt","melt down"]],["verb","cause to perform",[]],["verb","progress by being changed",["move"]],["verb","change from one state to another",[]],["verb","compete in a race",["race"]],["verb","run, stand, or compete for an office or a position",["campaign"]],["verb","pursue for food or sport (as of wild animals)",["hunt","hunt down","track down"]],["verb","pass over, across, or through",["pass"]],["verb","perform as expected when applied",["go","work","function","operate"]],["verb","be operating, running or functioning",[]],["verb","carry out",["take"]],["verb","cause to emit recorded audio or video",["play"]],["verb","include as the content",["carry"]],["verb","travel a route regularly",["ply"]],["verb","cover by running",[]],["verb","move fast by using one's feet, with one foot off the ground at any given time",[]],["verb","travel rapidly, by any (unspecified) means",[]],["verb","run with the ball",[]],["verb","keep company",["consort"]],["verb","sail before the wind",[]],["verb","be diffused",["bleed"]],["verb","move along, of liquids",["course","flow","feed"]],["verb","flee",["escape"]],["verb","cause an animal to move fast",[]],["verb","move about freely and without restraint, or act as if running around in an uncontrolled way",[]],["verb","deal in illegally, such as arms or liquor",["black market"]],["verb","set animals loose to graze",[]],["verb","direct or control",["operate"]],["verb","make without a miss",[]],["verb","carry out a process or program, as on a computer or a machine",["execute"]],["verb","occur persistently",[]],["verb","continue to exist",["persist","endure","prevail","die hard"]],["verb","extend or continue for a certain period of time",["run for"]],["verb","stretch out over a distance, space, time, or scope",["pass"]],["verb","cause something to pass or lead somewhere",["lead"]],["verb","have a tendency or disposition to do or be something",["lean","incline","tend","be given"]]],["R AH1 N"]]},"c":{"cat":[[["noun","feline mammal usually having thick soft fur and no ability to roar: domestic cats",["true cat"]],["noun","any of several large cats typically able to roar and living in the wild",["big cat"]],["noun","a large tracked vehicle that is propelled by two endless metal belts",[]],["noun","a whip with nine knotted cords",["cat-o'-nine-tails"]],["noun","the leaves of the shrub Catha edulis which are chewed like tobacco or used to make tea",[]],["noun","a spiteful woman gossip",[]],["noun","an informal term for a youth or man",["guy","hombre","bozo"]],["verb","to eject the contents of the stomach through the mouth",["cast"]],["verb","to beat with a cat-o'-nine-tails",[]]],["K AE1 T"]]},"d":{"dog":[[["noun","a member of the genus Canis (probably descended from the common wolf) that has been domesticated by man since prehistoric times",["domestic dog"]],["noun","metal supports for logs in a fireplace",["andiron","firedog"]],["noun","a hinged catch that fits into a notch of a ratchet to move a wheel forward or prevent it from moving backward",["click"]],["noun","a smooth-textured sausage of minced beef or pork usually smoked",["frank","frankfurter","hotdog","hot dog","wiener","wienerwurst","weenie"]],["noun","someone who is morally reprehensible",["hound"]],["noun","informal term for a man",[]],["noun","a dull unattractive unpleasant girl or woman",["frump"]],["verb","go after with the intent to catch",["tag"]]],["D AO1 G"]],"dictionary":[[["noun","a reference book containing an alphabetical list of words with information about them",["lexicon"]]],["D IH1 K SH AH0 N EH2 R IY0"]]},"h":{"hello":[[["noun","an expression of greeting",["hullo","hi","howdy","how-do-you-do"]]],["HH AH0 L OW1","HH EH0 L OW1"]]},"p":{"photosynthesis":[[["noun","synthesis of compounds with the aid of radiant energy, especially in plants",[]]],["F OW2 T OW0 S IH1 N TH AH0 S IH0 S"]]}};
for(const [shard,entries] of Object.entries(lexicalFixture))vm.runInContext('installLexiconShard('+JSON.stringify(shard)+','+JSON.stringify({version:1,shard,entries})+')',ctx);
for (const [q,e] of [
 ['Define quixotic',/not sensible about practical matters/],
 ['What does serendipity mean?',/unexpected and fortunate discoveries/],
 ['What is the meaning of ubiquitous?',/present everywhere/],
 ['Definition of etymology',/sources and development of words/],
 ['Define dictionary',/alphabetical list/],
 ['Define hello',/expression of greeting/],
 ['Define photosynthesis',/radiant energy/],
 ['What does algorithm mean?',/precise rule/],
 ['How do you pronounce lead?',/L EH1 D[\s\S]*L IY1 D/],
 ['How is read pronounced?',/R EH1 D[\s\S]*R IY1 D/],
 ['Pronunciation of quixotic',/K W IH0 K S AA1 T IH0 K/],
 ['What is the etymology of algorithm?',/al-Khwārizmī/],
 ['Where does the word biology come from?',/bíos/],
 ['What is the Latin root of transport?',/portāre/],
 ['Why is it called telephone?',/tele-/],
 ['What are synonyms for algorithm?',/algorithmic rule/]
])add('dictionary',q,e);
add('dictionary guard','How do you pronounce zxqwerty?',null,'unknown');
vm.runInContext(`installRootShard('s',{version:1,shard:'s',entries:{'synthetic root test':[[['testform','Latin'],['olderform','Ancient Greek']]]}})`,ctx);
vm.runInContext(`installRootShard('t',{version:1,shard:'t',entries:{testform:{origins:[],derived:[['synthetic root test','testform','Latin']]}}})`,ctx);
add('dictionary','What words derive from testform?',/synthetic root test/);
add('dictionary','What is the origin of synthetic root test?',/testform \(Latin\).*olderform \(Ancient Greek\)/);
// Check full source shard integrity when built data is present (CI).
if(fs.existsSync('lexicon/manifest.json')){
 const manifest=JSON.parse(fs.readFileSync('lexicon/manifest.json','utf8'));let definitions=0,pronunciations=0,headwords=0,senses=0,variants=0;
 for(const shard of 'abcdefghijklmnopqrstuvwxyz'.split('').concat('misc')){
  const data=JSON.parse(fs.readFileSync('lexicon/'+shard+'.json','utf8'));
  assert.equal(data.shard,shard);headwords+=Object.keys(data.entries).length;
  for(const [word,r] of Object.entries(data.entries)){assert.equal(/^[a-z]/.test(word)?word[0]:'misc',shard);assert.equal(r.length,2);if(r[0].length){definitions++;senses+=r[0].length}if(r[1].length){pronunciations++;variants+=r[1].length}}
 }
 assert.deepEqual({definitions,pronunciations,headwords,senses,variants},manifest.counts);
 console.log('Validated full lexical corpus:',headwords,'headwords');
}
if(fs.existsSync('lexicon/roots/manifest.json')){
 const manifest=JSON.parse(fs.readFileSync('lexicon/roots/manifest.json','utf8'));let origins=0,derived=0;
 for(const shard of 'abcdefghijklmnopqrstuvwxyz'.split('').concat('misc')){
  const data=JSON.parse(fs.readFileSync('lexicon/roots/'+shard+'.json','utf8'));assert.equal(data.shard,shard);
  for(const [word,row] of Object.entries(data.entries)){assert.equal(/^[a-z]/.test(word)?word[0]:'misc',shard);assert.ok(Array.isArray(row.origins)&&Array.isArray(row.derived));if(row.origins.length)origins++;if(row.derived.length)derived++}
 }
 assert.equal(origins,manifest.headwords);assert.equal(derived,manifest.root_forms_with_derivatives);
 console.log('Validated etymology corpus:',origins,'English headwords and',derived,'root forms');
 const actual=JSON.parse(fs.readFileSync('lexicon/roots/e.json','utf8'));
 vm.runInContext('installRootShard("e",'+JSON.stringify({version:1,shard:'e',entries:{etymology:actual.entries.etymology}})+')',ctx);
 add('live root corpus','What is the etymology of etymology?',/Ancient Greek/);
 add('live root corpus','What words derive from etymology?',/etymological/);
}
for(const [q,e] of [
 ['Calculate electrical power at 12 V and 2 A',/^24 W\./],
 ['Calculate current from 24 V and 6 ohms',/^4 A\./],
 ['Find resistance given 12 V and 2 A',/^6 Ω\./],
 ['Calculate pressure from 500 N of force over 0.25 m²',/^2000 Pa\./],
 ['Find mass given density 2 g/cm³ and volume 500 ml',/^1 kg\./],
 ['Calculate flow rate through 0.03 m² at 2 m/s',/^0\.06 m³\/s\./],
 ['Calculate torque with a perpendicular force of 15 N and lever arm of 2 m',/^30 N·m\./],
 ['Calculate energy at 2 kW over 3 hours',/^21600000 J\./],
 ['Calculate electrical power with 12 V and 6 ohms',/^24 W\./],
 ['Calculate energy with 12 V and 6 ohms over 10 s',/^240 J\./],
 ['Calculate volume with 2 m² at 3 m/s over 4 s',/^24 m³\./],
 ['Calculate mass given density 1000 kg/m³ and flow 2 l/s over 3 s',/^6 kg\./],
 ['Convert 1 m³ to litres','1000 l'],
 ['Convert 0 °C to °F','32 °F'],
 ['Convert 100 °C to K','373.15 K'],
 ['Convert 10 mW to W','0.01 W'],
 ['Convert 2 MW to W','2000000 W'],
 ['Convert 3 km² to hectares','300 ha'],
 ['What weekday was 2024-02-29?','Thursday'],
 ['How many days between 2024-02-28 and 2024-03-01?','2 days'],
 ['Is 1900 a leap year?','No, 1900 is not a leap year.'],
 ['Is 2000 a leap year?','Yes, 2000 is a leap year.']
])add('engineering',q,e);
for(const [q,status] of [
 ['Convert -300 °C to K','invalid'],
 ['Calculate torque with 15 N and 2 m','missing'],
 ['Calculate pressure with 0 m² and 10 N','invalid'],
 ['Calculate electrical power at 12 V and 2 A with 0.8 power factor','unsupported'],
 ['Calculate pressure from 5 kg and 2 m²','missing'],
 ['How many days between 2023-02-29 and 2023-03-01?','invalid'],
 ['Calculate electrical power with 12 V and 3 A and 6 ohms','invalid']
])add('engineering guard',q,null,status);
for(let i=1;i<=30;i++){
 let v=i*6,r=i*3,j=i*2;
 add('engineering generated','Find current using '+v+' V and '+r+' ohms',/^2 A\./);
 add('engineering generated','Find electrical power using '+v+' V and '+r+' ohms',new RegExp('^'+v*2+' W\\.'));
 add('engineering generated','Calculate energy from '+j+' W for '+i+' seconds',new RegExp('^'+j*i+' J\\.'));
 add('engineering generated','Find density of a sample of '+i*3+' kg and '+i+' m³',/^3 kg\/m³\./);
}

// History/list routing and verified fixture examples.
const samplePeople=[['Albert Einstein','Physicist',1879,1955,'Ulm','Germany','Q937','1879-03-14','1955-04-18','Princeton']];
const install=(path,pack)=>vm.runInContext('installHistoryPack('+JSON.stringify(path)+','+JSON.stringify(pack)+')',ctx);
install('people/by-name/a',{version:1,source:'Test fixture',records:samplePeople});
install('people/manifest',{version:1,occupations:{physicist:{path:'people/occupations/physicist'}},countries:{germany:{path:'people/countries/germany'}}});
install('people/occupations/physicist',{version:1,source:'Test fixture',records:samplePeople});
install('people/countries/germany',{version:1,source:'Test fixture',records:samplePeople});
for(const [q,e] of [
 ['List all types of mechanical gears',/Spur gear[\s\S]*Hypoid gear[\s\S]*Planetary/],
 ['What are the types of gears?',/Herringbone gear/],
 ['Give me 3 types of gears',/^Mechanical gear classifications[\s\S]*3\. Double-helical gear\nShowing items 1–3/],
 ['List all chemical elements',/118\. Oganesson/],
 ['List 3 chemical elements starting at 4',/4\. Beryllium[\s\S]*6\. Carbon/],
 ['List types of bearings',/Ball bearing/],
 ['List all simple machines',/Inclined plane/],
 ['List types of triangles',/Scalene/],
 ['List chemical bonds',/Covalent/],
 ['List states of matter',/Plasma/],
 ['List types of rocks',/Metamorphic/],
 ['List logic gates',/XOR/],
 ['List data structures',/Hash table/],
 ['List sorting algorithms',/Quicksort/],
 ['List all planets',/8\. Neptune/],
 ['List taxonomic ranks',/Species/],
 ['List energy forms',null],
 ['List renewable energy sources',/Geothermal/],
 ['List blood cells',/Red blood cells/],
 ['List programming languages',/Python/],
 ['List countries in Africa',/Kenya/],
 ['List capitals in Asia',/Japan — Tokyo/],
 ['List prime ministers of Australia',/Edmund Barton/],
 ['List presidents of the United States',/George Washington/],
 ['Who was the prime minister of the UK in 1942?',/Winston Churchill/],
 ['Who was the prime minister of Canada in 1942?',/William Lyon Mackenzie King/],
 ['Who was the prime minister of India in 1950?',/Jawaharlal Nehru/],
 ['When was Albert Einstein born?',/1879-03-14/],
 ['When did Albert Einstein die?',/1955-04-18/],
 ['Where was Albert Einstein born?',/Ulm/],
 ['Where did Albert Einstein die?',/Princeton/],
 ["What was Albert Einstein's occupation?",/Physicist/],
 ['Who was Albert Einstein?',/Physicist[\s\S]*1879-03-14/],
 ['List physicists',/Albert Einstein/],
 ['List people born in Germany',/Albert Einstein/],
 ['List nouns starting with a',/algorithm/]
])if(e)add('historical and list',q,e);
for(const domain of ['Physics','Knowledge','Language','Inference','Mathematics','Validation','Chemistry','Biology','Astronomy','Geometry','Computer science','Engineering','Geography','History','Civics','Identity'])add('discipline list','List '+domain+' terms',new RegExp('^'+domain+' knowledge graph'));
add('list guard','List types of imaginary trinket',null,'unknown');
const sampleTimeline={version:1,source:'Fixture from Wikipedia timeline',records:[[1889,3,31,'The Eiffel Tower is officially opened.','https://en.wikipedia.org/wiki/March_31']]};
const samplePeriods={version:1,source:'PeriodO fixture',records:[['p0244q7v2hf',['Etruscan'],'616 B.C.','509 B.C.','pre-Roman Italy',['Italy'],'The Oxford classical dictionary.','http://www.worldcat.org/oclc/783109160']]};
for(const [path,sample,min] of [['timeline',sampleTimeline,6000],['periods',samplePeriods,1700]]){
 let file='history/'+path+'.json',pack=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):sample;
 if(fs.existsSync(file))assert.ok(pack.records.length>=min);
 install(path,pack);
}
add('history lookup','What happened on 1889-03-31?',/Eiffel Tower/);
add('history lookup','List historical events in 1889',/Eiffel Tower/);
add('history lookup','When did the Eiffel Tower open?',/1889-03-31/);
add('history lookup','When was the Etruscan in Italy?',/616 B.C.[\s\S]*509 B.C./);
add('history lookup','List historical periods in Italy',/Etruscan/);
if(fs.existsSync('history/people/manifest.json')){
 const man=JSON.parse(fs.readFileSync('history/people/manifest.json','utf8'));
 let count=0;for(const k of man.nameShards){const pack=JSON.parse(fs.readFileSync('history/people/by-name/'+k+'.json','utf8'));count+=pack.records.length;if(k==='m')install('people/by-name/'+k,pack)}
 assert.equal(count,man.count);assert.ok(count>=10000);assert.ok(Object.keys(man.occupations).length>20);
 add('real biography','When was Marie Curie born?',/1867/);
 console.log('Verified person index records:',count,'occupations:',Object.keys(man.occupations).length,'countries:',Object.keys(man.countries).length);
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



// Exercise the public async answer path, not just the legacy synchronous matcher.
(async()=>{
 const checks=[
 ['hey can you tell me capital of Japna',/Tokyo/],
 ['capital france',/Paris/],
 ['Frnace capital',/Paris/],
 ['what is the capital of Austarlia?',/Canberra/],
 ['what is the capital of Austrlia?',null,'unknown'],
 ['what is the capital of Canad?',/Ottawa/],
 ['capital of Germnay',/Berlin/],
 ['japan money',/yen/i],
 ['what money do they use in Switzerland?',/franc/i],
 ['Brazil currency pls',/real/i],
 ['what currency does India use?',/rupee/i],
 ['what language do they speak in Japan',/Japanese/],
 ['official languages canada',/English.*French|French.*English/],
 ['how big is australia',/km²/],
 ['what country is Tokyo the capital of',/Japan/],
 ['country code kenya',/KE/],
 ['continent of brazil',/South America/],
 ['what is the atomic number of oxyegn',/^8$/],
 ['hydrogen proton number',/^1$/],
 ['how many protons does nitrogen have',/^7$/],
 ['how many protons does carbon have',/^6$/],
 ['how many protons does sodium have',/^11$/],
 ['gold symbol',/^Au$/],
 ['symbo'+'l of silver',/^Ag$/],
 ['atomic number heliun',/^2$/],
 ['chemical symbol of magnesum',/^Mg$/],
 ['how dense is steel',/7850/],
 ['aluminum density',/2700/],
 ['density of coppper',/8960/],
 ['iron material class',/metal/],
 ["young's modulus steel",/200 GPa/],
 ['what is the density of titaniun',/4500/],
 ['who was aussie pm back in 1937',/Joseph Lyons/],
 ['PM UK 1942',/Winston Churchill/],
 ['canada pm 1942',/William Lyon Mackenzie King/],
 ['prime minister india 1950',/Jawaharlal Nehru/],
 ['us president 1962',/John F. Kennedy/],
 ['albert einstein birthday',/1879/],
 ['albert einstein died when',/1955/],
 ['albert einstein born where',/Ulm/],
 ['albert einstein died where',/Princeton/],
 ["albert einstein's job",/Physicist/],
 ['what did Albert Einstein do for a living',/Physicist/],
 ['what kinds of mechanical gears are there',/Herringbone gear/],
 ['all types of gears',/Spur gear/],
 ['gear types',/Spur gear/],
 ['what sorts of rocks exist',/Metamorphic/],
 ['what types of bearings do we have',/Ball bearing/],
 ['show me all kinds of triangles',/Scalene/],
 ['types of logic gates',/XOR/],
 ['what types of chemical bonds are there',/Covalent/],
 ['list 5 physicists born in Germany',/Albert Einstein/],
 ['history of 1889',/Eiffel Tower/],
 ['what happened back in the year 1889',/Eiffel Tower/],
 ['how much does 10 litres steel weigh',/78.5 kg/],
 ['how much would 2 m3 of copper weigh',/17920 kg/],
 ['how much would a steel cube 20cm weigh',/62.8 kg/],
 ['what is the mass of a solid aluminium cube with a side length of 10 cm',/2.7 kg/],
 ['calculate mass of a copper cube measuring 2 m on each side',/71680 kg/],
 ['find the mass of a gold cube 5 mm per side',/0.0024125 kg/],
 ['how fast am i going if i travel 100 m in 10 seconds',/10 m\/s/],
 ['how fast is it if it travels 50 m in 5 s',/10 m\/s/],
 ['how many 25 cm in m',/^0.25 m$/],
 ['100 km to m pls',/^100000 m$/],
 ['10 mm in cm',/^1 cm$/],
 ['could you calculate 9 times 7 please',/^63$/],
 ['20 plus 5 equals what',/^25$/],
 ['algorithm meaning',/rule|procedure/i],
 ['algorithm pronunciation',/pronunciation/i],
 ['algorithm word origin',/Khwar|Khwār|Latin|Arabic/i],
 ['when was Albert Einsten born',/1879/],
 ['who was Albert Einstein and when was he born and where did he die',/Physicist[\s\S]*1879[\s\S]*Princeton/],
 ['capital of Japan and what is its currency',/Tokyo[\s\S]*yen/i],
 ['what is its currency',null,'unknown'],
 ['when was he born',null,'unknown'],
 ['how much would a steel cube 0 cm weigh',null,'invalid'],
 ['capital of imaginaryland',null,'unknown'],
 ['types of imaginary gears invented yesterday',null,'unknown'],
 ['what is the capital of france excluding paris',null,'unknown'],
 ['convert 20 kg to m',null,'invalid']
 ];
 const sequences=[
 [['What is the capital of Japan',/Tokyo/],['and France',/Paris/],['what money do they use',/Euro/i],['what about its official languages',/French/i]],
 [['Who was Albert Einstein',/Physicist/],['when was he born',/1879/],['and where was he born',/Ulm/],['what did he do for work',/Physicist/],['when did he die',/1955/]],
 [['Define algorithm',/rule|procedure/i],['how do you pronounce it',/pronunciation/i],['where does it come from',/Latin|Arabic|Khw/i]],
 [['What is the atomic number of gold',/^79$/],['what about silver',/^47$/],['its symbol',/^Ag$/]],
 [['Who was the prime minister of Australia in 1937',/Joseph Lyons/],['what about 1943',/John Curtin/]],
 [['Convert 1 km to m',/^1000 m$/],['in cm',/^100000 cm$/]],
 [['List 3 chemical elements',/3\. Lithium/],['next 3',/4\. Beryllium[\s\S]*6\. Carbon/]],
 [['What is the density of steel',/7850/],['mass of 3 litres',/23.55 kg/]]
 ];
 let total=0,failed=[];async function check(q,expect,status,context){total++;let r;try{r=await ctx.askAsync(q,context)}catch(e){r={status:'exception',message:String(e)}}if(status?r.status!==status:!['solved','explanation','conversation'].includes(r.status)||!expect.test(r.message))failed.push({q,expected:status||String(expect),actual:r.message,status:r.status,interpretation:r.interpretedAs});return r}
 for(const [q,e,s] of checks)await check(q,e,s,null);
 for(const seq of sequences){let context=null;for(const [q,e] of seq){let r=await check(q,e,null,context);context=r.topic||null}}
 console.log(JSON.stringify({comprehension:{passed:total-failed.length,total,failures:failed}},null,2));if(failed.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
