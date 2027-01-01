# Chantier 7 — Techniques du loup au leurre du bord, tirées de vidéos

Phrase de reprise : « reprise pêche chantier 7 : chantiers/7-techniques-loup.md (branche essai-technique) ».
But : aider Nico (débutant au loup) à choisir leurre et animation selon les conditions, en comprenant pourquoi.

## Règles (Nico, 23 déc. 2026)
- Séparé du robot des lieux : dossier `outils/technique/`, tâche `technique.yml`, résultats dans `essais-technique`. Robot du samedi et base « Points à explorer » non touchés.
- API officielles et lien public, aucun téléchargement. 16 analyses par jour au plus (12 avant le 25 déc. 2026, accord de Nico), aucune le samedi.
- Une vidéo = [V]. « Recoupé » = 2 chaînes indépendantes + 1 source écrite. Désaccords affichés, y compris avec le guide Notion, à revérifier lui aussi.
- Info absente = « non dit ». Mois seulement s'il est dit ou montré.

## Critères de l'essai (écrits AVANT l'analyse, 23 déc.)
5 vidéos de 5 chaînes différentes (3 tutos, 2 sorties), 2 passages Gemini indépendants. On continue si au moins 3 vidéos sur 5 remplissent A ET B :
- **A, pourquoi clair** : au moins un conseil relie une condition ou un but à un choix (leurre, coloris, animation, moment, placement) avec une raison donnée par le pêcheur, retrouvée dans les DEUX passages (même idée, minute à ± 30 s près).
- **B, info absente du guide** : au moins un conseil, retrouvé dans les deux passages, qui n'est pas dans le guide Notion « Loup au leurre du bord » (version du 15 nov.) et qui sert à choisir ou animer un leurre.
Un conseil vu dans un seul passage ne compte pas.

## Session 1 (23 déc. 2026, 21 h 05 - 21 h 55) : essai sur 5 vidéos
Runs : recherche 51426956307 (2 257 vidéos lues, 76 gardées, 600 unités de recherche), analyses 51427184581 (10) et 51431560448 (2). Résultats : branche `essais-technique`.
Jetons Gemini mesurés : 575 088 pour 12 analyses réussies (≈ 48 000 par analyse), gemini-3.6-flash sauf un passage. 12 / 12 du jour.

