// Plays the scenes of scenes.js with the characters and the street of the game. Meanwhile
// game.phase is CUTSCENE: the player, the zombies and all timers of the level stand still.
import { playVoice, stopVoice } from '../audio/voiceLines.js';
import { setMusicDucked } from '../audio/music.js';
import { soundEffects } from '../audio/soundEffects.js';
import { centreMoonOn, setAmbientBoost } from '../core/lighting.js';
import { clamp, vec3 } from '../core/math.js';
import { camera, DEFAULT_FOV } from '../core/renderer.js';
import { centreSkyOnCamera } from '../core/sky.js';
import { rayToWorld } from '../physics/raycast.js';
import { animatePlayerModel, placePlayerModel } from '../player/playerModel.js';
import { zombies } from '../state/entities.js';
import { addCameraTrauma, game, GamePhase, view } from '../state/gameState.js';
import { player } from '../state/playerState.js';
import { hideCinema, hideVillainName, setCurtain, showCinema, showSubtitle, showVillainName } from '../ui/cinema.js';
import { animateLivingZombie } from '../zombies/zombieAnimation.js';
import { removeZombie, spawnZombie } from '../zombies/zombieFactory.js';
import { STANDARD_ZOMBIE_HEIGHT } from '../zombies/zombieTypes.js';
import { SCENES } from './scenes.js';

const SKIP_GRACE_SECONDS = 0.7; // so that a key pressed in the middle of a fight does not skip the scene
const FADE_SECONDS = 0.45;
const SUBTITLE_SECONDS_PER_LETTER = 0.065;
const SUBTITLE_MIN_SECONDS = 1.8;
const WALL_MARGIN = 0.25;
const HERO_CHEST = 1.4;
const AMBIENT_BOOST = 1.45;
const NAME_SECONDS = 2.2;

/** Empty stretches of road on which a new villain is shown. */
const STAGES = [
  { x: 0, z: -24, heading: 0 }, // north road, walking to the junction
  { x: -34, z: 0, heading: Math.PI / 2 }, // west road
];

const SCENE_SOUNDS = {
  horde: () => soundEffects.levelStart(),
  reload: () => soundEffects.reload(),
  groan: () => soundEffects.sceneGroan(1),
  deepGroan: () => soundEffects.sceneGroan(1.3),
  giantGroan: () => soundEffects.sceneGroan(1.7),
  heavyStep: () => shakingStep(0.3, 0.5),
  giantStep: () => shakingStep(0.55, 1),
};

function shakingStep(trauma, volume) {
  soundEffects.heavyStep(volume);
  addCameraTrauma(trauma);
}

const seenScenes = new Set(); // "Try again" does not repeat them
let queue = [];
let finish = null;
let current = null; // { scene, time, actors, stage, cues }
let hiddenZombies = [];

/** A point given relative to something that stands at `origin` and faces `heading`. */
function toWorld([x, y, z], origin, heading, scale = 1) {
  const sin = Math.sin(heading);
  const cos = Math.cos(heading);
  return vec3(
    origin.x + (x * cos + z * sin) * scale,
    origin.y + y * scale,
    origin.z + (z * cos - x * sin) * scale,
  );
}

function pickStage() {
  const distanceToPlayer = ({ x, z }) => Math.hypot(x - player.position.x, z - player.position.z);
  return STAGES.reduce((best, stage) => (distanceToPlayer(stage) > distanceToPlayer(best) ? stage : best));
}

function createActor(description, stage) {
  const { type, speed, startAt = 0, stepBack = 0 } = description;
  const heading = description.heading ?? stage.heading;
  const start = toWorld([0, 0, -stepBack], vec3(description.x ?? stage.x, 0, description.z ?? stage.z), heading);
  const zombie = spawnZombie(type, start.x, start.z);
  zombie.facingAngle = heading;
  return { zombie, heading, speed, startAt, start };
}

function startScene(id) {
  const scene = SCENES[id];
  seenScenes.add(id);
  const stage = pickStage();
  hiddenZombies = zombies.filter(({ root }) => root.visible);
  for (const { root } of hiddenZombies) root.visible = false;

  const cues = [
    ...scene.lines.map((line) => ({ at: line.at, run: () => speak(line) })),
    ...scene.sounds.map(({ at, name }) => ({ at, run: SCENE_SOUNDS[name] })),
  ];
  if (scene.title) {
    const { at, name } = scene.title;
    cues.push({ at, run: () => showVillainName(name) }, { at: at + NAME_SECONDS, run: hideVillainName });
  }
  cues.sort((a, b) => a.at - b.at);

  current = { scene, stage, cues, time: 0, subtitleEnd: 0, actors: [] };
  current.actors = scene.actors.map((description) => createActor(description, stage));
  game.cameraTrauma = 0;
  showCinema();
}

function endScene() {
  stopVoice();
  for (const { zombie } of current.actors) removeZombie(zombie);
  for (const { root } of hiddenZombies) root.visible = true;
  hiddenZombies = [];
  current = null;
}

