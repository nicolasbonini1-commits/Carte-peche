# Chantier 11 — Flèches du courant (30 déc. 2026)

**État : mis en ligne (v37), accord de Nico 30 déc. 18 h 04, commit 5f0fe32, vue en ligne à 18 h 05, contrôle du vrai site 78/78 `essais-courant/passage-2026-12-30-18h04/`.**

Demandes de Nico : 16 h 51 « notifier via des flèches le courant, si possible actualisé » ; 17 h 28 : flèches trop grosses, pas à l'échelle, et il manque le courant des fleuves et chenaux. La 1re version (SMOC, 8 km) est abandonnée.

## Ce que fait l'essai
- **Mer (bleu)** : modèle HYCOM3D du Shom, Méditerranée nord, 1/60° (≈ 2 km), horaire, recalculé chaque jour, jusqu'à J+4. Lu par le téléphone (images WMS en gris, `js/courant.js`), 2 images de ≈ 2 Ko par heure. Longueur = vitesse (1 km/h = 26 px, 40 px de près).
- **Fleuves (orange, zoom 12 et plus)** : débit mesuré ÷ section. Lez (28 m × 1,5-2 m) et Orb (94 m × 3,5 m) : laser du Shom 2015. Petit Rhône (145 m) et Hérault (112 m) : largeur OSM, profondeur inconnue, fourchette [P]. Petit Rhône = 10 % du Rhône, 14 % en forte crue [S, fiche UHC25].
- **Graus (orange)** : Grau-du-Roi, Ponant, Prévost, Pisse-Saumes. Sens probable [P] : mer à Port-Camargue (Hub'Eau Y354000101) ≥ 5 cm au-dessus de sa moyenne de 24 h et en hausse = entre ; l'inverse = sort ; sinon flèche double « ? ». Vidourle ≥ 4 fois la normale = sort (postes 6 et 8).
- Maintenant / Ma sortie ; heures gardées pour le hors réseau : maintenant, +3, +6, +9, +12 h et la sortie. Note, classement et alertes inchangés.

## Contrôles
- Essai Chrome, vraies API, `essais-courant/passage-2026-12-30-17h44/` : 77/78, classement identique à `main` 3 fois sur 3. Le raté : le Shom n'a répondu qu'à 4 relectures de contrôle sur 10 (les 4 bonnes) ; le même contrôle est bon de nuit, 10 sur 10.
- [M] Décodage des images contre lecture directe du Shom, 90 points : écart maximum 0,01 m/s.
- [M] Shom contre SMOC (deux modèles), 16-31 déc., 8 points : même sens à 45° près dans 48 à 100 % des cas ; Petit Rhône 67 %, Grand Rhône ouest 48 %.
- [M] Sel : le Shom voit le panache du Grand Rhône (30 au lieu de 37), pas le Petit Rhône ni les autres fleuves.
- Aucune mesure de courant en direct trouvée : ni la mer, ni les fleuves, ni les graus ne sont confirmés sur place.

## Pas fait
- Carnon : une porte ferme l'étang quand la mer est haute (> 35 cm, fiche étang de l'Or). Frontignan : pas d'axe relevé. Grand Rhône : déjà dans le modèle du Shom.
- Météo-France, données ouvertes : vagues et surcote (niveau) trouvées, pas de courant. Météo Consult Marine : vent et vagues seulement sur la page vue.
- À caler avec Nico : noter « ça entre / ça sort » sur place, puis comparer.

## Outils
`outils/courant/osm_chenaux.py` (tracés), `chenaux.py` (axe, largeur, profondeur), `distance.py` (`fonds/dist.png`, remplace `masque.py` et `mer.png` depuis le chantier 13), `outils/essai_courant/` (banc).
