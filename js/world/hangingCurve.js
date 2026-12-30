// Sagging lines, used for cables and bunting strings.
//   Line https://threejs.org/docs/pages/Line.html
import * as THREE from 'three';

/** Points of a line from start to end that hangs down by `sag` metres in the middle. */
export function createHangingCurve(start, end, sag, segmentCount = 16) {
  const points = [];
  for (let i = 0; i <= segmentCount; i++) {
    const t = i / segmentCount;
    const point = start.clone().lerp(end, t);
    point.y -= Math.sin(t * Math.PI) * sag;
    points.push(point);
  }
  return points;
}

export const createLine = (points, material) =>
  new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), material);
