# Chantier 18 — Zone loup du poste 8 sur le relevé de mars 2024 (1er janv. 2027)

**État : version d'essai v44 sur la branche `essai-zones-poste8`. PAS en ligne, rien fusionné. Essai : 95/95 au 1er passage (run 53065808645, `essais-zones-poste8/passage-2027-01-01-01h58/`), captures relues.** Question posée à Nico : mettre la v44 en ligne, oui ou non ?
Départ : `main` = a8eec85 (v43), inchangé. Fait de nuit, sans Nico.

## Ce qui change
- **Une seule zone change : celle du poste 8** (bout de la jetée ouest). 570 de ses 2 730 cases de 9 m² (21 %) ont un fond de 2024.
- **8_1, 8_2 et 18 : identiques.** Le levé 2024 est dans leur image de 450 à 600 m, mais pas dans leur zone à portée de lancer (0 case). Les « 100 % retrouvés » de l'essai rapide venaient de là : rien n'avait changé.
- Fond [M], dans la zone : le long de la jetée côté passe, 2,25 m en 2015 → 1,55 m en 2024 (médiane des écarts - 0,75 m) ; autour du bout, 2,20 → 2,30 m (+ 0,15 m). La médiane « - 0,2 m » mélangeait les deux.

| Aube, eau froide | v43 (2015) | v44 (2024) |
|---|---|---|
| Surface rouge | 2 790 m² | 4 014 m² |
| Rouge + orange | 8 397 m² | 10 080 m² |
| Meilleur endroit / moyenne | 3,2 | 2,7 |
| Chances dans la bande côté passe | 28 % | 20 % |
| Retrouvé avec les anciens relevés (le plus mauvais) | 78 % (2011) | 64 % (2011) ; 79 % avec 2015 |
| Au hasard | 34 % | 41 % |

- **Le changement est plus grand que prévu pour le rouge** : rouge + orange de 2024 déjà dans celui de 2015 à 79 % (74 à 82 % selon le moment), mais le rouge seul à 52 % (44 à 59 %). Le rouge suivait le chenal le long de la jetée ; le chenal s'est comblé, le rouge se resserre au pied de la jetée et entoure son bout. La zone est un peu plus étalée, donc un peu moins précise.
- Zone toujours « stable » avec la règle actuelle (55 %, 10 points au-dessus du hasard) : 62 à 68 % avec 2011 selon la lumière et la température.

## La fausse marche entre les deux relevés
- [M] Le long de la limite (270 points de la grille) : écart médian 0,53 m, 90 % sous 0,94 m, maximum 1,17 m ; 62 % dépassent 0,30 m.
- Oui, du rouge s'y collait : 27 cases rouges côté 2015 de la limite en v43, 103 en collant les relevés sans précaution.
- Neutraliser la pente seule ne suffit pas (92) : à côté du sable de 2024, le fond de 2015 paraît « creux ». Deux corrections dans `js/loup.js`, actives seulement si la grille a deux relevés :
  1. pente : 0 quand le calcul (6 m de chaque côté) passe d'un relevé à l'autre ;
  2. creux d'un point de 2015 : comparé au fond moyen de 2015, pas au mélange.
- Reste : 52 cases. Une fine bande rouge et orange subsiste juste à l'est du pointillé. C'est le chenal de 2015, sans doute comblé lui aussi [P], mais pas remesuré.

## Fichiers
- `outils/fonds/zones2024.py` puis, lancé par lui, `verifier_zones2024.js`. Relançables : même résultat octet pour octet. **À relancer après `generer.py` + `verifier_zones.js`**, qui remettent tout sur 2015.
- `fonds/p8v2024.png` (26 Ko) : rouge = profondeur, vert = 0 aux points de 2024, bleu = profondeur de 2015. `fonds/p8.png` reste : il sert de comparaison. Seul `js/app.js`, par `js/zones.js`, lit ces grilles.
- `js/zones.js` : seule la ligne « 8 » change (par script). Champ `rel` : date du fond et années comparées, affiché au toucher et dans la fiche.
- `js/sondes.js` : la phrase « calculées sur 2015 : ne pas les suivre côté passe » remplacée.
- `sw.js` : cache `carte-peche-v44`. La grille n'est pas dans la liste du cache, comme les autres `p*.png` : gardée dès qu'elle est vue.

## Contrôles
- Méthode : avec les données du Shom retéléchargées (2011, du premier coup), les chiffres de la v43 sont retrouvés exactement (0,78 / 0,67 / 0,46).
- 71 zones recalculées avec les deux versions, 3 lumières x 2 températures (426 calculs) : seule la 8 diffère, au bit près (`outils/essai_zones8/identiques.js`).
- Essai dans Chrome, vraies API : notes et classement identiques à la v43 (3 paires), alertes identiques, zone de jour / aube / nuit, thèmes jour et nuit, toucher, 29 fiches, hors réseau. Les contrôles des 71 zones et des fichiers inchangés sont à part (`autres_zones.txt`, `fichiers.txt`) ; banc `outils/essai_zones8/essai.js`, tâche `essai-zones-poste8.yml`.

## Limites
- **« Stable » ne veut pas dire juste.** Forces des critères toujours supposées [P] ; aucune touche ne les a vérifiées.
- 2015 n'est pas une vraie comparaison pour 2024 : 79 % des cases ont la même donnée. C'est 2011 qui compte.
- Dans la seule bande de 2024, presque tout est rouge ou orange : 87 % retrouvés avec 2011 contre 84 % au hasard. Là, le contrôle ne prouve rien.
- Creux d'un point de 2024 : encore comparé au mélange 2024 + 2015, donc un peu sous-estimé.
- Dans la passe à l'est du pointillé, le fond date toujours de 2015.
- Pas vu sur le téléphone de Nico. La bulle du poste 8 a 2 à 3 lignes de plus ; les boutons + / − peuvent en cacher le début selon l'endroit touché (déjà le cas en v43, un peu plus en v44).
- Passage direct d'un téléphone de la v43 à la v44 : pas essayé.
- **Poste 8 toujours au feu rouge** (pêche interdite sur les deux jetées d'après le plan du port) : note, classement, alertes et feu inchangés. Aucune réponse de la capitainerie.

## Reste à faire
- Réponse de Nico. Si oui : fusionner seulement `js/`, `fonds/p8v2024.png`, `sw.js`, `outils/fonds/` et cette fiche, sans la tâche d'essai ; mettre REPRISE.md à jour ; contrôler le vrai site.
- Étang du Ponant en relief : pas fait, aucune donnée reçue.
