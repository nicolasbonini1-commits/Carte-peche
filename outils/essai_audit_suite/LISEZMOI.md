# Banc d'essai des actions de l'audit (mission T1, 24 déc. 2026)

Compare la branche à `main` dans Chrome sans écran, taille téléphone (412 × 915), avec les vraies réponses des services enregistrées puis rejouées.

| Fichier | Rôle |
|---|---|
| `enregistre.js` | télécharge les vraies réponses (météo, mer, vent, débits, routes, bouées, photos) avec heure, code et durée |
| `banc.js` | lance `egalite`, `regles`, `scenarios` (réseau, affichage, `interdit.js`, `carnet.js`, `horsreseau.js`), `nonregression` et `captures` |
| `nonregression.js` | un scénario par défaut trouvé par les contrôles (A1 à V1) ; `SEUL=A3,B7` pour en choisir |
| `mutations.js` | abîme l'appli à un endroit à la fois et vérifie que le banc le voit ; à part, 15 à 20 min, jamais dans `tout` ; `SEUL="mot"` pour choisir |
| `vrai.js` | 3 tours sur les vraies API, main et branche en alternance, puis sans réseau et retour |
| `outil.js` | serveur local, faux réseau ; refuse toute demande différente de celle enregistrée |
| `LANCER` | changer ce fichier sur la branche `essai-audit-suite` lance la tâche GitHub : `enregistre N`, `vrai N` ou `tout N` |

En local :

```
MAIN=<copie de main> REP=<dossier reponses> OUT=<sortie> NODE_PATH=<node_modules avec playwright et leaflet@1.9.4> \
  node outils/essai_audit_suite/banc.js [egalite] [regles] [scenarios] [nonregression] [captures] [mutations]
```

`BR=<dossier>` essaie une autre copie que celle-ci. Code de sortie ≠ 0 si un contrôle rate.
Résultats GitHub : branche `essais-audit-suite`, un dossier par passage (`reponses/`, `banc/`, `vrai/`).

## Ce que l'égalité prouve

Avec les **mêmes réponses** et la **même horloge**, une fois tout arrivé, `main` et la branche donnent exactement la même chose pour :

- `js/model.js`, `js/data.js`, `js/spots.js` : fichiers identiques (empreintes) ; `js/app.js` : bien différent (on ne compare pas `main` à lui-même) ;
- l'ordre, le rang, la note, la route, l'arrivée, le départ, la durée, la faisabilité, la meilleure heure, l'espèce, la situation et le danger, pour 308 sorties par cas (6 jours, 5 départs, 3 durées, 3 espèces, et des fenêtres limites de 44, 45, 46 min) ;
- la note et chaque facteur, avec sa phrase, pour les 29 postes, toutes les heures, loup et dorade ;
- le texte affiché : « Meilleur choix », liste, « Quand partir ? », conditions, alertes, ligne du bas, couleur des points, et les fiches (meilleure heure, leurres, créneaux de la journée, danger, liens GPS) ;
- les demandes envoyées aux services (postes, modèles, stations, 16 jours de débits) ;
- 14 situations : jour normal, 10 h plus tard avec carnet, carnet sans notes, OSRM en panne, météo de secours, vent gardé 5 h et 7 h, postes déplacés, débits gardés, station pauvre, crue ancienne, prévisions de 1 h et de 20 min, gros temps ; plus 8 ordres d'arrivée.

Les seules différences d'affichage acceptées sont la liste `VOULUS` de `egalite.js`, recopiée dans chaque RESULTATS.md. Les ex aequo sont recalculés à part, à partir des notes de `main`.

## Ce qu'elle ne prouve pas

- **Que les notes sont justes** : seulement qu'elles n'ont pas changé. Une erreur déjà dans `main` passe.
- **Les autres jours** : une seule série de vraies réponses à la fois (fin décembre). Été, vraie crue, vrai coup de mer : seulement imités en modifiant les réponses. La tâche GitHub en enregistre une nouvelle à chaque passage.
- **Le classement provisoire** (données manquantes) : il est différent de `main` exprès ; `scenarios` et `nonregression` vérifient qu'il est annoncé, pas qu'il est bon.
- **Un poste interdit** : aucune règle n'est remplie, donc le classement ne bouge pas. La mécanique est essayée avec des règles fabriquées.
- **Le vrai téléphone** : Chrome sans écran sur un serveur, ni A55, ni 4G faible, ni Android qui endort l'appli.
- **Que le banc voit tout** : il voit les erreurs du catalogue `mutations.js`, c'est tout ce qu'on peut affirmer.

`window.__T` est ajouté à `app.js` au moment de l'essai seulement (jamais dans le dépôt) pour lire les calculs internes des deux versions.
Les règles « interdit », le carnet, les crues et le gros temps utilisés ici sont **fabriqués pour l'essai**.
