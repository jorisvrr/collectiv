'use server';

import { headers } from 'next/headers';
import type { ContactState } from '@/lib/contact-form';
import { Guard } from '@/server/contact/guard';
import { submitContact } from '@/server/contact/submit';

const guard = new Guard();

/** The form of Kennismaken. Next.js only accepts requests from the same website. */
export async function sendContact(_: ContactState, data: FormData): Promise<ContactState> {
  const requestHeaders = await headers();
  const address = requestHeaders.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
  return submitContact(data, address, guard);
}
