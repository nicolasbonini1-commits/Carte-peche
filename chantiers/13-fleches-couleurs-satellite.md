# Chantier 13 — Flèches sur la terre, couleurs perdues, vue satellite trop large (30 déc. 2026)

**État : en ligne (v39), accord de Nico le 30 déc. 2026 à 21 h 39 (« mets tout en ligne »).** Captures de Nico : 30 déc., 20 h 44 à 20 h 47.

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

## Fait le 30 déc., 21 h - 21 h 30
- `fonds/dist.png` (20 Ko, remplace `mer.png`) : distance à la terre tous les 1/8 de maille ; `outils/courant/distance.py`, 31 s, grille de 14 m, trait de côte par bandes. Terre = laser du Shom OU côte OSM. Ports, chenaux, lits : exclus (un cercle de 300 m de rayon n'y entre pas).
- Flèche de mer dessinée seulement si elle tient tout entière en mer, à 25 m au moins du bord [P]. Pas de nouvel emplacement au-delà du zoom 15 : de très près (17 et plus), il y a peu ou pas de flèche à l'écran, c'est voulu.
- Le canvas suit la carte pendant le zoom (`suivreZoom`, même calcul que `L.Renderer`). Position exacte (`pix`) : Leaflet arrondit au pixel, soit 28 m au zoom 12.
- Flèches de fleuve (orange) courbées le long de l'axe, à emplacements fixes (milieu, quarts, huitièmes) ; pas dessinées si elles sont plus longues que l'axe.
- 2 règles de gris retirées ; texte de la vue Fonds changé. La vue Zones loup garde ses fonds pâles (`.vue-loup .relief-bande`, voulu depuis la v36 pour faire ressortir les zones).
- Découvert : au Petit Rhône, le laser de 2014-2015 code le milieu du lit comme de la terre. La photo Sentinel-2 du 29 déc. 2026 montre l'axe OSM au milieu de l'eau : la flèche orange est bien placée.

## Essai
Banc `outils/essai_fleches/` (`essai.js`, puis `terre.py` : contrôle à part, sans `dist.png`), tâche `essai-fleches.yml`, résultats `essais-fleches-couleurs/passage-2026-12-30-21h14/`, run 52831419241 : **48/48**. 29 postes x 8 zooms : flèches de mer touchant la terre 488 sur 11 989 (v38, témoin) → 0 sur 8 989 ; fleuves 0 sur 96. Classement identique 3 fois sur 3, alertes identiques, hors réseau OK, 0 erreur JS. Pas vu : l'A55 en vrai.

## Photos (point 3, accord de Nico 21 h 39)
Photo nette ouverte d'office quand elle existe ; vue large fermée, renommée « Panaches au large ». Si une nouvelle liste arrive pendant la lecture, ce que Nico a ouvert ou fermé est gardé. 2e essai (run 52835749447, `passage-2026-12-30-21h40`) : 80/80, 11 postes sur 29 avec une photo nette.

En ligne : commit 1f74d9f, v39 vue à 21 h 53, contrôle du vrai site **80/80** (run 52837768427). Alertes : passage lancé par Home Assistant à 21 h 05 réussi en 22 s.

## Détail du bord : déjà là (question de Nico, 21 h 39)
Mesuré le 30 déc. sur l'eau à moins de 100 m du bord, dans un rayon de 600 m autour de chaque poste et point « autour » : tout ce que le laser a vu y est à 1,7 m par point (carreaux z16), le reste (0 à 4 %) à 3,5 m. Vide = jamais mesuré, pas un défaut de précision : lit du Petit Rhône, chenal du Grau-du-Roi, partie de l'Hérault, de La Grande-Motte (9) et du Grand Rhône (29), étangs du Ponant (20) et de Thau (28). Les fichiers du Shom sont à 1 m : passer de 1,7 à 1 m gagnerait peu, l'erreur en hauteur étant de 30 à 50 cm. Rien ajouté.
