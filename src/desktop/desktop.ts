import './desktop.css';
import { el, icon } from '../dom';
import { load, save } from '../storage';
import { APPS, type App, type DesktopContext } from './apps';
import { AppWindow } from './window';

interface User {
  name: string;
  portrait: string;
}

/** Masaüstünün sayfadaki ölçüsü (px). Monitörün üstünde ortalanır; `top` verilirse ekranı kaplar. */
interface Frame {
  width: number;
  height: number;
  top?: number;
}

interface Session {
  user: User;
  seatId: string;
  colleagues: Map<string, string>;
}

interface OpenApp {
  window: AppWindow;
  button: HTMLButtonElement;
}

const TIME: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit' };
const DAY: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' };

/** Ofisteki bilgisayarın ekranı: giriş, masaüstü simgeleri, pencereler ve görev çubuğu. */
export class Desktop {
  private readonly area = el('div', { className: 'area' });
  private readonly running = el('div', { className: 'running' });
  private readonly login = el('div', { className: 'login' });
  private readonly clock = el('time');
  private readonly open = new Map<string, OpenApp>();
  private session: Session | null = null;
  /** Oturumu açık olan kişi; başka biri oturunca yeniden giriş istenir. */
  private signedIn: string | null = null;
  private wallpaper: number;
  private top = 1;
  private opened = 0;

  constructor(
    private readonly root: HTMLElement,
    private readonly wallpapers: string[],
    private readonly events: { onWallpaper(index: number): void; onLeave(): void },
  ) {
    this.wallpaper = Math.min(load('wallpaper', 0), wallpapers.length - 1);
    const leave = el('button', { type: 'button', className: 'leave' }, 'Ekrandan çık ', el('kbd', {}, 'Esc'));
    leave.addEventListener('click', () => events.onLeave());
    this.area.append(el('nav', { ariaLabel: 'Uygulamalar' }, ...APPS.map((app) => this.launcher(app))));
    root.append(this.area, el('footer', {}, this.running, this.clock, leave), this.login);
    // Aynı Esc oyunu da duraklatmasın diye olay burada biter.
    const onEscape = (e: KeyboardEvent) => {
      if (!this.visible || e.key !== 'Escape') return;
      e.stopImmediatePropagation();
      events.onLeave();
    };
    addEventListener('keydown', onEscape, { capture: true });
    setInterval(() => this.tick(), 1000);
    this.showWallpaper();
  }

  get visible(): boolean {
    return !this.root.hidden;
  }

  get wallpaperIndex(): number {
    return this.wallpaper;
  }

  show(session: Session, frame: Frame): void {
    // Her masanın bilgisayarı ayrıdır; ötekinde açık kalan pencereler burada görünmez.
    if (this.session?.seatId !== session.seatId) this.closeAll();
    this.session = session;
    this.root.hidden = false;
    this.place(frame);
    this.tick();
    if (this.signedIn === session.user.name) this.focusDesktop();
    else this.lock();
  }

  hide(): void {
    this.root.hidden = true;
  }

  place({ width, height, top }: Frame): void {
    this.root.classList.toggle('compact', top !== undefined);
    this.root.style.top = top === undefined ? '' : `${top}px`;
    this.root.style.width = `${width}px`;
    this.root.style.height = `${height}px`;
    for (const { window } of this.open.values()) window.stayInside();
  }

  private lock(): void {
    if (!this.session) return;
    const { name, portrait } = this.session.user;
    this.closeAll();
    this.signedIn = null;
    const enter = el('button', { type: 'button', className: 'enter' }, 'Giriş yap');
    enter.addEventListener('click', () => {
      this.signedIn = name;
      this.login.hidden = true;
      this.root.classList.remove('locked');
      this.focusDesktop();
    });
    this.login.replaceChildren(el('img', { src: portrait, alt: '' }), el('h2', {}, name), enter);
    this.login.hidden = false;
    this.root.classList.add('locked');
    enter.focus();
  }

  private launcher(app: App): HTMLButtonElement {
    const tile = el('span', { className: 'tile' }, icon(app.icon));
    tile.style.background = app.color;
    const button = el('button', { type: 'button' }, tile, app.title);
    button.addEventListener('click', () => this.launch(app));
    return button;
  }

  private launch(app: App): void {
    if (!this.open.has(app.id)) {
      const button = el('button', { type: 'button' }, app.title);
      button.style.setProperty('--panel', app.color);
      button.addEventListener('click', () => {
        if (button.ariaPressed === 'true') this.minimize(app.id);
        else this.focus(app.id);
      });
      const window = new AppWindow(app, app.render(this.context()), this.area, this.opened++, {
        onFocus: () => this.raise(app.id),
        onMinimize: () => this.minimize(app.id),
        onClose: () => {
          this.close(app.id);
          this.focusDesktop();
        },
      });
      this.open.set(app.id, { window, button });
      this.area.append(window.root);
      this.running.append(button);
    }
    this.focus(app.id);
  }

  private focus(id: string): void {
    const { root } = this.open.get(id)!.window;
    root.hidden = false;
    this.raise(id);
    (root.querySelector<HTMLElement>('textarea') ?? root).focus();
  }

  private raise(id: string): void {
    this.open.get(id)!.window.root.style.zIndex = `${++this.top}`;
    for (const [other, { button }] of this.open) button.ariaPressed = `${other === id}`;
  }

  private minimize(id: string): void {
    const { window, button } = this.open.get(id)!;
    window.root.hidden = true;
    button.ariaPressed = 'false';
    button.focus();
  }

  private close(id: string): void {
    const { window, button } = this.open.get(id)!;
    window.root.remove();
    button.remove();
    this.open.delete(id);
  }

  private closeAll(): void {
    for (const id of [...this.open.keys()]) this.close(id);
    this.opened = 0;
  }

  private focusDesktop(): void {
    this.area.querySelector('button')?.focus();
  }

  private context(): DesktopContext {
    const { user, seatId, colleagues } = this.session!;
    return {
      userName: user.name,
      seatId,
      colleagues,
      wallpapers: this.wallpapers,
      wallpaper: this.wallpaper,
      setWallpaper: (index) => {
        this.wallpaper = index;
        save('wallpaper', index);
        this.showWallpaper();
        this.events.onWallpaper(index);
      },
      lock: () => this.lock(),
    };
  }

  private showWallpaper(): void {
    this.root.style.backgroundImage = `url(${this.wallpapers[this.wallpaper]})`;
  }

  private tick(): void {
    if (!this.visible) return;
    const now = new Date();
    this.clock.textContent = now.toLocaleTimeString('tr-TR', TIME);
    this.clock.title = now.toLocaleDateString('tr-TR', DAY);
  }
}
