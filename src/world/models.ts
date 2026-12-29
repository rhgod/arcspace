import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { DESK, rand, type ChairColor } from '../layout';
import { COLOR, Kit, type Triple } from './kit';

/** Eşya modelleri. Yerel eksen: oturan kişi -z yönüne bakar, masanın ayraç kenarı -z'dedir. */

type MonitorVariant = 'silver' | 'webcam' | 'plain';
type LaptopVariant = 'silver' | 'black';

/** Bilgisayar ekranının gövdeye göre yeri ve ölçüsü. */
export interface Screen {
  width: number;
  height: number;
  position: Triple;
  tilt: number;
}
export const MONITOR_SCREEN: Screen = { width: 0.58, height: 0.32, position: [0, 0.342, 0.019], tilt: 0 };
export const LAPTOP_SCREEN: Screen = {
  width: 0.306,
  height: 0.182,
  position: [0, 0.1178, -0.1352],
  tilt: -0.28,
};

const SILVER = '#c3c5c8';
const KEY = '#3a3c40';

export function desk(): Kit {
  const { width: w, depth: d, height: h } = DESK;
  const k = new Kit().box([w - 0.008, 0.028, d - 0.01], [0, h - 0.014, 0], COLOR.desk);
  for (const s of [-1, 1])
    k.box([0.05, h - 0.03, 0.05], [s * (w / 2 - 0.035), (h - 0.03) / 2, d / 2 - 0.06], COLOR.walnut);
  k.box([w - 0.02, 0.05, 0.04], [0, h - 0.055, d / 2 - 0.06], COLOR.walnut);
  k.box([0.38, h - 0.1, 0.05], [0, (h - 0.1) / 2, -d / 2 + 0.04], COLOR.walnut); // kablo kanalı
  return k;
}

export function divider(): Kit {
  const height = 0.38;
  return new Kit().slab([DESK.width - 0.1, height, 0.04], 0.08, [0, height / 2, 0], COLOR.green);
}

export function pole(h: number): Kit {
  return new Kit()
    .cyl(0.035, 0.035, h, [0, h / 2, 0], COLOR.dark)
    .cyl(0.06, 0.06, 0.02, [0, h - 0.01, 0], COLOR.dark);
}

/** Oturak üstü 0,46 m; sırtlık oturanın omzunda, kafalık ensesinde biter. */
export function chair(color: ChairColor): Kit {
  const seat = { green: COLOR.green, blue: COLOR.blue, orange: COLOR.orange, black: COLOR.dark }[color];
  const k = new Kit();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    const x = Math.cos(a);
    const z = Math.sin(a);
    k.soft([0.27, 0.04, 0.055], 0.018, [x * 0.14, 0.09, z * 0.14], COLOR.black, [0, -a, 0]);
    k.ball([0.034, 0.034, 0.034], [x * 0.27, 0.034, z * 0.27], COLOR.black);
  }
  k.cyl(0.03, 0.045, 0.28, [0, 0.22, 0], COLOR.black);
  k.soft([0.4, 0.04, 0.38], 0.018, [0, 0.35, 0], COLOR.black);
  k.soft([0.5, 0.1, 0.48], 0.048, [0, 0.41, 0], seat);

  // Sırtlık ve kafalık hafif geriye yatık
  const tilt = 0.14;
  k.soft([0.09, 0.36, 0.035], 0.016, [0, 0.52, 0.262], COLOR.black, [tilt, 0, 0]);
  k.slab([0.47, 0.5, 0.045], 0.13, [0, 0.77, 0.272], COLOR.black, [tilt, 0, 0]);
  k.slab([0.4, 0.43, 0.065], 0.1, [0, 0.77, 0.268], COLOR.mesh, [tilt, 0, 0]);
  k.soft([0.07, 0.12, 0.025], 0.011, [0, 1.04, 0.31], COLOR.black, [tilt, 0, 0]);
  k.slab([0.27, 0.12, 0.06], 0.055, [0, 1.1, 0.305], COLOR.mesh, [-0.06, 0, 0]);
  for (const s of [-1, 1]) {
    k.soft([0.04, 0.25, 0.055], 0.018, [s * 0.275, 0.52, 0.05], COLOR.black);
    k.soft([0.08, 0.04, 0.27], 0.019, [s * 0.275, 0.65, 0.01], COLOR.black);
  }
  return k;
}

