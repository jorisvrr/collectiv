import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';
import { site } from '@/config/site';
import { addresses } from '@/lib/hosts';
import '@/styles/globals.css';

/* Letter widths are part of the animation, so there is no temporary font */
const typeface = localFont({
  src: '../assets/fonts/inter-tight.woff2',
  weight: '100 900',
  display: 'block',
  variable: '--typeface',
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  metadataBase: addresses.membership,
  title: { default: site.title, template: `%s | ${site.name}` },
  description: site.description,
  robots: addresses.indexable ? undefined : { index: false, follow: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#000000',
  colorScheme: 'dark',
};

/** `rm` is the version without movement. A script replaces it before the first picture, see components/Experience.tsx. */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang={site.language} className="rm" suppressHydrationWarning>
      <body className={typeface.variable}>{children}</body>
    </html>
  );
}
