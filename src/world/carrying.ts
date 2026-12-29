import * as THREE from 'three';
import { landing, type Ray, type Surface } from '../aim';
import { isFree, overlaps, type Box, type Vec3 } from '../collision';
import { BENCHES, DESK, ROOM, STUB, WINDOW, colliders } from '../layout';
import type { Player } from '../player';

const REACH = 2.1;
const FLOOR: Surface = { minX: 0, maxX: ROOM.width, minZ: 0, maxZ: ROOM.depth, y: 0 };
/** Masaların iki yakası; aradaki pay ayracın yeridir. */
const DESK_TOPS: Surface[] = BENCHES.flatMap(({ cx, z0, cols }) => {
  const row = { minZ: z0, maxZ: z0 + cols * DESK.width, y: DESK.height };
  return [
    { ...row, minX: cx - DESK.depth, maxX: cx - 0.04 },
    { ...row, minX: cx + 0.04, maxX: cx + DESK.depth },
  ];
});
const SILLS: Surface[] = [
  { minX: 0, maxX: STUB.minX, minZ: 0, maxZ: 0.2, y: WINDOW.sill + 0.04 },
  { minX: STUB.maxX, maxX: ROOM.width, minZ: 0, maxZ: 0.2, y: WINDOW.sill + 0.04 },
];
const SURFACES = [FLOOR, ...DESK_TOPS, ...SILLS];
/** Eşyanın duracağı yeri gösteren halkanın yüzeyden yüksekliği. */
const MARKER_LIFT = 0.018;
/** POV'da eşya aynı oranda küçülüp yaklaşır: görüntüsü değişmez, duvara ve sandalyeye girmez. */
const POV_SCALE = 0.35;

/** Eldeki eşya: taşınır ve boş bir yüzeye bırakılır. */
export class Carrying {
  item: THREE.Mesh | null = null;
  /** Eldeki eşyanın bırakılacağı yer; uygun bir yere bakılmıyorsa `null`. */
  spot: Vec3 | null = null;
  readonly marker = new THREE.Mesh(
    new THREE.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#ffc766', transparent: true, opacity: 0.9, depthWrite: false }),
  );
  private readonly floorObstacles = colliders();

  /** `obstacles`: üstüne eşya konamayan masaüstü eşyaları. */
  constructor(
    private readonly scene: THREE.Object3D,
    private readonly obstacles: THREE.Object3D[],
  ) {
    this.marker.visible = false;
    scene.add(this.marker);
  }

  take(item: THREE.Mesh): void {
    this.item = item;
    this.scene.attach(item);
    item.castShadow = false; // elde sallanırken gölgesi donuk kalırdı
  }

  /** Eşyayı gösterilen yere koyar; yer yoksa elde kalır. */
  put(yaw: number): void {
    if (!this.item || !this.spot) return;
    this.item.position.set(this.spot.x, this.spot.y, this.spot.z);
    this.item.rotation.set(0, yaw, 0);
    this.item.scale.setScalar(1);
    this.item.castShadow = true;
    this.item = null;
    this.spot = null;
    this.marker.visible = false;
  }

  aim(ray: Ray, eye: Vec3): void {
    this.spot = this.item && this.findSpot(ray, eye, footprint(this.item));
    this.marker.visible = this.spot !== null;
    if (!this.item || !this.spot) return;
    this.marker.position.set(this.spot.x, this.spot.y + MARKER_LIFT, this.spot.z);
    this.marker.scale.setScalar(footprint(this.item) + 0.02);
  }

  /** POV'da görüşün sağ altında, 3. şahısta karakterin sağ elinde tutar. */
  hold(camera: THREE.Camera, player: Player, thirdPerson: boolean): void {
    if (!this.item) return;
    const size = footprint(this.item);
    const yaw = thirdPerson ? (player.chair?.yaw ?? player.facing) : camera.rotation.y;
    if (thirdPerson) {
      const { x, y, z } = player.eye;
      const offset = new THREE.Vector3(0.19, y - 0.66, -0.3 - size * 0.6);
      this.item.position.copy(offset.applyAxisAngle(UP, yaw)).add({ x, y: 0, z } as THREE.Vector3);
    } else {
      this.item.position.set(0.2 + size * 0.7, -0.24 - size * 0.9, -0.42 - size * 1.4);
      this.item.position.multiplyScalar(POV_SCALE).applyMatrix4(camera.matrixWorld);
    }
    this.item.rotation.set(0, yaw, 0);
    this.item.scale.setScalar(thirdPerson ? 1 : POV_SCALE);
  }

  private findSpot(ray: Ray, eye: Vec3, radius: number): Vec3 | null {
    const spot = landing(ray, SURFACES, radius);
    if (!spot || Math.hypot(spot.x - eye.x, spot.y - eye.y, spot.z - eye.z) > REACH) return null;
    if (spot.y === 0 && !isFree(spot.x, spot.z, radius, this.floorObstacles, ROOM)) return null;
    const taken = this.obstacles.some((object) => object !== this.item && blocks(object, spot, radius));
    return taken ? null : spot;
  }
}

const UP = new THREE.Vector3(0, 1, 0);

/** Eşyanın yüzeyde kapladığı yarıçap. */
export function footprint({ geometry }: THREE.Mesh): number {
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox!;
  return Math.max(max.x - min.x, max.z - min.z) / 2;
}

const bounds = new THREE.Box3();
function blocks(object: THREE.Object3D, spot: Vec3, radius: number): boolean {
  bounds.setFromObject(object);
  if (Math.abs(bounds.min.y - spot.y) > 0.1) return false;
  const box: Box = {
    minX: bounds.min.x,
    maxX: bounds.max.x,
    minZ: bounds.min.z,
    maxZ: bounds.max.z,
    height: bounds.max.y,
  };
  return overlaps(spot.x, spot.z, radius, box);
}
