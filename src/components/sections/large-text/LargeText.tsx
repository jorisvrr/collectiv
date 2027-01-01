import { largeText, largeTextPlain } from '@/content/page';
import shared from '../../ui/shared.module.css';
import { Today } from '../timeline/Today';
import styles from './LargeText.module.css';

/** Full screen typography. The script adds the words; the words of Vandaag become a part of them. */
export function LargeText() {
  return (
    <section id="woorden" className={styles.large}>
      <Today place="above" />
      <div className={`${shared.stage} ${styles.stage}`} data-part="large-stage">
        <canvas className={styles.filings} data-part="filings" aria-hidden="true" />
        <p className={styles.below} data-part="large-below">
          {largeText.below}
        </p>
      </div>
      <p className={`${shared.plain} ${styles.plain}`}>{largeTextPlain}</p>
    </section>
  );
}
