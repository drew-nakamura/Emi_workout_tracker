// Uses the real app in a phone-sized browser. SHOTS=folder also saves screenshots.
const { chromium, devices } = require('playwright'), assert = require('assert'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../public');
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', jpg: 'image/jpeg', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
let release = ''; // changing this makes the server offer a new version
const server = http.createServer((q, r) => {
  const f = path.join(root, q.url === '/' ? 'index.html' : path.normalize(q.url.split('?')[0]));
  if (!fs.existsSync(f)) return r.writeHead(404).end();
  r.writeHead(200, { 'content-type': types[f.split('.').pop()] }).end(f.endsWith('sw.js') ? fs.readFileSync(f, 'utf8') + release : fs.readFileSync(f));
});
(async () => {
  await new Promise(r => server.listen(0, r));
  const b = await chromium.launch(), errors = [];
  try {
    const { defaultBrowserType, ...phone } = devices['iPhone 13'];
    const c = await b.newContext(phone), p = await c.newPage();
    p.on('pageerror', e => errors.push(e.message));
    p.on('console', m => m.type() === 'error' && errors.push(m.text()));
    p.setDefaultTimeout(8000);
    const shot = async n => process.env.SHOTS && p.screenshot({ path: `${process.env.SHOTS}/${n}.png` });
    const btn = n => p.getByRole('button', { name: n, exact: true });
    const at = i => p.waitForFunction(i => { const g = document.querySelector('.pager'), c = g.children; return Math.abs(g.scrollLeft - i * (c[1].offsetLeft - c[0].offsetLeft)) < 25 && !c[i].inert; }, i);
    const tick = async i => { await at(i); await p.locator('article').nth(i).locator('.main').click(); };
    await p.goto(`http://localhost:${server.address().port}/`);
    assert.equal(await p.locator('.cal li').count(), 14);
    assert.doesNotMatch(await p.innerText('body'), /(Upper|Lower) [AB]|Push|Pull/); // plan jargon stays out of her app
    await shot('1-home');
    await p.locator('.pick').first().click();
    await at(0); await shot('2-warmup');
    await tick(0); await at(1); await shot('3-exercise');
    await p.getByRole('button', { name: 'Swap to Dumbbell goblet squat' }).click();
    await p.locator('article').nth(1).getByRole('heading', { name: 'Dumbbell goblet squat' }).waitFor();
    await p.fill('#w-1', '1.2.3'); await tick(1); await p.getByText('That weight does not look right').waitFor(); await p.fill('#w-1', '25');
    await tick(1); await at(2);
    await p.locator('.pager').evaluate(g => { g.scrollLeft += g.clientWidth; }); await at(3); // a swipe
    await p.reload(); await at(3); // closing the app keeps the place
    assert.equal(await p.locator('.preview .ok').count(), 2);
    await btn('Home').click(); await p.getByText('2 of 7 done').waitFor();
    await p.locator('.pick').first().click(); await at(3);
    for (let i = 3; i < 7; i++) await tick(i);
    await at(7); await p.getByText('Still open: Romanian deadlift.').waitFor(); await shot('4-finish');
    await btn('Finish workout').click(); await p.getByText('1 step is still open').waitFor(); await btn('Cancel').click();
    await p.locator('.preview li button').nth(2).click(); await tick(2);
    await at(7); await p.getByText('All done!').waitFor();
    await btn('Finish workout').click();
    await p.getByText('Nice work, Emi').waitFor();
    assert.equal(await p.locator('.cal .done.now').count(), 1);
    assert.equal(await p.locator('.pick.hot').count(), 0); // no workout is pushed over another
    await btn('History').click(); await p.locator('summary').click();
    await p.getByText('Dumbbell goblet squat 25 lb').waitFor(); await shot('5-history');
    // Next time the swap remembers 25, and the machine has nothing yet.
    await btn('Home').click(); await p.locator('.pick').first().click(); await p.locator('.preview li button').nth(1).click(); await at(1);
    assert.equal(await p.inputValue('#w-1'), '');
    await p.getByRole('button', { name: 'Swap to Dumbbell goblet squat' }).click();
    assert.equal(await p.inputValue('#w-1'), '25'); assert.match(await p.locator('.weights').first().innerText(), /Last time\s+25\s+lb/);
    await shot('5b-weights');
    await p.fill('#w-1', '30'); await btn('Home').click(); await p.locator('.pick').first().click(); await at(1);
    assert.equal(await p.inputValue('#w-1'), '30'); // typed weights survive going Home
    await p.locator('.bar').getByText('Finish').click(); await btn('Cancel').click(); await p.waitForTimeout(100); await p.evaluate(() => document.querySelector('[data-do=discard]').click()); await p.locator('dialog .yes').click(); await btn('History').click(); await p.locator('details.past').first().waitFor();
    const [dl] = await Promise.all([p.waitForEvent('download'), btn('Save a backup').click()]);
    const backup = await dl.path();
    await btn('Delete workout').click(); await p.locator('dialog .yes').click();
    await p.getByText('Finished workouts will show up here').waitFor();
    await p.setInputFiles('#restore', backup); await p.locator('dialog .yes').click();
    await p.getByText('Backup restored').waitFor();
    await btn('Home').click();
    // Finishing early asks first, even with nothing checked.
    await p.locator('.pick').nth(1).click(); await btn('Finish').click();
    await p.getByText('Nothing is checked off yet').waitFor(); await shot('4b-early');
    await btn('Finish anyway').click(); await btn('History').click();
    await p.getByText('0 of 7 done').waitFor(); await btn('Home').click();
    // Nothing may be cut off, on a small phone or a usual one.
    for (const size of [{ width: 375, height: 647 }, { width: 390, height: 763 }]) {
      await p.setViewportSize(size);
      for (let n = 0; n < 4; n++) {
        await p.locator('.pick').nth(n).click();
        const bad = await p.evaluate(() => [...document.querySelectorAll('article')].filter(x => x.scrollWidth > x.clientWidth || x.querySelector('.main').getBoundingClientRect().bottom > innerHeight || x.querySelector('.what').clientHeight < 90 || [...x.querySelectorAll('.stats')].some(s => s.scrollWidth > s.clientWidth)).map(x => x.innerText));
        assert.deepEqual(bad, []);
        const cramped = await p.evaluate(() => [...document.querySelectorAll('.preview li button, .what:has(.pics)')].filter(x => x.scrollHeight > x.clientHeight + 1 || x.scrollWidth > x.clientWidth || (x.tagName === 'BUTTON' && x.offsetWidth !== x.offsetHeight)).map(x => x.innerText));
        assert.deepEqual(cramped, []);
        for (const b of await p.locator('[data-do=swap]').all()) await b.evaluate(x => x.click()); // longest names
        const long = await p.evaluate(() => [...document.querySelectorAll('.preview li button')].filter(x => x.scrollHeight > x.clientHeight + 1 || x.scrollWidth > x.clientWidth).map(x => x.innerText));
        assert.deepEqual(long, []);
        if (n === 2) { await p.locator('.preview li button').nth(4).click(); await at(4); await shot(`6-glutes-${size.width}`); }
        if (n === 3) { await p.locator('.preview li button').nth(6).click(); await at(6); await p.waitForFunction(() => { const r = document.querySelector('.preview [aria-current]').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; }); await shot(`6-pull-${size.width}`); }
        await btn('Home').click();
      }
    }
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'sideways scroll');
    // Her own workout: needs a title, survives leaving, then shows in history and on the calendar.
    await p.locator('.pick.own').click(); await btn('Save workout').click(); await p.getByText('Give it a title first').waitFor();
    await p.fill('#own-note', '45 min StairMaster\n20 min <b>bike</b>'); await p.reload(); await p.getByText('Finish writing it down').click();
    assert.match(await p.inputValue('#own-note'), /45 min/); await p.fill('#own-title', 'Stairmaster & Bike'); await shot('1b-own');
    await btn('Save workout').click(); await btn('History').click(); await p.locator('summary').filter({ hasText: 'Stairmaster & Bike' }).click();
    await p.getByText('20 min <b>bike</b>').waitFor(); await shot('5c-own-history'); await btn('Home').click();
    // Every workout's name fits inside its calendar day, also on a small phone.
    await p.setViewportSize({ width: 375, height: 647 });
    await p.evaluate(() => {
      const s = JSON.parse(localStorage['emi-workouts']), now = new Date();
      const day = n => new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay() - 7 + n, 12).toISOString();
      s.workouts.push(...['lower-a', 'upper-a', 'lower-b', 'upper-b', 'lower-b', null].map((plan, i) => ({ id: 't' + i, plan, name: 'Test', start: day(Math.min(i + 1, 5)), steps: [], total: 7 })));
      ['Stairmaster & Bike', 'Hike', 'Supercalifragilisticexpialidocious run'].forEach((name, i) => s.workouts.push({ id: 'c' + i, plan: null, name, start: day([0, 6, 7][i]), steps: [], total: 0, custom: true, note: '' }));
      localStorage['emi-workouts'] = JSON.stringify(s);
    });
    await p.reload();
    await p.locator('.cal').getByText('Quads').first().waitFor(); await shot('7-calendar');
    assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('.cal li')].filter(x => x.scrollWidth > x.clientWidth || x.scrollHeight > x.clientHeight).map(x => x.innerText)), []);
    // Adding to an earlier day, from Home: one of the four workouts.
    await p.locator('.cal button').nth(1).click(); await p.locator('#day').getByText('See details').waitFor(); await shot('8a-day');
    await btn('Add workout').click(); await shot('8b-choose'); await p.locator('#day .pick').first().click();
    await p.getByText('Uncheck anything you skipped').waitFor(); await p.locator('.tick').nth(6).click();
    await p.locator('.log input').first().fill('1.2.3'); await btn('Save workout').click(); await p.getByText('That weight does not look right').waitFor();
    await p.locator('.log input').first().fill('70'); await p.getByRole('button', { name: /^Swap to/ }).nth(1).click(); assert.equal(await p.locator('.log input').first().inputValue(), '70');
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false); await shot('8c-log');
    await btn('Save workout').click(); await p.locator('.hero').waitFor(); assert.equal(await p.locator('.cal li').nth(1).locator('sup').innerText(), '+1');
    // From the Calendar tab: months, no future days, and something else on a day last month.
    await btn('Calendar').click(); await shot('8d-calendar');
    const seen = await p.evaluate(() => { const n = new Date(), t = document.querySelector('.now').getBoundingClientRect(); return { months: document.querySelectorAll('.months section').length, view: t.top >= 0 && t.bottom < innerHeight - 60, future: [...document.querySelectorAll('.later button')].every(x => x.disabled), wide: document.documentElement.scrollWidth > innerWidth, cut: [...document.querySelectorAll('.cal button')].filter(x => x.scrollWidth > x.clientWidth || x.scrollHeight > x.clientHeight).map(x => x.innerText) }; });
    assert.deepEqual(seen, { months: 24, view: true, future: true, wide: false, cut: [] });
    const key = await p.evaluate(() => { const n = new Date(), d = new Date(n.getFullYear(), n.getMonth() - 1, 9); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-09`; });
    await p.locator(`[data-day="${key}"]`).click(); await p.getByText('No workout on this day').waitFor(); await btn('Add workout').click(); await btn('Something Else').click();
    await p.fill('#own-title', 'Beach Walk'); await p.reload(); await p.getByText('Finish writing it down').click(); await p.locator('.when').waitFor(); // the day survives too
    await btn('Save workout').click(); await btn('Calendar').click(); await p.locator(`[data-day="${key}"]`).getByText('Beach').waitFor();
    await p.locator(`[data-day="${key}"]`).click(); await p.getByText('See details').click(); await p.locator('.past[open]').getByText('Beach Walk').waitFor(); await btn('Home').click();
    await p.evaluate(() => navigator.serviceWorker.ready);
    await p.waitForFunction(() => navigator.serviceWorker.controller);
    assert.ok(await p.evaluate(() => document.fonts.check('16px "Garamond App"')), 'font');
    // A new version waits while she is in a workout, then shows itself on the home screen.
    const check = () => p.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.update()));
    const swapped = () => p.evaluate(() => { window.old = true; navigator.serviceWorker.addEventListener('controllerchange', () => { window.swapped = true; }); });
    await p.locator('.pick').first().click(); await p.locator('article .main').first().click(); await swapped();
    release = '// 2'; await check(); await p.waitForFunction(() => window.swapped); await p.waitForTimeout(300);
    assert.ok(await p.evaluate(() => window.old), 'reloaded in the middle of a workout');
    await btn('Home').click(); await p.getByText('1 of 7 done').first().waitFor(); assert.ok(await p.evaluate(() => window.old));
    await p.locator('.pick').first().click(); await btn('Finish').click(); await btn('Finish anyway').click();
    await p.waitForFunction(() => !window.old); await p.getByText('Nice work, Emi').waitFor();
    server.closeAllConnections(); await new Promise(r => server.close(r));
    await p.reload(); await p.getByText('Nice work, Emi').waitFor(); await p.waitForTimeout(300);
    await p.emulateMedia({ colorScheme: 'dark' }); await shot('5-dark-offline');
    assert.deepEqual(errors, []);
    console.log('Smoke test passed, including offline');
  } finally { await b.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
