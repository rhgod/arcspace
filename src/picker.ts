import { el, find } from './dom';
import { load, save } from './storage';
import { PEOPLE } from './world/people';

/** Kartın akustik panel renkleri; vesikalıkların fonu da bunlardan seçilir. */
export const TILE_COLORS = ['#a5364a', '#9b9ca1', '#2f7090', '#d97a3a'];

/** Karakter seçimi: her kişi karttaki bir panel. Son seçim hatırlanır. */
export function buildPicker(portraits: string[], onSelect: (index: number) => void): void {
  const remembered = load('character', PEOPLE[0].id);
  const selected = Math.max(
    0,
    PEOPLE.findIndex(({ id }) => id === remembered),
  );
  const tiles = PEOPLE.map(({ id, name }, i) => {
    const input = el('input', { type: 'radio', name: 'character', value: id, checked: i === selected });
    input.addEventListener('change', () => {
      save('character', id);
      onSelect(i);
    });
    return el('label', {}, input, el('img', { src: portraits[i], alt: '' }), el('span', {}, name));
  });
  find('#picker').append(...tiles);
  if (selected > 0) onSelect(selected);
}
