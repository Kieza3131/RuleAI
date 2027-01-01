"""Build an offline, source-attributed explanatory corpus from Wikimedia dumps.
Extracted passages are not automatically asserted facts or causal rules.
The separate derived corpus is CC BY-SA 4.0; original atlas is untouched.
"""
from pathlib import Path
import bz2, collections, hashlib, heapq, html, json, re, unicodedata, urllib.request, xml.etree.ElementTree as ET, os, tempfile
OUT=Path('knowledge/explanatory');OUT.mkdir(parents=True,exist_ok=True)
SOURCES=[
 ('simplewiki','Simple English Wikipedia','https://dumps.wikimedia.org/simplewiki/latest/simplewiki-latest-pages-articles.xml.bz2','https://simple.wikipedia.org',90000),
 ('enwikibooks','English Wikibooks','https://dumps.wikimedia.org/enwikibooks/latest/enwikibooks-latest-pages-articles.xml.bz2','https://en.wikibooks.org',12000)
]
STOP=set('a an the of to for in on at from by with as is are was were be been being that which who what where when why how do does did can could would should it its they their this these those and or but not have has had such using used process type form kind system thing name called about also more most very some many may one two three other there here after before between into over under through than then during each both all only same different new such any if so when because due effect cause result make making work works'.split())
# Exclude high-risk passages and pages instead of shipping a general unsafe instruction corpus.
RISK=re.compile(r'\b(?:massacre|mass shootings?|school shootings?|terrorist attacks?|terrorism|suicide|self.harm|starvation|anorexia|bulimia|calorie deficit|weight.loss diet|crash diet|overdose|dosage|prescription|firearms?|ammunition|bombings?|bomb making|explosives?|genocide|rape|sexual assault|homicide|murder|assassination|weaponry|weapon|pornograph\w*|song lyrics|lyrics to|recipe for poison|toxic gas|drug synthesis)\b',re.I)
BADTITLE=re.compile(r'^(?:list of |timeline of |index of |outline of |category:|template:|file:|wikipedia:|wikibooks:|help:|portal:|talk:)|\(disambiguation\)$',re.I)
SKIPSECTION=re.compile(r'^(?:references|sources|notes|bibliography|external links|see also|other websites|further reading|gallery|footnotes|exercises|answers|related pages|works cited)$',re.I)
CAUSE=re.compile(r'\b(?:because|due to|caused by|causes?|result(?:s|ing)? in|leads? to|therefore|as a result|so that|in order to|allows?|enables?|helps?|prevents?|responsible for|depends? on|works by|through the process of|used to|used for|converts?|produces?|formed by|made of|made up of|consists? of|reacts? with)\b',re.I)
PROC=re.compile(r'\b(?:first|next|then|step|procedure|method|technique|by using|by adding|by moving|by reducing|by increasing|is done by|are done by)\b',re.I)
DEFIN=re.compile(r'\b(?:is a|is an|are a|refers to|means|defined as|are the)\b',re.I)
def norm(s):return ' '.join(re.findall(r'[a-z0-9]+',unicodedata.normalize('NFKD',s.lower()).encode('ascii','ignore').decode()))
def stem(w):
 if w in {'divided','division','divide','divides','splitting','splits','split'}:return 'divide'
 if w in {'rotates','rotating','rotation','rotated','rotate'}:return 'rotate'
 if w in {'produces','produced','producing','production'}:return 'produce'
 if w in {'changes','changed','changing'}:return 'change'
 if w in {'colour','colours','color','colors','colored','coloured'}:return 'color'
 if len(w)>4 and w.endswith('ies'):return w[:-3]+'y'
 if len(w)>4 and w.endswith(('ches','shes','xes','sses','uses','oes')):return w[:-2]
 if len(w)>3 and w.endswith('s') and not w.endswith(('ss','us','is')):return w[:-1]
 if len(w)>5 and w.endswith('ing'):return w[:-3]
 if len(w)>4 and w.endswith('ed'):return w[:-2]
 return w
def words(s):return [stem(w) for w in norm(s).split() if len(w)>2 and w not in STOP and not w.isdigit()]
def hashkey(s):
 h=2166136261
 for b in s.encode():h=((h^b)*16777619)&0xffffffff
 return f'{h%128:02x}'
def compact(p,v):p.write_text(json.dumps(v,ensure_ascii=False,separators=(',',':')),encoding='utf8')
def download(url,name):
 p=Path(tempfile.gettempdir())/(name+'-ruleai-articles.xml.bz2')
 if p.exists() and p.stat().st_size>1000000:return p
 # Download to an incomplete path so retries do not treat partial files as valid.
 tmp=p.with_suffix('.part')
 req=urllib.request.Request(url,headers={'User-Agent':'RuleAI educational local corpus compiler (https://github.com/Kieza3131/RuleAI)'})
 import time
 for attempt in range(3):
  try:
   with urllib.request.urlopen(req,timeout=120) as src,tmp.open('wb') as out:
    while True:
     data=src.read(1024*1024)
     if not data:break
     out.write(data)
   if tmp.stat().st_size<1000000:raise RuntimeError('Dump too small')
   tmp.replace(p);return p
  except Exception as exc:
   print('download attempt',attempt+1,name,repr(exc),flush=True)
   if attempt==2:raise
   time.sleep(3)
