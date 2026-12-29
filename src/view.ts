import * as THREE from 'three';
import { clampCamera, type Vec2 } from './collision';
import type { Input } from './input';
import { ROOM, colliders } from './layout';

const EYE_HEIGHT = 1.62;
const FOLLOW_DISTANCE = 2.7;
/** 3. şahıs kamerasının karaktere göre yönü: biraz sağdan ve yukarıdan, önü kapanmasın. */
const FOLLOW_DIRECTION = new THREE.Vector3(0.2, 0.1, 1).normalize();
const FOLLOW_RESPONSE = 6;
const WALL_MARGIN = 0.12;
/** Kamera bundan yakınsa karakterin içine girer; karakter gizlenir. */
const MIN_CHARACTER_DISTANCE = 0.55;

/** POV ve 3. şahıs kamerası. */
export class View {
  readonly camera = new THREE.PerspectiveCamera(70, 1, 0.05, 60);
  thirdPerson = false;
  private distance = 0;
  private boxes = colliders();

  constructor() {
    this.camera.rotation.order = 'YXZ';
  }

  get showsCharacter(): boolean {
    return this.thirdPerson && this.distance > MIN_CHARACTER_DISTANCE;
  }

  toggle(): void {
    this.thirdPerson = !this.thirdPerson;
    this.distance = 0;
  }

  resize(width: number, height: number): void {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  update(dt: number, input: Input, target: Vec2): void {
    this.camera.rotation.set(input.pitch, input.yaw, 0);
    this.camera.position.set(target.x, EYE_HEIGHT, target.z);
    if (!this.thirdPerson) return;

    const back = FOLLOW_DIRECTION.clone().applyEuler(this.camera.rotation);
    const free = clampCamera(this.camera.position, back, FOLLOW_DISTANCE, this.boxes, ROOM, WALL_MARGIN);
    // Engel çıkınca hemen yaklaş, açılınca yumuşak uzaklaş.
    const eased = this.distance + (FOLLOW_DISTANCE - this.distance) * Math.min(1, dt * FOLLOW_RESPONSE);
    this.distance = Math.min(free, eased);
    this.camera.position.addScaledVector(back, this.distance);
  }
}
