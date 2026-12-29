import * as THREE from 'three';
import {
  BENCHES,
  COAT_RACK,
  DESK,
  DESK_DECOR,
  DESK_LAMPS,
  FLOOR_BACKPACK,
  PLANT,
  SILL_HELMET,
  SILL_PLANTS,
  WINDOW,
  ceilingHeightAt,
  rand,
  seats,
  type Seat,
} from '../layout';
import { halos } from './atmosphere';
import { COLOR, surface, type Kit, type Triple } from './kit';
import * as model from './models';
import { WALLPAPER_COUNT, wallpaperTexture } from './textures';

const geometries = new Map<string, THREE.BufferGeometry>();

/** Her eşya kendi nesnesidir ve `userData.kind` taşır (ileride etkileşim için); geometri paylaşılır. */
function item(kind: string, make: () => Kit, position: Triple, yaw = 0, variant = ''): THREE.Mesh {
  const key = `${kind}:${variant}`;
  const geometry = geometries.get(key) ?? make().build();
  geometries.set(key, geometry);

  const mesh = new THREE.Mesh(geometry, surface);
  mesh.position.set(...position);
  mesh.rotation.y = yaw;
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.userData = { kind };
  return mesh;
}

export function buildFurniture(): THREE.Group {
  const glowing = new THREE.MeshStandardMaterial({
    color: COLOR.cream,
    emissive: '#ffb566',
    emissiveIntensity: 0.75,
    side: THREE.DoubleSide,
  });
  const wallpapers = Array.from(
    { length: WALLPAPER_COUNT },
    (_, i) => new THREE.MeshBasicMaterial({ map: wallpaperTexture(i) }),
  );
  return new THREE.Group().add(
    ...benchParts(),
    ...seats().flatMap((seat) => [station(seat, wallpapers, glowing), chair(seat)]),
    ...SILL_PLANTS.map((x, i) => {
      const color = i % 2 ? COLOR.leaf : COLOR.leafLight;
      return item('sillPlant', () => model.pottedPlant(color), [x, WINDOW.sill + 0.04, 0.11], i, color);
    }),
    item('helmet', model.helmet, [SILL_HELMET.x, WINDOW.sill + 0.04, SILL_HELMET.z], 0.5),
    item('plant', model.plant, [PLANT.x, 0, PLANT.z]),
    item('coatRack', model.coatRack, [COAT_RACK.x, 0, COAT_RACK.z]),
    item('backpack', model.backpack, [FLOOR_BACKPACK.x, 0, FLOOR_BACKPACK.z], FLOOR_BACKPACK.yaw),
  );
}

/** Masa sıralarının ortasındaki ayraçlar ve direkler. */
function benchParts(): THREE.Mesh[] {
  return BENCHES.flatMap(({ cx, z0, cols, poles }) => [
    ...Array.from({ length: cols }, (_, col) =>
      item('divider', model.divider, [cx, DESK.height, z0 + (col + 0.5) * DESK.width], Math.PI / 2),
    ),
    ...poles.map((col) => {
      const z = z0 + col * DESK.width;
      const height = ceilingHeightAt(cx, z);
      return item('pole', () => model.pole(height), [cx, 0, z], 0, `${height}`);
    }),
  ]);
}

function chair({ chair: { x, z, yaw, color } }: Seat): THREE.Mesh {
  return item('chair', () => model.chair(color), [x, 0, z], yaw, color);
}

function station(seat: Seat, wallpapers: THREE.Material[], glowing: THREE.Material): THREE.Group {
  const group = new THREE.Group();
  group.position.set(seat.x, 0, seat.z);
  group.rotation.y = seat.yaw;
  group.userData = { kind: 'station', id: seat.id };
  group.add(item('desk', model.desk, [0, 0, 0]));

  const decor = DESK_DECOR[seat.id];
  if (decor) group.add(item(decor, model[decor], [0, DESK.height, 0.05], 0.4));
  else group.add(...equipment(seat.index, wallpapers[seat.index % wallpapers.length]));
  if (DESK_LAMPS.includes(seat.id)) group.add(lamp(glowing));
  return group;
}

function lamp(glowing: THREE.Material): THREE.Mesh {
  const base = item('lamp', model.lamp, [-0.56, DESK.height, -0.2]);
  base.add(
    new THREE.Mesh(model.lampShade().build(), glowing),
    halos([new THREE.Vector3(0, 0.38, 0)], 0.8, 0.16),
  );
  return base;
}

/** Masadaki ekipman; koltuk numarasına göre hep aynı şekilde dağılır. */
function equipment(seatIndex: number, wallpaper: THREE.Material): THREE.Mesh[] {
  const r = (n: number) => rand(seatIndex * 13 + n);
  const top = DESK.height;
  const items: THREE.Mesh[] = [];

  const hasMonitor = r(1) > 0.14;
  if (hasMonitor) {
    const variant = r(2) > 0.7 ? 'silver' : r(3) > 0.55 ? 'webcam' : 'plain';
    const yaw = (r(5) - 0.5) * 0.3;
    const monitor = item(
      'monitor',
      () => model.monitor(variant),
      [-0.16 + r(4) * 0.1, top, -0.16],
      yaw,
      variant,
    );
    if (r(6) > 0.45) monitor.add(litScreen(wallpaper));
    items.push(
      monitor,
      item('keyboard', model.keyboard, [-0.12, top, 0.17], (r(7) - 0.5) * 0.15),
      item('mouse', model.mouse, [0.24, top, 0.18]),
    );
  }

  const laptopVariant = r(9) > 0.5 ? 'silver' : 'black';
  const laptop = () => model.laptop(laptopVariant);
  if (!hasMonitor) items.push(item('laptop', laptop, [0, top, 0.02], 0, laptopVariant));
  else if (r(8) > 0.4) items.push(item('laptop', laptop, [0.46, top, -0.08], -0.35, laptopVariant));

  if (r(10) > 0.55) items.push(item('bottle', model.bottle, [-0.55, top, r(11) * 0.15]));
  else if (r(10) > 0.25) items.push(item('mug', model.mug, [-0.52, top, 0.12], r(11) * 6));
  return items;
}

function litScreen(wallpaper: THREE.Material): THREE.Mesh {
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.32), wallpaper);
  screen.position.set(0, 0.34, 0.019);
  return screen;
}
