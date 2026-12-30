import * as THREE from 'three';
import {
  BENCHES,
  COAT_RACK,
  DESK,
  DESK_LAMPS,
  FLOOR_BACKPACK,
  PLANT,
  SILL_HELMET,
  SILL_PLANTS,
  UNDER_DESK,
  WINDOW,
  ceilingHeightAt,
  rand,
  seats,
  type Seat,
} from '../layout';
import { DeskLamp } from './appliances';
import { COLOR, surface, type Kit, type Triple } from './kit';
import * as model from './models';
import { WALLPAPER_COUNT, wallpaperTexture } from './textures';

const BAGS = { backpack: model.backpack, bag: model.bag };
const geometries = new Map<string, THREE.BufferGeometry>();

/** Oturulan yer: sandalye ve monitörün ekranı. */
export interface Workstation {
  seat: Seat;
  chair: THREE.Mesh;
  display: THREE.Mesh;
}

export interface Furniture {
  root: THREE.Group;
  workstations: Workstation[];
  lamps: DeskLamp[];
  /** Bilgisayar ekranlarının duvar kâğıtları. */
  wallpapers: THREE.MeshBasicMaterial[];
}

/** Her eşya kendi nesnesidir ve etkileşimin tanıdığı `userData.kind` değerini taşır; geometri paylaşılır. */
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

export function buildFurniture(): Furniture {
  const wallpapers = Array.from(
    { length: WALLPAPER_COUNT },
    (_, i) => new THREE.MeshBasicMaterial({ map: wallpaperTexture(i) }),
  );
  const desks = seats().map((seat) => station(seat, wallpapers));
  const root = new THREE.Group().add(
    ...benchParts(),
    ...desks.flatMap(({ group, chair }) => [group, chair]),
    ...SILL_PLANTS.map((x, i) => {
      const color = i % 2 ? COLOR.leaf : COLOR.leafLight;
      return item('sillPlant', () => model.pottedPlant(color), [x, WINDOW.sill + 0.04, 0.11], i, color);
    }),
    item('helmet', model.helmet, [SILL_HELMET.x, WINDOW.sill + 0.04, SILL_HELMET.z], 0.5),
    item('plant', model.plant, [PLANT.x, 0, PLANT.z]),
    item('coatRack', model.coatRack, [COAT_RACK.x, 0, COAT_RACK.z]),
    item('backpack', model.backpack, [FLOOR_BACKPACK.x, 0, FLOOR_BACKPACK.z], FLOOR_BACKPACK.yaw),
  );
  return { root, workstations: desks, lamps: desks.flatMap(({ lamp }) => lamp ?? []), wallpapers };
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

interface Station extends Workstation {
  group: THREE.Group;
  lamp?: DeskLamp;
}

function station(seat: Seat, wallpapers: THREE.Material[]): Station {
  const group = new THREE.Group();
  group.position.set(seat.x, 0, seat.z);
  group.rotation.y = seat.yaw;
  group.add(item('desk', model.desk, [0, 0, 0]));

  const bag = UNDER_DESK[seat.id];
  if (bag) group.add(item(bag, BAGS[bag], [-0.42, 0, 0.08], 0.3));
  const display = screen(wallpapers[seat.index % wallpapers.length]);
  group.add(...equipment(seat.index, display));
  const lamp = DESK_LAMPS.includes(seat.id) ? new DeskLamp() : undefined;
  if (lamp) group.add(lamp);
  return { seat, chair: chair(seat), display, group, lamp };
}

/** Her masada monitör ve laptop vardır; türleri ve duruşları koltuk numarasına bağlıdır. `display` monitöre takılır. */
function equipment(seatIndex: number, display: THREE.Mesh): THREE.Mesh[] {
  const r = (n: number) => rand(seatIndex * 13 + n);
  const top = DESK.height;

  const variant = r(2) > 0.7 ? 'silver' : r(3) > 0.55 ? 'webcam' : 'plain';
  const monitor = item(
    'monitor',
    () => model.monitor(variant),
    [-0.16 + r(4) * 0.1, top, -0.16],
    (r(5) - 0.5) * 0.3,
    variant,
  );
  display.visible = r(6) > 0.45;
  monitor.add(display);

  const laptop = r(9) > 0.5 ? 'silver' : 'black';
  const items = [
    monitor,
    item('keyboard', model.keyboard, [-0.12, top, 0.17], (r(7) - 0.5) * 0.15),
    item('mouse', model.mouse, [0.24, top, 0.18]),
    item('laptop', () => model.laptop(laptop), [0.47, top, -0.08], -0.35, laptop),
  ];
  if (r(10) > 0.55) items.push(item('bottle', model.bottle, [-0.55, top, r(11) * 0.15]));
  else if (r(10) > 0.25) items.push(item('mug', model.mug, [-0.52, top, 0.12], r(11) * 6));
  return items;
}

/** Monitörün ekran görüntüsü; birim kare, monitörün ölçüsüne getirilir. */
function screen(wallpaper: THREE.Material): THREE.Mesh {
  const { width, height, position } = model.MONITOR_SCREEN;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(), wallpaper);
  mesh.scale.set(width, height, 1);
  mesh.position.set(...position);
  return mesh;
}
