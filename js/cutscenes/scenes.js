// The cutscenes as data. cutscenePlayer.js plays them.
//
// Times are in seconds from the start of the scene. A scene has:
//   seconds  its length
//   actors   zombies that only exist in this scene: { type, x, z, heading, speed, startAt }.
//            Without x and z the actor walks on the stage: the empty road furthest from the player.
//   shots    camera positions, each lasting until the next one starts:
//            `from` and `at` are [start, end] points of the camera and of what it looks at.
//            `frame` says what the points are measured from:
//              'world'  the junction
//              'hero'   the hero:  +x is their left, +z is in front of them
//              'actor'  the first actor, moving with it. The unit is a metre for a zombie of normal
//                       size and grows with it, so that a giant fills the picture in the same way
//              'stage'  like 'actor', but stays where the actor started
//            `followActor` keeps the camera turned to the actor instead of using `at`.
//   lines    spoken words with their subtitle
//   sounds   { at, name } with a key of SCENE_SOUNDS in cutscenePlayer.js
//   title    name of the new villain
const ASHA = 'ASHA (RADIO)';
const HERO = 'YOU';

const lastWords = (at, voice, text) => [{ at, voice, text, speaker: 'BEFORE THE FALL', effect: 'echo' }];
const steps = (name, ...times) => times.map((at) => ({ at, name }));

