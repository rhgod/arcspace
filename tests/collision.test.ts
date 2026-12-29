import { describe, expect, it } from 'vitest';
import { clampCamera, moveCircle, moveVector } from '../src/collision';

const room = { width: 10, depth: 10, height: 2.7 };
const wall = { minX: 4, maxX: 4.2, minZ: 0, maxZ: 10, height: 2.7 };

describe('hareket', () => {
  it('oda sınırında durur', () => {
    const p = moveCircle({ x: 1, z: 1 }, { x: -5, z: 0 }, 0.25, [], room);
    expect(p.x).toBeCloseTo(0.25);
  });
  it('büyük adımda ince duvarın içinden geçmez', () => {
    expect(moveCircle({ x: 1, z: 5 }, { x: 8, z: 0 }, 0.25, [wall], room).x).toBeCloseTo(3.75);
  });
  it('duvar boyunca kayar', () => {
    const p = moveCircle({ x: 3.7, z: 5 }, { x: 1, z: 1 }, 0.25, [wall], room);
    expect(p.x).toBeCloseTo(3.75);
    expect(p.z).toBeCloseTo(6);
  });
  it('dar aralıkta engelin içine itilmez', () => {
    const a = { minX: 0, maxX: 4, minZ: 4, maxZ: 5, height: 1 };
    const b = { minX: 0, maxX: 4, minZ: 5.3, maxZ: 6.3, height: 1 };
    expect(moveCircle({ x: 5, z: 5.15 }, { x: -3, z: 0 }, 0.25, [a, b], room).x).toBeGreaterThan(4);
  });
  it('çapraz yürüyüş düz yürüyüşten hızlı değil', () => {
    const v = moveVector({ forward: 1, right: 1 }, 0.7);
    expect(Math.hypot(v.x, v.z)).toBeCloseTo(1);
  });
  it('yaw 0 iken ileri kuzeydir, sağ doğudur', () => {
    expect(moveVector({ forward: 1, right: 0 }, 0).z).toBeCloseTo(-1);
    expect(moveVector({ forward: 0, right: 1 }, 0).x).toBeCloseTo(1);
  });
});

describe('3. şahıs kamera', () => {
  it('duvarın önünde kalır', () => {
    const d = clampCamera({ x: 3, y: 1.5, z: 5 }, { x: 1, y: 0, z: 0 }, 3, [wall], room, 0.15);
    expect(d).toBeCloseTo(0.85);
  });
  it('tavanı aşmaz, boşlukta tam mesafededir', () => {
    expect(clampCamera({ x: 5, y: 1.5, z: 5 }, { x: 0, y: 1, z: 0 }, 3, [], room, 0.15)).toBeCloseTo(1.05);
    expect(clampCamera({ x: 5, y: 1.5, z: 5 }, { x: 1, y: 0, z: 0 }, 3, [], room, 0.15)).toBe(3);
  });
  it('alçak mobilyanın üstünden geçer', () => {
    expect(
      clampCamera({ x: 3, y: 1.5, z: 5 }, { x: 1, y: 0, z: 0 }, 3, [{ ...wall, height: 0.75 }], room, 0.15),
    ).toBe(3);
  });
});
