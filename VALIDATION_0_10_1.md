# Validation — 0.10.1 « Playtest Build »

Validation du 3 octobre 2026. Version **0.10.1**, sauvegarde **V2**, journal **PLAYTEST_LOG_VERSION = 1**. Les résultats historiques 0.10.0 et les limites du playtest humain sont conservés dans [VALIDATION_V10.md](VALIDATION_V10.md) et [PLAYTEST.md](PLAYTEST.md).

## Périmètre

PLAYTEST démarre Vigilante, tutoriels ON, qualité AUTO et première mission de la campagne. Une confirmation protège le remplacement de la sauvegarde et du rapport précédents. La collecte est locale et désactivée par défaut hors de ce mode ; OPTIONS propose ON/OFF. Le rapport, les commentaires et le questionnaire ne sont jamais transmis automatiquement.

Pause : export JSON manuel, résumé lisible, questionnaire facultatif et signalement avec contexte. La commande `exportPlaytestReport()` n'existe qu'en développement. Le script de synthèse fonctionne hors ligne, regroupe plusieurs rapports et déduplique les exports d'une même session.

Les observateurs appellent les actions existantes sans changer leurs résultats ni leurs règles. Aucun fichier de mission, physique, combat, IA, véhicule ou rendu 3D n'est modifié. Les corrections portent sur les nouvelles métriques : séparation des retries manuels et des échecs automatiques, exclusion des téléportations, suspension du temps de mission en Exploration et borne réelle en octets UTF-8.

## Tests et validations

- **230/230 tests PASS** : les 210 tests antérieurs sont conservés, 20 tests sont ajoutés. Seule l'assertion de version exacte du test V10 passe de 0.10.0 à 0.10.1 ; aucune assertion de gameplay n'est supprimée. [Résultat](artifacts/tests-playtest.txt).
- **Build PASS**, 144 modules, sans avertissement. Application 318,85 kB / 105,40 kB gzip ; CSS 16,53 / 4,70 kB. Les deux bundles Three.js restent identiques. [Build](artifacts/build-playtest.txt).
- **Browser-check dev et production PASS**, listes d'erreurs et warnings vides. [Développement](artifacts/benchmark-development.json), [production](artifacts/benchmark-production.json).
- **Playtest-browser-check dev et production PASS** : menu, paramètres, première mission, formulaire, questionnaire, téléchargement réel, reprise du même identifiant après reload, compteur figé en OFF, confirmation de remplacement, absence de commande dev en production. [Dev](artifacts/playtest-browser-development.json), [production](artifacts/playtest-browser-production.json).
- **Campaign-check PASS 7/7**, trois approches chacune, sauvegarde/reprise à chaque checkpoint. [Campagne](artifacts/campaign-check.json).
- **Traversal-check PASS**, trente grappins, quatre situations de planage, cinquante-trois toits reliés et vingt-neuf accès par échelle. [Traversée](artifacts/traversal-check.json).
- **Soak avec collecte ON PASS** : **307,003 secondes, 30 cycles**, zéro erreur/warning console. Marche, grappin, planage, conduite, combat, voyage rapide, intérieurs, missions, pluie, pause et reload. [Rapport](artifacts/soak-development.json).

Les scénarios automatisés utilisent des déplacements de test et ne remplacent pas une campagne humaine. Les rapports téléchargés dans `artifacts/playtest-downloads` sont des fixtures portant explicitement cette mention dans leurs commentaires, pas des avis de testeurs.

## Taille et stockage

Cinq sessions déterministes de **60 minutes simulées** donnent des exports UTF-8 indentés de **17 790, 20 230, 22 654, 25 094 et 27 518 octets**. Moyenne **22 657 octets**, soit **22,7 kB / 22,1 Kio**. [Mesure reproductible](artifacts/playtest-size.json).

Cette mesure inclut 100 événements conservés, un à cinq signalements et un questionnaire partiel ; elle n'est pas une moyenne de parties humaines. Un test remplit aussi les champs avec des caractères multioctets et des contextes maximaux pour vérifier le plafond **196 608 octets / 192 Kio**, export indenté compris.

La clef `gotham-playtest-v1` conserve **un seul journal**. Limites : 100 événements, 20 problèmes, dix événements joints par problème, description 1 600 caractères, chaque commentaire 800 caractères, quinze lignes de missions au maximum. Si le plafond en octets est atteint, les détails les plus anciens sont retirés ; les compteurs restent cumulés.

Écriture périodique toutes les quinze secondes pendant la collecte, ainsi qu'à l'enregistrement des formulaires, à l'export et à la fermeture. Si localStorage échoue, le rapport reste exportable en mémoire et un message indique de l'exporter avant de fermer. OFF gèle la collecte automatique ; les formulaires volontaires restent disponibles. Aucune dépendance ni API réseau n'est ajoutée.

Le contexte est construit par liste explicite : version, position, rotation caméra, mission/checkpoint, quartier, mode, FPS, draw calls, domaine, état joueur/véhicule. Aucun objet runtime complet, adresse IP, identifiant personnel ou inventaire matériel n'est sérialisé. Les champs libres peuvent contenir ce que saisit le testeur : le guide demande de ne pas y mettre de données personnelles.

## Performances et ressources

Chrome headless 154, RTX 3070, 1440 × 900. Dernières fenêtres production d'environ six secondes, télémétrie OFF dans la suite historique :

