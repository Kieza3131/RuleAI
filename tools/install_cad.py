from pathlib import Path
p=Path('index.html');s=p.read_text()
assert '<title>RuleAI 0.26</title>' in s
s=s.replace('<title>RuleAI 0.26</title>','<title>RuleAI 0.27</title>').replace('Physics · 0.26','Physics · 0.27').replace("domain+' · 0.26'","domain+' · 0.27'")
anchor='async function semanticQuery(input){'
assert s.count(anchor)==1
s=s.replace(anchor,Path('tools/cad_geometry.js').read_text()+'\n'+anchor)
s=s.replace('semanticNumeric(original)||semanticPhysical(original)||semanticCAD(original)','cadRequest(original)||semanticNumeric(original)||semanticPhysical(original)||semanticCAD(original)')
# Show/hide the model from the public prompt's actual returned plan.
anchor='let answerRequest=0, conversationTopic=null;'
assert s.count(anchor)==1
s=s.replace(anchor,Path('tools/cad_view.js').read_text()+'\n'+anchor)
s=s.replace("session=result;$('speak').hidden", "session=result;showCAD(result.plan);$('speak').hidden")
s=s.replace("run++;$('output').hidden=false;$('answer').textContent='Searching knowledge…';", "run++;$('output').hidden=false;showCAD(null);$('answer').textContent='Searching knowledge…';")
s=s.replace('ruleai-026-offline','ruleai-027-offline')
p.write_text(s)
# New snapshots include the new application, while old offline installations still work.
p=Path('sw.js');s=p.read_text().replace("const CACHE='ruleai-026-offline';","const CACHE='ruleai-027-offline';").replace("const prior=await caches.open('ruleai-025-offline'),old=await prior.match(e.request);if(old)return old;","for(const name of ['ruleai-026-offline','ruleai-025-offline']){const prior=await caches.open(name),old=await prior.match(e.request);if(old)return old;}")
p.write_text(s)
