import { clamp, clampCamera, type Bounds, type Box, type Vec3 } from './collision';

/** Saf (Three.js'siz) nişan alma: neye bakılıyor, eldeki eşya nereye konur? */

export interface Ray {
  origin: Vec3;
  /** Birim vektör. */
  direction: Vec3;
}

/** Üstüne eşya konabilen yatay yüzey. */
export interface Surface {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  y: number;
}

/**
 * Bakış ışını noktanın `radius` yakınından geçiyorsa ne kadar ortaladığını döndürür
 * (0 tam ortası, 1 kenarı), yoksa `null`.
 */
export function aimAt({ origin, direction }: Ray, point: Vec3, radius: number): number | null {
  const to = subtract(point, origin);
  const along = dot(to, direction);
  if (along <= 0) return null;
  const miss = Math.sqrt(Math.max(0, dot(to, to) - along * along)) / radius;
  return miss <= 1 ? miss : null;
}

/** Nokta gözden en fazla `reach` uzakta ve arada duvar yok mu? */
export function canReach(eye: Vec3, point: Vec3, reach: number, walls: Box[], room: Bounds): boolean {
  const to = subtract(point, eye);
  const distance = Math.sqrt(dot(to, to));
  if (distance > reach) return false;
  if (distance === 0) return true;
  const direction = { x: to.x / distance, y: to.y / distance, z: to.z / distance };
  return clampCamera(eye, direction, distance, walls, room, 0) > distance - 0.05;
}

/** Aşağı bakan ışının değdiği ilk yüzeyde, `radius` kadar yer kaplayan eşyanın duracağı nokta. */
export function landing({ origin, direction }: Ray, surfaces: Surface[], radius: number): Vec3 | null {
  if (direction.y >= 0) return null;
  let nearest = Infinity;
  let spot: Vec3 | null = null;
  for (const surface of surfaces) {
    const along = (surface.y - origin.y) / direction.y;
    const x = origin.x + direction.x * along;
    const z = origin.z + direction.z * along;
    const hit = x >= surface.minX && x <= surface.maxX && z >= surface.minZ && z <= surface.maxZ;
    if (!hit || along <= 0 || along >= nearest) continue;
    nearest = along;
    spot = {
      x: inset(x, surface.minX, surface.maxX, radius),
      y: surface.y,
      z: inset(z, surface.minZ, surface.maxZ, radius),
    };
  }
  return spot;
}

/** Değeri kenardan `margin` içeri çeker; aralık dar ise ortasına. */
function inset(value: number, min: number, max: number, margin: number): number {
  return max - min < margin * 2 ? (min + max) / 2 : clamp(value, min + margin, max - margin);
}

const subtract = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const dot = (a: Vec3, b: Vec3): number => a.x * b.x + a.y * b.y + a.z * b.z;
