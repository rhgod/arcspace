import { describe, expect, it } from 'vitest';
import {
  BENCHES,
  DESK,
  DESK_DECOR,
  DESK_LAMPS,
  DOOR,
  DOORS,
  PICTURES,
  ROOM,
  RUG,
  SPAWN,
  colliders,
  seats,
} from '../src/layout';
import { PLAYER_RADIUS, isFree } from '../src/collision';

describe('yerleşim', () => {
  it('masalarda doğru sayıda kişi var', () => {
    const count = (id: string) => seats().filter((s) => s.id.startsWith(id)).length;
    expect(BENCHES.map((b) => [b.id, count(b.id)])).toEqual([
      ['A', 8],
      ['B', 6],
      ['C', 4],
      ['D', 10],
    ]);
  });

  it('B ve D cama, A ve C güney bölmesine yapışık', () => {
    for (const b of BENCHES) {
      const gap = 'BD'.includes(b.id) ? b.z0 : ROOM.depth - (b.z0 + b.cols * DESK.width);
      expect(gap, b.id).toBeGreaterThanOrEqual(0);
      expect(gap, b.id).toBeLessThan(0.05);
    }
  });

  it('arka arkaya duran sıralar aynı hizada: A ile B, C ile D', () => {
    const [a, b, c, d] = BENCHES.map(({ cx }) => cx);
    expect(a).toBe(b);
    expect(c).toBe(d);
  });

  it('doğu duvarında 3 kapı var, yalnızca güneydeki karanlık', () => {
    expect(DOORS.map((d) => d.lit)).toEqual([true, true, false]);
    expect(DOORS[1].z).toBeGreaterThan(DOORS[0].z);
    expect(DOORS[2].z).toBeGreaterThan(DOORS[1].z);
  });

  it('masa lambaları var olan ve başka süs taşımayan masalarda', () => {
    const ids = seats().map((s) => s.id);
    for (const id of DESK_LAMPS) {
      expect(ids).toContain(id);
      expect(DESK_DECOR[id], id).toBeUndefined();
    }
  });

  it('halı hiçbir masanın altına girmiyor', () => {
    for (const b of BENCHES) {
      const dx = Math.max(Math.abs(RUG.x - b.cx) - DESK.depth, 0);
      const dz = Math.max(b.z0 - RUG.z, RUG.z - (b.z0 + b.cols * DESK.width), 0);
      expect(Math.hypot(dx, dz), b.id).toBeGreaterThan(RUG.radius);
    }
  });

  it('tablolar kapıların üstüne binmiyor', () => {
    for (const p of PICTURES)
      for (const d of DOORS) expect(Math.abs(p.z - d.z)).toBeGreaterThan((p.width + DOOR.width) / 2);
  });

  it('başlangıç noktasından her koltuğa ve kapıya yürünebilir', () => {
    const step = 0.1;
    const boxes = colliders();
    const key = (i: number, j: number) => `${i},${j}`;
    const free = (i: number, j: number) => isFree(i * step, j * step, PLAYER_RADIUS, boxes, ROOM);
    const start: [number, number] = [Math.round(SPAWN.x / step), Math.round(SPAWN.z / step)];
    expect(free(...start)).toBe(true);
    const seen = new Map([[key(...start), start]]);
    const queue = [start];
    while (queue.length) {
      const [i, j] = queue.pop()!;
      for (const n of [
        [i + 1, j],
        [i - 1, j],
        [i, j + 1],
        [i, j - 1],
      ] as [number, number][]) {
        if (!seen.has(key(...n)) && free(...n)) {
          seen.set(key(...n), n);
          queue.push(n);
        }
      }
    }
    const near = (x: number, z: number) =>
      Math.min(...[...seen.values()].map(([i, j]) => Math.hypot(i * step - x, j * step - z)));
    for (const s of seats()) expect(near(s.chair.x, s.chair.z), s.id).toBeLessThan(0.75);
    for (const d of DOORS) expect(near(ROOM.width, d.z)).toBeLessThan(0.6);
  });
});
