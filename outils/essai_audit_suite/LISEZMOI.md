# Banc d'essai des actions de l'audit (mission T1, 24 déc. 2026)

Compare la branche à `main` dans Chrome sans écran, taille téléphone (412 × 915), avec les vraies réponses des services enregistrées puis rejouées.

| Fichier | Rôle |
|---|---|
| `enregistre.js` | télécharge les vraies réponses (météo, mer, vent, débits, routes, bouées, photos) avec heure, code et durée |
| `banc.js` | lance `egalite`, `regles`, `scenarios` (réseau, affichage, `interdit.js`, `carnet.js`, `horsreseau.js`) et `captures` |
| `vrai.js` | 3 tours sur les vraies API, main et branche en alternance, puis sans réseau et retour |
| `LANCER` | changer ce fichier sur la branche `essai-audit-suite` lance la tâche GitHub : `enregistre N`, `vrai N` ou `tout N` |

En local :

```
MAIN=<copie de main> REP=<dossier reponses> OUT=<sortie> NODE_PATH=<node_modules avec playwright et leaflet@1.9.4> \
  node outils/essai_audit_suite/banc.js [egalite] [regles] [scenarios] [captures]
```

`BR=<dossier>` essaie une autre copie que celle-ci. Code de sortie ≠ 0 si un contrôle rate.
Résultats GitHub : branche `essais-audit-suite`, un dossier par passage (`reponses/`, `banc/`, `vrai/`).

Égalité : `window.__T` est ajouté à `app.js` au moment de l'essai seulement (jamais dans le dépôt) pour lire les calculs internes des deux versions.
Les règles « interdit » et le carnet utilisés ici sont **fabriqués pour l'essai**.
