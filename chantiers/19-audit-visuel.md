# Chantier 19 — Audit visuel et version allégée (branche `essai-allegee`, 1er janv. 2027)

**Statut : modèle A en ligne, à l'essai, cache v45 (choix de Nico, 1er janv. 2027, vers 9 h).** Par-dessus la v44. Les modèles B et C sont gardés en état de marche, avec les images de comparaison, dans la branche `essai-allegee` (`docs/modeles/LISEZMOI.md`) : ne pas la supprimer, ne plus la modifier.

**Revenir en arrière** : remettre `css/style.css`, `index.html`, `js/app.js` et `sw.js` du commit 103058e (v44), avec un nom de cache neuf (v46). Le carnet et les relevés restent lisibles par la v44 (essayé).

**À demander à Nico après quelques sorties** : ce qui lui manque, ce qu'il ouvre à chaque fois, et rouvrir ou non la photo satellite d'office. Puis le faire essayer à une personne âgée.

Le reste de cette fiche a été écrit dans la nuit, avant le choix, avec les trois modèles. Depuis : code de B et C retiré de l'appli, « Règles à lire dans la fiche » n'a plus l'air d'un bouton. Essai du modèle A seul, par-dessus la v44 : 217/217 et 10/10 sur les vraies données (`essais-style-a/passage-2027-01-01-09h02`), puis 211/211 sur le code final. En ligne à 9 h 18, contrôle du vrai site 9/9 (`passage-2027-01-01-09h18`).

But (Nico) : l'appli est trop chargée. Tout le monde, personne âgée comprise, doit pouvoir s'en servir facilement, sans perdre les informations qui y figurent.

Point de départ : `main` a8eec85, cache v43. Branche : cache v45.

## Comment c'est mesuré
Chrome sans écran, 412 × 915, vraies réponses des services du 1er janv. 2027 à 3 h 04 rejouées (`essais-allegee/passage-2027-01-01-03h04`), sortie « demain, 6 h 30, 5 h, loup ». Scripts : `outils/essai_allegee/audit.js` et `mesure.js`. Les mots comptés sont ceux affichés, hors carte et volets fermés.

## Ce que montre la v43
| Mesure | v43 |
|---|---|
| Hauteur de la page Sortie | 7 647 px, 8,4 écrans |
| Mots affichés sur la page Sortie | 1 262 |
| « Meilleur choix » | commence à 1 020 px : invisible à l'ouverture |
| Liste des postes | 3 706 px à elle seule, la moitié de la page |
| Textes de moins de 14 px, page Sortie | 879 mots sur 1 262 (70 %) ; le plus petit : 10,8 px |
| Boutons et champs de moins de 48 px | 32 sur la page Sortie, 17 sur une fiche |
| Fiche d'un poste | 3 610 px, 1 015 mots |
| Contrastes, le jour | aucun texte sous 4,5:1 ce jour-là |
| Contrastes, la nuit | notes illisibles : 3,64:1 (notes de 35 à 54) et 2,07:1 (moins de 35) ; titre « Points à explorer » 3,13:1 |

