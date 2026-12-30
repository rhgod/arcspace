import { COLOR } from './kit';

/** Karakterin görünüşü; `body.ts`, `head.ts` ve `shoes.ts` bu seçeneklerden kurar. */
export interface Look {
  skin: string;
  hair: { style: 'swept' | 'curtain'; color: string };
  /** Kirli sakalın rengi; yoksa sakalsız. */
  beard?: string;
  top: { kind: 'sweater' | 'tshirt'; color: string };
  bottom: { kind: 'jeans' | 'shorts'; color: string };
  shoes: 'sneakers' | 'raceClogs';
  watch?: boolean;
}

interface Person {
  id: string;
  name: string;
  /** Seçilmediğinde oturduğu koltuk (`layout.ts`). */
  seat: string;
  /** Mırıltısının perdesi (Hz); düşük değer kalın, yüksek değer ince ses. */
  pitch: number;
  look: Look;
}

/** Seçilebilen karakterler. Seçilmeyenler ofiste masasında oturur. */
export const PEOPLE: Person[] = [
  {
    id: 'evrim',
    name: 'Evrim',
    seat: 'DW1',
    pitch: 210,
    look: {
      skin: COLOR.skinLight,
      hair: { style: 'curtain', color: COLOR.hairDark },
      beard: COLOR.stubble,
      top: { kind: 'tshirt', color: COLOR.tee },
      bottom: { kind: 'shorts', color: COLOR.charcoal },
      shoes: 'raceClogs',
      watch: true,
    },
  },
  {
    id: 'misafir',
    name: 'Misafir',
    seat: 'AE3',
    pitch: 280,
    look: {
      skin: COLOR.skin,
      hair: { style: 'swept', color: COLOR.hair },
      top: { kind: 'sweater', color: COLOR.sweater },
      bottom: { kind: 'jeans', color: COLOR.denim },
      shoes: 'sneakers',
    },
  },
];
