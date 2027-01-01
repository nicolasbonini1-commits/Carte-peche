# Charte de lisibilité

Règles courtes pour une application sur téléphone que tout le monde peut lire, réutilisables dans un autre projet.
Chaque règle porte sa source, lue le 1er janvier 2027. **[norme]** : texte officiel. **[choix]** : réglage de ce projet, plus exigeant ou non couvert par une norme, à vérifier avec de vraies personnes.

| Sujet | Règle | Source |
|---|---|---|
| Taille du texte | 16 px au moins pour le texte principal, 14 px au minimum ailleurs | [choix] ; aucune taille minimale dans les critères lus |
| Agrandissement | Tout reste lisible et utilisable quand le texte est agrandi à 200 %. Écrire les tailles en `rem`, laisser les lignes passer dessous, rien de coupé | [norme] WCAG 1.4.4 |
| Écran étroit | Pas de défilement de côté à 320 px de large | [norme] WCAG 1.4.10 |
| Contraste du texte | 4,5:1 au moins ; 3:1 pour le grand texte (24 px, ou 18,66 px gras). Le vérifier aussi de nuit et sur les pastilles de couleur | [norme] WCAG 1.4.3 ; RGAA 3.2 ; Android |
| Contraste des boutons et dessins | 3:1 au moins avec ce qui les entoure | [norme] WCAG 1.4.11 ; RGAA 3.3 |
| Couleur | Jamais seule : toujours un mot, un chiffre ou un signe avec elle | [norme] WCAG 1.4.1 ; RGAA 3.1 |
| Boutons | 48 × 48 au moins (environ 9 mm), 8 d'espace entre deux | [norme] Android ; WCAG demande 24 px (2.5.8), 44 px au niveau renforcé (2.5.5) |
| La réponse d'abord | Ce que la personne est venue chercher est en haut, sans défiler ; le reste vient après | [norme] guide W3C, motifs 4.3.1 et 4.3.4 |
| Une idée par écran | Une question ou une réponse à la fois ; dire où on en est (« question 2 sur 5 ») | [norme] guide W3C, motif 4.2.4 pour les étapes claires ; « une par écran » : [choix] |
| Moins de texte | Ne montrer que l'utile ; le détail s'ouvre d'un toucher, deux au plus | [norme] guide W3C, motifs 4.4.5 et 4.6.3 ; « deux au plus » : [choix] |
| Mots | Mots courants. Sigles et codes hors du premier écran, expliqués au même endroit pour tous | [norme] guide W3C, motif 4.4.1 |
| Consignes | Une consigne à la fois, courte, à côté de l'endroit où elle sert | [norme] guide W3C, motif 4.4.9 ; WCAG 3.3.2 |
| Retour après un toucher | Toujours une réponse visible : bouton coché, message court, page qui change. Le dire aussi au lecteur d'écran | [norme] guide W3C, motif 4.5.10 ; WCAG 4.1.3 |
| Boutons reconnaissables | Un bouton a l'air d'un bouton et dit ce qu'il fait (« Voir la fiche », pas « Détails ») | [norme] guide W3C, motif 4.2.5 |
| De l'air | Blocs séparés, lignes espacées (1,45) | [norme] guide W3C, motif 4.4.10 ; 1,45 : [choix] |
| Gestes | Tout ce qui se glisse a aussi un bouton | [choix] |
| Retour en arrière | Le bouton retour du téléphone ferme ce qui est ouvert, il ne quitte pas l'application | [choix] |
| Danger | Un avertissement de sécurité ou une interdiction n'est jamais caché dans un volet, et garde toutes ses conditions (où, quand) | [choix] |
| Honnêteté | Si deux réponses se valent, le dire ; garder « à vérifier » quand c'est le cas | [choix] |
| Essai | Le faire essayer par les personnes concernées : aucune mesure ne remplace ça | [norme] guide W3C, « Test with real users! » |

## Sources
- WCAG 2.2, recommandation du W3C : https://www.w3.org/TR/WCAG22/
- « Making Content Usable for People with Cognitive and Learning Disabilities », note du W3C du 29 avril 2021 (un guide, pas une norme obligatoire) : https://www.w3.org/TR/coga-usable/ et son résumé https://www.w3.org/TR/coga-usable/summary.html. Lus : le résumé et les titres des motifs, pas le texte entier de chaque motif.
- RGAA 4.1.2, critères 3.1 à 3.3 : https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/. Le RGAA 5 était encore en version bêta, « pas encore applicable » ; il prévoit des cibles de 24 px (critère 10.13) : https://rgaa5.accessibilite.numerique.gouv.fr/notes/
- Android : https://developer.android.com/guide/topics/ui/accessibility/apps et https://support.google.com/accessibility/android/answer/7101858?hl=en
