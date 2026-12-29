import { PEOPLE } from './world/people';

/** Kartın akustik panel renkleri; vesikalıkların fonu da bunlardan seçilir. */
export const TILE_COLORS = ['#a5364a', '#9b9ca1', '#2f7090', '#d97a3a'];
const MIN_TILES = 6;

/** Karakter seçimi: her kişi karttaki bir panel, boş paneller sırasını bekleyenler için. */
export function buildPicker(portraits: string[], onSelect: (index: number) => void): void {
  const picker = document.querySelector<HTMLElement>('#picker')!;
  const name = document.querySelector<HTMLElement>('#name')!;
  const tiles: HTMLElement[] = PEOPLE.map((person, i) => {
    const input = Object.assign(document.createElement('input'), {
      type: 'radio',
      name: 'character',
      value: person.id,
      checked: i === 0,
      ariaLabel: person.name,
    });
    input.addEventListener('change', () => {
      name.textContent = person.name;
      onSelect(i);
    });
    const portrait = Object.assign(document.createElement('img'), { src: portraits[i], alt: '' });
    const tile = document.createElement('label');
    tile.title = person.name;
    tile.append(input, portrait);
    return tile;
  });
  for (let i = tiles.length; i < MIN_TILES; i++) {
    const empty = document.createElement('div');
    empty.style.background = TILE_COLORS[(i * 3 + 1) % TILE_COLORS.length];
    tiles.push(empty);
  }
  picker.append(...tiles);
  name.textContent = PEOPLE[0].name;
}
