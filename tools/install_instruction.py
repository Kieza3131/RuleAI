from pathlib import Path
p=Path('index.html');s=p.read_text();assert '<title>RuleAI 0.29</title>' in s
s=s.replace('<title>RuleAI 0.29</title>','<title>RuleAI 0.30</title>').replace('Physics · 0.29','Physics · 0.30').replace("domain+' · 0.29'","domain+' · 0.30'")
anchor='async function answerQuestion(input,context=null){';assert s.count(anchor)==1
s=s.replace(anchor,Path('tools/instruction_engine.js').read_text()+'\n'+anchor)
anchor='if(direct)return direct;\n const parts=original.split';assert s.count(anchor)==1
s=s.replace(anchor,'if(direct)return direct;\n const instructed=await instructionQuery(original,context);if(instructed)return instructed;\n const parts=original.split')
# Never search encyclopedic evidence for first/second-person conversational pronouns alone.
s=s.replace("'etymology','origin','word','term','pronounce','pronunciation','country','list','people'","'etymology','origin','word','term','pronounce','pronunciation','country','list','people','you','your','yours','my','our','myself','yourself','ourselves'")
s=s.replace('ruleai-029-offline','ruleai-030-offline')
p.write_text(s)
p=Path('sw.js');s=p.read_text().replace("const CACHE='ruleai-029-offline';","const CACHE='ruleai-030-offline';").replace("['ruleai-028-offline','ruleai-027-offline','ruleai-026-offline','ruleai-025-offline']","['ruleai-029-offline','ruleai-028-offline','ruleai-027-offline','ruleai-026-offline','ruleai-025-offline']")
p.write_text(s)
