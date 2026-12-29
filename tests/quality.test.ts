import { describe, expect, it } from 'vitest';
import { AutoQuality, QUALITY_LEVELS } from '../src/quality';

function play(quality: AutoQuality, frame: number, seconds: number): number {
  let changes = 0;
  for (let time = 0; time < seconds; time += frame) if (quality.record(frame)) changes++;
  return changes;
}

describe('AutoQuality', () => {
  it('akıcı bilgisayarda en iyi kalitede kalır', () => {
    const quality = new AutoQuality();
    expect(play(quality, 1 / 60, 60)).toBe(0);
    expect(quality.current).toBe(QUALITY_LEVELS[0]);
  });

  it('yavaş bilgisayarda kademe kademe en hafife iner ve orada durur', () => {
    const quality = new AutoQuality();
    expect(play(quality, 1 / 20, 60)).toBe(QUALITY_LEVELS.length - 1);
    expect(quality.current).toBe(QUALITY_LEVELS.at(-1));
  });

  it('açılıştaki kısa takılmayı yavaşlık saymaz', () => {
    const quality = new AutoQuality();
    play(quality, 1 / 10, 1.9);
    expect(play(quality, 1 / 60, 30)).toBe(0);
  });

  it('arka plandan dönen sekmenin uzun karelerini saymaz', () => {
    const quality = new AutoQuality();
    play(quality, 1 / 60, 3);
    expect(play(quality, 1, 60)).toBe(0);
  });
});