export const SCENES = {
  intro: {
    seconds: 24.5,
    actors: [
      { type: 'walker', x: -2.5, z: -31, heading: 0, speed: 0.8, startAt: 17 },
      { type: 'walker', x: 1.5, z: -35, heading: 0, speed: 0.9, startAt: 17 },
      { type: 'walker', x: 4.5, z: -29, heading: 0, speed: 0.75, startAt: 17 },
    ],
    shots: [
      { start: 0, frame: 'world', from: [[-74, 5, -7], [-66, 3.6, -6.5]], at: [[-56, 2.5, 2], [-52, 2.4, 1]], fov: 48 },
      { start: 5.3, frame: 'hero', from: [[-1.5, 1.5, -3.6], [-1.1, 1.55, -2.7]], at: [[0.6, 1.5, 4], [0.6, 1.5, 4]], fov: 50 },
      { start: 9, frame: 'hero', from: [[1.3, 1.6, 2.7], [0.9, 1.62, 2.1]], at: [[0, 1.5, 0], [0, 1.52, 0]], fov: 34 },
      { start: 13.2, frame: 'hero', from: [[-1.7, 1.35, 1.1], [-1.4, 1.35, 1.2]], at: [[0, 1.3, 0.35], [0, 1.3, 0.35]], fov: 34 },
      { start: 17.4, frame: 'world', from: [[0.5, 1.5, -8], [0.5, 1.5, -10]], at: [[0.8, 1.6, -30], [0.8, 1.6, -30]], fov: 26 },
      { start: 20, frame: 'hero', from: [[0.9, 0.7, 2.6], [0.7, 0.8, 2.1]], at: [[0, 1.4, 0], [0, 1.45, 0]], fov: 40 },
    ],
    lines: [
      { at: 0.9, voice: 'intro_1', speaker: ASHA, effect: 'radio', text: 'Hello? Anyone at 100 Feet Road? Please, answer!' },
      { at: 5.7, voice: 'intro_2', speaker: HERO, text: "I'm here. The junction is still standing." },
      { at: 9.3, voice: 'intro_3', speaker: ASHA, effect: 'radio', text: 'We have forty people in the metro station. We need time, sir.' },
      { at: 13.5, voice: 'intro_4', speaker: HERO, text: 'How much time?' },
      { at: 15.5, voice: 'intro_5', speaker: ASHA, effect: 'radio', text: 'Till morning.' },
      { at: 20.4, voice: 'intro_6', speaker: HERO, text: 'Then nobody crosses this road tonight.' },
    ],
    sounds: [{ at: 17.5, name: 'horde' }, { at: 23, name: 'reload' }],
  },

  walker: {
    seconds: 8,
    title: { at: 5.6, name: 'THE TECHIE' },
    actors: [{ type: 'walker', speed: 0.9 }],
    shots: [
      { start: 0, frame: 'actor', from: [[0.9, 0.25, 2.6], [0.8, 0.25, 2.2]], at: [[0, 0.35, 0], [0, 0.4, 0]], fov: 40 },
      { start: 2.4, frame: 'actor', from: [[-0.9, 1.75, -2.4], [-0.7, 1.7, -2]], at: [[0.3, 1.35, 3], [0.3, 1.35, 3]], fov: 48 },
      { start: 4.8, frame: 'actor', from: [[0.5, 1.5, 2.8], [0.3, 1.55, 1.8]], at: [[0, 1.45, 0], [0, 1.5, 0]], fov: 38 },
    ],
    lines: lastWords(1, 'techie', "One last call, then I'm going home. Promise."),
    sounds: [{ at: 5.7, name: 'groan' }],
  },

  brute: {
    seconds: 7.5,
    title: { at: 4.8, name: 'THE CONDUCTOR' },
    actors: [{ type: 'brute', speed: 1.1 }],
    shots: [
      { start: 0, frame: 'stage', from: [[0.7, 0.2, 5], [0.7, 0.2, 5]], at: [[0, 0.6, 1], [0, 0.8, 1]], fov: 42 },
      { start: 2.3, frame: 'actor', from: [[2.6, 1.1, 0.9], [2.4, 1.2, 1.5]], at: [[0, 1.1, 0], [0, 1.2, 0]], fov: 42 },
      { start: 4.4, frame: 'actor', from: [[-0.6, 0.5, 2.7], [-0.4, 0.6, 2.1]], at: [[0, 1.25, 0], [0, 1.35, 0]], fov: 46 },
    ],
    lines: lastWords(0.9, 'conductor', 'Last stop! Everybody get down! Run!'),
    sounds: [...steps('heavyStep', 0.4, 1.3, 2.2, 3.1, 4, 4.9), { at: 5, name: 'deepGroan' }],
  },

  runner: {
    seconds: 6.8,
    title: { at: 4.4, name: 'THE RUNNER' },
    actors: [{ type: 'runner', speed: 4.6, stepBack: 20 }],
    shots: [
      { start: 0, frame: 'stage', from: [[1.5, 0.7, 7.5], [1.5, 0.7, 7.5]], followActor: true, fov: 50 },
      { start: 2.2, frame: 'actor', from: [[-2.8, 1.1, 0.4], [-2.6, 1.1, 1]], at: [[0, 1.05, 0.2], [0, 1.05, 0.2]], fov: 44 },
      { start: 4.2, frame: 'actor', from: [[0.4, 1.2, 3.4], [0.2, 1.3, 2.1]], at: [[0, 1.25, 0], [0, 1.3, 0]], fov: 44 },
    ],
    lines: lastWords(0.7, 'runner', "Just one more kilometre. Don't stop. Don't stop!"),
    sounds: [{ at: 4.7, name: 'groan' }],
  },

  constable: {
    seconds: 7.5,
    title: { at: 4.9, name: 'THE CONSTABLE' },
    actors: [{ type: 'constable', speed: 0.9 }],
    shots: [
      { start: 0, frame: 'actor', from: [[-1.5, 0.7, 1.4], [-1.4, 0.8, 1.7]], at: [[-0.35, 0.8, 0.2], [-0.35, 0.9, 0.2]], fov: 36 },
      { start: 2.3, frame: 'actor', from: [[1, 1.8, -2.5], [0.8, 1.75, -2.1]], at: [[-0.2, 1.4, 3], [-0.2, 1.4, 3]], fov: 46 },
      { start: 4.5, frame: 'actor', from: [[-0.4, 1.3, 2.8], [-0.25, 1.4, 1.9]], at: [[0, 1.45, 0], [0, 1.5, 0]], fov: 38 },
    ],
    lines: lastWords(0.8, 'constable', 'Stay behind me! Nobody gets past this barricade!'),
    sounds: [{ at: 5, name: 'groan' }],
  },

  vendor: {
    seconds: 8,
    title: { at: 5.4, name: 'THE VENDOR' },
    actors: [{ type: 'vendor', speed: 0.7 }],
    shots: [
      { start: 0, frame: 'actor', from: [[-1.5, 0.8, 1.3], [-1.3, 0.75, 1.2]], at: [[-0.4, 0.65, 0.1], [-0.4, 0.65, 0.1]], fov: 36 },
      { start: 2.7, frame: 'actor', from: [[2.6, 1.3, 1.4], [2.3, 1.3, 1.8]], at: [[0, 1, 0], [0, 1.05, 0]], fov: 42 },
      { start: 5, frame: 'actor', from: [[0.5, 1.45, 2.8], [0.3, 1.5, 1.9]], at: [[0, 1.4, 0], [0, 1.45, 0]], fov: 38 },
    ],
    lines: lastWords(0.9, 'vendor', 'Take the food, no money needed. Just go, child.'),
    sounds: [{ at: 5.5, name: 'groan' }],
  },

  giant: {
    seconds: 11,
    title: { at: 4.9, name: 'THE GIANT' },
    actors: [{ type: 'giant', speed: 1.5, startAt: 3.4 }],
    shots: [
      { start: 0, frame: 'hero', from: [[0.9, 1.5, 2.6], [0.7, 1.55, 2.1]], at: [[0, 1.5, 0], [0, 1.5, 0]], fov: 36 },
      { start: 3.8, frame: 'stage', from: [[0.6, 0.2, 4.2], [0.6, 0.2, 4.6]], at: [[0, 0.9, 0], [0, 1.15, 1.4]], fov: 54 },
      { start: 7.4, frame: 'hero', from: [[-1.2, 0.8, 2.3], [-0.9, 0.9, 1.9]], at: [[0, 1.45, 0], [0, 1.5, 0]], fov: 38 },
    ],
    lines: [
      { at: 0.9, voice: 'giant_1', speaker: ASHA, effect: 'radio', text: 'Sir... what is that sound?' },
      { at: 8, voice: 'giant_2', speaker: HERO, text: 'Lock the station doors.' },
    ],
    sounds: [...steps('giantStep', 0.4, 1.9, 3.4, 4.6, 5.8, 7, 8.4, 9.9), { at: 5, name: 'giantGroan' }],
  },
};
