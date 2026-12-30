# Chantier 10 — Trois vues de la mer (30 déc. 2026)

**État : en ligne (v36), réuni avec le chantier 9 ; accord de Nico 30 déc. 16 h 28, commit 74c002d, vue en ligne à 16 h 31, contrôle du vrai site 232/232 `essais-vues-et-zones/passage-2026-12-30-16h31/`.**

Demande de Nico (30 déc., 14 h 22) : un bouton pour chaque vue : la carte actuelle, les fonds avec la profondeur (comme l'image des trois postes), les zones de probabilité du loup.

## Ce que fait l'essai
- Trois boutons au-dessus de la carte : **Carte**, **Fonds**, **Zones loup** (`data-eau` = `carte`, `relief`, `loup`). Remplacent Simple / Profondeurs / Relief / Loup. L'ancien « Profondeurs » (EMODnet) devient l'option « Profondeurs du large » de la carte (`cp_prof`) ; les choix gardés dans le téléphone sont repris.
- De loin, les fonds et les zones ne se voyaient pas : un appui va au poste ouvert en dernier, sinon au premier du classement qui a des données. Liste « Choisir un poste » : 25 postes pour les fonds, 12 pour les zones loup (25 dans la version réunie).
- Vue Fonds : profondeur écrite sur les traits de 1 m, cercle rouge de 60 m (lancer), étoile sur le creux à viser. Calculé dans le téléphone sur `fonds/p<id>.png`, rien de plus à télécharger.
- Zones loup : calcul du chantier 9 **inchangé** (`js/loup.js`) ; légende plus courte. Indice en simulation, pas une preuve.
- Note, classement et alertes inchangés.

## Essais
Banc : `outils/essai_vues/essai.js`, tâche `essai-vues.yml`, résultats `essais-trois-vues`. Passages : 14 h 26 (143/143, mais boutons cachés sous le bandeau, vu sur les captures) ; 14 h 39 (153/159, contrôle des boutons ajouté) ; 14 h 52 (**157/157**, notes et ordre identiques à `main`, alertes identiques, hors réseau et retour, jour et nuit). Pas vu : l'A55 en vrai. À savoir : l'étoile peut être hors du cercle (poste 8) : le creux se vise en avançant sur la jetée.
