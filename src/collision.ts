/** Saf (Three.js'siz) çarpışma ve hareket fonksiyonları. */

export interface Box {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
}
export interface Bounds {
  width: number;
  depth: number;
  height: number;
}
export interface Vec2 {
  x: number;
  z: number;
}
export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export const PLAYER_RADIUS = 0.24;
const EPS = 1e-6;

/** `r` yarıçaplı daire kutuya giriyor mu? */
export function overlaps(x: number, z: number, r: number, o: Box): boolean {
  const dx = x - clamp(x, o.minX, o.maxX);
  const dz = z - clamp(z, o.minZ, o.maxZ);
  return Math.hypot(dx, dz) < r - EPS;
}

export function isFree(x: number, z: number, r: number, boxes: Box[], b: Bounds): boolean {
  if (x < r - EPS || z < r - EPS || x > b.width - r + EPS || z > b.depth - r + EPS) return false;
  return !boxes.some((o) => overlaps(x, z, r, o));
}

/** Daireyi hareket ettirir; engellerden dışarı iterek duvar boyunca kaydırır. */
export function moveCircle(from: Vec2, delta: Vec2, r: number, boxes: Box[], b: Bounds): Vec2 {
  const steps = Math.max(1, Math.ceil(Math.hypot(delta.x, delta.z) / (r / 2)));
  let pos = { ...from };
  for (let i = 0; i < steps; i++) {
    const next = { x: pos.x + delta.x / steps, z: pos.z + delta.z / steps };
    for (let pass = 0; pass < 3; pass++) {
      next.x = clamp(next.x, r, b.width - r);
      next.z = clamp(next.z, r, b.depth - r);
      for (const o of boxes) pushOut(next, r, o);
    }
    // Sıkışık köşede çözüm yoksa önceki geçerli konumda kal.
    if (isFree(next.x, next.z, r, boxes, b)) pos = next;
  }
  return pos;
}

function pushOut(p: Vec2, r: number, o: Box): void {
  const dx = p.x - clamp(p.x, o.minX, o.maxX);
  const dz = p.z - clamp(p.z, o.minZ, o.maxZ);
  const d = Math.hypot(dx, dz);
  if (d >= r) return;
  if (d > 0) {
    p.x += (dx / d) * (r - d);
    p.z += (dz / d) * (r - d);
    return;
  }
  const exits = [p.x - o.minX, o.maxX - p.x, p.z - o.minZ, o.maxZ - p.z];
  switch (exits.indexOf(Math.min(...exits))) {
    case 0:
      p.x = o.minX - r;
      break;
    case 1:
      p.x = o.maxX + r;
      break;
    case 2:
      p.z = o.minZ - r;
      break;
    default:
      p.z = o.maxZ + r;
  }
}

/** Girdiyi bakış yönüne göre birim (veya sıfır) dünya vektörüne çevirir. Yaw 0 = kuzey (-z). */
export function moveVector(input: { forward: number; right: number }, yaw: number): Vec2 {
  const len = Math.hypot(input.forward, input.right);
  if (len === 0) return { x: 0, z: 0 };
  const f = input.forward / len;
  const s = input.right / len;
  return { x: -Math.sin(yaw) * f + Math.cos(yaw) * s, z: -Math.cos(yaw) * f - Math.sin(yaw) * s };
}

/** `origin`den `dir` yönünde kameranın gidebileceği en uzak mesafe. */
export function clampCamera(
  origin: Vec3,
  dir: Vec3,
  max: number,
  boxes: Box[],
  b: Bounds,
  margin: number,
): number {
  let dist = max;
  const limit = (o: number, d: number, size: number) => {
    if (d > EPS) dist = Math.min(dist, (size - margin - o) / d);
    else if (d < -EPS) dist = Math.min(dist, (margin - o) / d);
  };
  limit(origin.x, dir.x, b.width);
  limit(origin.y, dir.y, b.height);
  limit(origin.z, dir.z, b.depth);

  for (const o of boxes) {
    let near = 0;
    let far = dist;
    const slab = (p: number, d: number, lo: number, hi: number) => {
      if (Math.abs(d) < EPS) {
        if (p < lo || p > hi) far = -1;
        return;
      }
      const t1 = (lo - p) / d;
      const t2 = (hi - p) / d;
      near = Math.max(near, Math.min(t1, t2));
      far = Math.min(far, Math.max(t1, t2));
    };
    slab(origin.x, dir.x, o.minX - margin, o.maxX + margin);
    slab(origin.y, dir.y, 0, o.height + margin);
    slab(origin.z, dir.z, o.minZ - margin, o.maxZ + margin);
    if (near <= far) dist = Math.min(dist, near);
  }
  return Math.max(0, dist);
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}
