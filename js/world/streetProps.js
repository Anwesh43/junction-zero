// Cones, barriers, trash bags and tyres, left where survivors once tried to hold the junction.
// They only exist as glTF models, so this runs after the models have loaded.
import { createStaticProp } from '../assets/staticProp.js';
import { randomBetween } from '../core/math.js';
import { addCollider } from '../physics/colliders.js';
import { world } from './worldGroup.js';

const CONE_POSITIONS = [
  [-4, -14], [-1.5, -14.5], [2, -14.2], [5, -13.8], [14.5, 3], [14.2, -2], [-14.5, 1.5], [-14, -3],
];

const BARRIERS = [
  { x: -6, z: -19, rotation: 0.1 },
  { x: 6.5, z: -20, rotation: -0.15 },
  { x: 19, z: -6, rotation: Math.PI / 2 },
  { x: -19, z: 6, rotation: Math.PI / 2 + 0.2 },
  { x: -20, z: -5, rotation: Math.PI / 2 },
];

const TRASH_BAGS = [
  { x: -12.6, z: -9, modelKey: 'trashBagSmall' },
  { x: -12.4, z: -7.8, modelKey: 'trashBagLarge' },
  { x: 12.6, z: 9, modelKey: 'trashBagSmall' },
  { x: 11.9, z: 18, modelKey: 'trashBagLarge' },
  { x: -12.5, z: 24, modelKey: 'trashBagSmall' },
  { x: 13, z: -40, modelKey: 'trashBagLarge' },
  { x: -30, z: -12.4, modelKey: 'trashBagSmall' },
];

const TYRE_STACK_POSITIONS = [[13.2, -8], [-13.2, 10], [30, 12.6]];

const randomRotation = () => randomBetween(0, 6);

/** Places a prop. Returns false when its model did not load. */
function placeProp(modelKey, x, z, rotation, size) {
  const prop = createStaticProp(modelKey, size);
  if (!prop) return false;
  prop.position.set(x, 0, z);
  prop.rotation.y = rotation;
  world.add(prop);
  return true;
}

export function scatterStreetProps() {
  for (const [x, z] of CONE_POSITIONS) placeProp('trafficCone', x, z, randomRotation(), { height: 0.75 });

  for (const { x, z, rotation } of BARRIERS) {
    const isPlaced = placeProp('trafficBarrier', x, z, rotation, { length: 2.4, axis: 'x' });
    if (isPlaced) addCollider(x, z, 1.2, 0.35, rotation, 1);
  }

  for (const { x, z, modelKey } of TRASH_BAGS) placeProp(modelKey, x, z, randomRotation(), { height: 0.8 });

  for (const [x, z] of TYRE_STACK_POSITIONS) {
    const rotation = randomRotation();
    const isPlaced = placeProp('tyreStack', x, z, rotation, { height: 1.2 });
    if (isPlaced) addCollider(x, z, 0.6, 0.6, rotation, 1.2);
  }
}
