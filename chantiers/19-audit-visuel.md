# Chantier 19 — Audit visuel et version allégée (branche `essai-allegee`, 1er janv. 2027)

**Statut : en cours.** Rien n'est sur `main`, rien n'est en service.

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
