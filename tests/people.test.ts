import { describe, expect, it } from 'vitest';
import { DESK_DECOR, seats } from '../src/layout';
import { PEOPLE } from '../src/world/people';

describe('karakterler', () => {
  it('her karakterin kendine ait, var olan bir koltuğu var', () => {
    const ids = seats().map(({ id }) => id);
    for (const { id, seat } of PEOPLE) expect(ids, id).toContain(seat);
    // Klavye yerine çanta duran masada çalışılmaz.
    for (const { id, seat } of PEOPLE) expect(DESK_DECOR[seat], id).toBeUndefined();
    expect(new Set(PEOPLE.map(({ seat }) => seat)).size).toBe(PEOPLE.length);
  });

  it('kimlikler benzersiz ve herkesin adı var', () => {
    expect(new Set(PEOPLE.map(({ id }) => id)).size).toBe(PEOPLE.length);
    for (const { id, name } of PEOPLE) expect(name.trim(), id).not.toBe('');
  });
});
