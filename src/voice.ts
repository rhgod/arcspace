/** Ünlülerin ağızda aldığı iki belirgin tını (Hz); mırıltı bunlarla "a", "e", "o" gibi duyulur. */
const VOWELS: Record<string, [number, number]> = {
  a: [750, 1200],
  e: [500, 1850],
  ı: [350, 1400],
  i: [280, 2250],
  o: [480, 850],
  ö: [400, 1550],
  u: [320, 750],
  ü: [290, 1800],
};
const SECONDS = { vowel: 0.085, consonant: 0.05 };
const LOUDNESS = { vowel: 1, consonant: 0.45 };

/** Harfleri kısa, sevimli hecelere çevirir; kelimeler anlaşılmaz, konuşanın sesi ve edası duyulur. */
export class Voice {
  /** 0 sessiz, 1 en yüksek. */
  volume = 1;
  private context: AudioContext | null = null;
  private vowel = VOWELS.a;

  /** Tarayıcı sesi ancak tıklama ya da dokunma sırasında açtırır. */
  wake(): void {
    this.context ??= new AudioContext();
    void this.context.resume();
  }

  /** `pitch` konuşanın ses perdesidir (Hz). */
  speak(letter: string, pitch: number): void {
    if (!this.context || this.volume === 0) return;
    const kind = letter in VOWELS ? 'vowel' : 'consonant';
    // Ünsüz, önündeki ünlünün tınısını sürdürür; heceler birbirine bağlanır.
    this.vowel = VOWELS[letter] ?? this.vowel;
    const start = this.context.currentTime;
    const end = start + SECONDS[kind];

    const loudness = this.context.createGain();
    loudness.gain.setValueAtTime(0, start);
    loudness.gain.linearRampToValueAtTime(this.volume * LOUDNESS[kind], start + 0.008);
    loudness.gain.exponentialRampToValueAtTime(0.001, end);
    loudness.connect(this.context.destination);

    // Her harfin perdesi hep aynı kadar oynar; ses tekdüze kalmaz.
    const note = pitch * 2 ** (((letter.charCodeAt(0) % 5) - 2) / 12);
    const throat = this.context.createOscillator();
    throat.type = 'sawtooth';
    throat.frequency.setValueAtTime(note * 1.06, start);
    throat.frequency.linearRampToValueAtTime(note * 0.94, end);
    for (const frequency of this.vowel) {
      const mouth = this.context.createBiquadFilter();
      mouth.type = 'bandpass';
      mouth.frequency.value = frequency;
      mouth.Q.value = 5;
      throat.connect(mouth).connect(loudness);
    }
    throat.start(start);
    throat.stop(end);
  }
}
