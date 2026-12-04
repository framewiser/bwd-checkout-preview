"""Download the live shop theme CSS and the files it references, rewrite url() to local copies.
Run: python3 tools/fetch_theme.py <theme-css-url>   (read-only GETs, nothing is written to the shop)"""
import hashlib, re, sys, urllib.request
from pathlib import Path
from urllib.parse import urljoin, urlparse
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets/theme"; FILES = OUT / "files"; FILES.mkdir(parents=True, exist_ok=True)
UA = {"User-Agent": "Mozilla/5.0 (preview copy fetch)"}
def get(u):
    return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=30).read()
css_url = sys.argv[1]
css = get(css_url).decode("utf-8", "replace")
cache = {}
def rep(m):
    raw = m.group(1).strip().strip("'\"")
    if raw.startswith("data:") or raw.startswith("#"):
        return m.group(0)
    full = urljoin(css_url, raw)
    clean = full.split("#")[0].split("?")[0]
    frag = "#" + full.split("#", 1)[1] if "#" in full else ""
    if clean not in cache:
        ext = Path(urlparse(clean).path).suffix or ".bin"
        name = hashlib.sha1(clean.encode()).hexdigest()[:12] + ext
        try:
            (FILES / name).write_bytes(get(full.split("#")[0])); cache[clean] = name
        except Exception as e:
            print("skip", full, e); cache[clean] = None
    return f"url(files/{cache[clean]}{frag})" if cache[clean] else m.group(0)
css = re.sub(r"url\(([^)]+)\)", rep, css)
(OUT / "theme.css").write_text(css)
print("ok", len(cache), "files")