export function monitor(variant: MonitorVariant): Kit {
  const body = variant === 'silver' ? SILVER : COLOR.dark;
  const k = new Kit();
  k.soft([0.24, 0.015, 0.19], 0.006, [0, 0.008, -0.01], body).box([0.05, 0.3, 0.025], [0, 0.16, -0.05], body);
  k.box([0.62, 0.365, 0.03], [0, 0.34, 0], body).box([0.595, 0.335, 0.004], [0, 0.342, 0.016], COLOR.screen);
  if (variant === 'webcam')
    k.box([0.09, 0.03, 0.04], [0, 0.54, 0], COLOR.black).cyl(
      0.012,
      0.012,
      0.01,
      [0, 0.54, 0.024],
      COLOR.metal,
      [Math.PI / 2, 0, 0],
    );
  return k;
}

export function laptop(variant: LaptopVariant): Kit {
  const body = variant === 'silver' ? SILVER : COLOR.dark;
  const base = new Kit()
    .box([0.34, 0.016, 0.23], [0, 0.008, 0], body)
    .box([0.29, 0.003, 0.11], [0, 0.0155, -0.035], COLOR.black)
    .box([0.11, 0.002, 0.065], [0, 0.0158, 0.066], variant === 'silver' ? '#b2b4b7' : '#26282a');
  return keys(base, 0.285, 0.105, 14, [0, 0.0165, -0.035])
    .box([0.34, 0.22, 0.01], [0, 0.115, -0.145], body, [-0.28, 0, 0])
    .box([0.32, 0.195, 0.003], [0, 0.117, -0.138], COLOR.screen, [-0.28, 0, 0]);
}

export const keyboard = () =>
  keys(new Kit().box([0.42, 0.018, 0.14], [0, 0.009, 0], COLOR.black), 0.4, 0.12, 18, [0, 0.02, 0]);

/** `columns` sütun, beş sıra tuş; ön sıranın ortası boşluk tuşudur. */
function keys(kit: Kit, width: number, depth: number, columns: number, [x, y, z]: Triple): Kit {
  const [stepX, stepZ] = [width / columns, depth / 5];
  const space = { from: Math.round(columns * 0.28), count: Math.round(columns * 0.33) };
  for (let row = 0; row < 5; row++) {
    for (let column = 0; column < columns; column++) {
      const inSpace = row === 4 && column >= space.from && column < space.from + space.count;
      if (inSpace && column > space.from) continue;
      const span = inSpace ? space.count : 1;
      const center = x - width / 2 + (column + span / 2) * stepX;
      const size: Triple = [span * stepX - 0.003, 0.006, stepZ - 0.003];
      kit.block(size, [center, y, z + (row - 2) * stepZ], KEY);
    }
  }
  return kit;
}
export const mouse = () =>
  new Kit()
    .box([0.21, 0.004, 0.18], [0, 0.002, 0], '#3a4347')
    .soft([0.055, 0.03, 0.09], 0.012, [0, 0.018, 0], COLOR.dark);
export const bottle = () =>
  new Kit()
    .cyl(0.032, 0.034, 0.17, [0, 0.085, 0], '#9fc0bd')
    .cyl(0.014, 0.03, 0.04, [0, 0.19, 0], '#9fc0bd')
    .cyl(0.018, 0.018, 0.025, [0, 0.222, 0], COLOR.blue);
export const mug = () =>
  new Kit()
    .cyl(0.04, 0.035, 0.09, [0, 0.045, 0], COLOR.orange)
    .cyl(0.034, 0.034, 0.004, [0, 0.089, 0], '#4a2d1c')
    .box([0.03, 0.045, 0.012], [0.05, 0.048, 0], COLOR.orange);

export const backpack = () =>
  new Kit()
    .soft([0.32, 0.44, 0.17], 0.06, [0, 0.22, 0], COLOR.blue)
    .soft([0.25, 0.22, 0.08], 0.03, [0, 0.15, 0.1], COLOR.navy)
    .box([0.04, 0.36, 0.02], [-0.09, 0.23, -0.095], COLOR.black)
    .box([0.04, 0.36, 0.02], [0.09, 0.23, -0.095], COLOR.black)
    .box([0.1, 0.03, 0.02], [0, 0.455, 0], COLOR.black);

export const bag = () =>
  new Kit()
    .soft([0.38, 0.2, 0.18], 0.05, [0, 0.1, 0], COLOR.red)
    .add(new THREE.TorusGeometry(0.09, 0.01, 4, 10, Math.PI), COLOR.red, [0, 0.18, 0.04])
    .add(new THREE.TorusGeometry(0.09, 0.01, 4, 10, Math.PI), COLOR.red, [0, 0.18, -0.04]);

export const helmet = () =>
  new Kit()
    .ball([0.125, 0.135, 0.155], [0, 0.135, 0], '#2450a4')
    .ball([0.128, 0.03, 0.15], [0, 0.03, 0], COLOR.black)
    .ball([0.116, 0.052, 0.105], [0, 0.14, 0.066], COLOR.screen, [0.12, 0, 0])
    .ball([0.022, 0.125, 0.148], [0, 0.148, -0.003], COLOR.black);

