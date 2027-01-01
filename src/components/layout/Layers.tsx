import { site } from '@/config/site';
import { stills } from '@/content/images';
import styles from './Layers.module.css';

/** Fixed layers of the complete page: the steel object, the counter of the loading screen and the fade for long jumps. */
export function Layers() {
  return (
    <>
      <canvas className={styles.steel} data-part="steel" aria-hidden="true" />
      <img className={styles.still} data-part="still" data-src={stills.rest.src} alt="" aria-hidden="true" />
      <div id="count" className={styles.count} data-part="count" aria-hidden="true">
        <span data-part="count-name">{site.name}</span>
        <b data-part="count-number">000</b>
      </div>
      <div className={styles.curtain} data-part="curtain" aria-hidden="true" />
    </>
  );
}
