const { chromium } = require('playwright');
const path = require('path');
const OUT = process.argv[2];
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  p.on('console', m => { if (m.type() === 'error' && !/fonts\.g|ERR_|net::/.test(m.text())) errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForSelector('.card-set');
  console.log('sets', await p.locator('.card-set').count());
  await p.screenshot({ path: OUT + '/home.png' });
  // practice flow: answer first 5 correctly via data, then one wrong
  await p.click('[data-set="c1"]');
  await p.waitForSelector('.qcard');
  let correctN = 0;
  for (let i = 0; i < 20; i++) {
    const idx = await p.evaluate(() => { const S = window.__bq.S; const q = S.qs[S.idx]; return q.opts.findIndex(o => o.ok); });
    const wrong = (i === 3);
    const click = wrong ? (idx + 1) % 4 : idx;
    await p.locator('.opt').nth(click).click();
    if (!wrong) correctN++;
    if (i === 0 || i === 3) { await p.waitForTimeout(250); await p.screenshot({ path: OUT + '/practice' + i + '.png' }); }
    await p.waitForSelector('.explain');
    await p.click('#next');
    await p.waitForTimeout(60);
  }
  await p.waitForSelector('.score-card');
  await p.waitForTimeout(1600);
  console.log('score text', await p.locator('#sc').innerText(), 'expected', (correctN / 20 * 10).toFixed(1));
  await p.screenshot({ path: OUT + '/result.png', fullPage: true });
  // wrong list should have 1
  console.log('wrong review items', await p.locator('.rv').count());
  await p.click('#home');
  await p.waitForSelector('.card-set');
  console.log('best badge', await p.locator('[data-set="c1"] .badge-best').innerText());
  // exam flow with keyboard
  await p.click('[data-mode="exam"]');
  await p.click('[data-set="m1"]');
  await p.waitForSelector('#tm');
  await p.keyboard.press('2'); await p.keyboard.press('Enter');
  await p.keyboard.press('a'); await p.keyboard.press('ArrowLeft');
  await p.waitForTimeout(200);
  await p.screenshot({ path: OUT + '/exam.png' });
  await p.click('#submit'); await p.click('#dYes');
  await p.waitForSelector('.score-card');
  console.log('exam kpi', (await p.locator('.kpi').first().innerText()).replace(/\n/g, ' '));
  // mobile dark
  const m = await b.newContext({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 2, isMobile: true, colorScheme: 'dark' });
  const q = await m.newPage();
  q.on('pageerror', e => errs.push('PAGEERR(m) ' + e.message));
  await q.goto('file://' + path.resolve(__dirname, '../index.html'));
  await q.waitForSelector('.card-set');
  await q.screenshot({ path: OUT + '/m-home.png' });
  await q.click('[data-set="t4.2"]');
  await q.waitForSelector('.qcard');
  const idx = await q.evaluate(() => window.__bq.S.qs[0].opts.findIndex(o => o.ok));
  await q.locator('.opt').nth((idx + 1) % 4).click();
  await q.waitForTimeout(700);
  await q.screenshot({ path: OUT + '/m-quiz.png', fullPage: true });
  const ov = await q.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  console.log('mobile h-overflow', ov);
  console.log('errors', JSON.stringify(errs));
  await b.close();
})();
