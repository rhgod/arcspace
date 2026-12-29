import { describe, expect, it } from 'vitest';
import { aimAt, canReach, landing, type Surface } from '../src/aim';

const eye = { x: 1, y: 1.6, z: 5 };
const east = { origin: eye, direction: { x: 1, y: 0, z: 0 } };
const down = { origin: eye, direction: { x: Math.SQRT1_2, y: -Math.SQRT1_2, z: 0 } };
const room = { width: 10, depth: 10, height: 2.7 };
const floor: Surface = { minX: 0, maxX: 10, minZ: 0, maxZ: 10, y: 0 };
const desk: Surface = { minX: 1.5, maxX: 3, minZ: 4, maxZ: 6, y: 0.75 };

describe('nişan alma', () => {
  it('ortalanan hedefi seçer, uzağından geçileni ve arkadakini seçmez', () => {
    expect(aimAt(east, { x: 2, y: 1.6, z: 5 }, 0.2)).toBeCloseTo(0);
    expect(aimAt(east, { x: 2, y: 1.7, z: 5 }, 0.2)).toBeCloseTo(0.5);
    expect(aimAt(east, { x: 2, y: 2, z: 5 }, 0.2)).toBeNull();
    expect(aimAt(east, { x: 0, y: 1.6, z: 5 }, 0.2)).toBeNull();
  });

  it('kol mesafesi dışına ve duvarın arkasına uzanmaz', () => {
    const wall = { minX: 2, maxX: 2.2, minZ: 0, maxZ: 10, height: 2.7 };
    const point = { x: 2.8, y: 1.6, z: 5 };
    expect(canReach(eye, point, 2, [], room)).toBe(true);
    expect(canReach(eye, point, 1, [], room)).toBe(false);
    expect(canReach(eye, point, 2, [wall], room)).toBe(false);
  });
});

describe('eşya bırakma', () => {
  it('önce değdiği yüzeye, yani yere değil masaya konur', () => {
    expect(landing(down, [floor, desk], 0.1)).toMatchObject({ x: 1.85, y: 0.75 });
    expect(landing(down, [floor], 0.1)).toMatchObject({ x: 2.6, y: 0 });
  });

  it('masanın kenarından taşmaz', () => {
    const spot = landing(down, [{ ...desk, minX: 1.84 }], 0.1);
    expect(spot!.x).toBeCloseTo(1.94);
  });

  it('yukarı bakarken yer bulmaz', () => {
    expect(landing(east, [floor, desk], 0.1)).toBeNull();
  });
});
