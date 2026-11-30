# 0.11.0 — Third Person & Living Characters

1. Lancez le jeu et choisissez **PLAYTEST**. Confirmez seulement après avoir exporté le rapport précédent : une nouvelle campagne remplace la sauvegarde et le journal locaux.
2. Jouez normalement. Vigilante, tutoriels ON, qualité AUTO et première mission sont préparés automatiquement.
3. Si nécessaire : **Échap → SIGNALER UN PROBLÈME**. Décrivez comment reproduire le problème, le résultat attendu et le résultat observé. Le contexte du jeu est joint automatiquement.
4. À la fin : **Échap → QUESTIONNAIRE FACULTATIF**. Laissez sans réponse ce que vous n'avez pas testé. Notes 1–5 : mauvais → excellent ; pour la difficulté seulement : facile → difficile.
5. **EXPORTER LE RAPPORT DE PLAYTEST** télécharge `gotham-playtest-<date>.json`, avec un résumé lisible. Transmettez vous-même ce fichier à l'organisateur si vous le souhaitez.

**Les données restent sur cet appareil jusqu'à export manuel.** Aucun envoi réseau, nom, adresse IP ou inventaire matériel n'est collecté. N'inscrivez pas de données personnelles dans les commentaires. Vous pouvez lire le JSON avant de le partager.

OPTIONS → **PLAYTEST TELEMETRY OFF** arrête la collecte automatique. Le rapport déjà enregistré reste exportable et les formulaires volontaires restent utilisables. CONTINUER reprend le même journal après rechargement. Un seul journal local est conservé : exportez avant de changer de testeur, de commencer une nouvelle partie ou d'effacer les données du navigateur.

## Sessions recommandées

Pour la V11, commencez en troisième personne. Le personnage humain stylisé est le fallback prévu ; aucun GLB externe n’est inclus.

| Passe V11 | À essayer et à signaler |
| --- | --- |
| THIRD PERSON CAMERA | Tourner sur place puis courir, changer d’épaule avec C ; tester distance et recentrage dans OPTIONS. Signaler une caméra dans un mur, une distance nulle ou une oscillation persistante. |
| CHARACTER ANIMATION | Marche, sprint, accroupissement, saut, réception, esquive et échelles. Signaler pieds qui flottent, glissement important ou pose bloquée. |
| GRAPPLE CAMERA | Enchaîner corniche, grue et Meridian ; vérifier traction, sortie et visibilité du point d’arrivée. |
| GLIDE CAMERA | Depuis un toit puis après le grappin ; vérifier horizon, pose et lecture de la destination. |
| COMBAT VISIBILITY | Vérifier visibilité de l’adversaire, coups, réaction et takedown ; alterner les deux épaules. |
| INTERIOR CAMERA | Tester petites pièces, escaliers et les quatre souterrains ; regarder vers le plafond et longer les murs. |

Refaites une partie de ces essais avec **CAMERA MOTION = 0**. Le suivi doit rester fonctionnel sans bob ni secousse décorative. Entrez dans NIGHTRIDER puis sortez : le corps doit disparaître à bord et réapparaître au bon emplacement.

Dans un signalement V11, le rapport joint la position et l’orientation de la caméra de rendu. Les compteurs caméra mesurent les débuts d’obstruction et de rapprochement forcé, pas chaque frame. `fallbackModelUsed` indique l’utilisation du fallback joueur pendant la collecte ; `badLandings` est une approximation : chute d’au moins huit mètres et vitesse descendante observée supérieure à 16 m/s avant réception. Une annulation de planage compte une sortie du planage en l’air. Les anciens exports V1 restent lisibles.

| Session | Profil / objectif | Consigne |
| --- | --- | --- |
| A | Nouveau joueur · premières 20 minutes | Commencer sans lire les commandes, noter les hésitations. |
| B | Campagne complète | Tester les sept missions, reprise après échec et save/reload. |
| C | Véhicule | Conduite, poursuite, garage, récupération et caméra. |
| D | Grappin / verticalité | Corniches, grue, Meridian, enchaînements avec planage. |
| E | Exploration libre | Après PLAYTEST, passer en Exploration dans OPTIONS ; explorer sans campagne imposée. |

Une session C/D peut simplement quitter la mission depuis le journal ; aucune triche n'est nécessaire. La durée de la campagne n'est pas encore certifiée par un playtest humain.

## Gravité d'un problème

- **BLOCKER** : impossible de continuer, crash, perte de sauvegarde ou blocage définitif.
- **MAJOR** : gêne importante, objectif incompréhensible, récupération difficile.
- **MINOR** : problème local contournable.
- **POLISH** : présentation ou confort perfectible.

## Lancement local et synthèse pour l'organisateur

Avec Node.js et les fichiers du projet :

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1
```

Ouvrir l'adresse affichée par Vite dans Chrome. Le serveur local sert uniquement le jeu ; aucun serveur de télémétrie n'existe. Garder la même adresse et le même profil de navigateur pour reprendre une session. Pour développer : `npm.cmd run dev`.

Analyse hors ligne, sans installation supplémentaire :

```powershell
node scripts/playtest-report.mjs rapport-A.json rapport-B.json > synthese.json
```

La synthèse compte une fois chaque identifiant de session ; le dernier fichier fourni pour cette session remplace les précédents. Elle produit temps et progression moyens, retries/abandons/morts par mission, récupérations, problèmes par gravité et moyennes des réponses disponibles. Les rapports malformés sont signalés et donnent un code de sortie non nul.

## Interprétation des mesures

- Durées et marqueurs : temps de jeu actif, hors pause, transitions, onglet suspendu et collecte OFF. Le temps écoulé dans le menu pause est conservé séparément.
- Distances : déplacements observés, téléportations exclues ; à pied inclut grappin/planage. Une grande chute signifie une descente d'au moins huit mètres terminée au sol, pas forcément des dégâts.
- Combat : une séquence commence au premier coup réussi ou dégât reçu ; vingt secondes sans échange séparent deux combats. Les resets ne comptent pas comme morts ou respawns.
- Retries : actions explicites de reprise. La préparation automatique du checkpoint après échec ne compte pas deux fois.
- Limites : au maximum 100 derniers événements, 20 derniers problèmes, dix événements joints à chaque problème, textes bornés, schéma `PLAYTEST_LOG_VERSION = 2`, plafond 192 Kio en UTF-8, export indenté compris. Si les textes multioctets remplissent ce plafond, les problèmes les plus anciens sont retirés plus tôt. Les compteurs cumulés survivent à la rotation des événements.
- Écriture locale toutes les quinze secondes, à la fermeture et à l'export ; un crash brutal peut perdre les dernières secondes. Si le stockage est bloqué, le rapport reste en mémoire et un message invite à l'exporter avant de fermer.
- Aucun screenshot automatique. Position, rotation caméra et état utile du runtime sont joints aux problèmes, sans recopier la scène ni les informations machine.
- Commande de développement uniquement : `exportPlaytestReport()` ou `cityDebug.exportPlaytestReport()` ; absentes du build production.
