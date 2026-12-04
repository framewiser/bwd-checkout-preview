"""Assemble the static preview pages: real shop shell (partials/) + page content (src/pages/).
Run: python3 tools/build.py   -> writes panier.html, commande.html, confirmation.html, index.html at the repo root."""
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
P = ROOT / "partials"
PAGES = {
    "panier.html": dict(title="Panier", body_id="cart", body_class="page-cart cart-filled"),
    "commande.html": dict(title="Commande", body_id="checkout", body_class="page-order bwp-checkout"),
    "confirmation.html": dict(title="Confirmation de commande", body_id="checkout", body_class="page-order-confirmation bwp-checkout"),
}
FONTS = """<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css?family=Poppins:300,regular,500,600,700,100,200,800,900|Passion+One:regular,700,900|DM+Sans:regular,500,700|Montserrat:regular,500,600,700,800&amp;subset=latin,latin-ext">
<link rel="stylesheet" href="https://fonts.googleapis.com/css?family=Montserrat:100,200,300,400,500,600,700,800,900%7CPassion+One:400,700,900&amp;display=swap">
<link rel="stylesheet" href="https://fonts.googleapis.com/icon?family=Material+Icons">"""
def page(name, title, body_id, body_class):
    base_cls = "lang-fr country-be currency-eur layout-full-width tax-display-enabled ce-kit-1"
    body = (ROOT / "src/pages" / name).read_text()
    html = f"""<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>{title} · Bubble Waffle Delicias (aperçu)</title>
<link rel="icon" href="{{ROOT}}assets/img/shop/favicon.ico">
{FONTS}
<link rel="stylesheet" href="{{ROOT}}assets/theme/theme.css">
{(P / 'head.html').read_text()}
<link rel="stylesheet" href="{{ROOT}}assets/css/preview.css">
</head>
<body id="{body_id}" class="{base_cls} {body_class}" data-elementor-device-mode="desktop">
<main>
{(P / 'header.html').read_text()}
{body}
{(P / 'footer.html').read_text()}
</main>
<div class="bwp-badge" title="Copie de prévisualisation, aucune commande réelle">Aperçu</div>
<script src="{{ROOT}}assets/js/preview.js"></script>
</body>
</html>
"""
    (ROOT / name).write_text(html.replace("{ROOT}", ""))
for n, kw in PAGES.items():
    page(n, **kw)
(ROOT / "index.html").write_text('<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="robots" content="noindex, nofollow"><meta http-equiv="refresh" content="0; url=panier.html"><title>Aperçu</title></head><body><a href="panier.html">Ouvrir l\'aperçu du panier</a></body></html>\n')
(ROOT / ".nojekyll").write_text("")
print("built", list(PAGES))