function speak({ voice, effect, speaker, text }) {
  playVoice(voice, effect);
  showSubtitle(speaker, text);
  current.subtitleEnd = current.time + Math.max(SUBTITLE_MIN_SECONDS, text.length * SUBTITLE_SECONDS_PER_LETTER) + 0.6;
}

/**
 * Plays the scenes that have not been seen yet, one after the other, and then calls `onEnd`.
 * Calls it at once when there is nothing to play.
 * @param {string[]} ids keys of SCENES
 */
export function playCutscenes(ids, onEnd) {
  queue = ids.filter((id) => SCENES[id] && !seenScenes.has(id));
  if (!queue.length) {
    onEnd();
    return;
  }
  const phaseBefore = game.phase;
  finish = () => {
    hideCinema();
    setMusicDucked(false);
    setAmbientBoost(1);
    game.cameraTrauma = 0;
    camera.fov = DEFAULT_FOV;
    camera.updateProjectionMatrix();
    game.phase = phaseBefore;
    onEnd();
  };
  game.phase = GamePhase.CUTSCENE;
  setMusicDucked(true);
  setAmbientBoost(AMBIENT_BOOST);
  startScene(queue.shift());
}

function goToNextScene() {
  endScene();
  if (queue.length) startScene(queue.shift());
  else finish();
}

/** Ends the current scene early. */
export function skipCutscene() {
  if (current && current.time > SKIP_GRACE_SECONDS) goToNextScene();
}

function moveActors(dt) {
  for (const { zombie, heading, speed, startAt } of current.actors) {
    const currentSpeed = current.time >= startAt ? speed : 0;
    const direction = { x: Math.sin(heading), z: Math.cos(heading) };
    zombie.position.x += direction.x * currentSpeed * dt;
    zombie.position.z += direction.z * currentSpeed * dt;
    animateLivingZombie(zombie, { speed: currentSpeed, direction }, dt);
  }
}

/** Where the points of a shot are measured from. */
function getFrame(name) {
  if (name === 'world') return { origin: vec3(), heading: 0, scale: 1 };
  if (name === 'hero') return { origin: player.position, heading: view.yaw + Math.PI, scale: 1 };
  const [{ zombie, heading, start }] = current.actors;
  const scale = zombie.height / STANDARD_ZOMBIE_HEIGHT;
  return { origin: name === 'stage' ? start : zombie.position, heading, scale };
}

/** Moves the camera closer to the hero when a wall is in between. */
function keepOutOfWalls(position) {
  const chest = player.position.clone();
  chest.y += HERO_CHEST;
  const direction = position.clone().sub(chest);
  const distance = direction.length();
  direction.normalize();
  const free = rayToWorld(chest, direction, distance + WALL_MARGIN) - WALL_MARGIN;
  if (free < distance) position.copy(chest).addScaledVector(direction, Math.max(0.5, free));
}

function updateCamera(dt) {
  const { scene, time, actors } = current;
  const index = scene.shots.findLastIndex(({ start }) => start <= time);
  const shot = scene.shots[index];
  const end = scene.shots[index + 1]?.start ?? scene.seconds;
  const progress = clamp((time - shot.start) / (end - shot.start), 0, 1);

  const { origin, heading, scale } = getFrame(shot.frame);
  const pointAt = ([from, to]) => vec3(...from).lerp(vec3(...to), progress).toArray();
  camera.position.copy(toWorld(pointAt(shot.from), origin, heading, scale));
  if (shot.frame === 'hero') keepOutOfWalls(camera.position);
  const target = shot.followActor
    ? actors[0].zombie.position.clone().add(vec3(0, scale, 0))
    : toWorld(pointAt(shot.at), origin, heading, scale);
  camera.lookAt(target);

  // Steps of heavy zombies shake the picture; between them it moves a little, as if held by hand.
  game.cameraTrauma = Math.max(0, game.cameraTrauma - dt * 1.4);
  const shake = game.cameraTrauma ** 2;
  camera.rotateX(Math.sin(time * 1.1) * 0.003 + Math.sin(time * 61) * shake * 0.03);
  camera.rotateZ(Math.sin(time * 0.8 + 1) * 0.003 + Math.sin(time * 47) * shake * 0.03);

  camera.fov = shot.fov;
  camera.updateProjectionMatrix();
  centreSkyOnCamera();
  centreMoonOn(Math.round(target.x / 2) * 2, Math.round(target.z / 2) * 2);
}

/** Runs instead of the normal game while a scene plays. */
export function updateCutscene(dt) {
  current.time += dt;
  const { scene, time, cues } = current;
  while (cues.length && cues[0].at <= time) cues.shift().run();
  if (current.subtitleEnd && time > current.subtitleEnd) {
    current.subtitleEnd = 0;
    showSubtitle('', '');
  }
  placePlayerModel();
  animatePlayerModel(dt, vec3(), false);
  moveActors(dt);
  updateCamera(dt);
  setCurtain(Math.max(1 - time / FADE_SECONDS, 1 - (scene.seconds - time) / FADE_SECONDS));
  if (time >= scene.seconds) goToNextScene();
}
