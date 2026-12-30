# Chantier 10 — Trois vues de la mer (30 déc. 2026)

**30 déc., 15 h 05 : réuni avec le chantier 9 (zones sur tous les points) dans la branche `essai-vues-et-zones`, cache v36 ; c'est cette branche qui est à mettre en ligne, pas `essai-trois-vues`.**

**État : essai sur la branche `essai-trois-vues` (part de `essai-zones-loup`, chantier 9), pas en ligne. Attend l'accord de Nico.**

Demande de Nico (30 déc., 14 h 22) : un bouton pour chaque vue : la carte actuelle, les fonds avec la profondeur (comme l'image des trois postes), les zones de probabilité du loup.

## Ce que fait l'essai
- Trois boutons au-dessus de la carte : **Carte**, **Fonds**, **Zones loup** (`data-eau` = `carte`, `relief`, `loup`). Remplacent Simple / Profondeurs / Relief / Loup. L'ancien « Profondeurs » (EMODnet) devient l'option « Profondeurs du large » de la carte (`cp_prof`) ; les choix gardés dans le téléphone sont repris.
- De loin, les fonds et les zones ne se voyaient pas : un appui va au poste ouvert en dernier, sinon au premier du classement qui a des données. Liste « Choisir un poste » : 25 postes pour les fonds, 12 pour les zones loup (25 dans la version réunie).
- Vue Fonds : profondeur écrite sur les traits de 1 m, cercle rouge de 60 m (lancer), étoile sur le creux à viser. Calculé dans le téléphone sur `fonds/p<id>.png`, rien de plus à télécharger.
- Zones loup : calcul du chantier 9 **inchangé** (`js/loup.js`) ; légende plus courte. Indice en simulation, pas une preuve.
- Note, classement et alertes inchangés.

## Essais
Banc : `outils/essai_vues/essai.js`, tâche `essai-vues.yml`, résultats `essais-trois-vues`. Passages : 14 h 26 (143/143, mais boutons cachés sous le bandeau, vu sur les captures) ; 14 h 39 (153/159, contrôle des boutons ajouté) ; dernier passage : voir `REPRISE.md`.
