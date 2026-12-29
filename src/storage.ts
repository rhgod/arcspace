/** Tarayıcıda saklanan küçük tercihler; depolama kapalıysa oyun varsayılanlarla çalışır. */
const PREFIX = 'arcspace:';

export function load<T>(key: string, fallback: T): T {
  try {
    const stored = JSON.parse(localStorage.getItem(PREFIX + key) ?? 'null') as unknown;
    return typeof stored === typeof fallback ? (stored as T) : fallback;
  } catch {
    return fallback;
  }
}

export function save(key: string, value: unknown): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Gizli pencerede ya da depolama doluyken tercih bu oturumla sınırlı kalır.
  }
}
