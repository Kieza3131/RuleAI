from pathlib import Path
p=Path('index.html');s=p.read_text();assert '<title>RuleAI 0.30</title>' in s
s=s.replace('<title>RuleAI 0.30</title>','<title>RuleAI 0.31</title>').replace('Physics · 0.30','Physics · 0.31').replace("domain+' · 0.30'","domain+' · 0.31'")
anchor='async function explanatoryQuery(input){';assert s.count(anchor)==1
s=s.replace(anchor,'async function explanatoryLooseQuery(input){')
# Keep the full title's words in the relevancy check; stopword removal must not turn a programme title into a physical concept.
anchor='  if(!match.length||titleFit<.5)continue;';assert s.count(anchor)==1
s=s.replace(anchor,anchor+"\n  const rawQuery=' '+entNormal(q).split(' ').map(explStem).join(' ')+' ';\n  const rawTitle=' '+entNormal(title).split(' ').map(explStem).join(' ')+' ';\n  if(!rawQuery.includes(rawTitle))continue;")
anchor='async function answerQuestion(input,context=null){';assert s.count(anchor)==1
s=s.replace(anchor,Path('tools/entity_engine.js').read_text()+'\n'+anchor)
anchor=' if(/^(?:knowledge (?:status|record count|statistics)|(?:show|list)';assert s.count(anchor)==1
s=s.replace(anchor," const entity=await entityFirst(original,context,true);if(entity)return entity;\n"+anchor)
s=s.replace("const evidence=await explanatoryQuery(original);if(evidence)return evidence;","const evidence=await explanatoryQuery(original);if(evidence)return evidence;")
s=s.replace('ruleai-030-offline','ruleai-031-offline')
p.write_text(s)
p=Path('sw.js');s=p.read_text().replace("const CACHE='ruleai-030-offline';","const CACHE='ruleai-031-offline';").replace("['ruleai-029-offline','ruleai-028-offline','ruleai-027-offline','ruleai-026-offline','ruleai-025-offline']","['ruleai-030-offline','ruleai-029-offline','ruleai-028-offline','ruleai-027-offline','ruleai-026-offline','ruleai-025-offline']")
p.write_text(s)
