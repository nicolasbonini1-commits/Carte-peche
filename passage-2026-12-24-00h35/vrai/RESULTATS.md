# Vraies API : 9/12

- ✅ tour 1 : la branche affiche la liste, puis tout arrive et le bandeau provisoire part — liste 2.3 s (main 79.2 s), complet 2.3 s (main 79.2 s)
- ✅ tour 1 : 0 erreur JS (main et branche) — []
- ❌ tour 1 sans plantage du banc — TypeError: Cannot read properties of null (reading 'journal')
    at AsyncFunction.mesurer (/home/runner/work/Carte-peche/Carte-peche/outils/essai_audit_suite/egalite.js:62:36)
    at runNextTicks (node:internal/process/task_queues:64:5)
    at process.processImmediate (node:internal/timers:452:9)
    at process.callbackTrampoline (node:internal/async_hooks:130:17)
    at async /home/runner/work/C
- ✅ tour 2 : la branche affiche la liste, puis tout arrive et le bandeau provisoire part — liste 2.2 s (main 2.7 s), complet 2.2 s (main 2.7 s)
- ✅ tour 2 : 0 erreur JS (main et branche) — []
- ❌ tour 2 sans plantage du banc — TypeError: Cannot read properties of null (reading 'journal')
    at AsyncFunction.mesurer (/home/runner/work/Carte-peche/Carte-peche/outils/essai_audit_suite/egalite.js:62:36)
    at runNextTicks (node:internal/process/task_queues:64:5)
    at process.processImmediate (node:internal/timers:452:9)
    at process.callbackTrampoline (node:internal/async_hooks:130:17)
    at async /home/runner/work/C
- ✅ tour 3 : la branche affiche la liste, puis tout arrive et le bandeau provisoire part — liste 2.5 s (main 5.2 s), complet 2.5 s (main 5.2 s)
- ✅ tour 3 : 0 erreur JS (main et branche) — []
- ❌ tour 3 sans plantage du banc — TypeError: Cannot read properties of null (reading 'journal')
    at AsyncFunction.mesurer (/home/runner/work/Carte-peche/Carte-peche/outils/essai_audit_suite/egalite.js:62:36)
    at runNextTicks (node:internal/process/task_queues:64:5)
    at process.processImmediate (node:internal/timers:452:9)
    at process.callbackTrampoline (node:internal/async_hooks:130:17)
    at async /home/runner/work/C
- ✅ sans réseau : liste et bandeau — 0.3 s ; Pas de réseau. J'affiche les prévisions reçues le jeu. 24 déc. à 00 h 38. Nouvel essai automatique dès qu'il revient.
- ✅ retour du réseau : bandeau parti tout seul — 3.2 s
- ✅ sans réseau et retour : 0 erreur JS — []

| Ouverture | Heure (UTC) | Liste (s) | Complet (s) | 1er affiché | 1er final |
|---|---|---|---|---|---|
| tour 1 main | 23:35:43 | 79.2 | 79.2 | Digues du port de Carnon 71 | Digues du port de Carnon 71 |
| tour 1 branche | 23:37:03 | 2.3 | 2.3 | Digues du port de Carnon 71 | Digues du port de Carnon 71 |
| tour 2 branche | 23:37:26 | 2.2 | 2.2 | Digues du port de Carnon 71 | Digues du port de Carnon 71 |
| tour 2 main | 23:37:30 | 2.7 | 2.7 | Digues du port de Carnon 71 | Digues du port de Carnon 71 |
| tour 3 main | 23:37:53 | 5.2 | 5.2 | Digues du port de Carnon 71 | Digues du port de Carnon 71 |
| tour 3 branche | 23:38:00 | 2.5 | 2.5 | Digues du port de Carnon 71 | Digues du port de Carnon 71 |
| service worker | 23:38:03 | 2.2 | 2.2 | Digues du port de Carnon 71 | Digues du port de Carnon 71 |

