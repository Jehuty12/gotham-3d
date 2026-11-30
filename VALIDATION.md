# V11 — 0.11.0 — Third Person & Living Characters

Validation du 4 octobre 2026. Sauvegarde V2 conservée ; journal playtest V2 avec lecture des rapports V1. Les mesures 0.10.1 sont archivées dans [VALIDATION_0_10_1.md](VALIDATION_0_10_1.md) et `artifacts/validation-0.10.1/`.

## Modèles et animations

**Aucun modèle humain GLB présent dans le dépôt, aucun téléchargement effectué, aucun faux asset créé.** Le manifeste `CharacterAssets.js` contient trois entrées nulles. Le joueur et les PNJ utilisent le fallback humanoïde articulé, avec vêtements, tête/visage, cheveux, mains, chaussures et raccords de membres. Quatre géométries partagées ; quatre lots instanciés pour les PNJ. L’ombre du joueur est un disque transparent léger.

États procéduraux : IDLE, WALK, JOG, SPRINT, CROUCH, JUMP_START, AIRBORNE, LAND, DODGE, CLIMB, LADDER, GRAPPLE_START/PULL/RELEASE, GLIDE, ATTACK_LIGHT, HIT_REACT, TAKEDOWN, ENTER/EXIT_VEHICLE et DOWN. La pose suit les états et vitesses physiques existants. Les PNJ conservent les couleurs d’alerte et de scanner. Aucun changement des dégâts, cooldowns, missions ou de l’IA.

L’architecture GLB facultative est testée avec un squelette minimal construit en mémoire **uniquement dans un test** : cache partagé, clones de bones indépendants, AnimationMixer, réutilisation des clips et nettoyage. Ce test n’est pas un modèle humain livré ni une validation d’animations artistiques externes. Les chargements absents, en erreur ou trop lents utilisent le fallback.

Budgets proches LOW / MEDIUM / HIGH : joueur + 4 / 8 / 16 personnages complets. MID : 15 / 20 / 30 Hz ; FAR : 5 / 5 / 8 Hz. AUTO suit son profil effectif. Dans ce build sans GLB : **0 skinned mesh et 0 AnimationMixer**, les articulations du fallback sont mises à jour sans Mixer. Les clones GLB futurs doivent être reprofilés avec leurs véritables modèles et textures.

## Contrôles automatisés

| Contrôle | Résultat / preuve |
| --- | --- |
| Tests | **257/257** (revalidé le 1er déc. 2026), dont les **230 tests pré-V11 conservés** ; aucune suppression ni test ignoré. `artifacts/tests-v11.txt` |
| Build | PASS, `artifacts/build-v11.txt` ; chargeur GLTF séparé et chargé seulement pour un chemin configuré. |
| Campagne | **7/7**, chacune exécutée sur RUE / TOIT / INTÉRIEUR avec objectifs runtime et reload aux checkpoints. `artifacts/campaign-check.json` |
| Contenu | 7 principales, 8 secondaires, 18 lieux, 20 archives, 10 secrets, 102 étapes, 20 segments véhicule ; zéro erreur. `artifacts/content-check.json` |
| Traversal | 30 ancrages, 4 séquences de planage, 29 échelles exécutées, 53 toits reliés. `artifacts/traversal-check.json` |
| Camera | **22 fixtures, 1 584 positions d’orbite**, rues, ruelles, 8 intérieurs, 4 souterrains, 4 toits, grappin, planage ; aucun collider traversé ni distance nulle inattendue, relais véhicule vérifié. `artifacts/camera-check.json` |
| Character | **18 états exécutés**, fallback, visibilité entrée/sortie véhicule, 50 cycles de pool. `artifacts/character-check.json` |
| Chrome dev / production | **PASS** le 1er déc. 2026 (Chrome 158, instance de debug propre) : `browser-check` en développement et en production, 0 avertissement navigateur. Un premier essai production a échoué sur l'approche clavier du garage (invite « Entrer · NIGHTRIDER » absente) ; le second essai, sans modification, a passé. À surveiller : sensibilité au rythme des frames. |
| Visual | 15 vues historiques et 10 vues V11 régénérées dans `artifacts/visual-v11/` (1er déc. 2026). Les références V8/V9/V10 ne sont pas remplacées. |
| Soak | **PASS**, 305 s en développement : géométries 28, textures 47, objets 1136, 36 chunks résidents, stables sur toute la durée ; ~2 750 chargements / ~2 870 déchargements de chunks. `artifacts/soak-development.json` |

Les tests historiques ne changent que leurs assertions de version. Le script historique des accès attend désormais l’état souterrain publié dans F3 au lieu de conclure après une attente fixe trop courte. Une première validation interrompue par un rechargement Vite pendant les modifications n’est pas comptée comme un succès.

