// Flames played from footage: assets/Fire.webp holds 64 pictures of a real-looking fire, 8 x 8, that
// form an endless loop. Each card shows them one after the other, blending from one to the next.
//   ShaderMaterial https://threejs.org/docs/pages/ShaderMaterial.html
import * as THREE from 'three';

const GRID = 8; // pictures per row and per column
const PICTURES_PER_SECOND = 24;

/** Seconds, shared by all flames. updateFires() moves it on. */
export const flameTime = { value: 0 };

const footage = new THREE.TextureLoader().load('assets/Fire.webp');
footage.colorSpace = THREE.SRGBColorSpace;
footage.generateMipmaps = false; // small versions would mix neighbouring pictures
footage.minFilter = THREE.LinearFilter;

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  varying float vDistance;
  void main() {
    vUv = uv;
    // Turn the card to the camera around its vertical axis only, so that the flame stays upright.
    vec3 origin = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    vec2 toCamera = normalize(cameraPosition.xz - origin.xz);
    vec3 right = vec3(toCamera.y, 0.0, -toCamera.x);
    vec2 size = vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz));
    vec3 worldPosition = origin + right * position.x * size.x + vec3(0.0, position.y * size.y, 0.0);
    vec4 viewPosition = viewMatrix * vec4(worldPosition, 1.0);
    vDistance = -viewPosition.z;
    gl_Position = projectionMatrix * viewPosition;
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D footage;
  uniform float time;
  uniform float firstPicture;
  uniform float speed;
  uniform float mirror; // 1 or -1
  uniform vec2 haze; // distances at which the haze starts and is complete
  varying vec2 vUv;
  varying float vDistance;

  vec3 getPicture(float index, vec2 uv) {
    index = mod(index, ${GRID * GRID}.0);
    vec2 cell = vec2(mod(index, ${GRID}.0), ${GRID - 1}.0 - floor(index / ${GRID}.0));
    return texture2D(footage, (cell + uv) / ${GRID}.0).rgb;
  }

  void main() {
    vec2 uv = vec2((vUv.x - 0.5) * mirror + 0.5, vUv.y);
    uv = clamp(uv, 0.006, 0.994); // stay inside the picture
    float picture = firstPicture + time * speed;
    vec3 fire = mix(getPicture(floor(picture), uv), getPicture(floor(picture) + 1.0, uv), fract(picture));

    float brightness = max(fire.r, max(fire.g, fire.b));
    float opacity = smoothstep(0.01, 0.5, brightness);
    if (opacity < 0.01) discard;
    float visibility = 1.0 - 0.8 * smoothstep(haze.x, haze.y, vDistance);

    // The footage is overexposed: give the white core its colour back.
    gl_FragColor = vec4(pow(fire, vec3(1.1, 1.5, 2.3)) * vec3(1.25, 0.72, 0.36), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    // Premultiplied: the colour is added like light, while hiding only part of what is behind it.
    gl_FragColor = vec4(gl_FragColor.rgb * visibility, opacity * 0.85 * visibility);
  }
`;

/** Each call gives a flame that starts at another point of the loop, so that no two look the same. */
export function createFlameMaterial(fog) {
  return new THREE.ShaderMaterial({
    uniforms: {
      footage: { value: footage },
      time: flameTime,
      firstPicture: { value: Math.random() * GRID * GRID },
      speed: { value: PICTURES_PER_SECOND * (0.85 + Math.random() * 0.3) },
      mirror: { value: Math.random() < 0.5 ? 1 : -1 },
      haze: { value: new THREE.Vector2(fog.near, fog.far) },
    },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });
}
