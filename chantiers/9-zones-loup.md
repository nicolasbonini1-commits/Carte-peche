# Chantier 9 — Zones loup d'après le relief (30 déc. 2026)

**État : essai sur la branche `essai-zones-loup`, pas en ligne. Attend l'avis de Nico.**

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
Même calcul avec les reliefs de 2009 et 2011 (`outils/fonds/exporter_reliefs.py`, `verifier_zones.js`). Gardée si au moins 55 % [P] de la moitié la plus probable se retrouve à chaque fois (au hasard : 32 à 47 %).
Gardés, 12 postes : 1, 5, 7, 8, 9, 11, 13, 16, 21, 23, 24, 27. Écartés : plages 3, 4, 10, 14 ; zone instable 2, 6, 12, 15, 22, 25, 26 ; pas de relevé ou pas de comparaison 17, 18, 19, 20, 28, 29.
Ce contrôle dit que la carte est stable, **pas qu'elle est juste**.

## Comment la vérifier
Le rouge couvre ≈ 14 % de la surface à portée. S'il contient vraiment 25 % des loups, il faudrait environ 77 touches localisées, lancers répartis partout, pour le montrer (test à 5 %, puissance 80 %). Hors de portée du carnet seul : à lire comme un ordre de lancers, pas comme une vérité.
