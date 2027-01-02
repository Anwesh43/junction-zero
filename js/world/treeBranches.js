// Grows trees: a slim trunk that forks into limbs, and then the finer branches with "space colonisation": points are scattered through the
// space of the crown, and every branch keeps growing towards the free points nearest to it.
// This gives the forks and curves of a real tree. A tree is about 1 unit high, with its
// middle at 0; world/trees.js makes it larger.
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
const MAX_RADIUS = 0.014;
const REFERENCE_AXIS = new THREE.Vector3(0.31, 0.9, 0.23).normalize(); // any direction that few branches follow exactly
const THICKNESS_EXPONENT = 2.7; // how fast branches get thicker towards the trunk; higher = slimmer

const GROUND = -0.5;
const TRUNK_LENGTH = 0.17;
const ROOT_FLARE = { height: 0.06, widening: 0.7 }; // the trunk widens where it meets the ground
/** The forks that every tree starts with. `lean`: 0 = on upwards, 1 = sideways. */
const FORKS = [
  { branches: 3, length: 0.2, lean: 0.62 },
  { branches: 2, length: 0.15, lean: 0.5 },
  { branches: 2, length: 0.1, lean: 0.45 },
];

/** Adds a slightly crooked branch, piece by piece, and returns its last piece. */
function addLimb(start, direction, length, addNode) {
  let node = start;
  const heading = direction.clone();
  for (let grown = 0; grown < length; grown += STEP) {
    heading.add(new THREE.Vector3().randomDirection().multiplyScalar(0.13));
    heading.y += 0.03; // bend up towards the light
    heading.normalize();
    node = addNode(node.position.clone().addScaledVector(heading, STEP), node);
  }
  return { node, heading };
}

/** A slim trunk that forks low above the ground into long limbs. */
function addTrunkAndLimbs(addNode) {
  const root = addNode(new THREE.Vector3(0, GROUND, 0), null);
  const up = new THREE.Vector3(randomBetween(-0.12, 0.12), 1, randomBetween(-0.12, 0.12)).normalize();
  let tips = [addLimb(root, up, TRUNK_LENGTH, addNode)];
  for (const { branches, length, lean } of FORKS) {
    tips = tips.flatMap(({ node, heading }) => {
      const turn = randomBetween(0, Math.PI * 2);
      return Array.from({ length: branches }, (_, i) => {
        const angle = turn + ((i + randomBetween(-0.15, 0.15)) / branches) * Math.PI * 2;
        const sideways = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
        return addLimb(node, heading.clone().lerp(sideways, lean).normalize(), length * randomBetween(0.85, 1.2), addNode);
      });
    });
  }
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
 * @param {{ width: number, height: number, base: number }} crown radii of the dome and the height of its middle
 * @returns {{ position: THREE.Vector3, parent: object|null, children: object[], radius: number }[]}
 */
export function growTree(crown, targetCount) {
  const nodes = [];
  const addNode = (position, parent) => {
    const node = { position, parent, children: [], radius: TWIG_RADIUS };
    parent?.children.push(node);
    nodes.push(node);
    return node;
  };
  addTrunkAndLimbs(addNode);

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
    const area = children.reduce((sum, child) => sum + child.radius ** THICKNESS_EXPONENT, 0);
    nodes[i].radius = Math.min(area ** (1 / THICKNESS_EXPONENT) * 1.003, MAX_RADIUS);
  }
  for (const node of nodes) {
    const nearGround = Math.max(0, 1 - (node.position.y - GROUND) / ROOT_FLARE.height);
    node.radius *= 1 + ROOT_FLARE.widening * nearGround ** 2;
  }
  return nodes;
}

const sideCount = (radius) => (radius > 0.006 ? 10 : radius > 0.003 ? 6 : 3);

/**
 * Gives every node a ring: two directions across the branch. Each ring is the one below it, tilted as
 * little as possible, so that the surface between them does not twist.
 */
function addRings(nodes) {
  for (const node of nodes) {
    const { position, parent, children } = node;
    node.mainChild = children.reduce((thickest, child) => (child.radius > (thickest?.radius ?? 0) ? child : thickest), null);
    const along = new THREE.Vector3();
    if (parent) along.add(position.clone().sub(parent.position).normalize());
    if (node.mainChild) along.add(node.mainChild.position.clone().sub(position).normalize());
    along.normalize();
    const reference = parent?.side ?? REFERENCE_AXIS;
    node.side = reference.clone().addScaledVector(along, -reference.dot(along)).normalize();
    node.otherSide = new THREE.Vector3().crossVectors(along, node.side);
  }
}

/** One mesh of tapering tubes for all branches, with slightly uneven bark. */
export function createBranchGeometry(nodes) {
  addRings(nodes);
  const positions = [];
  const addCorner = (centre, { side, otherSide }, radius, angle) => {
    const across = Math.cos(angle) * radius;
    const up = Math.sin(angle) * radius;
    positions.push(
      centre.x + side.x * across + otherSide.x * up,
      centre.y + side.y * across + otherSide.y * up,
      centre.z + side.z * across + otherSide.z * up,
    );
  };
  for (const node of nodes) {
    const { parent, position, radius } = node;
    if (!parent) continue;
    // The main branch goes on from the ring of its parent. A side branch starts with its own, inside the parent.
    const goesOn = parent.mainChild === node;
    const startRing = goesOn ? parent : node;
    const startRadius = goesOn ? parent.radius : Math.min(parent.radius, radius * 1.35);
    const sides = sideCount(goesOn ? parent.radius : radius);
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const b = ((i + 1) / sides) * Math.PI * 2;
      addCorner(parent.position, startRing, startRadius, a);
      addCorner(parent.position, startRing, startRadius, b);
      addCorner(position, node, radius, a);
      addCorner(position, node, radius, a);
      addCorner(parent.position, startRing, startRadius, b);
      addCorner(position, node, radius, b);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const merged = mergeVertices(geometry, 1e-5);
  merged.computeVertexNormals();
  const shades = Array.from({ length: merged.attributes.position.count }, () => randomBetween(0.72, 1.12));
  merged.setAttribute('color', new THREE.Float32BufferAttribute(shades.flatMap((shade) => [shade, shade, shade]), 3));
  return merged;
}
