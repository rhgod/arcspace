import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Input } from '../src/input';

const page = () => Object.assign(new EventTarget(), { pointerLockElement: null as unknown });
const scene = () => Object.assign(new EventTarget(), { requestPointerLock: vi.fn(async () => {}) });

let windowTarget: EventTarget;
let documentStub: ReturnType<typeof page>;
let canvas: ReturnType<typeof scene>;
let input: Input;

const key = (type: string, code: string, extra = {}) =>
  windowTarget.dispatchEvent(Object.assign(new Event(type), { code, key: code, ...extra }));
const click = () => canvas.dispatchEvent(Object.assign(new Event('pointerdown'), { pointerType: 'mouse' }));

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

  it('fare kilitliyken tıklamak yeni kilit istemez', () => {
    documentStub.pointerLockElement = canvas;
    click();
    expect(canvas.requestPointerLock).toHaveBeenCalledTimes(1);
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
});
