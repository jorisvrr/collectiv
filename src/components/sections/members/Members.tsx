import type { CSSProperties } from 'react';
import { exampleBusinesses, type ExampleBusiness } from '@/content/examples';
import { example, members } from '@/content/page';
import { Paragraphs } from '../../ui/Paragraphs';
import { Photo } from '../../ui/Photo';
import shared from '../../ui/shared.module.css';
import styles from './Members.module.css';

const PLATES = [0, 1, 2, 3, 4, 5, 6];

/** Who we are looking for, with example businesses on cards that turn over in seven plates. */
export function Members() {
  return (
    <section id="leden" className={styles.members} aria-label={members.title}>
      <div className={styles.intro}>
        <h2>{members.title}</h2>
        <div className={styles.text}>
          <Paragraphs items={members.text} />
        </div>
      </div>
      <p className={styles.hint} aria-hidden="true">
        <span className={styles.mouse}>{members.hint.mouse}</span>
        <span className={styles.touch}>{members.hint.touch}</span>
      </p>
      <div id="kaartjes" className={styles.cards}>
        {exampleBusinesses.map((business) => (
          <Card key={business.id} business={business} />
        ))}
      </div>
    </section>
  );
}

function Card({ business }: { business: ExampleBusiness }) {
  const { id, partner, trade, title, text, picture } = business;
  return (
    <button
      type="button"
      className={styles.card}
      data-part="member"
      data-id={id}
      data-partner={partner}
      aria-expanded="false"
    >
      <span className={shared.hidden}>{`Voorbeeld: ${trade}. ${title}. ${text}`}</span>
      {PLATES.map((plate) => (
        <span
          key={plate}
          className={styles.plate}
          style={{ '--plate': plate } as CSSProperties}
          data-part="plate"
          aria-hidden="true"
        >
          <span className={styles.front}>
            <span>
              <Photo
                picture={picture}
                alt=""
                draggable={false}
                sizes="(max-width: 559px) 92vw, (max-width: 820px) 46vw, 29vw"
              />
              <small>
                <i>{example}</i>
              </small>
              <strong>{trade}</strong>
            </span>
          </span>
          <span className={styles.back}>
            <span>
              <small>
                {trade.toUpperCase()}
                <i>{example}</i>
              </small>
              <strong>{title}</strong>
              <em>{text}</em>
            </span>
          </span>
        </span>
      ))}
    </button>
  );
}
