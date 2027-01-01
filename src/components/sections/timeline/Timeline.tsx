import { moments, timeline, type Moment } from '@/content/timeline';
import { Letters } from '../../ui/Letters';
import { Photo } from '../../ui/Photo';
import shared from '../../ui/shared.module.css';
import styles from './Timeline.module.css';
import { Today } from './Today';

/** Seven moments on a line that moves sideways. Each plate of the object stands at one of them. */
export function Timeline() {
  const { title, subtitle, opening } = timeline;
  return (
    <section id="tijdlijn" className={styles.timeline} aria-label={title}>
      <div className={`${shared.stage} ${styles.stage}`} data-part="timeline-stage">
        <canvas className={styles.rule} data-part="rule" aria-hidden="true" />
        <div className={styles.rail} data-part="rail">
          <header className={styles.title}>
            <h2>{title}</h2>
            <p>{subtitle}</p>
          </header>
          <figure className={styles.opening}>
            <Photo picture={opening.picture} alt={opening.alt} sizes="(max-width: 820px) 66vw, 25vw" />
            <figcaption>{opening.caption}</figcaption>
          </figure>
          {moments.map((moment, i) => (
            <MomentCard key={moment.year} moment={moment} below={i % 2 === 1} />
          ))}
          <Today place="row" />
        </div>
      </div>
    </section>
  );
}

/** Text and image alternate above and below the line. */
function MomentCard({ moment, below }: { moment: Moment; below: boolean }) {
  return (
    <article className={below ? `${styles.moment} ${styles.below}` : styles.moment} data-part="moment">
      <div className={styles.text}>
        <h3>
          <Letters text={moment.year} />
        </h3>
        <p data-part="moment-text">{moment.text}</p>
      </div>
      <figure className={styles[moment.kind]} data-part="moment-figure">
        <Illustration moment={moment} />
        <figcaption>{moment.caption}</figcaption>
      </figure>
    </article>
  );
}

function Illustration({ moment }: { moment: Moment }) {
  switch (moment.kind) {
    case 'photo':
      return <Photo picture={moment.picture} alt={moment.alt} sizes="(max-width: 820px) 78vw, 560px" />;
    case 'dial':
      return <canvas data-part="dial" role="img" aria-label={moment.label} />;
    case 'search':
      return (
        <label>
          <span className={shared.hidden}>{moment.label}</span>
          <input
            type="text"
            autoComplete="off"
            spellCheck={false}
            maxLength={32}
            data-part="search"
            data-examples={moment.examples.join('|')}
          />
        </label>
      );
    case 'bars':
      return (
        <canvas
          data-part="bars"
          data-total={moment.total}
          data-columns={moment.columns}
          data-upright={moment.upright}
          role="img"
          aria-label={moment.caption}
        />
      );
  }
}
