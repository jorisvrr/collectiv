/**
 * The single animation loop of the page. It can only run once at a time and stops completely while the page is hidden.
 * The time step lies between 1 and 34 ms: on a slow device the movement becomes slower, never jumpy.
 */
export class Loop {
  private handle = 0;
  private last = 0;
  private running = false;

  constructor(private readonly step: (now: number, dt: number, elapsed: number) => void) {}

  start(): void {
    if (this.running) return;
    this.running = true;
    this.handle = requestAnimationFrame((now) => {
      this.last = now;
      this.tick(now);
    });
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.handle);
  }

  private readonly tick = (now: number): void => {
    if (!this.running) return;
    const elapsed = (now - this.last) / 1000;
    this.last = now;
    this.step(now / 1000, Math.min(0.034, Math.max(0.001, elapsed)), elapsed);
    if (this.running) this.handle = requestAnimationFrame(this.tick);
  };
}
