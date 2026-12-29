import * as THREE from 'three';
import { PICTURES, ROOM, RUG, STUB, WINDOW } from '../layout';
import { furnitureShadows, halos, sunShafts } from './atmosphere';
import { COLOR, Kit, glow, plane, type Triple } from './kit';
import { painted } from './paint';
import { WALLPAPER_COUNT, wallpaperTexture } from './textures';

/** Odayı ısıtan, çarpışması olmayan süsler: halı, ışık zinciri, hüzmeler ve yumuşak gölgeler. */
export function buildDecor(): THREE.Object3D[] {
  return [
    rug(),
    furnitureShadows(),
    sunShafts(),
    ...pictures(),
    ...garland(0.3, STUB.minX - 0.1),
    ...garland(STUB.maxX + 0.1, ROOM.width - 0.3),
  ];
}

function rug(): THREE.Mesh {
  const kit = new Kit();
  [COLOR.magenta, COLOR.cream, COLOR.teal].forEach((color, ring) => {
    const radius = RUG.radius * (1 - ring * 0.2);
    kit.cyl(radius, radius, 0.012, [0, 0.006 + ring * 0.004, 0], color, undefined, 56);
  });
  const mesh = kit.mesh({ castShadow: false });
  mesh.position.set(RUG.x, 0, RUG.z);
  mesh.userData = { kind: 'rug' };
  return mesh;
}

/** Doğu duvarında ahşap çerçeveli manzaralar. */
function pictures(): THREE.Object3D[] {
  const frames = new Kit();
  const canvases = PICTURES.map(({ y, z, width, height }, i) => {
    frames
      .box([0.035, height, width], [ROOM.width - 0.018, y, z], COLOR.oak)
      .box([0.01, height - 0.07, width - 0.07], [ROOM.width - 0.036, y, z], COLOR.white);
    const map = wallpaperTexture((i + 1) % WALLPAPER_COUNT);
    const material = painted(new THREE.MeshLambertMaterial({ map }));
    const position: Triple = [ROOM.width - 0.043, y, z];
    const picture = plane(width - 0.17, height - 0.17, material, position, [0, -Math.PI / 2, 0]);
    picture.receiveShadow = true;
    return picture;
  });
  return [frames.mesh({ castShadow: false }), ...canvases];
}

/** Pencerelerin üstünde, `x0`–`x1` arasında sarkan ampuller. */
function garland(x0: number, x1: number): THREE.Object3D[] {
  const swags = Math.round((x1 - x0) / 1.6);
  const perSwag = 5;
  const z = 0.09;
  const points = Array.from({ length: swags * perSwag + 1 }, (_, i) => {
    const sag = Math.sin(((i % perSwag) / perSwag) * Math.PI) * 0.13;
    return new THREE.Vector3(x0 + ((x1 - x0) * i) / (swags * perSwag), WINDOW.head + 0.26 - sag, z);
  });
  const cable = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), points.length * 3, 0.005, 4);
  const bulbs = new Kit();
  for (const { x, y } of points) bulbs.ball([0.045, 0.055, 0.045], [x, y - 0.05, z], COLOR.cream);
  return [
    new Kit().add(cable, COLOR.dark).mesh({ castShadow: false }),
    new THREE.Mesh(bulbs.build(), glow('#ffe09a')),
    halos(points, 0.42, 0.55),
  ];
}
