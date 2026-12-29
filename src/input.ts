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
  /** Fare hızı çarpanı. */
  sensitivity = 1;
  onToggleView = () => {};
  onInteract = () => {};
  onToggleHelp = () => {};
  onActiveChange = (_active: boolean) => {};
  onLockChange = (_locked: boolean) => {};
  active = false;
  /** Oyun sürüyor ama klavye ve fare ekrandaki bir pencerede. */
  private suspended = false;
  private held = new Set<string>();

  constructor(private element: HTMLElement) {
    addEventListener('keydown', this.onKeyDown);
    addEventListener('keyup', this.onKeyUp);
    addEventListener('blur', () => this.held.clear());
    addEventListener('pointermove', this.onPointerMove);
    document.addEventListener('pointerlockchange', () => {
      this.onLockChange(this.locked);
      if (!this.locked && !this.suspended) this.setActive(false);
    });
    // Tarayıcı Esc'ten hemen sonra kilidi reddeder; sahneye tıklanınca yeniden istenir.
    element.addEventListener('pointerdown', (e) => {
      if (!this.listening || e.pointerType !== 'mouse') return;
      if (!this.locked) void this.lockPointer();
      else if (e.button === 0) this.onInteract();
    });
  }

  start(): void {
    this.setActive(true);
    void this.lockPointer();
  }

  /** Fareyi serbest bırakır; `resume` çağrılana dek tuşlar oyuna gitmez. */
  suspend(): void {
    this.suspended = true;
    this.held.clear();
    if (this.locked) document.exitPointerLock();
  }

  resume(): void {
    this.suspended = false;
    void this.lockPointer();
  }

  private get listening(): boolean {
    return this.active && !this.suspended;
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
      this.onLockChange(false);
    }
  }

  private setActive(active: boolean): void {
    if (this.active === active) return;
    this.active = active;
    this.held.clear();
    this.onActiveChange(active);
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (!this.listening) return;
    // macOS, Cmd basılıyken bırakılan tuşlar için keyup göndermez.
    if (e.metaKey) this.held.clear();
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    if (e.code === 'Escape') this.setActive(false);
    else if (e.code === 'KeyV' && !e.repeat) this.onToggleView();
    else if (e.code === 'KeyE' && !e.repeat) this.onInteract();
    else if (e.code === 'KeyH' && !e.repeat) this.onToggleHelp();
    else if (e.code in MOVE_KEYS || e.key === 'Shift') {
      this.held.add(e.code);
      e.preventDefault();
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.held.delete(e.code);
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.listening || (!this.locked && e.buttons === 0)) return;
    const speed = SENSITIVITY * this.sensitivity;
    this.yaw -= e.movementX * speed;
    this.pitch = clamp(this.pitch - e.movementY * speed, -MAX_PITCH, MAX_PITCH);
  };
}
