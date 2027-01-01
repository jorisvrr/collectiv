'use client';

import { useState, type ReactNode } from 'react';
import { site } from '@/config/site';
import { credits } from '@/content/credits';
import { footer } from '@/content/page';
import { Label, LabelButton, LabelLink } from '../../ui/Label';
import styles from './Footer.module.css';

/** Links, one line of text that they can change, and the name as a field of small bars. */
export function Footer() {
  const [message, setMessage] = useState<ReactNode>(null);
  const { instagram } = site.contact;
  return (
    <footer id="voet" className={styles.footer}>
      <div className={styles.links}>
        <Label text={site.name} />
        {instagram ? (
          <LabelLink text={footer.instagram} href={instagram} quiet rel="noopener" />
        ) : (
          <LabelButton text={footer.instagram} quiet onClick={() => setMessage(footer.later.instagram)} />
        )}
        <LabelLink text={footer.contact} href="#kennismaken" quiet />
        <LabelButton text={footer.privacy} quiet onClick={() => setMessage(footer.later.privacy)} />
        <LabelButton text={footer.images} quiet onClick={() => setMessage(<Credits />)} />
        <LabelLink text={footer.top} href="#begin" />
      </div>
      <div className={styles.message} role="status">
        {message}
        <noscript>
          <Credits />
        </noscript>
      </div>
      <canvas className={styles.wordmark} data-part="wordmark" role="img" aria-label={site.name} />
    </footer>
  );
}

function Credits() {
  return credits.map(({ text, href }) =>
    href ? (
      <a key={text} href={href} target="_blank" rel="noopener noreferrer">
        {text}
      </a>
    ) : (
      text
    ),
  );
}
