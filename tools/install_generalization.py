from pathlib import Path
p=Path('index.html');s=p.read_text();assert '<title>RuleAI 0.27</title>' in s
s=s.replace('<title>RuleAI 0.27</title>','<title>RuleAI 0.28</title>').replace('Physics · 0.27','Physics · 0.28').replace("domain+' · 0.27'","domain+' · 0.28'")
anchor='async function semanticQuery(input){';assert s.count(anchor)==1
s=s.replace(anchor,Path('tools/generalization.js').read_text()+'\n'+anchor)
s=s.replace('cadRequest(original)||semanticNumeric(original)', 'plateRequest(original)||growthQuery(original)||cadRequest(original)||semanticNumeric(original)')
s=s.replace("if(!plan?.params)return [];","if(!plan?.params)return [];\n if(plan.kind==='corner-plate')return plateTriangles(plan);")
s=s.replace("plan.kind==='tube'?'Hollow cylinder':plan.kind[0]", "plan.kind==='corner-plate'?'Plate with four holes':plan.kind==='tube'?'Hollow cylinder':plan.kind[0]")
s=s.replace('ruleai-027-offline','ruleai-028-offline')
p.write_text(s)
p=Path('sw.js');s=p.read_text().replace("const CACHE='ruleai-027-offline';","const CACHE='ruleai-028-offline';").replace("['ruleai-026-offline','ruleai-025-offline']","['ruleai-027-offline','ruleai-026-offline','ruleai-025-offline']")
p.write_text(s)
