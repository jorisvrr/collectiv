import { createSpring, type Spring } from './spring';

export const PLATES = 7;

/**
 * The few values that scenes share. Each value has exactly one writer, named in its comment.
 */
export class Story {
  /** Real loading progress as shown by the counter, 0 to 1. Written by the opening. */
  load = 0;
  /** From the small object of the loading screen (0) to the hero (1). Written by the opening. */
  grow = 0;
  /** Open benefit, 0 to 3. Written by the benefits. */
  benefit = 0;
  /** Progress of the large text. Below 0 before it starts. Written by the large text, read by the timeline one frame later. */
  words = -1;

  /** Quarter turns that visitors gave to the plates. Written by the object and the invitation. */
  readonly turns: number[] = Array<number>(PLATES).fill(0);
  /** The same turns as moving angles. Written by the object. */
  readonly turning: Spring[] = Array.from({ length: PLATES }, createSpring);
  /** How far each plate responds to the pointer, 0 to 1. Written by the object. */
  readonly hover: number[] = Array<number>(PLATES).fill(0);

  turnPlate(plate: number, direction: 1 | -1): void {
    this.turns[plate] += direction;
  }
}
