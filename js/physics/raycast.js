// Ray tests used by bullets and by the camera. They check the simple collider boxes instead
// of real triangles, so they are much cheaper than THREE.Raycaster
// (https://threejs.org/docs/pages/Raycaster.html).
import { colliders } from './colliders.js';

/**
 * Distance along the ray to a box, or Infinity if it misses or starts inside the box.
 * Slab method: intersect the ray with each pair of parallel faces and keep the overlap.
 */
function rayToBox(box, origin, direction) {
  const offsetX = origin.x - box.x;
  const offsetZ = origin.z - box.z;
  let entry = -1e9;
  let exit = 1e9;

  const clipToSlab = (start, slope, min, max) => {
    if (Math.abs(slope) < 1e-9) {
      if (start < min || start > max) entry = 1e9; // parallel to the faces and outside them
      return;
    }
    const a = (min - start) / slope;
    const b = (max - start) / slope;
    entry = Math.max(entry, Math.min(a, b));
    exit = Math.min(exit, Math.max(a, b));
  };

  // Horizontal axes are rotated into the box's own space; the vertical axis never is.
  const localX = box.cos * offsetX - box.sin * offsetZ;
  const localZ = box.sin * offsetX + box.cos * offsetZ;
  const localDirectionX = box.cos * direction.x - box.sin * direction.z;
  const localDirectionZ = box.sin * direction.x + box.cos * direction.z;
  clipToSlab(localX, localDirectionX, -box.halfX, box.halfX);
  clipToSlab(origin.y, direction.y, 0, box.height);
  clipToSlab(localZ, localDirectionZ, -box.halfZ, box.halfZ);

  const isHit = exit >= entry && exit >= 0 && entry >= 0;
  return isHit ? entry : Infinity;
}

/** Distance to the first wall or to the road, but never more than maxDistance. */
export function rayToWorld(origin, direction, maxDistance) {
  let nearest = maxDistance;
  for (const box of colliders) nearest = Math.min(nearest, rayToBox(box, origin, direction));
  if (direction.y < 0) nearest = Math.min(nearest, -origin.y / direction.y);
  return nearest;
}

/**
 * Tests a ray against a zombie, treated as an upright cylinder.
 * @returns {{distance:number, heightRatio:number}|null} heightRatio is 0 at the feet, 1 at the top
 */
export function rayToZombie(zombie, origin, direction) {
  const radius = zombie.radius * 1.05; // slightly generous, so close shots feel fair
  const height = zombie.height;
  const offsetX = origin.x - zombie.position.x;
  const offsetZ = origin.z - zombie.position.z;

  // Seen from above, this is a line against a circle: solve a*t² + b*t + c = 0.
  const a = direction.x * direction.x + direction.z * direction.z;
  if (a < 1e-9) return null;
  const b = 2 * (offsetX * direction.x + offsetZ * direction.z);
  const c = offsetX * offsetX + offsetZ * offsetZ - radius * radius;
  const discriminant = b * b - 4 * a * c;
  if (discriminant < 0) return null;

  const root = Math.sqrt(discriminant);
  const entry = (-b - root) / (2 * a);
  const exit = (-b + root) / (2 * a);
  if (exit < 0) return null;

  const hitY = origin.y + direction.y * entry;
  if (hitY >= 0 && hitY <= height) return { distance: entry, heightRatio: hitY / height };

  // The ray may still come down through the top of the cylinder.
  if (hitY > height && direction.y < 0) {
    const topDistance = (height - origin.y) / direction.y;
    if (topDistance >= entry && topDistance <= exit) return { distance: topDistance, heightRatio: 1 };
  }
  return null;
}
