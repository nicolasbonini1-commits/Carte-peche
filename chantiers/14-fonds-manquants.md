# Chantier 14 — Fonds manquants : Ponant, Thau, Grau-du-Roi, Petit Rhône (30 déc. 2026)

**État : essai v40 sur la branche `essai-fonds-manquants`, 65/65 (run 52845898362, `essais-fonds-manquants/passage-2026-12-30-22h42`), PAS EN LIGNE, accord de Nico attendu.** Demande de Nico (30 déc., 22 h 06) : trouver des relevés fiables, surtout pour l'étang du Ponant et le chenal du Grau-du-Roi ; rien inventer.

## Trouvé et mis dans l'appli (Shom, points de sonde en Licence Ouverte 2.0, `outils/fonds/telecharger_leves.py`)
| Où | Levé | Points | Comment c'est montré |
|---|---|---|---|
| Étang de Thau | S198400900, sondeur 1981-1983 | 10 275, un tous les 90 m | relief en couleur (50,6 km²), + 0,31 m (zéro de Sète) ; zéro exact de l'étang pas vérifiable |
| Devant le Grau-du-Roi | S201103500, multifaisceau 2010 | 4,1 millions | relief, + 0,39 m calé sur 4 831 points communs avec le laser (écart 5-95 % : ± 5 cm ; cote officielle 0,285) ; marche médiane au raccord 15 cm ; ne bouche qu'une partie du trou |
| Trou qui reste devant le Grau | S198400900, 1981-1983 | 327 | chiffres orange datés |
| Chenal du Grau-du-Roi | S195800500, sondeur 1958 | 170 | chiffres orange datés, jamais de surface calculée |
| Lit du Petit Rhône (Tiki → amont) | S197501300, sondeur 1972-1974 | 15 | chiffres orange datés |

- Le laser n'est jamais changé : seuls les vides sont remplis (`outils/fonds/complements.py` → `fonds/b2/`, `js/bande2.js` ; contrôle `outils/essai_complements/carreaux.py` : 1,14 million de points, 0 changé). La couche verte du carreau garde l'origine de chaque point.
- 2010 écarté au sud de 43,5185 : la flèche de l'Espiguette a avancé entre 2010 et 2015, jusqu'à 5 m d'écart (sable, pas une erreur du laser).

## Étang du Ponant : les relevés existent, fichiers pas récupérés
- **Passe des Abîmes, multifaisceau, levé de mars 2024**, planches datées du 19 avril 2024, altitudes IGN69, Lambert 93 : https://www.portdelagrandemotte.fr/wp-content/uploads/2024/04/Bathymetrie-passe-des-abymes-1.pdf (texte lu, dessin pas vu).
- **Tout le plan d'eau** : https://www.capitainerie.ovh/document/bathymetrie-plan-d-eau-du-ponant (le site interdit la lecture par un robot : ne pas contourner, Nico l'ouvre).
- **Étude EPTB Vidourle** (Aquascop, Écologistes de l'Euzière, ISL, déc. 2017), p. 24-28 : profils Champalbert 2007 (une trentaine), levé CASAGEC 2012, compléments ISL 2015, modèle de terrain assemblé. https://www.paysdelor.fr/wp-content/uploads/2019/07/7-PDG-PONANTWEB.pdf
- Suite : Nico joint les 2 cartes → caler sur le cadre Lambert 93 → relief dans l'appli. Ou demander le modèle de terrain à l'EPTB Vidourle.

## Cherché sans résultat (ne pas refaire)
- Shom, tous les levés 1838-2022 sur le Ponant : rien. Carte Ifremer du Ponant : une seule classe « 0-5 m ».
- Petit Rhône après 1974 : aucun point publié près de l'embouchure. La thèse de Maillet écrit qu'il n'y a pas de série de profils pour ce bras. Profils de 1989-1995 : seulement en amont de Saint-Gilles. Laser PACA 2014 : Toulon → Monaco.
- Chenal du Grau-du-Roi après 1958 : aucun point publié. Bloc Marine : 1,80 m au chenal maritime, 4 m dans le bassin. À demander à la Région Occitanie (propriétaire du port).
- Bathymétrie Ifremer de Thau 1984-2001 : pas en accès libre (recherche seulement).