| Ouverture | Service | Début (UTC) | Durée (ms) | Réponse |
|---|---|---|---|---|
| tour 1 main | google | 23:35:43.406 | 57 | 200 |
| tour 1 main | unpkg | 23:35:43.406 | 74 | 200 |
| tour 1 main | unpkg | 23:35:43.406 | 91 | 200 |
| tour 1 main | google | 23:35:43.496 | 47 | 200 |
| tour 1 main | google | 23:35:43.533 | 11 | 200 |
| tour 1 main | houle | 23:35:43.537 | 14 | 200 |
| tour 1 main | photos | 23:35:43.533 | 18 | 200 |
| tour 1 main | vent_postes | 23:35:43.533 | 88 | 200 |
| tour 1 main | meteo_modeles | 23:35:43.537 | 99 | 200 |
| tour 1 main | photo_image | 23:35:43.551 | 148 | 200 |
| tour 1 main | photo_image | 23:35:43.648 | 115 | 200 |
| tour 1 main | photo_image | 23:35:43.713 | 126 | 200 |
| tour 1 main | routes | 23:35:43.537 | 305 | 200 |
| tour 1 main | habituel_orb | 23:35:43.537 | 347 | 200 |
| tour 1 main | habituel_vidourle | 23:35:43.533 | 374 | 200 |
| tour 1 main | habituel_lez | 23:35:43.537 | 375 | 200 |
| tour 1 main | photo_image | 23:35:43.789 | 124 | 200 |
| tour 1 main | habituel_rhone | 23:35:43.533 | 434 | 200 |
| tour 1 main | habituel_herault | 23:35:43.537 | 446 | 200 |
| tour 1 main | photo_image | 23:35:43.862 | 134 | 200 |
| tour 1 main | photo_image | 23:35:43.937 | 113 | 200 |
| tour 1 main | photo_image | 23:35:44.000 | 117 | 200 |
| tour 1 main | photo_image | 23:35:44.063 | 130 | 200 |
| tour 1 main | photo_image | 23:35:44.141 | 132 | 200 |
| tour 1 main | photo_image | 23:35:44.219 | 152 | 200 |
| tour 1 main | photo_image | 23:35:44.313 | 107 | 200 |
| tour 1 main | photo_image | 23:35:44.366 | 143 | 200 |
| tour 1 main | debit_herault | 23:35:43.984 | 2360 | 200 |
| tour 1 main | debit_orb | 23:35:43.984 | 2360 | 200 |
| tour 1 main | debit_rhone | 23:35:43.984 | 2380 | 200 |
| tour 1 main | debit_vidourle | 23:35:43.984 | 2406 | 200 |
| tour 1 main | debit_lez | 23:35:43.984 | 2485 | 200 |
| tour 1 main | mer | 23:35:43.537 | 30094 | net::ERR_TIMED_OUT |
| tour 1 main | photos | 23:36:23.632 | 6 | 200 |
| tour 1 main | houle | 23:36:23.632 | 6 | 200 |
| tour 1 main | photo_image | 23:36:23.639 | 60 | 200 |
| tour 1 main | photo_image | 23:36:23.640 | 60 | 200 |
| tour 1 main | photo_image | 23:36:23.641 | 60 | 200 |
| tour 1 main | photo_image | 23:36:23.642 | 59 | 200 |
| tour 1 main | photo_image | 23:36:23.642 | 59 | 200 |
| tour 1 main | photo_image | 23:36:23.643 | 59 | 200 |
| tour 1 main | photo_image | 23:36:23.644 | 58 | 200 |
| tour 1 main | photo_image | 23:36:23.645 | 58 | 200 |
| tour 1 main | photo_image | 23:36:23.646 | 57 | 200 |
| tour 1 main | photo_image | 23:36:23.646 | 57 | 200 |
| tour 1 main | photo_image | 23:36:23.647 | 56 | 200 |
| tour 1 main | photo_image | 23:36:23.647 | 56 | 200 |
| tour 1 main | mer | 23:36:23.632 | 383 | 200 |
| tour 1 main | debit_herault | 23:36:23.632 | 1638 | 200 |
| tour 1 main | debit_vidourle | 23:36:23.632 | 1646 | 200 |
| tour 1 main | debit_orb | 23:36:23.632 | 1665 | 200 |
| tour 1 main | debit_lez | 23:36:23.632 | 1749 | 200 |
| tour 1 main | debit_rhone | 23:36:23.632 | 1909 | 200 |
| tour 1 main | vent_postes | 23:36:23.632 | 4621 | 200 |
| tour 1 main | meteo_modeles | 23:36:23.632 | 38741 | 200 |
| tour 1 branche | google | 23:37:03.537 | 31 | 200 |
| tour 1 branche | unpkg | 23:37:03.537 | 44 | 200 |
| tour 1 branche | unpkg | 23:37:03.538 | 58 | 200 |
| tour 1 branche | google | 23:37:03.594 | 43 | 200 |
| tour 1 branche | google | 23:37:03.633 | 12 | 200 |
| tour 1 branche | photos | 23:37:03.635 | 14 | 200 |
| tour 1 branche | houle | 23:37:03.636 | 14 | 200 |
| tour 1 branche | photo_image | 23:37:03.649 | 55 | 200 |
| tour 1 branche | photo_image | 23:37:03.655 | 53 | 200 |
| tour 1 branche | photo_image | 23:37:03.658 | 55 | 200 |
| tour 1 branche | photo_image | 23:37:03.663 | 55 | 200 |
| tour 1 branche | photo_image | 23:37:03.668 | 55 | 200 |
| tour 1 branche | photo_image | 23:37:03.672 | 55 | 200 |
| tour 1 branche | photo_image | 23:37:03.676 | 55 | 200 |
| tour 1 branche | photo_image | 23:37:03.681 | 59 | 200 |
| tour 1 branche | photo_image | 23:37:03.690 | 55 | 200 |
| tour 1 branche | photo_image | 23:37:03.695 | 56 | 200 |
| tour 1 branche | photo_image | 23:37:03.700 | 55 | 200 |
| tour 1 branche | photo_image | 23:37:03.705 | 55 | 200 |
| tour 1 branche | vent_postes | 23:37:03.635 | 238 | 200 |
| tour 1 branche | routes | 23:37:03.636 | 318 | 200 |
| tour 1 branche | mer | 23:37:03.636 | 386 | 200 |
| tour 1 branche | habituel_vidourle | 23:37:03.635 | 455 | 200 |
| tour 1 branche | habituel_lez | 23:37:03.636 | 462 | 200 |
| tour 1 branche | habituel_orb | 23:37:03.636 | 464 | 200 |
| tour 1 branche | habituel_rhone | 23:37:03.635 | 485 | 200 |
| tour 1 branche | habituel_herault | 23:37:03.636 | 499 | 200 |
| tour 1 branche | meteo_modeles | 23:37:03.636 | 751 | 200 |
| tour 1 branche | debit_orb | 23:37:04.136 | 1527 | 200 |
| tour 1 branche | debit_lez | 23:37:04.136 | 1535 | 200 |
| tour 1 branche | debit_herault | 23:37:04.136 | 1557 | 200 |
| tour 1 branche | debit_vidourle | 23:37:04.136 | 1560 | 200 |
| tour 1 branche | debit_rhone | 23:37:04.136 | 1583 | 200 |
| tour 2 branche | google | 23:37:26.979 | 35 | 200 |
| tour 2 branche | unpkg | 23:37:26.979 | 62 | 200 |
| tour 2 branche | unpkg | 23:37:26.979 | 75 | 200 |
| tour 2 branche | google | 23:37:27.053 | 39 | 200 |
| tour 2 branche | google | 23:37:27.089 | 11 | 200 |
| tour 2 branche | photos | 23:37:27.089 | 15 | 200 |
| tour 2 branche | houle | 23:37:27.091 | 14 | 200 |
| tour 2 branche | photo_image | 23:37:27.105 | 56 | 200 |
| tour 2 branche | photo_image | 23:37:27.110 | 57 | 200 |
| tour 2 branche | photo_image | 23:37:27.116 | 57 | 200 |
| tour 2 branche | photo_image | 23:37:27.122 | 56 | 200 |
| tour 2 branche | photo_image | 23:37:27.127 | 56 | 200 |
| tour 2 branche | photo_image | 23:37:27.133 | 56 | 200 |
| tour 2 branche | photo_image | 23:37:27.138 | 56 | 200 |
| tour 2 branche | photo_image | 23:37:27.143 | 56 | 200 |
| tour 2 branche | photo_image | 23:37:27.148 | 56 | 200 |
| tour 2 branche | photo_image | 23:37:27.153 | 59 | 200 |
| tour 2 branche | photo_image | 23:37:27.161 | 55 | 200 |
| tour 2 branche | photo_image | 23:37:27.167 | 55 | 200 |
| tour 2 branche | routes | 23:37:27.091 | 306 | 200 |
| tour 2 branche | habituel_vidourle | 23:37:27.089 | 355 | 200 |
| tour 2 branche | habituel_orb | 23:37:27.091 | 372 | 200 |
| tour 2 branche | mer | 23:37:27.091 | 383 | 200 |
| tour 2 branche | habituel_lez | 23:37:27.089 | 392 | 200 |
| tour 2 branche | habituel_rhone | 23:37:27.089 | 411 | 200 |
| tour 2 branche | habituel_herault | 23:37:27.089 | 421 | 200 |
| tour 2 branche | vent_postes | 23:37:27.089 | 1315 | 200 |
| tour 2 branche | meteo_modeles | 23:37:27.091 | 1382 | 200 |
| tour 2 branche | debit_orb | 23:37:27.511 | 1314 | 200 |
| tour 2 branche | debit_vidourle | 23:37:27.511 | 1322 | 200 |
| tour 2 branche | debit_lez | 23:37:27.511 | 1358 | 200 |
| tour 2 branche | debit_herault | 23:37:27.511 | 1450 | 200 |
| tour 2 branche | debit_rhone | 23:37:27.511 | 1496 | 200 |
| tour 2 main | google | 23:37:30.122 | 33 | 200 |
| tour 2 main | unpkg | 23:37:30.122 | 44 | 200 |
| tour 2 main | unpkg | 23:37:30.122 | 58 | 200 |
| tour 2 main | google | 23:37:30.180 | 38 | 200 |
| tour 2 main | google | 23:37:30.213 | 11 | 200 |
| tour 2 main | photos | 23:37:30.215 | 14 | 200 |
| tour 2 main | houle | 23:37:30.215 | 15 | 200 |
| tour 2 main | photo_image | 23:37:30.229 | 55 | 200 |
| tour 2 main | photo_image | 23:37:30.234 | 55 | 200 |
| tour 2 main | photo_image | 23:37:30.238 | 57 | 200 |
| tour 2 main | photo_image | 23:37:30.245 | 56 | 200 |
| tour 2 main | vent_postes | 23:37:30.215 | 89 | 200 |
| tour 2 main | photo_image | 23:37:30.251 | 62 | 200 |
| tour 2 main | photo_image | 23:37:30.257 | 56 | 200 |
| tour 2 main | meteo_modeles | 23:37:30.215 | 102 | 200 |
| tour 2 main | photo_image | 23:37:30.261 | 63 | 200 |
| tour 2 main | photo_image | 23:37:30.267 | 57 | 200 |
| tour 2 main | photo_image | 23:37:30.274 | 63 | 200 |
| tour 2 main | photo_image | 23:37:30.287 | 55 | 200 |
| tour 2 main | photo_image | 23:37:30.292 | 55 | 200 |
| tour 2 main | photo_image | 23:37:30.297 | 56 | 200 |
| tour 2 main | routes | 23:37:30.215 | 306 | 200 |
| tour 2 main | mer | 23:37:30.215 | 385 | 200 |
| tour 2 main | habituel_rhone | 23:37:30.215 | 392 | 200 |
| tour 2 main | habituel_vidourle | 23:37:30.215 | 403 | 200 |
| tour 2 main | habituel_orb | 23:37:30.215 | 407 | 200 |
| tour 2 main | habituel_lez | 23:37:30.215 | 418 | 200 |
| tour 2 main | habituel_herault | 23:37:30.215 | 452 | 200 |
| tour 2 main | debit_vidourle | 23:37:30.668 | 1617 | 200 |
| tour 2 main | debit_herault | 23:37:30.668 | 1722 | 200 |
| tour 2 main | debit_orb | 23:37:30.668 | 1803 | 200 |
| tour 2 main | debit_rhone | 23:37:30.668 | 1926 | 200 |
| tour 2 main | debit_lez | 23:37:30.668 | 1967 | 200 |
| tour 3 main | google | 23:37:53.915 | 32 | 200 |
| tour 3 main | unpkg | 23:37:53.915 | 45 | 200 |
| tour 3 main | unpkg | 23:37:53.915 | 58 | 200 |
| tour 3 main | google | 23:37:53.972 | 39 | 200 |
| tour 3 main | google | 23:37:54.006 | 12 | 200 |
| tour 3 main | houle | 23:37:54.010 | 13 | 200 |
| tour 3 main | photos | 23:37:54.010 | 18 | 200 |
| tour 3 main | photo_image | 23:37:54.028 | 58 | 200 |
| tour 3 main | photo_image | 23:37:54.035 | 58 | 200 |
| tour 3 main | vent_postes | 23:37:54.010 | 86 | 200 |
| tour 3 main | photo_image | 23:37:54.042 | 64 | 200 |
| tour 3 main | photo_image | 23:37:54.047 | 59 | 200 |
| tour 3 main | photo_image | 23:37:54.052 | 57 | 200 |
| tour 3 main | photo_image | 23:37:54.058 | 57 | 200 |
| tour 3 main | photo_image | 23:37:54.064 | 57 | 200 |
| tour 3 main | photo_image | 23:37:54.071 | 56 | 200 |
| tour 3 main | meteo_modeles | 23:37:54.010 | 124 | 200 |
| tour 3 main | photo_image | 23:37:54.076 | 76 | 200 |
| tour 3 main | photo_image | 23:37:54.105 | 54 | 200 |
| tour 3 main | photo_image | 23:37:54.109 | 56 | 200 |
| tour 3 main | photo_image | 23:37:54.115 | 56 | 200 |
| tour 3 main | routes | 23:37:54.010 | 308 | 200 |
| tour 3 main | mer | 23:37:54.010 | 382 | 200 |
| tour 3 main | habituel_vidourle | 23:37:54.010 | 481 | 200 |
| tour 3 main | habituel_orb | 23:37:54.010 | 492 | 200 |
| tour 3 main | habituel_lez | 23:37:54.010 | 501 | 200 |
| tour 3 main | habituel_rhone | 23:37:54.010 | 519 | 200 |
| tour 3 main | habituel_herault | 23:37:54.010 | 520 | 200 |
| tour 3 main | debit_herault | 23:37:54.532 | 2926 | 200 |
| tour 3 main | debit_lez | 23:37:54.532 | 3493 | 200 |
| tour 3 main | debit_vidourle | 23:37:54.532 | 3592 | 200 |
| tour 3 main | debit_orb | 23:37:54.532 | 4280 | 200 |
| tour 3 main | debit_rhone | 23:37:54.531 | 4414 | 200 |
| tour 3 branche | google | 23:38:00.053 | 30 | 200 |
| tour 3 branche | unpkg | 23:38:00.056 | 60 | 200 |
| tour 3 branche | unpkg | 23:38:00.052 | 76 | 200 |
| tour 3 branche | google | 23:38:00.152 | 28 | 200 |
| tour 3 branche | google | 23:38:00.177 | 11 | 200 |
| tour 3 branche | photos | 23:38:00.178 | 14 | 200 |
| tour 3 branche | houle | 23:38:00.178 | 15 | 200 |
| tour 3 branche | photo_image | 23:38:00.192 | 56 | 200 |
| tour 3 branche | photo_image | 23:38:00.197 | 57 | 200 |
| tour 3 branche | photo_image | 23:38:00.203 | 58 | 200 |
| tour 3 branche | vent_postes | 23:38:00.178 | 85 | 200 |
| tour 3 branche | photo_image | 23:38:00.210 | 58 | 200 |
| tour 3 branche | meteo_modeles | 23:38:00.178 | 101 | 200 |
| tour 3 branche | photo_image | 23:38:00.219 | 61 | 200 |
| tour 3 branche | photo_image | 23:38:00.229 | 57 | 200 |
| tour 3 branche | photo_image | 23:38:00.235 | 59 | 200 |
| tour 3 branche | photo_image | 23:38:00.244 | 60 | 200 |
| tour 3 branche | photo_image | 23:38:00.254 | 55 | 200 |
| tour 3 branche | photo_image | 23:38:00.259 | 57 | 200 |
| tour 3 branche | photo_image | 23:38:00.267 | 56 | 200 |
| tour 3 branche | photo_image | 23:38:00.272 | 60 | 200 |
| tour 3 branche | routes | 23:38:00.178 | 313 | 200 |
| tour 3 branche | habituel_orb | 23:38:00.178 | 361 | 200 |
| tour 3 branche | habituel_vidourle | 23:38:00.178 | 362 | 200 |
| tour 3 branche | habituel_lez | 23:38:00.178 | 377 | 200 |
| tour 3 branche | mer | 23:38:00.178 | 386 | 200 |
| tour 3 branche | habituel_rhone | 23:38:00.178 | 397 | 200 |
| tour 3 branche | habituel_herault | 23:38:00.178 | 407 | 200 |
| tour 3 branche | debit_lez | 23:38:00.586 | 1404 | 200 |
| tour 3 branche | debit_orb | 23:38:00.586 | 1519 | 200 |
| tour 3 branche | debit_vidourle | 23:38:00.585 | 1536 | 200 |
| tour 3 branche | debit_herault | 23:38:00.586 | 1577 | 200 |
| tour 3 branche | debit_rhone | 23:38:00.585 | 1769 | 200 |
| service worker | google | 23:38:03.636 | 33 | 200 |
| service worker | unpkg | 23:38:03.636 | 49 | 200 |
| service worker | unpkg | 23:38:03.636 | 65 | 200 |
| service worker | google | 23:38:03.699 | 62 | 200 |
| service worker | google | 23:38:03.752 | 25 | 200 |
| service worker | houle | 23:38:03.753 | 35 | 200 |
| service worker | photos | 23:38:03.753 | 52 | 200 |
| service worker | vent_postes | 23:38:03.752 | 85 | 200 |
| service worker | photo_image | 23:38:03.806 | 55 | 200 |
| service worker | photo_image | 23:38:03.811 | 59 | 200 |
| service worker | photo_image | 23:38:03.818 | 58 | 200 |
| service worker | meteo_modeles | 23:38:03.753 | 132 | 200 |
| service worker | photo_image | 23:38:03.824 | 94 | 200 |
| service worker | photo_image | 23:38:03.868 | 61 | 200 |
| service worker | photo_image | 23:38:03.878 | 98 | 200 |
| service worker | photo_image | 23:38:03.926 | 59 | 200 |
| service worker | photo_image | 23:38:03.933 | 105 | 200 |
| service worker | photo_image | 23:38:03.987 | 60 | 200 |
| service worker | photo_image | 23:38:03.997 | 58 | 200 |
| service worker | photo_image | 23:38:04.005 | 59 | 200 |
| service worker | photo_image | 23:38:04.014 | 58 | 200 |
| service worker | routes | 23:38:03.753 | 327 | 200 |
| service worker | habituel_orb | 23:38:03.753 | 368 | 200 |
| service worker | habituel_vidourle | 23:38:03.753 | 371 | 200 |
| service worker | habituel_lez | 23:38:03.753 | 392 | 200 |
| service worker | mer | 23:38:03.753 | 396 | 200 |
| service worker | habituel_herault | 23:38:03.753 | 407 | 200 |
| service worker | habituel_rhone | 23:38:03.753 | 412 | 200 |
| service worker | debit_lez | 23:38:04.166 | 1134 | 200 |
| service worker | debit_rhone | 23:38:04.166 | 1264 | 200 |
| service worker | debit_herault | 23:38:04.166 | 1344 | 200 |
| service worker | debit_orb | 23:38:04.166 | 1382 | 200 |
| service worker | debit_vidourle | 23:38:04.166 | 1518 | 200 |
| service worker | unpkg | 23:38:09.769 | 8 | 200 |
| service worker | google | 23:38:09.769 | 14 | net::ERR_ABORTED |
| service worker | unpkg | 23:38:09.769 | 19 | 200 |
| service worker | houle | 23:38:13.055 | 3 | 200 |
| service worker | photos | 23:38:13.055 | 4 | 200 |
| service worker | vent_postes | 23:38:13.055 | 46 | 200 |
| service worker | meteo_modeles | 23:38:13.055 | 149 | 200 |
| service worker | mer | 23:38:13.055 | 153 | 200 |
| service worker | photo_image | 23:38:13.079 | 130 | 200 |
| service worker | photo_image | 23:38:13.080 | 129 | 200 |
| service worker | photo_image | 23:38:13.082 | 128 | 200 |
| service worker | photo_image | 23:38:13.083 | 127 | 200 |
| service worker | photo_image | 23:38:13.084 | 126 | 200 |
| service worker | photo_image | 23:38:13.085 | 125 | 200 |
| service worker | photo_image | 23:38:13.086 | 124 | 200 |
| service worker | photo_image | 23:38:13.087 | 123 | 200 |
| service worker | photo_image | 23:38:13.060 | 155 | 200 |
| service worker | photo_image | 23:38:13.065 | 150 | 200 |
| service worker | photo_image | 23:38:13.070 | 145 | 200 |
| service worker | photo_image | 23:38:13.075 | 141 | 200 |
