"""Build independent, sharded 64-byte knowledge records from source datasets.
No generated filler, repeated question variants, or inferred facts count as records.
"""
import csv, hashlib, json, pathlib, re, struct, unicodedata, urllib.request, collections, xml.etree.ElementTree as ET, argparse
P=pathlib.Path
OUT=P("knowledge/atlas")
ROW=struct.Struct("<16I")
assert ROW.size==64
N=64
def norm(s):
    return " ".join(re.sub(r"[^a-z0-9 ]","",unicodedata.normalize("NFD",str(s).lower())).split())
def shard(s):
    h=2166136261
    for b in norm(s).encode():h=((h^b)*16777619)&0xffffffff
    return f"{h%N:02x}"
def read(p): return json.loads(p.read_text(encoding="utf-8"))
def dump(p,v):p.write_text(json.dumps(v,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
def fetch(url):
    with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"RuleAI educational corpus compiler"}),timeout=40) as r:
        x=r.read(90_000_001)
    if len(x)>90_000_000:raise ValueError("Source too large")
    return x
buckets=collections.defaultdict(list);counts=collections.Counter();forms=collections.Counter();sources=collections.Counter();seen=set()
licenses={
"RuleAI conceptual seed":"Original educational paraphrases; review pending",
"Pantheon":"CC BY-SA 4.0 https://pantheon.world/data/datasets",
"Wordset / WordNet":"CC BY-SA 4.0 and WordNet licence; lexicon/LICENSE-wordset.txt",
"CMUdict":"BSD-style; lexicon/LICENSE-cmudict.txt",
"Etymological Wordnet":"CC BY-SA 3.0; lexicon/NOTICE-etymology.txt",
"World Countries":"ODbL-1.0 https://github.com/mledoze/countries",
"PeriodO":"CC0 https://perio.do/",
"Gene Ontology":"CC BY 4.0 https://geneontology.org/docs/go-citation-policy/",
"UNESCO Thesaurus":"CC BY-SA 3.0 IGO https://vocabularies.unesco.org/; This dataset contains information from The UNESCO Thesaurus which is made available by UNESCO under the CC-BY-SA 3.0 IGO license."
}
# Stable per-record identifier incorporates the source identity/sense, not repeated query phrasings.
def add(s,p,o,d,t,source,identity="",condition="",rule="",evidence="",objid=""):
    s,p,o,d,t,identity,condition,rule,evidence,objid=map(str,(s,p,o,d,t,identity,condition,rule,evidence,objid))
    if not norm(s) or not o.strip() or len(o)>12000:return
    key=(norm(s),p,o,d,t,source,identity,condition,rule)
    if key in seen:return
    seen.add(key)
    rid=hashlib.sha256(json.dumps(key,ensure_ascii=False).encode()).digest()[:8]
    buckets[shard(s)].append((norm(s),rid,s,p,o,d,t,source,condition,rule,evidence,identity,objid))
    counts[d]+=1;forms[t]+=1;sources[source]+=1
def seed():
    for r in csv.DictReader(P("knowledge/concepts.tsv").open(encoding="utf8"),delimiter="\t"):
        s,d=r["subject"],r["discipline"];i="concept:"+norm(s)
        for key,kind in [("definition","conceptual"),("mechanism","causal"),("application","procedural context"),("condition","conditional"),("equation","mathematical")]:
            if r[key]:add(s,key,r[key],d,kind,"RuleAI conceptual seed",i,rule=r["equation"] if key=="equation" else "")
        for o in r["related"].split(";"):
            if o:add(s,"related to",o,d,"relational","RuleAI conceptual seed",i,objid="concept:"+norm(o))
def existing():
    for f in sorted(P("history/people/by-name").glob("*.json")):
        for r in read(f)["records"]:
            if len(r)<10:continue
            name,occ,birth,death,bp,country,wd,bd,dd,dp=r[:10];ident=wd or name+"|"+str(birth)
            for pred,val in [("occupation",occ),("birth date",bd or birth),("death date",dd or death),("birthplace",bp),("birth country",country),("deathplace",dp)]:
                if val is not None and val!="":add(name,pred,val,"History","factual","Pantheon",ident,evidence=wd)
    for f in sorted(P("lexicon").glob("*.json")):
        if not re.fullmatch(r"[a-z]|misc",f.stem):continue
        for w,(defs,pron) in read(f)["entries"].items():
            for i,(pos,definition,synonyms) in enumerate(defs):
                key=w+"|"+pos+"|"+str(i)
                add(w,"definition",definition,"Language","conceptual","Wordset / WordNet",key,condition=pos)
                for syn in synonyms:add(w,"synonym",syn,"Language","relational","Wordset / WordNet",key,condition=pos)
            for ph in pron:add(w,"pronunciation",ph,"Language","factual","CMUdict",w,condition="US English phonemes")
    for f in sorted(P("lexicon/roots").glob("*.json")):
        if not re.fullmatch(r"[a-z]|misc",f.stem):continue
        for w,r in read(f)["entries"].items():
            if isinstance(r,dict):
                for path in r.get("origins",[]):
                    if path:add(w,"etymology"," → ".join(form+" ("+lang+")" for form,lang in path),"Language","relational","Etymological Wordnet",w)
                for derived,form,lang in r.get("derived",[]):add(w,"derived word",derived,"Language","relational","Etymological Wordnet",w,condition=form+" ("+lang+")")
    for r in read(P("knowledge/countries-core.json"))["records"]:
        for p,v in [("capital",r["k"]),("region",r["r"]),("subregion",r["s"]),("official name",r["o"]),("country code",r["a"]),("currency",r["c"]),("official language",r["l"]),("area km²",r["z"])]:
            for o in v if isinstance(v,list) else [v]:
                if o is not None and o!="":add(r["n"],p," — ".join(o) if isinstance(o,list) else o,"Geography","factual","World Countries",r["a"])
    f=P("history/periods.json")
    if f.exists():
        for id,labels,start,end,region,locations,publication,url in read(f)["records"]:
            if labels:add(labels[0],"period chronology",start+" to "+end,"History","factual","PeriodO",id,condition=region,evidence=url)
