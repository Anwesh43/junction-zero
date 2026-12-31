// Blood of a bullet hit: a puff of fine mist, drops that fly on in the direction of the bullet,
// small stains where they land, and a pool that slowly spreads below a dead zombie.
//   InstancedMesh https://threejs.org/docs/pages/InstancedMesh.html
//   Sprite        https://threejs.org/docs/pages/Sprite.html
import * as THREE from 'three';
import { pickRandom, randomBetween } from '../core/math.js';
import { scene } from '../core/renderer.js';
import { createRingPool } from '../core/ringPool.js';
import { bloodDropTexture, bloodPoolTextures, smokeTexture } from '../graphics/decalTextures.js';
import { groundHeight } from '../physics/ground.js';

const DROP_COUNT = 260;
const STAIN_COUNT = 420;
const POOL_COUNT = 40;
const MIST_COUNT = 40;
const MIST_PER_HIT = 3;
const GRAVITY = 9.8;
const POOL_SPREAD_SECONDS = 7;
const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0);

const placement = new THREE.Object3D();

const flatMaterial = (map) =>
  new THREE.MeshStandardMaterial({
    map,
    transparent: true,
    depthWrite: false,
    polygonOffset: true, // stops the stain from flickering against the road
    polygonOffsetFactor: -3,
    roughness: 0.22, // wet
  });

// --- Drops in the air ------------------------------------------------------------------------
const drops = Array.from({ length: DROP_COUNT }, () => ({
  isFlying: false,
  size: 0,
  position: new THREE.Vector3(),
  velocity: new THREE.Vector3(),
}));
const dropMesh = new THREE.InstancedMesh(
  new THREE.SphereGeometry(1, 6, 4),
  new THREE.MeshStandardMaterial({ color: 0x6a0404, emissive: 0x240101, roughness: 0.2 }),
  DROP_COUNT,
);
for (let i = 0; i < DROP_COUNT; i++) dropMesh.setMatrixAt(i, HIDDEN);
dropMesh.frustumCulled = false; // the drops move all the time, so their bounds are never right
scene.add(dropMesh);
let nextDrop = 0;

// --- Small stains where drops landed ---------------------------------------------------------
const stainMesh = new THREE.InstancedMesh(
  new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
  flatMaterial(bloodDropTexture),
  STAIN_COUNT,
);
for (let i = 0; i < STAIN_COUNT; i++) stainMesh.setMatrixAt(i, HIDDEN);
stainMesh.frustumCulled = false;
stainMesh.receiveShadow = true;
scene.add(stainMesh);
let nextStain = 0;

/** A flat stain would stick out of the sloping bridge, so nothing is left there. */
const isLevelGround = (x, z) => Math.abs(groundHeight(x + 0.15, z) - groundHeight(x - 0.15, z)) < 0.01;

function addStain({ position, velocity, size }) {
  const { x, z } = position;
  if (!isLevelGround(x, z)) return;
  const speed = Math.hypot(velocity.x, velocity.z);
  const width = size * randomBetween(6, 13);
  placement.position.set(x, groundHeight(x, z) + 0.022 + (nextStain % 10) * 0.0004, z);
  // Drops that come in fast leave a stain stretched along their path.
  placement.rotation.set(0, Math.atan2(velocity.x, velocity.z), 0);
  placement.scale.set(width, 1, width * (1 + Math.min(speed * 0.35, 1.8)));
  placement.updateMatrix();
  stainMesh.setMatrixAt(nextStain, placement.matrix);
  stainMesh.instanceMatrix.needsUpdate = true;
  nextStain = (nextStain + 1) % STAIN_COUNT;
}

function updateDrops(dt) {
  let hasChanged = false;
  drops.forEach((drop, index) => {
    if (!drop.isFlying) return;
    hasChanged = true;
    drop.velocity.y -= GRAVITY * dt;
    drop.position.addScaledVector(drop.velocity, dt);
    if (drop.position.y <= groundHeight(drop.position.x, drop.position.z) + 0.02) {
      drop.isFlying = false;
      addStain(drop);
      dropMesh.setMatrixAt(index, HIDDEN);
      return;
    }
    // Stretched along its path, like a falling drop in a photo.
    const stretch = 1 + Math.min(drop.velocity.length() * 0.45, 4);
    placement.position.copy(drop.position);
    placement.lookAt(placement.position.clone().add(drop.velocity));
    placement.scale.set(drop.size, drop.size, drop.size * stretch);
    placement.updateMatrix();
    dropMesh.setMatrixAt(index, placement.matrix);
  });
  if (hasChanged) dropMesh.instanceMatrix.needsUpdate = true;
}

