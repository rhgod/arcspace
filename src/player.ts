import { PLAYER_RADIUS, moveCircle, moveVector, type Vec2, type Vec3 } from './collision';
import type { Input } from './input';
import { ROOM, SPAWN, colliders, type Seat } from './layout';

const WALK_SPEED = 2;
const RUN_SPEED = 4;
const RESPONSE = 12; // hızlanma ve dönüşün hedefe yaklaşma oranı (1/s)

/** Karakterin durduğu yer, baktığı yön ve hızı (m/s). */
export interface Pose {
  position: Vec2;
  facing: number;
  speed: number;
}

export interface ChairPose extends Vec2 {
  yaw: number;
}

/** Göz yüksekliği (m). */
const STANDING_EYE = 1.62;
const SEATED_EYE = 1.26;

/** Oyuncunun konumu ve yönü; görselden bağımsızdır. */
export class Player implements Pose {
  position: Vec2 = { x: SPAWN.x, z: SPAWN.z };
  facing = SPAWN.yaw;
  /** Son karedeki gerçek hız; duvara yürürken sıfıra iner. */
  speed = 0;
  /** Oturduğu koltuk. Kalkınca, oturmadan önce durduğu yere döner. */
  seat: Seat | null = null;
  private targetSpeed = 0;
  private boxes = colliders();

  /** Oturduğu sandalyenin masaya dönük hali. */
  get chair(): ChairPose | null {
    return this.seat && { x: this.seat.chair.x, z: this.seat.chair.z, yaw: this.seat.yaw };
  }

  get eye(): Vec3 {
    const { x, z } = this.chair ?? this.position;
    return { x, y: this.seat ? SEATED_EYE : STANDING_EYE, z };
  }

  update(dt: number, input: Input): void {
    if (this.seat) {
      this.speed = 0;
      return;
    }
    const direction = moveVector(input.move, input.yaw);
    const moving = direction.x !== 0 || direction.z !== 0;
    const blend = Math.min(1, dt * RESPONSE);
    const wanted = moving ? (input.running ? RUN_SPEED : WALK_SPEED) : 0;
    this.targetSpeed += (wanted - this.targetSpeed) * blend;
    this.speed = 0;
    if (!moving || dt === 0) return;

    const distance = this.targetSpeed * dt;
    const previous = this.position;
    this.position = moveCircle(
      previous,
      { x: direction.x * distance, z: direction.z * distance },
      PLAYER_RADIUS,
      this.boxes,
      ROOM,
    );
    this.speed = Math.hypot(this.position.x - previous.x, this.position.z - previous.z) / dt;
    this.facing += shortestAngle(this.facing, Math.atan2(-direction.x, -direction.z)) * blend;
  }
}

export function shortestAngle(from: number, to: number): number {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}
