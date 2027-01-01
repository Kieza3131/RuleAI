"""Generate read-only secondary indexes from existing fixed-width knowledge records."""
import json, pathlib, re, unicodedata, struct, collections, hashlib
root=pathlib.Path('knowledge/atlas'); out=pathlib.Path('knowledge/semantic');out.mkdir(exist_ok=True)
def norm(s):return ' '.join(re.sub(r'[^a-z0-9 ]','',unicodedata.normalize('NFD',s.lower())).split())
def shard(s):
    h=2166136261
    for b in s.encode():h=((h^b)*16777619)&0xffffffff
    return f'{h%64:02x}'
stop=set('a an the of to for in on at from by with as is are was were be been being that which who what where when why how do does did can could would should it its they their this these those and or but not have has had such using used process type form kind system thing name called'.split())
reverse=collections.defaultdict(lambda:collections.defaultdict(list))
terms=collections.defaultdict(set)
m=json.loads((root/'manifest.json').read_text())
n=0
for part,info in m['shards'].items():
    b=(root/(part+'.bin')).read_bytes()
    assert hashlib.sha256(b).hexdigest()==info['sha256']
    meta=json.loads((root/(part+'.json')).read_text()); strings=meta['strings']
    for r in struct.iter_unpack('<16I',b):
        s,p,o,d,t,source,condition,rule,evidence,identity,objid=(strings[i] for i in r[2:13]);n+=1
        if p in {'is a','broader concept','part of','birthplace','birth country'}:
            k=norm(o)
            if k:reverse[shard(k)][k].append([s,p,o,source,evidence or identity])
        if p in {'definition','scope note'} and source in {'RuleAI conceptual seed','Gene Ontology','UNESCO Thesaurus'}:
            for w in set(norm(s+' '+o).split())-stop:
                if len(w)>2 and len(terms[w])<=240:terms[w].add(norm(s))
assert n==m['count']
termshards=collections.defaultdict(dict)
for w,subjects in terms.items():
    if len(subjects)<=240:termshards[shard(w)][w]=sorted(subjects)
files=[]
for prefix,mapping in [('reverse',reverse),('terms',termshards)]:
    for i in range(64):
        part=f'{i:02x}';p=out/f'{prefix}-{part}.json'
        items=mapping.get(part,{})
        if prefix=='reverse':
            items={k:sorted({tuple(row) for row in v}) for k,v in items.items()}
        p.write_text(json.dumps(items,ensure_ascii=False,separators=(',',':')),encoding='utf8');files.append(str(p))
manifest={'version':1,'sourceRecords':n,'files':files,'reverseKeys':sum(len(v) for v in reverse.values()),'termKeys':sum(len(v) for v in termshards.values())}
(out/'manifest.json').write_text(json.dumps(manifest,separators=(',',':')))
m['offlineFiles']=list(dict.fromkeys(m['offlineFiles']+files+[str(out/'manifest.json')]))
(root/'manifest.json').write_text(json.dumps(m,ensure_ascii=False,separators=(',',':')))
print(json.dumps({**{k:v for k,v in manifest.items() if k!='files'},'indexBytes':sum(pathlib.Path(p).stat().st_size for p in files)}))
