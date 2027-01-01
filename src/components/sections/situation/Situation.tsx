import { situation } from '@/content/page';
import shared from '../../ui/shared.module.css';
import { Words } from '../../ui/Words';
import styles from './Situation.module.css';

/** A text that lights up word by word while somebody scrolls. */
export function Situation() {
  return (
    <section id="zo" className={styles.situation}>
      <div className={`${shared.stage} ${styles.stage}`}>
        <div className={styles.text}>
          {situation.map((text) => (
            <p key={text}>
              <Words text={text} part="lit-word" />
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}
