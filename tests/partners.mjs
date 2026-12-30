import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const browser = await chromium.launch({
  executablePath: process.env.BROWSER_BIN || undefined,
  args: ['--disable-gpu', '--disable-dev-shm-usage'],
});
async function user(row) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  page.setDefaultTimeout(12000);
  const tap = (s) => page.getByText(s, { exact: true }).first().click();
  const seen = (s) => page.getByText(s, { exact: true }).first().waitFor();
  const fill = (s, v) => page.getByLabel(s, { exact: true }).first().fill(v);
  await page.goto('http://127.0.0.1:18746');
  await tap('Try a sample roster');
  await tap(row);
  await page.getByRole('button', { name: 'Confirm roster review' }).click();
  await tap('Save 7 changes');
  await seen('Today');
  await tap('More');
  await tap('Time together');
  await tap('Local Docker sync');
  await fill('Email', 'pair-' + randomUUID() + '@example.com');
  await fill('Password', randomUUID());
  await tap('Create local account');
  await seen('Copy my ID');
  const id = (await page.locator('body').innerText()).match(/ · ([0-9a-f-]{36})/i)?.[1];
  assert.ok(id);
  return { id, tap, seen, link: (partner) => fill('Partner ID', partner.id) };
}
try {
  const a = await user('Asha');
  const b = await user('Dev');
  assert.notEqual(a.id, b.id);
  await a.link(b);
  await b.link(a);
  await a.tap('Send availability');
  await a.seen('Availability shared');
  await b.tap('Refresh partner month');
  await b.seen('Free with Partner');
  await a.tap('Stop sharing');
  await a.seen('Sharing stopped');
  await b.tap('Refresh partner month');
  await b.seen('No saved data found for this ID.');
  await a.tap('Sign out');
  await b.tap('Sign out');
  console.log('Two separate clients shared a month and verified revocation via local Docker.');
} finally {
  await browser.close();
}