Défauts trouvés en relisant le code et les écrans :
1. Le jour, une note de 82 ou plus serait écrite en noir sur rouge foncé : environ 2,3:1. Pas vu ce jour-là, aucune note n'allait si haut.
2. La bande de 48 h ne parle que par la couleur : ni heure, ni chiffre lisible au doigt. Pareil pour les points de la carte.
3. Les codes [P], [S], [C], [M], [V], [N], [T] sont écrits partout et ne sont expliqués nulle part dans l'appli. Pareil pour S1, M1, L1 et FNU.
4. « Quand partir ? » prend le 1er du classement sans regarder les feux : il peut conseiller un poste interdit ou au noir (ce jour-là : digues du port de Carnon, interdit, pour dimanche à l'aube).
5. « Ma sortie » (courant) et « Conditions » prennent aussi le 1er du classement, même interdit.
6. Le conseil de leurre se contredit en eau froide : « S1 Patchinko » (surface) d'abord, puis « commence près du fond ».
7. Le bouton retour du téléphone ne ferme pas la fiche : l'appli n'écrit rien dans l'historique.
8. Rien ne dit, près du formulaire, d'où la route est comptée (Poulx ou ma position) : c'est écrit tout en bas de la page.
9. « Comment la note est calculée » est en retard : « environ 4 sorties » pour le carnet, alors que la règle en service est 5 sorties comptées (v23) ; trois fleuves cités, il y en a cinq ; « pluie des 7 derniers jours » alors que la couleur de l'eau en regarde 14. Signalé, le texte d'origine est gardé.
10. Une durée en minutes (« 222 min ») et une heure comme « 08 h 00 » demandent un effort de lecture.
11. Code sans effet : `const key` dans `isNightNow`.

Ce que l'on ne peut pas dire : le premier écran de la v43 n'a pas beaucoup de mots (103). Le problème n'est pas là : ces 103 mots sont le formulaire et les alertes, pas la réponse.

## Axes, classés par effet
| | Axe | Constat mesuré | Proposition | Ce qu'on y perd |
|---|---|---|---|---|
| 1 | La réponse d'abord, et trois postes | le « Meilleur choix » commence à 1 020 px ; les 2 suivants n'ont ni heure ni bouton | top 3 en haut : note, route, heure, leurre, feu, bouton ; dire quand ils se valent ; interdits écartés et comptés | le formulaire et le détail des alertes demandent un toucher ou un glissement |
| 2 | Le reste plié, rien de retiré | 1 262 mots et 8,4 écrans | liste derrière un bouton, infaisables et hors classement à part, volets à leur nom | on ne voit plus tout d'un coup d'œil en descendant |
| 3 | Une fiche qui commence par l'essentiel | 1 015 mots, 3 610 px | réponse, sécurité et règles en haut ; 9 volets ou environ | la photo satellite n'est plus ouverte d'office (c'était un choix de Nico le 30 déc.) |
| 4 | Écrire plus gros, toucher plus facilement | 70 % des mots sous 14 px ; 32 boutons sous 48 px | 16 px, 14 au minimum ; 48 px partout ; suit la police du téléphone | moins de texte par écran : tout ouvert, la page est plus longue que la v43 |
| 5 | Des mots simples | codes et sigles jamais expliqués | « 1 h 42 », « 8 h », « à vérifier » ; codes dans un volet, expliqués dans Infos | les codes ne se voient plus au premier coup d'œil |
| 6 | La couleur jamais seule, la nuit lisible | notes à 2,07:1 et 3,64:1 la nuit ; bande de 48 h sans chiffres | chiffre noir ou blanc selon le fond ; barres de hauteur différente avec les heures et le meilleur moment écrit | la bande n'est plus dans la liste, seulement dans la fiche |
| 7 | Une carte qui montre la réponse | à l'ouverture, aucun des 3 postes proposés n'était sur la carte ; points de 18 px sans chiffre | carte cadrée sur les 3 postes, numérotés ; note écrite dans les autres de près ; profondeurs du large éteintes au départ | un toucher de plus pour les profondeurs du large |
| 8 | Des gestes qui ne piègent pas | le bouton retour ne ferme pas la fiche ; « Corriger la position » laisse la carte hors de l'écran | retour ferme la fiche ; la carte vient à l'écran ; l'appli dit ce qu'elle a fait | rien de connu |

## Règle sur les postes interdits (Nico, 1er janv., 1 h 28)
Un poste interdit sort du top 3, de « Quand partir ? », de « Ma sortie » (courant) et de « Conditions ». Il reste dans la liste avec sa note, son rang et son feu. Le nombre d'écartés est écrit. Moins de 3 postes restants : l'appli en montre moins. Le classement, lui, ne change pas.
En plus, « Quand partir ? » n'écoute plus un poste au noir : la v43 le laissait passer.

## Les trois styles
Même code, mêmes données, même calcul. Adresse : `?style=a`, `b` ou `c` (sans rien : a). `js/styles.js` ne contient que la mise en page de B et C ; `css/style_b.css` et `css/style_c.css` aussi. Une fois le choix fait, les deux autres se retirent sans toucher au reste.
| Mesure (même sortie, le jour) | v43 | A Carte marine | B Pas à pas | C La carte d'abord |
|---|---|---|---|---|
| Hauteur de la page d'accueil | 7 647 px | 2 780 px | 1 306 px | 915 px, et un volet de 1 750 px à tirer |
| Mots affichés sur la page | 1 262 | 318 | 120 | 291 |
| Mots au premier écran | 103 | 112 | 91 | 115 |
| Postes proposés entiers au premier écran | 0 | 1, et le 2e presque | 3 | 3 (le dernier au pixel près) |
| Plus petit texte | 10,8 px | 14 px | 16,6 px | 14 px |
| Où, à quelle heure, quel leurre, pour le 1er poste | 1 glissement | 0 toucher | 1 toucher | 0 toucher |
| La même chose pour les 3 postes | 2 fiches à ouvrir, loin dans la page | 1 glissement | 3 fiches, 1 toucher chacune | 0 toucher |

