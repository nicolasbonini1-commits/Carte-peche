# Chantier 7 — photos satellite : raison du manque, images coupées, satellites complémentaires (30 déc. 2026)

## État : v33 EN LIGNE (accord de Nico 30 déc. 9 h 05, commit 4cea4f8, Pages 9 h 07, contrôle en ligne run 52709388082 : 113/113)
- Fiche sans photo : dit pourquoi (nuages / satellite passé à côté, avec les dates) et le prochain passage prévu. Champs `passages` et `prochains` de `photos.json`.
- Prévision : même satellite, même orbite tous les 10 jours ; contrôle au catalogue de juin à déc. 2026 (secteur de Maguelone) : 56 passages sur 58 retrouvés.
- Image coupée par le bord de la bande : gardée si rien ne manque à ±200 m du poste et 30 % au plus à ±600 m. Cas rare : 1 photo gagnée du 27 nov. au 29 déc. (poste 19, 29 déc.).
- Limite de 5 jours inchangée (Nico, 30 déc. : « c'est la limite »).
- 1er essai Chrome run 52701997952 : 82/82 (29 fiches, classement identique à `main`, hors réseau, ancienne liste gardée). Résultats : `essais-photos-resultats/passage-2026-12-30-08h19/`.
- Banc d'essai sur la branche `essai-photos-2` seulement (`outils/essai_photos/`, `essai-photos.yml`).

## Satellites gratuits testés (branche `essai-satellites`, résultats `essais-satellites`)
- **VIIRS (NOAA-20 et NOAA-21), par NASA GIBS, sans compte** : toute la côte chaque jour, 375 m. Du 26 nov. au 29 déc. (34 jours), côte Palavas-Frontignan visible environ 20 jours, comptés à l'œil sur les planches ; Sentinel-2 au poste 11 du 27 nov. au 29 déc. : 3 jours. Montre panaches et eau chargée au large ; ne montre ni digue ni chenal.
- **Landsat 8/9 en 30 m (HLS), par GIBS, sans compte** : digues visibles ; 6 passages en déc. (1, 8, 9, 16, 24, 25) + 17 déc. absent ; mise en ligne mesurée en déc. : 1,6 à 2,3 jours (tuiles nord), 1,6 à 5,3 jours (tuiles sud, Agde-Valras) ; jusqu'à 35 jours en nov. Pixels noirs dans l'eau.
- **Sentinel-3 (EUMETView, sans compte)** : chaque jour, 300 m, mais couleurs saturées sur la mer : moins lisible que VIIRS.
- Écartés : Landsat direct USGS (compte exigé), MODIS Terra (vide), radar Sentinel-1 (ne voit pas la couleur de l'eau).

## Vue large VIIRS (décision de Nico, 30 déc. 8 h 42 : complément, ne remplace pas Sentinel-2) — en ligne dans la v33
- `outils/satellite/vue_large.py`, étape de `photos.yml` après les photos ; champ `large` de `photos.json`. Au plus 6 images d'environ 100 Ko.
- Fiche : la plus récente + une antérieure de 5 jours au plus où le poste est visible (choix fait par l'appli, poste par poste).
- Tri des nuages : clair > 85 sur plus de 20 % du cercle de 4 km = poste caché ; jour gardé si la moitié des postes est visible. Contre Sentinel-2 (17 jours, 650 cas, seuils voisins 80 et 90) : ≈ 85 % d'accord ; les désaccords groupés (27 nov., 2 déc.) sont de vrais changements de ciel, vus sur les images. Seuils réglés et contrôlés sur les mêmes jours : à revoir après un mois.
- Décembre rejoué matin par matin (1er-30) : 28 matins avec au moins une image, 16 avec les deux, 2 sans rien (6 et 21 déc.) ; Sentinel-2 au poste 11 : 12 matins avec au moins une photo, 3 avec deux.
- Essai Chrome run 52705687044 : 113/113, `essais-photos-resultats/passage-2026-12-30-08h45/`.
