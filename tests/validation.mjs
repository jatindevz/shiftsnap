import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
const b = await chromium.launch({
  executablePath: process.env.BROWSER_BIN || undefined,
  args: ['--disable-gpu'],
});
const p = await b.newPage({
  viewport: { width: 320, height: 720 },
  isMobile: true,
  hasTouch: true,
  timezoneId: 'Asia/Kolkata',
});
const errors = [];
p.on('pageerror', (e) => errors.push(e));
p.setDefaultTimeout(8500);
const see = (s) => p.getByText(s, { exact: true }).first().waitFor();
const tap = (s) => p.getByText(s, { exact: true }).first().click();
const nav = (name) => p.getByRole('button', { name, exact: true }).first().click();
const fill = (s, v) => p.getByLabel(s, { exact: true }).first().fill(v);
const checkLayout = async () =>
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
try {
  await p.goto('http://127.0.0.1:18746');
  await see('Add manually');
  await checkLayout();
  await tap('Add manually');
  await tap('Night');
  await fill('Start · 24h', '25:70');
  await see('Enter valid 24-hour times with different start and end times.');
  assert.ok(await p.getByRole('button', { name: 'Save shift' }).isDisabled());
  await fill('Start · 24h', '00:30');
  await fill('End · 24h', '08:30');
  await fill('Booked cab · optional', '06:30');
  await see('The booked cab arrives too late. Recheck the pickup.');
  await fill('Note', 'Midnight cover');
  await checkLayout();
  await tap('Save shift');
  await p
    .getByText(/Your saved pickup at .*06:30 is too late/)
    .first()
    .waitFor();
  await nav('Scan roster');
  await fill('Paste a table or your shift codes', 'M OFF');
  await tap('Review pasted roster');
  await see('I checked the row, dates and shift times.');
  assert.match(await p.locator('body').innerText(), /Leave .+23:00 → .+04:30/);
  await nav('Confirm roster review');
  await tap('Save 2 changes');
  await see('Midnight cover');
  await checkLayout();
  await nav('More');
  await tap('Change history');
  await tap('Undo this edit');
  await nav('Back');
  await nav('Home');
  await see('Midnight cover');
  await nav('More');
  await tap('Backup & restore');
  const waiting = p.waitForEvent('filechooser');
  await tap('Restore from file');
  await (
    await waiting
  ).setFiles({ name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
  await see('This file is not a valid ShiftSnap backup.');
  if (process.env.TEST_DOCKER) {
    await tap('Local Docker sync');
    await fill('Email', 'qa-' + randomUUID() + '@example.com');
    await fill('Password', randomUUID());
    await tap('Create local account');
    await tap('Back up to computer');
    await see('Backup saved on your computer');
    await tap('Restore from computer');
    await see('Confirm restore');
    await tap('Cancel');
    await tap('Sign out');
    await see('Sign in');
  }
  await nav('Back');
  await nav('Home');
  await see('Midnight cover');
  await checkLayout();
  assert.deepEqual(errors, []);
  console.log(
    'Validation, midnight revisions, notes, undo, layout, malformed backup and optional local server UI passed',
  );
} catch (e) {
  console.log((await p.locator('body').innerText()).slice(-850));
  await p.screenshot({ path: 'test-results/validation.png' });
  throw e;
} finally {
  await b.close();
}