- **A** : la plus proche de l'appli actuelle. Tout est sur une page, le 3e poste demande un glissement.
- **B** : la plus lisible, texte de 19 px, une question par écran pour régler la sortie. Le leurre n'est que sur la fiche, et changer de sortie prend 5 écrans.
- **C** : les 3 postes et la carte ensemble. C'est la plus serrée : avec la police à 200 %, la carte disparaît presque derrière le volet, et 1 et 2 se touchent quand deux postes sont voisins.

Écrans propres à chaque style : accueil, réglage de la sortie (B), carte (C). La liste, la fiche, le carnet et les infos sont ceux de la base commune ; B agrandit la fiche et la met en plein écran.
Le skill frontend-design n'était pas disponible dans cette session.

## Inventaire : où est passée chaque information
Retrouvée dans les deux versions par `outils/essai_allegee/banc.js`. Touchers comptés depuis l'accueil, pour un poste du top 3 ou de la carte ; **un de plus pour un poste pris dans la liste**.

| Bloc v43 | Information | Place dans la version allégée | Retrouvée | Touchers A / B / C |
|---|---|---|---|---|
| Formulaire | Jour, départ, espèce, temps total | « Ta sortie » en une ligne, « Changer » pour modifier | oui | 1 / 1 / 1 |
| Formulaire | Je pars maintenant, Depuis Poulx, Depuis ma position | dans « Changer » | oui | 1 / 1 / 1 |
| Je sais où je vais | Choix du poste et du jour, créneaux et leurres | volet « Je sais où je vais » | oui | 1 / 1 / 1 |
| Alertes | Coup de mer, vent fort, pluie : texte complet | « Les 3 prochains jours », sans volet ; rappel court au-dessus du top 3 | oui | 0 / 1 / 0 |
| Alertes | Prévision incertaine, vent qui forcit, créneau à viser | volet « À savoir aussi » | oui | 1 / 2 / 1 |
| Alertes | Fleuves maintenant : débit, rapport au débit habituel | volet « Fleuves maintenant » | oui | 1 / 2 / 1 |
| Alertes | Liens Vigicrues et Météo Languedoc | volet « Fleuves maintenant » | oui | 1 / 2 / 1 |
| Meilleur choix | Nom du poste et note | top 3, 1re carte | oui | 0 / 0 / 0 |
| Meilleur choix | Commune et temps de route | top 3, chaque carte | oui | 0 / 0 / 0 |
| Meilleur choix | En pêche de … à … | fiche, ligne « Sur place » | oui | 1 / 1 / 1 |
| Meilleur choix | Feux (travaux, crue, vent gênant) | étiquette dans le top 3, texte complet en haut de la fiche | oui | 1 / 1 / 1 |
| Meilleur choix | Meilleure heure | top 3, chaque carte ; note de l'heure dans « Pourquoi cette note » | oui | 0 / 0 / 0 |
| Meilleur choix | Note de la meilleure heure, sur 100 | fiche, volet « Pourquoi cette note » | oui | 2 / 2 / 2 |
| Meilleur choix | Situation | fiche, volet « Pourquoi cette note » | oui | 2 / 2 / 2 |
| Meilleur choix | Température ressentie | fiche, ligne « Sur place » | oui | 1 / 1 / 1 |
| Meilleur choix | Leurre | top 3 en quelques mots ; texte entier dans la fiche, « Pourquoi cette note » | oui | 2 / 2 / 2 |
| Meilleur choix | Les 2 suivants | top 3, cartes 2 et 3, avec heure, leurre et bouton | oui | 0 / 0 / 0 |
| Meilleur choix | Maps et Waze | « Y aller » dans le top 3, Waze dans la fiche | oui | 0 / 1 / 0 |
| Fiche | Waze | haut de la fiche | oui | 1 / 1 / 1 |
| Quand partir ? | 4 départs classés : note, jour, heure, poste | le meilleur affiché, les autres dans « Autres départs » | oui | 0 / 1 / 0 |
| Carte | Trois vues : Carte, Fonds, Zones loup | au-dessus de la carte, pareil | oui | 0 / 1 / 0 |
| Carte | Satellite, courant, profondeurs, bateaux | volet « Satellite, courant, autres options » | oui | 1 / 1 / 1 |
| Carte | Courant maintenant ou à la sortie, échelle, âge | même volet | oui | 1 / 1 / 1 |
| Carte | D'où viennent ces flèches | même volet | oui | 2 / 2 / 2 |
| Carte | Légende des couleurs de note | sous la carte ; et la note écrite dans chaque point, de près | oui | 0 / 1 / 0 |
| Carte | Toucher la mer, toucher un point | sous la carte | oui | 0 / 1 / 0 |
| Carte | Légende des bateaux de pêche | volet des options, quand le bouton est allumé | oui | 1 / 1 / 1 |
| Carte, Zones loup | Couleurs, pleine ou rayée | sous la carte, pareil | oui | 0 / 1 / 0 |
| Carte, Zones loup | Essai, pas une preuve | sous la carte, toujours visible | oui | 0 / 1 / 0 |
| Carte, Zones loup | 1 chance sur 4, 1 sur 2, 3 sur 4 | volet « Comment lire les zones loup » | oui | 1 / 2 / 1 |
| Carte, Zones loup | Ce que le calcul ignore | même volet | oui | 1 / 2 / 1 |
| Carte, Fonds | Échelle des profondeurs, cercle et étoile | sous la carte, pareil | oui | 0 / 1 / 0 |
| Carte, Fonds | Dates et précision des relevés | volet « Comment lire les fonds » | oui | 1 / 2 / 1 |
| Classement | Tous les postes : note, commune, route, temps de pêche, meilleure heure | « Voir les autres postes », avec le rang en plus | oui | 1 / 1 / 1 |
| Classement | Postes interdits, avec note et feu | « Voir les autres postes », pareil | oui | 1 / 1 / 1 |
| Classement | Pas assez de temps sur place | groupe à part, même écran | oui | 1 / 1 / 1 |
| Classement | Points à explorer, hors classement | groupe à part, même écran | oui | 1 / 1 / 1 |
| Classement | Bande de 48 h de chaque poste | fiche, volet « Les 48 prochaines heures », avec les heures écrites | oui | 2 / 2 / 2 |
| Conditions | Vent, houle, eau des 5 zones | volet « Conditions », une ligne de résumé toujours visible | oui | 1 / 1 / 1 |
| Conditions | Soleil et lune | volet « Conditions » | oui | 1 / 1 / 1 |
| Conditions | Houle mesurée par les bouées | volet « Conditions » | oui | 1 / 1 / 1 |
| Conditions | Effet de la houle, poste par poste | volet « Conditions », puis son tableau | oui | 2 / 2 / 2 |
| Conditions | Comment lire la note de houle, source Candhis | volet « Conditions » | oui | 1 / 1 / 1 |
| Bas de page | Heure de la météo | bas de page, en clair | oui | 0 / 1 / 0 |
| Bas de page | Modèles, débits reçus, source des routes | volet « Conditions », tout en bas | oui | 1 / 1 / 1 |
| Fiche | Commune, route, type de poste | haut de la fiche | oui | 1 / 1 / 1 |
| Fiche | Interdiction (feu rouge) | haut de la fiche, toujours visible | oui | 1 / 1 / 1 |
| Fiche | Attention, règlement du port | « À savoir avant d'y aller », toujours visible | oui | 1 / 1 / 1 |
| Fiche | Règles | « À savoir avant d'y aller », toujours visible | oui | 1 / 1 / 1 |
| Fiche | Point à explorer, poste jamais pêché | une ligne en haut, texte entier dans « Le poste » | oui | 2 / 2 / 2 |
| Fiche | Je suis sur place | bouton, pareil | oui | 1 / 1 / 1 |
| Fiche | Pêchable ? | « À savoir avant d'y aller » | oui | 1 / 1 / 1 |
| Fiche | Sens de chaque couleur d'eau | volet à son nom | oui | 2 / 2 / 2 |
| Fiche | Photo satellite ou raison du manque, prochain passage | volet « Photos satellite » | oui | 2 / 2 / 2 |
| Fiche | Panaches au large | volet « Panaches au large » | oui | 2 / 2 / 2 |
| Fiche | Mer pour la pêche, sur 5 | volet « Mer et courant » | oui | 2 / 2 / 2 |
| Fiche | Mer maintenant | volet « Mer et courant » | oui | 2 / 2 / 2 |
| Fiche | Courant du fleuve ou en mer | volet « Mer et courant » | oui | 2 / 2 / 2 |
| Fiche | Pourquoi cette note : chaque facteur | volet « Pourquoi cette note » | oui | 2 / 2 / 2 |
| Fiche | Journée : 6 jours, créneaux, ordre des leurres, poids, coloris, animation | volet « Heures et leurres, jour par jour » | oui | 2 / 2 / 2 |
| Fiche | Fonds à 10, 20, 30, 45, 60 m, creux à viser | volet « Fonds et zone loup » | oui | 2 / 2 / 2 |
| Fiche | Zone loup : confiance, boutons | volet « Fonds et zone loup » | oui | 2 / 2 / 2 |
| Fiche | Description du poste | volet « Le poste » | oui | 2 / 2 / 2 |
| Fiche | Accès | volet « Le poste » | oui | 2 / 2 / 2 |
| Fiche | Position et sa source | volet « Le poste » | oui | 2 / 2 / 2 |
| Fiche | Points autour | volet « Le poste » | oui | 2 / 2 / 2 |
| Fiche | Webcam | volet « Le poste » | oui | 2 / 2 / 2 |
| Fiche | Codes de preuve dans les textes | volet « Le poste », « Détail avec les codes de preuve » | oui | 2 / 2 / 2 |
| Fiche | Carnet, noter une sortie, corriger la position | bas de la fiche, pareil | oui | 1 / 1 / 1 |
| Carnet | Poste, date, début, durée, espèce, prises, leurre, notes | formulaire, pareil | oui | 1 / 1 / 1 |
| Carnet | Taille, touches, couleur de l'eau, filets, chalutiers | volet « Plus de détails (facultatif) » | oui | 2 / 2 / 2 |
| Carnet | Relevés à envoyer, ce qui part sur GitHub | pareil | oui | 1 / 1 / 1 |
| Carnet | Sauvegarde : copier, importer | pareil | oui | 1 / 1 / 1 |
| Infos | Comment la note est calculée | volet à son nom | oui | 2 / 2 / 2 |
| Infos | Pêchable et relevé, expliqués | volet à son nom | oui | 2 / 2 / 2 |
| Infos | Limites | volet « Limites » | oui | 2 / 2 / 2 |
| Infos | Réglementation et tailles minimales | volet « Limites » ; rappel toujours visible | oui | 2 / 2 / 2 |
| Infos | Sources des données, avec liens | volet « Sources des données » | oui | 2 / 2 / 2 |
| Infos | Versions | volet « Versions » | oui | 2 / 2 / 2 |

