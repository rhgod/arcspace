import { find } from './dom';
import type { Input, Move } from './input';

/** Kolun merkezden en uzağa gidebildiği mesafe (px). */
const STICK_RADIUS = 52;
/** Parmak bu kadar (yarıçapın katı) uzaklaşınca karakter koşar. */
const RUN_AT = 1.35;
const DEAD_ZONE = 0.22;
/** Ekranın yürüme koluna ayrılan sol payı; gerisi bakış içindir. */
const STICK_SIDE = 0.45;
/** Parmakla bakış, fareden geniş açı ister (rad/px). */
const LOOK_SPEED = 0.0055;
const TAP = { seconds: 0.3, distance: 12 };

interface Finger {
  role: 'stick' | 'look';
  start: { x: number; y: number; time: number };
  last: { x: number; y: number };
  moved: boolean;
}

/** Parmağın başladığı yere göre konumunu yürüyüşe çevirir. */
export function stickMove(dx: number, dy: number): { move: Move | null; running: boolean } {
  const reach = Math.hypot(dx, dy) / STICK_RADIUS;
  if (reach < DEAD_ZONE) return { move: null, running: false };
  return { move: { forward: -dy / STICK_RADIUS, right: dx / STICK_RADIUS }, running: reach > RUN_AT };
}

/** Dokunmatik kontrol: solda beliren yürüme kolu, sağda sürükleyerek bakış, eşyaya dokunma. */
export class TouchControls {
  private readonly fingers = new Map<number, Finger>();
  private readonly stick = find('#stick');
  private readonly knob = find('#stick i');

  /** `onTap`: sahnede dokunulan nokta (px). */
  constructor(
    scene: HTMLElement,
    private readonly input: Input,
    private readonly onTap: (x: number, y: number) => void,
  ) {
    this.setTouch(matchMedia('(pointer: coarse)').matches);
    // Dokunmatik ekranlı dizüstünde son kullanılan araca uyar.
    addEventListener('pointerdown', (e) => this.setTouch(e.pointerType !== 'mouse'), { capture: true });
    scene.addEventListener('pointerdown', this.onDown);
    scene.addEventListener('pointermove', this.onMove);
    scene.addEventListener('pointerup', this.onUp);
    scene.addEventListener('pointercancel', this.onCancel);
  }

  private setTouch(touch: boolean): void {
    this.input.touch = touch;
    document.body.classList.toggle('touch', touch);
  }

  private onDown = (e: PointerEvent): void => {
    if (!this.input.touch || !this.input.listening) return;
    const walking = [...this.fingers.values()].some(({ role }) => role === 'stick');
    const role = !walking && e.clientX < innerWidth * STICK_SIDE ? 'stick' : 'look';
    const point = { x: e.clientX, y: e.clientY };
    this.fingers.set(e.pointerId, {
      role,
      start: { ...point, time: e.timeStamp },
      last: point,
      moved: false,
    });
  };

  private onMove = (e: PointerEvent): void => {
    const finger = this.fingers.get(e.pointerId);
    if (!finger || !this.input.listening) return;
    const { start, last, role } = finger;
    const [dx, dy] = [e.clientX - start.x, e.clientY - start.y];
    finger.moved ||= Math.hypot(dx, dy) > TAP.distance;
    if (role === 'look') {
      this.input.turn((e.clientX - last.x) * LOOK_SPEED, (e.clientY - last.y) * LOOK_SPEED);
      finger.last = { x: e.clientX, y: e.clientY };
      return;
    }
    const { move, running } = stickMove(dx, dy);
    this.input.stick = move;
    this.input.stickRunning = running;
    this.drawStick(finger, dx, dy);
  };

  private onUp = (e: PointerEvent): void => {
    const finger = this.fingers.get(e.pointerId);
    this.onCancel(e);
    if (!finger || finger.moved || !this.input.listening) return;
    if (e.timeStamp - finger.start.time < TAP.seconds * 1000) this.onTap(e.clientX, e.clientY);
  };

  private onCancel = (e: PointerEvent): void => {
    const finger = this.fingers.get(e.pointerId);
    this.fingers.delete(e.pointerId);
    if (finger?.role !== 'stick') return;
    this.input.stick = null;
    this.input.stickRunning = false;
    this.stick.removeAttribute('style');
    this.knob.removeAttribute('style');
  };

  /** Kol parmağın değdiği yere gelir, topuz parmağı izler. */
  private drawStick({ start }: Finger, dx: number, dy: number): void {
    const pull = Math.min(1, STICK_RADIUS / Math.max(1, Math.hypot(dx, dy)));
    this.stick.style.cssText = `left:${start.x}px;top:${start.y}px;opacity:1`;
    this.knob.style.translate = `${dx * pull}px ${dy * pull}px`;
  }
}
