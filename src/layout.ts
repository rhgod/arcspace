/**
 * Odanın tek ölçü kaynağı. Birim metre; x doğuya, z güneye artar, kuzeybatı köşe (0,0).
 * Kuzey = pencereler, batı = TV duvarı, güney = cam bölme, doğu = buzlu cam kapılar.
 * Güney ve doğu duvarına bağlı her şey ROOM'dan türetilir; ölçü değişince birlikte kayar.
 */
import type { Box } from './collision';

export const ROOM = { width: 10.2, depth: 11.6, height: 2.7, cofferHeight: 3.0 };
const EAST = ROOM.width;
const SOUTH = ROOM.depth;

export const TILE = 0.6;
export const DESK = { width: 1.4, depth: 0.75, height: 0.75 };

/** Başlangıç: cam kapının hemen içi, odaya bakış. */
export const SPAWN = { x: EAST - 1, z: SOUTH - 0.7, yaw: 0.5 };

/** Seçim ekranında karakterin durduğu yer: halının üstü, arkasında ofis. */
export const STAGE = { x: 5.1, z: 6.7, yaw: Math.PI - 0.25 };

interface Bench {
  id: string;
  cx: number;
  z0: number;
  cols: number;
  /** Direklerin durduğu sütun sınırları (0 = kuzey uç). */
  poles: number[];
}

const WALL_GAP = 0.02;
const againstPartition = (cols: number) => SOUTH - WALL_GAP - cols * DESK.width;

/** Doğu yarısındaki iki sıranın ortak ekseni; batıdaki A ve B gibi hizalıdırlar. */
const EAST_BENCHES = EAST - 2.65;

export const BENCHES: Bench[] = [
  { id: 'A', cx: 2.3, z0: againstPartition(4), cols: 4, poles: [2] },
  { id: 'B', cx: 2.3, z0: WALL_GAP, cols: 3, poles: [2] },
  { id: 'C', cx: EAST_BENCHES, z0: againstPartition(2), cols: 2, poles: [1] },
  { id: 'D', cx: EAST_BENCHES, z0: WALL_GAP, cols: 5, poles: [1, 4] },
];

export type ChairColor = 'green' | 'blue' | 'orange' | 'black';
const CHAIR_COLORS: ChairColor[] = ['green', 'black', 'blue', 'black', 'orange', 'green', 'black', 'blue'];

export interface Seat {
  id: string;
  index: number;
  /** Masa merkezi ve oturanın baktığı yön. */
  x: number;
  z: number;
  yaw: number;
  chair: { x: number; z: number; yaw: number; color: ChairColor };
}

