import * as THREE from 'three';
import { ROOM, TILE, rand } from '../layout';
import { buildCeiling } from './ceiling';
import { buildGlazing } from './glazing';
import { COLOR, Kit, plane } from './kit';
import { carpetTexture } from './textures';
import { buildWalls } from './walls';

const { width: W, depth: D, height: H } = ROOM;

export function buildRoom(): THREE.Group {
  return new THREE.Group().add(floor(), ...buildWalls(), ...buildCeiling(), ...buildGlazing(), outside());
}

function floor(): THREE.Mesh {
  const n = 12;
  const map = carpetTexture(n);
  map.repeat.set(W / (n * TILE), D / (n * TILE));
  const m = plane(W, D, new THREE.MeshLambertMaterial({ map }), [W / 2, 0, D / 2], [-Math.PI / 2, 0, 0]);
  m.receiveShadow = true;
  return m;
}

/** Pencerelerin ve cam bölmenin arkasındaki sade fon. */
function outside(): THREE.Mesh {
  const kit = new Kit();
  for (let i = 0; i < 9; i++) {
    const h = 4 + rand(i) * 5;
    kit.box(
      [3.4, h, 3],
      [-9 + i * 3.8, h / 2 - 3, -14 - rand(i + 20) * 6],
      ['#a86a58', '#c9c2b6', '#8f9aa3'][i % 3],
    );
  }
  const z = D + 0.1;
  kit
    .box([W + 6, 0.05, 5], [W / 2, -0.03, z + 2.5], '#8b8780')
    .box([W + 6, H, 0.1], [W / 2, H / 2, z + 5], COLOR.wall)
    .box([W + 6, 0.05, 5], [W / 2, H + 0.03, z + 2.5], COLOR.ceiling);
  for (const x of [-3, W + 3]) kit.box([0.1, H, 5], [x, H / 2, z + 2.5], COLOR.wall);
  for (const [x, c] of [
    [1.2, COLOR.lime],
    [1.8, COLOR.panelGrey],
    [4.8, COLOR.orange],
    [5.4, COLOR.panelGrey],
    [8.4, COLOR.magenta],
  ] as const)
    kit.box([0.6, 1.2, 0.05], [x, 1.4, z + 4.93], c);
  return kit.mesh({ castShadow: false });
}
