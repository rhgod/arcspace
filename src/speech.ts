import * as THREE from 'three';
import { clamp } from './collision';
import { find } from './dom';
import type { Voice } from './voice';
import type { Colleague } from './world/cast';

const LETTER_SECONDS = 0.06;
const PAUSE_SECONDS = 0.22;
/** Söz bitince balonun okunmak için kaldığı süre. */
const HOLD_SECONDS = 2.2;
/** Soru sorarken ses, sözün sonuna doğru bu oranda yükselir. */
const QUESTION_RISE = 0.3;
/** Balonun ekran kenarına bıraktığı boşluk (px). */
const MARGIN = 12;
/** Kuyruğun ve ad etiketinin balondan taşan payı (px). */
const OVERHANG = 14;

/** Her harfin söylendiği an (s); noktalama soluk aldırır. */
export function letterTimes(text: string): number[] {
  let time = 0;
  return [...text].map((letter) => {
    const at = time;
    time += /[.,!?…]/.test(letter) ? PAUSE_SECONDS : LETTER_SECONDS;
    return at;
  });
}

interface Line {
  speaker: Colleague;
  letters: string[];
  times: number[];
  time: number;
  spoken: number;
}

/** Konuşanın başının üstünde duran, sözü mırıltıyla harf harf yazan balon. */
export class Speech {
  private readonly bubble = find('#speech');
  private readonly name = find('#speech b');
  private readonly spokenText = find('#speech span');
  private readonly restText = find('#speech i');
  private readonly point = new THREE.Vector3();
  private line: Line | null = null;

  constructor(private readonly voice: Voice) {}

  say(speaker: Colleague, text: string): void {
    this.stop();
    this.line = { speaker, letters: [...text], times: letterTimes(text), time: 0, spoken: 0 };
    this.name.textContent = speaker.name;
    this.bubble.hidden = false;
  }

  stop(): void {
    if (this.line) this.line.speaker.character.talking = false;
    this.line = null;
    this.bubble.hidden = true;
  }

  update(dt: number, camera: THREE.Camera): void {
    if (!this.line) return;
    this.line.time += dt;
    const { letters, times, time, speaker } = this.line;
    if (time > times[times.length - 1] + HOLD_SECONDS) {
      this.stop();
      return;
    }
    const spoken = times.filter((at) => at <= time).length;
    if (spoken > this.line.spoken) this.utter(spoken);
    speaker.character.talking = spoken < letters.length;
    this.place(camera);
  }

  private utter(spoken: number): void {
    const { letters, speaker } = this.line!;
    this.line!.spoken = spoken;
    this.spokenText.textContent = letters.slice(0, spoken).join('');
    this.restText.textContent = letters.slice(spoken).join('');
    const letter = letters[spoken - 1].toLocaleLowerCase('tr');
    if (!/\p{L}/u.test(letter)) return;
    const rise = letters.at(-1) === '?' ? 1 + (QUESTION_RISE * spoken) / letters.length : 1;
    this.voice.speak(letter, speaker.pitch * rise);
  }

  /** Balonu konuşanın üstüne getirir; konuşan görüş dışındaysa o yöndeki kenarda tutar. */
  private place(camera: THREE.Camera): void {
    const { x, y, z } = this.line!.speaker.character.aboveHead(this.point).project(camera);
    const behind = z > 1;
    const [width, height] = [this.bubble.offsetWidth, this.bubble.offsetHeight];
    const wanted = behind ? (x > 0 ? 0 : innerWidth) : ((x + 1) / 2) * innerWidth;
    const left = clamp(wanted, MARGIN + width / 2, innerWidth - MARGIN - width / 2);
    const bottom = clamp(((1 - y) / 2) * innerHeight, MARGIN + height + OVERHANG * 2, innerHeight - MARGIN);
    this.bubble.style.transform = `translate(${left}px, ${behind ? innerHeight / 2 : bottom}px) translate(-50%, calc(-100% - ${OVERHANG}px))`;
    this.bubble.style.setProperty('--tail', `${clamp(wanted - left, 28 - width / 2, width / 2 - 28)}px`);
    this.bubble.classList.toggle('away', behind || Math.abs(x) > 1);
  }
}
