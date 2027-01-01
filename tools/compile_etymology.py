#!/usr/bin/env python3
"""Generate independent English etymology shards from Etymological Wordnet."""
import argparse
import json
import pathlib
import unicodedata
import urllib.request
from collections import defaultdict

ROOT = pathlib.Path(__file__).resolve().parents[1]
UPSTREAM = "https://raw.githubusercontent.com/jmsv/ety-python/15ddf84b658bb1ccc91e793e2014d17fde80457b/ety/data/"
SOURCE = "https://github.com/jmsv/ety-python/tree/15ddf84b658bb1ccc91e793e2014d17fde80457b/ety/data"
SHARDS = [*'abcdefghijklmnopqrstuvwxyz', 'misc']

def download(name):
    req = urllib.request.Request(UPSTREAM + name, headers={"User-Agent": "RuleAI-lexicon/0.22"})
    with urllib.request.urlopen(req, timeout=180) as response:
        return json.load(response)

def key(word):
    return unicodedata.normalize("NFC", word).replace("’", "'").strip().lower()

def shard(word):
    return word[0] if word and 'a' <= word[0] <= 'z' else 'misc'

def paths(data, english_word, languages):
    def children(lang, form):
        return [(f, l) for item in data.get(lang, {}).get(form, []) if isinstance(item, dict) for f, l in item.items() if isinstance(f, str) and isinstance(l, str)]
    # Preserve every immediate recorded source form. Extend each when the next
    # recorded source is unambiguous, avoiding false sense-specific selections.
    out = []
    for form, lang in children("eng", english_word):
        path = [(form, lang)]
        seen = {("eng", english_word), (lang, form)}
        for _ in range(7):
            next_links = children(*reversed(path[-1]))
            if len(next_links) != 1:
                break
            f, l = next_links[0]
            if (l, f) in seen:
                break
            seen.add((l, f))
            path.append((f, l))
        names = [[f, languages.get(l, l)] for f,l in path]
        if names not in out:
            out.append(names)
    return out

def compile_roots(data, languages, output, minimum):
    grouped = {s: defaultdict(lambda: {'origins':[], 'derived':[]}) for s in SHARDS}
    direct_count = 0
    for word in data.get("eng", {}):
        w = key(word)
        if not w:
            continue
        for path in paths(data, word, languages):
            origins=grouped[shard(w)][w]["origins"]
            if path not in origins:
                origins.append(path)
            for form,lang in path:
                formkey=key(form)
                if not formkey or formkey==w:
                    continue
                # Accept accent-free lookup while retaining the original form and language.
                aliases={formkey, ''.join(c for c in unicodedata.normalize('NFD',formkey) if not unicodedata.combining(c))}
                for alias in aliases:
                    if alias:
                        refs=grouped[shard(alias)][alias]["derived"]
                        link=[w,form,lang]
                        if link not in refs:
                            refs.append(link)
    total = sum(bool(row['origins']) for d in grouped.values() for row in d.values())
    derived = sum(bool(row['derived']) for d in grouped.values() for row in d.values())
    for d in grouped.values():
        for row in d.values():
            row['derived'].sort()
    if total < minimum:
        raise ValueError(f"Only {total} etymology entries; refusing incomplete build.")
    output.mkdir(parents=True, exist_ok=True)
    for s, entries in grouped.items():
        (output / f"{s}.json").write_text(json.dumps({"version":1,"shard":s,"entries":entries}, ensure_ascii=False,separators=(",",":")), encoding="utf-8")
    (output / "manifest.json").write_text(json.dumps({"source":SOURCE,"license":"CC-BY-SA-3.0","headwords":total,"root_forms_with_derivatives":derived,"description":"Recorded immediate roots and unique continuing paths from Etymological Wordnet 2013-02-08, not full narrative derivations."}, indent=2), encoding="utf-8")
    print(f"Compiled {total} English headwords with recorded roots")

if __name__ == "__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--input", type=pathlib.Path)
    parser.add_argument("--languages", type=pathlib.Path)
    parser.add_argument("--output", type=pathlib.Path, default=ROOT/"lexicon"/"roots")
    parser.add_argument("--minimum", type=int, default=10000)
    args=parser.parse_args()
    data=json.loads(args.input.read_text()) if args.input else download("etymologies.json")
    if args.languages:
        langs=json.loads(args.languages.read_text())
    else:
        langs=download("iso-639-3.json")
        langs.update(download("iso-639-2.json"))
    langs.update({"lat":"Latin","grc":"Ancient Greek","enm":"Middle English","ang":"Old English","fro":"Old French","p_ine":"Proto-Indo-European","p_gem":"Proto-Germanic","eng":"English","fra":"French","fre":"French"})
    compile_roots(data, langs, args.output, args.minimum)
