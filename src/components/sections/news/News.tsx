import { newsItems, type NewsItem } from '@/content/news';
import { example, news } from '@/content/page';
import { LabelButton } from '../../ui/Label';
import { Photo } from '../../ui/Photo';
import shared from '../../ui/shared.module.css';
import styles from './News.module.css';

/** Curved carousel. Every message is there twice, so the ring is always full. */
export function News() {
  return (
    <section id="nieuws" className={styles.news} aria-roledescription="carrousel" aria-label={news.title}>
      <header className={styles.header}>
        <h2>{news.title}</h2>
      </header>
      <div className={styles.ring} data-part="ring">
        {newsItems.map((item) => (
          <Card key={item.id} item={item} />
        ))}
        {newsItems.map((item) => (
          <Card key={item.id} item={item} copy />
        ))}
      </div>
      <div className={styles.steps}>
        <LabelButton text={news.previous} data-part="news-step" data-direction="-1" />
        <LabelButton text={news.next} data-part="news-step" data-direction="1" />
      </div>
    </section>
  );
}

function Card({ item, copy = false }: { item: NewsItem; copy?: boolean }) {
  const { kind, title, text, picture } = item;
  const label = (
    <small>
      {kind.toUpperCase()}
      {item.example && <i>{example}</i>}
    </small>
  );
  return (
    <button
      type="button"
      className={styles.card}
      data-part="news-card"
      aria-hidden={copy || undefined}
      tabIndex={copy ? -1 : undefined}
    >
      <span className={shared.hidden}>{`${item.example ? 'Voorbeeld. ' : ''}${kind}: ${title}. ${text}`}</span>
      <span className={styles.front} aria-hidden="true">
        {label}
        <Photo picture={picture} alt="" draggable={false} sizes="(max-width: 820px) 62vw, 24vw" />
        <strong>{title}</strong>
      </span>
      <span className={styles.back} aria-hidden="true">
        {label}
        <strong>{title}</strong>
        {text}
      </span>
    </button>
  );
}