/** Tohumlu 0..1 sayı: her yüklemede aynı doğal dağınıklık. */
export function rand(seed: number): number {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function seats(): Seat[] {
  const places = BENCHES.flatMap((bench) =>
    [-1, 1].flatMap((side) => Array.from({ length: bench.cols }, (_, col) => ({ bench, side, col }))),
  );
  return places.map(({ bench, side, col }, index) => {
    const z = bench.z0 + (col + 0.5) * DESK.width;
    const yaw = (side * Math.PI) / 2; // batıdaki doğuya, doğudaki batıya bakar
    return {
      id: `${bench.id}${side < 0 ? 'W' : 'E'}${col + 1}`,
      index,
      x: bench.cx + (side * DESK.depth) / 2,
      z,
      yaw,
      chair: {
        x: bench.cx + side * (DESK.depth + 0.27 + rand(index) * 0.1),
        z: z + (rand(index + 50) - 0.5) * 0.3,
        yaw: yaw + (rand(index + 99) - 0.5) * 0.9,
        color: CHAIR_COLORS[index % CHAIR_COLORS.length],
      },
    };
  });
}

/** Doğu duvarındaki aynı tip buzlu cam kapılar; `lit` = içeride ışık yanıyor. */
export const DOORS = [
  { z: 1, lit: true },
  { z: 5.5, lit: true },
  { z: SOUTH - 1.6, lit: false },
];
export const DOOR = { width: 0.9, height: 2.15 };
/** Cam bölmedeki giriş kapısı. */
export const ENTRANCE = { x0: EAST - 1.45, x1: EAST - 0.35 };

/** Pencere duvarından çıkan iki yüzü panelli kolon. */
export const STUB: Box = { minX: 5.1, maxX: 5.55, minZ: 0, maxZ: 4.4, height: ROOM.height };
/** Doğu duvarının panelli çıkıntısı (ilk iki kapı arasında). */
export const JUT: Box = { minX: EAST - 0.25, maxX: EAST, minZ: 1.9, maxZ: 4.8, height: ROOM.height };
/** Cam bölmenin önündeki gri kolon. */
export const PILLAR: Box = { minX: 4.1, maxX: 4.95, minZ: SOUTH - 0.65, maxZ: SOUTH, height: ROOM.height };
const CORNER: Box = { minX: 0, maxX: 0.45, minZ: SOUTH - 0.4, maxZ: SOUTH, height: ROOM.height };
const TV_WALL_PILASTER: Box = { minX: 0, maxX: 0.12, minZ: 4.95, maxZ: 5.25, height: ROOM.height };
export const GREY_COLUMNS = [PILLAR, CORNER, TV_WALL_PILASTER];

/** Pencere açıklıkları; `blind` = storun alt kotu, yoksa perde açık. */
export const WINDOW = { sill: 0.85, head: 2.35 };
export const WINDOW_BAYS: { x0: number; x1: number; blind?: number }[] = [
  { x0: 0.25, x1: 1.5 },
  { x0: 1.5, x1: 2.75, blind: 1 },
  { x0: 2.75, x1: STUB.minX, blind: 1.3 },
  { x0: STUB.maxX, x1: 7.1, blind: 0.92 },
  { x0: 7.1, x1: 8.05, blind: 0.92 },
  { x0: 8.05, x1: EAST - 0.65, blind: 0.92 },
];

export const TV = { y: 1.68, z: SOUTH - 3.2, width: 1.9, height: 1.1 };

/**
 * Akustik paneller. Satırlar bakan kişiye göre soldan sağa, yukarıdan aşağıya;
 * m: magenta, g: gri, o: turuncu, b: mavi, l: açık yeşil.
 */
const THREE_WIDE = ['mgg', 'gog', 'bgl'];
const FOUR_WIDE = ['mggb', 'gogg', 'bglg'];
export const PANEL_GROUPS: { x: number; zLeft: number; facing: 'east' | 'west'; rows: string[] }[] = [
  { x: 0, zLeft: SOUTH - 0.45, facing: 'east', rows: THREE_WIDE },
  { x: 0, zLeft: SOUTH - 2.25, facing: 'east', rows: ['mgb'] },
  { x: 0, zLeft: SOUTH - 4.25, facing: 'east', rows: THREE_WIDE },
  { x: 0, zLeft: 4.6, facing: 'east', rows: THREE_WIDE },
  { x: STUB.maxX, zLeft: 4.15, facing: 'east', rows: FOUR_WIDE },
  { x: STUB.minX, zLeft: 1.75, facing: 'west', rows: FOUR_WIDE },
  { x: JUT.minX, zLeft: 2.2, facing: 'west', rows: FOUR_WIDE },
];

/** Alçıpandaki havuzlar: boyut ve lamba konumları karo cinsinden. */
export const COFFERS: { x: number; z: number; nx: number; nz: number; lights: [number, number][] }[] = [
  {
    x: 1.1,
    z: SOUTH - 5.4,
    nx: 5,
    nz: 7,
    lights: [
      [1, 1],
      [3, 1],
      [1, 5],
      [3, 5],
    ],
  },
  {
    x: 1.1,
    z: 0.8,
    nx: 5,
    nz: 6,
    lights: [
      [1, 1],
      [3, 1],
      [1, 4],
      [3, 4],
    ],
  },
  {
    x: EAST - 4,
    z: 0.8,
    nx: 5,
    nz: 4,
    lights: [
      [1, 1],
      [3, 2],
    ],
  },
  {
    x: EAST - 4,
    z: 4.8,
    nx: 5,
    nz: 7,
    lights: [
      [1, 1],
      [3, 1],
      [1, 5],
      [3, 5],
    ],
  },
];
export const AIR_CONDITIONERS = [
  { x: 2.6, z: 5.3 },
  { x: 1.6, z: SOUTH - 0.6 },
  { x: EAST - 2.5, z: 4 },
  { x: EAST - 2.5, z: SOUTH - 1.4 },
];
export const VENTS = [
  { x: 4.65, z: 1.6 },
  { x: 5.95, z: 1.6 },
  { x: EAST - 0.6, z: 3.2 },
  { x: 4.65, z: SOUTH - 4 },
];

export const PLANT = { x: 5.15, z: 4.8, radius: 0.27 };
/** Ortadaki açıklıkta duran yuvarlak halı; üstünde yürünür. */
export const RUG = { x: 5.1, z: 6.7, radius: 1.15 };
/** Doğu duvarındaki tablolar; `y` ve `z` merkez. */
export const PICTURES = [
  { y: 1.55, z: 7.35, width: 1.0, height: 0.7 },
  { y: 1.78, z: 8.25, width: 0.5, height: 0.36 },
  { y: 1.32, z: 8.25, width: 0.5, height: 0.36 },
];
/** Denizlikteki küçük saksıların x konumları. */
export const SILL_PLANTS = [0.6, 1.9, 3.6, 4.6, 6.2, 7.5, 9.1];
/** Cam kenarındaki masanın arkasında, denizlikte duran kask. */
export const SILL_HELMET = { x: 6.6, z: 0.17 };
export const COAT_RACK = { x: EAST - 0.55, z: 1.95 };
export const FLOOR_BACKPACK = { x: EAST - 0.48, z: 4.4, yaw: 1.3 };

/** Ekipman yerine tek bir eşyanın durduğu masalar. */
export const DESK_DECOR: Record<string, 'backpack' | 'bag'> = {
  AW3: 'backpack',
  CE2: 'bag',
};

/** Işık yayan masa lambasının durduğu koltuklar. */
export const DESK_LAMPS = ['AE2', 'BE2', 'CW1', 'DW4', 'DE2'];

/** Noktanın üstündeki tavan: havuzun içindeyse yüksek, değilse alçıpan. */
export function ceilingHeightAt(x: number, z: number): number {
  const inCoffer = COFFERS.some((c) => x > c.x && x < c.x + c.nx * TILE && z > c.z && z < c.z + c.nz * TILE);
  return inCoffer ? ROOM.cofferHeight : ROOM.height;
}

/** Arkası görünmeyen, tavana kadar uzanan engeller. */
export const TALL_WALLS: Box[] = [STUB, JUT, ...GREY_COLUMNS];

export function colliders(): Box[] {
  return [
    ...TALL_WALLS,
    ...BENCHES.map((bench) => ({
      minX: bench.cx - DESK.depth,
      maxX: bench.cx + DESK.depth,
      minZ: bench.z0,
      maxZ: bench.z0 + bench.cols * DESK.width,
      height: DESK.height,
    })),
    ...seats().map(({ chair }) => boxAround(chair, 0.2, 1.1)),
    boxAround(PLANT, PLANT.radius, 0.8),
    boxAround(COAT_RACK, 0.15, 1.1),
  ];
}

function boxAround({ x, z }: { x: number; z: number }, radius: number, height: number): Box {
  return { minX: x - radius, maxX: x + radius, minZ: z - radius, maxZ: z + radius, height };
}
