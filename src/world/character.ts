import * as THREE from 'three';
import { clamp, type Vec2 } from '../collision';
import { shortestAngle, type ChairPose, type Pose } from '../player';
import { contactShadow } from './atmosphere';
import { THIGH, UPPER_ARM, forearm, shin, thigh, torso, upperArm } from './body';
import { head } from './head';
import type { Kit } from './kit';
import type { Look } from './people';

/**
 * Eklem yükseklikleri (m). Boy 1,72 m, yaklaşık altı baş; diz sandalye oturağının (0,46), dirsek
 * masanın (0,75) hizasına geldiği için karakter oturup çalışabilecek oranda.
 */
const HIP = 0.86;
const SHIN = HIP - THIGH;
const SHOULDER = 1.318;
const HEAD = 1.565;
/** Gerçek orandan biraz iri baş: uzaktan da okunan, sevimli bir yüz. */
const HEAD_SCALE = 1.12;
/** Otururken kalça ekleminin yerden yüksekliği ve sırtlığa yaslanma payı. */
const SEATED_HIP = 0.525;
const SEATED_BACK = 0.09;
const ATTENTION_SECONDS = 3;
const MAX_HEAD_TURN = 1.2;
const ABOVE_HEAD = new THREE.Vector3(0, 0.27, 0);

/** Eklemli uzuv: `root` kalça ya da omuz, `joint` diz ya da dirsek. */
interface Limb {
  root: THREE.Mesh;
  joint: THREE.Mesh;
}

/** Yetişkin karakter; -z yönüne bakar, ayakları y=0'da. */
export class Character {
  readonly root = new THREE.Group();
  /** Sağ elinde eşya var; ön kolunu kaldırır. */
  carrying = false;
  /** Konuşurken başı hafifçe sallanır. */
  talking = false;
  private readonly legs: Limb[] = [];
  private readonly arms: Limb[] = [];
  private readonly body = new THREE.Group();
  private readonly head: THREE.Mesh;
  private readonly shadow = contactShadow(0.8, 0.8);
  private phase = 0;
  private time = 0;
  private swing = 0;
  private attention: { target: Vec2; left: number } | null = null;

  constructor(look: Look) {
    this.head = head(look);
    this.head.position.y = HEAD;
    this.head.scale.setScalar(HEAD_SCALE);
    this.body.add(torso(look), this.head);
    this.shadow.position.y = 0.024; // halının da üstünde
    this.root.add(this.body, this.shadow);
    for (const side of [-1, 1]) {
      const leg = limb(thigh(look), shin(look, side), THIGH);
      leg.root.position.set(side * 0.082, HIP, 0);
      this.legs.push(leg);

      const arm = limb(upperArm(look), forearm(look, side), UPPER_ARM);
      arm.root.position.set(side * 0.164, SHOULDER, 0);
      this.arms.push(arm);
      this.body.add(leg.root, arm.root);
    }
  }

  /** Ayakta: verilen konumda durur ya da yürür. */
  walk(dt: number, { position, facing, speed }: Pose): void {
    this.root.position.set(position.x, 0, position.z);
    this.root.rotation.y = facing;
    this.shadow.visible = true;

    this.time += dt;
    this.phase += dt * speed * 3.3; // adım boyuyla eşleşir, ayak yerde kaymaz
    this.swing += (Math.min(0.8, speed * 0.28) - this.swing) * Math.min(1, dt * 10);
    let reach = 0;
    [0, Math.PI].forEach((offset, i) => {
      const side = i ? 1 : -1;
      const stride = Math.sin(this.phase + offset) * this.swing;
      const lift = Math.max(0, Math.cos(this.phase + offset)) * this.swing;
      this.legs[i].root.rotation.set(stride, 0, 0);
      this.legs[i].joint.rotation.x = -lift * 1.5;
      reach = Math.max(reach, THIGH * Math.cos(stride) + SHIN * Math.cos(stride - lift * 1.5));
      this.arms[i].root.rotation.set(-stride * 0.75, 0, side * 0.09);
      this.arms[i].joint.rotation.set(0.18 + this.swing * 0.7, 0, 0);
    });
    if (this.carrying) this.holdOut();
    // Gövde, yere en çok uzanan ayak zemine değecek kadar alçalır.
    this.body.position.set(0, reach - HIP + this.breath, 0);
    this.body.rotation.x = -this.swing * 0.08;
    this.head.rotation.set(0, 0, 0);
  }

  /** Masasında oturur: ayakları yerde, elleri klavyede; arada başını çevirir. */
  sit(dt: number, chair: ChairPose): void {
    this.root.position.set(chair.x, 0, chair.z);
    this.root.rotation.y = chair.yaw;
    this.shadow.visible = false; // sandalyenin gölgesi yeter

    this.time += dt;
    this.swing = 0;
    this.body.position.set(0, SEATED_HIP - HIP + this.breath, SEATED_BACK);
    this.body.rotation.x = 0;
    [-1, 1].forEach((side, i) => {
      this.legs[i].root.rotation.set(1.46, 0, side * 0.16);
      this.legs[i].joint.rotation.x = -1.36;
      const typing = Math.sin(this.time * 7 + i * 2) * Math.max(0, Math.sin(this.time * 0.6)) * 0.02;
      this.arms[i].root.rotation.set(0.92, 0, side * 0.12);
      // Bilek içe döner: avuçlar klavyeye bakar.
      this.arms[i].joint.rotation.set(0.56 + typing, side * 1.35, -side * 0.16);
    });
    if (this.carrying) this.holdOut();
    const glance = Math.max(0, Math.sin(this.time * 0.35) - 0.6) * 1.1;
    const turn = this.attentionAngle(dt, chair) ?? glance * Math.sin(this.time * 0.11);
    const { rotation } = this.head;
    const nod = this.talking ? Math.sin(this.time * 13) * 0.05 : 0;
    rotation.set(-0.1 + nod, rotation.y + (turn - rotation.y) * Math.min(1, dt * 6), 0);
  }

  /** Adım atıyor ya da durmak üzere; gölgesi yalnızca o zaman değişir. */
  get moving(): boolean {
    return this.swing > 0.005;
  }

  /** Başın biraz üstündeki nokta; `point` içine yazılır. */
  aboveHead(point: THREE.Vector3): THREE.Vector3 {
    return this.head.getWorldPosition(point).add(ABOVE_HEAD);
  }

  /** Otururken birkaç saniye verilen noktaya bakar; konuşuyorsa sözü bitene dek. */
  lookAt(target: Vec2): void {
    this.attention = { target: { ...target }, left: ATTENTION_SECONDS };
  }

  private attentionAngle(dt: number, chair: ChairPose): number | null {
    if (!this.attention) return null;
    const { target } = this.attention;
    if (!this.talking) this.attention.left -= dt;
    if (this.attention.left <= 0) this.attention = null;
    const toTarget = Math.atan2(chair.x - target.x, chair.z - target.z);
    return clamp(shortestAngle(chair.yaw, toTarget), -MAX_HEAD_TURN, MAX_HEAD_TURN);
  }

  private holdOut(): void {
    this.arms[1].root.rotation.set(0.15, 0, 0.06);
    this.arms[1].joint.rotation.set(1.4, 0, 0);
  }

  private get breath(): number {
    return Math.sin(this.time * 1.8) * 0.003;
  }
}

function limb(upper: Kit, lower: Kit, length: number): Limb {
  const root = upper.mesh();
  const joint = lower.mesh();
  joint.position.y = -length;
  root.add(joint);
  return { root, joint };
}
