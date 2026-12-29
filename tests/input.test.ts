import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Input } from '../src/input';

const page = () =>
  Object.assign(new EventTarget(), { pointerLockElement: null as unknown, exitPointerLock: vi.fn() });
const scene = () => Object.assign(new EventTarget(), { requestPointerLock: vi.fn(async () => {}) });

let windowTarget: EventTarget;
let documentStub: ReturnType<typeof page>;
let canvas: ReturnType<typeof scene>;
let input: Input;

const key = (type: string, code: string, extra = {}) =>
  windowTarget.dispatchEvent(Object.assign(new Event(type), { code, key: code, ...extra }));
const click = () =>
  canvas.dispatchEvent(Object.assign(new Event('pointerdown'), { pointerType: 'mouse', button: 0 }));

beforeEach(() => {
  windowTarget = new EventTarget();
  documentStub = page();
  canvas = scene();
  vi.stubGlobal('addEventListener', windowTarget.addEventListener.bind(windowTarget));
  vi.stubGlobal('document', documentStub);
  input = new Input(canvas as unknown as HTMLElement);
  input.start();
});
afterEach(() => vi.unstubAllGlobals());

describe('girdi', () => {
  it('kilit reddedildiyse sahneye tıklayınca yeniden ister', () => {
    click();
    expect(canvas.requestPointerLock).toHaveBeenCalledTimes(2);
  });

  it('fare kilitliyken tıklamak yeni kilit istemez, eşyayı kullanır', () => {
    const onInteract = vi.spyOn(input, 'onInteract');
    documentStub.pointerLockElement = canvas;
    click();
    expect(canvas.requestPointerLock).toHaveBeenCalledTimes(1);
    expect(onInteract).toHaveBeenCalledOnce();
  });

  it('odak kaybında yürüyüş durur', () => {
    key('keydown', 'KeyW');
    expect(input.move.forward).toBe(1);
    windowTarget.dispatchEvent(new Event('blur'));
    expect(input.move.forward).toBe(0);
  });

  it('macOS: Cmd basılıyken bırakılan tuş takılı kalmaz', () => {
    key('keydown', 'KeyW');
    key('keydown', 'MetaLeft', { metaKey: true });
    expect(input.move.forward).toBe(0);
  });

  it('kilit bırakılınca oyun durur', () => {
    const onActiveChange = vi.spyOn(input, 'onActiveChange');
    documentStub.dispatchEvent(new Event('pointerlockchange'));
    expect(onActiveChange).toHaveBeenCalledWith(false);
  });

  it('bilgisayar başındayken fare serbest kalır, oyun durmaz ve tuşlar oyuna gitmez', () => {
    documentStub.pointerLockElement = canvas;
    input.suspend();
    expect(documentStub.exitPointerLock).toHaveBeenCalledOnce();
    documentStub.pointerLockElement = null;
    documentStub.dispatchEvent(new Event('pointerlockchange'));
    key('keydown', 'KeyW');
    expect(input.active).toBe(true);
    expect(input.move.forward).toBe(0);
    input.resume();
    key('keydown', 'KeyW');
    expect(input.move.forward).toBe(1);
  });
});
