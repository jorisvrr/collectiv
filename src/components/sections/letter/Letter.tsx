import type { CSSProperties } from 'react';
import { site } from '@/config/site';
import { pictures } from '@/content/images';
import { letter } from '@/content/page';
import { signature } from '@/content/signature';
import { Paragraphs } from '../../ui/Paragraphs';
import { Photo } from '../../ui/Photo';
import styles from './Letter.module.css';

/** Duration and start of every pen stroke in seconds: the pen moves at a constant speed and pauses for a moment between strokes. */
const strokes = signature.strokes.reduce<{ path: string; duration: number; start: number }[]>((list, { d, length }) => {
  const last = list[list.length - 1];
  const start = last ? last.start + last.duration + 0.07 : 0.1;
  return [...list, { path: d, duration: Math.max(0.07, length / 1650), start }];
}, []);

/** Personal letter of the founder. The signature is written once, when it comes into view. */
export function Letter() {
  const { name, role } = site.founder;
  return (
    <section id="brief" className={styles.letter}>
      <figure className={styles.portrait}>
        <Photo picture={pictures.portret} alt={name} sizes="(max-width: 820px) 86vw, 36vw" />
      </figure>
      <div className={styles.text}>
        <Paragraphs items={letter} />
        <div className={styles.signature} data-part="signature" role="img" aria-label={`Handtekening van ${name}`}>
          <svg viewBox={signature.viewBox} aria-hidden="true">
            {strokes.map(({ path, duration, start }) => (
              <path
                key={path}
                d={path}
                pathLength="1"
                style={{ '--duration': `${duration.toFixed(2)}s`, '--start': `${start.toFixed(2)}s` } as CSSProperties}
              />
            ))}
          </svg>
        </div>
        <p className={styles.sender}>
          {name.toUpperCase()}
          <br />
          <span>{role.toUpperCase()}</span>
        </p>
      </div>
    </section>
  );
}
