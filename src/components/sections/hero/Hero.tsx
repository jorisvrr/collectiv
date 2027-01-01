import { introductionText } from '@/content/page';
import { StillObject } from '../../ui/StillObject';
import shared from '../../ui/shared.module.css';
import styles from './Hero.module.css';

/** The object in the middle, and the introduction that turns into view letter by letter. The script adds the letters. */
export function Hero() {
  return (
    <section id="begin" className={styles.hero}>
      <div className={`${shared.stage} ${styles.stage}`} data-part="introduction">
        <StillObject />
      </div>
      <div className={shared.plain}>
        <h1 className={styles.title}>{introductionText}</h1>
      </div>
    </section>
  );
}
