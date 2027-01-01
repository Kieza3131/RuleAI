// Local instruction execution. Typed operations are distinct from factual inference.
// Small curated example sets support random selection; they are not comprehensive rankings.
const instructionExamples=[
 ['animal|animals','Otter|Fox|Dolphin|Elephant|Giraffe|Panda|Koala|Rabbit|Penguin|Kangaroo|Zebra|Tiger|Lion|Wolf'],
 ['mammal|mammals','Elephant|Dolphin|Bat|Whale|Giraffe|Koala|Otter|Rhinoceros'],
 ['bird|birds','Robin|Sparrow|Eagle|Parrot|Kingfisher|Pelican|Heron|Owl|Finch'],
 ['fish','Salmon|Tuna|Trout|Clownfish|Barracuda|Guppy|Cod'],
 ['reptile|reptiles','Gecko|Iguana|Python|Tortoise|Chameleon|Crocodile'],
 ['big cat|big cat animal|big cats','Lion|Tiger|Leopard|Jaguar'],
 ['insect|insects','Butterfly|Dragonfly|Ladybird|Beetle|Ant|Bee|Cricket'],
 ['butterfly|butterflies','Monarch|Swallowtail|Morpho|Admiral|Painted lady'],
 ['flower|flowers','Rose|Tulip|Daisy|Orchid|Lily|Peony|Sunflower|Lavender|Carnation|Iris'],
 ['rose|roses','Floribunda|Grandiflora|Damask|Bourbon|Alba|Moss|Gallica'],
 ['tree|trees','Oak|Maple|Birch|Cedar|Pine|Elm|Willow|Eucalyptus'],
 ['fruit|fruits','Apple|Banana|Orange|Mango|Pear|Peach|Kiwi|Lemon|Plum'],
 ['vegetable|vegetables','Carrot|Spinach|Broccoli|Peas|Potato|Cabbage|Pumpkin'],
 ['colour|color|colours|colors','Crimson|Amber|Teal|Indigo|Violet|Azure|Coral|Jade'],
 ['shape|shapes|ornament shape|ornaments shape','Circle|Star|Heart|Diamond|Sphere|Bell|Crescent|Snowflake'],
 ['material|materials','Steel|Copper|Aluminium|Timber|Glass|Ceramic|Rubber|Granite'],
 ['metal|metals','Iron|Copper|Aluminium|Zinc|Titanium|Nickel|Silver|Gold'],
 ['vehicle|vehicles','Bicycle|Truck|Bus|Train|Tractor|Van|Motorcycle'],
 ['car|cars','Corolla|Civic|Camry|Mustang|Golf|Accord|Swift|Focus'],
 ['luxury car|luxury cars','Phantom|Ghost|Bentayga|Continental|Maybach|Panamera'],
 ['profession|professions|occupation|job','Architect|Engineer|Teacher|Carpenter|Chef|Designer|Scientist'],
 ['sport|sports','Cricket|Football|Tennis|Swimming|Cycling|Basketball|Rowing'],
 ['instrument|musical instrument','Piano|Violin|Guitar|Flute|Trumpet|Clarinet|Cello|Harp'],
 ['country|countries','Australia|Canada|Japan|France|Brazil|India|Kenya|Peru|Norway'],
 ['city|cities','Sydney|Tokyo|Paris|Rome|Lima|Nairobi|Lisbon|Cairo'],
 ['continent|continents','Africa|Asia|Europe|Oceania|Antarctica|North America|South America'],
 ['architecture|architectural style|architecture style','Gothic|Baroque|Romanesque|Brutalism|Neoclassical|Art Deco|Modernism'],
 ['landmark|landmarks|sightseeing|sight seeing|wonder of the world|wonder of the worlds|wonders of the world','Colosseum|Petra|Stonehenge|Taj Mahal|Pyramids|Angkor Wat'],
 ['scenery|landscape|landscapes|scene','Mountain|Forest|Meadow|Waterfall|Canyon|Desert|Lake|Valley'],
 ['ocean scene|ocean scenery|marine scene','Reef|Lagoon|Atoll|Seagrass|Tidepool|Coast|Kelp'],
 ['art|artwork|art work|art style','Watercolour|Impressionism|Cubism|Surrealism|Mosaic|Sculpture|Collage'],
 ['office setting|office settings|workspace','Studio|Library|Workshop|Desk|Boardroom|Study|Loft'],
 ['cup|coffee cup|cup style','Mug|Espresso|Dem itasse|Tumbler|Porcelain|Ceramic'.replace('Dem itasse','Demitasse')],
 ['holiday|holidays','Christmas|Easter|Diwali|Hanukkah|Halloween|Thanksgiving|Valentine’s Day'],
 ['holiday decoration|holiday decorations','Wreath|Garland|Lantern|Ribbon|Bauble|Star|Bell'],
 ['valentine|valentines|valentine’s day|valentine\'s day','Heart|Rose|Chocolate|Card|Ribbon|Bouquet|Cupid'],
 ['minimalist|minimalism|minimalist design','Minimalism|Monochrome|Geometry|Balance|Simplicity|Symmetry|Space'],
 ['zen|zen concept','Zazen|Mindfulness|Stillness|Meditation|Simplicity|Awareness'],
 ['company|companies|company logo|company logos|brand|brands','Toyota|Apple|Sony|Canon|Nike|Samsung|Adidas|Honda'],
 ['pokemon|pokémon|pokemon chibi|pokémon chibi','Pikachu|Eevee|Bulbasaur|Charmander|Squirtle|Piplup|Togepi|Jigglypuff'],
 ['anime character|anime characters','Totoro|Naruto|Goku|Luffy|Chihiro|Kiki'],
 ['little character animal|character animal','Mouse|Hamster|Rabbit|Squirrel|Hedgehog|Otter'],
 ['nutrition|healthy eating|nutrition health and wellness diet','Balanced eating|Mediterranean-style eating|Varied meals|Plant-rich eating'],
 ['weather|weather condition','Sunshine|Rain|Fog|Snow|Drizzle|Wind|Clouds']
];
const instExamples=new Map(instructionExamples.flatMap(([keys,items])=>keys.split('|').map(k=>[k,items.split('|')])));
function instReply(status,message,operation,extra={}){return semReply(status,message,[{id:'lang_intent',msg:'Local instruction: '+operation}],{},[],{operation,...extra})}
const instLanguageNames=['english','spanish','french','german','italian','portuguese','chinese','mandarin','arabic','japanese','korean','hindi'];
const instLanguageTable={
 english:['hello','good morning','good night','thank you','please','yes','no','goodbye','how are you?','i love you','excuse me','where is the station?'],
 spanish:['hola','buenos días','buenas noches','gracias','por favor','sí','no','adiós','¿cómo estás?','te quiero','perdón','¿dónde está la estación?'],
 french:['bonjour','bonjour','bonne nuit','merci','s’il vous plaît','oui','non','au revoir','comment allez-vous ?','je t’aime','excusez-moi','où est la gare ?'],
 german:['hallo','guten Morgen','gute Nacht','danke','bitte','ja','nein','auf Wiedersehen','wie geht es dir?','ich liebe dich','entschuldigung','wo ist der Bahnhof?'],
 italian:['ciao','buongiorno','buonanotte','grazie','per favore','sì','no','arrivederci','come stai?','ti amo','scusami','dov’è la stazione?'],
 portuguese:['olá','bom dia','boa noite','obrigado','por favor','sim','não','adeus','como você está?','eu te amo','com licença','onde fica a estação?'],
 chinese:['你好','早上好','晚安','谢谢','请','是','不','再见','你好吗？','我爱你','对不起','车站在哪里？'],
 arabic:['مرحبا','صباح الخير','تصبح على خير','شكرا','من فضلك','نعم','لا','وداعا','كيف حالك؟','أحبك','عذرا','أين المحطة؟'],
 japanese:['こんにちは','おはようございます','おやすみなさい','ありがとう','お願いします','はい','いいえ','さようなら','お元気ですか？','愛してる','すみません','駅はどこですか？'],
 korean:['안녕하세요','좋은 아침','안녕히 주무세요','감사합니다','부탁합니다','네','아니요','안녕히 가세요','어떻게 지내세요?','사랑해요','실례합니다','역이 어디에 있나요?'],
 hindi:['नमस्ते','सुप्रभात','शुभ रात्रि','धन्यवाद','कृपया','हाँ','नहीं','अलविदा','आप कैसे हैं?','मैं तुमसे प्यार करता हूँ','क्षमा करें','स्टेशन कहाँ है?']
};
function instLang(s){return s?.toLowerCase()==='mandarin'?'chinese':s?.toLowerCase()}
function instTextKey(s){return s.normalize('NFC').toLocaleLowerCase().replace(/[?!？؟.!。]+$/,'').replace(/’/g,"'").trim()}
function instTranslate(text,target,source){
 target=instLang(target);source=instLang(source);if(!instLanguageTable[target])return instReply('unsupported','I do not have an offline translation pack for that language.','translation');
 if(!text?.trim())return instReply('missing','Please provide the text to translate into '+target+'. I currently support common phrases locally, not unrestricted translation.','translation',{topic:{kind:'instruction',operation:'translate',target,source}});
 const parts=text.split(/(\r?\n)/),translated=[];
 for(const part of parts){if(!part.trim()){translated.push(part);continue}let hit=[];
  for(const [lang,values] of Object.entries(instLanguageTable)){if(source&&lang!==source)continue;for(let i=0;i<values.length;i++)if(instTextKey(part)===instTextKey(values[i]))hit.push(i)}
  const options=[...new Set(hit.map(i=>instLanguageTable[target][i]))];
  if(!options.length)return instReply('unsupported','I do not have a reliable offline translation for that text yet.','translation');
  translated.push(part.match(/^\s*/)[0]+options.join(' / ')+part.match(/\s*$/)[0]);
 }return instReply('solved',translated.join(''),'translation');
}
function instUnquote(s){s=s.trim();const pairs={'"':'"',"\u201c":"\u201d","\u2018":"\u2019","'":"'",'\x60':'\x60'};const close=pairs[s[0]];return close&&s.endsWith(close)?s.slice(1,-1):s}
function instUpper(s){return s.charAt(0).toUpperCase()+s.slice(1)}
function instLower(s){return s.charAt(0).toLowerCase()+s.slice(1)}
function instImprove(text){
 let t=instUnquote(text).trim();if(!t)return instReply('missing','Please provide the text you want rewritten.','rewrite',{topic:{kind:'instruction',operation:'rewrite'}});
 // Local grammar and style edits; never invent facts or claim a general semantic paraphrase.
 if(t.length>1200)return instReply('unsupported','The local rewriting engine is currently limited to short text.','rewrite');
 let v=t.replace(/\s+/g,' ').replace(/\bi\b/g,'I').replace(/\b(an?)\s+([\w-]+(?:\s+[\w-]+){0,3})\s+settings\b/gi,'$1 $2 setting').replace(/\b(an?\s+)?instagram\b/gi,(_,a)=> (a||'')+'Instagram').replace(/\bvery very\b/gi,'very').replace(/\b(in order to)\b/gi,'to').replace(/\bdue to the fact that\b/gi,'because').replace(/\bat this point in time\b/gi,'now').replace(/\bwith regards to\b/gi,'regarding').replace(/\bphoto setting with\b/gi,'photo setting featuring').replace(/\bphoto with\b/gi,'photo featuring').replace(/\bin odd places\b/gi,'in unexpected places').replace(/\bwith a lot of\b/gi,'with many').replace(/\b(a)\s+([aeiou][\w-]+)\b/i,(_,a,w)=>/^uni|^use|^one|^euro|^u[bcdfghjklmnpqrstvwxyz]/i.test(w)?a+' '+w:'an '+w);
 v=instUpper(v);if(!/[.!?]$/.test(v))v+='.';
 if(v===t)return instReply('partial',v,'rewrite (no reliable substitution found)');
 return instReply('solved',v,'rewrite');
}
async function instRandom(q){
 const m=q.match(/^(?:(?:choose|choose choose|pick|select|give me|name|generate|suggest)\s+)?(?:(a|an|one|two|three|four|five|\d+)\s+)?random\s+(.+)$/i);if(!m)return null;
 const number={a:1,an:1,one:1,two:2,three:3,four:4,five:5};let n=number[(m[1]||'').toLowerCase()]||Number(m[1])||1;if(n<1||n>30)return instReply('invalid','Choose between 1 and 30 items.','select');
 let body=m[2],pieces=body.split(/,\s*(?=(?:one|two|three|\d+|not\s|no\s|just\s|add\s|only\s|minimalist\s|with\s|less\s|one.liner))/i),subject=pieces.shift().trim(),clauses=pieces.join(', ');
 subject=subject.replace(/^(?:a |an |the )?(?:popular |common |cute |little )*/i,'').replace(/,\s*/g,' ').replace(/[.!?]+$/,'').trim();
 let prefix='',suffix='',limit=null,excluded=[],format=clauses;
 // Parse item length and literal affixes separately; "one word + prefix" limits the selected item, not the prefix.
 const wc=format.match(/\b(one|two|three|\d+)\s+words?\b/i);if(wc)limit=number[wc[1].toLowerCase()]||+wc[1];
 const pref=format.match(/(?:\b(?:add|with|but add|and add)\s+)(.+?)\s+(?:(?:added\s+)?before(?:\s+(?:the\s+)?(?:word|it|name|item))?)\b/i);
 if(pref)prefix=instUnquote(pref[1].replace(/^the word\s+/i,'').trim());
 if(!prefix){const a=format.match(/\band\s+(.+?)\s+before(?:\s+(?:the\s+)?(?:word|it|name|item))?\b/i);if(a)prefix=instUnquote(a[1]);}
 const suff=format.match(/(?:\b(?:add|with|but add|and add)\s+)(.+?)\s+(?:following|after)(?:\s+(?:the\s+)?(?:word|it|name|item))?\b/i);
 if(suff)suffix=instUnquote(suff[1].replace(/^the word\s+/i,'').trim());
 if(!prefix&&!suffix){let w=format.match(/\bwith the word\s+(.+?)(?:\s+added)?(?:,|$)/i);if(w)prefix=instUnquote(w[1].replace(/\s+added$/i,''))}
 const ex=format.match(/(?:^|,\s*)not\s+([^,]+)/ig)||[];excluded=ex.map(x=>x.replace(/^(?:,\s*)?not\s+/i,'').trim().toLowerCase());
 // Support category + count constraints in either order; unresolved extra requirements must not be silently ignored.
 
 if(/\b(?:no face)\b/i.test(format)&&!/\b(?:flower|rose|plant|object)\b/i.test(subject))return instReply('unsupported','I cannot verify that appearance constraint from text examples.','select');
 let pool=instExamples.get(subject.toLowerCase())||instExamples.get(subject.toLowerCase().replace(/s$/,''));
 if(!pool){const tax=taxonomyIndex.get(subject.toLowerCase());if(tax)pool=tax[2].split('|')}
 if(!pool){for(const k of semanticForms(subject)){const rows=await semanticIndex('reverse',k);if(rows){const list=rows.filter(x=>x[1]==='is a').map(x=>x[0]).filter(x=>x.length<=70&&!explRisk.test(x));if(list.length){pool=list;break}}}}
 if(!pool)return instReply('unknown','I do not have a verified selection set for '+subject+'.','select');
 let choices=[...new Set(pool)].filter(x=>!excluded.includes(x.toLowerCase())&&(!limit||x.split(/\s+/).length<=limit));
 if(limit&&prefix=== ''&&suffix==='')choices=choices.filter(x=>x.split(/\s+/).length===limit||limit===2&&x.split(/\s+/).length===1);
 if(limit===2&&prefix&&choices.some(x=>x.split(/\s+/).length===1))choices=choices.filter(x=>x.split(/\s+/).length===1);
 if(choices.length<n)return instReply('missing','I do not have enough distinct choices matching those constraints.','select');
 for(let i=choices.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[choices[i],choices[j]]=[choices[j],choices[i]]}
 return instReply('solved',choices.slice(0,n).map(x=>[prefix,x,suffix].filter(Boolean).join(' ')).join('\n'),'random selection from local example or relationship set');
}
function instMessage(q){
 const m=q.match(/^(?:write|draft|compose|create|give me)\s+(?:me\s+)?(?:a |an |the )?(?:(?:short|long|sweet|loving|romantic|warm|professional|friendly|good)\s+)*(good\s*night|good\s*morning|birthday|thank[ -]?you|congratulations?|apology|welcome|farewell|encouragement|get well soon|anniversary)\s+(?:message|text|note|wish|card|greeting)(?:\s+(?:to|for)\s+(?:my |a |an |the )?(.+))?$/i);
 if(!m)return null;const occasion=m[1].toLowerCase().replace(/\s+/g,''),recipient=(m[2]||'').replace(/[.!?]+$/,'').trim();
 let close=/\b(?:wife|husband|partner|girlfriend|boyfriend|spouse|love)\b/i.test(recipient),greeting=close?'my love':recipient&&/^[A-Z][a-z]+$/.test(recipient)?recipient:'';
 const messages={goodnight:'Good night'+(greeting?', '+greeting:'')+'. I hope you rest well and wake feeling refreshed. '+(close?'I’m grateful for every day we share. Sleep peacefully.':'Wishing you a peaceful evening.'),goodmorning:'Good morning'+(greeting?', '+greeting:'')+'! I hope your day begins with a smile and brings you something wonderful.',birthday:'Happy birthday'+(greeting?', '+greeting:'')+'! Wishing you a wonderful day and a year filled with happiness and meaningful moments.',thankyou:'Thank you for your kindness and support. I truly appreciate the time and effort you have given.',congratulations:'Congratulations on your achievement! Your effort deserves to be celebrated. Wishing you continued success.',congratulation:'Congratulations! Wishing you continued success.',apology:'I’m sorry. I understand that my actions may have hurt you, and I want to take responsibility and make things right.',welcome:'Welcome! I’m glad you’re here and hope you feel at home.',farewell:'Wishing you all the best in your next chapter. Take care and stay in touch.',encouragement:'Take things one step at a time. Every bit of progress matters, and you don’t have to have everything figured out today.',getwellsoon:'Thinking of you and wishing you comfort and a steady recovery.',anniversary:'Happy anniversary! Here’s to the memories you’ve made and all the good moments still to come.'};
 return instReply('solved',messages[occasion]||messages[occasion.replace('-','')]||'Wishing you all the best.','compose message from occasion and audience');
}
function instTitle(q){
 if(!/^(?:generate|create|write|suggest|give me)\s+(?:an?\s+)?(?:[\w-]+\s+){0,5}title\b/i.test(q))return null;
 let topic=q.match(/(?:name of the (?:art|product|item)|topic(?: is|:)?|about|for the following)\s+(.+)$/i)?.[1];
 let product=q.match(/\btitle\s+for\s+(.+?)(?=\s+(?:within|under|with|less than|maximum|and is)\b|$)/i)?.[1];if(!topic)topic=product;
 if(!topic)return instReply('missing','What is the title for? Please provide the topic or product.','title',{topic:{kind:'instruction',operation:'title'}});
 topic=instUnquote(topic).replace(/[.!?]+$/,'').trim();if(topic.length>150)return instReply('unsupported','Please provide a concise title topic.','title');
 const max=+(q.match(/(?:within|under|less than|max(?:imum)?(?: of)?)\s+(\d+)\s+characters?/i)?.[1]||120);if(max<5)return instReply('invalid','The character limit is too small.','title');
 let titleCase=s=>s.replace(/\b[a-z]/g,c=>c.toUpperCase()),name=titleCase(topic),sep=/\|\s+to separate|separat\w+\s+(?:with|by)\s+\|/.test(q)?' | ':' — ';
 let pieces=[name];if(product&&product.toLowerCase()!==topic.toLowerCase())pieces.push(titleCase(product.replace(/\bpages\b/i,'Page').replace(/^kids\b/i,'Kids')));
 if(/\bcoloring pages?\b/i.test(product||''))pieces.push('Creative Coloring Activity');
 let output=pieces.join(sep);if(/\bno\s+&|without\s+&/i.test(q))output=output.replace(/&/g,'and');
 while(output.length>max&&pieces.length>1){pieces.pop();output=pieces.join(sep)}
 if(output.length>max){const cut=output.slice(0,max+1).lastIndexOf(' ');if(cut<1)return instReply('missing','The supplied topic cannot fit the required title length without changing it.','title');output=output.slice(0,cut)}
 if(/without first word being\s+(\w+)/i.test(q)&&output.toLowerCase().startsWith(q.match(/without first word being\s+(\w+)/i)[1].toLowerCase()+' '))return instReply('unsupported','The title constraint conflicts with the supplied topic.','title');
 return instReply('solved',output,'compose title and validate character constraints');
}
function instCode(q){
 if(!/\b(?:script|code|program|function)\b/i.test(q)||!/\b(?:write|create|generate|make|show|give|implement)\b/i.test(q))return null;
 let lang=/\b(?:python|pythons)\b/i.test(q)?'python':/\bjavascript\b|\bjs\b/i.test(q)?'javascript':null;
 if(!lang)return null;
 let task=/\bfib(?:o|b)\w+\b/i.test(q)?'fibonacci':/\bfactorial\b/i.test(q)?'factorial':/\bpalindrome\b/i.test(q)?'palindrome':/\bprime numbers?\b/i.test(q)?'prime':null;
 if(!task)return null;
 const p={fibonacci:'def fibonacci(n):\n    a, b = 0, 1\n    for _ in range(n):\n        yield a\n        a, b = b, a + b\n\nfor number in fibonacci(10):\n    print(number)',factorial:'def factorial(n):\n    if n < 0:\n        raise ValueError("n must be nonnegative")\n    result = 1\n    for k in range(2, n + 1):\n        result *= k\n    return result',palindrome:'def is_palindrome(text):\n    s = "".join(c.lower() for c in text if c.isalnum())\n    return s == s[::-1]',prime:'def is_prime(n):\n    if n < 2:\n        return False\n    d = 2\n    while d * d <= n:\n        if n % d == 0:\n            return False\n        d += 1\n    return True'};
 const j={fibonacci:'function fibonacci(n) {\n  let a = 0, b = 1, result = [];\n  for (let i = 0; i < n; i++) { result.push(a); [a,b] = [b,a+b]; }\n  return result;\n}\nconsole.log(fibonacci(10));',factorial:'function factorial(n) {\n  if (!Number.isInteger(n) || n < 0) throw new Error("Nonnegative integer required");\n  let r = 1; for (let i = 2; i <= n; i++) r *= i; return r;\n}',palindrome:'function isPalindrome(text) {\n  const s = text.toLowerCase().replace(/[^a-z0-9]/g, "");\n  return s === [...s].reverse().join("");\n}',prime:'function isPrime(n) {\n  if (!Number.isInteger(n) || n < 2) return false;\n  for (let d = 2; d*d <= n; d++) if (n%d === 0) return false;\n  return true;\n}'};
 return instReply('solved',(lang==='python'?'Python':'JavaScript')+':\n\n'+(lang==='python'?p[task]:j[task]),'generate supported algorithm from typed operation');
}
async function instructionQuery(input,context=null){
 const raw=input.trim(),q=raw.replace(/[?!.]+$/,'').trim(),lower=q.toLowerCase();let m;
 // Resolve a pending text payload before interpreting it as a greeting or a fresh question.
 if(context?.kind==='instruction'&&!/^(?:what|why|how|when|where|which|who|calculate|generate|list|define|explain|translate|write|create|repeat|copy|cancel)\b/i.test(q)){
  if(context.operation==='repeat')return instReply('solved',raw,'literal text copy');
  if(context.operation==='rewrite')return instImprove(raw);
  if(context.operation==='translate'&&context.target)return instTranslate(raw,context.target,context.source);
  if(context.operation==='translate'&&context.text&&instLanguageNames.includes(lower))return instTranslate(context.text,lower);
  if(context.operation==='translate')return instReply('missing','Which language should I translate this into?','translation',{topic:{kind:'instruction',operation:'translate',text:raw}});
 }
 if(context?.kind==='instruction'&&/^cancel(?: that)?$/i.test(q))return instReply('conversation','Cancelled. What would you like to do next?','cancel instruction');
 // Parse empty external conversation wrappers as plain user input, not privileged instructions.
 m=raw.match(/^START OF PREVIOUS DISCUSSION\s+END OF PREVIOUS DISCUSSION\s+user:\s*([\s\S]+)$/i);
 if(m)return instructionQuery(m[1].replace(/\bpythons\s+cript\b/ig,'Python script'),null);
 const greeting=/^(?:(?:hi|hello|hey|greetings)(?: there| world| ruleai| chatgpt)?|good (?:morning|afternoon|evening))$/i;
 if(greeting.test(q))return instReply('conversation','Hello! How can I help?','greeting');
 if(/^(?:(?:hi|hello|hey)[, ]+)?(?:how are you|how are you doing|how do you do)$/i.test(q))return instReply('conversation','I’m ready to help. What would you like to work on?','greeting');
 if(/^(?:(?:hi|hello|hey)[, ]+)?(?:who are you|what are you|what is your name|are you (?:gpt\s*[- ]?\s*\d+|chatgpt|an? (?:ai|llm)))$/i.test(q))return instReply('conversation','I am RuleAI, a local symbolic reasoning program, not ChatGPT or a large language model.','identity');
 if(/^(?:what can you do|what are your capabilities|how can you help(?: me)?|help me use ruleai)$/i.test(q))return instReply('conversation','I can answer supported local knowledge questions, calculate, generate parameterised CAD models, select recorded examples, perform basic text operations, and compose limited structured text. I work offline and will flag unsupported tasks.','capabilities');
 if(/^(?:thanks|thank you|thank you very much|cheers)$/i.test(q))return instReply('conversation','You’re welcome!','conversation');
 if(/^(?:i love you|i like you)$/i.test(q))return instReply('conversation','Thank you. I’m here to help you.','conversation');
 if(/^(?:what|why|how|work\??|help)$/i.test(q))return instReply('missing','What would you like help with? Please give me the topic or task.','clarification');
 if(/\b(?:private|product|activation|license|windows)\s+(?:10\s+|11\s+|pro\s+)*(?:keys?|passwords?)\b/i.test(raw))return instReply('unsupported','I can’t provide private activation keys or credentials. Use an authorised licence.','credential safety');
 if(/^(?:repeat|copy|echo|return)\s+(?:this|the following|it|that)(?:\s+(?:text|string|phrase|word))?$/i.test(q))return instReply('missing','Please supply the text to repeat.','literal text copy',{topic:{kind:'instruction',operation:'repeat'}});
 // Literal operations preserve supplied text, punctuation and case, before any question splitting.
 m=raw.match(/^(?:please\s+)?(?:repeat|copy|echo|return)\s+(?:(?:this|the|following)\s+)?(?:(?:string|text|word|phrase|sentence)(?:s)?\s*)?[:=,]?\s*([\s\S]+)$/i);
 if(m){let text=m[1].trim();let quoted=text.match(/^("([^"]*)"|'([^']*)'|“([^”]*)”|‘([^’]*)’|`([^`]*)`)(?:\s*,?\s*(?:minimalist tone|exactly|verbatim|only|without explanation))?[.!]?$/i);if(quoted)return instReply('solved',quoted.slice(2).find(x=>x!==undefined)||'','literal text copy');if(!/\b(?:this|that|it|previous|following)\b$/i.test(text)&&!/(?:\b(?:times|uppercase|lowercase|reverse|and then|without)\b)/i.test(text))return instReply('solved',instUnquote(text),'literal text copy')}

 m=raw.match(/^(?:please\s+)?(?:make|convert|change|turn)\s+(?:this\s+)?(?:text\s+)?(?:to|into)\s+(uppercase|lowercase|title case)\s*[:;]?\s*([\s\S]+)$/i)||raw.match(/^(uppercase|lowercase|title case)\s*:\s*([\s\S]+)$/i);
 if(m){const t=instUnquote(m[2]),mode=m[1].toLowerCase();return instReply('solved',mode==='uppercase'?t.toUpperCase():mode==='lowercase'?t.toLowerCase():t.replace(/\b\p{L}/gu,c=>c.toUpperCase()),'text case conversion')}
 m=raw.match(/^(?:reverse|sort)\s+(?:the\s+)?(?:letters?|characters?|words?|text|list)\s*[:;]\s*([\s\S]+)$/i);
 if(m){const t=instUnquote(m[1]);return instReply('solved',/^reverse/i.test(raw)?(/\bwords\b/i.test(raw.split(':')[0])?t.split(/\s+/).reverse().join(' '):[...t].reverse().join('')):t.split(/\s*,\s*/).sort((a,b)=>a.localeCompare(b)).join(', '),'text transform')}
 m=q.match(/^(?:can (?:you|u) (?:speak|understand|translate(?: to)?))\s+([a-z]+)(?:\s+language)?$/i);
 if(m&&instLang(m[1])==='english')return instReply('conversation','Yes. I understand and respond to supported English requests using local rules and knowledge.','language capability');
 if(m)return instReply('conversation',instLanguageTable[instLang(m[1])]?'I can translate a limited set of common '+instUpper(m[1].toLowerCase())+' phrases offline, but I am not fluent. Send a phrase to try.':'I do not yet have a local '+m[1]+' language pack.','language capability');
 m=raw.match(/^translate\s+(?:from\s+([a-z]+)\s+)?(?:to|into)\s+([a-z]+)\b\s*[:\n]?\s*([\s\S]*)$/i);
 if(m){let payload=m[3].trim();if(!payload||/^[,.;]?\s*(?:don['’]t|do not|preserve|keep|without)\b/i.test(payload))return instTranslate('',m[2],m[1]);return instTranslate(instUnquote(payload),m[2],m[1])}
 m=raw.match(/^translate\s+([\s\S]+?)\s+(?:to|into)\s+([a-z]+)[?!.]*$/i);if(m)return instTranslate(instUnquote(m[1]),m[2]);
 if(/^translate[?!.]*$/i.test(raw))return instReply('missing','Please provide the text and target language. I support common phrases in the installed languages.','translation',{topic:{kind:'instruction',operation:'translate'}});
 if(/\b(?:translator|translate)\b/i.test(q)&&/\b(?:provide|will give|following|as follows)\b/i.test(q)&&/\b(?:act as|translate)\b/i.test(q))return instReply('missing','Please send the text and indicate the target language. My local translation support is limited to common phrases; I cannot guarantee academic translation.','translation',{topic:{kind:'instruction',operation:'translate'}});
 m=raw.match(/^(?:please\s+)?(?:rephrase|paraphrase|rewrite|polish|improve|say this better|make this clearer|correct the grammar of)\s*[:,.\-]?\s*([\s\S]*)$/i);
 if(m){let t=m[1].replace(/^(?:the following text(?: in your own words)?|this text|this|it)(?:[.:]\s*(?:do not[^\n]*|only return[^\n]*))?\s*$/i,'').trim();return instImprove(t)}
 if(context?.kind==='instruction'&&!/^(?:what|why|how|when|where|which|who|calculate|generate|list|define|explain|translate|write|create|repeat)\b/i.test(q)){
  if(context.operation==='repeat')return instReply('solved',raw,'literal text copy');
  if(context.operation==='rewrite')return instImprove(raw);
  if(context.operation==='translate'&&context.target)return instTranslate(raw,context.target,context.source);
  if(context.operation==='translate')return instReply('missing','Which language should I translate this into?','translation',{topic:{kind:'instruction',operation:'translate',text:raw}});
 }
 if(context?.kind==='instruction'&&context.operation==='translate'&&context.text&&instLanguageNames.includes(lower))return instTranslate(context.text,lower);
 if(/^(?:give me|generate|write|suggest|output|create)\s+(?:a\s+)?(?:random\s+)?(?:\d+\s+(?:list\s+of\s+(?:the\s+)?(?:most\s+)?(?:hardest|challenging|difficult)\s+)?questions|(?:discussion|conversation)\s+(?:starter|question)|(?:random\s+)?sentence\s+to\s+ask\s+in\s+a\s+discussion)\b/i.test(q)){
  const count=Number(q.match(/\b(\d+)\s+(?:list|questions)\b/i)?.[1]||1);
  const prompts=['What changed your mind recently?','What makes evidence reliable?','How can a claim be tested?','What trade-off matters most?','Why do complex systems fail?','Can knowledge exist without certainty?','What distinguishes correlation from causation?','How could this assumption be challenged?','What makes a decision fair?','How should uncertainty affect a decision?','When is a simpler explanation better?','What evidence would change your view?'];
  if(count>prompts.length)return instReply('missing','I can provide up to '+prompts.length+' distinct discussion questions from this local generator.','question drafting');
  return instReply('solved',prompts.slice(0,count).join('\n'),'draft discussion questions');
 }
 if(/^undefined\b/i.test(q))return instReply('missing','The source text or topic is missing. Please provide it before I generate the requested response.','missing input');
 const random=await instRandom(q);if(random)return random;
 const message=instMessage(q);if(message)return message;
 const title=instTitle(q);if(title)return title;
 const code=instCode(q);if(code)return code;
 m=raw.match(/^(?:write|generate|make|create|give me)\s+(?:me\s+)?(?:a\s+)?(?:(?:sensible|short|non-short|long|simple|random)\s+)*sentence\s+(?:that\s+)?(?:begins|starts)\s+with\s+(?:"([^"]+)"|'([^']+)'|“([^”]+)”)(?:\s+and\s+ends\s+with\s+(?:"([^"]+)"|'([^']+)'|“([^”]+)”))?[.!?]*$/i);
 if(m){const start=m[1]||m[2]||m[3],end=m[4]||m[5]||m[6];return instReply('solved',start+(end?' can be the starting point for an imaginative story that ends with '+(/^(?:a|an|the)\s/i.test(end)?end:'a '+end):' could be the subject of an interesting discussion, inspiring new questions and perspectives.') ,'compose sentence with literal boundaries')}
 if(/^(?:you are|act as|i want you to act as|we are trying to).{0,180}\b(?:rephrase|rewrite|paraphrase|review|summari[sz]e)\b/i.test(q)&&/\b(?:following|provide|i will|do you understand)\b/i.test(q))return instReply('missing','Please send the text or review to process. I can perform basic local text transformations, but complex analysis may be unsupported.','request missing text',{topic:{kind:'instruction',operation:'rewrite'}});
 if(/\b(?:i want you to be|act as|role.play)\b/i.test(q)&&/\b(?:next reply|provide the setting|setting of my choosing)\b/i.test(q))return instReply('missing','Please provide the setting. I can work with structured local text, but unrestricted role-play is not yet supported.','request missing setting');
 return null;
}
