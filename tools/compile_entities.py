"""Compile local entity identity and place indexes. Existing atlas records and passages are unchanged.
GeoNames derives from CC BY 4.0 datasets; article titles/revision IDs from the CC BY-SA explanatory corpus.
"""
from pathlib import Path
import collections, hashlib, io, json, re, unicodedata, urllib.request, zipfile
BASE=Path('knowledge/entities');BASE.mkdir(parents=True,exist_ok=True)
def key(s):return ' '.join(re.findall(r'[a-z0-9]+',unicodedata.normalize('NFKD',s.lower()).encode('ascii','ignore').decode()))
def shard(s):
 h=2166136261
 for b in s.encode():h=((h^b)*16777619)&0xffffffff
 return h%128
def write(p,obj):p.write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':')),encoding='utf8')
titles=collections.defaultdict(list);n_docs=0
manifest=json.loads(Path('knowledge/explanatory/manifest.json').read_text())
for path in manifest['files']:
 if '/doc-' not in path:continue
 for id,(title,revision,source,passages) in json.loads(Path(path).read_text()).items():
  n_docs+=1;k=key(title)
  if k:titles[k].append([int(id),title,source,'exact'])
  # Qualified titles may be offered for disambiguation but are never exact matches.
  m=re.fullmatch(r'(.+?) \(([^()]+)\)',title)
  if m and key(m[1])!=k:titles[key(m[1])].append([int(id),title,source,'qualified'])
assert n_docs==manifest['documents'] and n_docs>=100000
# Fetch named GeoNames distribution files once at build time only.
G='https://download.geonames.org/export/dump/'
sources={}
def get(name):
 req=urllib.request.Request(G+name,headers={'User-Agent':'RuleAI offline geographic index (https://github.com/Kieza3131/RuleAI)'})
 with urllib.request.urlopen(req,timeout=120) as r:data=r.read()
 sources[name]={'url':G+name,'sha256':hashlib.sha256(data).hexdigest(),'bytes':len(data)}
 return data
regions={};places=collections.defaultdict(list);nr=nc=0
def add(row,*names):
 for k in set(key(n) for n in names if n):
  if k and len(k)<=120 and row not in places[k]:places[k].append(row)
for line in get('admin1CodesASCII.txt').decode('utf8').splitlines():
 p=line.split('\t')
 if len(p)!=4:continue
 code,name,ascii_name,ident=p
 if not ident.isdigit() or '.' not in code:continue
 cc=code.split('.')[0];regions[code]=name
 row=[name,'region',cc,'',None,None,0,int(ident),code]
 add(row,name,ascii_name);nr+=1
# Second-level divisions provide more precise county/district names, while parent ambiguity remains explicit.
n2=0
for line in get('admin2Codes.txt').decode('utf8').splitlines():
 p=line.split('\t')
 if len(p)!=4:continue
 code,name,ascii_name,ident=p
 if not ident.isdigit() or code.count('.')<2:continue
 parent='.'.join(code.split('.')[:2]);cc=code.split('.')[0]
 row=[name,'district',cc,regions.get(parent,''),None,None,0,int(ident),code]
 add(row,name,ascii_name);n2+=1
with zipfile.ZipFile(io.BytesIO(get('cities15000.zip'))) as z:
 with z.open('cities15000.txt') as f:
  for line in f:
   p=line.decode('utf8').rstrip('\r\n').split('\t')
   if len(p)<19 or p[6]!='P' or not p[0].isdigit():continue
   try:lat=float(p[4]);lon=float(p[5]);pop=int(p[14] or '0')
   except ValueError:continue
   if not (-90<=lat<=90 and -180<=lon<=180):continue
   row=[p[1],'city',p[8],regions.get(p[8]+'.'+p[10],''),lat,lon,pop,int(p[0]),p[8]+'.'+p[10]]
   add(row,p[1],p[2]);nc+=1
assert nr>=2500 and nc>=15000 and n2>=10000,(nr,nc,n2)
files=[]
for prefix,rows in [('title',titles),('geo',places)]:
 chunks=[{} for _ in range(128)]
 for k,v in sorted(rows.items()):chunks[shard(k)][k]=v
 for i,obj in enumerate(chunks):
  p=BASE/f'{prefix}-{i:02x}.json';write(p,obj);files.append(str(p))
m={'version':1,'articles':n_docs,'titleKeys':len(titles),'regions':nr,'districts':n2,'cities':nc,'placeKeys':len(places),'geoSources':sources,'geoLicense':'CC BY 4.0','titleLicense':'CC BY-SA 4.0','files':files,'bytes':sum(Path(p).stat().st_size for p in files)}
write(BASE/'manifest.json',m)
(BASE/'LICENSE.md').write_text('# Offline entity indexes\n\nGeographic names, administrative memberships, city coordinates and populations are selected from GeoNames (https://www.geonames.org/), CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Source file hashes are in manifest.json. GeoNames data is provided as-is, not a political or legal determination. Article identity records are derived from the existing Simple English Wikipedia and English Wikibooks explanatory corpus, CC BY-SA 4.0. Source article revisions remain stored in the original explanatory documents. The two independent data sets retain their respective licences.\n',encoding='utf8')
p=Path('knowledge/atlas/manifest.json');a=json.loads(p.read_text());a['offlineFiles']=list(dict.fromkeys(a['offlineFiles']+files+[str(BASE/'manifest.json'),str(BASE/'LICENSE.md')]));write(p,a)
print('ENTITY_MANIFEST '+json.dumps({k:v for k,v in m.items() if k!='files'}),flush=True)
