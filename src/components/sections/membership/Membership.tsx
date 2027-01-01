import { membership, navigation } from '@/content/page';
import { LabelLink } from '../../ui/Label';
import { StillObject } from '../../ui/StillObject';
import shared from '../../ui/shared.module.css';
import styles from './Membership.module.css';

/** Four benefits. The scroll position opens one of them, and the object shows an arrangement that belongs to it. */
export function Membership() {
  return (
    <section id="lidmaatschap" className={styles.membership}>
      <div className={`${shared.stage} ${styles.stage}`}>
        <div className={styles.object} data-part="object-area" aria-hidden="true">
          <StillObject />
        </div>
        <div className={styles.text}>
          <h2 className={styles.title}>{membership.title}</h2>
          <div className={styles.list}>
            {membership.benefits.map(({ title, text }, i) => (
              <div key={title} className={styles.benefit} data-part="benefit">
                <h3 className={styles.heading}>
                  <button type="button" aria-expanded="true" aria-controls={`voordeel-${i + 1}`}>
                    {title}
                  </button>
                </h3>
                <div className={styles.fold} id={`voordeel-${i + 1}`}>
                  <p>{text}</p>
                </div>
              </div>
            ))}
          </div>
          <LabelLink text={navigation.invite} href="#kennismaken" button className={styles.invite} />
        </div>
      </div>
    </section>
  );
}
