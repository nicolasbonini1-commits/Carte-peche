# Banc rejoué : 337/337

Réponses enregistrées : 2026-12-24T17:50:29.954Z · passage du 2026-12-24T17:50:59.285Z

| | Partie | Contrôle | Détail |
|---|---|---|---|
| ✅ | égalité | js/model.js identique à main (empreinte sha256) | 52c686e2bb9ca0c9 |
| ✅ | égalité | js/data.js identique à main (empreinte sha256) | bb00725d304b31e0 |
| ✅ | égalité | js/spots.js identique à main (empreinte sha256) | 184e6e22dd253ebe |
| ✅ | égalité | js/app.js différent de main (sinon on comparerait main à lui-même) | main a06670920c41, branche 3199f51dac7f |
| ✅ | égalité | heure de l'enregistrement : 308 plans, 29232 notes et facteurs, 75 écrans et fiches, 16 demandes | 0 différence |
| ✅ | égalité | 10 h plus tard, carnet de 23 sorties : 308 plans, 29232 notes et facteurs, 75 écrans et fiches, 16 demandes | 0 différence |
| ✅ | égalité | 10 h plus tard, carnet de 23 sorties : la situation voulue est bien là (lue dans main) | null |
| ✅ | égalité | carnet dont aucune sortie n'a de note gardée : 308 plans, 29232 notes et facteurs, 75 écrans et fiches, 16 demandes | 0 différence |
| ✅ | égalité | routes : OSRM en panne (estimation à vol d'oiseau) : 308 plans, 29232 notes et facteurs, 75 écrans et fiches, 16 demandes | 0 différence |
| ✅ | égalité | routes : OSRM en panne (estimation à vol d'oiseau) : la situation voulue est bien là (lue dans main) | null |
| ✅ | égalité | météo de secours (modèle par défaut d'Open-Meteo) : 308 plans, 29232 notes et facteurs, 75 écrans et fiches, 17 demandes | 0 différence |
| ✅ | égalité | météo de secours (modèle par défaut d'Open-Meteo) : la situation voulue est bien là (lue dans main) | null |
| ✅ | égalité | vent des postes gardé depuis 7 h, plus de réponse (vent de la zone) : 308 plans, 29232 notes et facteurs, 75 écrans et fiches, 16 demandes | 0 différence |
| ✅ | égalité | vent des postes gardé depuis 7 h, plus de réponse (vent de la zone) : la situation voulue est bien là (lue dans main) | null |
| ✅ | égalité | vent des postes gardé depuis 5 h, plus de réponse (encore utilisé) : 308 plans, 29232 notes et facteurs, 75 écrans et fiches, 16 demandes | 0 différence |
| ✅ | égalité | vent des postes gardé depuis 5 h, plus de réponse (encore utilisé) : la situation voulue est bien là (lue dans main) | null |
| ✅ | égalité | 3 postes déplacés à la main (latitude seule, longitude seule, les deux), vent gardé d'avant : 308 plans, 29232 notes et facteurs, 75 écrans et fiches, 16 demandes | 0 différence |
| ✅ | égalité | 3 postes déplacés à la main (latitude seule, longitude seule, les deux), vent gardé d'avant : la situation voulue est bien là (lue dans main) | null |
| ✅ | égalité | débits gardés depuis 2 h, plus de réponse : 308 plans, 29232 notes et facteurs, 75 écrans et fiches, 16 demandes | 0 différence |
| ✅ | égalité | débits gardés depuis 2 h, plus de réponse : la situation voulue est bien là (lue dans main) | null |
| ✅ | égalité | une station ne donne que 5 mesures (ignorée) : 308 plans, 29232 notes et facteurs, 75 écrans et fiches, 16 demandes | 0 différence |
| ✅ | égalité | une station ne donne que 5 mesures (ignorée) : la situation voulue est bien là (lue dans main) | null |
| ✅ | égalité | crue du Rhône et du Vidourle fabriquée il y a 13 à 16 jours (mémoire des crues) : 308 plans, 29232 notes et facteurs, 75 écrans et fiches, 16 demandes | 0 différence |
| ✅ | égalité | prévisions gardées depuis 1 h (redemandées) : 308 plans, 29232 notes et facteurs, 75 écrans et fiches, 16 demandes | 0 différence |
| ✅ | égalité | prévisions gardées depuis 20 min (gardées) : 308 plans, 29232 notes et facteurs, 75 écrans et fiches, 14 demandes | 0 différence |
| ✅ | égalité | gros temps fabriqué (rafales de 75 km/h et houle de 3 m au moins) : 308 plans, 29232 notes et facteurs, 75 écrans et fiches, 16 demandes | 0 différence |
| ✅ | égalité | gros temps fabriqué (rafales de 75 km/h et houle de 3 m au moins) : la situation voulue est bien là (lue dans main) | null |
| ✅ | égalité | mer en dernier (4 s) : même résultat final que main | 0 différence |
| ✅ | égalité | débits en dernier (11 s, après l'affichage) : même résultat final que main | 0 différence |
| ✅ | égalité | débits habituels lents (11 s) : même résultat final que main | 0 différence |
| ✅ | égalité | vent des postes en dernier (6 s) : même résultat final que main | 0 différence |
| ✅ | égalité | routes en dernier (11 s) : même résultat final que main | 0 différence |
| ✅ | égalité | houle des bouées en dernier (9 s) : même résultat final que main | 0 différence |
| ✅ | égalité | météo en dernier (12 s) : même résultat final que main | 0 différence |
| ✅ | égalité | mer après débits et routes lents (13 s) : même résultat final que main | 0 différence |
| ✅ | égalité | le test sait échouer : coefficient « digue » du loup par mer calme changé de 0,01 → vu | {"plans":214,"notes":7,"affichage":14} |
| ✅ | égalité | le test sait échouer : pondération 0,6 / 0,4 de la note de sortie changé de 0,01 → vu | {"plans":50,"notes":0,"affichage":6} |
| ✅ | règles | période simple 15 juin → 15 septembre, bornes comprises | 7 instants |
| ✅ | règles | période à cheval sur le Nouvel An 15 nov. → 15 févr. | 6 instants |
| ✅ | règles | heures 9 h → 19 h : une heure touchée est interdite, 19 h permise | 6 instants |
| ✅ | règles | heures 9 h 30 → 18 h 30 : 9 h et 18 h touchées | 4 instants |
| ✅ | règles | passage de minuit 22 h → 6 h, premier et dernier jour | 8 instants |
| ✅ | règles | minuit ET Nouvel An | 5 instants |
| ✅ | règles | date complète : une seule année | 4 instants |
| ✅ | règles | 29 février | 4 instants |
| ✅ | règles | changement d'heure du 28 mars 2027 (2 h → 3 h) | 4 instants |
| ✅ | règles | changement d'heure du 31 oct. 2027 (3 h → 2 h) | 4 instants |
| ✅ | règles | jusqu'à 24:00 | 3 instants |
| ✅ | règles | règles incomplètes ou mal écrites : jamais appliquées (9 cas) | null |
| ✅ | règles | formes imprévues sans plantage (null, texte, nombre) | null |
| ✅ | règles | js/spots.js : aucune règle remplie (rien n'a été lu à sa source) | [] |
| ✅ | scénario | mer muette, 1re ouverture : la liste s'affiche en moins de 12 s | branche 1.9 s ; main rien après 75 s |
| ✅ | scénario | mer muette : bandeau provisoire qui parle de la mer et des bouées | Classement provisoire : il peut encore changer. Prévision de mer en route : en attendant, houle mesurée aux bouées (Espiguette 0,5 m le jeu. 24 déc. à 17 h 30), supposée constante. |
| ✅ | scénario | mer muette : « Meilleur choix » marqué provisoire | MEILLEUR CHOIX (PROVISOIRE) |
| ✅ | scénario | mer muette : la houle des bouées compte dans la note de chaque poste faisable | {"sans":[],"exemple":[1,4,"mer peu agitée (~0,4 m au poste), d'après la bouée Espiguette (0,6 m mesurés au large) → 4/5, bonne pour le loup"]} |
| ✅ | scénario | mer muette : l'appli dit que les coups de mer ne sont pas calculés | null |
| ✅ | scénario | mer muette, après l'abandon (60 s) : la liste reste et l'appli dit « pas reçue » | 60.3 s ; Classement provisoire : il peut encore changer. Prévision de mer pas reçue : en attendant, houle mesurée aux bouées (Espiguette 0,5 m le jeu. 24 déc. à 17 h 30), supposée constante. Nouvel essai automatique, ou touche « Mettre à jour » pour réessayer. |
| ✅ | scénario | mer revenue après la panne (essai automatique) : à la fin, classement de main et bandeau provisoire parti | {"bandeau":null,"haut":null,"premier":"Embouchure du Petit Rhône 73"} |
| ✅ | scénario | mer muette : 0 erreur JS, demandes toutes conformes | null |
| ✅ | scénario | mer en échec (HTTP 500), 1re ouverture : liste + bandeau | 0.4 s ; Classement provisoire : il peut encore changer. Prévision de mer pas reçue : en attendant, houle mesurée aux bouées (Espiguette 0,5 m le jeu. 24 déc. à 17 h 30), supposée constante. Nouvel essai automatique, ou touche « Mettre à jour » pour réessayer. |
| ✅ | scénario | mer en échec puis revenue : à la fin, classement de main et bandeau provisoire parti | {"bandeau":null,"haut":null,"premier":"Embouchure du Petit Rhône 73"} |
| ✅ | scénario | mer en échec : 0 erreur JS, demandes toutes conformes | null |
| ✅ | scénario | mer ET bouées muettes : liste quand même, houle dite inconnue | 1.8 s ; Classement provisoire : il peut encore changer. En route : houle des bouées. Prévision de mer en route, houle inconnue : la mer n'est pas comptée, la note est trop haute et le danger de la mer n'est pas évalué. |
| ✅ | scénario | mer ET bouées muettes : avertissement de danger non évalué | null |
| ✅ | scénario | mer et bouées muettes : 0 erreur JS, demandes toutes conformes | null |
| ✅ | scénario | mer muette, prévision de mer gardée (5 h) : affichée et datée | liste 0.3 s ; Classement provisoire : il peut encore changer. Prévision de mer en route : en attendant, celle reçue le jeu. 24 déc. à 18 h 50. |
| ✅ | scénario | mer muette, prévision gardée : 0 erreur JS | null |
| ✅ | scénario | données gardées abîmées (texte cassé) : à la fin, classement de main et bandeau provisoire parti | {"bandeau":null,"haut":null,"premier":"Embouchure du Petit Rhône 73"} |
| ✅ | scénario | données gardées abîmées (texte cassé) : 0 erreur JS, demandes toutes conformes | null |
| ✅ | scénario | données gardées abîmées (sans mer) : à la fin, classement de main et bandeau provisoire parti | {"bandeau":null,"haut":null,"premier":"Embouchure du Petit Rhône 73"} |
| ✅ | scénario | données gardées abîmées (sans mer) : 0 erreur JS, demandes toutes conformes | null |
| ✅ | scénario | données gardées abîmées (null) : à la fin, classement de main et bandeau provisoire parti | {"bandeau":null,"haut":null,"premier":"Embouchure du Petit Rhône 73"} |
| ✅ | scénario | données gardées abîmées (null) : 0 erreur JS, demandes toutes conformes | null |
| ✅ | scénario | débits lents (9 s) : bandeau provisoire présent, puis disparu quand ils arrivent | présent à 1.9 s, parti à 9.3 s ; Classement provisoire : il peut encore changer. En route : débits des fleuves (en attendant, la pluie sert d'estimation, moins sûre : une crue peut tout changer). |
| ✅ | scénario | débits lents : à la fin, classement de main et bandeau provisoire parti | {"bandeau":null,"haut":null,"premier":"Embouchure du Petit Rhône 73"} |
| ✅ | scénario | débits lents : 0 erreur JS, demandes toutes conformes | null |
| ✅ | scénario | débits muets : après l'abandon (15 s), le bandeau reste et nomme les fleuves | Classement provisoire : il peut encore changer. Débit pas reçu : Rhône, Vidourle, Lez, Hérault, Orb (estimé d'après la pluie, moins sûr : une crue peut être mal vue). Nouvel essai automatique, ou touche « Mettre à jour » pour réessayer. |
| ✅ | scénario | débits muets : 0 erreur JS, demandes toutes conformes | null |
| ✅ | scénario | débit habituel du Rhône manquant : dit dans le bandeau | Classement provisoire : il peut encore changer. Débit habituel pas reçu : Rhône (impossible de dire si le fleuve est haut). Nouvel essai automatique, ou touche « Mettre à jour » pour réessayer. |
| ✅ | scénario | débit habituel manquant : 0 erreur JS, demandes toutes conformes | null |
| ✅ | scénario | tout muet sauf la météo : la liste s'affiche, l'écran répond | 1.8 s ; Classement provisoire : il peut encore changer. En route : débits des fleuves (en attendant, la pluie sert d'estimation, moins sûre : une crue peut tout changer), houle des bouées, vent au poste, temps de route. Prévision de mer en route, houle inconnue : la mer n'est pas comptée, la note es |
| ✅ | scénario | tout muet sauf la météo : changer d'espèce recalcule | null |
| ✅ | scénario | tout muet sauf la météo : 0 erreur JS, demandes toutes conformes | null |
| ✅ | scénario | aucune météo (réseau coupé côté météo), rien de gardé : message clair, pas de liste vide trompeuse | {"bandeau":"Pas de réseau (ou réseau trop faible). Nouvel essai automatique dès qu'il revient.","reco":"Pas de données météo. L'appli réessaie seule quand le réseau revient (ou touche « Mettre à jour »)."} |
| ✅ | scénario | météo revenue : à la fin, classement de main et bandeau provisoire parti | {"bandeau":null,"haut":null,"premier":"Embouchure du Petit Rhône 73"} |
| ✅ | scénario | météo muette : 0 erreur JS, demandes toutes conformes | null |
| ✅ | scénario | « Meilleur choix » visible sans défiler (412×915) | {"main_px":830,"branche_px":203,"boutons_px":588,"barre_px":858} |
| ✅ | scénario | ex aequo du 1er (3 points ou moins) signalés dans « Meilleur choix » | {"tete":["1:73","6:72","7:71","8:71","9:71","5:70"],"reco":"Ton heure de départ (06:00) est déjà passée aujourd'hui : touche « Je pars maintenant » ou choisis un autre jour. MEILLEUR CHOIX 73 Embouchure du Petit Rhône Saintes-Maries-de-la-Mer · 85 min de route · en pêche de 07 h 25 à 08 h 35 Meilleu |
| ✅ | scénario | ex aequo visibles dans la liste | ["Ex aequo : 6 postes de 73 à 70 (la note ne les départage pas) 73 Embouchure du P","Ex aequo : 4 postes de 63 à 62 (la note ne les départage pas) 63 Digues du port ","Ex aequo : 4 postes de 59 à 56 (la note ne les départage pas) 59 Les Trois Digue"] |
| ✅ | scénario | points hors classement (18, 19, 20, 28, 29) sans note dans la liste | [{"id":20,"note":null,"txt":"hors classement Ponant C – arrivée du Vidourle Le Grau-du-Roi · 61 min · 2 h de pêche"},{"id":28,"note":null,"txt":"hors classement Pointe Courte (canal de Sète, étang de Thau) Sète · 83 min · 1.2 h de pêch"},{"id":18,"note":null,"txt":"hors classement Ponant A – chenal, |
| ✅ | scénario | fiche du poste 18 : aucune note affichée | {"pills":[],"sur100":[]} |
| ✅ | scénario | fiche du poste 19 : aucune note affichée | {"pills":[],"sur100":[]} |
| ✅ | scénario | fiche du poste 20 : aucune note affichée | {"pills":[],"sur100":[]} |
| ✅ | scénario | fiche du poste 28 : aucune note affichée | {"pills":[],"sur100":[]} |
| ✅ | scénario | fiche du poste 29 : aucune note affichée | {"pills":[],"sur100":[]} |
| ✅ | scénario | fiche d'un poste classé : la note est toujours là | ["70","73"] |
| ✅ | scénario | carte : un marqueur par poste (29) | 29 |
| ✅ | scénario | aucune requête vers unpkg, Google ou un domaine inconnu | null |
| ✅ | scénario | aucun fichier local manquant (404) | null |
| ✅ | scénario | polices : chargées depuis le dépôt, affichage non bloqué (font-display) | {"jour":"\"Space Grotesk\", system-ui, sans-serif","chargees":["IBM Plex Sans 400","IBM Plex Sans 600","IBM Plex Sans 700","Space Grotesk 400","Space Grotesk 600","Space Grotesk 700"],"swap":true} |
| ✅ | scénario | affichage : 0 erreur JS, demandes toutes conformes | null |
| ✅ | scénario | réglages changés par le formulaire (3 combinaisons) : même liste que main | 3/3 |
| ✅ | scénario | réglages : 0 erreur JS, demandes toutes conformes | null |
| ✅ | interdit | 1er du classement (poste 1) interdit (15 déc. → 10 janv.) : plus conseillé, sans note, « interdit » écrit | {"nouveau_1er":"Jetées du chenal du Grau-du-Roi"} |
| ✅ | interdit | les autres postes gardent exactement leur ordre et leur note | null |
| ✅ | interdit | « Quand partir ? » ne propose pas le poste interdit | null |
| ✅ | interdit | fiche : règle, période, source cliquable et date de lecture | Embouchure du Petit Rhône interdit  Saintes-Maries-de-la-Mer · 85 min de route · embouchure  Pêche interdite pendant ta fenêtre EXEMPLE FABRIQUÉ, pas une vraie règle du 15 décembre au 10 janvier, chaque année, toute la journée. Source : https://exemple.test/arrete · texte lu le 24 décembre 2026 D'au |
| ✅ | scénario | interdit : 0 erreur JS, demandes toutes conformes | null |
| ✅ | interdit | fenêtre de 6 h à 14 h, interdit de 9 h à 19 h : seules les heures permises comptent, durée réduite | {"h":[7,8],"feasible":true,"best":8,"fishMin":95,"drive":85,"attendu":95} |
| ✅ | scénario | interdit : 0 erreur JS, demandes toutes conformes | null |
| ✅ | interdit | règle hors période : classement inchangé, règle rappelée dans la fiche | null |
| ✅ | scénario | interdit : 0 erreur JS, demandes toutes conformes | null |
| ✅ | interdit | règle sans source ou illisible : ignorée, classement identique à main | null |
| ✅ | scénario | interdit : 0 erreur JS, demandes toutes conformes | null |
| ✅ | interdit | texte d'une règle affiché tel quel, jamais exécuté | null |
| ✅ | scénario | interdit : 0 erreur JS, demandes toutes conformes | null |
| ✅ | interdit | tous les postes interdits : aucun conseillé, l'appli dit pourquoi | Pêche interdite à ces heures sur les 18 postes que tu as le temps de rejoindre : change d'heure ou de jour. Pour les autres postes, la route prend trop de temps. |
| ✅ | scénario | interdit : 0 erreur JS, demandes toutes conformes | null |
| ✅ | carnet | un bouton → un fichier JSON lisible, avec toutes les sorties et les relevés, même sans réseau | {"nom":"carnet-peche-2026-12-24.json","cles":["format","version","exporte","carnet","releves"]} |
| ✅ | carnet | bouton assez grand pour le pouce (≥ 44 px) | {"h":44,"l":226} |
| ✅ | scénario | export : 0 erreur JS, demandes toutes conformes | null |
| ✅ | carnet | téléphone vidé avant l'import | null |
| ✅ | carnet | import du fichier : mêmes sorties, mêmes relevés | {"sorties":23,"releves":1,"message":"Import : 23 sortie(s) et 1 relevé(s) ajoutée(s)"} |
| ✅ | carnet | import : mêmes facteurs « Carnet » qu'avant l'effacement (29 postes × 2) | null |
| ✅ | carnet | même fichier importé 2 fois : pas de doublon | null |
| ✅ | carnet | après rechargement : toujours là | null |
| ✅ | scénario | import : 0 erreur JS, demandes toutes conformes | null |
| ✅ | carnet | fichier illisible (texte) : refusé, carnet intact | Texte illisible : rien n'a été changé |
| ✅ | carnet | fichier illisible (nombre) : refusé, carnet intact | Ce n'est pas un carnet de pêche : rien n'a été changé |
| ✅ | carnet | fichier illisible (null) : refusé, carnet intact | Ce n'est pas un carnet de pêche : rien n'a été changé |
| ✅ | carnet | fichier illisible (objet vide) : refusé, carnet intact | Ce n'est pas un carnet de pêche : rien n'a été changé |
| ✅ | carnet | fichier illisible (tableau de n'importe quoi) : refusé, carnet intact | Import : 0 sortie(s) ajoutée(s), 5 illisible(s) ignorée(s) |
| ✅ | carnet | fichier illisible (vide) : refusé, carnet intact | Texte illisible : rien n'a été changé |
| ✅ | carnet | fichier illisible (autre JSON) : refusé, carnet intact | Ce n'est pas un carnet de pêche : rien n'a été changé |
| ✅ | carnet | ancien format (texte collé, « Copier le carnet ») : toujours accepté | Import : 23 sortie(s) ajoutée(s) |
| ✅ | scénario | fichiers illisibles : 0 erreur JS, demandes toutes conformes | null |
| ✅ | carnet | import piégé (HTML dans tous les champs) : rien d'exécuté ni d'injecté, l'appli marche encore | {"pirate":null,"img":0,"script":0,"n":1,"attr":0,"liste":29} |
| ✅ | scénario | import piégé : 0 erreur JS, demandes toutes conformes | null |
| ✅ | carnet | import piégé : l'appli redémarre normalement | null |
| ✅ | carnet | carnet vide : pas de plantage à l'export | pas de fichier ; Carnet vide : rien à enregistrer |
| ✅ | hors réseau | service worker installé, cache carte-peche-v33 | {"caches":["carte-peche-v33","carte-peche-tuiles"],"controle":true} |
| ✅ | hors réseau | sans réseau, 1 min après : la liste s'affiche avec le même classement | 0.2 s ; bandeau : Pas de réseau. J'affiche les prévisions reçues le jeu. 24 déc. à 18 h 50. Nouvel essai automatique dès qu'il revient. |
| ✅ | hors réseau | sans réseau : l'appli le dit | {"bandeau":"Pas de réseau. J'affiche les prévisions reçues le jeu. 24 déc. à 18 h 50. Nouvel essai automatique dès qu'il revient.","provisoire":null} |
| ✅ | hors réseau | sans réseau : carte Leaflet, sa feuille de style et les polices sont là | {"carte":true,"zoom":true,"police":6} |
| ✅ | scénario | sans réseau : 0 erreur JS, demandes toutes conformes | null |
| ✅ | hors réseau | sans réseau, 6 h après : liste affichée, bandeau daté, une seule explication à l'écran | {"bandeau":"Pas de réseau (ou réseau trop faible). Nouvel essai automatique dès qu'il revient. J'affiche les prévisions reçues le jeu. 24 déc. à 18 h 50.","provisoire":null} |
| ✅ | hors réseau | retour du réseau : bandeau parti et classement à jour, sans toucher | 3.0 s ; bandeau null ; provisoire null |
| ✅ | scénario | retour du réseau : 0 erreur JS, demandes toutes conformes | null |
| ✅ | hors réseau | montée de version main → branche : nouveau cache, ancien effacé | {"avant":["carte-peche-v32","carte-peche-tuiles","carte-peche-photos"],"apres":["carte-peche-tuiles","carte-peche-photos","carte-peche-v33"]} |
| ✅ | hors réseau | montée de version : carnet gardé | null |
| ✅ | hors réseau | montée de version puis sans réseau : l'appli s'ouvre avec la liste | {"n":29,"bandeau":"Pas de réseau. J'affiche les prévisions reçues le jeu. 24 déc. à 18 h 50. Nouvel essai automatique dès qu'il revient."} |
| ✅ | scénario | montée de version : 0 erreur JS, demandes toutes conformes | null |
| ✅ | hors réseau | retour de la branche à main : main relit les données gardées, même classement | null |
| ✅ | non-régression | A1 météo gardée < 45 min + débits muets : liste en moins de 3 s | 1.7 s |
| ✅ | non-régression | A1 météo gardée < 45 min + débits muets : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | A2 ancienne page gardée + nouveau code (v32 → branche) : index lent (8 s) : jamais d'écran vide plus de 2,5 s | au pire 26 ms ; message : Mise à jour de l'appli en cours, elle va se rouvrir toute seule… |
| ✅ | non-régression | A2 ancienne page gardée + nouveau code (v32 → branche) : index lent (8 s) : pas de rechargement en boucle | 2 ouverture(s) de page |
| ✅ | non-régression | A2 ancienne page gardée + nouveau code (v32 → branche) : index lent (8 s) : la liste finit par s'afficher | liste 18.2 s ; Mise à jour de l'appli en cours, elle va se rouvrir toute seule… |
| ✅ | non-régression | A2 ancienne page gardée + nouveau code (v32 → branche) : index lent (8 s) : 0 erreur JS | [] |
| ✅ | non-régression | A2 ancienne page gardée + nouveau code (v32 → branche) : index jamais reçu : jamais d'écran vide plus de 2,5 s | au pire 24 ms ; message : Mise à jour de l'appli incomplète : ferme-la et rouvre-la avec du réseau. Recharger |
| ✅ | non-régression | A2 ancienne page gardée + nouveau code (v32 → branche) : index jamais reçu : pas de rechargement en boucle | 1 ouverture(s) de page |
| ✅ | non-régression | A2 ancienne page gardée + nouveau code (v32 → branche) : index jamais reçu : liste ou message clair avec quoi faire | liste jamais ; Mise à jour de l'appli incomplète : ferme-la et rouvre-la avec du réseau. Recharger |
| ✅ | non-régression | A2 ancienne page gardée + nouveau code (v32 → branche) : ancien index resservi par le serveur (cache) : jamais d'écran vide plus de 2,5 s | au pire 24 ms ; message : Mise à jour de l'appli incomplète : ferme-la et rouvre-la avec du réseau. Recharger |
| ✅ | non-régression | A2 ancienne page gardée + nouveau code (v32 → branche) : ancien index resservi par le serveur (cache) : pas de rechargement en boucle | 2 ouverture(s) de page |
| ✅ | non-régression | A2 ancienne page gardée + nouveau code (v32 → branche) : ancien index resservi par le serveur (cache) : liste ou message clair avec quoi faire | liste jamais ; Mise à jour de l'appli incomplète : ferme-la et rouvre-la avec du réseau. Recharger |
| ✅ | non-régression | A2 ancienne page gardée + nouveau code (v32 → branche) : nouvelle page jamais servie à l'ouverture : jamais d'écran vide plus de 2,5 s | au pire 20 ms ; message : Mise à jour de l'appli incomplète : ferme-la et rouvre-la avec du réseau. Recharger |
| ✅ | non-régression | A2 ancienne page gardée + nouveau code (v32 → branche) : nouvelle page jamais servie à l'ouverture : pas de rechargement en boucle | 2 ouverture(s) de page |
| ✅ | non-régression | A2 ancienne page gardée + nouveau code (v32 → branche) : nouvelle page jamais servie à l'ouverture : liste ou message clair avec quoi faire | liste jamais ; Mise à jour de l'appli incomplète : ferme-la et rouvre-la avec du réseau. Recharger |
| ✅ | non-régression | A3 coupure brève pendant que la mer tarde : réseau revenu avant la mer : la coupure est dite | Pas de réseau. J'affiche les prévisions reçues le jeu. 24 déc. à 18 h 50. Nouvel essai automatique dès qu'il revient. |
| ✅ | non-régression | A3 coupure brève pendant que la mer tarde : réseau revenu avant la mer : « Pas de réseau » effacé une fois tout reçu | bandeau null ; provisoire null |
| ✅ | non-régression | A3 coupure brève pendant que la mer tarde : réseau revenu avant la mer : classement final de main | null |
| ✅ | non-régression | A3 coupure brève pendant que la mer tarde : réseau revenu avant la mer : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | A3 coupure brève pendant que la mer tarde : mer reçue pendant la coupure : la coupure est dite | Pas de réseau. J'affiche les prévisions reçues le jeu. 24 déc. à 18 h 50. Nouvel essai automatique dès qu'il revient. |
| ✅ | non-régression | A3 coupure brève pendant que la mer tarde : mer reçue pendant la coupure : « Pas de réseau » effacé une fois tout reçu | bandeau null ; provisoire null |
| ✅ | non-régression | A3 coupure brève pendant que la mer tarde : mer reçue pendant la coupure : classement final de main | null |
| ✅ | non-régression | A3 coupure brève pendant que la mer tarde : mer reçue pendant la coupure : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | B1 mer reçue mais vide (valeurs null) : mer toute vide : bandeau provisoire qui parle de la mer | Classement provisoire : il peut encore changer. Prévision de mer pas reçue : en attendant, houle mesurée aux bouées (Espiguette 0,5 m le jeu. 24 déc. à 17 h 30), supposée constante. Nouvel essai automatique, ou touche « Mettre à jour » pour réessayer. |
| ✅ | non-régression | B1 mer reçue mais vide (valeurs null) : … et la houle des bouées compte en attendant | null |
| ✅ | non-régression | B1 mer reçue mais vide (valeurs null) : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | B1 mer reçue mais vide (valeurs null) : mer coupée au-delà de 30 h, sortie dans 3 jours : bandeau | Classement provisoire : il manque une donnée. Houle inconnue à cette heure : la mer n'y est pas comptée, la note est trop haute et le danger de la mer n'est pas évalué. Touche « Mettre à jour » pour réessayer. |
| ✅ | non-régression | B1 mer reçue mais vide (valeurs null) : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | B2 points hors classement : aucune note dans le carnet ni dans le ticket : témoin, poste 5 : les notes sont bien dans le carnet et dans le ticket | 2026-12-24 18:00 · Digue de l'Espiguette (extérieur Port Camargue) bredouille · Vent 12 km/h NO, mer peu agitée qui retombe, crépuscule · note prévue : loup 73, |
| ✅ | non-régression | B2 points hors classement : aucune note dans le carnet ni dans le ticket : poste 18 : pas de note dans le carnet | null |
| ✅ | non-régression | B2 points hors classement : aucune note dans le carnet ni dans le ticket : poste 18 : pas de note dans l'adresse du ticket | null |
| ✅ | non-régression | B2 points hors classement : aucune note dans le carnet ni dans le ticket : poste 19 : pas de note dans le carnet | null |
| ✅ | non-régression | B2 points hors classement : aucune note dans le carnet ni dans le ticket : poste 19 : pas de note dans l'adresse du ticket | null |
| ✅ | non-régression | B2 points hors classement : aucune note dans le carnet ni dans le ticket : poste 20 : pas de note dans le carnet | null |
| ✅ | non-régression | B2 points hors classement : aucune note dans le carnet ni dans le ticket : poste 20 : pas de note dans l'adresse du ticket | null |
| ✅ | non-régression | B2 points hors classement : aucune note dans le carnet ni dans le ticket : poste 28 : pas de note dans le carnet | null |
| ✅ | non-régression | B2 points hors classement : aucune note dans le carnet ni dans le ticket : poste 28 : pas de note dans l'adresse du ticket | null |
| ✅ | non-régression | B2 points hors classement : aucune note dans le carnet ni dans le ticket : poste 29 : pas de note dans le carnet | null |
| ✅ | non-régression | B2 points hors classement : aucune note dans le carnet ni dans le ticket : poste 29 : pas de note dans l'adresse du ticket | null |
| ✅ | non-régression | B2 points hors classement : aucune note dans le carnet ni dans le ticket : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | B3 débits trop vieux : station du Rhône figée depuis 40 h : dite dans le bandeau | Classement provisoire : il manque une donnée. Débit trop ancien, plus de 36 h : Rhône (estimé d'après la pluie, moins sûr : une crue peut être mal vue). Touche « Mettre à jour » pour réessayer. |
| ✅ | non-régression | B3 débits trop vieux : … et pas comptée « 5/5 » en bas de page | Météo du jeu. 24 déc. à 18 h 50 · Météo-France jusqu'au lun. 28 déc. 19 h, puis ECMWF · débits : 4/5 fleuves (trop ancien : Rhône) · routes : OSRM depuis Poulx |
| ✅ | non-régression | B3 débits trop vieux : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | B3 débits trop vieux : débits gardés depuis 72 h, plus de réponse : dits dans le bandeau | Classement provisoire : il peut encore changer. Débit trop ancien, plus de 36 h : Rhône, Vidourle, Lez, Hérault, Orb (estimé d'après la pluie, moins sûr : une crue peut être mal vue). Nouvel essai automatique, ou touche « Mettre à jour » pour réessayer. |
| ✅ | non-régression | B3 débits trop vieux : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | B4 débits en panne puis rétablis : panne dite | Classement provisoire : il peut encore changer. Débit pas reçu : Rhône, Vidourle, Lez, Hérault, Orb (estimé d'après la pluie, moins sûr : une crue peut être mal vue). Nouvel essai automatique, ou touche « Mettre à jour » pour réessayer. |
| ✅ | non-régression | B4 débits en panne puis rétablis : débits revenus seuls, sans toucher | 7.0 s |
| ✅ | non-régression | B4 débits en panne puis rétablis : classement final de main | null |
| ✅ | non-régression | B4 débits en panne puis rétablis : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | B5 mémoire du téléphone pleine : écriture impossible : l'appli le dit, pas de fausse confirmation | Pas gardé : mémoire du téléphone pleine. Enregistre tout de suite le carnet dans un fichier (onglet Carnet). ; Mémoire du téléphone pleine : les derniers ajouts seront perdus à la fermeture. Enregistre le carnet dans un fichier maintenant. Dernier fichier : jamais. 1 sortie(s) pas encore dans un fic |
| ✅ | non-régression | B5 mémoire du téléphone pleine : la sortie non gardée part quand même dans le fichier | null |
| ✅ | non-régression | B5 mémoire du téléphone pleine : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | B5 mémoire du téléphone pleine : mémoire vraiment remplie : la sortie est gardée quand même (prévisions effacées à sa place), et retrouvée après rechargement | Sortie enregistrée ; 1 sortie(s) |
| ✅ | non-régression | B5 mémoire du téléphone pleine : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | B6 houle.json absent : dit dans la ligne du bas | Météo du jeu. 24 déc. à 18 h 50 · Météo-France jusqu'au lun. 28 déc. 19 h, puis ECMWF · débits : 5/5 fleuves · routes : OSRM depuis Poulx · bouées pas reçues |
| ✅ | non-régression | B6 houle.json absent : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | B7 départ changé pendant le calcul des routes : ancienne réponse arrivée après la nouvelle : temps de route du nouveau départ | {"poste5":41} |
| ✅ | non-régression | B7 départ changé pendant le calcul des routes : … départ dit en bas de page, bandeau parti | , puis ECMWF · débits : 5/5 fleuves · routes : OSRM depuis ma position ; null |
| ✅ | non-régression | B7 départ changé pendant le calcul des routes : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | B7 départ changé pendant le calcul des routes : nouvelle réponse lente : temps de route du nouveau départ | {"poste5":41} |
| ✅ | non-régression | B7 départ changé pendant le calcul des routes : … départ dit en bas de page, bandeau parti | , puis ECMWF · débits : 5/5 fleuves · routes : OSRM depuis ma position ; null |
| ✅ | non-régression | B7 départ changé pendant le calcul des routes : … pendant l'attente, le bandeau dit que les routes manquent | Classement provisoire : il peut encore changer. En route : temps de route. |
| ✅ | non-régression | B7 départ changé pendant le calcul des routes : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | B7 départ changé pendant le calcul des routes : ancienne réponse arrivée pendant qu'on attend la nouvelle : temps de route du nouveau départ | {"poste5":41} |
| ✅ | non-régression | B7 départ changé pendant le calcul des routes : … départ dit en bas de page, bandeau parti | , puis ECMWF · débits : 5/5 fleuves · routes : OSRM depuis ma position ; null |
| ✅ | non-régression | B7 départ changé pendant le calcul des routes : … pendant l'attente, le bandeau dit que les routes manquent | Classement provisoire : il peut encore changer. En route : temps de route. |
| ✅ | non-régression | B7 départ changé pendant le calcul des routes : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | B8 interdictions à la minute près (400 fenêtres au hasard) : minutes de pêche permises = compte fait minute par minute | 169 fenêtres touchées, 189 arrivées après la demie |
| ✅ | non-régression | B8 interdictions à la minute près (400 fenêtres au hasard) : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | TI tous les postes interdits : l'appli dit d'abord que c'est interdit, pas que la route est trop longue | Pêche interdite à ces heures sur les 18 postes que tu as le temps de rejoindre : change d'heure ou de jour. Pour les autres postes, la route prend trop de temps. |
| ✅ | non-régression | TI tous les postes interdits : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | F404 fichiers du site en erreur après une ouverture normale : 404 et 503 du serveur : la copie gardée sert (liste, carte, style) | 0.2 s |
| ✅ | non-régression | F404 fichiers du site en erreur après une ouverture normale : 0 erreur JS | [] |
| ✅ | non-régression | RR règles rappelées sous le « Meilleur choix » : Carnon (11) en tête : règle visible | {"id":11,"premier":true,"attendu":true,"vu":true,"texte":true} |
| ✅ | non-régression | RR règles rappelées sous le « Meilleur choix » : 24 postes mis en tête un par un : règle présente quand la fiche en a une, absente sinon, texte entier | 16 avec règle |
| ✅ | non-régression | RR règles rappelées sous le « Meilleur choix » : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | R1 page rechargée pendant le téléchargement : rechargée après 120 ms : les 5 fleuves arrivent et le classement est celui de main | 0.6 s ; 5/5 fleuves ; Embouchure du Petit Rhône |
| ✅ | non-régression | R1 page rechargée pendant le téléchargement : rechargée après 200 ms : les 5 fleuves arrivent et le classement est celui de main | 0.6 s ; 5/5 fleuves ; Embouchure du Petit Rhône |
| ✅ | non-régression | R1 page rechargée pendant le téléchargement : rechargée après 280 ms : les 5 fleuves arrivent et le classement est celui de main | 0.6 s ; 5/5 fleuves ; Embouchure du Petit Rhône |
| ✅ | non-régression | R1 page rechargée pendant le téléchargement : rechargée après 360 ms : les 5 fleuves arrivent et le classement est celui de main | 0.6 s ; 5/5 fleuves ; Embouchure du Petit Rhône |
| ✅ | non-régression | R1 page rechargée pendant le téléchargement : rechargée après 700 ms : les 5 fleuves arrivent et le classement est celui de main | 0.2 s ; 5/5 fleuves ; Embouchure du Petit Rhône |
| ✅ | non-régression | V1 vieille réponse arrivée après une plus récente : meteo_modeles : « Mettre à jour » prend la réponse récente, la vieille ne l'écrase pas à l'écran | 0.2 s |
| ✅ | non-régression | V1 vieille réponse arrivée après une plus récente : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | V1 vieille réponse arrivée après une plus récente : mer : « Mettre à jour » prend la réponse récente, la vieille ne l'écrase pas à l'écran | 0.2 s |
| ✅ | non-régression | V1 vieille réponse arrivée après une plus récente : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | C1 sortie notée sans prévision de mer : mer arrivée : note et conditions recalculées, et rangées dans le téléphone | {"f":1,"n":5,"c":[["",51,0.66],["",50,0.75],["",50,0.67],["",72,0.6],["",72,0.57]],"range":["","","","",""],"juste":[51,50,50,72,72]} |
| ✅ | non-régression | C1 sortie notée sans prévision de mer : sortie trop ancienne pour être recalculée : sa fausse note ne compte pas | {"note_fausse_marquee":0.833333,"sans_note":0.833333,"note_prise_au_serieux":0.738636} |
| ✅ | non-régression | C2 appli restée ouverte 33 h : au retour : date des prévisions dite, « provisoire », et météo redemandée | {"avant":1,"apres":2,"bandeau":"Prévisions reçues le jeu. 24 déc. à 18 h 50 : mise à jour en cours…","reco":"MEILLEUR CHOIX (PROVISOIRE) 71 Embouchure du Petit Rhône Sai"} |
| ✅ | non-régression | C2 appli restée ouverte 33 h : puis le bandeau du haut part et la date est celle du moment | Météo du sam. 26 déc. à 03 h 50 · Météo-France jusqu'au lun. |
| ✅ | non-régression | C2 appli restée ouverte 33 h : liste des jours refaite | samedi 26 → lundi 28 |
| ✅ | non-régression | C2 appli restée ouverte 33 h : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | C3 extrait de la règle : poste 3 : la phrase qui interdit est visible sans rien ouvrir | ⚠ Règles à lire avant d'y aller : … Pêche depuis les plages du Grau-du-Roi interdite du 15 juin au 15 septembre de 9 h à 20 h (règle du poste 4, à confirmer ici)… lire tout |
| ✅ | non-régression | C3 extrait de la règle : poste 6 : la phrase qui interdit est visible sans rien ouvrir | ⚠ Règles à lire avant d'y aller : … pas de pêche au plomb sauf sur les épis côté mer (interdite de 9 h à 20 h du 15 juin au 15 septembre) … leurre interdit dans le port, confirmé par Nico [N]… lire tout |
| ✅ | non-régression | C3 extrait de la règle : poste 9 : la phrase qui interdit est visible sans rien ouvrir | ⚠ Règles à lire avant d'y aller : … Plages de La Grande-Motte : aucune restriction du 1er novembre au 30 avril… lire tout |
| ✅ | non-régression | C3 extrait de la règle : poste 11 : la phrase qui interdit est visible sans rien ouvrir | ⚠ Règles à lire avant d'y aller : … Pêche interdite depuis les ouvrages du port et de l'avant-port, digue comprise très probablement (règlement de police du port de Carnon, art. 33, avis du conseil portuaire de février 2026) [S]… lire tout |
| ✅ | non-régression | C3 extrait de la règle : poste 12 : la phrase qui interdit est visible sans rien ouvrir | ⚠ Règles à lire avant d'y aller : Plage des Épis : restriction horaire en saison seulement. [S] Rester hors du port de plaisance. |
| ✅ | non-régression | C3 extrait de la règle : poste 16 : la phrase qui interdit est visible sans rien ouvrir | ⚠ Règles à lire avant d'y aller : … Zone du port de Frontignan interdite au public, pêche à la ligne interdite (règlement de la zone d'activités portuaires, port de Sète-Frontignan, 2023) [S]… lire tout |
| ✅ | non-régression | C3 extrait de la règle : poste 27 : la phrase qui interdit est visible sans rien ouvrir | ⚠ Règles à lire avant d'y aller : … pêche interdite depuis les jetées, enrochements et épis … plages de Sérignan : aucune restriction (réponse de la mairie, 18 juil. 2023) [S]… lire tout |
| ✅ | non-régression | C3 extrait de la règle : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | C4 règles signalées dans la liste et les ex aequo : 60 sorties : « ⚠ règles » là où la fiche en a, et nulle part ailleurs | 84 ex aequo signalés |
| ✅ | non-régression | C4 règles signalées dans la liste et les ex aequo : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | C6 Hub'Eau en panne et coups d'œil répétés : 8 retours en 16 min : 5 essais au plus, puis pause de 10 min | 4 essais |
| ✅ | non-régression | C6 Hub'Eau en panne et coups d'œil répétés : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | C7 bandeau du haut la nuit : contraste d'au moins 4,5 de jour et de nuit | [7.6,8.7] |
| ✅ | non-régression | C7 bandeau du haut la nuit : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | C8 prévisions gardées de 8 jours, sans réseau : l'appli dit que les prévisions sont trop anciennes | {"reco":"Prévisions trop anciennes (reçues le jeu. 24 déc. à 18 h 50) : elles ne vont pas jusqu'à ton heure de départ. Il faut du réseau pour choisir.","bandeau":"Pas de réseau (ou réseau trop faible). Nouvel essai automatique dès qu'il revient. J'affiche les prévisions reçues le jeu. 24 déc. à 18 h |
| ✅ | non-régression | C8 prévisions gardées de 8 jours, sans réseau : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | C9 mémoire pleine, carnet enregistré en fichier : « Dernier fichier » donne l'heure, pas « jamais » | Dernier fichier : le jeu. 24 déc. à 18 h 50. Tout y est. |
| ✅ | non-régression | C9 mémoire pleine, carnet enregistré en fichier : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | C10 réseau coupé, météo de 2 h : « Meilleur choix (provisoire) » tout de suite | Ton heure de départ (06:00) est déjà passée aujour |
| ✅ | non-régression | C10 réseau coupé, météo de 2 h : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | D1 appli ouverte à deux endroits : 1re fenêtre endormie : mer revenue dans la 1re fenêtre : les sorties notées dans la 2e restent, note recalculée | {"l1":"S1,S2,S3","prov":0} |
| ✅ | non-régression | D1 appli ouverte à deux endroits : 1re fenêtre endormie : ajout puis suppression dans la 1re : rien d'autre ne bouge | S2,S3,S4,S5,S6 |
| ✅ | non-régression | D1 appli ouverte à deux endroits : 1re fenêtre endormie : relevés notés tour à tour dans les deux, puis un annulé : aucun perdu | {"r4":4,"r3":3} |
| ✅ | non-régression | D1 appli ouverte à deux endroits : 1re fenêtre endormie : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | D1 appli ouverte à deux endroits : deux fenêtres actives : mer revenue dans la 1re fenêtre : les sorties notées dans la 2e restent, note recalculée | {"l1":"S1,S2,S3","prov":0} |
| ✅ | non-régression | D1 appli ouverte à deux endroits : deux fenêtres actives : ajout puis suppression dans la 1re : rien d'autre ne bouge | S2,S3,S4,S5,S6 |
| ✅ | non-régression | D1 appli ouverte à deux endroits : deux fenêtres actives : relevés notés tour à tour dans les deux, puis un annulé : aucun perdu | {"r4":4,"r3":3} |
| ✅ | non-régression | D1 appli ouverte à deux endroits : deux fenêtres actives : la 1re montre aussi les sorties de la 2e | 3 |
| ✅ | non-régression | D1 appli ouverte à deux endroits : deux fenêtres actives : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : mer, une zone sans heures : c'est dit | {"n":29,"prov":"Classement provisoire : il peut encore changer. Prévision de mer pas reçue : en attendant, houle mesurée aux bouées (Espiguette 0,5 m le jeu. 24 déc. à 17 h 30), supposée constante. Nouvel essai automatique, ou touche « Mettre à jour » pour réessayer.","bandeau":null,"reco":"Ton heur |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : mer, une zone sans heures : service réparé : tout revient seul, classement de main | 7.3 s |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : mer, une zone sans heures : rechargée : liste là | 0.2 s |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : mer, une zone sans heures : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : mer, une zone vide : c'est dit | {"n":29,"prov":"Classement provisoire : il peut encore changer. Prévision de mer pas reçue : en attendant, houle mesurée aux bouées (Espiguette 0,5 m le jeu. 24 déc. à 17 h 30), supposée constante. Nouvel essai automatique, ou touche « Mettre à jour » pour réessayer.","bandeau":null,"reco":"Ton heur |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : mer, une zone vide : service réparé : tout revient seul, classement de main | 7.3 s |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : mer, une zone vide : rechargée : liste là | 0.2 s |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : mer, une zone vide : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : mer, 2 zones sur 5 : c'est dit | {"n":29,"prov":"Classement provisoire : il peut encore changer. Prévision de mer pas reçue : en attendant, houle mesurée aux bouées (Espiguette 0,5 m le jeu. 24 déc. à 17 h 30), supposée constante. Nouvel essai automatique, ou touche « Mettre à jour » pour réessayer.","bandeau":null,"reco":"Ton heur |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : mer, 2 zones sur 5 : service réparé : tout revient seul, classement de main | 7.3 s |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : mer, 2 zones sur 5 : rechargée : liste là | 0.2 s |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : mer, 2 zones sur 5 : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : météo, une zone sans heures : c'est dit | {"n":0,"prov":null,"bandeau":"Météo indisponible (réponse incomplète).","reco":"Pas de données météo. L'appli réessaie seule quand"} |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : météo, une zone sans heures : service réparé : tout revient seul, classement de main | 7.3 s |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : météo, une zone sans heures : rechargée : liste là | 0.2 s |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : météo, une zone sans heures : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : météo, liste vide : c'est dit | {"n":0,"prov":null,"bandeau":"Météo indisponible (réponse incomplète).","reco":"Pas de données météo. L'appli réessaie seule quand"} |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : météo, liste vide : service réparé : tout revient seul, classement de main | 7.3 s |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : météo, liste vide : rechargée : liste là | 0.2 s |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : météo, liste vide : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : météo, valeurs vides : c'est dit | {"n":0,"prov":null,"bandeau":"Météo indisponible (réponse incomplète).","reco":"Pas de données météo. L'appli réessaie seule quand"} |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : météo, valeurs vides : service réparé : tout revient seul, classement de main | 7.3 s |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : météo, valeurs vides : rechargée : liste là | 0.2 s |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : météo, valeurs vides : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : météo, heures d'il y a 10 jours : c'est dit | {"n":0,"prov":null,"bandeau":"Météo indisponible (réponse incomplète).","reco":"Pas de données météo. L'appli réessaie seule quand"} |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : météo, heures d'il y a 10 jours : service réparé : tout revient seul, classement de main | 7.3 s |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : météo, heures d'il y a 10 jours : rechargée : liste là | 0.2 s |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : météo, heures d'il y a 10 jours : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : météo, rien pour les 24 h à venir : c'est dit | {"n":0,"prov":null,"bandeau":"Météo indisponible (réponse incomplète).","reco":"Pas de données météo. L'appli réessaie seule quand"} |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : météo, rien pour les 24 h à venir : service réparé : tout revient seul, classement de main | 7.3 s |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : météo, rien pour les 24 h à venir : rechargée : liste là | 0.2 s |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : météo, rien pour les 24 h à venir : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : météo, heures absentes : c'est dit | {"n":0,"prov":null,"bandeau":"Météo indisponible (réponse incomplète).","reco":"Pas de données météo. L'appli réessaie seule quand"} |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : météo, heures absentes : service réparé : tout revient seul, classement de main | 7.3 s |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : météo, heures absentes : rechargée : liste là | 0.2 s |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : météo, heures absentes : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : météo, sans lever du soleil : c'est dit | {"n":0,"prov":null,"bandeau":"Météo indisponible (réponse incomplète).","reco":"Pas de données météo. L'appli réessaie seule quand"} |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : météo, sans lever du soleil : service réparé : tout revient seul, classement de main | 7.3 s |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : météo, sans lever du soleil : rechargée : liste là | 0.2 s |
| ✅ | non-régression | D2 réponse d'Open-Meteo reçue mais abîmée : météo, sans lever du soleil : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | D3 écran resté allumé après 3 essais ratés : délais bien raccourcis pour l'essai | 6 |
| ✅ | non-régression | D3 écran resté allumé après 3 essais ratés : Wi-Fi sans internet dit | Pas de réseau (ou réseau trop faible). Nouvel essai automatique dès qu'il revient. J'affiche les prévisions reçues le jeu. 24 déc. à 18 h 50. |
| ✅ | non-régression | D3 écran resté allumé après 3 essais ratés : internet revenu, sans rien toucher : bandeau parti | {"t":"0.9 s","demandes":2} |
| ✅ | non-régression | D3 écran resté allumé après 3 essais ratés : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | D3 écran resté allumé après 3 essais ratés : un fleuve en panne : 4 essais, puis plus rien pendant 10 min | {"n1":4,"n2":4} |
| ✅ | non-régression | D3 écran resté allumé après 3 essais ratés : … le bandeau ne promet plus que ça va changer | Classement provisoire : il manque une donnée. Débit pas reçu : Orb (estimé d'après la pluie, moins sûr : une crue peut être mal vue). Touche « Mettre à jour » pour réessayer. |
| ✅ | non-régression | D3 écran resté allumé après 3 essais ratés : … 10 min plus tard le fleuve répond : bandeau parti seul | 0.4 s |
| ✅ | non-régression | D3 écran resté allumé après 3 essais ratés : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | D3 écran resté allumé après 3 essais ratés : mer et débits en panne ensemble : la mer est redemandée, les débits gardent leur pause | {"d1":6,"d2":6,"m1":8,"m2":11} |
| ✅ | non-régression | D3 écran resté allumé après 3 essais ratés : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | D4 fichier des bouées avec une entrée vide : liste et classement de main | null |
| ✅ | non-régression | D4 fichier des bouées avec une entrée vide : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | D6 mémoire pleine : supprimer pour faire de la place : la sortie pas gardée reste à l'écran | {"e0":"NEUVE,V3,V2,V1","t0":"V3,V2,V1"} |
| ✅ | non-régression | D6 mémoire pleine : supprimer pour faire de la place : 2 suppressions : aucune ne revient | {"e1":"NEUVE,V3,V2","e2":"NEUVE,V3"} |
| ✅ | non-régression | D6 mémoire pleine : supprimer pour faire de la place : la place revient : tout est rangé, rien ne revient | {"e3":"APRES,NEUVE,V3","t3":"APRES,NEUVE,V3"} |
| ✅ | non-régression | D6 mémoire pleine : supprimer pour faire de la place : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | D7 « C'est envoyé » et 2e fenêtre : le bouton reste, les relevés sont marqués envoyés, la sortie de l'autre fenêtre reste | {"la":true,"r":[0,1]} |
| ✅ | non-régression | D7 « C'est envoyé » et 2e fenêtre : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | D7 « C'est envoyé » et 2e fenêtre : pêche notée après l'ouverture du ticket : le relevé repartira avec elle | {"lie":true,"e":[null,true,false]} |
| ✅ | non-régression | D7 « C'est envoyé » et 2e fenêtre : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | D8 mémoire pleine : note refaite ici, sortie supprimée ailleurs : la sortie supprimée ailleurs ne revient pas | {"t":"10.0 s","enAttente":true,"l":"APRES,V2"} |
| ✅ | non-régression | D8 mémoire pleine : note refaite ici, sortie supprimée ailleurs : 0 erreur JS, demandes conformes | null |
| ✅ | non-régression | D5 tâche alertes : chaque téléchargement réessayé a une durée totale limitée | 3 lignes |
| ✅ | captures | 15 captures | ["1_accueil_avant.png","1b_page_entiere_avant.png","2_liste_avant.png","3_liste_hors_classement_avant.png","4_fiche_hors_classement_avant.png","6_carnet_avant.png","7_debits_et_mer_en_attente_avant.png","1_accueil_apres.png","1b_page_entiere_apres.png","2_liste_apres.png","3_liste_hors_classement_ap |

## Différences d'affichage voulues, retirées avant la comparaison (tout le reste est comparé)

| Où | Quoi | Pourquoi |
|---|---|---|
| Meilleur choix | .reco-egaux | ligne « Ex aequo » (action 3), contrôlée à part contre les notes de main |
| Meilleur choix | .reco-regle | rappel des règles déjà écrites dans la fiche |
| Meilleur choix | Ensuite : … | les 2 postes qui suivent le paquet d'ex aequo, au lieu des 2e et 3e |
| Meilleur choix | (provisoire) | étiquette tant qu'une donnée manque (action 1) |
| Fiche | Interdictions par période… / L'appli ne tient pas compte… | ligne ajoutée (action 7) |
| Fiche des points 18, 19, 20, 28, 29 | notes, /100, x/5, bande de couleurs, tableau des facteurs, bandeau | plus de note (action 4) |
| Liste | « ⚠ règles à lire dans la fiche » | rappel, contrôlé à part (scénario C4) |
| Liste | titres « Ex aequo : … » | cadres (action 3), contrôlés à part contre les notes de main |
| Liste, points 18, 19, 20, 28, 29 | pastille, meilleure heure, bande | plus de note (action 4) |
| Ligne du bas | « vent des zones (vent au poste pas reçu) », bouées pas reçues | dit ce qui manque (action 1) |
| Carte | chiffre dans le marqueur, couleur du chiffre | ex aequo et contraste ; la couleur du point, elle, doit être la même |

## Constats (non comptés)

- meteo_modeles : la vieille réponse remplace la récente dans la mémoire du téléphone : oui
- mer : la vieille réponse remplace la récente dans la mémoire du téléphone : oui
