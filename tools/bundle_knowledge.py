"""Embed validated knowledge in the local HTML build."""
import json, pathlib, re
root=pathlib.Path(__file__).resolve().parents[1]
pkg=json.loads((root/'knowledge/wikidata-core.json').read_text())
assert pkg['version']==1 and pkg['source']=='Wikidata CC0'
assert 100 <= len(pkg['records']) <= 100000
for r in pkg['records']:
    assert len(r)==5 and all(isinstance(x,str) and 0<len(x)<=500 for x in r)
    assert re.fullmatch(r'https?://www.wikidata.org/entity/Q\d+',r[4])
path=root/'index.html'
html=path.read_text()
start='/* BUILD_KNOWLEDGE_START */'
end='/* BUILD_KNOWLEDGE_END */'
assert html.count(start)==html.count(end)==1
payload=json.dumps(pkg,ensure_ascii=True,separators=(',',':')).replace('<','\\u003c')
a,b=html.split(start)
_,c=b.split(end)
path.write_text(a+start+'\ninstallCompiledKnowledge('+payload+');\n'+end+c)
print('Bundled',len(pkg['records']),'records')
