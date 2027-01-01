/** Measures text with the typeface of the page. Only reliable after the font has loaded. */
export class TextMetrics {
  private readonly context: CanvasRenderingContext2D;

  constructor(readonly family: string) {
    const context = document.createElement('canvas').getContext('2d');
    if (!context) throw new Error('A 2D canvas is needed to measure text');
    this.context = context;
  }

  font(weight: number, size: number | string): string {
    return `${weight} ${size}px ${this.family}`;
  }

  width(text: string, size: number, weight: number): number {
    this.context.font = this.font(weight, size);
    return this.context.measureText(text).width;
  }

  /** Where the visible part of the text begins and ends, measured from its starting point. */
  ink(text: string, size: number, weight: number): { left: number; right: number } {
    this.context.font = this.font(weight, size);
    const { actualBoundingBoxLeft, actualBoundingBoxRight } = this.context.measureText(text);
    return { left: -actualBoundingBoxLeft, right: actualBoundingBoxRight };
  }
}
