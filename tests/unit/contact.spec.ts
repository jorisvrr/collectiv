import { createServer, type AddressInfo } from 'node:net';
import { expect, test } from '@playwright/test';
import { invitation } from '@/content/page';
import { checkContact, limits, OPENED, TRAP } from '@/lib/contact-form';
import { chooseDelivery } from '@/server/contact/delivery';
import { Guard } from '@/server/contact/guard';
import { submitContact } from '@/server/contact/submit';

const { messages } = invitation;
const valid = { naam: 'Test Persoon', zaak: 'Testzaak', contact: 'test@example.com', wens: '' };
const form = (fields: Record<string, string> = {}) => {
  const data = new FormData();
  for (const [name, value] of Object.entries({ ...valid, ...fields })) data.set(name, value);
  return data;
};

test.describe.configure({ mode: 'serial' });
const original = { ...process.env };
test.afterEach(() => {
  process.env = { ...original };
});

test('the first three fields are needed', () => {
  const result = checkContact(form({ naam: '  ', contact: '' }));
  expect(result).toMatchObject({
    state: { status: 'invalid', message: messages.incomplete, invalid: ['naam', 'contact'] },
  });
});

test('a telephone number or an e-mail address', () => {
  for (const contact of ['06 12345678', '+31 (0)70-123 45 67', 'naam@zaak.nl', 'voor.achter+x@sub.zaak.amsterdam'])
    expect(checkContact(form({ contact })), contact).toHaveProperty('message');
  for (const contact of ['bel me maar', '12345', 'naam@zaak', '@zaak.nl', 'a@b.nl, c@d.nl', '<a@b.nl>'])
    expect(checkContact(form({ contact })), contact).toMatchObject({ state: { message: messages.contact } });
});

test('too long, and characters that do not belong in a line of text', () => {
  expect(checkContact(form({ wens: 'x'.repeat(limits.wens + 1) }))).toMatchObject({ state: { invalid: ['wens'] } });
  expect(checkContact(form({ naam: 'Test\r\nBcc: iemand@example.com' }))).toMatchObject({
    message: { naam: 'Test Bcc: iemand@example.com' },
  });
});

test('without a setting nothing is sent, and the page says so', async () => {
  delete process.env.CONTACT_DELIVERY;
  delete process.env.SITE_DOMAIN;
  expect(await submitContact(form(), 'a', new Guard())).toMatchObject({ status: 'test', message: messages.test });
  process.env.SITE_DOMAIN = 'example.nl';
  expect(await submitContact(form(), 'a', new Guard())).toMatchObject({ status: 'failed', message: messages.failed });
});

test('programs, and too many messages', async () => {
  let now = 1_000_000;
  const guard = new Guard(() => now);
  expect(await submitContact(form({ [TRAP]: 'x' }), 'a', guard)).toMatchObject({ status: 'failed' });
  expect(await submitContact(form({ [OPENED]: String(now - 300) }), 'a', guard)).toMatchObject({ status: 'failed' });
  for (let i = 0; i < 5; i++)
    expect(await submitContact(form({ wens: `bericht ${i}` }), 'a', guard)).toMatchObject({ status: 'test' });
  expect(await submitContact(form({ wens: 'nog een' }), 'a', guard)).toMatchObject({ status: 'failed' });
  expect(await submitContact(form({ wens: 'nog een' }), 'b', guard)).toMatchObject({ status: 'test' });
  now += 11 * 60_000;
  expect(await submitContact(form({ wens: 'later' }), 'a', guard)).toMatchObject({ status: 'test' });
});

/** A small e-mail server on this computer. Nothing leaves it. */
const mailServer = async (accept = true) => {
  const received: string[] = [];
  const server = createServer((socket) => {
    let body: string | null = null;
    let rest = '';
    socket.write('220 test\r\n');
    socket.on('error', () => undefined);
    socket.on('data', (chunk) => {
      rest += chunk.toString();
      for (let end = rest.indexOf('\r\n'); end >= 0; end = rest.indexOf('\r\n')) {
        const line = rest.slice(0, end);
        rest = rest.slice(end + 2);
        if (body !== null) {
          if (line === '.') {
            received.push(body);
            body = null;
            socket.write('250 ok\r\n');
          } else body += `${line}\n`;
        } else if (/^DATA/i.test(line)) {
          body = '';
          socket.write('354 go\r\n');
        } else if (/^QUIT/i.test(line)) socket.end('221 bye\r\n');
        else if (/^RCPT/i.test(line) && !accept) socket.write('550 no\r\n');
        else socket.write('250 ok\r\n');
      }
    });
  });
  await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready));
  const url = `smtp://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return { received, url, close: () => new Promise((done) => server.close(done)) };
};
const useServer = (url: string) =>
  Object.assign(process.env, {
    CONTACT_DELIVERY: 'smtp',
    CONTACT_SMTP_URL: url,
    CONTACT_FROM: 'website@example.com',
    CONTACT_TO: 'oprichter@example.com',
  });

test('sends one e-mail, also when somebody sends twice', async () => {
  const server = await mailServer();
  useServer(server.url);
  const guard = new Guard();
  expect(await submitContact(form({ wens: 'Een bloemist' }), 'a', guard)).toMatchObject({
    status: 'sent',
    message: messages.sent,
    values: {},
  });
  expect(await submitContact(form({ wens: 'Een bloemist' }), 'a', guard)).toMatchObject({ status: 'sent' });
  await server.close();
  expect(server.received).toHaveLength(1);
  const [mail] = server.received;
  expect(mail).toContain('To: oprichter@example.com');
  expect(mail).toContain('Reply-To: test@example.com');
  expect(mail).toContain('Naam: Test Persoon');
  expect(mail).toContain('Wil graag leren kennen: Een bloemist');
});

test('says so when the e-mail does not arrive, and does not log personal data', async () => {
  const server = await mailServer(false);
  useServer(server.url);
  const logged: unknown[] = [];
  const write = console.error;
  console.error = (...parts) => logged.push(...parts);
  const answer = await submitContact(form(), 'a', new Guard());
  console.error = write;
  await server.close();
  expect(answer).toMatchObject({ status: 'failed', message: messages.failed, values: { naam: valid.naam } });
  expect(JSON.stringify(logged)).not.toContain('example.com');
  expect(JSON.stringify(logged)).not.toContain(valid.naam);
});

test('an incomplete setting is an error and not a silent loss', () => {
  expect(() => chooseDelivery({ CONTACT_DELIVERY: 'smtp' })).toThrow();
  expect(() => chooseDelivery({ CONTACT_DELIVERY: 'anders' })).toThrow();
});
