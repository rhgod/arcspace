import * as THREE from 'three';
import type { Box } from '../collision';
import {
  DOOR,
  DOORS,
  GREY_COLUMNS,
  JUT,
  PANEL_GROUPS,
  PILLAR,
  ROOM,
  STUB,
  TILE,
  TV,
  WINDOW,
  WINDOW_BAYS,
} from '../layout';
import { COLOR, Kit, plane } from './kit';
import { wallpaperTexture } from './textures';

const { width: W, depth: D, height: H } = ROOM;
const { sill: SILL, head: HEAD } = WINDOW;
/** Dış duvar kalınlığı. */
const T = 0.15;

export function buildWalls(): THREE.Mesh[] {
  return [shell(), wallFixtures(), tvPicture(), acousticPanels()];
}

function shell(): THREE.Mesh {
  const kit = new Kit();
  kit.block([T, H, D], [-T / 2, H / 2, D / 2], COLOR.wall); // batı
  // Kuzey: denizlik altı ve lento
  kit
    .block([W, SILL, T], [W / 2, SILL / 2, -T / 2], COLOR.wall)
    .block([W, H - HEAD, T], [W / 2, (H + HEAD) / 2, -T / 2], COLOR.wall);
  kit.box([W, 0.04, 0.3], [W / 2, SILL + 0.02, 0.05], COLOR.marble);
  for (const [a, b] of [
    [0, WINDOW_BAYS[0].x0],
    [WINDOW_BAYS.at(-1)!.x1, W],
  ])
    kit.block([b - a, H, T], [(a + b) / 2, H / 2, -T / 2], COLOR.wall);
  // Doğu: kapı boşlukları arasında duvar
  let z = 0;
  for (const d of DOORS) {
    const z0 = d.z - DOOR.width / 2;
    kit.block([T, H, z0 - z], [W + T / 2, H / 2, (z0 + z) / 2], COLOR.wall);
    kit.block([T, H - DOOR.height, DOOR.width], [W + T / 2, (H + DOOR.height) / 2, d.z], COLOR.wall);
    z = z0 + DOOR.width;
  }
  kit.block([T, H, D - z], [W + T / 2, H / 2, (D + z) / 2], COLOR.wall);

  for (const wall of [STUB, JUT]) {
    solid(kit, wall, COLOR.wall);
    solid(kit, skirting(wall), COLOR.wallGrey);
  }
  for (const column of GREY_COLUMNS) solid(kit, column, COLOR.wallGrey);

  return kit.mesh({ castShadow: false });
}

/** Süpürgelik, TV, termostat, ışık anahtarı ve kamera. */
function wallFixtures(): THREE.Mesh {
  const kit = new Kit();
  kit
    .box([0.02, 0.08, D], [0.01, 0.04, D / 2], COLOR.wallGrey)
    .box([W, 0.08, 0.02], [W / 2, 0.04, 0.01], COLOR.wallGrey);

  kit.box([0.05, TV.height, TV.width], [0.05, TV.y, TV.z], COLOR.black);

  kit
    .box([0.01, 0.12, 0.1], [PILLAR.maxX + 0.01, 1.45, D - 0.4], COLOR.white)
    .box([0.01, 0.12, 0.1], [PILLAR.maxX + 0.01, 1.45, D - 0.28], COLOR.white)
    .box([0.01, 0.08, 0.08], [PILLAR.maxX + 0.01, 1.1, D - 0.4], COLOR.dark);
  kit.box([0.1, 0.1, 0.02], [W - 0.45, 1.45, 0.01], COLOR.dark);
  kit.soft([0.08, 0.08, 0.14], 0.02, [0.55, 2.55, D - 0.15], COLOR.white);
  return kit.mesh({ castShadow: false });
}

/** Açık televizyondaki manzara. */
function tvPicture(): THREE.Mesh {
  const material = new THREE.MeshBasicMaterial({ map: wallpaperTexture() });
  return plane(TV.width - 0.08, TV.height - 0.08, material, [0.08, TV.y, TV.z], [0, Math.PI / 2, 0]);
}

/** Çıkıntının dibini saran süpürgelik. */
function skirting({ minX, maxX, minZ, maxZ }: Box): Box {
  const t = 0.02;
  return { minX: minX - t, maxX: maxX + t, minZ: minZ - t, maxZ: maxZ + t, height: 0.08 };
}

function solid(kit: Kit, b: Box, color: string): void {
  const w = b.maxX - b.minX;
  const d = b.maxZ - b.minZ;
  kit.block([w, b.height, d], [b.minX + w / 2, b.height / 2, b.minZ + d / 2], color);
}

function acousticPanels(): THREE.Mesh {
  const colors: Record<string, string> = {
    m: COLOR.magenta,
    g: COLOR.panelGrey,
    o: COLOR.orange,
    b: COLOR.blue,
    l: COLOR.lime,
  };
  const bottom = 0.35;
  const size = TILE - 0.006;
  const kit = new Kit();
  for (const { x, zLeft, facing, rows } of PANEL_GROUPS) {
    const normal = facing === 'east' ? 1 : -1;
    rows.forEach((row, rowIndex) => {
      const y = bottom + (rows.length - rowIndex - 0.5) * TILE;
      [...row].forEach((letter, col) => {
        const depth = letter === 'g' ? 0.03 : 0.055;
        // Doğuya bakan yüzde bakanın solu güneydir.
        const z = zLeft - normal * (col + 0.5) * TILE;
        kit.box([depth, size, size], [x + (normal * depth) / 2, y, z], colors[letter]);
      });
    });
  }
  return kit.mesh({ castShadow: false });
}