En plus de ces lignes, chaque morceau de texte de la v43 (accueil, carnet, infos, 29 fiches sur 6 jours) a été cherché dans la version allégée : 120 ont été réécrits (heures et durées) ou déplacés vers la fiche, relus un par un ; aucun n'est perdu.

Ajouté : le rang dans la liste, « se valent », le nombre d'interdits écartés, « Règles à lire » (le texte de la fiche parle d'une interdiction), le sens des codes et des sigles dans Infos.

## Proposé, pas codé (à Nico de dire)
- Retirer ou réécrire « Comment la note est calculée », en retard sur l'appli (défaut 9).
- Retirer « Versions » (novembre 2026), que personne ne lit.
- Rouvrir d'office la photo satellite dans la fiche, comme avant.
- Regrouper les postes voisins sur la carte, vue de loin.

## Conflits possibles avec les autres branches
- `essai-zones-poste8` (v44, fiche 18) : essai de fusion fait à blanc, un seul conflit, le nom du cache dans `sw.js`. Ses 12 lignes de `js/app.js` passent sans conflit. Si elle est mise en ligne d'abord : refaire l'égalité avec elle, car `js/loup.js` et `js/zones.js` changent.
- `essai-audit-suite` : non fusionnée. Elle touche les mêmes fonctions d'affichage : conflits certains. Repris d'elle : le banc rejoué et l'idée des ex aequo, en une ligne au lieu de cadres.

