import * as THREE from 'three';
import { AIR_CONDITIONERS, COFFERS, ROOM, TILE, VENTS } from '../layout';
import { COLOR, Kit, glow, plane, type Triple } from './kit';
import { painted } from './paint';
import { ceilingTileTexture } from './textures';

type Coffer = (typeof COFFERS)[number];

const { width: W, depth: D, height: H, cofferHeight: CH } = ROOM;
const FACE_DOWN: Triple = [Math.PI / 2, 0, 0];

export function buildCeiling(): THREE.Object3D[] {
  const lamp = glow('#ffe7bd');
  const tile = ceilingTileTexture();
  return [
    plasterboard(),
    ceilingFixtures(),
    ...COFFERS.flatMap((coffer) => [cofferTiles(coffer, tile), ...cofferLamps(coffer, lamp)]),
  ];
}

/** Havuzların boş bırakıldığı alçıpan ve havuz kenarları. */
function plasterboard(): THREE.Mesh {
  const kit = new Kit();
  const shape = rectangle(new THREE.Shape(), 0, 0, W, D);
  const rise = CH - H;
  const y = H + rise / 2;
  for (const { x, z, nx, nz } of COFFERS) {
    const w = nx * TILE;
    const d = nz * TILE;
    shape.holes.push(rectangle(new THREE.Path(), x, z, w, d));
    for (const edgeX of [x, x + w]) kit.block([0.02, rise, d], [edgeX, y, z + d / 2], COLOR.ceiling);
    for (const edgeZ of [z, z + d]) kit.block([w, rise, 0.02], [x + w / 2, y, edgeZ], COLOR.ceiling);
    // Havuzu çerçeveleyen ahşap çıta
    for (const edgeX of [x, x + w]) kit.box([0.09, 0.05, d + 0.09], [edgeX, H - 0.01, z + d / 2], COLOR.oak);
    for (const edgeZ of [z, z + d]) kit.box([w + 0.09, 0.05, 0.09], [x + w / 2, H - 0.01, edgeZ], COLOR.oak);
  }
  // Shape XY düzleminde; +90° X dönüşü y'yi dünya z'sine taşır.
  return kit
    .add(new THREE.ShapeGeometry(shape), COLOR.ceiling, [0, H, 0], FACE_DOWN)
    .mesh({ castShadow: false });
}

function rectangle<T extends THREE.Path>(path: T, x: number, y: number, w: number, h: number): T {
  path
    .moveTo(x, y)
    .lineTo(x + w, y)
    .lineTo(x + w, y + h)
    .lineTo(x, y + h)
    .closePath();
  return path;
}

function cofferTiles({ x, z, nx, nz }: Coffer, tile: THREE.Texture): THREE.Mesh {
  const map = tile.clone();
  map.repeat.set(nx, nz);
  const material = painted(
    new THREE.MeshLambertMaterial({ map, emissive: '#ffd9a0', emissiveMap: map, emissiveIntensity: 0.18 }),
  );
  const w = nx * TILE;
  const d = nz * TILE;
  return plane(w, d, material, [x + w / 2, CH, z + d / 2], FACE_DOWN);
}

function cofferLamps({ x, z, lights }: Coffer, lamp: THREE.Material): THREE.Mesh[] {
  const size = TILE - 0.05;
  return lights.map(([col, row]) =>
    plane(size, size, lamp, [x + (col + 0.5) * TILE, CH - 0.01, z + (row + 0.5) * TILE], FACE_DOWN),
  );
}

/** Kaset klimalar, menfezler ve duman dedektörleri. */
function ceilingFixtures(): THREE.Mesh {
  const kit = new Kit();
  for (const { x, z } of AIR_CONDITIONERS) {
    kit
      .box([0.9, 0.04, 0.9], [x, H - 0.02, z], COLOR.white)
      .box([0.46, 0.02, 0.46], [x, H - 0.045, z], COLOR.metal);
    for (const side of [-1, 1]) {
      kit
        .box([0.6, 0.02, 0.06], [x, H - 0.045, z + side * 0.35], COLOR.metal)
        .box([0.06, 0.02, 0.6], [x + side * 0.35, H - 0.045, z], COLOR.metal);
    }
  }
  for (const { x, z } of VENTS) {
    kit.box([0.2, 0.02, 0.9], [x, H - 0.01, z], COLOR.white);
    for (const side of [-1, 1]) kit.box([0.04, 0.02, 0.84], [x + side * 0.045, H - 0.018, z], COLOR.black);
  }
  for (const { x, z, nx, nz } of COFFERS) {
    kit.cyl(0.05, 0.06, 0.04, [x + (nx * TILE) / 2, CH - 0.02, z + (nz * TILE) / 2], COLOR.white);
  }
  return kit.mesh({ castShadow: false });
}
