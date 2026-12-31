// Flowering street trees of Bengaluru along the walkways: pink trumpet trees and red gulmohars.
// Each is first a trunk, four branches and blobs of colour; once the models have loaded,
// upgradeTrees() swaps in a real trunk, grows branches from it (treeBranches.js), covers them with
// clusters of blossom and leaves (foliageMaterial.js) and drops petals on the ground.
//   InstancedMesh       https://threejs.org/docs/pages/InstancedMesh.html
//   CylinderGeometry    https://threejs.org/docs/pages/CylinderGeometry.html
//   IcosahedronGeometry https://threejs.org/docs/pages/IcosahedronGeometry.html
import * as THREE from 'three';
import { createStaticProp, getSourceMesh } from '../assets/staticProp.js';
import { randomBetween, pickRandom, seededBetween } from '../core/math.js';
import { createFoliageMaterials, foliageTime } from '../graphics/foliageMaterial.js';
import { materials } from '../graphics/materials.js';
import { addCollider } from '../physics/colliders.js';
import { groundHeight } from '../physics/ground.js';
import { WALKWAY_OUTER_EDGE } from '../core/constants.js';
import { game } from '../state/gameState.js';
import { createBranchGeometry, findBranchEnds, growBranches } from './treeBranches.js';
import { addGroup, addMesh, world } from './worldGroup.js';

const BRANCH_COUNT = 4;
const LEAF_CLUSTER_COUNT = 7;
const TREE_HEIGHT = 10;
const CROWN_WIDENING = 1.25; // street trees spread out over the road
const BARK_TINT = 0x94826f;
const PETALS_PER_TREE = 320;
const PETAL_RADIUS = 5.5; // how far from the trunk petals fall, in metres
const CROWN_SHAPES_PER_SPECIES = 2; // turned differently on each tree, so repeats do not show
const TARGETS_PER_CROWN = 750;
const MAX_TWIG_RADIUS = 0.0035; // flowers grow on branches thinner than this
const BRANCH_COLOR = 0x40332a;
const CROWN_MIDDLE = new THREE.Vector3(0, 0.12, 0); // in the space of the tree model
const cardGeometry = new THREE.PlaneGeometry(1, 1);
const petalGeometry = new THREE.CircleGeometry(0.06, 5).scale(1, 0.65, 1).rotateX(-Math.PI / 2);

/**
 * The kinds of tree. `crown` is the dome its branches fill, in the space of the tree model, which
 * is 1 unit high. `clusters` lists the pictures on the branches: how many, their size, tints that
 * vary the colour, how much light glows through, and how far out in the crown they start (0 to 1).
 * `simpleLeaves` colours the fallback tree.
 */
const SPECIES = {
  pinkTrumpet: {
    crown: { width: 0.56, height: 0.4, base: 0.16 },
    clusters: [
      { picture: 'Blossom_Pink.webp', count: 1300, size: [0.04, 0.075], glow: 0.2, tints: [0xffffff, 0xffd8ea, 0xf0b0d4, 0xe89ac6], from: 0.3 },
    ],
    petalColors: [0xe58ab4, 0xf3b6cf, 0xc75a90],
    simpleLeaves: new THREE.MeshStandardMaterial({ color: 0xc9709a, roughness: 0.9, flatShading: true }),
  },
  gulmohar: {
    crown: { width: 0.64, height: 0.32, base: 0.18 },
    clusters: [
      { picture: 'Leaves.webp', count: 900, size: [0.06, 0.105], glow: 0.22, tints: [0xffffff, 0xe4f0c0, 0xc8dca0], from: 0.2 },
      { picture: 'Blossom_Gulmohar.webp', count: 520, size: [0.045, 0.08], glow: 0.25, tints: [0xffffff, 0xffe0b0, 0xffc890], from: 0.72 },
    ],
    petalColors: [0xd93a1c, 0xf0642c, 0xa82412],
    simpleLeaves: new THREE.MeshStandardMaterial({ color: 0xb8452a, roughness: 0.9, flatShading: true }),
  },
};

/** Trees that are swapped for the model once it has loaded. */
const upgradableTrees = [];

