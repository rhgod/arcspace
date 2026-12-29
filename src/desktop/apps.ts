import { el } from '../dom';
import { load, save } from '../storage';
import { officePlan } from './plan';

/** Uygulamanın ofis ve oturum hakkında bilebildikleri. */
export interface DesktopContext {
  /** Bilgisayarı kullanan kişi. */
  userName: string;
  seatId: string;
  /** Koltuklarında oturan iş arkadaşları: koltuk → ad. */
  colleagues: Map<string, string>;
  wallpapers: string[];
  wallpaper: number;
  setWallpaper(index: number): void;
  lock(): void;
}

export interface App {
  id: string;
  title: string;
  /** 24×24 kutuda SVG yolu. */
  icon: string;
  color: string;
  size: { width: number; height: number };
  /** Pencere her açıldığında içeriği kurar. */
  render(context: DesktopContext): HTMLElement;
}

/** Masaüstündeki uygulamalar. Yenisi bu listeye eklenince simgesi ve penceresi kendiliğinden çıkar. */
export const APPS: App[] = [
  {
    id: 'notes',
    title: 'Notlar',
    icon: 'M5 4h14v11l-5 5H5zM14 20v-5h5M8 8h8M8 12h5',
    color: '#d97a3a',
    size: { width: 440, height: 340 },
    render: notes,
  },
  {
    id: 'plan',
    title: 'Ofis planı',
    icon: 'M4 5l5-2 6 2 5-2v16l-5 2-6-2-5 2zM9 3v16M15 5v16',
    color: '#2f7090',
    size: { width: 460, height: 560 },
    render: officePlan,
  },
  {
    id: 'settings',
    title: 'Ayarlar',
    icon: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
    color: '#a5364a',
    size: { width: 460, height: 260 },
    render: settings,
  },
];

function notes({ userName }: DesktopContext): HTMLElement {
  const key = `notes:${userName}`;
  const status = el('p', { className: 'note-status' }, 'Bu tarayıcıda saklanır');
  const text = el('textarea', {
    value: load(key, ''),
    placeholder: 'Aklındakini yaz…',
    ariaLabel: 'Not',
    spellcheck: false,
  });
  text.addEventListener('input', () => {
    save(key, text.value);
    status.textContent = 'Kaydedildi';
  });
  return el('div', { className: 'notes' }, text, status);
}

function settings(context: DesktopContext): HTMLElement {
  const choices = context.wallpapers.map((url, index) => {
    const input = el('input', {
      type: 'radio',
      name: 'wallpaper',
      checked: index === context.wallpaper,
      ariaLabel: `Duvar kâğıdı ${index + 1}`,
    });
    input.addEventListener('change', () => context.setWallpaper(index));
    return el('label', {}, input, el('img', { src: url, alt: '' }));
  });
  const lock = el('button', { type: 'button', className: 'plain' }, 'Oturumu kapat');
  lock.addEventListener('click', () => context.lock());
  return el(
    'div',
    { className: 'settings' },
    el('h3', {}, 'Duvar kâğıdı'),
    el('div', { className: 'choices', role: 'radiogroup', ariaLabel: 'Duvar kâğıdı' }, ...choices),
    lock,
  );
}
