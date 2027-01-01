import type { Metadata } from 'next';
import { site } from '@/config/site';
import { notFoundPage } from '@/content/page';
import styles from './not-found.module.css';

export const metadata: Metadata = { title: notFoundPage.title };

export default function NotFound() {
  return (
    <main className={styles.page}>
      <p className={styles.name}>{site.name}</p>
      <h1>{notFoundPage.title}</h1>
      {/* A normal link: the page behind it depends on the domain, which only the server knows */}
      <a href="/">{notFoundPage.back}</a>
    </main>
  );
}
