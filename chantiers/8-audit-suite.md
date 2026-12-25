# Chantier 8 — Suite de l'audit de novembre (24 déc. 2026)

Demande de Nico (23 déc. au soir) : 8 actions de l'audit, sur branche d'essai. **Rien n'est sur `main`, rien n'est en service.**
Branche `essai-audit-suite` (partie de `main` 6b7e028, v32) ; résultats bruts et captures : branche `essais-audit-suite`, un dossier par passage.
Mode d'emploi du banc et ce qu'il ne prouve pas : `outils/essai_audit_suite/LISEZMOI.md`.

## Ce qui est fait
| N° | Action | Résultat |
|---|---|---|
| 1 | Bandeau « Classement provisoire » | tant qu'un débit (ou la mer) manque : dit quoi, et ce qui est utilisé en attendant ; « il manque une donnée » si plus rien n'est prévu |
| 2 | Liste sans attendre la mer | dans l'ordre : dernière prévision de mer gardée (4 jours au plus), sinon houle des bouées (24 h au plus, supposée constante), sinon « houle inconnue » |
| 3 | « Meilleur choix » en haut, ex aequo | 3 points d'écart ou moins ; l'ordre ne change pas |
| 4 | Pas de note pour 18, 19, 20, 28, 29 | étiquette « hors classement » dans la liste et la fiche |
| 5 | Leaflet 1.9.4 et polices dans `vendor/` | plus d'appel à unpkg ni à Google ; cache `carte-peche-v33` |
| 6 | Candhis 60 → 20 s | panne : 1 min 40 par bouée au plus ; limite aussi sur le temps total, et 20 min par passage de la tâche |
| 7 | Champ « interdit » (`js/regles.js`) | mécanique et affichage ; **aucune règle remplie** ; une règle sans source ni date de lecture est refusée |
| 8 | « Enregistrer le carnet » | fichier JSON (sorties + relevés), date du dernier fichier, remise en place depuis un fichier |

En plus, trouvé en contrôlant : rappel « ⚠ règles à lire » avec le texte déjà présent dans la fiche ; appli restée ouverte = météo redemandée après 45 min ; débits manquants redemandés seuls ; une sortie notée sans la prévision de mer est recalculée ensuite ; mémoire du téléphone pleine = c'est dit ; bandeau lisible la nuit.

## Preuves
Code essayé : commit `02eda1b`. Tâche GitHub du 24 déc. 18 h 50, dans Chrome sans écran, taille téléphone.
- **Banc rejoué : 337/337** ([détail](https://github.com/nicolasbonini1-commits/Carte-peche/blob/essais-audit-suite/passage-2026-12-24-18h50/banc/RESULTATS.md)). Une fois tout arrivé, `main` et la branche donnent le même résultat à réponses égales : ordre, notes, facteurs et textes, sur 14 situations fabriquées et 8 ordres d'arrivée. `js/model.js`, `js/data.js` et `js/spots.js` sont identiques à `main`.
- **Vraies API : 12/12** ([détail](https://github.com/nicolasbonini1-commits/Carte-peche/blob/essais-audit-suite/passage-2026-12-24-18h50/vrai/RESULTATS.md)) : 3 tours, 308 plans et 29 232 notes comparés à chaque tour, 0 différence ; sans réseau : liste en 0,3 s ; réseau revenu : bandeau parti seul en 3,2 s.
- **Attente** : liste en 1,9 s sur la branche, 2,9 à 5,7 s sur `main` à ce passage. Mer d'Open-Meteo seule muette : `main` n'a affiché la liste qu'après 43 à 103 s (0 h 35, 0 h 41, 14 h 41). À 14 h 41, sur les vraies API, la branche a affiché la liste sans la mer à 43 s et la mer est arrivée à 101 s ; ces 43 s viennent de la météo elle-même, muette au 1er essai. Toute la météo muette (délai dépassé à 30 s) : la branche attend comme `main` au tout premier démarrage.
- **Le banc voit-il les erreurs ?** 81 erreurs glissées exprès une par une, 81 vues (local, 35 min).
- **Carnet, deux fenêtres et mémoire pleine** : 40 000 suites d'actions au hasard, 0 sortie perdue, revenue ou en double (essai sur le code de rangement seul).
- **Captures avant / après** : [dossier](https://github.com/nicolasbonini1-commits/Carte-peche/tree/essais-audit-suite/passage-2026-12-24-18h50/banc) (`1_accueil_avant.png`, `1_accueil_apres.png`…).

## Défauts trouvés par les contrôles, tous corrigés sauf mention
Six contrôleurs neufs, l'un après l'autre. Les défauts ont leur essai dans `nonregression.js` (A1 à D8). Les 5 dernières petites corrections (6e contrôle) n'ont pas été relues par un agent neuf : essais, et scripts des contrôleurs 5 et 6 rejoués seulement.
- Les plus graves : écran vide si les débits sont muets ; ancienne page + nouveau code après la mise à jour ; sorties du carnet effacées quand l'appli est ouverte à deux endroits ; suppression annulée quand la mémoire est pleine ; écran bloqué sur une réponse abîmée.
- Laissés tels quels : deux enregistrements à moins de 10 ms d'écart dans deux fenêtres, un seul est gardé (8 fois sur 12 à 2 ms, 0 sur 48 à 10 ms et plus) ; une zone de mer sans aucune hauteur de vague est dite mais pas redemandée seule.

## Relecture à l'aveugle du 25 déc. 2026 (N3)
Un relecteur neuf, sans ce compte rendu : aucun défaut grave. Banc relancé en entier après les corrections : **341/341**.
- Corrigé (essais E1 et E2) : la mise à jour de l'appli n'efface plus les mémoires hors réseau des autres applis de la même adresse (repas, Bourse Lab), défaut déjà sur `main` ; appli laissée ouverte la nuit = la fiche de sortie prend la date et l'heure du moment, défaut déjà sur `main`.
- Laissé : à 320 px l'onglet Carnet déborde de 16 px (19 sur `main`, rien à 360 px) ; une note de plus de 20 000 caractères est coupée à l'import.

## Pas testé
- Le vrai A55 : appli installée, 4G faible, Android qui endort l'appli, vrai téléchargement du fichier du carnet.
- La mise en ligne par GitHub Pages, et la tâche « alertes » modifiée (non lancée : elle n'a pas tourné sur la branche).
- D'autres jours : réponses du 24 déc. seulement (8 passages entre 0 h 35 et 18 h 50). Été, crue et tempête seulement imités.
- Que les notes sont justes : seulement qu'elles sont les mêmes que sur `main`.

## À décider par Nico
1. Mise en service (`essai-audit-suite` → `main`), après avoir regardé les captures. Conseil : un jour sans sortie prévue. Ouvrir l'appli deux fois ensuite.
2. Avant ou juste après : toucher « Enregistrer le carnet » et vérifier que le fichier est dans « Téléchargements ».
3. Règles « interdit » : quels postes d'abord ? Chaque texte est à lire à sa source (mairie, port, préfecture). Rien n'a été cherché ici.
4. Le bandeau « règles à lire » et le rappel « ⚠ » n'étaient pas demandés : les garder ou non.

## Pour la mise en service (Claude)
`git fetch`, vérifier que `main` n'a pas bougé (sinon fusionner `main` dans la branche et relancer le banc), garder le cache v33 ou plus. Le fichier `.github/workflows/essai-audit-suite.yml` ne se lance que sur sa branche. Mettre à jour REPRISE.md et HISTORIQUE.md. Retour en arrière essayé : `main` relit les données gardées par la branche.