def go():
    url="https://purl.obolibrary.org/obo/go/go-basic.obo"
    raw=fetch(url).decode("utf-8");terms={}
    version=next((x.split(": ",1)[1] for x in raw.splitlines() if x.startswith("data-version: ")),"unknown")
    for block in raw.split("[Term]")[1:]:
        fields=collections.defaultdict(list)
        for line in block.splitlines():
            if line.startswith("["):break
            if ": " in line:
                k,v=line.split(": ",1);fields[k].append(v)
        if fields["is_obsolete"]==["true"] or not fields["id"] or not fields["name"]:continue
        terms[fields["id"][0]]=fields
    assert len(terms)>20000
    for id,f in terms.items():
        s=f["name"][0];evidence=id+" | "+version
        for de in f["def"]:
            m=re.match(r'"(.*?)" \[',de)
            if m:add(s,"definition",m[1],"Biology","conceptual","Gene Ontology",id,evidence=evidence)
        for parent in f["is_a"]:
            oid=parent.split(" ! ")[0]
            if oid in terms:add(s,"is a",terms[oid]["name"][0],"Biology","relational","Gene Ontology",id,evidence=evidence,objid=oid)
        for rel in f["relationship"]:
            m=re.match(r"(part_of|regulates|positively_regulates|negatively_regulates) (GO:\d+)",rel)
            if m and m[2] in terms:add(s,m[1].replace("_"," "),terms[m[2]]["name"][0],"Biology","relational","Gene Ontology",id,evidence=evidence,objid=m[2])
def unesco():
    url="https://vocabularies.dev.unesco.org/exports/thesaurus/latest/unesco-thesaurus.rdf"
    root=ET.fromstring(fetch(url));sk="{http://www.w3.org/2004/02/skos/core#}";rdf="{http://www.w3.org/1999/02/22-rdf-syntax-ns#}";lang="{http://www.w3.org/XML/1998/namespace}lang"
    terms={}
    for el in root.iter():
        id=el.get(rdf+"about")
        labels=[x.text for x in el.findall(sk+"prefLabel") if x.get(lang)=="en" and x.text]
        if id and labels:terms[id]=(labels[0],el)
    assert len(terms)>1000
    for id,(s,el) in terms.items():
        for p in ("broader","related"):
            for x in el.findall(sk+p):
                oid=x.get(rdf+"resource")
                if oid in terms:add(s,"broader concept" if p=="broader" else "related to",terms[oid][0],"Interdisciplinary taxonomy","relational","UNESCO Thesaurus",id,evidence=id,objid=oid)
        for x in el.findall(sk+"scopeNote")+el.findall(sk+"definition"):
            if x.get(lang)=="en" and x.text:add(s,"scope note",x.text,"Interdisciplinary taxonomy","conceptual","UNESCO Thesaurus",id,evidence=id)
def write():
    OUT.mkdir(exist_ok=True,parents=True);manifest={"version":1,"recordBytes":64,"shards":{},"count":sum(counts.values()),"disciplines":dict(counts),"forms":dict(forms),"sources":dict(sources),"licenses":licenses}
    filelist=[]
    for part,rows in sorted(buckets.items()):
        strings=[""];stringids={"":0}
        def sid(s):
            if s not in stringids:stringids[s]=len(strings);strings.append(s)
            return stringids[s]
        index={};data=bytearray()
        for k,rid,s,p,o,d,t,source,c,rule,e,id,objid in sorted(rows,key=lambda r:(r[0],r[2],r[3],r[4])):
            if k not in index:index[k]=[len(data)//64,0]
            index[k][1]+=1
            row=ROW.pack(*struct.unpack("<2I",rid),*(sid(x) for x in (s,p,o,d,t,source,c,rule,e,id,objid)),0,0,0)
            data.extend(row)
        bp=OUT/(part+".bin");mp=OUT/(part+".json");bp.write_bytes(data);dump(mp,{"strings":strings,"index":index})
        assert bp.stat().st_size==len(rows)*64
        manifest["shards"][part]={"count":len(rows),"bytes":len(data),"sha256":hashlib.sha256(data).hexdigest(),"metadataBytes":mp.stat().st_size}
        filelist+=["knowledge/atlas/"+bp.name,"knowledge/atlas/"+mp.name]
    manifest["coreBytes"]=manifest["count"]*64
    manifest["metadataBytes"]=sum(x["metadataBytes"] for x in manifest["shards"].values())
    manifest["offlineFiles"]=["./","index.html","sw.js","knowledge/atlas/manifest.json"]+filelist+[str(p) for folder in ("lexicon","history","knowledge") for p in P(folder).rglob("*.json") if not str(p).startswith("knowledge/atlas/")]
    dump(OUT/"manifest.json",manifest)
    print(json.dumps({k:manifest[k] for k in ("count","coreBytes","metadataBytes","disciplines","forms","sources")},indent=2))
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--seed-only",action="store_true");args=p.parse_args()
    seed()
    if not args.seed_only:
        existing()
        for func in (go,unesco):
            try:func()
            except Exception as e:print("Additional source unavailable:",func.__name__,repr(e))
        assert sum(counts.values())>=1_000_000, "Million-record target not reached; do not publish incomplete build"
    write()
