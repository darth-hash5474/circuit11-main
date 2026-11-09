/** In-memory sliding window per key: a short burst limit plus a daily limit. One server process only. */
export class RateLimiter {
  private hits = new Map<string, number[]>();
  private perWindow: number;
  private windowS: number;
  private perDay: number;

  constructor(perWindow: number, windowS: number, perDay: number) {
    this.perWindow = perWindow;
    this.windowS = windowS;
    this.perDay = perDay;
  }

  private recent(key: string, nowS: number): number[] {
    return (this.hits.get(key) ?? []).filter((t) => nowS - t < 86400);
  }

  /** True if `key` is over a limit. Does not count this check as a hit. */
  blocked(key: string): boolean {
    const nowS = Date.now() / 1000;
    const hits = this.recent(key, nowS);
    return hits.filter((t) => nowS - t < this.windowS).length >= this.perWindow || hits.length >= this.perDay;
  }

  /** Records a hit. Returns false when the key was already over a limit. */
  allow(key: string): boolean {
    const nowS = Date.now() / 1000;
    const hits = this.recent(key, nowS);
    const over = hits.filter((t) => nowS - t < this.windowS).length >= this.perWindow || hits.length >= this.perDay;
    if (!over) hits.push(nowS);
    this.hits.set(key, hits);
    return !over;
  }
}
