"""Embed the independently licensed and curated reference datasets."""
import json
from pathlib import Path
import re
ROOT = Path(__file__).resolve().parents[1]
page = ROOT / "index.html"
html = page.read_text(encoding="utf-8")
for name, path in (
    ("historicalEvents", "knowledge/events-core.json"),
    ("countryPack", "knowledge/countries-core.json"),
):
    data = json.loads((ROOT / path).read_text(encoding="utf-8"))
    payload = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    html, count = re.subn(r"^const " + name + r"=.*?;$", lambda _: "const " + name + "=" + payload + ";", html, flags=re.M)
    if count != 1:
        raise RuntimeError(f"Expected one {name} data declaration, found {count}")
page.write_text(html, encoding="utf-8")
