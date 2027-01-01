#!/usr/bin/env python3
"""Development-only Wikidata CC0 compiler. No runtime network dependency."""
import json, urllib.request, urllib.parse, pathlib, time
ROOT=pathlib.Path(__file__).resolve().parents[1]
QUERIES={
"country-currency":("Geography","currency","?s wdt:P31 wd:Q6256; wdt:P38 ?o."),
"country-capital":("Geography","capital","?s wdt:P31 wd:Q6256; wdt:P36 ?o."),
"element-symbol":("Chemistry","chemical symbol","?s wdt:P31 wd:Q11344; wdt:P246 ?o."),
"element-number":("Chemistry","atomic number","?s wdt:P31 wd:Q11344; wdt:P1086 ?o."),
"planet-orbit":("Astronomy","orbits","?s wdt:P31 wd:Q634; wdt:P397 ?o."),
"country-continent":("Geography","continent","?s wdt:P31 wd:Q6256; wdt:P30 ?o.")
}
def fetch(pattern):
    query="SELECT DISTINCT ?s ?sLabel ?o ?oLabel WHERE { "+pattern+' SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } } LIMIT 10000'
    url="https://query.wikidata.org/sparql?"+urllib.parse.urlencode({"query":query,"format":"json"})
    req=urllib.request.Request(url,headers={"User-Agent":"RuleAI-KnowledgeCompiler/0.1 (https://github.com/Kieza3131/RuleAI)","Accept":"application/sparql-results+json"})
    with urllib.request.urlopen(req,timeout=90) as response:
        return json.load(response)["results"]["bindings"]
def main():
    records=[]
    for key,(discipline,predicate,pattern) in QUERIES.items():
        for b in fetch(pattern):
            subject=b["sLabel"]["value"]; obj=b.get("oLabel",b["o"])["value"]
            if subject.startswith("Q") and subject[1:].isdigit(): continue
            if obj.startswith("Q") and obj[1:].isdigit(): continue
            records.append([subject,predicate,obj,discipline,b["s"]["value"]])
        time.sleep(1)
    records=sorted(set(map(tuple,records)))
    target=ROOT/"knowledge"/"wikidata-core.json"
    target.parent.mkdir(exist_ok=True)
    target.write_text(json.dumps({"version":1,"source":"Wikidata CC0","records":records},ensure_ascii=False,separators=(",",":")),encoding="utf-8")
    print(len(records),"records",target)
if __name__=="__main__": main()
