"""Extract the real shop's header, footer, head styles and body classes from a saved rendered page.
Writes partials/head.html, partials/header.html, partials/footer.html. Downloads header/footer images.
Run: python3 tools/extract_shell.py ../raw/d_cart.html"""
import re, sys, urllib.request, hashlib
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
P = ROOT / "partials"; P.mkdir(exist_ok=True)
IMG = ROOT / "assets/img/shop"; IMG.mkdir(parents=True, exist_ok=True)
BASE = "https://bubblewaffle-delicias.be"
h = Path(sys.argv[1]).read_text()
head = h[:h.find("<body")]
styles = "\n".join(re.findall(r"<style[^>]*>.*?</style>", head, re.S))
def block(tag, idattr):
    i = h.find(f'<{tag} id="{idattr}"'); j = h.find(f"</{tag}>", i) + len(tag) + 3
    return h[i:j]
header, footer = block("header", "header"), block("footer", "footer")
def localize(html):
    html = re.sub(r"<script.*?</script>", "", html, flags=re.S)
    def img(m):
        attr, url = m.group(1), m.group(2)
        if not re.search(r"\.(webp|png|jpe?g|svg|gif)(\?|$)", url) or url.startswith("data:"): return m.group(0)
        full = url if url.startswith("http") else BASE + url
        name = hashlib.sha1(full.encode()).hexdigest()[:10] + Path(full.split("?")[0]).suffix
        dest = IMG / name
        if not dest.exists():
            try: dest.write_bytes(urllib.request.urlopen(urllib.request.Request(full, headers={"User-Agent": "Mozilla/5.0"}), timeout=30).read())
            except Exception as e: print("skip", full, e); return m.group(0)
        return f'{attr}="{{ROOT}}assets/img/shop/{name}"'
    html = re.sub(r'(src|data-src)="([^"]+)"', img, html)
    html = re.sub(r'\s(srcset|data-srcset)="[^"]*"', "", html)
    # cart links stay inside the preview, everything else points at the real shop
    html = re.sub(r'href="https://bubblewaffle-delicias\.be/(fr|en|nl)/(panier|cart)\?action=show"', 'href="{ROOT}panier.html"', html)
    html = re.sub(r'href="https://bubblewaffle-delicias\.be/fr/"', 'href="{ROOT}index.html"', html)
    html = re.sub(r'href="/(?!/)', f'href="{BASE}/', html)
    return unjs(html)

def unjs(html):
    """Undo what Elementor's JS wrote into the captured DOM (desktop widths, sticky clones),
    so the static copy lays out by CSS alone on every screen size."""
    from bs4 import BeautifulSoup
    soup = BeautifulSoup(html, "html.parser")
    for el in soup.select(".elementor-sticky__spacer"):
        el.decompose()
    for el in soup.select("[style]"):
        if "elementor-section" in (el.get("class") or []) or "elementor-sticky" in (el.get("class") or []):
            del el["style"]
    for el in soup.select("[style*=\"1440px\"]"):
        del el["style"]
    for el in soup.select(".elementor-sticky--active, .elementor-sticky--effects"):
        el["class"] = [c for c in el["class"] if c not in ("elementor-sticky--active", "elementor-sticky--effects")]
    return str(soup)
body_cls = re.search(r'<body[^>]*class="([^"]*)"', h).group(1)
(P / "head.html").write_text(styles)
(P / "header.html").write_text(localize(header))
(P / "footer.html").write_text(localize(footer))
(P / "body_class.txt").write_text(body_cls)
print("ok", len(styles), len(header), len(footer), body_cls)