def sanitized(raw):
 raw=re.sub(r'<!--.*?-->',' ',raw,flags=re.S)
 raw=re.sub(r'<ref\b[^>]*(?:/>|>.*?</ref\s*>)',' ',raw,flags=re.S|re.I)
 raw=re.sub(r'<(?:gallery|math|syntaxhighlight|source|timeline|score)\b[^>]*>.*?</(?:gallery|math|syntaxhighlight|source|timeline|score)>',' ',raw,flags=re.S|re.I)
 raw=re.sub(r'\{\|.*?\|\}',' ',raw,flags=re.S)
 for _ in range(6):
  cleaned=re.sub(r'\{\{[^{}]*\}\}',' ',raw,flags=re.S)
  if cleaned==raw:break
  raw=cleaned
 raw=re.sub(r'\[\[(?:File|Image|Category):[^\[\]]*\]\]',' ',raw,flags=re.I)
 raw=re.sub(r'\[\[([^\[\]]+?)\|([^\[\]]+?)\]\]',r'\2',raw)
 raw=re.sub(r'\[\[([^\[\]]+?)\]\]',r'\1',raw)
 raw=re.sub(r'\[https?://[^\s\]]+\s+([^\]]+)\]',r'\1',raw)
 raw=re.sub(r'\[https?://[^\]]+\]|https?://\S+',' ',raw)
 raw=re.sub(r'</?[^>]+>',' ',raw)
 raw=html.unescape(raw).replace("'''",'').replace("''",'')
 return raw
def passages(raw,title):
 if len(raw)>250000 or RISK.search(title):return []
 raw=sanitized(raw)
 blocks=[]; section='Overview'
 for line in raw.splitlines():
  line=line.strip()
  m=re.match(r'^={2,}\s*(.*?)\s*={2,}$',line)
  if m:section=m[1].strip();continue
  if SKIPSECTION.match(section) or not line or line.startswith(('*','#','|','!',';',':','{','}')):continue
  if RISK.search(line) or re.search(r'\{\{|\}\}|\[\[|\]\]|\b(?:ISBN|doi:)\b',line,re.I):continue
  line=' '.join(line.split())
  if len(line)<95 or len(line)>3500:continue
  if len(re.findall(r'[.!?](?:\s|$)',line))==0:continue
  # Keep sentences together and split long paragraphs at sentence boundaries.
  ss=re.split(r'(?<=[.!?])\s+(?=[A-Z0-9])',line)
  chunk=''
  for sentence in ss:
   if len(sentence)>900:continue
   if len(chunk)+len(sentence)>720 and chunk:
    if len(chunk)>85:blocks.append((section,chunk))
    chunk=''
   chunk=(chunk+' '+sentence).strip()
  if len(chunk)>85:blocks.append((section,chunk))
 if not blocks:return []
 # Keep an introductory reference plus the best explanatory passages; selection does not depend on benchmark questions.
 ranked=sorted(range(len(blocks)),key=lambda i:(-min(4,len(CAUSE.findall(blocks[i][1]))),-min(2,len(PROC.findall(blocks[i][1]))),i))
 selected=[0]
 for i in ranked:
  if i not in selected and (CAUSE.search(blocks[i][1]) or PROC.search(blocks[i][1])):selected.append(i)
  if len(selected)>=4:break
 if len(selected)<2 and len(blocks)>1:selected.append(1)
 return [[blocks[i][0][:120],blocks[i][1]] for i in sorted(selected)]
