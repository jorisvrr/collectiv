import { Fragment } from 'react';

/** Text with every word in its own element, so a script can light up or fade each word. It remains normal text. */
export function Words({ text, part }: { text: string; part: string }) {
  return text.split(' ').map((word, i) => (
    <Fragment key={i}>
      {i > 0 && ' '}
      <span data-part={part}>{word}</span>
    </Fragment>
  ));
}