// --- Mist ------------------------------------------------------------------------------------
const mistPool = createRingPool(MIST_COUNT, () => {
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: smokeTexture, color: 0x650807, transparent: true, depthWrite: false }),
  );
  sprite.visible = false;
  scene.add(sprite);
  return { sprite, age: 1, seconds: 1, size: 0, velocity: new THREE.Vector3() };
});

function updateMist(dt) {
  for (const mist of mistPool.items) {
    if (!mist.sprite.visible) continue;
    mist.age += dt / mist.seconds;
    if (mist.age >= 1) {
      mist.sprite.visible = false;
      continue;
    }
    mist.velocity.multiplyScalar(1 - 4 * dt); // air stops it quickly
    mist.velocity.y -= 1.2 * dt;
    mist.sprite.position.addScaledVector(mist.velocity, dt);
    mist.sprite.scale.setScalar(mist.size * (0.35 + Math.sqrt(mist.age)));
    mist.sprite.material.opacity = 0.8 * (1 - mist.age) ** 1.3;
  }
}

/**
 * @param {THREE.Vector3} point where the bullet hit
 * @param {THREE.Vector3} direction flight direction of the bullet
 * @param {number} dropCount
 * @param {number} [mistSize] metres
 */
export function sprayBlood(point, direction, dropCount, mistSize = 0.35) {
  for (let i = 0; i < dropCount; i++) {
    const drop = drops[nextDrop];
    nextDrop = (nextDrop + 1) % DROP_COUNT;
    // Most blood leaves with the bullet, some splashes back.
    const push = Math.random() < 0.75 ? randomBetween(0.8, 4.5) : randomBetween(-1.6, -0.4);
    drop.isFlying = true;
    drop.size = randomBetween(0.004, 0.01) * (Math.random() < 0.15 ? 1.6 : 1);
    drop.position.copy(point);
    drop.velocity.set(
      direction.x * push + randomBetween(-1, 1) * 0.9,
      direction.y * push + randomBetween(-0.4, 2.2),
      direction.z * push + randomBetween(-1, 1) * 0.9,
    );
  }
  for (let i = 0; i < MIST_PER_HIT; i++) {
    const mist = mistPool.next();
    mist.age = 0;
    mist.seconds = randomBetween(0.3, 0.55);
    mist.size = mistSize * randomBetween(0.7, 1.2);
    mist.velocity.copy(direction).multiplyScalar(randomBetween(0.5, 3));
    mist.sprite.visible = true;
    mist.sprite.position.copy(point);
    mist.sprite.material.rotation = randomBetween(0, Math.PI * 2);
  }
}

// --- Pools -----------------------------------------------------------------------------------
const poolMaterials = bloodPoolTextures.map(flatMaterial);
const bloodPools = createRingPool(POOL_COUNT, (index) => {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), poolMaterials[0]);
  mesh.receiveShadow = true;
  mesh.visible = false;
  scene.add(mesh);
  return { mesh, index, size: 1, age: 1 };
});

/** Starts a pool that keeps spreading for a few seconds. Only the newest ones are kept. */
export function addBloodPool(x, z, size) {
  if (!isLevelGround(x, z)) return;
  const pool = bloodPools.next();
  pool.size = size;
  pool.age = 0;
  pool.mesh.visible = true;
  pool.mesh.material = pickRandom(poolMaterials);
  // Each pool lies at a slightly different height, so overlapping ones do not flicker.
  pool.mesh.position.set(x, groundHeight(x, z) + 0.03 + pool.index * 0.0005, z);
  pool.mesh.rotation.y = randomBetween(0, Math.PI * 2);
  pool.mesh.scale.set(0.01, 1, 0.01);
}

function updatePools(dt) {
  for (const pool of bloodPools.items) {
    if (pool.age >= 1) continue;
    pool.age = Math.min(1, pool.age + dt / POOL_SPREAD_SECONDS);
    const spread = pool.size * (0.15 + 0.85 * (1 - (1 - pool.age) ** 3)); // fast at first, then slower
    pool.mesh.scale.set(spread, 1, spread);
  }
}

export function updateBlood(dt) {
  updateDrops(dt);
  updateMist(dt);
  updatePools(dt);
}
