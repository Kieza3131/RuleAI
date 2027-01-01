from pathlib import Path
p=Path('index.html');s=p.read_text()
assert '<title>RuleAI 0.25</title>' in s
s=s.replace('<title>RuleAI 0.25</title>','<title>RuleAI 0.26</title>').replace('Physics · 0.25','Physics · 0.26').replace("domain+' · 0.25'","domain+' · 0.26'")
# Keep the old engine and public entry point. Insert semantic rules before it, and preserve all prior answers.
anchor='async function answerQuestion(input,context=null){'
assert s.count(anchor)==1
s=s.replace(anchor,Path('tools/semantic_engine.js').read_text()+'\n'+anchor)
# Apply explicit guarded numerical models before splitting clauses; otherwise existing concrete solvers retain priority.
old=" const original=input.trim();if(!original)return comprehensionReply('unknown','Enter a question.');"
assert s.count(old)==1
s=s.replace(old,old+"\n const direct=semanticNumeric(original)||semanticPhysical(original)||semanticCAD(original);if(direct)return direct;")
# Distinguish "no subquestion answered" from a genuine partial answer.
s=s.replace("status:results.every(comprehensionSuccess)?'solved':'partial'","status:results.every(comprehensionSuccess)?'solved':results.some(r=>comprehensionSuccess(r)||r.status==='partial')?'partial':'unknown'")
# Unknown results from exact routes are allowed to fall through; for real missing-input or unsupported cases retain the existing guard.
old=" const atlas=await atlasQuery(original,context);if(atlas)return atlas;\n return result||"
assert s.count(old)==1
s=s.replace(old," const atlas=await atlasQuery(original,context);if(atlas&&comprehensionSuccess(atlas))return atlas;\n const semantic=await semanticQuery(original);if(semantic)return semantic;\n return atlas||result||")
# Prevent a broad "known for" question from being classed as a complete answer merely because a biography exists.
old="if(p.mode!=='bio')return fields[p.mode]?"
# Only change the specific final biography return status if no career events, without changing 'who was' requests.
s=s.replace("return historicalResult('explanation',r[0]+'\\nOccupation: '", "return historicalResult(/^what (?:was|is) .+ known for/i.test(input)&&!events.length?'partial':'explanation',r[0]+'\\nOccupation: '")
# Update cache version together, keeping offline availability for previous files until a new snapshot is saved.
s=s.replace('ruleai-025-offline','ruleai-026-offline')
p.write_text(s)
sw=Path('sw.js');w=sw.read_text().replace("const CACHE='ruleai-025-offline';","const CACHE='ruleai-026-offline';").replace("if(hit)return hit;if(e.request.mode", "if(hit)return hit;const prior=await caches.open('ruleai-025-offline'),old=await prior.match(e.request);if(old)return old;if(e.request.mode")
sw.write_text(w)
