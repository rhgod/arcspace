import * as THREE from 'three';
import { DOOR, DOORS, ENTRANCE, ROOM, WINDOW, WINDOW_BAYS } from '../layout';
import { COLOR, Kit, glow, plane } from './kit';
import { blindTexture, frostedWaveTexture } from './textures';

const { width: W, depth: D, height: H } = ROOM;
const { sill: SILL, head: HEAD } = WINDOW;

const glass = new THREE.MeshLambertMaterial({
  color: '#ffe3b5',
  transparent: true,
  opacity: 0.16,
  depthWrite: false,
  side: THREE.DoubleSide,
});

/** Pencereler, cam bölme ve buzlu cam kapılar. */
export function buildGlazing(): THREE.Object3D[] {
  return [...windows(), ...glassPartition(), ...doors()];
}

function windows(): THREE.Object3D[] {
  const frame = new Kit();
  const out: THREE.Object3D[] = [];
  const blindMat = new THREE.MeshBasicMaterial({ map: blindTexture(), side: THREE.DoubleSide });
  const h = HEAD - SILL;
  for (const { x0: a, x1: b, blind } of WINDOW_BAYS) {
    const w = b - a;
    const mid = (a + b) / 2;
    for (const x of [a + 0.03, mid, b - 0.03])
      frame.box([0.06, h, 0.06], [x, SILL + h / 2, -0.08], COLOR.frame);
    for (const y of [SILL + 0.06, HEAD - 0.03]) frame.box([w, 0.06, 0.06], [mid, y, -0.08], COLOR.frame);
    out.push(plane(w, h, glass, [mid, SILL + h / 2, -0.09]));
    frame.cyl(0.03, 0.03, w - 0.04, [mid, HEAD - 0.02, 0.04], COLOR.metal, [0, 0, Math.PI / 2]);
    if (blind) {
      out.push(plane(w - 0.05, HEAD - blind, blindMat, [mid, (HEAD + blind) / 2, 0.04]));
      frame.box([w - 0.04, 0.035, 0.035], [mid, blind, 0.04], COLOR.frame);
    }
  }
  out.push(frame.mesh());
  return out;
}

function glassPartition(): THREE.Object3D[] {
  const kit = new Kit();
  const out: THREE.Object3D[] = [];
  const z = D;
  const rail = 1.15;
  const end = ENTRANCE.x0;
  const top = H - 0.05;
  kit
    .box([end, 0.07, 0.07], [end / 2, 0.035, z], COLOR.frame)
    .box([end, 0.08, 0.08], [end / 2, rail, z], COLOR.frame)
    .box([W, 0.08, 0.08], [W / 2, top, z], COLOR.frame);
  for (let i = 0; i <= 5; i++) kit.block([0.07, H, 0.08], [(end * i) / 5, H / 2, z], COLOR.frame);
  kit.box([0.08, H, 0.08], [ENTRANCE.x1, H / 2, z], COLOR.frame);
  kit.box([W - ENTRANCE.x1, H, 0.1], [(W + ENTRANCE.x1) / 2, H / 2, z + 0.05], COLOR.wall);
  // Cam kapının tutamağı
  kit.cyl(0.018, 0.018, 0.9, [ENTRANCE.x0 + 0.14, 1.1, z - 0.06], COLOR.metal);
  for (const y of [0.75, 1.45])
    kit.cyl(0.012, 0.012, 0.07, [ENTRANCE.x0 + 0.14, y, z - 0.03], COLOR.metal, [Math.PI / 2, 0, 0]);
  out.push(kit.mesh({ castShadow: false }));

  const frosted = new THREE.MeshLambertMaterial({
    map: frostedWaveTexture(),
    emissive: '#ffd9a0',
    emissiveIntensity: 0.12,
    side: THREE.DoubleSide,
  });
  const lower = plane(end, rail, frosted, [end / 2, rail / 2, z], [0, Math.PI, 0]);
  lower.receiveShadow = true; // yoksa güneş duvarların içinden geçip camı parlatır
  out.push(lower);
  out.push(plane(end, top - rail, glass, [end / 2, (top + rail) / 2, z]));
  out.push(plane(ENTRANCE.x1 - end, top, glass, [(ENTRANCE.x1 + end) / 2, top / 2, z]));
  return out;
}

/** Üçü de aynı buzlu cam kapı; tek fark camın arkasındaki ışık. */
function doors(): THREE.Object3D[] {
  const kit = new Kit();
  const out: THREE.Object3D[] = [];
  for (const d of DOORS) {
    const { width: w, height: h } = DOOR;
    for (const s of [-1, 1])
      kit.box([0.12, h, 0.07], [W + 0.02, h / 2, d.z + s * (w / 2 - 0.035)], COLOR.frame);
    kit
      .box([0.12, 0.07, w], [W + 0.02, h - 0.035, d.z], COLOR.frame)
      .box([0.08, 0.1, w], [W + 0.02, 0.05, d.z], COLOR.frame);
    kit.cyl(0.015, 0.015, 0.14, [W - 0.07, 1.02, d.z + w / 2 - 0.13], COLOR.metal, [Math.PI / 2, 0, 0]);
    kit.box([0.08, 0.05, 0.03], [W - 0.04, 1.02, d.z + w / 2 - 0.08], COLOR.metal);
    out.push(
      plane(
        w - 0.1,
        h - 0.1,
        glow(d.lit ? '#f8e3b2' : '#5a4540'),
        [W + 0.01, h / 2, d.z],
        [0, -Math.PI / 2, 0],
      ),
    );
  }
  out.push(kit.mesh({ castShadow: false }));
  return out;
}
