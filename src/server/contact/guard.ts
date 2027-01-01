import { createHmac, randomBytes } from 'node:crypto';
import type { ContactMessage } from '@/lib/contact-form';

const MINUTE = 60_000;
/** Somebody needs at least this long to fill in three fields. */
const SHORTEST = 1500;
const WINDOW = 10 * MINUTE;
const PER_VISITOR = 5;
const IN_TOTAL = 60;
const REMEMBERED = 1000;

/**
 * Limits how often the form can be sent. Nothing is stored on disk: the address of a visitor is only kept in memory,
 * as a hash with a key that changes with every start of the server.
 * With several servers each one counts for itself. See docs/architecture.md.
 */
export class Guard {
  private readonly key = randomBytes(32);
  private readonly visits = new Map<string, number[]>();
  private readonly messages = new Map<string, number>();
  private all: number[] = [];

  constructor(private readonly now: () => number = Date.now) {}

  /** False when a program filled in the form. */
  looksHuman(trap: unknown, opened: unknown): boolean {
    if (typeof trap === 'string' && trap !== '') return false;
    const start = Number(opened);
    return !start || this.now() - start >= SHORTEST; // without JavaScript the time is unknown
  }

  /** False when this visitor, or everybody together, sends too much. */
  allows(address: string): boolean {
    const time = this.now();
    const recent = (times: number[]) => times.filter((t) => time - t < WINDOW);
    const visitor = this.hash(address);
    const visits = recent(this.visits.get(visitor) ?? []);
    this.all = recent(this.all);
    if (visits.length >= PER_VISITOR || this.all.length >= IN_TOTAL) return false;
    visits.push(time);
    this.all.push(time);
    this.visits.delete(visitor);
    this.visits.set(visitor, visits);
    forgetOldest(this.visits);
    return true;
  }

  /** The same message within ten minutes is a double click or a page that was sent again. */
  isRepeated(message: ContactMessage): boolean {
    const sent = this.messages.get(this.hash(JSON.stringify(message)));
    return sent !== undefined && this.now() - sent < WINDOW;
  }

  remember(message: ContactMessage): void {
    this.messages.set(this.hash(JSON.stringify(message)), this.now());
    forgetOldest(this.messages);
  }

  private hash(text: string): string {
    return createHmac('sha256', this.key).update(text).digest('base64');
  }
}

const forgetOldest = (map: Map<string, unknown>): void => {
  for (const key of map.keys()) {
    if (map.size <= REMEMBERED) return;
    map.delete(key);
  }
};