export function coatRack(): Kit {
  const k = new Kit().cyl(0.02, 0.025, 1.65, [0, 0.83, 0], COLOR.wood);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    k.box([0.2, 0.03, 0.03], [Math.cos(a) * 0.1, 0.03, Math.sin(a) * 0.1], COLOR.wood, [0, -a, 0]);
    k.box([0.14, 0.02, 0.02], [Math.cos(a) * 0.06, 1.55, Math.sin(a) * 0.06], COLOR.wood, [0, -a, 0.5]);
  }
  return k.soft([0.2, 0.55, 0.12], 0.04, [-0.08, 1.2, 0.05], COLOR.navy);
}

/** Masa lambasının ayağı; ışıyan başlığı `lampShade`. */
export const lamp = () =>
  new Kit()
    .cyl(0.075, 0.085, 0.025, [0, 0.013, 0], COLOR.brass)
    .cyl(0.011, 0.011, 0.34, [0, 0.19, 0], COLOR.brass);
export const lampShade = () => new Kit().cyl(0.06, 0.13, 0.15, [0, 0.4, 0], COLOR.cream);

/** Pencere önündeki küçük saksı. */
export function pottedPlant(color: string): Kit {
  const k = new Kit()
    .cyl(0.07, 0.052, 0.11, [0, 0.055, 0], COLOR.terracotta)
    .cyl(0.078, 0.078, 0.03, [0, 0.11, 0], COLOR.terracotta);
  for (const [x, y, z, r] of [
    [0, 0.2, 0, 0.095],
    [0.065, 0.27, 0.01, 0.06],
    [-0.06, 0.25, 0.015, 0.055],
  ])
    k.ball([r, r * 1.1, r], [x, y, z], color);
  return k;
}

/** İri yapraklı bitki; pirinç bantlı toprak saksı. */
export function plant(): Kit {
  const k = new Kit()
    .cyl(0.25, 0.25, 0.4, [0, 0.32, 0], COLOR.terracotta)
    .cyl(0.25, 0.17, 0.12, [0, 0.06, 0], '#8f4c30')
    .cyl(0.262, 0.262, 0.17, [0, 0.6, 0], COLOR.brass)
    .cyl(0.23, 0.23, 0.01, [0, 0.687, 0], '#3f2c1e');
  const count = 14;
  for (let i = 0; i < count; i++) {
    const a = i * 2.4;
    // Kuzey tarafı kolon: yapraklar oraya daha az uzanır.
    const reach = (0.2 + rand(i) * 0.25) * (Math.sin(a) < -0.3 ? 0.45 : 1);
    const y = 1.05 + (i / count) * 0.75;
    const base = new THREE.Vector3(Math.cos(a) * 0.06, 0.68, Math.sin(a) * 0.06);
    const tip = new THREE.Vector3(Math.cos(a) * reach, y, Math.sin(a) * reach);
    const dir = tip.clone().sub(base);
    const stem = new THREE.CylinderGeometry(0.009, 0.014, dir.length(), 5);
    stem.applyQuaternion(
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()),
    );
    const mid = base.clone().add(tip).multiplyScalar(0.5);
    k.add(stem, COLOR.leaf, [mid.x, mid.y, mid.z]);
    const len = 0.5 + rand(i + 30) * 0.2;
    k.add(
      leaf(len, len * 0.62),
      i % 3 === 0 ? COLOR.leafLight : COLOR.leaf,
      [tip.x, tip.y, tip.z],
      [0, -a, 0],
    );
  }
  return k;
}

/** +x yönünde uzayan, orta damarından V kıvrımlı ve ucu sarkan yaprak. */
function leaf(len: number, width: number): THREE.BufferGeometry {
  const n = 14;
  const pos: number[] = [];
  const spine = (t: number) => [t * len, Math.sin(t * 2.4) * len * 0.28 - t * t * len * 0.35, 0];
  const edge = (t: number, s: number) => {
    const [x, y] = spine(t);
    const half = Math.sin(Math.PI * Math.pow(t, 0.85)) * width * 0.5;
    return [x, y + half * 0.16, s * half];
  };
  for (let i = 0; i < n; i++) {
    const t0 = i / n;
    const t1 = (i + 1) / n;
    for (const s of [-1, 1]) {
      const [a, b, c, d] = [spine(t0), spine(t1), edge(t1, s), edge(t0, s)];
      pos.push(...a, ...b, ...c);
      if (i > 0) pos.push(...a, ...c, ...d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const smooth = mergeVertices(g);
  smooth.computeVertexNormals();
  return smooth;
}