## Essais
Tâche GitHub `essai-allegee` (seulement sur cette branche, 40 min au plus), résultats dans la branche `essais-allegee` : 3 passages, tous réussis.
| Passage | Ce qui a été fait | Résultat |
|---|---|---|
| `passage-2027-01-01-03h04` | vraies réponses gardées, captures de la v43 | réussi |
| `passage-2027-01-01-03h37` | banc complet | 352/352 |
| `passage-2027-01-01-03h56` | banc complet sur le code final (10e6a6c) | **352/352** |

Ce que le banc a prouvé, à réponses et horloge égales :
- **Calcul** : 8 fichiers identiques octet pour octet (`model`, `spots`, `data`, `loup`, `zones`, `notif/`) ; 308 sorties et 29 232 notes avec leurs facteurs identiques à la v43, dans 4 situations, plus la météo du passage ; alertes identiques.
- **Règle des interdits** : 288 sorties dans 4 situations, comparées à un calcul fait à part depuis la v43 ; cas à 2, 1 et 0 poste autorisé ; tempête.
- **Inventaire** : chaque ligne du tableau retrouvée, 2 touchers au plus depuis l'accueil pour un poste du top 3.
- **Fonctions** : formulaire, position, fiche, relevé, carnet, import, carte, retour du téléphone, parcours de B et de C.
- **Sans réseau** : ouverture, retour du réseau, passage v43 → v45 et retour à la v43, sur les trois styles.
- **Lisibilité** : chaque écran des trois styles, volets ouverts : contraste d'au moins 4,5:1, boutons de 48 px, texte de 14 px au moins, rien de coupé ; de jour et de nuit ; le jour aussi avec la police doublée et sur un écran de 320 px.
- 0 erreur JavaScript.

