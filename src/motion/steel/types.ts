/** Where the object, or one plate, stands. In CSS pixels for scenes, in device pixels for the renderer. */
export interface Placement {
  x: number;
  y: number;
  size: number;
}

export interface PlatePlacement extends Placement {
  /** 1: the lamps travel along with the plate, so it is lit as if it stands alone. */
  follow: number;
  /** The plate receives no shadows or reflections from the others. */
  solo: boolean;
}

/** Complete description of one picture of the object. The same state always gives the same picture, apart from fine grain. */
export interface ObjectState {
  /** Angle of each plate in radians. */
  angles: number[];
  /** Movement of each plate along the axis. */
  offsets: number[];
  /** Tipping of the complete object in radians. */
  tilt: number;
  /** Camera in degrees. */
  azimuth: number;
  elevation: number;
  /** Strength of all lamps. */
  dim: number;
  /** Warm light behind the opening, 0 to 1. */
  warmth: number;
  /** Position of the pointer, -1 to 1 in both directions. Moves the key lamp. */
  light: [number, number];
  view: Placement;
  /** Loose plates, each with its own place. */
  plates?: PlatePlacement[] | null;
}

export interface DrawOptions {
  /** Nothing changed since the previous picture: average both, until the grain has disappeared. */
  still: boolean;
  /** Part of the full resolution, used while something moves on a slow device. */
  scale: number;
  /** Rays for each pixel. */
  rays: number;
  /** Shadow samples in reflections. */
  second: number;
}

/**
 * The rest of the page knows only this. Another renderer can replace it without changing the scenes.
 */
export interface ObjectRenderer {
  /** The shader has been compiled. */
  ready(): boolean;
  /** False when this device cannot draw the object. */
  finish(): boolean;
  draw(state: ObjectState, options: DrawOptions): void;
  /** Plate under a point in device pixels, or -1. */
  pick(state: ObjectState, x: number, y: number): number;
  clear(): void;
  /** Releases the large picture buffers while the object is out of sight. The next picture makes them again. */
  rest(): void;
  /** Releases everything on the graphics card. */
  dispose(): void;
}
