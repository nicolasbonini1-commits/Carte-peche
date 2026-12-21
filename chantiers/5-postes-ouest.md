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

## Confirmation (21 déc. 2026, 11 h)
- En ligne : v29 servie par Pages, fichiers identiques à `main`, 28 postes, 0 erreur.
- **Sentinel-2, Tamarissière** (`essais-postes-ouest`, dossier `…-sentinel`) : pendant le dragage, 7, 12 et 14 déc. vers 11 h 50, eau ≈ 2 à 4 FNU au pied du phare et entre les jetées, pas de panache visible (3 instantanés, valeurs relatives). Le dragage n'entre pas dans la note. Aucune image dégagée depuis la crue du 18.
- **YouTube** (API officielle, 266 vidéos ; 11 regardées par Gemini sans titre) :
  - 26 : confirmé (`DXx_Ko7e8R4`, février, chasse sous-marine, 2 loups ; `YveO0bYMuJE`, France 3 ; `8HY_jjNKZ7E`, daurade depuis une jetée, côté non précisé).
  - 22 : confirmé (`lI5vGYkq-lE`, « Trois Digues » dit dans la vidéo). 28 : confirmé (nombreuses vidéos). 21 : confirmé pour le calamar en déc.-janv. (`c-Bk9ilEquo`, `wyzdHf9qvNM`), pas pour le loup.
  - 24 : confirmé (`lRbgQ9K2cDM`, juillet 2022, loups et tassergals au leurre au lever du jour). La vidéo est sur la **digue Richelieu = digue est = poste 24** ; écrit d'abord « en face », c'était faux. Preuves : DOCOB Natura 2000 FR9101414 (« digue Est, dite digue Richelieu ») ; balise La Lauze à ≈ 200 m du bout (lechasseursousmarin.com), 220 m mesurés depuis la digue est contre 363 m depuis l'ouest ; dans la vidéo, feu vert au bout de la digue du pêcheur, et le vert est sur la jetée est (Figaro Nautisme). Prises au bout et côté chenal, interdits par le règlement du port (texte ancien). Pas de poste ajouté ; fiche 24 renommée (v30).
  - 23, 25, 27 : pas confirmés par une vidéo.
  - Limites : la consigne décrivait les ouvrages (peut orienter Gemini) ; une erreur certaine (`G2KmAzJzffU`, corniche de Sète prise pour la Grande Conque).
