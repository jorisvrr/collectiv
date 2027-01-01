'use client';

import { useActionState, useEffect, useRef, useState, type FormEvent } from 'react';
import { sendContact } from '@/app/membership/actions';
import { invitation } from '@/content/page';
import {
  checkContact,
  initialState,
  limits,
  OPENED,
  TRAP,
  type ContactField,
  type ContactState,
} from '@/lib/contact-form';
import { isPhoneLayout } from '@/motion/core/viewport';
import { LabelButton } from '../../ui/Label';
import styles from './Invitation.module.css';

const FOCUS_DELAY = 500;
const details: { name: ContactField; autoComplete?: string; optional?: boolean }[] = [
  { name: 'naam', autoComplete: 'name' },
  { name: 'zaak', autoComplete: 'organization' },
  { name: 'contact' },
  { name: 'wens', optional: true },
];

/** Opens below the button. Checks the fields here first and again on the server. Also works without JavaScript. */
export function ContactForm() {
  const [open, setOpen] = useState(false);
  const [answer, action, pending] = useActionState(sendContact, initialState);
  /** Result of the check in the browser. It replaces the last answer of the server. */
  const [local, setLocal] = useState<ContactState | null>(null);
  const [corrected, setCorrected] = useState<ContactField[]>([]);
  const form = useRef<HTMLFormElement>(null);
  const opened = useRef<HTMLInputElement>(null);
  const state = local ?? answer;

  const focus = (name: ContactField, preventScroll = false) =>
    form.current?.querySelector<HTMLInputElement>(`[name="${name}"]`)?.focus({ preventScroll });

  useEffect(() => {
    if (!open) return;
    if (opened.current) opened.current.value = String(Date.now());
    const timer = setTimeout(() => focus('naam', isPhoneLayout(window.innerWidth, window.innerHeight)), FOCUS_DELAY);
    return () => clearTimeout(timer);
  }, [open]);

  // the server found something that the browser did not
  useEffect(() => {
    if (answer.invalid.length) focus(answer.invalid[0]);
  }, [answer]);

  const check = (event: FormEvent<HTMLFormElement>) => {
    if (pending) {
      event.preventDefault();
      return;
    }
    setCorrected([]);
    const result = checkContact(new FormData(event.currentTarget));
    if ('message' in result) {
      setLocal(null);
      return;
    }
    event.preventDefault();
    setLocal(result.state);
    focus(result.state.invalid[0]);
  };

  return (
    <>
      <LabelButton
        text={invitation.open}
        button
        large
        className={styles.open}
        data-part="open-form"
        aria-expanded={open}
        aria-controls="formulier"
        onClick={() => setOpen(!open)}
      />
      <div className={styles.fold} data-open={open || undefined}>
        <form id="formulier" ref={form} className={styles.form} action={action} onSubmit={check} noValidate>
          {details.map(({ name, autoComplete, optional }) => {
            const invalid = state.invalid.includes(name) && !corrected.includes(name);
            return (
              <label key={name}>
                {invitation.fields[name]}
                {optional && <i> {invitation.optional}</i>}
                <input
                  name={name}
                  autoComplete={autoComplete}
                  maxLength={limits[name]}
                  required={!optional}
                  defaultValue={answer.values[name]}
                  aria-invalid={invalid || undefined}
                  aria-describedby={invalid ? 'melding' : undefined}
                  onInput={() => setCorrected((fields) => (fields.includes(name) ? fields : [...fields, name]))}
                />
              </label>
            );
          })}
          <div className={styles.trap} aria-hidden="true">
            <input
              name={TRAP}
              tabIndex={-1}
              autoComplete="off"
              defaultValue=""
              data-1p-ignore=""
              data-lpignore="true"
            />
            <input ref={opened} type="hidden" name={OPENED} defaultValue="" />
          </div>
          <LabelButton text={invitation.send} button type="submit" aria-disabled={pending || undefined} />
          <p id="melding" className={styles.message} role="status">
            {pending ? invitation.messages.sending : state.message}
          </p>
        </form>
      </div>
    </>
  );
}
