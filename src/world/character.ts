import * as THREE from 'three';
import type { Player } from '../player';
import { contactShadow } from './atmosphere';
import { COLOR, Kit } from './kit';

/**
 * Eklem yükseklikleri (m). Yetişkin boyu 1,7 m; sandalye oturağı 0,46 ve masa 0,75 m olduğu için
 * kalça ile diz arası ve kol boyu bu ölçülerle oturup çalışabilecek oranda.
 */
const HIP = 0.8;
const THIGH = 0.35;
const SHOULDER = 1.2;
const UPPER_ARM = 0.26;
const HEAD = 1.47;

const HAIR = '#5a3a22';
const EYE = '#2a1c16';

/** Eklemli uzuv: `root` kalça ya da omuz, `joint` diz ya da dirsek. */
interface Limb {
  root: THREE.Mesh;
  joint: THREE.Mesh;
}

/** Yaklaşık dört baş boyunda yetişkin karakter; -z yönüne bakar, ayakları y=0'da. */
export class Character {
  readonly root = new THREE.Group();
  private readonly legs: Limb[] = [];
  private readonly arms: Limb[] = [];
  private readonly body = new THREE.Group();
  private phase = 0;
  private breath = 0;
  private swing = 0;

  constructor() {
    this.body.add(torso(), head());
    const shadow = contactShadow(0.8, 0.8);
    shadow.position.y = 0.024; // halının da üstünde
    this.root.add(this.body, shadow);
    for (const side of [-1, 1]) {
      const leg = limb(thigh(), shin(), THIGH);
      leg.root.position.set(side * 0.092, HIP, 0);
      this.legs.push(leg);

      const arm = limb(upperArm(), forearm(), UPPER_ARM);
      arm.root.position.set(side * 0.212, SHOULDER, 0);
      arm.root.rotation.z = side * 0.12;
      this.arms.push(arm);
      this.body.add(leg.root, arm.root);
    }
  }

  update(dt: number, { position, facing, speed }: Player): void {
    this.root.position.set(position.x, 0, position.z);
    this.root.rotation.y = facing;

    this.breath += dt * 1.8;
    this.phase += dt * speed * 3.5; // adım boyuyla eşleşir, ayak yerde kaymaz
    this.swing += (Math.min(0.8, speed * 0.28) - this.swing) * Math.min(1, dt * 10);
    [0, Math.PI].forEach((offset, i) => {
      const stride = Math.sin(this.phase + offset) * this.swing;
      const lift = Math.max(0, Math.cos(this.phase + offset)) * this.swing;
      this.legs[i].root.rotation.x = stride;
      this.legs[i].joint.rotation.x = -lift * 1.5;
      this.arms[i].root.rotation.x = -stride * 0.75;
      this.arms[i].joint.rotation.x = 0.18 + this.swing * 0.7;
    });
    const drop = 1 - Math.cos(Math.sin(this.phase) * this.swing);
    this.body.position.y = -drop * HIP + Math.sin(this.breath) * 0.003;
    this.body.rotation.x = -this.swing * 0.08;
  }
}

function limb(upper: Kit, lower: Kit, length: number): Limb {
  const root = upper.mesh();
  const joint = lower.mesh();
  joint.position.y = -length;
  root.add(joint);
  return { root, joint };
}

const thigh = () => new Kit().pill(0.082, THIGH + 0.15, [0, -THIGH / 2, 0], COLOR.denim);

const shin = () =>
  new Kit()
    .pill(0.071, 0.42, [0, -0.17, 0], COLOR.denim)
    .cyl(0.078, 0.078, 0.05, [0, -0.335, 0], '#6f92b8') // kıvrık paça
    .soft([0.128, 0.095, 0.25], 0.045, [0, -0.392, -0.04], COLOR.cream)
    .soft([0.122, 0.03, 0.244], 0.014, [0, -0.435, -0.04], COLOR.marble);

const upperArm = () => new Kit().pill(0.063, UPPER_ARM + 0.12, [0, -UPPER_ARM / 2, 0], COLOR.sweater);

const forearm = () =>
  new Kit()
    .pill(0.056, 0.27, [0, -0.085, 0], COLOR.sweater)
    .cyl(0.06, 0.056, 0.045, [0, -0.2, 0], COLOR.leafLight)
    .ball([0.046, 0.06, 0.052], [0, -0.258, 0], COLOR.skin)
    .ball([0.017, 0.032, 0.019], [0, -0.245, -0.045], COLOR.skin);

