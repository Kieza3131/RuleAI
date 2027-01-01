from pathlib import Path
p=Path('index.html');s=p.read_text();assert '<title>RuleAI 0.28</title>' in s
s=s.replace('<title>RuleAI 0.28</title>','<title>RuleAI 0.29</title>').replace('Physics · 0.28','Physics · 0.29').replace("domain+' · 0.28'","domain+' · 0.29'")
anchor='async function answerQuestion(input,context=null){';assert s.count(anchor)==1
s=s.replace(anchor,Path('tools/explanatory_engine.js').read_text()+'\n'+anchor)
anchor=' const semantic=await semanticQuery(original);if(semantic)return semantic;';assert s.count(anchor)==1
s=s.replace(anchor,anchor+'\n const evidence=await explanatoryQuery(original);if(evidence)return evidence;')
# Keep existing atlas status, append new independently measured corpus.
anchor='const r=await atlasQuery(original,context);if(r)return r;}'
assert s.count(anchor)==1
s=s.replace(anchor,"const r=await atlasQuery(original,context);if(r){if(/^knowledge (?:status|record count|statistics)$/i.test(cleanUtterance(original))){const e=await explFile('manifest.json');if(e?.documents)r.message+='\\n\\nExplanatory library: '+e.documents.toLocaleString()+' source articles, '+e.passages.toLocaleString()+' passages, '+e.causalCuePassages.toLocaleString()+' with causal-language cues, '+e.procedureCuePassages.toLocaleString()+' with procedure-language cues. These are source passages, not verified causal rules.';}return r;}}")
s=s.replace('ruleai-028-offline','ruleai-029-offline')
p.write_text(s)
p=Path('sw.js');s=p.read_text().replace("const CACHE='ruleai-028-offline';","const CACHE='ruleai-029-offline';").replace("['ruleai-027-offline','ruleai-026-offline','ruleai-025-offline']","['ruleai-028-offline','ruleai-027-offline','ruleai-026-offline','ruleai-025-offline']")
p.write_text(s)
