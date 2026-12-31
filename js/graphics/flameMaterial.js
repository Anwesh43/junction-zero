// Flames drawn by a small shader: moving noise eats away at a teardrop shape on a flat card.
//   ShaderMaterial https://threejs.org/docs/pages/ShaderMaterial.html
import * as THREE from 'three';

/** Seconds, shared by all flames. updateFires() moves it on. */
export const flameTime = { value: 0 };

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
  uniform float time;
  uniform float seed;
  uniform vec2 haze; // distances at which the haze starts and is complete
  varying vec2 vUv;
  varying float vDistance;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float noise(vec2 p) {
    vec2 cell = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(cell), hash(cell + vec2(1.0, 0.0)), f.x),
      mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }
  float layeredNoise(vec2 p) {
    return noise(p) * 0.55 + noise(p * 2.1 + 7.3) * 0.3 + noise(p * 4.3 + 3.1) * 0.15;
  }

  void main() {
    float x = vUv.x * 2.0 - 1.0;
    float y = vUv.y;
    float t = time + seed * 10.0;

    // The higher up, the more the flame sways and licks.
    x += (layeredNoise(vec2(y * 1.6 - t * 1.3, seed * 7.0)) - 0.5) * 1.1 * y;
    float tongues = layeredNoise(vec2(x * 2.6 + seed * 13.0, y * 2.0 - t * 2.1));

    float width = mix(0.62, 0.12, pow(y, 0.75)) * smoothstep(-0.12, 0.14, y);
    float body = 1.0 - abs(x) / width;
    float heat = body + (tongues - 0.5) * (0.9 + y * 2.2) - y * 0.75;
    heat *= smoothstep(1.0, 0.8, y) * smoothstep(1.0, 0.8, abs(vUv.x * 2.0 - 1.0));

    float opacity = smoothstep(0.02, 0.32, heat);
    if (opacity < 0.01) discard;
    vec3 color = mix(vec3(0.55, 0.05, 0.01), vec3(1.3, 0.3, 0.03), smoothstep(0.05, 0.4, heat));
    color = mix(color, vec3(1.75, 0.8, 0.14), smoothstep(0.4, 1.0, heat));

    opacity *= 1.0 - 0.9 * smoothstep(haze.x, haze.y, vDistance);
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    // Premultiplied: the colour is added like light, while hiding only part of what is behind it.
    gl_FragColor = vec4(gl_FragColor.rgb * opacity, opacity * 0.75);
  }
`;

/** @param {number} seed any number; flames with different seeds move differently */
export function createFlameMaterial(seed, fog) {
  return new THREE.ShaderMaterial({
    uniforms: { time: flameTime, seed: { value: seed }, haze: { value: new THREE.Vector2(fog.near, fog.far) } },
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
