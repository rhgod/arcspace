import { PLAYER_RADIUS, moveCircle, moveVector, type Vec2 } from './collision';
import type { Input } from './input';
import { ROOM, SPAWN, colliders } from './layout';

const WALK_SPEED = 2;
const RUN_SPEED = 4;
const RESPONSE = 12; // hızlanma ve dönüşün hedefe yaklaşma oranı (1/s)

/** Karakterin durduğu yer, baktığı yön ve hızı (m/s). */
export interface Pose {
  position: Vec2;
  facing: number;
  speed: number;
}

/** Oyuncunun konumu ve yönü; görselden bağımsızdır. */
export class Player implements Pose {
  position: Vec2 = { x: SPAWN.x, z: SPAWN.z };
  facing = SPAWN.yaw;
  /** Son karedeki gerçek hız; duvara yürürken sıfıra iner. */
  speed = 0;
  private targetSpeed = 0;
  private boxes = colliders();

  update(dt: number, input: Input): void {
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

function shortestAngle(from: number, to: number): number {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}
