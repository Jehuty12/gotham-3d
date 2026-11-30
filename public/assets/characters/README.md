# Optional local character models

No GLB model is bundled or downloaded. V11 uses a procedural articulated humanoid.

Future licensed assets may be placed here as player.glb, npc_male_01.glb and
npc_female_01.glb. Register their local URL (/assets/characters/...) in
src/characters/CharacterAssets.js. Null entries make no network request.

Assets should face +Z, stand on Y=0, and include skinning and named animation
clips (Idle, Walk, Jog/Run, Sprint, Crouch, Jump, Fall, Land, Dodge, Climb,
Grapple, Glide, Attack, Hit, Takedown, Enter_Vehicle, Exit_Vehicle).
The loader normalizes height to 1.85 m. Clips are cross-faded without root-motion
translation of the gameplay capsule. Provide in-place clips; no retargeting or
automatic licensing/downloading is performed. Unanimated or unavailable files
keep the procedural fallback. Original meshes/textures/clips are cached once;
SkeletonUtils clones the instance skeleton. Never invent files to fill the names.