function torso(): THREE.Mesh {
  return new Kit()
    .soft([0.33, 0.2, 0.215], 0.09, [0, 0.83, 0], COLOR.denim)
    .soft([0.365, 0.42, 0.235], 0.105, [0, 1.07, 0], COLOR.sweater)
    .slab([0.36, 0.232, 0.055], 0.1, [0, 0.885, 0], COLOR.leafLight, [Math.PI / 2, 0, 0]) // örgü etek
    .slab([0.373, 0.243, 0.045], 0.108, [0, 1.075, 0], COLOR.cream, [Math.PI / 2, 0, 0])
    .slab([0.373, 0.243, 0.02], 0.108, [0, 1.03, 0], COLOR.scarf, [Math.PI / 2, 0, 0])
    .cyl(0.062, 0.068, 0.12, [0, 1.29, 0], COLOR.skin)
    .add(new THREE.TorusGeometry(0.088, 0.044, 10, 24), COLOR.scarf, [0, 1.27, 0], [Math.PI / 2, 0, 0])
    .add(new THREE.TorusGeometry(0.08, 0.036, 10, 24), COLOR.scarf, [0, 1.312, 0.004], [1.7, 0.06, 0])
    .soft([0.078, 0.23, 0.036], 0.016, [0.062, 1.14, -0.125], COLOR.scarf, [0.04, 0, 0.08])
    .soft([0.074, 0.2, 0.034], 0.015, [-0.05, 1.17, 0.135], COLOR.scarf, [-0.06, 0, -0.1])
    .soft([0.076, 0.03, 0.036], 0.013, [-0.059, 1.085, 0.14], COLOR.cream, [-0.06, 0, -0.1])
    .soft([0.08, 0.03, 0.038], 0.013, [0.071, 1.045, -0.13], COLOR.cream, [0.04, 0, 0.08])
    .mesh();
}

function head(): THREE.Mesh {
  const kit = new Kit()
    .ball([0.182, 0.19, 0.182], [0, HEAD, 0], COLOR.skin)
    .ball([0.198, 0.19, 0.192], [0, HEAD + 0.036, 0.036], HAIR)
    .ball([0.017, 0.014, 0.017], [0, HEAD - 0.034, -0.182], COLOR.blush)
    .add(
      new THREE.TorusGeometry(0.03, 0.0055, 6, 14, Math.PI * 0.8).rotateZ(Math.PI * 1.1),
      '#8a3d33',
      [0, HEAD - 0.062, -0.171],
      [-0.35, 0, 0],
    );
  // Perçem ve tepe tutamı
  for (const [x, y, z, r] of [
    [-0.095, 0.122, -0.098, 0.075],
    [0.0, 0.14, -0.108, 0.08],
    [0.095, 0.118, -0.094, 0.07],
    [0.03, 0.212, 0.03, 0.055],
  ])
    kit.ball([r, r * 0.62, 0.066], [x, HEAD + y, z], HAIR, [0, 0, -x * 3]);
  // Ense ve yan bukleler: 3. şahısta en çok başın arkası görünür
  for (const [x, y, z, r] of [
    [-0.08, -0.075, 0.125, 0.06],
    [0.01, -0.085, 0.14, 0.066],
    [0.09, -0.07, 0.122, 0.058],
    [-0.13, 0.02, 0.12, 0.08],
    [0.13, 0.03, 0.12, 0.08],
    [-0.05, 0.09, 0.17, 0.08],
    [0.06, 0.13, 0.15, 0.085],
  ])
    kit.ball([r, r * 1.1, r * 0.85], [x, HEAD + y, z], HAIR);
  for (const s of [-1, 1]) {
    kit
      .ball([0.022, 0.031, 0.014], [s * 0.064, HEAD - 0.004, -0.17], EYE)
      .ball([0.0075, 0.009, 0.006], [s * 0.064 + 0.007, HEAD + 0.009, -0.183], COLOR.white)
      .pill(0.0065, 0.044, [s * 0.066, HEAD + 0.054, -0.17], HAIR, [0, 0, Math.PI / 2 - s * 0.16])
      .ball([0.029, 0.018, 0.01], [s * 0.103, HEAD - 0.048, -0.141], COLOR.blush, [0, -s * 0.6, 0])
      .ball([0.02, 0.032, 0.02], [s * 0.184, HEAD - 0.008, 0.002], COLOR.skin);
  }
  return kit.mesh();
}
