import { stills } from '@/content/images';
import styles from './StillObject.module.css';

/** The object as a picture, for a page on which the scripts do not run. The browser does not load it in other cases. */
export function StillObject() {
  const { src, width, height } = stills.rest;
  return <img className={styles.still} data-static="" src={src} width={width} height={height} alt="" loading="lazy" />;
}
