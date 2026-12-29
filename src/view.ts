import * as THREE from 'three';
import { clampCamera, type Vec2 } from './collision';
import type { Input } from './input';
import type { Pose } from './player';
import { ROOM, colliders } from './layout';

const EYE_HEIGHT = 1.62;
const FOLLOW_DISTANCE = 2.7;
/** 3. şahıs kamerasının karaktere göre yönü: biraz sağdan ve yukarıdan, önü kapanmasın. */
const FOLLOW_DIRECTION = new THREE.Vector3(0.2, 0.1, 1).normalize();
const FOLLOW_RESPONSE = 6;
const WALL_MARGIN = 0.12;
/** Kamera bundan yakınsa karakterin içine girer; karakter gizlenir. */
const MIN_CHARACTER_DISTANCE = 0.55;

const WALK_FOV = 70;
/** Seçim ekranında karaktere önden bakan kamera. */
const SHOWCASE = { fov: 36, distance: 3.1, height: 1.22, lookAt: 0.9 };

/** POV, 3. şahıs ve karakter seçim kamerası. */
export class View {
  readonly camera = new THREE.PerspectiveCamera(WALK_FOV, 1, 0.05, 60);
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

  /** Karakteri önden gösterir; geniş ekranda sağda durur ki soldaki seçim kartı üstünü örtmesin. */
  showcase({ position, facing }: Pose): void {
    this.setFov(SHOWCASE.fov);
    const target = new THREE.Vector3(position.x, SHOWCASE.height, position.z);
    const front = new THREE.Vector3(-Math.sin(facing), 0, -Math.cos(facing));
    const distance = clampCamera(target, front, SHOWCASE.distance, this.boxes, ROOM, WALL_MARGIN);
    this.camera.position.copy(target).addScaledVector(front, distance);
    const aside = this.camera.aspect > 1.2 ? 0.17 : 0;
    const pitch = Math.atan2(SHOWCASE.lookAt - SHOWCASE.height, distance);
    this.camera.rotation.set(pitch, facing + Math.PI + aside, 0);
  }

  private setFov(fov: number): void {
    if (this.camera.fov === fov) return;
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
  }

  update(dt: number, input: Input, target: Vec2): void {
    this.setFov(WALK_FOV);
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
