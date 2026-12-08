/**
 * Debounced saving (architecture §7): the latest value is written a moment after the last
 * change, and `flush` writes it at once (when the page is hidden or closed).
 */
export class Autosave<T> {
  private pending: T | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private writing: Promise<void> = Promise.resolve();

  constructor(
    private write: (t: T) => Promise<void>,
    private delay = 300,
  ) {}

  schedule(t: T) {
    this.pending = t;
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.flush(), this.delay);
  }

  /** Resolves once every write already started has finished, without writing what is pending. */
  settled(): Promise<void> {
    return this.writing;
  }

  /** Writes anything pending; resolves once every write so far has finished. */
  flush(): Promise<void> {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    const t = this.pending;
    this.pending = null;
    if (t !== null) this.writing = this.writing.then(() => this.write(t)).catch(() => undefined);
    return this.writing;
  }
}
