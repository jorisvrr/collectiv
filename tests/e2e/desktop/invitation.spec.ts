import { expect, opacity, scrollTo, test, topOf } from '../helpers';

test.beforeEach(async ({ page, open }) => {
  await open('/?nogl');
  await scrollTo(page, (await topOf(page, '#kennismaken')) + 160, 500);
});

test('the form opens, checks the fields and sends nothing in test mode', async ({ page }) => {
  const section = page.locator('#kennismaken');
  const open = section.getByRole('button', { name: 'KENNISMAKEN' });
  await expect(section.getByLabel('Je naam')).toBeHidden();
  await open.click();
  await expect(open).toHaveAttribute('aria-expanded', 'true');
  await expect(section.getByLabel('Je naam')).toBeFocused();

  const send = section.getByRole('button', { name: 'VERSTUUR' });
  const message = section.getByRole('status');
  await page.waitForTimeout(700);
  await send.click();
  await expect(message).toHaveText('Vul de eerste drie velden in, dan weet ik hoe ik je kan bereiken.');
  await expect(section.locator('[aria-invalid="true"]')).toHaveCount(3);
  await expect(section.getByLabel('Je naam')).toBeFocused();

  await section.getByLabel('Je naam').fill('Test Persoon');
  await expect(section.locator('[aria-invalid="true"]')).toHaveCount(2);
  await section.getByLabel('Je zaak').fill('Testzaak');
  await section.getByLabel('Je telefoonnummer of e-mailadres').fill('bel me');
  await send.click();
  await expect(message).toHaveText('Controleer je telefoonnummer of e-mailadres.');
  await expect(section.getByLabel('Je naam')).toHaveValue('Test Persoon');

  await section.getByLabel('Je telefoonnummer of e-mailadres').fill('test@example.com');
  await send.dblclick();
  await expect(message).toHaveText('Bedankt voor je bericht. Dit is een prototype, er is dus niets verstuurd.');
  await expect(section.getByLabel('Je naam')).toHaveValue('');
});

test('a message that cannot be delivered stays in the form', async ({ page }) => {
  const section = page.locator('#kennismaken');
  await section.getByRole('button', { name: 'KENNISMAKEN' }).click();
  await section.getByLabel('Je naam').fill('Test Persoon');
  await section.getByLabel('Je zaak').fill('Testzaak');
  await section.getByLabel('Je telefoonnummer of e-mailadres').fill('0612345678');
  // the hidden field stands for an automatic program
  await section.locator('[name="referentie"]').evaluate((e) => ((e as HTMLInputElement).value = 'x'));
  await page.waitForTimeout(1600);
  await section.getByRole('button', { name: 'VERSTUUR' }).click();
  await expect(section.getByRole('status')).toContainText('Het versturen is niet gelukt.');
  await expect(section.getByLabel('Je naam')).toHaveValue('Test Persoon');
});

test('questions open with the mouse and the keyboard', async ({ page }) => {
  await scrollTo(page, await topOf(page, '#vragen'), 500);
  const question = page.locator('#vragen details').nth(2);
  await question.locator('summary').click();
  await expect(question).toHaveAttribute('open', '');
  await expect(question.locator('p')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(question).not.toHaveAttribute('open', '');
});

test('the signature is written, the footer responds and leads back to the top', async ({ page }) => {
  await scrollTo(page, (await topOf(page, '#brief')) + 80, 300);
  const signature = page.getByRole('img', { name: 'Handtekening van Joris van Rijn' });
  await signature.scrollIntoViewIfNeeded();
  await expect(signature).toHaveAttribute('data-written', '');
  await expect.poll(() => opacity(signature.locator('path').last()), { timeout: 12_000 }).toBe(1);

  await scrollTo(page, 1e6, 500);
  const footer = page.locator('footer');
  await footer.getByRole('button', { name: 'BEELDEN' }).click();
  await expect(footer.getByRole('status')).toContainText('Ben van Meerendonk');
  await footer.getByRole('button', { name: 'PRIVACY' }).click();
  await expect(footer.getByRole('status')).toHaveText('De privacyverklaring volgt voordat de website online gaat.');
  await footer.getByRole('link', { name: 'TERUG NAAR BOVEN' }).click();
  await page.waitForTimeout(1300);
  expect(await page.evaluate(() => window.scrollY)).toBeLessThan(2);
});
