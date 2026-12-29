import * as THREE from 'three';
import { DESK, rand, type ChairColor } from '../layout';
import { COLOR, Kit } from './kit';

/** Eşya modelleri. Yerel eksen: oturan kişi -z yönüne bakar, masanın ayraç kenarı -z'dedir. */

export type MonitorVariant = 'silver' | 'webcam' | 'plain';
export type LaptopVariant = 'silver' | 'black';

export function desk(): Kit {
  const { width: w, depth: d, height: h } = DESK;
  const k = new Kit().box([w - 0.008, 0.028, d - 0.01], [0, h - 0.014, 0], COLOR.white);
  for (const s of [-1, 1])
    k.box([0.05, h - 0.03, 0.05], [s * (w / 2 - 0.035), (h - 0.03) / 2, d / 2 - 0.06], COLOR.black);
  k.box([w - 0.02, 0.05, 0.04], [0, h - 0.055, d / 2 - 0.06], COLOR.black);
  k.box([0.38, h - 0.1, 0.05], [0, (h - 0.1) / 2, -d / 2 + 0.04], COLOR.black); // kablo kanalı
  return k;
}

export function divider(): Kit {
  const w = DESK.width - 0.12;
  const h = 0.38;
  const r = 0.07;
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, h - r);
  s.quadraticCurveTo(w / 2, h, w / 2 - r, h);
  s.lineTo(-w / 2 + r, h);
  s.quadraticCurveTo(-w / 2, h, -w / 2, h - r);
  return new Kit().add(
    new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false, curveSegments: 3 }),
    COLOR.green,
    [0, 0, -0.015],
  );
}

export function pole(h: number): Kit {
  return new Kit()
    .cyl(0.035, 0.035, h, 10, [0, h / 2, 0], COLOR.dark)
    .cyl(0.06, 0.06, 0.02, 10, [0, h - 0.01, 0], COLOR.dark);
}

export function chair(color: ChairColor): Kit {
  const seat = { green: COLOR.green, blue: COLOR.blue, orange: '#cf4f1e', black: COLOR.dark }[color];
  const k = new Kit();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    const x = Math.cos(a);
    const z = Math.sin(a);
    k.box([0.29, 0.035, 0.045], [x * 0.15, 0.085, z * 0.15], COLOR.black, [0, -a, 0]);
    k.cyl(0.03, 0.03, 0.045, 8, [x * 0.29, 0.03, z * 0.29], COLOR.black, [Math.PI / 2, 0, a]);
  }
  k.cyl(0.028, 0.035, 0.32, 8, [0, 0.25, 0], COLOR.black);
  k.soft([0.5, 0.08, 0.48], 0.035, [0, 0.46, 0], seat);
  // Sırtlık: çerçeve + file, hafif geriye yatık
  const tilt = 0.14;
  k.box([0.42, 0.52, 0.012], [0, 0.83, 0.27], COLOR.mesh, [tilt, 0, 0]);
  for (const s of [-1, 1]) {
    k.box([0.035, 0.56, 0.035], [s * 0.215, 0.83, 0.27], COLOR.black, [tilt, 0, 0]);
    k.box([0.04, 0.22, 0.05], [s * 0.28, 0.56, 0.05], COLOR.black).soft(
      [0.08, 0.03, 0.26],
      0.012,
      [s * 0.28, 0.68, 0.0],
      COLOR.black,
    );
  }
  k.box([0.46, 0.035, 0.035], [0, 1.1, 0.308], COLOR.black, [tilt, 0, 0]).box(
    [0.46, 0.04, 0.035],
    [0, 0.56, 0.232],
    COLOR.black,
    [tilt, 0, 0],
  );
  k.box([0.08, 0.3, 0.03], [0, 0.6, 0.27], COLOR.black).box([0.1, 0.03, 0.26], [0, 0.43, 0.16], COLOR.black);
  // Kafalık
  k.box([0.1, 0.12, 0.02], [0, 1.16, 0.33], COLOR.black).soft(
    [0.29, 0.13, 0.04],
    0.018,
    [0, 1.25, 0.31],
    COLOR.mesh,
    [-0.1, 0, 0],
  );
  return k;
}

