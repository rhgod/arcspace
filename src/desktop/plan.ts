import type { Box, Vec2 } from '../collision';
import { el } from '../dom';
import { BENCHES, DESK, DOORS, ENTRANCE, PILLAR, PLANT, ROOM, RUG, STUB, seats } from '../layout';
import type { DesktopContext } from './apps';

/** 1 SVG birimi = 1 cm. */
const SCALE = 100;

/** Odanın ölçülerinden çizilen kat planı; dolu koltuklar ve oturduğun yer işaretlidir. */
export function officePlan({ userName, seatId, colleagues }: DesktopContext): HTMLElement {
  const plan = svg('svg', {
    viewBox: `-20 -20 ${ROOM.width * SCALE + 40} ${ROOM.depth * SCALE + 40}`,
    role: 'img',
    'aria-label': 'Ofisin kuşbakışı planı',
  });
  plan.append(
    rect({ minX: 0, minZ: 0, maxX: ROOM.width, maxZ: ROOM.depth }, 'room'),
    circle(RUG, RUG.radius, 'rug'),
    ...[STUB, PILLAR].map((wall) => rect(wall, 'wall')),
    ...DOORS.map(({ z }) =>
      rect({ minX: ROOM.width - 0.06, maxX: ROOM.width + 0.06, minZ: z - 0.45, maxZ: z + 0.45 }, 'door'),
    ),
    rect({ minX: ENTRANCE.x0, maxX: ENTRANCE.x1, minZ: ROOM.depth - 0.06, maxZ: ROOM.depth + 0.06 }, 'door'),
    circle(PLANT, 0.35, 'plant'),
    ...BENCHES.map(({ cx, z0, cols }) =>
      rect({ minX: cx - DESK.depth, maxX: cx + DESK.depth, minZ: z0, maxZ: z0 + cols * DESK.width }, 'bench'),
    ),
    ...seats().flatMap(({ id, index, x, z, chair }) => {
      const name = id === seatId ? userName : colleagues.get(id);
      const state = id === seatId ? 'you' : name ? 'busy' : 'free';
      return [circle(chair, 0.24, state), label(name ?? `${index + 1}`, { x, z }, name ? 'name' : 'number')];
    }),
  );
  return el(
    'div',
    { className: 'plan' },
    plan,
    el(
      'p',
      {},
      el('i', { className: 'you' }),
      'Sen ',
      el('i', { className: 'busy' }),
      'Dolu ',
      el('i'),
      'Boş',
    ),
  );
}

function svg(tag: string, attributes: Record<string, string | number>): SVGElement {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, `${value}`);
  return element;
}

const rect = ({ minX, maxX, minZ, maxZ }: Omit<Box, 'height'>, className: string) =>
  svg('rect', {
    x: minX * SCALE,
    y: minZ * SCALE,
    width: (maxX - minX) * SCALE,
    height: (maxZ - minZ) * SCALE,
    class: className,
  });

const circle = ({ x, z }: Vec2, radius: number, className: string) =>
  svg('circle', { cx: x * SCALE, cy: z * SCALE, r: radius * SCALE, class: className });

function label(text: string, { x, z }: Vec2, className: string): SVGElement {
  const element = svg('text', { x: x * SCALE, y: z * SCALE, class: className });
  element.textContent = text;
  return element;
}
