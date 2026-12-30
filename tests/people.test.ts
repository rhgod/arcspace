import { describe, expect, it } from 'vitest';
import { seats } from '../src/layout';
import { PEOPLE } from '../src/world/people';

describe('karakterler', () => {
  it('her karakterin kendine ait, var olan bir koltuğu var', () => {
    const ids = seats().map(({ id }) => id);
    for (const { id, seat } of PEOPLE) expect(ids, id).toContain(seat);
    expect(new Set(PEOPLE.map(({ seat }) => seat)).size).toBe(PEOPLE.length);
  });

  it('kimlikler benzersiz ve herkesin adı var', () => {
    expect(new Set(PEOPLE.map(({ id }) => id)).size).toBe(PEOPLE.length);
    for (const { id, name } of PEOPLE) expect(name.trim(), id).not.toBe('');
  });
});
