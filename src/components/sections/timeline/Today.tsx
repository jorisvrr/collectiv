import { timeline } from '@/content/timeline';
import { Letters } from '../../ui/Letters';
import { Words } from '../../ui/Words';
import styles from './Today.module.css';

/**
 * Vandaag exists twice. `static` is the end of the row, for a page on which nothing moves.
 * The other one lies above the object, in the section of the large text, and its words grow into that text.
 */
export function Today({ place }: { place: 'row' | 'above' }) {
  const above = place === 'above';
  return (
    <div
      className={`${styles.today} ${above ? styles.above : styles.row}`}
      data-part={above ? 'today' : 'today-static'}
    >
      <h3 className={styles.title}>
        <Letters text={timeline.today.title} part={above ? 'today-letter' : undefined} />
      </h3>
      <p className={styles.text}>
        {above ? <Words text={timeline.today.text} part="today-word" /> : timeline.today.text}
      </p>
    </div>
  );
}
