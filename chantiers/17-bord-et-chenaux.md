# Chantier 17 — Distance du bord au toucher, chenaux identifiés (31 déc. 2026)

**État : v43 EN LIGNE, accord de Nico le 31 déc. 2026 à 19 h 34 ; essai 84/84 (run 53007509477, `essais-bord-chenaux/passage-2026-12-31-18h22/`, lien mort de l'étude retiré ; avant : run 53000479342, 84/84 aussi), branche `essai-bord-chenaux` ; vue en ligne à 19 h 36, contrôle du vrai site 84/84 (run 53018062245, `passage-2026-12-31-19h35`).** 1er passage 82/85 : le script lisait la bulle précédente pendant sa fermeture, et un point tombait à 22 m, limite de l'arrondi 20/25 m ; l'appli n'a pas changé entre les deux. Demandes de Nico (31 déc., 17 h 05, 3 captures) : le fond du Ponant n'apparaît pas ; voir la distance du bord en touchant la carte ; certaines zones des chenaux ne sont pas identifiées.

## Fait
- **Distance du bord** (`RELIEF.bord`, js/relief.js) : dans toutes les vues, bulle « ≈ 85 m du bord » et trait blanc jusqu'au point du bord utilisé. Bord = premier point de terre, digue ou quai du laser du Shom (1,7 m par point) ; contour de l'IGN là où le laser n'a pas vu l'eau. Arrondi à 5 m (10 m au-delà de 100 m). Brise-lames isolé (moins de 2 ha, pas relié) donné à part. Au-delà de 1,2 km : « plus de 1,2 km ». Sur une plage, le bord a pu bouger depuis le relevé (2013 à 2015).
- **Chenaux, ports, fleuves, étangs** : 45 plans d'eau nommés, contours IGN BD TOPO `surface_hydrographique` (Licence Ouverte 2.0, 2,5 m), `outils/fonds/eaux.py` → `fonds/e1/` (598 carreaux, 335 Ko) + `js/eaux.js`. Rayé = eau dont le fond n'est pas mesuré ; nom écrit dessus. Toucher : nom, « fond pas mesuré ici », sonde ancienne à moins de 100 m s'il y en a une.
- EMODnet n'est plus demandé dans les chenaux et étangs (maille 115 m, sans valeur ici) ni à terre.
- Note, classement, alertes, relevés (b1, b2, b3) : inchangés.

## Contrôles
- [M] 400 points au hasard autour des 29 postes : distance de l'appli = calcul à part (scipy), 0 désaccord. Les deux lisent les mêmes carreaux : cela contrôle le calcul, pas le trait de côte.
- [M] 60 points dans l'étang du Ponant contre le contour exact de l'IGN : écart médian 0,2 m ; 2 points à 13 et 20 m, à cause d'un îlot, donné à part par l'appli.
- Derrière la digue de l'Espiguette (capture 3 de Nico), la bande bleue du fond de carte est du sable : la photo aérienne IGN et le laser sont d'accord.

## Étang du Ponant : toujours pas de relevé chiffré
- Capitainerie : aucune réponse au 31 déc., 17 h 10.
- Cherché le 31 déc. sans résultat : Ifremer RST.DOP/LER-LR/12-09 (7 stations, une à 5 m, sans position), Ifremer macrophytes 2021 (positions en image seulement), Tour du Valat 2014 (site muet).
- **Étude de 2017 : lien mort** (paysdelor.fr, « page introuvable », vu par Nico le 31 déc. à 18 h 15) ; bouton retiré de l'appli. L'outil de lecture en garde une copie du texte, sans les images : la section 3.5.1 (p. 24-28) contient bien les figures « Données bathymétriques de 2012 » et « MNT final ». Donc la carte existe.
- **Demandée à l'EPTB Vidourle le 31 déc. 2026 à 18 h 22** (accord de Nico, depuis son Gmail, eptb.vidourle@vidourle.org, adresse du BOAMP d'avril 2025) : fichier du MNT ou levés de 2012, sinon pages 24 à 28 ; conditions de réutilisation demandées. Aucun refus reçu à 18 h 30. Sans réponse vers le 11 janv. 2027 : appeler le 04 66 01 70 20.
- Ne pas ouvrir arp34.com (Amis et Riverains du Ponant) : le 31 déc., la page des documents renvoie vers une adresse étrangère à l'association, site sans doute piraté.
- web.archive.org : pas accessible à Claude.

## Limites connues
- Sète : un môle peut être donné « isolé » à tort (contour IGN).
- La bulle cache le trait quand le bord est au nord du point touché.
- Pas vu : l'A55 en vrai (fluidité des rayures).
- Pour un nouvel essai : retirer `outils/essai_bord/EN_LIGNE` de la branche `essai-bord-chenaux`.
