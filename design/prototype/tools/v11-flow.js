// node design/prototype/tools/v11-flow.js http://localhost:3000/
// Run against the generated site. Expose only the camera and robot hooks used by mktest7.py.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const url = process.argv[2] || 'http://localhost:3000/';
const slugs = require('../../../src/content/lab-cases.json');
async function check(browser, width, height, reduced = false, interrupt = false) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route(url, async route => {
    const response = await route.fetch();
    const body = (await response.text())
      .replace('const DRIVE_API = {', 'const DRIVE_API = window.__drive = {')
      .replace('const deskBots = {', 'const deskBots = window.__bots = {')
      .replace('const Tour = {', 'const Tour = window.__tour = {')
      .replace('const cc = new CameraControls(camera);', 'const cc = window.__cc = new CameraControls(camera);');
    await route.fulfill({ response, body });
  });
  const at = async (selector, offset = 0) => {
    await page.evaluate(([selector, offset]) => {
      const top = document.querySelector(selector).getBoundingClientRect().top + scrollY;
      scrollTo({ top: top + offset * innerHeight, behavior: 'instant' });
    }, [selector, offset]);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  };
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    // A click or key press must not stop the opening; a real scroll does (checked below).
    if (interrupt) { await page.mouse.click(5, height / 2); await page.keyboard.press('Shift'); }
    assert.equal(await page.locator('section').first().getAttribute('id'), 'intro');
    assert.equal(await page.locator('#experience, #achievements, #papers').count(), 0);
    assert.deepEqual(await page.locator('.tnav a').evaluateAll(as => as.map(a => a.getAttribute('href'))),
      ['#lab', '/about#internships', '/about#achievements', '/about#papers']);
    await page.waitForSelector('body.lab-ready', { timeout: 90000 });
    if (interrupt) {
      await page.mouse.move(width / 2, height / 2);
      await page.mouse.wheel(0, 120);
      await page.waitForTimeout(600);
      const y = await page.evaluate(() => scrollY);
      await page.waitForTimeout(5600);
      assert(await page.evaluate(y => !document.body.classList.contains('playing') && scrollY === y, y));
      await at('#top');
    } else if (reduced) {
      await page.waitForTimeout(6200);
      assert.equal(await page.evaluate(() => scrollY), 0);
      await at('#top');
    } else {
      await page.waitForFunction(() => Math.abs(document.querySelector('#top').getBoundingClientRect().top) < 1);
      assert.equal(await page.locator('#profile #introPhoto').count(), 1);
    }
    const phone = await page.evaluate(() => matchMedia('(max-width: 860px), (max-height: 500px) and (orientation: landscape)').matches);
    assert.deepEqual(await page.locator('.stats strong').evaluateAll(ns => ns.map(n => +n.dataset.n)), phone ? [10, 4, 6] : [10, 4, 6, 3]);
    for (const selector of ['.learn', '.know-more']) assert.equal(await page.getAttribute(selector, 'href'), '/about');
    assert.deepEqual(await page.locator('.drive').evaluate(a => [a.pathname, a.target, a.rel]), ['/drive', '_blank', 'noopener']);
    assert.equal(await page.locator('.bento .ph').count(), slugs.length);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    assert.equal(await page.locator('#phone-proof').isVisible(), phone);
    if (phone) {
      assert.equal(await page.locator('.stats a').last().getAttribute('aria-label'), '6 wins');
      assert.equal(await page.locator('.phone-employers img').count(), 4);
      assert(await page.locator('.phone-identity').isVisible());
      assert.equal(await page.locator('#bento .bot-view').count(), 1);
      await at('#lab', -0.5);
      const flying = await page.locator('#bento .ph').evaluateAll(pics =>
        pics.filter(pic => pic.style.transform.includes('scale')).map(pic => pic.closest('.cell').dataset.id));
      if (reduced) assert.deepEqual(flying, []);
      else assert(flying.includes('p10') && flying.length > 1);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await at('#top');
      assert(await page.locator('#bento .ph').evaluateAll(pics => pics.every(pic => !pic.style.transform && !pic.style.opacity)));
      await at('#phone-proof');
      assert.equal(await page.locator('#lab + #phone-proof + #contact').count(), 1);
      assert.equal(await page.locator('#phone-proof .job').count(), 4);
      assert.equal(await page.locator('#phone-proof a[href^="/achievements/"]').count(), 5);
      assert(await page.locator('#phone-proof .chip b').evaluateAll(labels =>
        labels.every(label => getComputedStyle(label).whiteSpace === 'nowrap')));
      assert(await page.evaluate(() => !document.body.classList.contains('in-lab')));
    } else if (!reduced) {
      assert(await page.evaluate(() => document.querySelector('.logos').getBoundingClientRect().right <= document.querySelector('.stats').getBoundingClientRect().left));
      await at('#lab', -0.5);
      assert.equal(await page.locator('.bento .ph').evaluateAll(pics => pics.filter(p => p.style.transform.includes('scale')).length), 10);
      await at('#top');
      assert.equal(await page.locator('.bento .ph').evaluateAll(pics => pics.filter(p => p.style.transform).length), 0);
      await at('#intro');
      assert(await page.evaluate(() => !document.body.classList.contains('playing') && document.querySelector('#introPhoto').getBoundingClientRect().top > 0));
      await at('#lab', -0.18);
      await at('#lab');
      await page.waitForFunction(() => window.__tour.state === 'playing');
      await page.keyboard.press('Shift');
      assert.equal(await page.evaluate(() => window.__tour.state), 'paused');
    }
    if (width === 1440) {
      // At progress zero a floor bot must be clickable without entering first.
      await at('#lab');
      await page.waitForFunction(() => window.__p < 0.01 && window.__bots?.roamers.length);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const pt = await page.evaluate(() => {
        const o = window.__bots.roamers[0].mount;
        o.position.set(0, 0, 0.6);
        o.rotation.y = Math.PI;
        const v = o.position.clone().setY(0.12).project(window.__cc.camera);
        return [(v.x + 1) * innerWidth / 2, (1 - v.y) * innerHeight / 2];
      });
      await page.mouse.click(...pt);
      await page.waitForFunction(() => window.__drive.craft === 'deskbot');
      assert(await page.locator('#terrainLink').isHidden());
      await page.keyboard.down('w');
      await page.waitForFunction(() => window.__drive.object.position.distanceTo(window.__drive.home) > 0.1);
      await page.keyboard.up('w');
      await page.keyboard.down('d');
      await page.waitForSelector('#terrainLink', { timeout: 8000 });
      await page.keyboard.up('d');
      assert.deepEqual(await page.locator('#terrainLink').evaluate(a => [a.pathname, a.target, a.rel]), ['/drive', '_blank', 'noopener']);
      await page.keyboard.press('Escape');
      assert(await page.locator('#terrainLink').isHidden());
      await page.keyboard.press('Escape');
    }
    await at('#contact');
    await page.waitForSelector('#contact .card.in');
    const about = page.locator('#contact').getByRole('link', { name: phone ? 'Learn more about me' : 'Know more about me' });
    assert(await about.isVisible());
    assert.equal(await about.getAttribute('target'), null);
    assert(await page.locator('#lab .card').isHidden());
    assert.deepEqual(errors, []);
    console.log('PASS', width, height, { reduced, interrupt });
  } finally {
    await page.close();
  }
}
(async () => {
  const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    await check(browser, 1440, 900);
    await check(browser, 1280, 800, false, true);
    await check(browser, 390, 844);
    await check(browser, 412, 915, true);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
