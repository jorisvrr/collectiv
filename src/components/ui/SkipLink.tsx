import { navigation } from '@/content/page';
import styles from './SkipLink.module.css';

export function SkipLink() {
  return (
    <a className={styles.skip} href="#lidmaatschap">
      {navigation.skip}
    </a>
  );
}
