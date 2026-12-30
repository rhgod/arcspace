export interface Quality {
  /** Çizim çözünürlüğünün ekran çözünürlüğüne oranı. */
  scale: number;
  /** Kenar yumuşatma için piksel başına örnek. */
  samples: number;
  /** Hareketli gölge kaç karede bir yenilenir. */
  shadowInterval: number;
}

/** En iyiden en hafife. Çözünürlük en son düşer; görüntünün netliği en çok ona bağlı. */
export const QUALITY_LEVELS: Quality[] = [
  { scale: 1, samples: 4, shadowInterval: 1 },
  { scale: 1, samples: 2, shadowInterval: 1 },
  { scale: 0.85, samples: 2, shadowInterval: 2 },
  { scale: 0.7, samples: 2, shadowInterval: 2 },
  { scale: 0.5, samples: 2, shadowInterval: 4 },
];
/** Telefonun başladığı kademe: ekranı sık pikselli olduğu için görüntü yine net kalır. */
export const PHONE_LEVEL = 2;

const SLOWEST_FRAME = 1 / 50;
const WINDOW_SECONDS = 1.5;
/** Açılışta ve ayar değişince gölgelendiriciler derlenir; bu süredeki takılma sayılmaz. */
const SETTLE_SECONDS = 2;
/** Daha uzun kare yavaşlık değil, arka plandan dönen sekmedir. */
const PAUSE = 0.5;

/**
 * Cihaz yetişemezse kaliteyi bir kademe düşürür. Ekran yenileme hızı boşta kalan gücü
 * gizlediği için geri yükseltmez; yoksa iki kademe arasında gidip gelirdi.
 */
export class AutoQuality {
  private settle = SETTLE_SECONDS;
  private time = 0;
  private frames = 0;

  constructor(private level = 0) {}

  get current(): Quality {
    return QUALITY_LEVELS[this.level];
  }

  /** Karenin süresini (sn) kaydeder; kalite değiştiyse `true` döner. */
  record(seconds: number): boolean {
    if (seconds > PAUSE || this.level === QUALITY_LEVELS.length - 1) return false;
    if (this.settle > 0) {
      this.settle -= seconds;
      return false;
    }
    this.time += seconds;
    this.frames++;
    if (this.time < WINDOW_SECONDS) return false;

    const slow = this.time / this.frames > SLOWEST_FRAME;
    this.time = this.frames = 0;
    if (!slow) return false;
    this.level++;
    this.settle = SETTLE_SECONDS;
    return true;
  }
}
