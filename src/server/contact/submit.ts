import { invitation } from '@/content/page';
import { checkContact, initialState, OPENED, TRAP, type ContactState } from '@/lib/contact-form';
import { chooseDelivery, type Delivery } from './delivery';
import { Guard } from './guard';

const { messages } = invitation;

/**
 * Handles one submission: check, protect, deliver. The browser has checked the same rules, but never trust that.
 * Personal data is not stored and does not appear in the logs.
 */
export const submitContact = async (data: FormData, address: string, guard: Guard): Promise<ContactState> => {
  const checked = checkContact(data);
  if ('state' in checked) return checked.state;
  const { message } = checked;
  // A refusal is always visible, so a person who is mistaken for a program knows that nothing arrived
  const failed: ContactState = { ...initialState, status: 'failed', message: messages.failed, values: message };
  if (!guard.looksHuman(data.get(TRAP), data.get(OPENED))) return failed;
  let delivery: Delivery;
  try {
    delivery = chooseDelivery();
  } catch (error) {
    console.error('The form is not set up:', (error as Error).message);
    return failed;
  }
  const done: ContactState =
    delivery.kind === 'test'
      ? { ...initialState, status: 'test', message: messages.test }
      : { ...initialState, status: 'sent', message: messages.sent };
  if (guard.isRepeated(message)) return done;
  if (!guard.allows(address)) return failed;
  try {
    await delivery.send(message);
    guard.remember(message);
    return done;
  } catch (error) {
    const reason = error as { code?: string; name?: string };
    console.error('A message from the form could not be delivered:', reason.code ?? reason.name ?? 'unknown');
    return failed;
  }
};
