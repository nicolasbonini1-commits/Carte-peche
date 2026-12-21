# Chantier 5 — Postes de l'ouest, Sète → Valras (21 déc. 2026)

Demande de Nico (21 déc.) : ajouter à l'appli les postes connus de Frontignan à Valras, recherche sourcée et calculée. Branche `essai-postes-ouest`, résultats `essais-postes-ouest`. **En ligne (v29) : positions contrôlées et accord de Nico le 21 déc. 2026, 10 h 35.**

## Méthode
1. Liste : guides, presse, forums, règlements (web, 21 déc.) → `structure` et `reglement` de chaque poste dans `js/spots.js`.
2. Position : OpenStreetMap (feux, digues, épis), contrôle sur photo aérienne Esri, profondeur EMODnet (`outils/ouest/releve.js`, `points.js`).
3. `seaward` : normale au trait de côte OSM sur 600 m ; témoins : Aresquiers 127° (appli 125°), Frontignan 155° (appli 140°).
4. Couleur de l'eau : turbidité Sentinel-2 (Copernicus Marine) à 300 m, 240 dates avec valeur, calage 2020-2024, test 2025-2026 (`eau_analyse.py`). Témoin : poste 16 → base 0,0942 (appli 0,095). Tamarissière : Hérault k = 0,874 ± 0,12, τ = 1 j ; médiane 2 FNU en débit normal, 30 FNU le lendemain d'un débit > 5 fois la normale (8 jours). Trois Digues : test R² 0,10, faible.
5. Données : zones météo S et A, débits Hérault (Agde) et Orb (Thézan, pas Béziers-Pont neuf : hauteur tenue par un seuil).

## Essai Chrome (vraies API)
Passage 1 (21 déc.) : 14/14 ; 2620 notes des postes 1 à 20 identiques à `main` ; ouverture avec les prévisions gardées par l'ancienne version, sans réseau et retour du réseau OK.

## Écarté
- Môle Saint-Louis (Sète) : règlement du port de plaisance 2025, art. 30, pêche interdite sur les plans d'eau du port.
- Plages du Castellas et de la Grande Maïre : simples plages, notes basses par vent de terre ; pas ajoutées pour ne pas surcharger.

## À vérifier
Règlement de Valras (heures), du port de Marseillan-Plage et de la jetée de la Tamarissière ; règlement du port du Cap d'Agde (texte ancien) ; types et notes [P] à caler avec le carnet.
