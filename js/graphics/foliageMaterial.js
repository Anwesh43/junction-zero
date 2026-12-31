// Clusters of blossom or leaves, drawn as many small cards that always face the camera.
// A card never shows its thin side, and its light comes from the direction in which it sits on
// the crown, so that hundreds of flat pictures are shaded like one round, soft volume.
//   Material.onBeforeCompile https://threejs.org/docs/pages/Material.html#onBeforeCompile
//   customDepthMaterial      https://threejs.org/docs/pages/Object3D.html#customDepthMaterial
import * as THREE from 'three';

/** Seconds, shared by all foliage. Moves the clusters in the wind. */
export const foliageTime = { value: 0 };

const ALPHA_TEST = 0.35;
const NIGHT_GLOW = 0.22; // little light shines through leaves at night

const vertexHeader = /* glsl */ `
  uniform float foliageTime;
  float clusterRandom(float salt) {
    return fract(sin(float(gl_InstanceID) * 12.9898 + salt) * 43758.5453);
  }
  // Each picture file holds 2 x 2 different clusters.
  vec2 pickCluster(vec2 cardUv) {
    return (cardUv + floor(vec2(clusterRandom(1.0), clusterRandom(2.0)) * 2.0)) * 0.5;
  }
`;

const placeCard = /* glsl */ `
  mat4 clusterMatrix = modelViewMatrix * instanceMatrix;
  vec4 mvPosition = clusterMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  float clusterSize = length(clusterMatrix[1].xyz);
  float swayPhase = foliageTime * 1.3 + clusterRandom(3.0) * 2.0 + instanceMatrix[3].x * 9.0;
  float roll = (clusterRandom(4.0) - 0.5) * 2.4 + sin(swayPhase) * 0.07;
  mvPosition.xy += mat2(cos(roll), sin(roll), -sin(roll), cos(roll)) * position.xy * clusterSize;
  mvPosition.xy += vec2(sin(swayPhase), cos(swayPhase * 0.8)) * clusterSize * 0.04;
  gl_Position = projectionMatrix * mvPosition;
  // Shadows are looked up at one point just outside the cluster, or it would shade itself.
  transformed = vec3(0.0, 0.0, 0.5);
`;

function addCardShader(material) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.foliageTime = foliageTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${vertexHeader}`)
      .replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>
        #ifdef USE_MAP
          vMapUv = pickCluster(vMapUv);
        #endif
        #ifdef USE_EMISSIVEMAP
          vEmissiveMapUv = pickCluster(vEmissiveMapUv);
        #endif`,
      )
      .replace('#include <project_vertex>', placeCard);
  };
  material.customProgramCacheKey = () => 'foliage';
  return material;
}

/**
 * @param {string} picture file in assets/ with 2 x 2 clusters
 * @param {number} glow how much light shines through the petals or leaves, 0 to 1
 * @returns {{ material: THREE.Material, depthMaterial: THREE.Material }} the second draws the shadow
 */
export function createFoliageMaterials(picture, glow) {
  const map = new THREE.TextureLoader().load(`assets/${picture}`);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  // Lambert has no highlights: with the cards' borrowed normals those would look like pale haze.
  const material = new THREE.MeshLambertMaterial({
    map,
    alphaTest: ALPHA_TEST, // cuts the shape out without having to sort the cards
    emissive: 0xffffff,
    emissiveMap: map,
    emissiveIntensity: glow * NIGHT_GLOW,
  });
  const depthMaterial = new THREE.MeshDepthMaterial({ map, alphaTest: ALPHA_TEST, side: THREE.DoubleSide });
  return { material: addCardShader(material), depthMaterial: addCardShader(depthMaterial) };
}
