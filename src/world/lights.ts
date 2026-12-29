import * as THREE from 'three';
import { ROOM } from '../layout';

export function buildLights(): THREE.Group {
  const sun = new THREE.DirectionalLight('#fff0d8', 0.9);
  sun.position.set(ROOM.width / 2 + 2, 9, ROOM.depth / 2 - 5);
  sun.target.position.set(ROOM.width / 2, 0, ROOM.depth / 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 4;
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 20 });

  return new THREE.Group().add(new THREE.HemisphereLight('#fffaf2', '#dcd7cf', 2.75), sun, sun.target);
}