export function monitor(variant: MonitorVariant): Kit {
  const body = variant === 'silver' ? '#b9babb' : COLOR.dark;
  const k = new Kit();
  k.soft([0.24, 0.015, 0.19], 0.006, [0, 0.008, -0.01], body).box([0.05, 0.3, 0.025], [0, 0.16, -0.05], body);
  k.box([0.62, 0.365, 0.03], [0, 0.34, 0], body).box([0.595, 0.335, 0.004], [0, 0.342, 0.016], '#0d0f13');
  if (variant === 'webcam')
    k.box([0.09, 0.03, 0.04], [0, 0.54, 0], COLOR.black).cyl(
      0.012,
      0.012,
      0.01,
      8,
      [0, 0.54, 0.024],
      COLOR.metal,
      [Math.PI / 2, 0, 0],
    );
  return k;
}

export function laptop(variant: LaptopVariant): Kit {
  const body = variant === 'silver' ? '#b4b5b6' : '#34363b';
  return new Kit()
    .box([0.34, 0.016, 0.23], [0, 0.008, 0], body)
    .box([0.29, 0.003, 0.11], [0, 0.018, -0.03], COLOR.black)
    .box([0.34, 0.22, 0.01], [0, 0.115, -0.145], body, [-0.28, 0, 0])
    .box([0.32, 0.195, 0.003], [0, 0.117, -0.138], '#0d0f13', [-0.28, 0, 0]);
}

export const keyboard = () =>
  new Kit()
    .box([0.42, 0.018, 0.14], [0, 0.009, 0], COLOR.black)
    .box([0.4, 0.006, 0.115], [0, 0.02, 0], '#3b3d42');
export const mouse = () =>
  new Kit()
    .box([0.21, 0.004, 0.18], [0, 0.002, 0], '#17181b')
    .soft([0.055, 0.03, 0.09], 0.012, [0, 0.018, 0], '#33353a');
export const bottle = () =>
  new Kit()
    .cyl(0.032, 0.034, 0.17, 8, [0, 0.085, 0], '#a9cbd8')
    .cyl(0.014, 0.03, 0.04, 8, [0, 0.19, 0], '#a9cbd8')
    .cyl(0.018, 0.018, 0.025, 8, [0, 0.222, 0], COLOR.blue);
export const mug = () =>
  new Kit()
    .cyl(0.04, 0.035, 0.09, 10, [0, 0.045, 0], COLOR.white)
    .cyl(0.034, 0.034, 0.004, 10, [0, 0.089, 0], '#4a2d1c')
    .box([0.03, 0.045, 0.012], [0.05, 0.048, 0], COLOR.white);

export const backpack = () =>
  new Kit()
    .soft([0.32, 0.44, 0.17], 0.06, [0, 0.22, 0], '#33353a')
    .soft([0.25, 0.22, 0.08], 0.03, [0, 0.15, 0.1], '#43464c')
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
    .add(new THREE.SphereGeometry(0.14, 10, 7), '#20242c', [0, 0.12, 0])
    .box([0.2, 0.08, 0.05], [0, 0.13, 0.12], '#5a6b80', [-0.2, 0, 0]);

export function coatRack(): Kit {
  const k = new Kit().cyl(0.02, 0.025, 1.65, 8, [0, 0.83, 0], COLOR.wood);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    k.box([0.2, 0.03, 0.03], [Math.cos(a) * 0.1, 0.03, Math.sin(a) * 0.1], COLOR.wood, [0, -a, 0]);
    k.box([0.14, 0.02, 0.02], [Math.cos(a) * 0.06, 1.55, Math.sin(a) * 0.06], COLOR.wood, [0, -a, 0.5]);
  }
  return k.soft([0.2, 0.55, 0.12], 0.04, [-0.08, 1.2, 0.05], COLOR.navy);
}

/** İri yapraklı bitki; pirinç bantlı koyu saksı. */
export function plant(): Kit {
  const k = new Kit()
    .cyl(0.25, 0.25, 0.4, 16, [0, 0.32, 0], '#2b2d31')
    .cyl(0.25, 0.17, 0.12, 16, [0, 0.06, 0], '#1f2124')
    .cyl(0.262, 0.262, 0.17, 16, [0, 0.6, 0], COLOR.brass)
    .cyl(0.23, 0.23, 0.01, 16, [0, 0.687, 0], '#6b4a30');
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
    k.add(stem, '#5d8a4a', [mid.x, mid.y, mid.z]);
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
  const n = 5;
  const pos: number[] = [];
  const spine = (t: number) => [t * len, Math.sin(t * 2.4) * len * 0.28 - t * t * len * 0.35, 0];
  const edge = (t: number, s: number) => {
    const [x, y] = spine(t);
    const half = Math.sin(Math.PI * Math.pow(t, 0.75)) * width * 0.5;
    return [x, y + half * 0.35, s * half];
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
  g.computeVertexNormals();
  return g;
}
