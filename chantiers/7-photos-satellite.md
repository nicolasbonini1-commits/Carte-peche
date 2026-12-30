# Chantier 7 — photos satellite : raison du manque, images coupées, satellites complémentaires (30 déc. 2026)

## État : v33 prête sur la branche `essai-photos-2`, PAS en ligne (accord de Nico à demander)
- Fiche sans photo : dit pourquoi (nuages / satellite passé à côté, avec les dates) et le prochain passage prévu. Champs `passages` et `prochains` de `photos.json`.
- Prévision : même satellite, même orbite tous les 10 jours ; contrôle au catalogue de juin à déc. 2026 (secteur de Maguelone) : 56 passages sur 58 retrouvés.
- Image coupée par le bord de la bande : gardée si rien ne manque à ±200 m du poste et 30 % au plus à ±600 m. Cas rare : 1 photo gagnée du 27 nov. au 29 déc. (poste 19, 29 déc.).
- Limite de 5 jours inchangée (Nico, 30 déc. : « c'est la limite »).
- Essai Chrome run 52701997952 : 82/82 (29 fiches, classement identique à `main`, hors réseau, ancienne liste gardée). Résultats : `essais-photos-resultats/passage-2026-12-30-08h19/`.
- Au moment de la mise en ligne : ne pas mettre sur `main` `outils/essai_photos/` ni `.github/workflows/essai-photos.yml`.

## Satellites gratuits testés (branche `essai-satellites`, résultats `essais-satellites`)
- **VIIRS (NOAA-20 et NOAA-21), par NASA GIBS, sans compte** : toute la côte chaque jour, 375 m. Du 26 nov. au 29 déc. (34 jours), côte Palavas-Frontignan visible environ 20 jours, comptés à l'œil sur les planches ; Sentinel-2 au poste 11 du 27 nov. au 29 déc. : 3 jours. Montre panaches et eau chargée au large ; ne montre ni digue ni chenal.
- **Landsat 8/9 en 30 m (HLS), par GIBS, sans compte** : digues visibles ; 6 passages en déc. (1, 8, 9, 16, 24, 25) + 17 déc. absent ; mise en ligne mesurée en déc. : 1,6 à 2,3 jours (tuiles nord), 1,6 à 5,3 jours (tuiles sud, Agde-Valras) ; jusqu'à 35 jours en nov. Pixels noirs dans l'eau.
- **Sentinel-3 (EUMETView, sans compte)** : chaque jour, 300 m, mais couleurs saturées sur la mer : moins lisible que VIIRS.
- Écartés : Landsat direct USGS (compte exigé), MODIS Terra (vide), radar Sentinel-1 (ne voit pas la couleur de l'eau).
