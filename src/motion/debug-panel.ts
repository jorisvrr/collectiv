import type { Frame, Scene, Stage } from './core/scene';
import type { Quality } from './steel/quality';
import type { SteelSurface } from './steel/surface';

/** Small read-out for testing on real devices: add ?debug to the address. Never visible to visitors. */
export class DebugPanel implements Scene {
  private readonly element = document.createElement('pre');
  private times: number[] = [];
  private last = 0;
  private written = 0;

  constructor(
    private readonly stage: Stage,
    private readonly surface: SteelSurface,
    private readonly quality: Quality,
  ) {
    this.element.style.cssText =
      'position:fixed;left:8px;bottom:8px;z-index:99;margin:0;padding:8px 10px;background:#000c;color:#fff;font:11px/1.5 ui-monospace,monospace;pointer-events:none';
    document.body.append(this.element);
  }

  update({ now }: Frame): void {
    if (this.last) this.times.push((now - this.last) * 1000);
    this.last = now;
    if (now - this.written < 0.5 || !this.times.length) return;
    this.written = now;
    const sorted = [...this.times].sort((a, b) => a - b);
    const average = sorted.reduce((sum, t) => sum + t, 0) / sorted.length;
    const { view } = this.stage;
    const { canvas, renderer } = this.surface;
    this.element.textContent = [
      `${Math.round(1000 / average)} fps, longest ${Math.round(sorted[sorted.length - 1])} ms`,
      `object ${renderer ? 'WebGL' : 'still picture'}, resolution ${Math.round(this.quality.moving * 100)}%`,
      `canvas ${canvas.width} x ${canvas.height}, view ${view.width} x ${view.height}${view.phone ? ' phone' : ''}`,
      `scroll ${Math.round(view.y)}`,
    ].join('\n');
    this.times = [];
  }

  dispose(): void {
    this.element.remove();
  }
}
