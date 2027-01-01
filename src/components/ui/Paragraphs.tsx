import type { Emphasised } from '@/content/page';

/** Running text in which a part can be light. */
export function Paragraphs({ items }: { items: Emphasised[] }) {
  return items.map(({ strong, text }) => (
    <p key={text}>
      {strong && <b>{strong}</b>}
      {strong && ' '}
      {text}
    </p>
  ));
}