const TREES = [
  { x: -13.5, z: -22, scale: 1, species: 'pinkTrumpet' },
  { x: -13.5, z: -48, scale: 1.1, species: 'pinkTrumpet' },
  { x: 13.5, z: -30, scale: 0.9, species: 'pinkTrumpet' },
  { x: 13.5, z: -66, scale: 1, species: 'pinkTrumpet' },
  { x: 24, z: -13.5, scale: 1.3, species: 'gulmohar' },
  { x: 50, z: -13.5, scale: 1, species: 'gulmohar' },
  { x: -30, z: -13.5, scale: 1, species: 'gulmohar' },
  { x: -55, z: -13.5, scale: 0.9, species: 'pinkTrumpet' },
  { x: -26, z: 13.5, scale: 1.2, species: 'gulmohar' },
  { x: -52, z: 13.5, scale: 1, species: 'pinkTrumpet' },
  { x: 30, z: 13.5, scale: 1, species: 'gulmohar' },
  { x: 58, z: 13.5, scale: 1.1, species: 'pinkTrumpet' },
  { x: 13.5, z: 30, scale: 1, species: 'gulmohar' },
  { x: -13.5, z: 34, scale: 1.1, species: 'gulmohar' },
  { x: -13.6, z: -62, scale: 1, species: 'pinkTrumpet' },
  { x: 84, z: 13.5, scale: 1, species: 'gulmohar' },
];

function addBranches(tree, scale) {
  for (let i = 0; i < BRANCH_COUNT; i++) {
    const angle = (i / BRANCH_COUNT) * Math.PI * 2 + seededBetween(0, 1);
    const branch = addMesh(
      new THREE.CylinderGeometry(0.12 * scale, 0.22 * scale, 3.5 * scale, 5),
      materials.bark,
      Math.cos(angle) * 1.1 * scale,
      5.6 * scale,
      Math.sin(angle) * 1.1 * scale,
      { parent: tree },
    );
    branch.rotation.set(Math.sin(angle) * 0.8, 0, -Math.cos(angle) * 0.8); // lean outwards
  }
}

function addLeaves(tree, scale, species) {
  for (let i = 0; i < LEAF_CLUSTER_COUNT; i++) {
    const radius = seededBetween(1.8, 3) * scale;
    const cluster = addMesh(
      new THREE.IcosahedronGeometry(radius, 1),
      SPECIES[species].simpleLeaves,
      seededBetween(-3, 3) * scale,
      seededBetween(6.5, 8.5) * scale,
      seededBetween(-3, 3) * scale,
      { parent: tree },
    );
    cluster.scale.y = 0.55;
  }
}

function addTree({ x, z, scale, species }) {
  const tree = addGroup(x, z);
  addMesh(
    new THREE.CylinderGeometry(0.35 * scale, 0.5 * scale, 5 * scale, 7),
    materials.bark, 0, 2.5 * scale, 0, { parent: tree },
  );
  addBranches(tree, scale);
  addLeaves(tree, scale, species);
  addCollider(x, z, 0.45 * scale, 0.45 * scale, 0, 5 * scale);
  upgradableTrees.push({ tree, scale, species });
}

export function buildTrees() {
  TREES.forEach(addTree);
}

const isInsideBuilding = (x, z) => Math.abs(x) > WALKWAY_OUTER_EDGE && Math.abs(z) > WALKWAY_OUTER_EDGE;

/** How far out in the crown a point lies: 0 in the middle, 1 at the surface of the dome. */
function crownDepth({ x, y, z }, { width, height, base }) {
  return Math.min(Math.hypot(x / width, (y - base) / height, z / width), 1);
}

