import * as THREE from 'three';
import type { Ray } from './aim';
import { clampCamera, type Vec3 } from './collision';
import type { Input } from './input';
import type { Pose } from './player';
import { ROOM, colliders } from './layout';

const FOLLOW_DISTANCE = 2.7;
/** 3. şahıs kamerasının karaktere göre yönü: biraz sağdan ve yukarıdan, önü kapanmasın. */
const FOLLOW_DIRECTION = new THREE.Vector3(0.2, 0.1, 1).normalize();
const FOLLOW_RESPONSE = 6;
const WALL_MARGIN = 0.12;
/** Kamera bundan yakınsa karakterin içine girer; karakter gizlenir. */
const MIN_CHARACTER_DISTANCE = 0.55;

const WALK_FOV = 70;
/** Dik tutulan telefonda da yana doğru en az bu kadar görünür (derece). */
const MIN_SIDE_FOV = 52;
/** Seçim ekranında karaktere önden bakan kamera. */
const SHOWCASE = { fov: 36, distance: 3.1, height: 1.22, lookAt: 0.9 };

/** Bilgisayar ekranının tam karşısına geçen kamera; ekran, pencerenin `fill` kadarını kaplar. */
const SCREEN = { fov: 40, fill: { width: 0.94, height: 0.88 } };
/** Oturma, kalkma ve ekrana yaklaşma süresi (s). */
const GLIDE_SECONDS = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 0.55;

interface Shot {
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  fov: number;
}

/** POV, 3. şahıs, bilgisayar ekranı ve karakter seçim kamerası. */
export class View {
  readonly camera = new THREE.PerspectiveCamera(WALK_FOV, 1, 0.05, 60);
  thirdPerson = false;
  private walkFov = WALK_FOV;
  private distance = 0;
  private from: Shot | null = null;
  private glided = 0;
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
    const side = Math.tan(THREE.MathUtils.degToRad(MIN_SIDE_FOV / 2));
    this.walkFov = Math.max(WALK_FOV, 2 * THREE.MathUtils.radToDeg(Math.atan(side / this.camera.aspect)));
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

  /** Kamerayı bulunduğu yerden bir sonraki bakışa yumuşak geçirir. */
  glide(): void {
    const { position, quaternion, fov } = this.camera;
    this.from = { position: position.clone(), quaternion: quaternion.clone(), fov };
    this.glided = 0;
  }

  /** Görüntünün bir noktasından odaya giden ışın; `x` ve `y` -1..1, ortası sıfır. */
  ray(x = 0, y = 0): Ray {
    const { position } = this.camera;
    const direction = new THREE.Vector3(x, y, 0.5).unproject(this.camera).sub(position).normalize();
    return { origin: position, direction };
  }

  get gliding(): boolean {
    return this.from !== null;
  }

  /** Bilgisayar ekranına tam karşıdan bakar. */
  focus(dt: number, display: THREE.Mesh): void {
    this.setFov(SCREEN.fov);
    const slope = Math.tan(THREE.MathUtils.degToRad(SCREEN.fov / 2)) * 2;
    const distance = this.framedHeight(display) / slope;
    display.getWorldQuaternion(this.camera.quaternion);
    display.getWorldPosition(this.camera.position);
    this.camera.translateZ(distance);
    this.settle(dt);
  }

  /** `focus` bitince ekranın, `height` yüksekliğindeki pencerede kapladığı yer. */
  frameOf(display: THREE.Mesh, height: number): { width: number; height: number } {
    const scale = height / this.framedHeight(display);
    return { width: display.scale.x * scale, height: display.scale.y * scale };
  }

  /** Ekranın hizasında kameraya sığan yükseklik (m). */
  private framedHeight({ scale }: THREE.Mesh): number {
    const { width, height } = SCREEN.fill;
    return Math.max(scale.y / height, scale.x / width / this.camera.aspect);
  }

  private settle(dt: number): void {
    if (!this.from) return;
    this.glided += dt;
    const { position, quaternion, fov } = this.from;
    const t =
      this.glided < GLIDE_SECONDS ? THREE.MathUtils.smootherstep(this.glided / GLIDE_SECONDS, 0, 1) : 1;
    this.camera.position.lerpVectors(position, this.camera.position.clone(), t);
    this.camera.quaternion.slerpQuaternions(quaternion, this.camera.quaternion.clone(), t);
    this.setFov(THREE.MathUtils.lerp(fov, this.camera.fov, t));
    if (t === 1) this.from = null;
  }

  private setFov(fov: number): void {
    if (this.camera.fov === fov) return;
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
  }

  update(dt: number, input: Input, eye: Vec3): void {
    this.setFov(this.walkFov);
    this.camera.rotation.set(input.pitch, input.yaw, 0);
    this.camera.position.set(eye.x, eye.y, eye.z);
    if (this.thirdPerson) this.follow(dt);
    this.settle(dt);
    this.camera.updateMatrixWorld();
  }

  private follow(dt: number): void {
    const back = FOLLOW_DIRECTION.clone().applyEuler(this.camera.rotation);
    const free = clampCamera(this.camera.position, back, FOLLOW_DISTANCE, this.boxes, ROOM, WALL_MARGIN);
    // Engel çıkınca hemen yaklaş, açılınca yumuşak uzaklaş.
    const eased = this.distance + (FOLLOW_DISTANCE - this.distance) * Math.min(1, dt * FOLLOW_RESPONSE);
    this.distance = Math.min(free, eased);
    this.camera.position.addScaledVector(back, this.distance);
  }
}
