# Bubble Waffle Delicias, aperçu du nouveau checkout

Copie statique et cliquable du panier et du checkout de bubblewaffle-delicias.be, avec la nouvelle mise en page du checkout.
Aucune commande réelle, aucun champ de carte, aucune requête vers la boutique. Pages en `noindex`.

Pages : `panier.html` (panier) > `commande.html` (checkout en une page) > `confirmation.html`.

## Modifier
- Contenu des pages : `src/pages/*.html`
- Styles du nouveau checkout : `assets/css/preview.css` (le thème réel est dans `assets/theme/theme.css`, ne pas le modifier)
- Comportement (quantité, livraison, paiement, TVA/VIES simulé, mode client existant/invité) : `assets/js/preview.js`
- Puis reconstruire : `python3 tools/build.py` (génère les pages à la racine)

## Outils
- `tools/fetch_theme.py` : récupère le CSS du thème et ses fichiers depuis la boutique
- `tools/extract_shell.py <page.html>` : extrait l'en-tête, le pied de page et les styles d'une page enregistrée de la boutique
- `tools/build.py` : assemble les pages

## Numéros de TVA de test
- `FR39356000000`, `NL814217412B01` : valides, TVA 0 % (autoliquidation) si le pays de livraison correspond et n'est pas la Belgique
- Livraison en Belgique : la TVA reste appliquée
- Numéro mal formé : message d'erreur, TVA conservée
