import { createTransport } from 'nodemailer';
import { site } from '@/config/site';
import { isEmail, type ContactMessage } from '@/lib/contact-form';

/** Sends one message to the founder. Throws when that does not work. */
export type Delivery = { kind: 'test' | 'email'; send: (message: ContactMessage) => Promise<void> };

type Environment = Record<string, string | undefined>;

/**
 * Chooses how a message reaches the founder. Nothing is sent unless CONTACT_DELIVERY says so.
 * Another service only needs its own `send` function here.
 */
export const chooseDelivery = (env: Environment = process.env): Delivery => {
  const mode = env.CONTACT_DELIVERY || (env.SITE_DOMAIN ? '' : 'test');
  if (mode === 'test') return { kind: 'test', send: async () => undefined };
  if (mode === 'smtp') return emailBySmtp(env);
  throw new Error('CONTACT_DELIVERY is not set. The form cannot deliver messages.');
};

const emailBySmtp = (env: Environment): Delivery => {
  const { CONTACT_SMTP_URL: url, CONTACT_FROM: from, CONTACT_TO: to } = env;
  if (!url || !from || !to) throw new Error('CONTACT_SMTP_URL, CONTACT_FROM and CONTACT_TO are needed to send e-mail.');
  return {
    kind: 'email',
    async send(message) {
      const transport = createTransport({ url, connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 12000 });
      try {
        await transport.sendMail({
          from,
          to,
          replyTo: isEmail(message.contact) ? message.contact : undefined,
          subject: `Nieuwe kennismaking via de website van ${site.name}`,
          text: compose(message),
          disableFileAccess: true,
          disableUrlAccess: true,
        });
      } finally {
        transport.close();
      }
    },
  };
};

/** Plain text only, so nothing that somebody writes can become a link or a layout. */
export const compose = ({ naam, zaak, contact, wens }: ContactMessage): string =>
  [
    `Naam: ${naam}`,
    `Zaak: ${zaak}`,
    `Contact: ${contact}`,
    `Wil graag leren kennen: ${wens || '(niet ingevuld)'}`,
  ].join('\n');
