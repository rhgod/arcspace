import { clamp } from './collision';

const MOVE_KEYS: Record<string, { forward: number; right: number }> = {
  KeyW: { forward: 1, right: 0 },
  ArrowUp: { forward: 1, right: 0 },
  KeyS: { forward: -1, right: 0 },
  ArrowDown: { forward: -1, right: 0 },
  KeyD: { forward: 0, right: 1 },
  ArrowRight: { forward: 0, right: 1 },
  KeyA: { forward: 0, right: -1 },
  ArrowLeft: { forward: 0, right: -1 },
};
const SENSITIVITY = 0.0023;
const MAX_PITCH = 1.3;

/** Klavye ve bakış. Fare kilidi alınamazsa basılı tutup sürükleyerek bakılır. */
export class Input {
  yaw = 0;
  pitch = 0;
  onToggleView = () => {};
  onActiveChange = (_active: boolean) => {};
  private active = false;
  private held = new Set<string>();

  constructor(private element: HTMLElement) {
    addEventListener('keydown', this.onKeyDown);
    addEventListener('keyup', this.onKeyUp);
    addEventListener('blur', () => this.held.clear());
    addEventListener('pointermove', this.onPointerMove);
    document.addEventListener('pointerlockchange', () => {
      if (!this.locked) this.setActive(false);
    });
    // Tarayıcı Esc'ten hemen sonra kilidi reddeder; sahneye tıklanınca yeniden istenir.
    element.addEventListener('pointerdown', (e) => {
      if (this.active && !this.locked && e.pointerType === 'mouse') void this.lockPointer();
    });
  }

  start(): void {
    this.setActive(true);
    void this.lockPointer();
  }

  get move(): { forward: number; right: number } {
    const move = { forward: 0, right: 0 };
    for (const code of this.held) {
      move.forward += MOVE_KEYS[code]?.forward ?? 0;
      move.right += MOVE_KEYS[code]?.right ?? 0;
    }
    return { forward: Math.sign(move.forward), right: Math.sign(move.right) };
  }

  get running(): boolean {
    return this.held.has('ShiftLeft') || this.held.has('ShiftRight');
  }

  private get locked(): boolean {
    return document.pointerLockElement === this.element;
  }

  private async lockPointer(): Promise<void> {
    try {
      await this.element.requestPointerLock();
    } catch {
      // Kilit yoksa sürükleyerek bakış çalışmaya devam eder.
    }
  }

  private setActive(active: boolean): void {
    if (this.active === active) return;
    this.active = active;
    this.held.clear();
    this.onActiveChange(active);
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (!this.active) return;
    // macOS, Cmd basılıyken bırakılan tuşlar için keyup göndermez.
    if (e.metaKey) this.held.clear();
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    if (e.code === 'Escape') this.setActive(false);
    else if (e.code === 'KeyV' && !e.repeat) this.onToggleView();
    else if (e.code in MOVE_KEYS || e.key === 'Shift') {
      this.held.add(e.code);
      e.preventDefault();
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.held.delete(e.code);
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.active || (!this.locked && e.buttons === 0)) return;
    this.yaw -= e.movementX * SENSITIVITY;
    this.pitch = clamp(this.pitch - e.movementY * SENSITIVITY, -MAX_PITCH, MAX_PITCH);
  };
}