/** Covers the thin branches of one tree with clusters, leaving out those inside a building. */
function addClusters(trunk, twigs, crown, { material, depthMaterial, count, size, tints, from }) {
  const spots = twigs.filter(({ position }) => crownDepth(position, crown) > from);
  const clusters = new THREE.InstancedMesh(cardGeometry, material, count);
  const placement = new THREE.Object3D();
  const outwards = new THREE.Vector3();
  const facing = new THREE.Vector3(0, 0, 1);
  const worldPosition = new THREE.Vector3();
  const color = new THREE.Color();
  trunk.updateWorldMatrix(true, false);
  let used = 0;
  for (let i = 0; i < count; i++) {
    const scale = randomBetween(...size);
    placement.position
      .copy(pickRandom(spots).position)
      .add(outwards.randomDirection().multiplyScalar(scale * 0.35));
    worldPosition.copy(placement.position).applyMatrix4(trunk.matrixWorld);
    if (isInsideBuilding(worldPosition.x, worldPosition.z)) continue;
    // The card's normal points out of the crown; the shader turns only the picture to the camera.
    outwards.subVectors(placement.position, CROWN_MIDDLE).normalize();
    placement.quaternion.setFromUnitVectors(facing, outwards);
    placement.scale.setScalar(scale);
    placement.updateMatrix();
    clusters.setMatrixAt(used, placement.matrix);
    // Less light reaches the inside and the underside of a crown.
    const depth = crownDepth(placement.position, crown);
    const light = (0.45 + 0.6 * depth ** 2) * (0.88 + 0.17 * outwards.y);
    clusters.setColorAt(used, color.set(pickRandom(tints)).multiplyScalar(light * randomBetween(0.85, 1.1)));
    used++;
  }
  clusters.count = used;
  clusters.customDepthMaterial = depthMaterial;
  clusters.castShadow = true;
  clusters.receiveShadow = true;
  clusters.onBeforeRender = () => { foliageTime.value = game.time; };
  // Sit next to the trunk mesh, so the clusters share its position and size.
  trunk.parent.add(clusters);
}

/** Fallen petals around all trees of one species, drawn in a single call. */
function scatterPetals(trees, petalColors) {
  const petals = new THREE.InstancedMesh(
    petalGeometry,
    new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide }),
    trees.length * PETALS_PER_TREE,
  );
  const placement = new THREE.Object3D();
  const color = new THREE.Color();
  let count = 0;
  for (const { tree, scale } of trees) {
    for (let i = 0; i < PETALS_PER_TREE; i++) {
      const angle = randomBetween(0, Math.PI * 2);
      const distance = randomBetween(0.4, 1) * Math.sqrt(Math.random()) * PETAL_RADIUS * scale;
      const x = tree.position.x + Math.cos(angle) * distance;
      const z = tree.position.z + Math.sin(angle) * distance;
      if (isInsideBuilding(x, z)) continue;
      placement.position.set(x, groundHeight(x, z) + 0.025, z);
      placement.rotation.set(randomBetween(-0.25, 0.25), randomBetween(0, 6), randomBetween(-0.25, 0.25));
      placement.scale.setScalar(randomBetween(0.7, 1.5));
      placement.updateMatrix();
      petals.setMatrixAt(count, placement.matrix);
      petals.setColorAt(count, color.set(pickRandom(petalColors)));
      count++;
    }
  }
  petals.count = count;
  petals.receiveShadow = true;
  world.add(petals);
}

/** Branches for one species, with the thin ones that can carry flowers. */
function createCrownShape(branchEnds, crown) {
  const nodes = growBranches(branchEnds, crown, TARGETS_PER_CROWN);
  return { geometry: createBranchGeometry(nodes), twigs: nodes.filter(({ radius }) => radius < MAX_TWIG_RADIUS) };
}

/** Replaces the simple trees by the model, in flower. */
export function upgradeTrees() {
  const source = getSourceMesh('tree');
  if (!source) return;
  const branchEnds = findBranchEnds(source);
  const bark = source.material.clone();
  bark.color.set(BARK_TINT);
  const branchMaterial = new THREE.MeshStandardMaterial({ color: BRANCH_COLOR, roughness: 0.95 });

  for (const [name, { crown, clusters, petalColors }] of Object.entries(SPECIES)) {
    const trees = upgradableTrees.filter(({ species }) => species === name);
    const shapes = Array.from({ length: CROWN_SHAPES_PER_SPECIES }, () => createCrownShape(branchEnds, crown));
    const layers = clusters.map((layer) => ({ ...layer, ...createFoliageMaterials(layer.picture, layer.glow) }));
    trees.forEach(({ tree, scale }, index) => {
      const shape = shapes[index % shapes.length];
      const model = createStaticProp('tree', { height: TREE_HEIGHT * scale });
      model.scale.set(CROWN_WIDENING, 1, CROWN_WIDENING);
      const trunk = model.getObjectByProperty('isMesh', true);
      trunk.material = bark;
      tree.clear();
      tree.add(model);
      tree.rotation.y = randomBetween(0, Math.PI * 2);
      const branches = new THREE.Mesh(shape.geometry, branchMaterial);
      branches.castShadow = true;
      branches.receiveShadow = true;
      trunk.parent.add(branches);
      for (const layer of layers) addClusters(trunk, shape.twigs, crown, layer);
    });
    scatterPetals(trees, petalColors);
  }
}
