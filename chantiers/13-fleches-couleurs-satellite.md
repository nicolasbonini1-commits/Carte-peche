# Chantier 13 — Flèches sur la terre, couleurs perdues, vue satellite trop large (30 déc. 2026)

**État : diagnostic fait, RIEN DE CODÉ. Branche `essai-fleches-couleurs` (partie de `main` v38). Captures de Nico : 30 déc., 20 h 44 à 20 h 47.**

## 1. Flèches de mer sur la terre, et qui bougent au zoom
- Cause sur la terre : `enMer` (js/app.js) lit `fonds/mer.png`, un point tous les ≈ 130 m : trop grossier de près.
- Cause probable du mouvement (lue dans le code, pas reproduite) : `courCv` porte la classe `leaflet-zoom-hide` et n'est pas mis à l'échelle pendant le zoom à deux doigts ; de plus `dessinerCourant` ajoute des flèches à chaque niveau de zoom.
- Correction prévue :
  - image `fonds/dist.png` : distance à la terre tous les 1/8 de maille du modèle ; une flèche n'est dessinée que si toute sa longueur tient en mer (demi-longueur + marge) ; pas de flèche bleue dans les ports, chenaux et lits ;
  - emplacements fixes à partir du zoom 15 (1/8 de maille), sans en ajouter plus près : le modèle a un point tous les 2 km ;
  - pendant le zoom, déplacer et mettre à l'échelle le canvas comme `L.Renderer` (événements `zoom` et `zoomanim`) ;
  - `courIci` (toucher la carte) utilise encore `enMer` : ne plus donner de courant sur la terre.
- Fabrication de `dist.png` : 1er essai arrêté faute de mémoire (grille de 9 000 x 16 800 points à 10 m). Travailler par bandes ou à 20 m. Trait de côte : carreaux `fonds/b1/16` et `15` déjà dans le dépôt (1 à 251 = eau, 255 = terre), et `roaring_landmask` ailleurs (voir `outils/courant/masque.py`). Pas besoin de retélécharger les relevés du Shom.

## 2. Carte en noir et blanc
- Cause : ajouté dans la v38, `css/style.css`, 2 règles `.vue-fonds .leaflet-tile-pane …` (`grayscale`). Elles grisent aussi la couche « Bateaux de pêche ».
- Correction prévue : retirer ces 2 règles, et la phrase « Fond de carte en gris : pas mesuré » d'`index.html` (dire : eau unie, sans relief ni chiffre = pas mesurée).

## 3. Vue large (VIIRS) trop vaste
- VIIRS voit un point tous les 375 m : agrandi sur le Petit Rhône, l'image devient floue, ni digue ni chenal (vérifié le 30 déc.).
- La vue nette existe déjà dans la fiche, juste au-dessus : « 📷 Photos satellite » (Sentinel-2, 10 m, 3 km autour du poste). Celle du 29 déc. au poste 1 montre le chenal et la limite du panache. Limite : 1 passage tous les 2 à 5 jours environ, et il faut un ciel dégagé ; le 30 déc., 11 postes sur 29 en ont une.
- Autres satellites gratuits déjà testés (`chantiers/7-photos-satellite.md`) : Landsat 30 m (≈ 2 jours de retard, digues à peine visibles, couleurs peu fiables), Sentinel-3 300 m. Rien de mieux que Sentinel-2.
- Décision de Nico : si on ne peut pas faire mieux, garder la vue large.
- Proposé, à confirmer : photo nette ouverte d'office quand elle existe ; vue large fermée, renommée « panaches au large ».

## Ensuite
Essai Chrome (banc `outils/essai_continu/essai.js` de la branche `essai-fonds-continus`) : ajouter « aucune flèche sur la terre » pour les 29 postes à plusieurs zooms, flèches fixes pendant un zoom à deux doigts, couleurs du fond de carte. Cache v39. Accord de Nico avant `main`.
