"""Compile source-attributed Pantheon biographies into lazy-loaded name/list indexes."""
import bz2, csv, io, json, pathlib, re, unicodedata, urllib.request
from collections import defaultdict

URL = "https://storage.googleapis.com/pantheon-public-data/person_2025_update.csv.bz2"
SOURCE = "Pantheon 2025 person dataset | https://pantheon.world/data/datasets"
OUT = pathlib.Path("history/people")
def key(s):
    s = unicodedata.normalize("NFD", s.lower())
    return " ".join(re.sub(r"[^a-z0-9 ]", "", s).split())
def slug(s): return key(s).replace(" ", "-")
def value(row, *names):
    return next((row[n].strip() for n in names if row.get(n) and row[n].strip().lower() not in ("nan", "none", "null", "na")), "")
def year(s):
    try:
        n = int(float(s)); return n if -10000 <= n <= 2027 else None
    except (ValueError, OverflowError): return None
def date(s,y):
    # Jan 1 is frequently a placeholder for year-only data; never claim it as exact.
    m = re.match(r"^(\d{4})-(\d{2})-(\d{2})(?:$|[ T])",s)
    return "-".join(m.groups()) if m and y and int(m[1])==y and m.groups()[1:]!=("01","01") and 1<=int(m[2])<=12 and 1<=int(m[3])<=31 else ""
def write(path, records):
    file = OUT / (path+".json"); file.parent.mkdir(parents=True, exist_ok=True)
    file.write_text(json.dumps({"version":1,"source":SOURCE,"license":"CC-BY-SA-4.0","records":records},ensure_ascii=False,separators=(",",":")),encoding="utf-8")
def main():
    with urllib.request.urlopen(URL,timeout=180) as response:
        body=bz2.decompress(response.read())
    reader=csv.DictReader(io.StringIO(body.decode("utf-8-sig")))
    print("Source fields:",reader.fieldnames)
    names,occs,countries=defaultdict(list),defaultdict(list),defaultdict(list)
    seen=set(); records=[]
    country_records=json.loads(pathlib.Path("knowledge/countries-core.json").read_text())["records"]
    country_names={code.upper():r["n"] for r in country_records for code in (r["a"],r["b"])}
    for row in reader:
        name=value(row,"name","person_name"); occupation=value(row,"occupation","occupation_name")
        if not name or not key(name): continue
        wd=value(row,"wd_id","wikidata_id")
        if wd and not re.fullmatch(r"Q\d+",wd): wd=""
        b=year(value(row,"birthyear","birth_year")); d=year(value(row,"deathyear","death_year"))
        bp=value(row,"bplace_name","birthplace","birth_place"); country=value(row,"bplace_country","birth_country","birthplace_country")
        country=country_names.get(country.upper(),country)
        dp=value(row,"dplace_name","deathplace","death_place")
        ident=wd or (key(name),b,occupation)
        if ident in seen: continue
        seen.add(ident)
        record=[name,occupation.replace("_"," ").title(),b,d,bp,country,wd,date(value(row,"birthdate","birth_date"),b),date(value(row,"deathdate","death_date"),d),dp]
        records.append(record)
        c=key(name)[0]; names[c if c.isalpha() else "misc"].append(record)
        if occupation and slug(occupation.replace("_"," ")): occs[slug(occupation.replace("_"," "))].append(record)
        if country and slug(country): countries[slug(country)].append(record)
    assert len(records)>=10000, f"Insufficient biographies: {len(records)}"
    assert sum(r[2] is not None for r in records)>len(records)*0.8, "Unexpected missing birth years"
    assert sum(bool(r[1]) for r in records)>len(records)*0.8, "Unexpected missing occupations"
    assert sum(bool(r[5]) for r in records)>len(records)*0.5, "Unexpected missing birth-country data"
    for c,rows in names.items(): write("by-name/"+c,sorted(rows,key=lambda r:key(r[0])))
    manifest={"version":1,"source":SOURCE,"license":"CC-BY-SA-4.0","count":len(records),"occupations":{},"countries":{},"nameShards":sorted(names)}
    for label,groups in (("occupations",occs),("countries",countries)):
        for k,rows in groups.items():
            path=label+"/"+k
            write(path,sorted(rows,key=lambda r:key(r[0])))
            manifest[label][k]={"path":"people/"+path,"count":len(rows)}
    write("sample",sorted(records,key=lambda r:key(r[0]))[:200])
    OUT.mkdir(parents=True,exist_ok=True)
    (OUT/"manifest.json").write_text(json.dumps(manifest,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
    print(f"{len(records)} biographies; {len(occs)} occupations; {len(countries)} countries")
if __name__=="__main__":main()
