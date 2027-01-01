import { Fragment } from 'react';
import { largeText } from '@/content/page';
import shared from '../../ui/shared.module.css';
import { Today } from '../timeline/Today';
import styles from './LargeText.module.css';

/** The large text after the timeline, in the middle of a black screen. The script places the letters. */
export function LargeText() {
  return (
    <section id="woorden" className={styles.large}>
      <Today place="above" />
      <div className={`${shared.stage} ${styles.stage}`} data-part="large-stage">
        <canvas className={styles.filings} data-part="filings" aria-hidden="true" />
      </div>
      <p className={`${shared.plain} ${styles.plain}`}>
        {largeText.map((line, i) => (
          <span key={i}>
            {line.map((text) => (
              <Fragment key={text}>
                <span>{text}</span>{' '}
              </Fragment>
            ))}
          </span>
        ))}
      </p>
    </section>
  );
}