| Profil | FPS moyen | 1 % low | Frame moyenne | Draw calls | Triangles/frame |
| --- | ---: | ---: | ---: | ---: | ---: |
| LOW | 60,02 | 59,52 | 16,66 ms | 251 | 74 248 |
| MEDIUM | 60,02 | 59,17 | 16,66 ms | 283 | 80 544 |
| HIGH | 60,02 | 59,17 | 16,66 ms | 385 | 121 902 |
| AUTO | 60,02 | 58,82 | 16,66 ms | 385 | 121 890 |

Aucune frame >20, >33 ou >50 ms dans ces quatre fenêtres. Draw calls moyennés ; triangles issus du dernier agrégat F3. La télémétrie ON est exercée dans le soak. Ces relevés ne constituent pas une preuve de gain par rapport à 0.10.0 : cette version avait aussi des sessions à 60 FPS et une cadence Chrome variable reproduite sur page vide.

Pendant le soak ON, le journal atteint **100 événements / 15 914 octets**, conserve ses compteurs cumulés (**30 grappins, 60 voyages rapides**) et reprend après le reload sans changer de session.

| Ressource au même point | Après chauffe | Fin |
| --- | ---: | ---: |
| Géométries | 23 | 23 |
| Textures | 47 | 47 |
| Objets de scène | 1 090 | 1 090 |
| Heap JS (MiB) | 49,49 | 47,64 |

Heap échantillonné **min 40,88 / max 131,85 MiB** ; le maximum ne représente pas une allocation conservée. La collecte JavaScript provoque des fluctuations ; les ressources de rendu et les objets reviennent aux mêmes valeurs sur ce parcours. Ce résultat de cinq minutes ne certifie pas l'absence de fuite sur plusieurs heures.

## Fichiers créés

- `src/telemetry/PlaytestTelemetry.js` — journal versionné, bornes, validation, compteurs, export.
- `src/telemetry/PlaytestObserver.js` — instrumentation des actions existantes et contexte explicite.
- `src/ui/PlaytestUI.js` — menu, signalement, questionnaire, téléchargement manuel.
- `scripts/playtest-report.mjs` — agrégation locale d'un ou plusieurs fichiers.
- `scripts/playtest-size.mjs` — cinq simulations de soixante minutes et taille des exports.
- `scripts/playtest-browser-check.mjs` — parcours Chrome avec téléchargement réel.
- `tests/playtest.test.js` — vingt tests.
- `PLAYTEST_GUIDE.md` — procédure courte et sessions A–E.
- `VALIDATION_V10.md` et `artifacts/validation-0.10.0/` — archive des résultats remplacés.
- Rapports, exports de test et logs `artifacts/playtest-*`, `artifacts/build-playtest.txt`, `artifacts/tests-playtest.txt`.

## Fichiers modifiés

- `src/systems/WorldRuntime.js` — branchement, démarrage PLAYTEST, cycle de vie.
- `src/ui/OptionsController.js`, `src/save/SaveSchema.js` — préférence ON/OFF persistante, information locale.
- `src/systems/DevCommands.js` — commande d'export en développement uniquement.
- `src/config/version.js`, `index.html`, `package.json`, `package-lock.json` — version, titre et script de mesure.
- `src/style.css` — présentation des formulaires.
- `scripts/soak-test.mjs` — option `--playtest` et contrôle des bornes du journal.
- `tests/release.test.js` — actualisation du numéro de version attendu.
- `README.md`, `VALIDATION.md` — usage et résultats.
- Rapports et captures issus des suites historiques relancées dans `artifacts/`.

## Limites connues

- Un journal par navigateur/origine ; export manuel avant changement de testeur ou nouvelle session. Pas de serveur, synchronisation ou envoi automatique.
- Les compteurs décrivent les actions observées pendant ON. Distances échantillonnées ; « à pied » inclut grappin/planage. Les petits mouvements entre deux frames peuvent être sous-échantillonnés. Une chute importante est une descente d'au moins huit mètres, pas nécessairement une blessure.
- Un combat correspond à des échanges séparés d'au moins vingt secondes d'inactivité. Une détection sans échange n'est pas un combat. La difficulté est notée facile→difficile, les autres notes mauvais→excellent ; les non-réponses sont exclues des moyennes.
- Durées actives, hors pause et transitions. Les missions suspendues en Exploration ne reçoivent pas ce temps. Une mort hors mission n'est pas artificiellement attribuée à la mission suivante.
- Les anciens événements/problèmes sont évincés aux limites ; la synthèse des problèmes porte sur ceux encore conservés. Pas de screenshot automatique ni comparaison perceptuelle.
- Un crash brutal peut perdre jusqu'à quinze secondes non écrites. Effacer les données du navigateur supprime aussi le journal. Une session de cinq minutes ne démontre pas la stabilité sur plusieurs heures.
- Le playtest humain et les retours réels restent à réaliser. Aucun avis utilisateur ni durée humaine de campagne n'est inventé.

## Reproduction

```powershell
npm.cmd test
npm.cmd run build
node scripts/campaign-check.mjs
node scripts/traversal-check.mjs
node scripts/playtest-size.mjs
node scripts/playtest-report.mjs rapport-A.json rapport-B.json
```

Après démarrage de Vite sur 5177, preview sur 4177 et Chrome local CDP sur 9222, exécuter successivement :

```powershell
node scripts/browser-check.mjs http://127.0.0.1:5177/
node scripts/browser-check.mjs http://127.0.0.1:4177/ --production
node scripts/playtest-browser-check.mjs http://127.0.0.1:5177/
node scripts/playtest-browser-check.mjs http://127.0.0.1:4177/ --production
node scripts/soak-test.mjs http://127.0.0.1:5177/ --playtest
```
