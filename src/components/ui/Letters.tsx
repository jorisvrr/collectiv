import shared from './shared.module.css';

/** Text in separate letters that a script can turn. Screen readers and search engines get the normal text. */
export function Letters({ text, part }: { text: string; part?: string }) {
  return (
    <>
      <span className={shared.hidden}>{text}</span>
      {[...text].map((letter, i) => (
        <s key={i} data-letter="" data-part={part} aria-hidden="true">
          {letter}
        </s>
      ))}
    </>
  );
}
