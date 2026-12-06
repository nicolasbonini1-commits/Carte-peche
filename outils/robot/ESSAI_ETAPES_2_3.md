# Robot vidéos pêche — essai des étapes 2 et 3 (6 déc. 2026)

Branche **`essai-etapes-2-3`**, partie de `origin/main` (d634d6b), préparée par une tâche planifiée (Nico absent : « ok 3, ok 4 » du 6 déc. 7 h 25).
**Rien n'est sur `main`.** Aucune tâche GitHub lancée (pousser cette branche n'en déclenche aucune : `robot.yml` ne réagit qu'à `essai-robot`).
Aucun appel à Gemini, YouTube ou Notion ; rien écrit dans Notion ; branches `robot`, `donnees`, `photos`, `releves` seulement **lues** ; dépôt maison3d seulement lu.
Tous les tests sont **hors ligne** : ils relisent des fichiers déjà enregistrés dans la branche `robot`.

Légende : [R] = lu dans le dépôt ou mesuré par un script lancé ici ; [P] = déduction non vérifiée.

## Lecture prise (Nico n'était pas là)
- « Favoriser les ouvrages » = un bonus par mot d'ouvrage **et** un malus quand le texte ne parle que de plage / étang / bateau / kayak. Le classement garde la règle v3 de Nico : **secteur d'abord** (cœur, puis élargi, puis lieu non écrit), puis le score. Faire passer un ouvrage avant le secteur serait un changement plus important : à décider par Nico.
- « Remise à zéro au passage du samedi » : la semaine en cours repart de zéro au passage de la semaine, **mais elle est gardée dans `semaine_precedente`**. Sinon les erreurs d'un soir de semaine (lundi-vendredi) seraient effacées le samedi, juste avant le récapitulatif du dimanche — le défaut même qu'on veut corriger.

