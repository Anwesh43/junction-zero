// Lightweight collision. Every solid object is a rotated rectangle on the ground with a
// height; people are circles. No physics engine is needed for a game this flat.
import { clamp } from '../core/math.js';

/** @type {{x:number, z:number, halfX:number, halfZ:number, cos:number, sin:number, height:number}[]} */
export const colliders = [];

/**
 * Registers a solid box.
 * @param {number} x centre
 * @param {number} z centre
 * @param {number} halfX half the size along the box's own x axis
 * @param {number} halfZ half the size along the box's own z axis
 * @param {number} rotation turn around the vertical axis, in radians
 */
export function addCollider(x, z, halfX, halfZ, rotation = 0, height = 3) {
  colliders.push({ x, z, halfX, halfZ, cos: Math.cos(rotation), sin: Math.sin(rotation), height });
}

/**
 * If a circle overlaps any box, moves it out along the shortest direction. Only the
 * blocked part of the movement is undone, which is why people slide along walls.
 * @param {THREE.Vector3} position changed in place (x and z only)
 */
export function pushOutOfColliders(position, radius) {
  for (const box of colliders) {
    const offsetX = position.x - box.x;
    const offsetZ = position.z - box.z;

    // Cheap test first: skip boxes that are clearly too far away.
    const range = box.halfX + box.halfZ + radius + 0.5;
    if (Math.abs(offsetX) > range || Math.abs(offsetZ) > range) continue;

    // Work in the box's own axes, where it is not rotated.
    const localX = box.cos * offsetX - box.sin * offsetZ;
    const localZ = box.sin * offsetX + box.cos * offsetZ;

    // Vector from the closest point of the box to the circle's centre.
    const gapX = localX - clamp(localX, -box.halfX, box.halfX);
    const gapZ = localZ - clamp(localZ, -box.halfZ, box.halfZ);
    const distanceSquared = gapX * gapX + gapZ * gapZ;
    if (distanceSquared >= radius * radius) continue;

    let pushX = 0;
    let pushZ = 0;
    if (distanceSquared > 1e-8) {
      const distance = Math.sqrt(distanceSquared);
      pushX = (gapX / distance) * (radius - distance);
      pushZ = (gapZ / distance) * (radius - distance);
    } else {
      // The centre is inside the box: leave through the nearest side.
      const depthX = box.halfX - Math.abs(localX);
      const depthZ = box.halfZ - Math.abs(localZ);
      if (depthX < depthZ) pushX = Math.sign(localX || 1) * (depthX + radius);
      else pushZ = Math.sign(localZ || 1) * (depthZ + radius);
    }

    // Rotate the push back into world axes.
    position.x += box.cos * pushX + box.sin * pushZ;
    position.z += -box.sin * pushX + box.cos * pushZ;
  }
}
