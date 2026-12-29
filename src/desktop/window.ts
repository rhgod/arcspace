import { clamp } from '../collision';
import { el, icon } from '../dom';
import type { App } from './apps';

const CLOSE = 'M6 6l12 12M18 6L6 18';
const MINIMIZE = 'M6 17h12';
/** Soldaki simge sütunu (px). */
const ICONS_WIDTH = 150;
/** Sürüklerken pencerenin masaüstünde kalan en az payı (px). */
const VISIBLE_EDGE = 80;

interface WindowEvents {
  onFocus(): void;
  onMinimize(): void;
  onClose(): void;
}

/** Başlığından sürüklenen masaüstü penceresi. */
export class AppWindow {
  readonly root: HTMLElement;
  private readonly bar: HTMLElement;

  constructor(
    app: App,
    content: HTMLElement,
    private readonly area: HTMLElement,
    order: number,
    events: WindowEvents,
  ) {
    this.bar = el(
      'header',
      {},
      el('h2', {}, app.title),
      control('Küçült', MINIMIZE, events.onMinimize),
      control('Kapat', CLOSE, events.onClose),
    );
    this.root = el(
      'section',
      { className: 'window', tabIndex: -1, ariaLabel: app.title },
      this.bar,
      el('div', { className: 'content' }, content),
    );
    this.root.style.setProperty('--panel', app.color);
    this.root.addEventListener('pointerdown', () => events.onFocus());
    this.bar.addEventListener('pointerdown', this.drag);

    const width = Math.min(app.size.width, area.clientWidth - 24);
    const height = Math.min(app.size.height, area.clientHeight - 24);
    this.root.style.width = `${width}px`;
    this.root.style.height = `${height}px`;
    // Açılan her pencere öncekinin sağına kayar; simgelerin üstünü örtmez.
    const step = order % 4;
    this.moveTo(ICONS_WIDTH + step * 230, 24 + step * 44);
    this.stayInside();
  }

  /** Masaüstü küçülünce ya da açılışta pencereyi bütünüyle görünür alana çeker. */
  stayInside(): void {
    const { offsetLeft, offsetTop } = this.root;
    const [width, height] = [parseFloat(this.root.style.width), parseFloat(this.root.style.height)];
    this.moveTo(
      clamp(offsetLeft || parseFloat(this.root.style.left), 0, Math.max(0, this.area.clientWidth - width)),
      clamp(offsetTop || parseFloat(this.root.style.top), 0, Math.max(0, this.area.clientHeight - height)),
    );
  }

  private moveTo(left: number, top: number): void {
    this.root.style.left = `${left}px`;
    this.root.style.top = `${top}px`;
  }

  private drag = (start: PointerEvent): void => {
    if (start.button !== 0 || (start.target as Element).closest('button')) return;
    const { offsetLeft, offsetTop, offsetWidth } = this.root;
    const move = (e: PointerEvent) =>
      this.moveTo(
        clamp(
          offsetLeft + e.clientX - start.clientX,
          VISIBLE_EDGE - offsetWidth,
          this.area.clientWidth - VISIBLE_EDGE,
        ),
        clamp(offsetTop + e.clientY - start.clientY, 0, this.area.clientHeight - this.bar.offsetHeight),
      );
    const stop = new AbortController();
    this.bar.setPointerCapture(start.pointerId);
    this.bar.addEventListener('pointermove', move, stop);
    for (const end of ['pointerup', 'pointercancel'] as const)
      this.bar.addEventListener(end, () => stop.abort(), stop);
  };
}

function control(label: string, paths: string, onClick: () => void): HTMLButtonElement {
  const button = el('button', { type: 'button', ariaLabel: label, title: label }, icon(paths));
  button.addEventListener('click', onClick);
  return button;
}
