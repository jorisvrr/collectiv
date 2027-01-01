import { part } from '../core/dom';
import type { SteelData } from './data';
import { loadSteelData } from './data';
import { SteelRenderer } from './renderer';
import type { ObjectRenderer } from './types';

const COMPILE_LIMIT = 9000;
const RETURN_LIMIT = 5000;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * The fixed canvas of the object and everything that can go wrong with it.
 * Without WebGL2, or while the browser took the graphics context away, a still picture stands in the same place.
 */
export class SteelSurface {
  /** Null while the still picture is shown. */
  renderer: ObjectRenderer | null = null;
  canvas: HTMLCanvasElement;
  readonly still: HTMLImageElement;
  /** Device pixels for each CSS pixel of the canvas. */
  ratio = 1;

  private readonly original: HTMLCanvasElement;
  private data: SteelData | null = null;
  private attempt = 0;
  private retried = false;
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(
    layer: HTMLElement,
    private readonly signal: AbortSignal,
    private readonly disabled: boolean,
    /** Called when the object or the still picture takes over, so the next frame draws again. */
    private readonly changed: () => void,
  ) {
    this.original = part<HTMLCanvasElement>(layer, 'steel');
    this.canvas = this.original;
    this.still = part<HTMLImageElement>(layer, 'still');
    this.listen(this.canvas);
    signal.addEventListener('abort', () => this.dispose(), { once: true });
  }

  /** Builds the renderer at the start, and again after the context came back. Without it the still picture stays. */
  async build(): Promise<boolean> {
    const attempt = ++this.attempt;
    const current = () => attempt === this.attempt && !this.signal.aborted;
    let renderer: SteelRenderer | null = null;
    try {
      if (!this.disabled) {
        this.data ??= await loadSteelData(this.signal);
        if (!current()) return false;
        renderer = SteelRenderer.create(this.canvas, this.data);
      }
    } catch (error) {
      if (!current()) return false;
      console.warn('The steel object is not available, a still picture takes its place.', error);
    }
    if (renderer) {
      const until = performance.now() + COMPILE_LIMIT;
      while (current() && !renderer.ready() && performance.now() < until) await wait(30);
      if (!current() || renderer.gl.isContextLost() || !renderer.finish()) {
        renderer.dispose();
        renderer = null;
      }
    }
    if (!current()) return false;
    this.use(renderer);
    return renderer !== null;
  }

  /** Gives the canvas the real number of pixels of the screen. Returns true when that changed. */
  resize(ratio: number): boolean {
    const width = Math.round(this.canvas.clientWidth * ratio);
    const height = Math.round(this.canvas.clientHeight * ratio);
    this.ratio = ratio;
    if (this.canvas.width === width && this.canvas.height === height) return false;
    this.canvas.width = width;
    this.canvas.height = height;
    return true;
  }

  private use(renderer: ObjectRenderer | null): void {
    this.renderer = renderer;
    if (renderer) {
      clearTimeout(this.timer);
      this.still.style.display = 'none';
    } else if (!this.still.src) {
      this.still.src = this.still.dataset.src ?? '';
    }
    this.changed();
  }

  private listen(canvas: HTMLCanvasElement): void {
    const { signal } = this;
    canvas.addEventListener(
      'webglcontextlost',
      (event) => {
        if (canvas !== this.canvas) return;
        event.preventDefault(); // allows the browser to give the context back
        this.attempt++; // stops a build that is still waiting for the shader
        this.use(null);
        clearTimeout(this.timer);
        this.timer = setTimeout(() => this.replace(), RETURN_LIMIT);
      },
      { signal },
    );
    canvas.addEventListener(
      'webglcontextrestored',
      () => {
        if (canvas === this.canvas) void this.build();
      },
      { signal },
    );
  }

  /** The context did not come back: one attempt with a new canvas. After that the still picture stays. */
  private replace(): void {
    if (this.renderer || this.retried || this.signal.aborted) return;
    if (document.visibilityState === 'hidden') {
      this.timer = setTimeout(() => this.replace(), RETURN_LIMIT);
      return;
    }
    this.retried = true;
    const canvas = this.canvas.cloneNode(false) as HTMLCanvasElement;
    this.canvas.replaceWith(canvas);
    this.canvas = canvas;
    this.listen(canvas);
    this.resize(this.ratio);
    void this.build();
  }

  private dispose(): void {
    this.attempt++;
    clearTimeout(this.timer);
    this.renderer?.dispose();
    this.renderer = null;
    // React owns the first canvas and must find it in its place
    if (this.canvas !== this.original) this.canvas.replaceWith(this.original);
  }
}
