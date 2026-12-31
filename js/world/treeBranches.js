// Grows branches for a tree crown with "space colonisation": points are scattered through the
// space of the crown, and every branch keeps growing towards the free points nearest to it.
// This gives the forks and curves of a real tree. All sizes are in the space of the tree model,
// which is 1 unit high with its middle at 0.
//   The method http://algorithmicbotany.org/papers/colonization.egwood2007.html
//   BufferGeometry https://threejs.org/docs/pages/BufferGeometry.html
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { randomBetween } from '../core/math.js';

const STEP = 0.026; // length of one piece of branch
const REACH = 0.3; // a branch notices free points up to this far away
const TAKEN = 0.045; // a point this close to a branch is used up
const MAX_ROUNDS = 60;
const TWIG_RADIUS = 0.0011;
const MAX_RADIUS = 0.016;
const REFERENCE_AXIS = new THREE.Vector3(0.31, 0.9, 0.23).normalize(); // any direction that few branches follow exactly
const CROTCH = new THREE.Vector3(0, -0.13, 0); // where the model's trunk splits

/** Ends of the thick branches of the tree model, spread out over the crown. */
export function findBranchEnds(treeMesh) {
  const positions = treeMesh.geometry.attributes.position;
  const points = [];
  for (let i = 0; i < positions.count; i++) {
    const point = new THREE.Vector3().fromBufferAttribute(positions, i);
    if (point.y > 0 && point.distanceTo(CROTCH) > 0.3) points.push(point);
  }
  points.sort((a, b) => b.distanceTo(CROTCH) - a.distanceTo(CROTCH));
  const ends = [];
  for (const point of points) {
    if (ends.every((end) => end.distanceTo(point) > 0.12)) ends.push(point);
  }
  return ends;
}

/** Random points in a dome, more of them near its surface, where a tree flowers. */
function scatterTargets({ width, height, base }, count) {
  const targets = [];
  while (targets.length < count) {
    const direction = new THREE.Vector3().randomDirection();
    if (direction.y < -0.25) continue;
    const distance = Math.cbrt(randomBetween(0.12, 1)) * randomBetween(0.88, 1.06);
    targets.push(new THREE.Vector3(
      direction.x * width * distance,
      base + direction.y * height * distance,
      direction.z * width * distance,
    ));
  }
  return targets;
}

/**
 * @param {THREE.Vector3[]} ends where the new branches start
 * @param {{ width: number, height: number, base: number }} crown radii of the dome and the height of its middle
 * @returns {{ position: THREE.Vector3, parent: object|null, children: object[], radius: number }[]}
 */
export function growBranches(ends, crown, targetCount) {
  const nodes = [];
  const addNode = (position, parent) => {
    const node = { position, parent, children: [], radius: TWIG_RADIUS };
    parent?.children.push(node);
    nodes.push(node);
    return node;
  };
  for (const end of ends) {
    // Start inside the model's branch, so that the two overlap.
    const start = addNode(end.clone().lerp(CROTCH, 0.12), null);
    addNode(end.clone(), start);
  }

  let targets = scatterTargets(crown, targetCount).map((position) => ({ position, nearest: null, distance: Infinity }));
  let checked = 0;
  for (let round = 0; round < MAX_ROUNDS && targets.length; round++) {
    // Only the pieces added in the last round can be nearer than what was found before.
    for (const target of targets) {
      for (let i = checked; i < nodes.length; i++) {
        const distance = target.position.distanceTo(nodes[i].position);
        if (distance < target.distance) Object.assign(target, { distance, nearest: nodes[i] });
      }
    }
    checked = nodes.length;
    targets = targets.filter(({ distance }) => distance > TAKEN);

    const pulls = new Map();
    for (const { position, nearest, distance } of targets) {
      if (distance > REACH) continue;
      const pull = pulls.get(nearest) ?? new THREE.Vector3();
      pulls.set(nearest, pull.add(position.clone().sub(nearest.position).normalize()));
    }
    for (const [node, pull] of pulls) {
      if (node.children.length > 2) continue;
      const direction = pull.normalize();
      // Keep some of the old direction, so that branches bend instead of zigzagging.
      if (node.parent) direction.addScaledVector(node.position.clone().sub(node.parent.position).normalize(), 0.6);
      direction.add(new THREE.Vector3().randomDirection().multiplyScalar(0.25)).normalize();
      addNode(node.position.clone().addScaledVector(direction, STEP), node);
    }
    if (nodes.length === checked) break;
  }

  // Smooth the zigzag: move each piece towards the middle of its neighbours along the branch.
  for (let pass = 0; pass < 2; pass++) {
    for (const { position, parent, children } of nodes) {
      if (!parent?.parent || !children.length) continue;
      position.lerp(parent.position.clone().add(children[0].position).multiplyScalar(0.5), 0.5);
    }
  }

  // A branch is as thick as the twigs it carries together. Children always come after parents.
  for (let i = nodes.length - 1; i >= 0; i--) {
    const { children } = nodes[i];
    if (!children.length) continue;
    const area = children.reduce((sum, child) => sum + child.radius ** 2.2, 0);
    nodes[i].radius = Math.min(area ** (1 / 2.2) * 1.02, MAX_RADIUS);
  }
  return nodes;
}

/** One mesh of tapering tubes for all branches. */
export function createBranchGeometry(nodes) {
  const positions = [];
  const direction = new THREE.Vector3();
  const side = new THREE.Vector3();
  const otherSide = new THREE.Vector3();
  const addCorner = ({ position }, radius, angle) => {
    const across = Math.cos(angle) * radius;
    const up = Math.sin(angle) * radius;
    positions.push(
      position.x + side.x * across + otherSide.x * up,
      position.y + side.y * across + otherSide.y * up,
      position.z + side.z * across + otherSide.z * up,
    );
  };
  for (const node of nodes) {
    if (!node.parent) continue;
    direction.subVectors(node.position, node.parent.position).normalize();
    // The same rule for every piece keeps the corners of neighbouring pieces close together.
    side.crossVectors(REFERENCE_AXIS, direction).normalize();
    otherSide.crossVectors(direction, side);
    const sides = node.radius > 0.004 ? 6 : 3;
    const startRadius = Math.min(node.parent.radius, node.radius * 1.35);
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const b = ((i + 1) / sides) * Math.PI * 2;
      addCorner(node.parent, startRadius, a);
      addCorner(node.parent, startRadius, b);
      addCorner(node, node.radius, a);
      addCorner(node, node.radius, a);
      addCorner(node.parent, startRadius, b);
      addCorner(node, node.radius, b);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const merged = mergeVertices(geometry, 1e-5);
  merged.computeVertexNormals();
  return merged;
}
