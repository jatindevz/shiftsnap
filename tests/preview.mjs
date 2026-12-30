import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { strict as assert } from 'node:assert';

mkdirSync('artifacts', { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_BIN || undefined,
  args: ['--disable-gpu'],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    timezoneId: 'Asia/Kolkata',
    isMobile: true,
    hasTouch: true,
  });
  page.setDefaultTimeout(10000);
  await page.clock.setFixedTime(new Date('2027-01-11T15:30:00+05:30'));
  await page.goto('http://127.0.0.1:18746');
  const click = (s) => page.getByText(s, { exact: true }).first().click();
  const button = (name) => page.getByRole('button', { name, exact: true }).first().click();
  const fill = (s, v) => page.getByLabel(s, { exact: true }).first().fill(v);
  await button('Scan roster');
  const roster = 'M M OFF D D E E N OFF OFF N N OFF M M E OFF M D OFF E E N OFF OFF M M D D OFF E';
  assert.equal(roster.split(' ').length, 31);
  await fill('Paste a table or your shift codes', roster);
  await click('Review pasted roster');
  await fill('First column date · YYYY-MM-DD', '2027-01-01');
  await button('Confirm roster review');
  await click('Save 31 changes');
  await click('Today');
  await button('Pay');
  await click('Edit rates');
  await fill('Monthly base · ₹', '32000');
  await fill('Night allowance · ₹ per shift', '450');
  await fill('Weekend bonus · ₹ per shift', '500');
  await click('Save pay settings');
  await page.getByText('Saved', { exact: true }).first().waitFor({ state: 'hidden' });
  const screens = [];
  for (const tab of ['Home', 'Calendar', 'Pay']) {
    await button(tab);
    await page.waitForTimeout(300);
    const screen = await page.screenshot();
    screens.push(
      '<img width="390" height="844" src="data:image/png;base64,' + screen.toString('base64') + '"/>',
    );
  }
  const sheet = await browser.newPage({ viewport: { width: 1338, height: 962 } });
  await sheet.setContent(
    '<style>body{margin:0;background:linear-gradient(136deg,#e0e2ff,#f6f5ff 52%,#e4dfff);display:flex;align-items:center;justify-content:center;gap:32px;height:100vh}img{border:5px solid #1e1d32;border-radius:40px;box-shadow:0 17px 32px #2b275a33}</style>' +
      screens.join(''),
  );
  await sheet.screenshot({ path: 'artifacts/ShiftSnap-preview.png' });
  console.log('Full month saved and captured from the web build.');
} finally {
  await browser.close();
}