Le scénario navigateur V11 lance PLAYTEST, vérifie le modèle, la marche, sprint, saut, accroupissement, souris, épaule et F3. En développement, il exécute aussi les vrais ticks grappin/planage, une frappe, l’intérieur et l’entrée/sortie de NIGHTRIDER. En production, les scénarios historiques testent également les accès et véhicules par entrées natives ; aucun cheat de développement n’est exposé.

Les captures sont des fixtures déterministes avec métriques de rendu. **Aucune comparaison perceptuelle automatique n’est revendiquée.** Les poses de capture sont fixées séparément du contrôle runtime des actions.

## Mesures finales

Relevé du 1er décembre 2026, Chrome 158 sur Windows 10, instance de debug.

**Les FPS ne sont pas exploitables : ils restent plafonnés à ~32 (1 % low ~31) sur LOW, MEDIUM, HIGH et AUTO, en développement, en production et pendant le soak.** Un plafond identique sur tous les profils indique une limite de l'environnement de test (cadence de rendu de la session Chrome pilotée), pas le coût réel du jeu. Ils ne sont donc pas comparables aux ~57 FPS de 0.10.0. Appels de dessin en production : LOW 295, MEDIUM 326, HIGH 421, AUTO 419. Une mesure de performance fiable reste à faire sur une session Chrome normale, hors pilotage DevTools.

## Architecture et ressources

La caméra logique d’origine reste l’ancrage des déplacements, interactions, visée, missions et sauvegarde. La caméra de rendu tierce suit un pivot aux épaules avec interpolation et balayages contre les volumes existants. Le contrôle conserve au maximum trois balayages par frame, filtrés par cellules spatiales. Le CLOSE est choisi dans les domaines intérieurs/souterrains ; AIM au scanner et au feedback de combat. Les effets décoratifs se désactivent avec CAMERA MOTION = 0.

Les PNJ graphiques réutilisent les identifiants des pools existants : 25 civils, 20 ennemis, jusqu’à 3 victimes ; plus le joueur. Les objets du fallback hors scène restent dans ce pool borné ; `characterObjects` et `characterPool` les exposent séparément des objets de scène. Les domaines masquent les PNJ extérieurs. Les Mixers/squelettes facultatifs sont libérés à la destruction des acteurs ; les ressources partagées à la destruction du cache.

La télémétrie est toujours locale, bornée à 192 Kio. Les exports V1 sont normalisés vers V2 sans inventer de mode caméra passé (`UNSPECIFIED`). Les nouvelles sessions enregistrent `THIRD_PERSON`. Le contexte de problème inclut la position et l’orientation de la caméra de rendu. Aucun identifiant personnel ni inventaire machine n’est ajouté à ces rapports.

## Fichiers V11

Créés : `src/characters/{CharacterAssets,CharacterModel,CharacterAnimator,CharacterLOD,CharacterFactory}.js`, `src/player/{PlayerCharacter,ThirdPersonController}.js`, `src/camera/{CameraCollision,ThirdPersonCamera}.js`, `public/assets/characters/README.md`, `tests/characters.test.js`, `scripts/{camera-check,character-check,character-fixture,character-browser-check,character-visual-fixtures}.mjs`, `VALIDATION_0_10_1.md`, captures et rapports V11.

Modifiés pour V11 : version/package/lock/index, `main.js`, `InputBindings`, `SaveSchema`, `LivingCity`, `DevCommands`, `ContentUI`, `MissionHUD`, `DebugPanel`, `Interface`, `OptionsController`, télémétrie et observateur, agrégateur playtest, scripts browser/vertical/visual/soak, assertions de version, README, VALIDATION et PLAYTEST_GUIDE. Les modifications 0.10.1 déjà présentes dans le workspace sont conservées.

## Limites et playtest humain

- Le fallback reste un humanoïde low-poly procédural. Pas d’asset skinné artistique livré, d’IK des pieds, de retargeting ni de tissu simulé. Des glissements de pied et intersections locales de vêtements peuvent subsister pendant les poses rapides.
- Les transitions véhicule utilisent un masquage court ; aucune animation complète d’ouverture de portière ou d’assise n’est revendiquée.
- Les tests de caméra portent sur les colliders simplifiés existants. Les petits éléments décoratifs sans collider ne bloquent pas la caméra ; désactiver CAMERA COLLISION autorise volontairement les traversées.
- Le joueur très proche d’un obstacle peut occuper une grande partie de l’image. Le confort de caméra, la lecture des cibles proches et la visée entre deux épaules doivent encore être évalués par des personnes.
- Les mesures mémoire concernent le fallback. La stabilité du heap se juge après échauffement et avec les cycles de GC, pas sur une croissance ponctuelle entre deux échantillons.
- Les tests automatiques ne remplacent pas une campagne jouée humainement. Utiliser les six passes V11 de [PLAYTEST_GUIDE.md](PLAYTEST_GUIDE.md). Les critères de blocage V10 de [PLAYTEST.md](PLAYTEST.md) restent applicables.