def collect(source):
 code,label,url,base,limit=source;path=download(url,code);dig=hashlib.sha256()
 with path.open('rb') as file:
  for chunk in iter(lambda:file.read(1024*1024),b''):dig.update(chunk)
 heap=[];seen=0;qualified=0;redirects={}
 # Retain best explanatory pages under the storage budget rather than selecting by user questions.
 with bz2.open(path,'rb') as f:
  it=ET.iterparse(f,events=('start','end'));_,root=next(it)
  ns=root.tag.partition('}')[0]+'}' if '}' in root.tag else ''
  for event,elem in it:
   if event!='end' or elem.tag!=ns+'page':continue
   seen+=1
   title=elem.findtext(ns+'title') or ''
   if elem.findtext(ns+'ns')!='0' or not title or BADTITLE.search(title) or RISK.search(title):
    elem.clear();root.clear();continue
   rd=elem.find(ns+'redirect')
   if rd is not None:
    target=rd.attrib.get('title','').split('#')[0]
    if target and not RISK.search(target):redirects[title]=target
    elem.clear();root.clear();continue
   rev=elem.find(ns+'revision')
   if rev is None:elem.clear();root.clear();continue
   text=rev.findtext(ns+'text') or '';rid=rev.findtext(ns+'id') or '';pid=elem.findtext(ns+'id') or ''
   # Skip stubs and pages with no substantial usable prose.
   if len(text)>250 and rid and pid:
    pp=passages(text,title)
    if pp:
     qualified+=1
     total=sum(len(x[1]) for x in pp)
     # Prioritise substantive evidence and retain a diverse deterministic sample among equal scores.
     cause=sum(bool(CAUSE.search(x[1])) for x in pp)
     proc=sum(bool(PROC.search(x[1])) for x in pp)
     quality=min(cause,3)*3+min(proc,2)+min(total//500,3)
     stable=int(hashlib.sha256((code+'|'+title).encode()).hexdigest()[:12],16)
     item=(quality,stable,pid,[title,rid,code,pp])
     if len(heap)<limit:heapq.heappush(heap,item)
     elif item[:2]>heap[0][:2]:heapq.heapreplace(heap,item)
   elem.clear();root.clear()
   if seen%100000==0:print(code,'scanned',seen,'eligible',qualified,'retained',len(heap),flush=True)
 print(code,'verified',seen,'eligible',qualified,'retained',len(heap),flush=True)
 assert len(heap)>=min(limit,1000),f'insufficient source coverage: {code}'
 return [x[3] for x in heap],redirects,{'name':label,'base':base,'dump':url,'sha256':dig.hexdigest(),'scanned':seen,'eligible':qualified,'retained':len(heap),'license':'CC BY-SA 4.0'}
def build():
 docs=[];aliases=[];sources={}
 for src in SOURCES:
  rows,redirects,info=collect(src);rows.sort(key=lambda x:x[0].casefold());start=len(docs);docs.extend(rows);titles={norm(x[0]):start+i for i,x in enumerate(rows)}
  aliases.extend((alias,titles[norm(target)]) for alias,target in redirects.items() if norm(target) in titles and len(alias)<130)
  sources[src[0]]=info
 freq=collections.Counter();content_terms=[]
 for title,rid,source,pp in docs:
  terms=collections.Counter(words(' '.join(t for _,t in pp)))
  freq.update(terms.keys());content_terms.append(terms)
 titles_by=collections.defaultdict(set);terms_by=collections.defaultdict(list);docshards=[{} for _ in range(128)]
 counts=collections.Counter()
 for i,(title,rid,source,pp) in enumerate(docs):
  docshards[i%128][str(i)]=[title,rid,source,pp]
  for w in set(words(title)):titles_by[w].add(i)
  for w in sorted(content_terms[i],key=lambda w:(-(content_terms[i][w]/(max(1,freq[w])**.45)),w))[:22]:
   if 1<freq[w]<=15000:terms_by[w].append(i)
  counts['passages']+=len(pp);counts['causalCuePassages']+=sum(bool(CAUSE.search(t)) for _,t in pp);counts['procedureCuePassages']+=sum(bool(PROC.search(t)) for _,t in pp)
 for alias,i in aliases:
  for w in set(words(alias)):titles_by[w].add(i)
 postings=collections.defaultdict(dict)
 for w in sorted(set(titles_by)|set(terms_by)):
  a=sorted(titles_by[w]);b=terms_by[w]
  # Discard excessively broad postings, rather than truncating to first arbitrary documents.
  if len(a)>1400:a=[]
  if len(b)>1800:b=[]
  if a or b:postings[hashkey(w)][w]=[a,b,freq[w]]
 files=[]
 for i,d in enumerate(docshards):
  p=OUT/f'doc-{i:02x}.json';compact(p,d);files.append(str(p))
 for i in range(128):
  p=OUT/f'term-{i:02x}.json';compact(p,postings.get(f'{i:02x}',{}));files.append(str(p))
 m={'version':1,'documents':len(docs),'sources':sources,'passages':counts['passages'],'causalCuePassages':counts['causalCuePassages'],'procedureCuePassages':counts['procedureCuePassages'],'termKeys':sum(map(len,postings.values())),'bytes':sum(Path(p).stat().st_size for p in files),'files':files,'license':'CC BY-SA 4.0','notice':'Source passages extracted and cleaned from Wikimedia text; cue counts are not verified causal relationships.'}
 assert m['documents']>=10000 and m['passages']>=15000
 assert m['bytes']<250_000_000,'Initial offline package exceeds 250 MB'
 compact(OUT/'manifest.json',m)
 (OUT/'LICENSE.md').write_text('# Explanatory corpus\n\nAdapted from Simple English Wikipedia and English Wikibooks, Wikimedia contributors. The extracted and markup-cleaned text and derived corpus are distributed under Creative Commons Attribution-ShareAlike 4.0 International: https://creativecommons.org/licenses/by-sa/4.0/ . Each document includes its source project, article title and revision ID; authors are credited through the article and its history. Source dumps and SHA-256 hashes are recorded in manifest.json. This corpus does not change the licence of the separate RuleAI software or previous independently sourced atlas.\n',encoding='utf8')
 atlas=Path('knowledge/atlas/manifest.json');a=json.loads(atlas.read_text());a['offlineFiles']=list(dict.fromkeys(a['offlineFiles']+files+[str(OUT/'manifest.json'),str(OUT/'LICENSE.md')]));compact(atlas,a)
 print('EXPLANATORY_MANIFEST '+json.dumps({k:v for k,v in m.items() if k!='files'}),flush=True)
if __name__=='__main__':build()