Le banc voit-il les erreurs ? Trois glissées exprès : règle des interdits coupée (vu, 7 contrôles), gris trop clair (vu, 90 contrôles), ligne « Accès » retirée (**pas vu** : le même texte reste dans « Détail avec les codes de preuve »).

## Limites
- Chrome sans écran, sur un serveur. Ni l'A55, ni l'appli installée, ni TalkBack, ni le réglage « taille de police » d'Android : la police a été doublée dans la page.
- Police à 200 % : rien n'est coupé, mais un jour d'alerte le rappel de danger prend presque tout l'écran et il faut glisser pour voir le 1er poste, dans les trois styles.
- Aucune personne âgée n'a essayé. Les mesures disent que c'est lisible, pas que c'est facile.
- Une seule nuit de vraies données (1er janv. 2027), plus trois situations fabriquées : carnet rempli, grosse mer, crues.
- Identique à la v43 ne veut pas dire juste : une erreur de calcul déjà en ligne reste là.
- Le leurre du top 3 est la 1re étape de la suite de leurres de la fiche. Il peut différer de la ligne « Leurre : » de la v43, qui se contredisait en eau froide.
- Ce jour-là, l'appli propose une jetée et des roches en 1 et 2 alors qu'un coup de mer est annoncé à l'est. Elle compte 0,7 m de houle au large à Agde. Ce n'est pas l'affichage qui décide : à regarder avant d'y aller.
- Seul le style choisi sera fini et testé à fond.

## Sources
Lues le 1er janv. 2027, règle par règle dans `docs/charte-lisibilite.md` : [WCAG 2.2](https://www.w3.org/TR/WCAG22/), [guide du W3C sur les troubles cognitifs](https://www.w3.org/TR/coga-usable/) et son [résumé](https://www.w3.org/TR/coga-usable/summary.html), [RGAA 4.1.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/), [notes du RGAA 5, en version bêta](https://rgaa5.accessibilite.numerique.gouv.fr/notes/), [Android : rendre une appli accessible](https://developer.android.com/guide/topics/ui/accessibility/apps), [Android : taille des boutons](https://support.google.com/accessibility/android/answer/7101858?hl=en).
Lu en partie : pour les WCAG et le RGAA, l'outil a rendu un résumé des critères, pas le texte mot pour mot ; pour le guide du W3C, le résumé et les titres des motifs.
