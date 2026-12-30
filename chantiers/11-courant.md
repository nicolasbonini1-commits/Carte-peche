# Chantier 11 — Flèches du courant (30 déc. 2026)

**État : en essai (branche `essai-courant`, cache v37), pas en ligne, en attente de l'accord de Nico.**

Demande de Nico (30 déc., 16 h 51) : « notifier via des flèches le courant, si possible actualisé ».

## Ce que fait l'essai
- Bouton **Courant** sous la carte (allumé au départ, choix gardé `cp_cour_on`) : 61 flèches, une par maille du modèle, dans le sens où va l'eau ; taille et couleur = force.
- **Maintenant** (suit l'heure, relu toutes les 5 min) ou **Ma sortie** (meilleure heure du 1er poste du classement). Sous les boutons : heure prévue, jour du calcul, heure de réception.
- De près (zoom 12 et plus), pastille dans le coin : flèche la plus proche, avec sa distance. Une ligne dans la fiche des postes en mer.
- Redemandé au bout de 3 h ou par « Mettre à jour » ; jamais attendu ; gardé dans le téléphone (≈ 54 Ko, 6 jours), visible sans réseau. 61 appels Open-Meteo par mise à jour (limite 10 000 par jour).
- Note, classement et alertes inchangés. Fichiers : `js/courant.js`, `outils/courant/points.py` (choix des mailles).

## Source et fiabilité
- [M] Open-Meteo Marine, modèle SMOC (Mercator Océan / Copernicus Marine) : circulation + marée + dérive des vagues, 1/12° (≈ 8 km), horaire, un calcul par jour. Calcul du 30 déc. 0 h UTC disponible à 13 h 33.
- [M] Contrôle du sens, 29 sept. - 30 déc., 22 mailles à moins de 8 km du bord : houle de SE ≥ 1,2 m → courant vers O ou NO 86 % ; houle de SO → E ou SE 85 %. Ce n'est pas une preuve complète : le modèle contient lui-même l'effet des vagues.
- [M] Vitesses du modèle sur la même période : médiane 0,4 km/h, 9 heures sur 10 sous 0,9, maximum 2,0. D'où les seuils 0,5 et 1 km/h.
- [S] Rapport de qualité Copernicus CMEMS-GLO-QUID-001-024 : la circulation seule sous-estime la vitesse (pente ≈ 0,5), écart d'angle médian 3° ; bouées d'Espagne : pointes presque 3 fois plus fortes que le modèle ; circulation côtière mal reproduite. Aucun chiffre pour le golfe du Lion.
- [S] Michaud et al. 2013 (doi 10.1016/j.crte.2013.07.001), courant mesuré devant Sète par 65 m de fond en 2007 : au plus 0,4 m/s (1,4 km/h) par temps ordinaire, 0,8 m/s (2,9 km/h) dans la tempête du 18 février ; les vagues renforcent le courant près du bord (Port-Camargue, Sète, Aresquiers).
- Donc : le sens compte plus que la force, et rien n'est dit du courant au pied d'une digue, dans un chenal ou sur une plage.

## Pistes, non faites
- Courant mesuré en direct : aucune source ouverte trouvée pour ce secteur.
- Copernicus Méditerranée (MEDSEA_ANALYSISFORECAST_PHY_006_013), maille ≈ 4 km, chaque jour : compte gratuit de Nico + tâche GitHub.
- Courant le long du bord, déduit de la houle mesurée (bouées) et de l'orientation du poste : seulement plages droites ; formule à sourcer, à confronter à ce que Nico voit.
