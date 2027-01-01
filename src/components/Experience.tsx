'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { startExperience } from '@/motion/experience';
import { InlineScript } from './InlineScript';

const REDUCED = '(prefers-reduced-motion: reduce)';
/** When the scripts have still not started after this time, the page appears without them. */
const PATIENCE = 15000;

/*
 * The server sends the static version: everything readable, nothing moving. This script switches to the loading screen
 * before the first picture, and back when the rest of the scripts never arrives.
 */
const prepare = `(function(d,w){d.className='js loading'+(matchMedia('${REDUCED}').matches?' rm':'');w.__patience=setTimeout(function(){d.className='rm'},${PATIENCE})})(document.documentElement,window)`;

declare global {
  interface Window {
    __patience?: ReturnType<typeof setTimeout>;
  }
}

/**
 * The only connection between React and the movement. React delivers the markup once, after that the scripts own it.
 * Starts again with new elements when somebody changes the setting for reduced motion.
 */
export function Experience({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const [version, setVersion] = useState(0);
  const broken = useRef(false);

  useEffect(() => {
    const html = document.documentElement;
    const element = root.current;
    clearTimeout(window.__patience);
    const late = !html.classList.contains('js') && window.scrollY > 0;
    if (!element || broken.current || late) {
      html.className = 'rm';
      return;
    }
    const controller = new AbortController();
    const { signal } = controller;
    const motion = window.matchMedia(REDUCED);
    const restart = () => setVersion((n) => n + 1);
    const failed = (error: unknown) => {
      if (signal.aborted) return;
      console.error('The movement stopped, the static page takes over.', error);
      broken.current = true;
      restart();
    };
    html.className = motion.matches ? 'js loading rm' : 'js loading';
    motion.addEventListener('change', restart, { signal });
    startExperience(element, { reduced: motion.matches, signal, failed }).catch(failed);
    return () => controller.abort();
  }, [version]);

  return (
    <>
      <InlineScript code={prepare} />
      <div key={version} ref={root}>
        {children}
      </div>
    </>
  );
}
