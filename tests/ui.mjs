import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
mkdirSync('test-results', { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_BIN || undefined,
  headless: true,
  args: ['--disable-gpu', '--disable-background-networking', '--disable-dev-shm-usage'],
});
const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  timezoneId: 'Asia/Kolkata',
});
const page = await ctx.newPage();
page.setDefaultTimeout(7000);
const errors = [];
page.on('pageerror', (e) => {
  console.log(String(e).slice(0, 500));
  errors.push(e);
});
page.on('console', (m) => {
  if (m.type() === 'error') console.log(m.text().slice(0, 300));
});
const txt = (s) => page.getByText(s, { exact: true }).first();
const tap = (s) => txt(s).click();
const btn = (s) => page.getByRole('button', { name: s, exact: true }).first().click();
const field = (s, v) => page.getByLabel(s, { exact: true }).first().fill(v);
const wait = (s) => txt(s).waitFor();
async function shot(s) {
  await page.waitForTimeout(220);
  await page.screenshot({ path: 'test-results/' + s + '.png' });
}
async function file(path, title = 'Choose file') {
  const selected = page.waitForEvent('filechooser');
  await tap(title);
  await (await selected).setFiles(path);
}
try {
  await page.goto('http://127.0.0.1:18746');
  await wait('ShiftSnap');
  await shot('home');
  await tap('Try a sample roster');
  await tap('Asha');
  await shot('review');
  await btn('Confirm roster review');
  await tap('Save 7 changes');
  await wait('Today');
  await shot('calendar');
  await btn('Home');
  await shot('planned');
  await tap('Edit shift');
  await tap('Morning');
  await field('Travel · min', '45');
  await field('Booked cab · optional', '05:55');
  await shot('edit');
  await tap('Save shift');
  await page.reload();
  await wait('ShiftSnap');
  assert.ok(await txt('Edit shift').isVisible());
  await btn('Pay');
  await tap('Edit rates');
  await field('Monthly base · ₹', '23000');
  await tap('Save pay settings');
  await shot('pay');
  assert.match(await page.locator('body').innerText(), /23,000/);
  await btn('More');
  await tap('Change history');
  await tap('Undo this edit');
  await btn('Back');
  await tap('Backup & restore');
  const saveFile = page.waitForEvent('download');
  await tap('Export backup');
  await (await saveFile).saveAs('test-results/backup.json');
  await file('test-results/backup.json', 'Restore from file');
  await tap('Confirm restore');
  await btn('Scan roster');
  await file('samples/roster.xlsx');
  await tap('Dev');
  await btn('Confirm roster review');
  await tap('Save 7 changes');
  await btn('Scan roster');
  await file('samples/roster.csv');
  await wait('Mira');
  await btn('Back');
  await btn('Scan roster');
  await field('Paste a table or your shift codes', 'M ZZ N OFF');
  await tap('Review pasted roster');
  await wait('Choose a shift or skip');
  await btn('Back');
  await btn('More');
  await tap('Shift templates');
  await tap('New template');
  await field('Roster code', 'NW');
  await field('Name', 'New work');
  await tap('Save template');
  await wait('NW · New work');
  await btn('Back');
  await tap('Time together');
  const share = page.waitForEvent('download');
  await tap('Share my availability');
  await (await share).saveAs('test-results/availability.json');
  await file('test-results/availability.json', 'Load partner schedule');
  await wait('Free with Partner');
  await shot('together');
  assert.equal(errors.length, 0);
  console.log('UI workflows passed');
} catch (e) {
  console.log((await page.locator('body').innerText()).slice(-520));
  await shot('error');
  throw e;
} finally {
  await browser.close();
}
