// UV coordinates say which part of a texture lands on which part of a shape.
//   Textures manual https://threejs.org/manual/#en/textures

/**
 * Rescales a BoxGeometry's UVs so a texture tile keeps the same real size on any box: a wide
 * building gets more windows, not stretched ones.
 * @param {THREE.BoxGeometry} geometry changed in place and returned
 * @param {number} tileWidth metres covered by one texture tile, horizontally
 * @param {number} tileHeight metres covered by one texture tile, vertically
 */
export function tileBoxUvs(geometry, width, height, depth, tileWidth, tileHeight = tileWidth) {
  const uv = geometry.attributes.uv;
  // Size of each face, in the order three.js stores them: +x, -x, +y, -y, +z, -z
  const faceSizes = [
    [depth, height],
    [depth, height],
    [width, depth],
    [width, depth],
    [width, height],
    [width, height],
  ];
  const verticesPerFace = 4;
  faceSizes.forEach(([faceWidth, faceHeight], face) => {
    for (let corner = 0; corner < verticesPerFace; corner++) {
      const i = face * verticesPerFace + corner;
      uv.setXY(i, (uv.getX(i) * faceWidth) / tileWidth, (uv.getY(i) * faceHeight) / tileHeight);
    }
  });
  uv.needsUpdate = true;
  return geometry;
}
