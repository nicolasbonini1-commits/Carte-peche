# Banc rejoué : 126/128

Réponses enregistrées : 2026-12-23T23:49:39.317Z · passage du 2026-12-23T23:49:55.310Z

| | Partie | Contrôle | Détail |
|---|---|---|---|
| ✅ | égalité | js/model.js identique à main (empreinte sha256) | 52c686e2bb9ca0c9 |
| ✅ | égalité | js/data.js identique à main (empreinte sha256) | bb00725d304b31e0 |
| ✅ | égalité | js/spots.js identique à main (empreinte sha256) | 184e6e22dd253ebe |
| ✅ | égalité | heure de l'enregistrement : 270 plans de sortie, 29232 notes avec tous leurs facteurs, écran | 0 différence |
| ✅ | égalité | 10 h plus tard, carnet de 10 sorties : 270 plans de sortie, 29232 notes avec tous leurs facteurs, écran | 0 différence |
| ✅ | égalité | 10 h plus tard, carnet de 10 sorties : le carnet d'essai agit vraiment (facteur ≠ 1, sortie écartée) | {"facteur":1.1587786259541986,"sorties":5,"ecartees":1} |
| ✅ | égalité | heure de l'enregistrement, carnet : 270 plans de sortie, 29232 notes avec tous leurs facteurs, écran | 0 différence |
| ✅ | égalité | heure de l'enregistrement, carnet : le carnet d'essai agit vraiment (facteur ≠ 1, sortie écartée) | {"facteur":1.1587786259541986,"sorties":5,"ecartees":1} |
| ✅ | égalité | mer en dernier (4 s) : même résultat final que main | 0 différence |
| ✅ | égalité | débits en dernier (11 s, après l'affichage) : même résultat final que main | 0 différence |
| ✅ | égalité | débits habituels lents (11 s) : même résultat final que main | 0 différence |
| ✅ | égalité | vent des postes en dernier (6 s) : même résultat final que main | 0 différence |
| ✅ | égalité | routes en dernier (11 s) : même résultat final que main | 0 différence |
| ✅ | égalité | houle des bouées en dernier (9 s) : même résultat final que main | 0 différence |
| ✅ | égalité | météo en dernier (12 s) : même résultat final que main | 0 différence |
| ✅ | égalité | mer après débits et routes lents (13 s) : même résultat final que main | 0 différence |
| ✅ | égalité | le test sait échouer : coefficient « digue » du loup par mer calme changé de 0,01 → vu | {"plans":176,"notes":7,"ecran":["classes"]} |
| ✅ | égalité | le test sait échouer : pondération 0,6 / 0,4 de la note de sortie changé de 0,01 → vu | {"plans":50,"notes":0,"ecran":[]} |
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
| ✅ | scénario | mer muette, 1re ouverture : la liste s'affiche en moins de 12 s | branche 2 s ; main rien après 75 s |
| ✅ | scénario | mer muette : bandeau provisoire qui parle de la mer et des bouées | Classement provisoire : il peut encore changer. Prévision de mer en route : en attendant, houle mesurée aux bouées (Espiguette 1,1 m le mer. 23 déc. à 20 h 00), supposée constante. |
| ✅ | scénario | mer muette : « Meilleur choix » marqué provisoire | MEILLEUR CHOIX (PROVISOIRE) |
| ✅ | scénario | mer muette : la houle des bouées compte dans la note de chaque poste faisable | {"sans":[],"exemple":[15,5,"mer peu agitée (~0,4 m au poste) → 5/5, idéale pour le loup, houle de la bouée Espiguette (mesurée à 20 h 00) supposée constante : prévision pas encore reçue"]} |
| ✅ | scénario | mer muette : l'appli dit que les coups de mer ne sont pas calculés | null |
| ✅ | scénario | mer muette, après l'abandon (60 s) : la liste reste et l'appli dit « pas reçue » | 60.2 s ; Classement provisoire : il peut encore changer. Prévision de mer pas reçue : en attendant, houle mesurée aux bouées (Espiguette 1,1 m le mer. 23 déc. à 20 h 00), supposée constante. Nouvel essai automatique, ou touche « Mettre à jour » pour réessayer. |
| ✅ | scénario | mer revenue après la panne (essai automatique) : à la fin, classement de main et bandeau provisoire parti | {"bandeau":null,"haut":null,"premier":"Digues du port de Carnon 71"} |
| ✅ | scénario | mer muette : 0 erreur JS | null |
| ✅ | scénario | mer en échec (HTTP 500), 1re ouverture : liste + bandeau | 0.4 s ; Classement provisoire : il peut encore changer. Prévision de mer pas reçue : en attendant, houle mesurée aux bouées (Espiguette 1,1 m le mer. 23 déc. à 20 h 00), supposée constante. Nouvel essai automatique, ou touche « Mettre à jour » pour réessayer. |
| ✅ | scénario | mer en échec puis revenue : à la fin, classement de main et bandeau provisoire parti | {"bandeau":null,"haut":null,"premier":"Digues du port de Carnon 71"} |
| ✅ | scénario | mer en échec : 0 erreur JS | null |
| ✅ | scénario | mer ET bouées muettes : liste quand même, houle dite inconnue | 1.9 s ; Classement provisoire : il peut encore changer. En route : houle des bouées. Prévision de mer en route, houle inconnue : la mer n'est pas comptée, la note est trop haute et le danger de la mer n'est pas évalué. |
| ✅ | scénario | mer ET bouées muettes : avertissement de danger non évalué | null |
| ✅ | scénario | mer et bouées muettes : 0 erreur JS | null |
| ✅ | scénario | mer muette, prévision de mer gardée (5 h) : affichée et datée | liste 0.3 s ; Classement provisoire : il peut encore changer. Prévision de mer en route : en attendant, celle reçue le jeu. 24 déc. à 00 h 49. |
| ✅ | scénario | mer muette, prévision gardée : 0 erreur JS | null |
| ✅ | scénario | données gardées abîmées (texte cassé) : à la fin, classement de main et bandeau provisoire parti | {"bandeau":null,"haut":null,"premier":"Digues du port de Carnon 71"} |
| ✅ | scénario | données gardées abîmées (texte cassé) : 0 erreur JS | null |
| ✅ | scénario | données gardées abîmées (sans mer) : à la fin, classement de main et bandeau provisoire parti | {"bandeau":null,"haut":null,"premier":"Digues du port de Carnon 71"} |
| ✅ | scénario | données gardées abîmées (sans mer) : 0 erreur JS | null |
| ✅ | scénario | données gardées abîmées (null) : à la fin, classement de main et bandeau provisoire parti | {"bandeau":null,"haut":null,"premier":"Digues du port de Carnon 71"} |
| ✅ | scénario | données gardées abîmées (null) : 0 erreur JS | null |
| ✅ | scénario | débits lents (9 s) : bandeau provisoire présent, puis disparu quand ils arrivent | présent à 1.9 s, parti à 9.3 s ; Classement provisoire : il peut encore changer. En route : débits des fleuves (en attendant, la pluie sert d'estimation : une crue peut tout changer). |
| ✅ | scénario | débits lents : à la fin, classement de main et bandeau provisoire parti | {"bandeau":null,"haut":null,"premier":"Digues du port de Carnon 71"} |
| ✅ | scénario | débits lents : 0 erreur JS | null |
| ✅ | scénario | débits muets : après l'abandon (15 s), le bandeau reste et nomme les fleuves | Classement provisoire : il peut encore changer. Débit pas reçu : Rhône, Vidourle, Lez, Hérault, Orb (la pluie sert d'estimation, une crue n'est pas comptée). Touche « Mettre à jour » pour réessayer. |
| ✅ | scénario | débits muets : 0 erreur JS | null |
| ✅ | scénario | débit habituel du Rhône manquant : dit dans le bandeau | Classement provisoire : il peut encore changer. Débit habituel pas reçu : Rhône (une crue n'est pas comptée). Touche « Mettre à jour » pour réessayer. |
| ✅ | scénario | débit habituel manquant : 0 erreur JS | null |
| ✅ | scénario | tout muet sauf la météo : la liste s'affiche, l'écran répond | 1.9 s ; Classement provisoire : il peut encore changer. En route : débits des fleuves (en attendant, la pluie sert d'estimation : une crue peut tout changer), houle des bouées, vent au poste, temps de route. Prévision de mer en route, houle inconnue : la mer n'est pas comptée, la note est trop haute |
| ✅ | scénario | tout muet sauf la météo : changer d'espèce recalcule | null |
| ✅ | scénario | tout muet sauf la météo : 0 erreur JS | null |
| ✅ | scénario | aucune météo (réseau coupé côté météo), rien de gardé : message clair, pas de liste vide trompeuse | {"bandeau":"Pas de réseau (ou réseau trop faible). Nouvel essai automatique dès qu'il revient.","reco":"Pas de données météo. L'appli réessaie seule quand le réseau revient (ou touche « Mettre à jour »)."} |
| ✅ | scénario | météo revenue : à la fin, classement de main et bandeau provisoire parti | {"bandeau":null,"haut":null,"premier":"Digues du port de Carnon 71"} |
| ✅ | scénario | météo muette : 0 erreur JS | null |
| ✅ | scénario | « Meilleur choix » visible sans défiler (412×915) | {"main_px":817,"branche_px":132,"boutons_px":580,"barre_px":858} |
| ✅ | scénario | ex aequo du 1er (3 points ou moins) signalés dans « Meilleur choix » | {"tete":["11:71","5:70","12:70","13:70","16:70","1:68"],"reco":"MEILLEUR CHOIX 71 Digues du port de Carnon Mauguio-Carnon · 65 min de route · en pêche de 07 h 05 à 08 h 55 Meilleure heure : 08 h 00 (72/100, loup) · Calme, aube ou crépuscule Leurre : S1 Patchinko (Ghost Lançon, Mat White) en zigzag a |
| ✅ | scénario | ex aequo visibles dans la liste | ["Ex aequo : 6 postes de 71 à 68 (la note ne les départage pas) 71 Digues du port ","Ex aequo : 3 postes de 67 à 65 (la note ne les départage pas) 67 Jetées du chena","Ex aequo : 5 postes de 59 à 57 (la note ne les départage pas) 59 Les Trois Digue","Ex aequo : 2 postes de 37 à 36 (la note ne les dé |
| ✅ | scénario | points hors classement (18, 19, 20, 28, 29) sans note dans la liste | [{"id":20,"note":null,"txt":"hors classement Ponant C – arrivée du Vidourle Le Grau-du-Roi · 61 min · 2 h de pêche"},{"id":28,"note":null,"txt":"hors classement Pointe Courte (canal de Sète, étang de Thau) Sète · 83 min · 1.2 h de pêch"},{"id":18,"note":null,"txt":"hors classement Ponant A – chenal, |
| ✅ | scénario | fiche du poste 18 : aucune note affichée | {"pills":[],"sur100":[]} |
| ✅ | scénario | fiche du poste 19 : aucune note affichée | {"pills":[],"sur100":[]} |
| ✅ | scénario | fiche du poste 20 : aucune note affichée | {"pills":[],"sur100":[]} |
| ✅ | scénario | fiche du poste 28 : aucune note affichée | {"pills":[],"sur100":[]} |
| ✅ | scénario | fiche du poste 29 : aucune note affichée | {"pills":[],"sur100":[]} |
| ✅ | scénario | fiche d'un poste classé : la note est toujours là | ["70","73","73"] |
| ✅ | scénario | carte : un marqueur par poste (29) | 29 |
| ✅ | scénario | aucune requête vers unpkg, Google ou un domaine inconnu | null |
| ✅ | scénario | aucun fichier local manquant (404) | null |
| ✅ | scénario | polices : chargées depuis le dépôt, affichage non bloqué (font-display) | {"jour":"\"Space Grotesk\", system-ui, sans-serif","chargees":["IBM Plex Sans 400","IBM Plex Sans 600","IBM Plex Sans 700","Space Grotesk 400","Space Grotesk 600","Space Grotesk 700"],"swap":true} |
| ✅ | scénario | affichage : 0 erreur JS | null |
| ✅ | scénario | réglages changés par le formulaire (3 combinaisons) : même liste que main | 3/3 |
| ✅ | scénario | réglages : 0 erreur JS | null |
| ✅ | interdit | 1er du classement (poste 11) interdit (15 déc. → 10 janv.) : plus conseillé, sans note, « interdit » écrit | {"nouveau_1er":"Digue de l'Espiguette (extérieur Port Camargue)"} |
| ✅ | interdit | les autres postes gardent exactement leur ordre et leur note | null |
| ✅ | interdit | « Quand partir ? » ne propose pas le poste interdit | null |
| ✅ | interdit | fiche : règle, période, source cliquable et date de lecture | Digues du port de Carnon interdit  Mauguio-Carnon · 65 min de route · grau / sortie d'étang  Pêche interdite pendant ta fenêtre EXEMPLE FABRIQUÉ, pas une vraie règle du 15 décembre au 10 janvier, chaque année, toute la journée. Source : https://exemple.test/arrete · texte lu le 24 décembre 2026 D'au |
| ✅ | scénario | interdit : 0 erreur JS | null |
| ✅ | interdit | fenêtre de 6 h à 14 h, interdit de 9 h à 19 h : seules les heures permises comptent, durée réduite | {"h":[7,8],"feasible":true,"best":8,"fishMin":115,"drive":65,"attendu":115} |
| ✅ | scénario | interdit : 0 erreur JS | null |
| ✅ | interdit | règle hors période : classement inchangé, règle rappelée dans la fiche | null |
| ✅ | scénario | interdit : 0 erreur JS | null |
| ✅ | interdit | règle sans source ou illisible : ignorée, classement identique à main | null |
| ✅ | scénario | interdit : 0 erreur JS | null |
| ✅ | interdit | texte d'une règle affiché tel quel, jamais exécuté | null |
| ✅ | scénario | interdit : 0 erreur JS | null |
| ✅ | interdit | tous les postes interdits : aucun conseillé, l'appli dit pourquoi | Aucun poste faisable avec ce temps disponible : la route prend trop de temps. Allonge la durée.  24 poste(s) où la pêche est interdite à ces heures : change d'heure ou de jour. |
| ✅ | scénario | interdit : 0 erreur JS | null |
| ❌ | scénario | export | plantage : page.waitForFunction: Timeout 40000ms exceeded.     at pret (/home/runner/work/Carte-peche/Carte-peche/outils/essai_audit_suite/egalite.js:49:14)     at ouvert (/home/runner/work/Carte-peche/Carte-peche/outils/essai_audit_suite/carnet.js:6:277)     at async /home/runner/work/Carte-peche/C |
| ❌ | carnet | import du fichier exporté | pas de fichier exporté |
| ✅ | carnet | fichier illisible (texte) : refusé, carnet intact | Texte illisible : rien n'a été changé |
| ✅ | carnet | fichier illisible (nombre) : refusé, carnet intact | Ce n'est pas un carnet de pêche : rien n'a été changé |
| ✅ | carnet | fichier illisible (null) : refusé, carnet intact | Ce n'est pas un carnet de pêche : rien n'a été changé |
| ✅ | carnet | fichier illisible (objet vide) : refusé, carnet intact | Ce n'est pas un carnet de pêche : rien n'a été changé |
| ✅ | carnet | fichier illisible (tableau de n'importe quoi) : refusé, carnet intact | Import : 0 sortie(s) ajoutée(s), 5 illisible(s) ignorée(s) |
| ✅ | carnet | fichier illisible (vide) : refusé, carnet intact | Texte illisible : rien n'a été changé |
| ✅ | carnet | fichier illisible (autre JSON) : refusé, carnet intact | Ce n'est pas un carnet de pêche : rien n'a été changé |
| ✅ | carnet | ancien format (texte collé, « Copier le carnet ») : toujours accepté | Import : 10 sortie(s) ajoutée(s) |
| ✅ | scénario | fichiers illisibles : 0 erreur JS | null |
| ✅ | carnet | import piégé (HTML dans tous les champs) : rien d'exécuté ni d'injecté, l'appli marche encore | {"pirate":null,"img":0,"script":0,"n":0,"attr":0,"liste":29} |
| ✅ | scénario | import piégé : 0 erreur JS | null |
| ✅ | carnet | import piégé : l'appli redémarre normalement | null |
| ✅ | carnet | carnet vide : pas de plantage à l'export | pas de fichier ; Carnet vide : rien à enregistrer |
| ✅ | hors réseau | service worker installé, cache carte-peche-v33 | {"caches":["carte-peche-v33","carte-peche-tuiles"],"controle":true} |
| ✅ | hors réseau | sans réseau, 1 min après : la liste s'affiche avec le même classement | 0.2 s ; bandeau : Pas de réseau. J'affiche les prévisions reçues le jeu. 24 déc. à 00 h 49. Nouvel essai automatique dès qu'il revient. |
| ✅ | hors réseau | sans réseau : l'appli le dit | {"bandeau":"Pas de réseau. J'affiche les prévisions reçues le jeu. 24 déc. à 00 h 49. Nouvel essai automatique dès qu'il revient.","provisoire":null} |
| ✅ | hors réseau | sans réseau : carte Leaflet, sa feuille de style et les polices sont là | {"carte":true,"zoom":true,"police":6} |
| ✅ | scénario | sans réseau : 0 erreur JS | null |
| ✅ | hors réseau | sans réseau, 6 h après : liste affichée, bandeau daté, une seule explication à l'écran | {"bandeau":"Pas de réseau (ou réseau trop faible). Nouvel essai automatique dès qu'il revient. J'affiche les prévisions reçues le jeu. 24 déc. à 00 h 49.","provisoire":null} |
| ✅ | hors réseau | retour du réseau : bandeau parti et classement à jour, sans toucher | 3.0 s ; bandeau null ; provisoire null |
| ✅ | scénario | retour du réseau : 0 erreur JS | null |
| ✅ | hors réseau | montée de version main → branche : nouveau cache, ancien effacé | {"avant":["carte-peche-v32","carte-peche-tuiles","carte-peche-photos"],"apres":["carte-peche-tuiles","carte-peche-photos","carte-peche-v33"]} |
| ✅ | hors réseau | montée de version : carnet gardé | null |
| ✅ | hors réseau | montée de version puis sans réseau : l'appli s'ouvre avec la liste | {"n":29,"bandeau":"Pas de réseau. J'affiche les prévisions reçues le jeu. 24 déc. à 00 h 49. Nouvel essai automatique dès qu'il revient."} |
| ✅ | scénario | montée de version : 0 erreur JS | null |
| ✅ | hors réseau | retour de la branche à main : main relit les données gardées, même classement | null |
| ✅ | captures | 15 captures | ["1_accueil_avant.png","1b_page_entiere_avant.png","2_liste_avant.png","3_liste_hors_classement_avant.png","4_fiche_hors_classement_avant.png","6_carnet_avant.png","7_debits_et_mer_en_attente_avant.png","1_accueil_apres.png","1b_page_entiere_apres.png","2_liste_apres.png","3_liste_hors_classement_ap |
