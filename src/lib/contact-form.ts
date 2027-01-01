import * as z from 'zod/mini';
import { invitation } from '@/content/page';

/** Names of the fields in the form. The browser and the server use the same rules. */
export const contactFields = ['naam', 'zaak', 'contact', 'wens'] as const;
export type ContactField = (typeof contactFields)[number];

/** Longest text for each field. */
export const limits: Record<ContactField, number> = { naam: 120, zaak: 160, contact: 160, wens: 400 };

/** Field that people do not see. Only automatic programs fill it in. */
export const TRAP = 'referentie';
/** Time at which the form was opened, filled in by the browser. */
export const OPENED = 'geopend';

const email = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:".]{2,}$/;
const phone = /^\+?[\d\s()./-]+$/;

export const isEmail = (text: string): boolean => email.test(text);
const isPhone = (text: string): boolean => {
  const digits = text.replace(/\D/g, '').length;
  return phone.test(text) && digits >= 8 && digits <= 15;
};

/** Control characters have no place in a name or a number, and could change the structure of an e-mail. */
const clean = (text: string): string => text.replace(/\p{Cc}+/gu, ' ').trim();
const text = (field: ContactField) =>
  z.pipe(
    z.pipe(z._default(z.string(), ''), z.transform(clean)),
    z.string().check(z.maxLength(limits[field], 'tooLong')),
  );
const required = (field: ContactField) => z.pipe(text(field), z.string().check(z.minLength(1, 'incomplete')));

export const contactSchema = z.object({
  naam: required('naam'),
  zaak: required('zaak'),
  contact: z.pipe(
    required('contact'),
    z.string().check(z.refine((value) => isEmail(value) || isPhone(value), 'contact')),
  ),
  wens: text('wens'),
});
export type ContactMessage = z.infer<typeof contactSchema>;

type MessageKey = keyof typeof invitation.messages;

export type ContactState = {
  status: 'idle' | 'invalid' | 'failed' | 'sent' | 'test';
  message: string;
  /** Fields that need attention, in the order of the form. */
  invalid: ContactField[];
  /** What somebody wrote, so nothing is lost after an error. */
  values: Partial<Record<ContactField, string>>;
};

export const initialState: ContactState = { status: 'idle', message: '', invalid: [], values: {} };

const readFields = (data: FormData): Partial<Record<ContactField, string>> =>
  Object.fromEntries(
    contactFields.map((field) => {
      const value = data.get(field);
      return [field, typeof value === 'string' ? value : ''];
    }),
  );

/** Checks the form. Gives the message, or the state to show. */
export const checkContact = (data: FormData): { message: ContactMessage } | { state: ContactState } => {
  const values = readFields(data);
  const result = contactSchema.safeParse(values);
  if (result.success) return { message: result.data };
  const reasons = new Map<ContactField, MessageKey>();
  for (const issue of result.error.issues) {
    const field = issue.path[0] as ContactField;
    if (!reasons.has(field)) reasons.set(field, issue.message as MessageKey);
  }
  const invalid = contactFields.filter((field) => reasons.has(field));
  const order: MessageKey[] = ['incomplete', 'contact', 'tooLong'];
  const key = order.find((reason) => [...reasons.values()].includes(reason)) ?? 'incomplete';
  return { state: { status: 'invalid', message: invitation.messages[key], invalid, values } };
};
