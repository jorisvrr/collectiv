import { invitation } from '@/content/page';
import { StillObject } from '../../ui/StillObject';
import { ContactForm } from './ContactForm';
import styles from './Invitation.module.css';

/** The object closes while warm light appears behind the opening. The title crosses into its column. */
export function Invitation() {
  return (
    <section id="kennismaken" className={styles.invitation}>
      <div className={styles.object} data-part="object-area" aria-hidden="true">
        <StillObject />
      </div>
      <div className={styles.text}>
        <h2>{invitation.title}</h2>
        <p className={styles.intro}>{invitation.text}</p>
        <ContactForm />
      </div>
    </section>
  );
}
