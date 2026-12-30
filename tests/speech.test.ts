import { describe, expect, it } from 'vitest';
import { letterTimes } from '../src/speech';

describe('konuşma', () => {
  it('harfler sırayla söylenir, noktalamada soluk alınır', () => {
    const times = letterTimes('Ah, ne');
    expect(times).toHaveLength(6);
    expect(times[0]).toBe(0);
    const gaps = times.slice(1).map((time, i) => time - times[i]);
    expect(Math.min(...gaps)).toBeGreaterThan(0);
    expect(gaps[2]).toBe(Math.max(...gaps));
  });
});
