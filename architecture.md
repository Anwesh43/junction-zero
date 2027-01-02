# Architecture

**100 Feet Road: Last Stand** is a third-person zombie shooter that runs in the browser. It is written in plain JavaScript modules on top of [three.js](https://threejs.org/docs/) r188. There is no build step: the browser loads `js/main.js` and follows the imports.

- [Running the game](#running-the-game)
- [The big picture](#the-big-picture)
- [What happens at startup](#what-happens-at-startup)
- [The frame loop](#the-frame-loop)
- [Shared state](#shared-state)
- [Folder guide](#folder-guide)
- [Following one shot through the code](#following-one-shot-through-the-code)
- [three.js concepts, and where they are used](#threejs-concepts-and-where-they-are-used)
- [Where to change things](#where-to-change-things)
- [Conventions](#conventions)
- [Old and new file names](#old-and-new-file-names)

## Running the game

Browsers do not load modules from `file://`, so start a small web server in the project folder:

```bash
python3 -m http.server 8765
```

Then open <http://127.0.0.1:8765>. three.js itself comes from a CDN, through the [import map](https://developer.mozilla.org/docs/Web/HTML/Element/script/type/importmap) in `index.html`.

In the browser console, `__game` gives access to the live game. For example, `__game.startLevel(5)` jumps to the first giant, and `__game.player.health = 1` lives dangerously.

## The big picture

Each folder in `js/` has one job. Arrows mean "uses". Only the main ones are drawn.

```mermaid
flowchart TD
  main["main.js<br/>startup and frame loop"]

  subgraph control ["Control"]
    input["input"]
    game["game<br/>levels, spawning, game over"]
    camera["camera"]
  end

  subgraph actors ["Things in the street"]
    player["player"]
    zombies["zombies"]
    weapons["weapons"]
    pickups["pickups"]
  end

  subgraph output ["What you see and hear"]
    ui["ui"]
    effects["effects"]
    audio["audio"]
    world["world"]
  end

  subgraph base ["Foundation"]
    assets["assets"]
    graphics["graphics"]
    physics["physics"]
    state["state"]
    core["core"]
  end

  main --> control
  main --> actors
  main --> output
  control --> actors
  actors --> output
  actors --> base
  output --> base
```

Two rules keep this easy to follow:

1. **No import cycles between files.** You can read any file by following its imports, without ending up where you started. Folders do refer to each other in both directions in a few places: `weapons/shooting.js` uses `player/playerModel.js` to find the gun, and `player/updatePlayer.js` uses `weapons/shooting.js` to fire it.
2. **Shared data is in `state/`, not in the module that changes it most.** The radar can read the list of zombies without importing the code that moves them.

## What happens at startup

`js/main.js` does this, in order:

1. **Imports run.** Importing `core/renderer.js` creates the renderer, scene and camera. The effects modules create their pools of reusable objects.
2. **`buildWorld()`** builds the junction from simple shapes. This needs no downloads.
3. **`connectControls()`** attaches the keyboard, mouse and button listeners.
4. **`prepareStartButton()`** loads the glTF models in the background and shows the progress on the button. Once they are in, `addLoadedModelsToWorld()` swaps the box cars, trees, rocks and metro bridge for real models and adds the street props, and the player gets the animated model.
5. **`renderer.setAnimationLoop(runFrame)`** starts the frame loop. The menu is already moving while the models load.

If a model fails to load, the game still works. `createAnimatedRig()` and `createStaticProp()` return `null`, and the caller keeps or builds a version made of simple shapes. Street props are left out.

## The frame loop

`runFrame()` in `js/main.js` runs once per screen refresh:

```mermaid
flowchart LR
  time["getFrameSeconds"] --> paused{"paused?"}
  paused -- yes --> render
  paused -- no --> gameplay["updateGameplay<br/>player, intermission, spawning,<br/>zombies, pickups"]
  gameplay --> cam["updateCamera"]
  cam --> fx["updateEffects"]
  fx --> hud["updateInterface"]
  hud --> render["renderer.render"]
```

- **`dt`** is the number of seconds since the last frame. All movement is `speed * dt`, so the game runs at the same pace on a 60 Hz and a 144 Hz screen. It is capped at 0.05 s, so a stall does not make zombies jump forward.
- **Hit-stop:** after a headshot kill or the death of a brute or giant, `dt` is made very small for a moment. That is the short slow-motion effect.
- **The order matters.** The camera moves after the player, so it never lags one frame behind.

`game.phase` decides what is updated. Its values are in `GamePhase` (`state/gameState.js`):

```mermaid
stateDiagram-v2
  [*] --> MENU
  MENU --> CUTSCENE: Start
  CUTSCENE --> PLAYING: ends or is skipped
  PLAYING --> CUTSCENE: the giant arrives
  CUTSCENE --> PAUSED: Esc or P
  PAUSED --> CUTSCENE: Resume
  PLAYING --> INTERMISSION: all zombies dead
  INTERMISSION --> PLAYING: 7 seconds later
  INTERMISSION --> CUTSCENE: the next level has a new villain
  PLAYING --> PAUSED: Esc or P
  INTERMISSION --> PAUSED: Esc or P
  PAUSED --> PLAYING: Resume
  PAUSED --> INTERMISSION: Resume
  PLAYING --> DEAD: health reaches 0
  DEAD --> PLAYING: Try again
```

## Shared state

A module cannot reassign a variable that it imported. Values that several files change are therefore properties of an exported object.

| Object | File | Contents |
|---|---|---|
| `game` | `state/gameState.js` | phase, level, score, kills, spawn and intermission timers, camera shake, best results |
| `view` | `state/gameState.js` | where the player looks: `yaw` (left/right) and `pitch` (up/down), in radians |
| `player` | `state/playerState.js` | position, velocity, health, stamina, damage multiplier, owned weapons, timers |
| `zombies`, `pickups` | `state/entities.js` | arrays of everything alive or lying in the street |
| `heldKeys`, `mouse`, `stick`, `inputMode` | `state/inputState.js` | which keys are down, whether the fire button is held, the touch stick, and whether the game is played by touch |

Timers count down in seconds: `player.reloadTimer = 1.5` means "reloading for another 1.5 seconds", and zero or less means "finished".

**Coordinates:** 1 unit is 1 metre. The junction centre is `(0, 0, 0)`, `+x` is east, `-z` is north and `+y` is up. three.js uses the same [right-handed system](https://threejs.org/manual/#en/fundamentals).

## Folder guide

### `core/`: the foundation

| File | Purpose |
|---|---|
| `renderer.js` | the renderer, scene and camera, plus fog and window resizing |
| `lighting.js` | ambient light, and the moon with its shadow |
| `sky.js` | the night sky, stars and moon, and the sky that the wet road reflects |
| `constants.js` | level dimensions such as road width |
| `math.js` | random numbers, `clamp`, `lerp`, `vec3`, and the seeded random used for the layout |
| `ringPool.js` | a fixed set of objects that are reused in turn |
| `dom.js` | shortcuts for finding, showing and hiding HTML elements |

### `state/`: shared data

See [Shared state](#shared-state).

### `assets/`: 3D models

| File | Purpose |
|---|---|
| `modelLoader.js` | the list of model files, and loading them |
| `animatedRig.js` | animated copies of a character, each with its own skeleton |
| `staticProp.js` | resized, centred copies of cars, guns and street props |

### `graphics/`: textures and materials

| File | Purpose |
|---|---|
| `canvasTexture.js` | turns a canvas drawing into a texture; shared brushes for stains, cracks and dirt |
| `surfaceTextures.js` | road, walkway, building fronts, shutters, rusty barrels |
| `signTextures.js` | billboard, shop sign, direction sign, emergency screen |
| `decalTextures.js` | road paint, blood, smoke and sparks, with transparent backgrounds |
| `flameMaterial.js` | plays the fire footage (`assets/Fire.webp`, 64 pictures in a loop) on a card |
| `foliageMaterial.js` | blossom and leaf clusters that face the camera, sway and are shaded like one round crown |
| `materials.js` | the shared material library |
| `boxUv.js` | keeps textures at the same real size on boxes of any size |
| `boxFigure.js` | the fallback person made of boxes |

### `world/`: the junction

`buildWorld.js` calls one build function per file: `ground.js`, `buildings.js`, `metroViaduct.js`, `vehicles.js`, `southBarricade.js`, `trees.js`, `streetPoles.js`, `streetLamps.js`, `stringLights.js`, `debris.js` and `fires.js`. `streetProps.js` runs after the models have loaded, and so do the `upgrade...()` functions in `vehicles.js`, `metroViaduct.js`, `trees.js` and `debris.js`, which replace simple shapes by models. `treeBranches.js` grows the trunks and branches of the trees. `worldGroup.js` has the helpers `addMesh`, `addBox` and `addGroup`, and `hangingCurve.js` shapes the cables and the ropes of the string lights.

### `physics/`: collisions

The game has its own small collision code instead of a physics engine. Every solid object is a rotated rectangle with a height, and people are circles.

| File | Purpose |
|---|---|
| `colliders.js` | registers solid boxes and pushes people out of them |
| `raycast.js` | finds what a bullet or the camera hits first |
| `ground.js` | the height of the ground, including the collapsed bridge that you can climb |

### `player/`

| File | Purpose |
|---|---|
| `updatePlayer.js` | one frame of the player: look, move, heal, shoot, animate |
| `playerMovement.js` | walking, sprinting, dashing, jumping, stamina |
| `playerModel.js` | the 3D model, its animation and the gun in its hand. The legs (clips `Idle`, `Walk`, `Run`, `Jump`) follow the real movement, while the upper body (`Aim`) keeps aiming. If you replace a clip, measure its speed again for `WALK_CLIP_SPEED` and `RUN_CLIP_SPEED`, or the feet will slide |
| `playerDamage.js` | being hit |

### `zombies/`

| File | Purpose |
|---|---|
| `zombieTypes.js` | stats per type, and how they grow with the level |
| `zombieFactory.js` | creates and removes zombies |
| `updateZombies.js` | one frame of every zombie: walk, attack, groan, animate |
| `zombieMovement.js` | chasing, sidestepping obstacles, keeping apart |
| `zombieAnimation.js` | walking, attacking, hit flash, death |
| `zombieDamage.js` | being shot: knockback, death, score, item drops |

### `weapons/`

| File | Purpose |
|---|---|
| `weaponCatalog.js` | damage, fire rate, magazine size and so on |
| `shooting.js` | firing, spread, hits and recoil |
| `weaponHandling.js` | reloading and switching |
| `gunModel.js` | the 3D guns |

### `pickups/`

| File | Purpose |
|---|---|
| `pickupTypes.js` | the colour of each item |
| `pickupModels.js` | the shape of each item |
| `filterCoffee.js` | the brass coffee tumbler and its bowl |
| `pickupFactory.js` | creates and removes items |
| `pickupPlacement.js` | finds a free spot near the player |
| `updatePickups.js` | spinning, expiring, being collected |
| `pickupRewards.js` | what each item gives |

### `game/`: rules

| File | Purpose |
|---|---|
| `levels.js` | starting and completing levels, weapon crates, supplies |
| `zombieSpawner.js` | when, where and which zombies arrive |
| `spawnPoints.js` | the three road ends |
| `newGame.js` | resets everything and starts level 1 |
| `gameOver.js` | saves the best result and shows the end screen |

### `cutscenes/`

`scenes.js` describes each scene as data: camera shots, spoken lines, sounds and zombies that act in it. `cutscenePlayer.js` plays them and calls the rest of the game when they are over. `ui/cinema.js` shows the black bars, subtitles and names, and `audio/voiceLines.js` plays the voices with a radio or echo effect. While a scene plays, `game.phase` is `CUTSCENE` and the level stands still. Each scene plays once per visit; the level that needs it asks for it in `startLevel()` (`game/levels.js`), the giant's in `game/zombieSpawner.js`.

### `effects/`: visual effects

`updateEffects.js` runs them all: `particles.js` (sparks, embers), `blood.js` (mist, drops, stains and spreading pools), `fallingAsh.js`, `smoke.js`, `tracers.js` (bullet trails) and `fireEffects.js` (moving flames, flickering light, embers and smoke of the fires). `streetLampEffects.js` and `groundMist.js` make the night: see "Street lamps" below. `muzzleFlash.js` needs no update of its own.

**Street lamps:** every lamp in `world/streetLamps.js` has a painted beam and a painted pool of light. Real light is expensive, so only the few lamps nearest to the view have it (4, or 2 on phones). `streetLampEffects.js` moves these lights from lamp to lamp while they are faded out, and shows the painted pool instead.

Effects never add new meshes during play. They reuse a fixed number, through `core/ringPool.js` or arrays of a fixed size.

### `audio/`

`soundSamples.js` loads the sound files in `assets/sfx/` (several takes of each) and plays them with a small random change of pitch. `soundEffects.js` decides which sound plays for what, how loud, and from which side. `audioEngine.js` is the path to the speakers, with a limiter for many shots at once, and makes the wind with the [Web Audio API](https://developer.mozilla.org/docs/Web/API/Web_Audio_API). `music.js` plays the MP3 and handles muting.

### `camera/`, `input/`, `ui/`

| File | Purpose |
|---|---|
| `camera/cameraController.js` | follow camera, menu camera, death camera |
| `input/controls.js` | keyboard, mouse and menu buttons |
| `input/touchControls.js` | stick, looking and buttons on phones and tablets |
| `input/screens.js` | start, pause, resume, restart |
| `ui/statusPanels.js` | health, stamina, ammo, score, level |
| `ui/combatFeedback.js` | damage numbers, hit marker, damage arrows, red screen edge, crosshair |
| `ui/radar.js` | the minimap |
| `ui/notifications.js` | toasts and the level banner |

The HUD and the menus are ordinary HTML and CSS in `index.html`, on top of the 3D canvas. The metal panel, keys and buttons are pictures in `assets/menu/` behind real text.

**Touch:** `body` has the class `touch` while the game is played by touch. In `index.html`, `touch-only` and `key-only` mark what belongs to one way of playing. Player code never asks which one it is: it reads `getMoveInput()`, `wantsToSprint()` and `mouse.isFiring`. On touch devices `core/adaptiveQuality.js` lowers the resolution and then removes shadows when frames take too long.

## Following one shot through the code

1. `input/controls.js`: a mouse press sets `mouse.isFiring = true`.
2. `player/updatePlayer.js`: on the next frame, `updateWeapon()` calls `tryFire()`.
3. `weapons/shooting.js`: `tryFire()` checks the timers and the ammo, then sends one ray per pellet from the camera through the crosshair.
4. `physics/raycast.js`: `rayToWorld()` finds the nearest wall, and `rayToZombie()` tests each zombie. The nearest hit wins. The top 20% of a zombie is its head and takes double damage.
5. `zombies/zombieDamage.js`: `damageZombie()` lowers the health and pushes the zombie back. At zero, `killZombie()` adds score and may drop an item.
6. `effects/`, `audio/` and `ui/` show the tracer, blood, muzzle flash, sound and damage number.

## three.js concepts, and where they are used

New to three.js? Read [Fundamentals](https://threejs.org/manual/#en/fundamentals) first, then come back to this section.

### The basics

| Concept | What it does here | Used in | Docs |
|---|---|---|---|
| Renderer | draws the scene to the `<canvas>` | `core/renderer.js` | [WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer.html) |
| Tone mapping and colour space | film-like contrast; canvas textures are marked as sRGB | `core/renderer.js`, `graphics/canvasTexture.js` | [Color management](https://threejs.org/manual/#en/color-management) |
| Scene | the root that holds everything that is drawn | `core/renderer.js` | [Scene](https://threejs.org/docs/pages/Scene.html) |
| Camera | the player's view; its field of view widens while sprinting | `core/renderer.js`, `camera/cameraController.js` | [PerspectiveCamera](https://threejs.org/docs/pages/PerspectiveCamera.html), [Cameras](https://threejs.org/manual/#en/cameras) |
| Fog | the blue haze that zombies come out of | `core/renderer.js` | [Fog](https://threejs.org/docs/pages/Fog.html), [Fog manual](https://threejs.org/manual/#en/fog) |
| Timer | measures the time between frames | `main.js` | [Timer](https://threejs.org/docs/pages/Timer.html) |
| Resizing | updates the camera and renderer with the window | `core/renderer.js` | [Responsive design](https://threejs.org/manual/#en/responsive) |

### Objects and the scene graph

| Concept | What it does here | Used in | Docs |
|---|---|---|---|
| Mesh | a shape plus a material: almost everything you see | `world/worldGroup.js` | [Mesh](https://threejs.org/docs/pages/Mesh.html) |
| Object3D and Group | objects have parents, and children move along with them: wheels with a car, hands with an arm | `world/vehicles.js`, `graphics/boxFigure.js` | [Object3D](https://threejs.org/docs/pages/Object3D.html), [Group](https://threejs.org/docs/pages/Group.html), [Scene graph](https://threejs.org/manual/#en/scenegraph) |
| World position | where a child really is, such as the gun's muzzle or the hand bone | `player/playerModel.js` | [Object3D.getWorldPosition](https://threejs.org/docs/pages/Object3D.html#getWorldPosition) |
| InstancedMesh | draws 420 rocks in a single call, or all the leaves of a tree | `world/debris.js`, `world/trees.js`, `world/southBarricade.js` | [InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html) |
| Line | cables | `world/hangingCurve.js` | [Line](https://threejs.org/docs/pages/Line.html), [LineBasicMaterial](https://threejs.org/docs/pages/LineBasicMaterial.html) |
| Points | sparks and ash: thousands of dots in one object | `effects/particles.js`, `effects/fallingAsh.js` | [Points](https://threejs.org/docs/pages/Points.html), [PointsMaterial](https://threejs.org/docs/pages/PointsMaterial.html) |
| Sprite | smoke: a flat picture that always faces the camera | `effects/smoke.js` | [Sprite](https://threejs.org/docs/pages/Sprite.html), [SpriteMaterial](https://threejs.org/docs/pages/SpriteMaterial.html) |

### Geometry

| Concept | What it does here | Used in | Docs |
|---|---|---|---|
| Built-in shapes | buildings, cars, items | `world/`, `pickups/pickupModels.js` | [Primitives](https://threejs.org/manual/#en/primitives), [BoxGeometry](https://threejs.org/docs/pages/BoxGeometry.html), [CylinderGeometry](https://threejs.org/docs/pages/CylinderGeometry.html), [PlaneGeometry](https://threejs.org/docs/pages/PlaneGeometry.html) |
| BufferGeometry | shapes built point by point: particles, stars | `effects/particles.js`, `core/sky.js` | [BufferGeometry](https://threejs.org/docs/pages/BufferGeometry.html), [Custom BufferGeometry](https://threejs.org/manual/#en/custom-buffergeometry) |
| Attributes and `needsUpdate` | sends changed particle positions to the GPU | `effects/particles.js` | [BufferAttribute](https://threejs.org/docs/pages/BufferAttribute.html), [How to update things](https://threejs.org/manual/#en/how-to-update-things) |
| Vertex colours | the night sky gradient | `core/sky.js` | [Material.vertexColors](https://threejs.org/docs/pages/Material.html#vertexColors) |
| Merging geometry | both zombie eyes as one shape | `graphics/boxFigure.js` | [BufferGeometryUtils](https://threejs.org/docs/pages/module-BufferGeometryUtils.html) |

### Materials and textures

| Concept | What it does here | Used in | Docs |
|---|---|---|---|
| Lit material | most surfaces; `roughness` and `metalness` set the look | `graphics/materials.js` | [MeshStandardMaterial](https://threejs.org/docs/pages/MeshStandardMaterial.html), [Materials](https://threejs.org/manual/#en/materials) |
| Unlit material | things that glow: tracers, the glow around items | `effects/tracers.js`, `pickups/pickupFactory.js` | [MeshBasicMaterial](https://threejs.org/docs/pages/MeshBasicMaterial.html) |
| Emissive colour | the white flash when a zombie is hit | `zombies/zombieAnimation.js` | [MeshStandardMaterial.emissive](https://threejs.org/docs/pages/MeshStandardMaterial.html#emissive) |
| Transparency and blending | additive blending makes overlapping glows brighter | `graphics/flameMaterial.js`, `pickups/pickupFactory.js` | [Material.blending](https://threejs.org/docs/pages/Material.html#blending), [Transparency](https://threejs.org/manual/#en/transparency) |
| Polygon offset | stops road paint from flickering against the road | `world/ground.js`, `effects/blood.js` | [Material.polygonOffset](https://threejs.org/docs/pages/Material.html#polygonOffset) |
| Canvas texture | all surfaces and signs are drawn in code | `graphics/canvasTexture.js` | [CanvasTexture](https://threejs.org/docs/pages/CanvasTexture.html), [Canvas textures](https://threejs.org/manual/#en/canvas-textures) |
| UVs and repeating | the same window size on every building | `graphics/boxUv.js` | [Texture](https://threejs.org/docs/pages/Texture.html), [Textures](https://threejs.org/manual/#en/textures) |

### Light and shadow

| Concept | What it does here | Used in | Docs |
|---|---|---|---|
| Hemisphere light | soft light from the sky and the ground | `core/lighting.js` | [HemisphereLight](https://threejs.org/docs/pages/HemisphereLight.html), [Lights](https://threejs.org/manual/#en/lights) |
| Directional light | the moon | `core/lighting.js` | [DirectionalLight](https://threejs.org/docs/pages/DirectionalLight.html) |
| Shadow map | moon shadows; the shadow area follows the player | `core/lighting.js` | [DirectionalLightShadow](https://threejs.org/docs/pages/DirectionalLightShadow.html), [Shadows](https://threejs.org/manual/#en/shadows) |
| Spot light | the street lamps nearest to the view | `world/streetLamps.js` | [SpotLight](https://threejs.org/docs/pages/SpotLight.html) |
| Environment map | the sky in the puddles; `puddleTexture` says where the road is wet | `core/sky.js`, `world/ground.js` | [PMREMGenerator](https://threejs.org/docs/pages/PMREMGenerator.html) |
| Point light | fires and the muzzle flash | `world/fires.js`, `effects/muzzleFlash.js` | [PointLight](https://threejs.org/docs/pages/PointLight.html) |

### Models and animation

| Concept | What it does here | Used in | Docs |
|---|---|---|---|
| glTF loading | characters, cars, guns, props | `assets/modelLoader.js` | [GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html), [Load a .glTF file](https://threejs.org/manual/#en/load-gltf) |
| Cloning skinned models | each zombie gets its own skeleton | `assets/animatedRig.js` | [SkeletonUtils](https://threejs.org/docs/pages/module-SkeletonUtils.html) |
| Animation mixer | plays the animation clips of one character | `assets/animatedRig.js` | [AnimationMixer](https://threejs.org/docs/pages/AnimationMixer.html), [Animation system](https://threejs.org/manual/#en/animation-system) |
| Animation actions | cross-fades, playback speed, playing once | `assets/animatedRig.js`, `zombies/zombieAnimation.js` | [AnimationAction](https://threejs.org/docs/pages/AnimationAction.html), [AnimationClip](https://threejs.org/docs/pages/AnimationClip.html) |
| Bounding box | measures models so they can be resized | `assets/staticProp.js` | [Box3](https://threejs.org/docs/pages/Box3.html) |
| Disposal | frees the materials of removed zombies | `zombies/zombieFactory.js` | [How to dispose of objects](https://threejs.org/manual/#en/how-to-dispose-of-objects) |

### Maths

| Concept | What it does here | Used in | Docs |
|---|---|---|---|
| Vectors | positions, velocities and directions | everywhere | [Vector3](https://threejs.org/docs/pages/Vector3.html) |
| Rotations | the camera turns left/right first, then up/down (`'YXZ'`) | `camera/cameraController.js` | [Euler](https://threejs.org/docs/pages/Euler.html), [Quaternion](https://threejs.org/docs/pages/Quaternion.html) |
| Projection | puts damage numbers over the right spot on screen | `ui/combatFeedback.js` | [Vector3.project](https://threejs.org/docs/pages/Vector3.html#project), [Aligning HTML with 3D](https://threejs.org/manual/#en/align-html-elements-to-3d) |
| Ray casting | the game uses its own simpler version; this is the built-in one | `physics/raycast.js` | [Raycaster](https://threejs.org/docs/pages/Raycaster.html), [Picking](https://threejs.org/manual/#en/picking) |

## Where to change things

| I want to... | Edit |
|---|---|
| change gun damage or fire rate | `WEAPONS` in `weapons/weaponCatalog.js` |
| make zombies tougher or faster | `ZOMBIE_TYPES` and `getLevelModifiers()` in `zombies/zombieTypes.js` |
| have more zombies per level | the constants at the top of `game/levels.js` |
| change which zombies appear | `pickZombieType()` in `game/zombieSpawner.js` |
| change what an item gives | `rewards` in `pickups/pickupRewards.js` |
| change how often zombies drop items | the constants at the top of `zombies/zombieDamage.js` |
| change player speed, jump or dash | the constants at the top of `player/playerMovement.js` |
| add a building or a tree | `BUILDINGS` in `world/buildings.js`, `TREES` in `world/trees.js` (pink trumpet trees and gulmohars; their colours are in `SPECIES`) |
| add a car | `buildAbandonedVehicles()` in `world/vehicles.js` |
| use another character model | `MODEL_FILES` in `assets/modelLoader.js`; if its clips have other names, also the `play()` calls in `playerModel.js`, `zombieFactory.js` and `zombieAnimation.js` |
| make the night brighter or darker | `AMBIENT_STRENGTH` and the moon in `core/lighting.js`, `LIGHT_INTENSITY` in `effects/streetLampEffects.js` |
| add a rope with bulbs | `ROPES` in `world/stringLights.js` |
| add a street lamp | `LAMP_POSITIONS` in `world/streetLamps.js` |
| make the haze thicker | `HAZE_START` and `HAZE_END` in `core/renderer.js` |
| add a key | `keyActions` in `input/controls.js` |
| add a touch button | a `tap` element in `#touch` (`index.html`) and `connectButton()` in `input/touchControls.js` |

**To add a weapon,** give it an entry in `WEAPONS` and `WEAPON_SLOTS` (`weapons/weaponCatalog.js`), a length in `GUN_LENGTHS` and a model, length and grip in `GUN_MODELS` (`weapons/gunModel.js`), a file in `MODEL_FILES` (`assets/modelLoader.js`), a volume in `GUNSHOT_VOLUMES` (`audio/soundEffects.js`), sound files in `assets/sfx/` with their number in `TAKES` (`audio/soundSamples.js`), and a level in `WEAPON_UNLOCKS` (`game/levels.js`).

**To add a cutscene for a new villain,** put its voice in `assets/voice/` and in `VOICES` (`audio/voiceLines.js`) and add a scene with the zombie's type as its key to `SCENES` (`cutscenes/scenes.js`). It plays when `NEWCOMER_AT_LEVEL` (`zombies/zombieTypes.js`) names that type.

**To add an item,** give it a colour in `pickupTypes.js`, a shape in `pickupModels.js` and a reward in `pickupRewards.js`, then drop it from `game/levels.js` or `zombies/zombieDamage.js`.

**Take care with these:**

- The walkable bridge is described twice: as a mesh in `world/metroViaduct.js` and as a slope in `physics/ground.js`. Change both together.
- Buildings, trees and string lights share one seeded random sequence. Adding a building changes how the trees and string lights look.

## Conventions

- **Names say what a thing is.** Yes/no values start with `is` or `has`, countdowns end in `Timer`, `Cooldown` or `Delay`, and functions start with a verb.
- **Functions called every frame** are named `update...` and take `dt`.
- **Settings are constants at the top of the file,** in capitals.
- **Comments explain why,** not what the line does.
- **Files start with a short summary** and links to the three.js pages that help to understand them.

## Old and new file names

| Before | Now |
|---|---|
| `config.js` | `core/constants.js` |
| `utils.js` | `core/math.js`, `core/dom.js` |
| `core.js` | `core/renderer.js`, `core/lighting.js`, `core/sky.js` |
| `assets.js` | `assets/` |
| `textures.js` | `graphics/canvasTexture.js`, `surfaceTextures.js`, `signTextures.js`, `decalTextures.js`, `boxUv.js` |
| `materials.js` | `graphics/materials.js` |
| `characters.js` | `graphics/boxFigure.js` |
| `collision.js` | `physics/` |
| `world.js` | `world/` |
| `effects.js` | `effects/` |
| `audio.js` | `audio/` |
| `player.js` | `player/`, `state/playerState.js` |
| `zombies.js` | `zombies/`, `state/entities.js` |
| `weapons.js` | `weapons/weaponCatalog.js`, `weapons/gunModel.js` |
| `combat.js` | `weapons/shooting.js`, `weapons/weaponHandling.js`, `physics/raycast.js`, `zombies/zombieDamage.js`, `player/playerDamage.js`, `pickups/pickupRewards.js` |
| `pickups.js` | `pickups/`, `state/entities.js` |
| `game.js` | `game/`, `state/gameState.js` |
| `camera.js` | `camera/cameraController.js` |
| `input.js` | `input/`, `state/inputState.js` |
| `hud.js` | `ui/` |

The most common short names became: `G` → `game`, `P` → `player`, `mat` → `materials`, `M()` → `matteMaterial()`, `V()` → `vec3()`, `addCol()` → `addCollider()`. The zombie type `tank` is now `giant`, the name the game itself uses.
