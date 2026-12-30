import { describe, expect, it } from 'vitest';
import { stickMove } from '../src/touch';

describe('yürüme kolu', () => {
  it('yukarı itince ileri, sağa itince sağa yürütür', () => {
    expect(stickMove(0, -40).move!.forward).toBeGreaterThan(0);
    expect(stickMove(40, 0).move!.right).toBeGreaterThan(0);
  });
  it('titreyen parmak yürütmez', () => {
    expect(stickMove(4, -4)).toEqual({ move: null, running: false });
  });
  it('uzağa itince koşturur', () => {
    expect(stickMove(0, -50).running).toBe(false);
    expect(stickMove(0, -90).running).toBe(true);
  });
});
