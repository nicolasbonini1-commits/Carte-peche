# Chantier 9 — Zones loup d'après le relief (30 déc. 2026)

**État (30 déc. 2026, 14 h 50) : v36 en essai sur la branche `essai-vues-et-zones`, pas en ligne. Attend l'accord de Nico.**
Cette branche réunit deux essais faits en même temps par deux conversations : `essai-trois-vues` (boutons Carte / Fonds / Zones loup, profondeurs écrites, liste des postes) et `essai-zones-loup` (zones sur tous les points). Ne pas mettre l'une des deux en ligne seule : elles modifient les mêmes lignes.

## Tous les points (demande de Nico, 14 h 21)
`js/zones.js` : 79 entrées = 29 postes + 51 points « autour » (le poste 1 est mesuré depuis son 1er point « autour »). 71 zones, 8 points sans zone.
- **Pleine = stable** : au moins 55 % [P] de la moitié la plus probable retrouvée avec les reliefs de 2009 et 2011 (le plus mauvais des deux), au moins 10 points de mieux que le hasard, et pas une plage.
- **Rayée = peu fiable ou pas vérifiée** (pas d'ancien relevé qui couvre la zone). Texte exact au toucher et dans la fiche.
- **Sans zone** : 17 et ses 2 points (côte bougée depuis 2013), 19, 20 (étang du Ponant), 28 (étang de Thau), 4_1 (trou dans le relevé), 29_1 (2 m d'eau en 2013 à l'endroit de la pointe).
- Points « autour » : grille propre de 450 m, 48 fichiers, 0,56 Mo en tout, chargés seulement quand la carte les montre. Quatre points posés sur le sable sont avancés jusqu'au bord de l'eau du relevé (`bord`).
- Là où deux points se touchent, chaque endroit revient au plus proche. Un trou au milieu d'une zone = fond non mesuré, souvent le plus profond ou le plus trouble.
- Ordre de fabrication : `generer.py`, `exporter_reliefs.py`, `verifier_zones.js`.

## Ce que l'essai affiche
Carte, Eau › Loup : les plus petites surfaces qui réunissent 25 % (rouge), 50 % (+ orange) et 75 % (+ jaune) des chances, **s'il y a un loup à portée de lancer** (60 m du bord, 150 m de rive joignable à pied). Ce n'est ni la chance qu'il y ait un loup, ni celle d'en prendre un. La note du poste ne change pas.

## Ce que disent les études [S]
- Oslofjord, télémétrie (résumé lu, https://fisheries.org/doi/9781934874271-ch18/) : moins de 4 m de juin à septembre, ≈ 11 m en novembre, 7 m d'écart entre jour et nuit ; choisit l'eau la plus chaude et la moins salée disponible. Pas de résultat sur le relief.
- Cork, 30 adultes (PMC5379199) : fidèles à des zones de 3 km au plus ; eau peu profonde sous les algues, moulières à fort courant, eau de 5 à 10 m à fort courant.
- Étang du Prévost, 58 loups (Ifremer, https://archimer.ifremer.fr/doc/00849/96070/104122.pdf, extrait) : pas de différence jour / nuit dans l'espace utilisé.
- Adriatique nord (Cambridge, JMBA, résumé) : loups vus sur des brise-lames de 4 à 7 m de fond, plus nombreux là où la pêche est interdite. Pas de comparaison avec le sable.
- Portugal, vidéos appâtées (https://www.mdpi.com/2077-1312/12/4/538) : 94 loups, « liés au sable » d'après les auteurs, sans test. Va contre l'idée « le loup préfère les roches ».
- **Aucune étude trouvée** ne chiffre l'effet d'un creux, d'une cassure de pente ou d'une digue à l'échelle de quelques mètres.

## Calcul (`js/loup.js`)
Points de 3 m. Quatre critères : profondeur (plus de fond favorable le jour en eau froide [S pour le sens]), creux par rapport au fond moyen des 60 m autour [P], cassure de pente [P], enrochement à moins de 18 m [P].
Forces inconnues → 80 tirages au hasard entre « aucun effet » (rapport 1) et un maximum (fond 4, creux 3, pente 3, ouvrage 4 [P]), puis moyenne. Pas compté : courant, salinité, écume, bancs de proies.

## Contrôle : la zone tient-elle si le relief change ?
Même calcul avec les reliefs de 2009 et 2011 (`outils/fonds/exporter_reliefs.py`, `verifier_zones.js`). Stable si au moins 55 % [P] de la moitié la plus probable se retrouve à chaque fois (au hasard : 32 à 47 %).
Ce contrôle dit que la carte est stable, **pas qu'elle est juste**.

## Comment la vérifier
Le rouge couvre ≈ 14 % de la surface à portée. S'il contient vraiment 25 % des loups, il faudrait environ 80 touches localisées, lancers répartis partout, pour le montrer (test à 5 %, puissance 80 %). Hors de portée du carnet seul : à lire comme un ordre de lancers, pas comme une vérité.
