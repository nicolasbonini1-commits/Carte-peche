# Chantier 8 — Fonds à portée de lancer et vue « Relief » (30 déc. 2026)

**État : essai sur la branche `essai-fonds`, pas en ligne. Attend l'accord de Nico.**

Demande de Nico (30 déc.) : appliquer aux autres postes la méthode « Fonds à portée de lancer » de la page Notion « Postes à loup à l'aveugle », et simuler un bouton qui passe la mer en vue relief.

## Ce que fait l'essai
1. **Fiche** : bloc « Fonds à portée de lancer » : profondeur à 10, 20, 30, 45 et 60 m du bord de l'eau, creux à viser, stabilité entre les relevés 2009, 2011 et 2014-2015, profondeur des points « autour » [M]. 25 postes sur 29 ; sans relevé utilisable : 17 (la côte a bougé), 19, 20, 28 (étangs non mesurés).
2. **Leurre de fond** : la tête suit le fond mesuré à 30 m et plus le type de poste : moins de 1,5 m → 6 g ; 1,5 à 3,5 m → 12 g ; plus → 12 g, 18 g si mer formée ou vent ≥ 30 km/h (mer formée entre 1,5 et 3,5 m → 18 g). Seuils [P]. **La note et le classement ne changent pas.**
3. **Carte** : « Vue de l'eau » : Simple, Profondeurs (EMODnet), Relief (Shom). Toucher la mer en vue Relief donne le fond mesuré.

## Données
- Shom, Litto3D partie maritime Languedoc-Roussillon 2014-2015, 1 point par mètre, Licence Ouverte. Vols : oct. 2014 (Agde → Sète, Port Camargue → Saintes), sept. 2015 (Port-la-Nouvelle → Agde, Sète → Port Camargue). Précision verticale à 95 % : 30 à 50 cm (notice V. 20160326). Poste 29 : Litto3D PACA, vols de 2013.
- Fabrication : `outils/fonds/` (telecharger.py, grille.py, generer.py) → `js/fonds.js` + `fonds/p<id>.png` (≈ 0,55 Mo en tout).
- Piège : en 2009, −0,50 m exactement = eau non mesurée (valeur de remplissage).

## Relevés plus récents (recherche du 30 déc. 2026)
- Shom : rien de plus récent à portée de lancer. Catalogue des levés après 2005 interrogé (30 levés dans la zone) : le plus proche d'un poste après sept. 2015 date de juillet 2018, à 460 m du poste 16.
- Département de l'Hérault : profils plage + fond levés régulièrement, étendus à toute la côte héraultaise à partir de 2024 ; gratuits, sur demande par mail (odee.herault.fr, page « Les données »). Pourrait servir aux postes 8 à 16 et 21 à 27.
- Gard et Saintes-Maries : rien trouvé en accès libre.

## Essai (30 déc. 2026, vraies API)
Tâche `essai-fonds`, résultats `essais-fonds/passage-2026-12-30-10h14/` : 81/81. Mêmes notes et même ordre que `main` (3 paires), alertes identiques, 29 fiches, relief affiché pour les 25 postes mesurés, 3 vues, fond au toucher, hors réseau et retour, 0 erreur JS.
Pas vu : l'A55 en vrai ; la carte de nuit en vue Relief.
À savoir : le « creux » d'un poste est le point le plus profond qui dépasse d'au moins 60 cm la pente voisine, à moins de 60 m environ ; au poste 27 il est à 77 m, donc en limite de lancer.