## Étape 3 — vidéos avec ouvrages (commit 1)
Fichiers (lignes du commit, après modification) :
- `outils/robot/regles.json` l. 2 (note v4), l. 31-37 (nouvelles clés), l. 39 (poids) :
  - `ouvrage` (2 points par mot, au plus 3 mots comme les autres familles) : digue*, jetée*, épi(s), enrochement*, brise-lame*, chenal, chenaux, grau(s), quai*, môle(s), phare*, pont(s), ponton*, musoir ;
  - `ouvrage_sauf` : « grau du roi », « grau d agde » ne comptent pas (noms de ville) ;
  - `poste` (1 point, inchangé) garde : canal, canaux, embouchure, pointe, du bord, bord de mer ; **plage et étang en sortent** (ils donnaient +1 avant) ;
  - `sans_ouvrage` (plage*, étang*, lagune*) + la liste `bateau_kayak` existante : **−3 points une seule fois** (`malus_sans_ouvrage`) si l'un d'eux est dans le titre ou la description **et** aucun ouvrage.
  - Poids choisis par Claude, pas mesurés [P] : 2 cas réels seulement les soutiennent (k14IxttG5TQ et 3ImhamyHwQI, plage/étang, fiches « Faible / zone » à l'essai du 3 déc. [R, branche essais-robot]).
- `outils/robot/robot.js` l. 1, l. 23-34 (ouvrage, malus), l. 53-64 (champ `ouvrage` + fonctions `classer` et `choisir` sorties de `main` pour être rejouées), l. 131 et 133 (main les utilise), l. 143-148 (colonne « ouvrages lus » dans CANDIDATES.md), l. 157 (export).
- `outils/robot/essai_2_3/rejouer_tri.js` : banc d'essai (pas pour `main`).

### Test hors ligne (sortie brute plus bas)
Rejoué sur `origin/robot:passage-2026-12-05-18h2310/candidates.json` (201 vidéos) avec `vues.json` d'avant ce passage (`passage-2026-12-04-21h4012/vues.json`, 3 vidéos déjà vues). L'ancienne règle est le `robot.js` + `regles.json` de `origin/main`.
- **Contrôle du banc** : l'ancienne règle redonne exactement les 3 vidéos réellement retenues le 5 déc. [R].
- **Avant** : k14IxttG5TQ (9, Sergio Bandeira, « Grand slam … Camargue », plage + étang) ; 3ImhamyHwQI (5, « Pêche du Bar en étang ») ; PatRcBsmGV0 (5, « Loup On Fly Camargue »).
- **Après** : -zN8TVYOlAM (6, Sergio Bandeira, « hot spot pour le Kitesurf ») ; PatRcBsmGV0 (5, inchangée) ; 3WyXNi6NUd0 (4, « Tassergal à la Grande Motte, au leurre de surface »).
- **Pourquoi** : k14 perd 5 points (plage + étang sans ouvrage, et l'étang ne donne plus +1) → 4, battue par -zN8 pour la place unique de sa chaîne ; 3Imh tombe à 1 (étang seul) ; 3WyX monte au 3e rang faute de mieux.
- **Limite importante** : sur 201 vidéos, **3 seulement** nomment un ouvrage [R], et **aucune** dans le cœur de zone (pont de Sérignan et « Valras plage matin » [digue dans la description] sont en « élargi » ; « Surfcasting … plage, digue » est sans lieu écrit). Ce samedi-là, la nouvelle règle a donc surtout **écarté** les vidéos plage/étang ; les 2 nouvelles retenues ne nomment pas d'ouvrage non plus. Rien ne dit qu'elles donneront de meilleures fiches [P]. Pour trouver vraiment des vidéos d'ouvrages, il faudrait d'autres chaînes dans `chaines.json` (pas fait).

## Étape 2 — récapitulatif de la semaine dans etat.json (commit 2)
Fichiers :
- `outils/robot/semaine.js` (nouveau, 45 lignes) : fonction `cumuler()`, sans réseau.
- `outils/robot/analyse.js` l. 9 (import), l. 70-72 (`dejaFiche` rend le lien de la fiche déjà faite au lieu de oui/non), l. 274-275 (vidéo écartée « fiche déjà dans Notion » : titre + lien de la fiche), l. 335-341 (ajout des clés `semaine` / `semaine_precedente` ; « erreurs » reste le nombre du dernier passage, **comportement inchangé** l. 334).
- `.github/workflows/robot.yml` l. 62-63 : copie de l'`etat.json` d'avant dans `/tmp/etat_precedent.json` (branche `robot`, ou `essais-robot` pour un essai).
- `outils/robot/essai_2_3/rejouer_semaine.js`, `faux_reseau.js` : bancs d'essai (pas pour `main`).

Nouvelles clés d'`etat.json` (les anciennes ne changent ni de nom ni de type) :
- `semaine` : `depuis`, `passages`, `nb_fiches`, `nb_ecartees`, `nb_erreurs`, `fiches[]` (`le`, `video`, `titre`, `lien_video`, `notion`, `confiance`, `lieu`, `ecartee`, `pourquoi`), `erreurs[]` (`le`, `texte`) ; au plus 30 lignes de chaque (les plus récentes ; `nb_erreurs` reste exact, `lignes_coupees` compte les fiches retirées) ; une ligne par vidéo.
- `semaine_precedente` : la semaine d'avant, figée au passage du samedi (+ `jusqu_au`).
- `semaine_erreur` : seulement si le calcul du récapitulatif plante (etat.json est quand même écrit).

Compatibilité Home Assistant [R] : `ha/packages/peche_robot.yaml` (maison3d) lit `le`, `a_valider`, `a_prevalider`, `nouvelles_fiches`, `erreurs` : rejoués sur les 14 passages, **0 écart** avec les etat.json réels.

### Tests hors ligne (sorties brutes plus bas)
1. **Données réelles** : les 14 dossiers `passage-*` de `origin/robot` du 29 nov. 18 h 35 au 6 déc. 0 h 15, rejoués dans l'ordre avec `semaine.js` (les écartées reprennent leur titre dans `a_analyser.json`, comme le fera `analyse.js` corrigé ; leur lien Notion reste vide, car les anciens passages ne l'enregistraient pas).
   Résultat : semaine précédente (29 nov. → 5 déc., 10 passages) = 0 fiche, 1 écartée (BARLOUP, fiche déjà dans Notion), **2 erreurs Gemini 503 du 29 nov.** (gardées, alors que l'etat.json réel les avait effacées dès 21 h 40) ; semaine en cours (depuis le 5 déc. 18 h 23, 4 passages) = 1 fiche (PatRcBsmGV0, Faible, « Secteur des Saintes-Maries »), 2 écartées « fiche déjà dans Notion » (3Imh et k14, fiches de l'essai du 3 déc.), 0 erreur.
2. **Cas limites** (fonction seule) : ancien etat.json sans `semaine` ; 35 passages (coupe à 30 lignes) ; remise à zéro du samedi ; passage suivant qui garde `semaine_precedente`.
3. **analyse.js entier avec un faux réseau** (`faux_reseau.js` remplace `fetch` ; toute adresse non prévue lève une erreur ; 17 + 4 appels interceptés, 0 sorti) : passage de la semaine avec 3 vidéos fausses (déjà en fiche / fiche écrite / erreur 503), puis passage du soir. Vérifié : remise à zéro, lien de la fiche déjà faite, `erreurs` repasse à 0 le soir (comme aujourd'hui) pendant que `semaine.nb_erreurs` garde 1.

## Ce qui n'a PAS été testé
- ~~Aucune vraie tâche GitHub~~ et ~~aucune vraie réponse Notion~~ : **testés en vrai le 6 déc. à 8 h 07 et 8 h 23, accord de Nico** (voir « Essais réels » plus bas).
- Le tri n'a été rejoué que sur **un** passage (5 déc.). Pas d'essai sur les passages précédents (le 29 nov. n'a pas son `vues.json` d'avant).
- Le brouillon YAML ci-dessous n'est **pas installé**, pas passé par `ha core check`, gabarit Jinja non essayé dans HA.
- Taille d'etat.json : ≈ 2,5 Ko aujourd'hui ; au pire (30 fiches + 30 erreurs, deux semaines) ≈ 25 Ko [P], au-dessus de la limite de 16 Ko des attributs gardés par l'historique de HA si on met `semaine` en attribut (HA l'affiche quand même, il ne l'enregistre pas dans l'historique [P]).

## Ce qui attend l'accord de Nico
1. **Passer sur `main`** (fichiers du robot seulement : `regles.json`, `robot.js`, `analyse.js`, `semaine.js`, `robot.yml` ; **pas** `essai_2_3/` ni ce fichier). Rien ne change chez Home Assistant tant que le package n'est pas modifié.
2. **Choix des boutons** de la notification du dimanche : via GitHub ou Notion direct. Le brouillon ci-dessous n'en a aucun.
3. Heure de la notification du dimanche (brouillon : 10 h, choisie au hasard hors 22 h-7 h).
4. Faut-il un ouvrage avant le secteur (ex. une vidéo du pont de Sérignan avant une vidéo de plage en Camargue) ? Aujourd'hui non.

## Brouillon (NON installé) — notification du dimanche, sans boutons
À ajouter au package `ha/packages/peche_robot.yaml` (maison3d) seulement après accord : un 2e capteur sur **le même** fichier (un seul téléchargement), le capteur existant ne change pas.

```yaml
# BROUILLON du 6 déc. 2026 — NON INSTALLÉ. Récapitulatif du dimanche du robot vidéos (étape 2), sans boutons.
rest:
  - resource: https://raw.githubusercontent.com/nicolasbonini1-commits/Carte-peche/robot/etat.json
    scan_interval: 1800
    timeout: 20
    sensor:
      # (capteur « Pêche robot » existant inchangé, ici au-dessus)
      - name: "Pêche robot semaine"
        unique_id: peche_robot_semaine
        # État = fiches écrites depuis le passage du samedi
        value_template: "{{ (value_json.semaine.nb_fiches if value_json.semaine is defined else 0) | int(0) }}"
        json_attributes:
          - semaine
          - semaine_precedente

automation:
  - id: peche_robot_recap_dimanche
    alias: "Pêche - Récapitulatif du dimanche (robot vidéos)"
    description: "Dimanche 10 h : fiches de la semaine, vidéos écartées et erreurs. Envoyé même si tout est à zéro."
    mode: single
    triggers:
      - trigger: time
        at: "10:00:00"
    conditions:
      - condition: time
        weekday: sun
    actions:
      - action: homeassistant.update_entity
        target:
          entity_id: sensor.peche_robot_semaine
      - delay: "00:00:30"
      - variables:
          s: "{{ state_attr('sensor.peche_robot_semaine', 'semaine') or {} }}"
          p: "{{ state_attr('sensor.peche_robot_semaine', 'semaine_precedente') or {} }}"
          ok: "{{ (s.fiches | default([])) | rejectattr('ecartee') | list }}"
          ec: "{{ (s.fiches | default([])) | selectattr('ecartee') | list }}"
          nerr: "{{ (s.nb_erreurs | default(0)) | int(0) }}"
      - action: notify.mobile_app_sm_a556b
        data:
          title: >-
            {{ '⚠️ ' if nerr > 0 or not s else '' }}🎣 Robot pêche : {{ ok | count }} fiche{{ 's' if ok | count > 1 else '' }} cette semaine
          message: >-
            {% if not s %}etat.json n'a pas de récapitulatif (robot pas à jour ?).
            {% else %}Depuis le {{ as_timestamp(s.depuis) | timestamp_custom('%d/%m à %H h %M') }} : {{ ok | count }} fiche(s), {{ ec | count }} écartée(s), {{ nerr }} erreur(s).
            {% for x in ok[:4] %}• {{ x.titre[:45] }} — {{ x.confiance or '?' }} — {{ (x.lieu or '?')[:45] }}
            {% endfor %}{% for x in ec[:3] %}• écartée : {{ x.titre[:40] }} ({{ x.pourquoi }})
            {% endfor %}{% if nerr > 0 %}Dernière erreur : {{ ((s.erreurs | last).texte)[:100] }}
            {% endif %}Semaine d'avant : {{ p.nb_fiches | default(0) }} fiche(s), {{ p.nb_erreurs | default(0) }} erreur(s).{% endif %}
          data:
            tag: peche_robot_recap
            channel: peche
            # Toucher la notification : vue Notion « À valider » (même lien que la notification existante)
            clickAction: "https://www.notion.so/420a0be6c3078152a5d7ce910e4ef866?v=421a0be6c30781159a9f000c7a87e6be"
```

Avec l'etat.json rejoué ci-dessous, ce brouillon afficherait [P, non essayé dans HA] : « 🎣 Robot pêche : 1 fiche cette semaine — Depuis le 05/12 à 18 h 23 : 1 fiche(s), 2 écartée(s), 0 erreur(s). • 💥Loup On Fly Camargue💥 … — Faible — Secteur des Saintes-Maries… • écartée : 🐟 Pêche du Bar en étang … (fiche déjà dans Notion) • écartée : Grand slam … (fiche déjà dans Notion) Semaine d'avant : 0 fiche(s), 2 erreur(s). »

## Essais réels du 6 déc. (accord de Nico, conversation du matin)
Passage « à la demande » de `robot.yml` lancé sur la branche `essai-etapes-2-3` (sortie dans `essais-robot`, jamais lue par Home Assistant) avec PatRcBsmGV0 « Loup On Fly », qui a déjà sa fiche : aucune analyse Gemini, aucune écriture Notion. File d'attente Notion vérifiée vide avant (lecture de la base : toutes les lignes ont un lieu).
| run | heure (Paris) | résultat [R] |
| --- | --- | --- |
| 47621252047 | 8 h 07 min 13 s → 8 h 07 min 31 s | toutes les étapes OK ; écartée « fiche déjà dans Notion » avec le vrai lien `notion.so/42da0be6c307815f8f43c0f755dc62e5` (= lien de la fiche du 5 déc.) ; `semaine` créée (passages 1) |
| 47622610357 | 8 h 23 min 18 s → 8 h 23 min 35 s | même résultat ; `semaine.depuis` gardé du 1er run (07:07:26Z), **passages 2**, toujours 1 ligne pour la vidéo → l'etat.json d'avant est bien lu par la nouvelle ligne de `robot.yml` |
Journal de chaque run : `notion databases 200` ×4 (lectures seules, aucun `pages`), `gemini models 200`, `countTokens 200` (4119 jetons), question texte « OK » 200. Clés lues par HA dans `essais-robot/etat.json` : `le`, `a_valider` 1, `a_prevalider` 0, `nouvelles_fiches` 0, `erreurs` 0 (mêmes noms et types).
Reste non testé : la notification du dimanche dans Home Assistant (essai B, à faire avec Claude Code dans une nouvelle conversation).

## Audit du robot (6 déc., lecture seule des branches `robot`, `essais-robot` et de la base Notion)
- Robot réel, 23 nov. → 6 déc. (24 passages dont 3 de la semaine) : 601 vidéos lues, 9 envoyées à Gemini, **1 fiche** (Faible). Gemini : **2 réponses sur 28 demandes** (503 « surchargé » ou 429 « quota » sinon). Le goulot est Gemini gratuit, pas le tri.
- Base Notion : 11 fiches ; **3 validées par Nico (Élevée), toutes faites à la main** (skill + captures) ; les 6 fiches Gemini sont toutes Faible + « Doute ». 4 vidéos sur 9 écartées « fiche déjà dans Notion » (fiches d'essais).
- Poids du tri rejoués sur les 9 vidéos au résultat connu : aucune des 3 validées n'est pénalisée (7, 9, 5 inchangés) ; 3 des 6 faibles perdent des points (30SF 11→7, k14 9→4, 3Imh 5→1), 3 inchangées (7QcD, _MEf, PatR). Une seule validée nomme un ouvrage (« digue »). Piste : malus 4 au lieu de 3 (k14 sous le seuil, validées intactes) ; au-delà, réglage sur trop peu de cas [P]. Remesurer après ≈ 10 nouvelles fiches.

## Sorties brutes

### Étape 3 — `node outils/robot/essai_2_3/rejouer_tri.js <ancien> outils/robot candidates.json vues_avant.json`
```

=== ANCIENNE règle (main) : 201 vidéos lues, 106 écartées, 26 au-dessus du seuil 4, 3 retenues
RETENUE  k14IxttG5TQ | score 9 | cœur | Sergio Bandeira | Grand slam pêche à la mouche en eaux salées bar/loup mulet daurade en Camargue | ouvrage : (pas calculé)
RETENUE  3ImhamyHwQI | score 5 | cœur | chassepechestories | 🐟 Pêche du Bar en étang : des attaques de Folie au leurre de surface !🔥 | ouvrage : (pas calculé) | doutes : cité dans la description : chasse
RETENUE  PatRcBsmGV0 | score 5 | cœur | Wasget Fly Fishing | 💥Loup On Fly Camargue💥 #flyfishing #pêcheàlamouche #fly #fishing #fish #sage # | ouvrage : (pas calculé)

=== NOUVELLE règle (essai-etapes-2-3) : 201 vidéos lues, 106 écartées, 15 au-dessus du seuil 4, 3 retenues
RETENUE  -zN8TVYOlAM | score 6 | cœur | Sergio Bandeira | Pêche du loup (bar) à la mouche Popper sur un hot spot pour le Kitesurf 🙂 | ouvrage : 
RETENUE  PatRcBsmGV0 | score 5 | cœur | Wasget Fly Fishing | 💥Loup On Fly Camargue💥 #flyfishing #pêcheàlamouche #fly #fishing #fish #sage # | ouvrage : 
RETENUE  3WyXNi6NUd0 | score 4 | cœur | Ghost-Lure Méditerranée | Pêche du Tassergal à la Grande Motte, au leurre de surface  | ouvrage : 

=== Scores qui changent (vidéos non écartées, cœur et élargi), ancienne → nouvelle :
11 →  7 | cœur | déjà vue | Sergio Bandeira | Loup/Bar à la mouche sur la plage de l’Espiguette | Camargue sauvage � | ouvrage : aucun (−3 : plage*)
 8 →  4 | cœur |          | Sergio Bandeira | Pêche à la mouche en Camargue : à la recherche des loups/bars sur des  | ouvrage : aucun (−3 : plage*, lagune*)
 8 →  4 | cœur |          | Sergio Bandeira | Capturer le loup/bar à la mouche en Méditerranée : défi en Camargue | ouvrage : aucun (−3 : plage*)
 9 →  4 | cœur |          | Sergio Bandeira | Grand slam pêche à la mouche en eaux salées bar/loup mulet daurade en  | ouvrage : aucun (−3 : plage*, etang*)
 7 →  3 | cœur |          | Sergio Bandeira | À la recherche de nouveaux spots en Camargue… et quelle découverte ! | ouvrage : aucun (−3 : plage*)
 7 →  3 | cœur |          | Sergio Bandeira | En Camargue, je traque les daurades à la mouche ! 🎣 | ouvrage : aucun (−3 : etang*)
 7 →  3 | cœur |          | Sergio Bandeira | 🎣 Pêche à la mouche en eau salée | Loup, Bar et plus encore en Camarg | ouvrage : aucun (−3 : etang*)
 7 →  3 | cœur |          | Sergio Bandeira | Daurade et loup (bar) à la mouche, des sensations fortes en Camargue. | ouvrage : aucun (−3 : etang*)
 7 →  3 | cœur |          | Sergio Bandeira | Bar/loup à la mouche : session streamer dans les étangs de Camargue | ouvrage : aucun (−3 : etang*)
 6 →  2 | cœur |          | Sergio Bandeira | Pêche du loup à la mouche en Méditerranée : attaques en surface ! | ouvrage : aucun (−3 : plage*, bateau*)
 2 →  1 | cœur |          | L.A.S.T. Fishing | Les LICHES GÉANTES du GRAU DU ROI ! | ouvrage : —
 5 →  1 | cœur |          | chassepechestories | 🐟 Pêche du Bar en étang : des attaques de Folie au leurre de surface  | ouvrage : aucun (−3 : etang*)
 4 →  0 | cœur |          | chassepechestories | 🔥 Pêche en surface en étang, en pleine Camargue ! 🐟🌅 🐺😂… Bientôt  | ouvrage : aucun (−3 : etang*)
 3 →  0 | cœur |          | Pêche Frontignan | Résumé de l'activité | ouvrage : aucun (−3 : bateau*)
 5 →  0 | cœur |          | Carna Sup-Fishing | [Frontignan] je pêche des sparidés aux leurres !(dorade,sars,pageot... | ouvrage : aucun (−3 : plage*, etang*, kayak*, paddle, sup)
 2 → -2 | cœur |          | L.A.S.T. Fishing | Une famille nomade à la pêche ! | ouvrage : aucun (−3 : kayak*)
 2 →  4 | élargi |          | Pêcheur retraité dans l'Hérault | Loup orb pont de serignan | ouvrage : pont
 3 → -1 | élargi |          | Pêcheur retraité dans l'Hérault | Valras plage pèche au leurre de surface  FISHUS le 07 Aout 2026 | ouvrage : aucun (−3 : plage*)
 3 → -1 | élargi |          | Pêcheur retraité dans l'Hérault | Valras plage  Orb - leurre artist jackson | ouvrage : aucun (−3 : plage*)
 2 → -2 | élargi |          | Carna Sup-Fishing | [étang de Thau tenya]un beau poisson de 50 cm dans 20 cm d'eau..? 🤔🤔 | ouvrage : aucun (−3 : etang*, kayak*, paddle, sup)
(20 vidéos)

=== 10 premières nouvelles candidates (pas déjà vues), NOUVELLE règle :
 6 | cœur | Sergio Bandeira | Pêche du loup (bar) à la mouche Popper sur un hot spot pour le Kitesur | ouvrage : —
 5 | cœur | Wasget Fly Fishing | 💥Loup On Fly Camargue💥 #flyfishing #pêcheàlamouche #fly #fishing #fi | ouvrage : —
 4 | cœur | Sergio Bandeira | Pêche à la mouche en Camargue : à la recherche des loups/bars sur des  | ouvrage : aucun (−3 : plage*, lagune*)
 4 | cœur | Ghost-Lure Méditerranée | Pêche du Tassergal à la Grande Motte, au leurre de surface  | ouvrage : —
 4 | cœur | Sergio Bandeira | Capturer le loup/bar à la mouche en Méditerranée : défi en Camargue | ouvrage : aucun (−3 : plage*)
 4 | cœur | BARLOUP | www.camargue-fishing.com #pourtoi #camargue #pecheenmer #méditerranée  | ouvrage : —
 4 | cœur | Sergio Bandeira | Grand slam pêche à la mouche en eaux salées bar/loup mulet daurade en  | ouvrage : aucun (−3 : plage*, etang*)
 3 | cœur | team dardifish | sortie hivernale en camargue | ouvrage : —
 3 | cœur | Sergio Bandeira | À la recherche de nouveaux spots en Camargue… et quelle découverte ! | ouvrage : aucun (−3 : plage*)
 3 | cœur | Sergio Bandeira | En Camargue, je traque les daurades à la mouche ! 🎣 | ouvrage : aucun (−3 : etang*)
```

### Étape 2 — test 1 : `node outils/robot/essai_2_3/rejouer_semaine.js <passages> <sortie>` (14 passages réels)
```
passage-2026-11-29-18h3558 | mode passage de la semaine | fiches 0, écartées 1, erreurs 2 → semaine depuis 2026-11-29T17:35:57.573Z : 1 passages, 0 fiches, 1 écartées, 2 erreurs
passage-2026-11-29-21h4016 | mode file | fiches 0, écartées 0, erreurs 0 → semaine depuis 2026-11-29T17:35:57.573Z : 2 passages, 0 fiches, 1 écartées, 2 erreurs
passage-2026-11-30-00h0930 | mode file | fiches 0, écartées 0, erreurs 0 → semaine depuis 2026-11-29T17:35:57.573Z : 3 passages, 0 fiches, 1 écartées, 2 erreurs
passage-2026-11-30-21h4010 | mode file | fiches 0, écartées 0, erreurs 0 → semaine depuis 2026-11-29T17:35:57.573Z : 4 passages, 0 fiches, 1 écartées, 2 erreurs
passage-2026-12-01-21h4012 | mode file | fiches 0, écartées 0, erreurs 0 → semaine depuis 2026-11-29T17:35:57.573Z : 5 passages, 0 fiches, 1 écartées, 2 erreurs
passage-2026-12-02-21h4013 | mode file | fiches 0, écartées 0, erreurs 0 → semaine depuis 2026-11-29T17:35:57.573Z : 6 passages, 0 fiches, 1 écartées, 2 erreurs
passage-2026-12-03-14h2705 | mode file | fiches 0, écartées 0, erreurs 0 → semaine depuis 2026-11-29T17:35:57.573Z : 7 passages, 0 fiches, 1 écartées, 2 erreurs
passage-2026-12-03-21h4011 | mode file | fiches 0, écartées 0, erreurs 0 → semaine depuis 2026-11-29T17:35:57.573Z : 8 passages, 0 fiches, 1 écartées, 2 erreurs
passage-2026-12-03-22h1434 | mode file | fiches 0, écartées 0, erreurs 0 → semaine depuis 2026-11-29T17:35:57.573Z : 9 passages, 0 fiches, 1 écartées, 2 erreurs
passage-2026-12-04-21h4012 | mode file | fiches 0, écartées 0, erreurs 0 → semaine depuis 2026-11-29T17:35:57.573Z : 10 passages, 0 fiches, 1 écartées, 2 erreurs
passage-2026-12-05-18h2310 | mode passage de la semaine | fiches 1, écartées 2, erreurs 0 → semaine depuis 2026-12-05T17:23:10.271Z : 1 passages, 1 fiches, 2 écartées, 0 erreurs | semaine précédente : 0 fiches, 2 erreurs
passage-2026-12-05-21h4012 | mode file | fiches 0, écartées 0, erreurs 0 → semaine depuis 2026-12-05T17:23:10.271Z : 2 passages, 1 fiches, 2 écartées, 0 erreurs | semaine précédente : 0 fiches, 2 erreurs
passage-2026-12-05-22h1405 | mode file | fiches 0, écartées 0, erreurs 0 → semaine depuis 2026-12-05T17:23:10.271Z : 3 passages, 1 fiches, 2 écartées, 0 erreurs | semaine précédente : 0 fiches, 2 erreurs
passage-2026-12-06-00h1529 | mode file | fiches 0, écartées 0, erreurs 0 → semaine depuis 2026-12-05T17:23:10.271Z : 4 passages, 1 fiches, 2 écartées, 0 erreurs | semaine précédente : 0 fiches, 2 erreurs

Clés lues par Home Assistant (le, a_valider, a_prevalider, nouvelles_fiches, erreurs) : 0 écart(s) avec les etat.json réels.
```

etat.json produit après le dernier passage (6 déc. 0 h 15) :
```json
{
 "le": "2026-12-05T23:15:28.488Z",
 "a_valider": 1,
 "a_prevalider": 0,
 "nouvelles_fiches": 0,
 "erreurs": 0,
 "a_retenter": 0,
 "semaine_precedente": {
  "depuis": "2026-11-29T17:35:57.573Z",
  "passages": 10,
  "nb_fiches": 0,
  "nb_ecartees": 1,
  "nb_erreurs": 2,
  "fiches": [
   {
    "le": "2026-11-29T17:35:57.573Z",
    "video": "7QcD9Jp7y4s",
    "titre": "BARLOUP.FR - Pêche aux leurres sur l'embouchure du Rhône en Camargue !",
    "lien_video": "https://www.youtube.com/watch?v=7QcD9Jp7y4s",
    "notion": null,
    "confiance": null,
    "lieu": null,
    "ecartee": true,
    "pourquoi": "fiche déjà dans Notion"
   }
  ],
  "erreurs": [
   {
    "le": "2026-11-29T17:35:57.573Z",
    "texte": "3ImhamyHwQI : Gemini : gemini-3.6-flash 503 This model is currently experiencing high demand. Spikes in demand are usually temporary. Please try again later. (vidéo de 67853 jetons à 1 image/s)"
   },
   {
    "le": "2026-11-29T17:35:57.573Z",
    "texte": "k14IxttG5TQ : Gemini : gemini-3.6-flash 503 This model is currently experiencing high demand. Spikes in demand are usually temporary. Please try again later. (vidéo de 103401 jetons à 1 image/s, envoyée à 1 image / 5 s)"
   }
  ],
  "jusqu_au": "2026-12-05T17:23:10.271Z"
 },
 "semaine": {
  "depuis": "2026-12-05T17:23:10.271Z",
  "passages": 4,
  "nb_fiches": 1,
  "nb_ecartees": 2,
  "nb_erreurs": 0,
  "fiches": [
   {
    "le": "2026-12-05T17:23:10.271Z",
    "video": "PatRcBsmGV0",
    "titre": "💥Loup On Fly Camargue💥 #flyfishing #pêcheàlamouche #fly #fishing #fish #sage #bar #loup #camargue",
    "lien_video": "https://www.youtube.com/watch?v=PatRcBsmGV0",
    "notion": "https://www.notion.so/42da0be6c307815f8f43c0f755dc62e5",
    "confiance": "Faible",
    "lieu": "Secteur des Saintes-Maries-de-la-Mer (épis de protection littoral)",
    "ecartee": false,
    "pourquoi": null
   },
   {
    "le": "2026-12-05T17:23:10.271Z",
    "video": "3ImhamyHwQI",
    "titre": "🐟 Pêche du Bar en étang : des attaques de Folie au leurre de surface !🔥",
    "lien_video": "https://www.youtube.com/watch?v=3ImhamyHwQI",
    "notion": null,
    "confiance": null,
    "lieu": null,
    "ecartee": true,
    "pourquoi": "fiche déjà dans Notion"
   },
   {
    "le": "2026-12-05T17:23:10.271Z",
    "video": "k14IxttG5TQ",
    "titre": "Grand slam pêche à la mouche en eaux salées bar/loup mulet daurade en Camargue",
    "lien_video": "https://www.youtube.com/watch?v=k14IxttG5TQ",
    "notion": null,
    "confiance": null,
    "lieu": null,
    "ecartee": true,
    "pourquoi": "fiche déjà dans Notion"
   }
  ],
  "erreurs": []
 }
}
```

### Étape 2 — test 2 : cas limites de `cumuler()`
```
1) ancien etat.json sans « semaine », passage du soir : {"semaine":{"depuis":"T1","passages":1,"nb_fiches":0,"nb_ecartees":0,"nb_erreurs":1,"fiches":[],"erreurs":[{"le":"T1","texte":"e1"}]}}
2) 35 passages avec 1 fiche et 1 erreur : nb_fiches 30 | lignes fiches 30 | lignes_coupees 5 | nb_erreurs 36 | lignes erreurs 30
3) remise à zéro samedi : semaine {"depuis":"SAM","passages":1,"nb_fiches":0,"nb_ecartees":0,"nb_erreurs":0,"fiches":[],"erreurs":[]} | semaine_precedente.nb_erreurs 36 jusqu_au SAM
4) passage suivant garde semaine_precedente : true 36
```

### Étape 2 — test 3 : `analyse.js` avec faux réseau (`GEMINI_API_KEY=faux NOTION_TOKEN=faux node -r ./faux_reseau.js ../analyse.js`)
Passage de la semaine (3 vidéos fausses, etat.json d'avant = celui du test 1) :
```
file d'attente 0 | tri 3
analysées 1 | écartées 1 | erreurs 1
VIDEO_ERR01 : Gemini : gemini-3.6-flash 503 faux 503 (essai hors ligne) (vidéo de 5000 jetons à 1 image/s)
FAUX RÉSEAU : 17 appels interceptés, 0 sorti
https://api.notion.com/v1/databases/420a0be6c3078152a5d7ce910e4ef866/query
https://generativelanguage.googleapis.com/v1beta/models
https://generativelanguage.googleapis.com/v1beta/models/gemini-3.6-flash:countTokens
https://generativelanguage.googleapis.com/v1beta/models/gemini-3.6-flash:generateContent
https://i.ytimg.com/vi/VIDEO_OK001/hqdefault.jpg
https://api.notion.com/v1/pages
https://i.ytimg.com/vi/VIDEO_ERR01/hqdefault.jpg
```
Clé `semaine` produite (`semaine_precedente` = la semaine du test 1, non recopiée ici) :
```json
{
 "le": "2026-12-06T06:55:25.667Z",
 "a_valider": 0,
 "a_prevalider": 0,
 "nouvelles_fiches": 1,
 "erreurs": 1,
 "a_retenter": 1,
 "semaine": {
  "depuis": "2026-12-06T06:55:25.667Z",
  "passages": 1,
  "nb_fiches": 1,
  "nb_ecartees": 1,
  "nb_erreurs": 1,
  "fiches": [
   {
    "le": "2026-12-06T06:55:25.667Z",
    "video": "VIDEO_OK001",
    "titre": "Vidéo digue du Grau",
    "lien_video": "https://www.youtube.com/watch?v=VIDEO_OK001",
    "notion": "https://www.notion.so/aaaaaaaabbbbccccddddeeeeeeeeeeee",
    "confiance": "Moyenne",
    "lieu": "Digue d'essai",
    "ecartee": false,
    "pourquoi": null
   },
   {
    "le": "2026-12-06T06:55:25.667Z",
    "video": "VIDEO_DEJA1",
    "titre": "Vidéo déjà en fiche",
    "lien_video": "https://www.youtube.com/watch?v=VIDEO_DEJA1",
    "notion": "https://www.notion.so/11111111222233334444555555555555",
    "confiance": null,
    "lieu": null,
    "ecartee": true,
    "pourquoi": "fiche déjà dans Notion"
   }
  ],
  "erreurs": [
   {
    "le": "2026-12-06T06:55:25.667Z",
    "texte": "VIDEO_ERR01 : Gemini : gemini-3.6-flash 503 faux 503 (essai hors ligne) (vidéo de 5000 jetons à 1 image/s)"
   }
  ]
 }
}
```
Passage du soir suivant (mode file, aucune vidéo) :
```
file d'attente 0 | tri 0
analysées 0 | écartées 0 | erreurs 0
FAUX RÉSEAU : 4 appels interceptés, 0 sorti
passage du soir (mode file) : erreurs = 0 | semaine.passages = 2 | semaine.nb_erreurs = 1 | semaine.nb_fiches = 1 | semaine_precedente gardée : true
```
Fichiers temporaires de l'essai (/tmp/sortie, /tmp/etat_precedent.json, /tmp/a_retenter.json) effacés ensuite : `ls` → « No such file or directory ».