| Vidéo | Pourquoi clair dans 2 passages (A) | Absent du guide (B) | Verdict |
|---|---|---|---|
| jz6sSloNrUk, tuto eau froide (Paradis du pêcheur, Cap d'Agde) | oui, après second passage refait avec 3.6-flash (02:49, 06:26, 08:13, 11:21) ; non avec 3.5-flash-lite | shad → « finesse » si rien, pauses au fond, foncé en eau sale | oui |
| KYvR0J4k_hA, tuto du bord (Guide de pêche Méditerranée) | oui (01:30, 03:50, 07:38, 12:10) | montage texan, alléger la tête dans le courant | oui, mais mêle appâts et leurres ; mer non dite (canal relié au Rhône) |
| nQsZs2Duv08, tuto toute l'année (David Allard Fishing) | oui (03:33-03:55, 13:16, 14:12) | sans touche : taille puis couleur ; rouge matin et soir | oui ; prises montrées depuis une digue, 07:45-08:06 en bateau ; la description renvoie à une boutique |
| v-2wBcyS1Bw, plage de galets par coup de mer (Stephane Maquinay) | oui (00:50-01:15, 02:24, 04:30) | surface bruyante, passage au souple lourd quand la surface est balayée | oui |
| e2zwitS39ks, surface à l'aube, 17 oct. (Fada2pêche) | même idée et mêmes mots, mais 54 s d'écart (18:48 / 19:42) | grands leurres si les proies sont grandes | non compté (critère à ± 30 s) |

Décompte : 3 / 5 au premier tour strict, 4 / 5 après le passage refait, 3 / 5 si on écarte la vidéo mêlée d'appâts. Seuil (3) atteint dans les trois lectures.

### Désaccords et points du guide à revoir
- **Eau sale** : guide et appli (`M.colorFor`) = blanc ou chartreuse. jz6sSloNrUk 11:21 = très flashy OU très foncé (contraste) ; e2zwitS39ks 07:08 = foncé, sans raison retrouvée dans les 2 passages. 2 chaînes [V], aucune source écrite sur le loup trouvée → PAS recoupé.
- **Coloris, sources du guide marquées [S]** relues : peche.com 52017 ne parle ni du bar ni de la mer ; peche.com 41337 parle du bar rayé au Québec (il affirme que le bar français réagit pareil, sans étude). À ramener à [P].
- **Sans touche** : skill coach-peche = profondeur, vitesse, coloris, poste ; nQsZs2Duv08 = taille puis coloris. À noter, 1 chaîne.
- **Surface par mer formée** : l'appli l'exclut ; v-2wBcyS1Bw l'essaie, elle est balayée, et le loup vient au poisson nageur en bordure. Va dans le sens de l'appli, 1 sortie.

### Leçons de l'essai
- Second passage toujours avec le modèle principal (le léger rend 2 conseils au lieu de 6 à 8).
- Gemini rate l'intérêt commercial : lire les sites cités dans la description.
- « Bredouille : non » peut venir de photos d'autres sorties incrustées (KYvR0J4k_hA) : la vraie session n'a qu'une touche. Lire les résultats un par un.
- Minutes à 1 image / 5 s : écarts jusqu'à 1 min 20 (prise de v-2wBcyS1Bw : 04:56 / 06:16).

## Session 2 (accord de Nico, 23 déc. 2026, 22 h 25 : ≈ 35 vidéos de plus, 6 par jour, sans celles qui mêlent appâts et leurres)
- File : `outils/technique/file.json` (36 vidéos + 10 de réserve, cible 36 ; avec les 4 gardées de la session 1 = 40). KYvR0J4k_hA (appâts + leurres) ne compte plus.
- Chaque jour sauf samedi, une tâche planifiée Claude lance `gh workflow run technique.yml --ref essai-technique`. 2 passages par vidéo, 16 analyses par jour au plus (12 avant le 25 déc.) ; vidéo de bateau, d'appâts, de mouche ou d'Atlantique écartée après le passage A.
- Heure : après 9 h, car le quota Gemini se remet à zéro à minuit heure du Pacifique.
- Résultats : branche `essais-technique`, `suivi.json` (état), `fiches/<id>.json` (passages A et B), `compteur.json`. Fin prévue le 30 déc. si Gemini répond.
- Ensuite : trier, recouper (2 chaînes indépendantes + 1 source écrite relue), revérifier le guide, ranger dans Notion (page Pêche) une base de fiches et une synthèse d'une page par condition. Session 3 après accord de Nico.
- 2 chaînes liées à la même marque ou au même magasin ne sont PAS indépendantes.

### Session 2 terminée (1er janv. 2027, accord de Nico 11 h 13)
- 45 vidéos traitées, essai compris : 40 gardées (16 chaînes), 5 écartées après le passage A. 31 sorties filmées du bord, 28 avec au moins un loup, 3 bredouilles ; 92 loups au minimum (plus petit nombre des deux passages, traîne en bateau exclue, 2 loups d'un tuto compris). Ces chiffres ne donnent aucune probabilité et n'entrent pas dans la note.
- Rangé dans Notion (page Pêche) : base « Loup au leurre : fiches des vidéos », page « Loup au leurre : synthèse par condition » (7 pages), page de vérification du guide, encadré en haut du guide. Le tri du 30 déc. renvoie à la synthèse, qui fait foi.
- **Recoupé** (2 chaînes dans les deux passages + 1 source écrite) : poisson nageur sur plage avec vagues ; bord d'abord ; souple lesté jusqu'au fond dans le courant ; coloris naturel et bas de ligne discret en eau claire ; ralentir en eau froide ; pauses et changements de rythme ; eau un peu teintée favorable ; surface dans très peu d'eau ; teaser sur proies minuscules.
- **Pas recoupé** : « pas de surface par mer agitée » (contredit par e2zwitS39ks) ; couleur en eau sale ; surface en premier en eau claire ; durée de 15 à 30 min ; fond en premier en eau froide ; digue par vent marin (dangereux) ; nuit ; montage texan.
- **Vu dans un seul passage, à ne pas coder** : lancer en amont de la veine (WsffPicPoTU), épis différents et couleur après la taille (nQsZs2Duv08), repasser sur une zone active (7QcD9Jp7y4s), « la surface nage mal dans les vagues » (Tk1NrUigIWQ).
- **Guide** : postes 3, 5 et 8 du guide (6, 8 et 11 de l'appli) à ne pas suivre, pêche ou leurre interdits ou interdiction à confirmer ; scénario F à changer (poisson nageur d'abord) ; blanc ou chartreuse en eau teintée = [P]. 30 cm confirmé (Légifrance, version en vigueur au 30 nov. 2026).
- Limites : images non revues ; plusieurs articles lus par extraits ; peche.com 41329, article d'Objectif Gard et sources de Palavas et du Prévost pas relus.
- Tâche planifiée quotidienne supprimée le 1er janv. 2027. `technique.yml` reste, à lancer à la main seulement.
- **Session 3, à décider par Nico** : coder dans l'appli, sur une branche d'essai, les changements tirés des vidéos. À revoir avant : le n° 2 du tri du 30 déc. (crue) contient « en amont de la veine », vu dans un seul passage.
