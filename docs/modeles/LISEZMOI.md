# Les trois modèles d'écran (1er janv. 2027)

Cette branche, `essai-allegee`, garde les trois modèles en état de marche, et l'étiquette `modeles-a-b-c` pointe dessus. **Ne pas la supprimer, ne plus la modifier** : pour repartir d'un modèle, en tirer une nouvelle branche.

| Modèle | Adresse | Fichiers propres | Image |
|---|---|---|---|
| A, Carte marine | `?style=a` (ou rien) | aucun : c'est la base, `css/style.css` | `2_actuelle_et_modele_A.jpg` |
| B, Pas à pas | `?style=b` | `css/style_b.css`, partie B de `js/styles.js` | `3_actuelle_et_modele_B.jpg` |
| C, La carte d'abord | `?style=c` | `css/style_c.css`, partie C de `js/styles.js` | `4_actuelle_et_modele_C.jpg` |

**Choix de Nico (1er janv. 2027, vers 9 h) : A, à l'essai.** B et C sont gardés ici.
Pour les ouvrir : `python3 -m http.server` dans cette branche, puis `http://localhost:8000/?style=b`.
Base de calcul : la v43. Détail, mesures et limites : `chantiers/19-audit-visuel.md`.
