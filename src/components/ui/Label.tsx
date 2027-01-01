import type { ComponentPropsWithRef } from 'react';
import styles from './Label.module.css';
import { Letters } from './Letters';

type Look = {
  text: string;
  /** Grey until the pointer enters. */
  quiet?: boolean;
  /** With a round border. */
  button?: boolean;
  large?: boolean;
};

const look = ({ quiet, button, large }: Look, className?: string) =>
  [styles.label, quiet && styles.quiet, button && styles.button, large && styles.large, className]
    .filter(Boolean)
    .join(' ');

/** A label whose letters make one turn when the pointer enters. As text, link or button. */
export function Label({ text, quiet, button, large, className, ...rest }: Look & ComponentPropsWithRef<'span'>) {
  return (
    <span className={look({ text, quiet, button, large }, className)} data-label="" {...rest}>
      <Letters text={text} />
    </span>
  );
}

export function LabelLink({ text, quiet, button, large, className, ...rest }: Look & ComponentPropsWithRef<'a'>) {
  return (
    <a className={look({ text, quiet, button, large }, className)} data-label="" {...rest}>
      <Letters text={text} />
    </a>
  );
}

export function LabelButton({
  text,
  quiet,
  button,
  large,
  className,
  ...rest
}: Look & ComponentPropsWithRef<'button'>) {
  return (
    <button type="button" className={look({ text, quiet, button, large }, className)} data-label="" {...rest}>
      <Letters text={text} />
    </button>
  );
}
