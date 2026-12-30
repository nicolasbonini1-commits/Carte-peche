# Chantier 12 — Fonds continus et boutons sur place (30 déc. 2026)

**État : en ligne (v38), accord de Nico le 30 déc. 2026 à 19 h 38 (« si étendu à tous les postes c'est parfait » : 25 postes sur 29, les 17, 19, 20 et 28 n'ont pas de relevé utilisable).**

Demandes de Nico (30 déc., 18 h 20, 4 captures) : (1) les fonds s'arrêtent net autour de presque tous les postes ; (2) le bouton « Fonds » l'envoie à un poste qu'il n'a pas demandé (au Ponant → Carnon).

## Causes (lues dans le code de la v37)
1. En couleur : seulement des carrés de 600 m autour des postes (450 m autour des points « autour »). Ailleurs : image pâle toute faite du Shom, avec d'autres couleurs.
2. Sous le zoom 16, le bouton allait au dernier poste ouvert, et s'il n'avait pas de relevé (étang du Ponant) ou si aucune fiche n'avait été ouverte, au 1er du classement.

## Ce que fait l'essai
- **Bande continue de Valras au Grand Rhône**, même échelle de couleurs et même ombrage partout (`js/relief.js`, `js/bande.js`, `fonds/b1/`). L'image pâle du Shom est retirée. Fond de carte en gris là où rien n'est mesuré.
- Chiffres de profondeur sur toute la bande (zoom 15 et plus), à densité constante : ils se chevauchaient autour des postes.
- **Fonds / Zones loup** : poste de la fiche ouverte en dernier, même sans relevé (la raison est écrite), sinon la carte ne bouge pas. Un geste sur la carte fait oublier la fiche. Jamais le 1er du classement.
- Liste « Choisir un poste » : les 29 postes, « (pas de relevé) » pour ceux qui n'en ont pas.
- Fond au toucher : relevé du Shom sur toute la bande (avant : autour des postes, EMODnet ailleurs).
- Note, classement et alertes inchangés. Zones loup : même calcul, mêmes grilles `fonds/p*.png`.

## Données
- Mêmes relevés du Shom que la v34 : Languedoc-Roussillon oct. 2014 et sept. 2015 d'abord, PACA 2013 pour compléter (à l'est des Saintes). Fabrication : `outils/fonds/telecharger_bande.py` (80 dalles, ≈ 5 min) puis `bande.py` (≈ 13 min ; `bande.py loin` refait seulement les niveaux 10 à 14).
- 2 409 carreaux, 14,4 Mo dans le dépôt ; le téléphone ne prend que ceux qu'il affiche (≈ 6 Ko chacun) et les garde pour le hors réseau (cache `carte-peche-fonds-b1`).
- Contrôle : 73 953 points tirés au hasard dans les grilles de la v37, écart médian 0 cm, 5 cm à 95 % (`p*.png` contre carreaux).
- Étangs et marais de Camargue retirés (sous le zéro du nivellement, ils seraient coloriés comme la mer) : on garde l'eau reliée à la mer, les chenaux du Languedoc de plus de 1 m, et les plans d'eau de moins de 200 ha qui touchent la grille d'un poste.

## Limites
- Trous réels du relevé, laissés vides : port de Sète (≈ 4 km), lits du Petit et du Grand Rhône (eau trop trouble pour le laser, supposé), étangs du Ponant et de Thau, taches au large.
- Aux Saintes, là où les deux relevés se recouvrent, celui de 2014 est moins profond que celui de 2013 de 0,6 m (médiane) : le raccord peut montrer une petite marche. Cause non établie (sable ou calage), rien n'a été corrigé.
- Pas vu : l'A55 en vrai.

## Essais
Banc : `outils/essai_continu/essai.js`, tâche `essai-continu.yml`, résultats `essais-fonds-continus`. 18 h 55 : 162/164 et 19 h 09 : 163/164 (deux défauts du script : point hors du relevé, fiche qui replace la carte sur son poste) ; 19 h 23 : **164/164** (29 fiches puis Fonds et Zones loup, 7 endroits sans fiche, joints des carreaux sur 29 postes à deux zooms, mêmes notes et même ordre que `main` 3 fois sur 3, alertes identiques, hors réseau et retour, 0 erreur JS). En ligne : commit 3b2f981, v38 vue à 19 h 41, contrôle du vrai site **164/164** (`passage-2026-12-30-19h40`).

## Alertes bloquées (réglé le 30 déc., 20 h 08)
Passage 52799360106 arrêté sur le téléchargement de la météo de 18 h 10 à 20 h 08 ; même blocage de 2 h le 26 déc., fini 25 s après minuit UTC. Simulé : sur une réponse 429 avec `Retry-After: 3600`, l'ancien réglage de curl attend une heure ; avec `--retry-max-time` il abandonne tout de suite. Que ce soit bien la réponse d'Open-Meteo (quota journalier) reste une hypothèse. Pendant l'attente, les passages suivants attendent aussi (`concurrency`).
Correctif en ligne (accord de Nico 20 h 07, commit bfb0bc1) : 4 min de nouveaux essais au plus par requête, 25 min au plus par passage. Sans météo, le passage échoue et l'ancien fichier de `donnees` est gardé. Passage de contrôle 52820183094 : réussi, 19 s.
