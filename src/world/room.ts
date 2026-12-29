import * as THREE from 'three';
import { ROOM, rand } from '../layout';
import { buildCeiling } from './ceiling';
import { buildDecor } from './decor';
import { buildGlazing } from './glazing';
import { COLOR, Kit, plane } from './kit';
import { plankTexture } from './textures';
import { buildWalls } from './walls';

const { width: W, depth: D, height: H } = ROOM;
/** Zemin deseninin bir tekrarının kapladığı uzunluk (m). */
const FLOOR_PATTERN = 3.2;

export function buildRoom(): THREE.Group {
  return new THREE.Group().add(
    floor(),
    ...buildWalls(),
    ...buildCeiling(),
    ...buildGlazing(),
    ...buildDecor(),
    outside(),
  );
}

function floor(): THREE.Mesh {
  const map = plankTexture();
  map.repeat.set(W / FLOOR_PATTERN, D / FLOOR_PATTERN);
  const m = plane(
    W,
    D,
    new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.6, roughness: 0.42 }),
    [W / 2, 0, D / 2],
    [-Math.PI / 2, 0, 0],
  );
  m.receiveShadow = true;
  return m;
}

/** Pencerelerin ve cam bölmenin arkasındaki sade fon. */
function outside(): THREE.Mesh {
  const kit = new Kit();
  for (let i = 0; i < 9; i++) {
    const h = 4 + rand(i) * 5;
    kit.block(
      [3.4, h, 3],
      [-9 + i * 3.8, h / 2 - 3, -14 - rand(i + 20) * 6],
      ['#c9b7a2', '#d8cbb8', '#b3a59a'][i % 3],
    );
  }
  const z = D + 0.1;
  kit
    .block([W + 6, 0.05, 5], [W / 2, -0.03, z + 2.5], '#9a7a58')
    .block([W + 6, H, 0.1], [W / 2, H / 2, z + 5], COLOR.wall)
    .block([W + 6, 0.05, 5], [W / 2, H + 0.03, z + 2.5], COLOR.ceiling);
  for (const x of [-3, W + 3]) kit.block([0.1, H, 5], [x, H / 2, z + 2.5], COLOR.wall);
  for (const [x, c] of [
    [1.2, COLOR.lime],
    [1.8, COLOR.panelGrey],
    [4.8, COLOR.orange],
    [5.4, COLOR.panelGrey],
    [8.4, COLOR.magenta],
  ] as const)
    kit.block([0.6, 1.2, 0.05], [x, 1.4, z + 4.93], c);
  return kit.mesh({ castShadow: false });
}
