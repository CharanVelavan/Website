// node v9.js <page.html> <suite> [--viewport WxH] [--touch]: the v9 step 1 checks (design/plan/v9-step1-plan.md).
// Prints PASS name / FAIL name: why, and exits 1 on any FAIL.
const { chromium } = require('playwright'); const path = require('path');
const args = process.argv.slice(2), file = args[0], suite = args[1];
const vpArg = (args[args.indexOf('--viewport') + 1] || '').match(/^(\d+)x(\d+)$/);
const TOUCH = args.includes('--touch'), VP = vpArg && args.includes('--viewport') ? { width: +vpArg[1], height: +vpArg[2] } : null;
const results = [];
const ok = (name, cond, why) => { results.push(!!cond); console.log(cond ? `PASS ${name}` : `FAIL ${name}: ${why}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function open(b, { viewport = VP || { width: 1440, height: 900 }, touch = TOUCH, init } = {}) {
  const c = await b.newContext({ viewport, isMobile: touch, hasTouch: touch });
  if (init) await c.addInitScript(init);
  const p = await c.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message));
  await p.goto('file://' + path.resolve(file), { waitUntil: 'load' });
  await p.waitForFunction(() => document.body.classList.contains('lab-ready'), null, { timeout: 120000 });
  await sleep(800); return p;
}
// the page lined up with tour stop k (0 = the overview)
const toStop = (p, k) => p.evaluate((k) => { const el = document.getElementById('stops').children[k]; scrollTo({ top: el.getBoundingClientRect().top + scrollY + el.offsetHeight / 2 - innerHeight / 2, behavior: 'instant' }); }, k);
const stopNow = (p) => p.evaluate(() => Math.round((window.__p || 0) - 1));
const stopCount = (p) => p.evaluate(() => document.getElementById('stops').children.length);
const tourBtn = '[data-bar="tour"]';
const btnText = (p, sel) => p.$eval(sel, (b) => b.textContent.trim());
// a drag on the canvas from its centre
async function drag(p, dx, dy, steps = 8) {
  const v = p.viewportSize(), x = v.width / 2, y = v.height / 2;
  await p.mouse.move(x, y); await p.mouse.down();
  for (let i = 1; i <= steps; i++) await p.mouse.move(x + dx * i / steps, y + dy * i / steps);
  await p.mouse.up();
}

const SUITES = {
  async tour(b) {
    let p = await open(b);
    // the bar shows only inside the lab: enter it a little before the overview stop (page position about 0.8)
    await toStop(p, 0); await p.evaluate(() => scrollBy({ top: -document.getElementById('stops').children[0].offsetHeight * 0.22, behavior: 'instant' })); await sleep(1500);
    const entry = await p.evaluate(() => window.__p);
    await p.click(tourBtn); await sleep(3000);
    ok('tour from the lab entry starts at stop 0', await stopNow(p) === 0, `entered at ${entry.toFixed(2)}, now stop ${await stopNow(p)}`);
    await p.close();

    p = await open(b); const n = await stopCount(p);
    await toStop(p, n - 1); await sleep(2500);
    await p.click(tourBtn); await sleep(3000);
    ok('tour at the last stop restarts', await stopNow(p) === 0, `stop ${await stopNow(p)} of ${n}`);
    await p.close();

    p = await open(b); await toStop(p, 2); await sleep(2500);
    const start = await stopNow(p); await drag(p, 80, 0); await sleep(500);
    await p.click(tourBtn); await sleep(9000);
    ok('tour while exploring advances', await stopNow(p) > start && !(await p.evaluate(() => window.__ex.on)), `stop ${start} → ${await stopNow(p)}, exploring ${await p.evaluate(() => window.__ex.on)}`);
    await p.close();

    p = await open(b); await toStop(p, 0); await sleep(2500);
    await p.click(tourBtn); await sleep(12000);
    ok('tour plays on its own', await stopNow(p) >= 2, `stop ${await stopNow(p)}`);
    const v = p.viewportSize(); await p.mouse.move(v.width / 2, v.height / 2); await p.mouse.wheel(0, 120); await sleep(400);
    const st = await p.evaluate(() => window.__tour && window.__tour.state);
    ok('input pauses', st === 'paused' && /Play/.test(await btnText(p, tourBtn)), `state ${st}, button "${await btnText(p, tourBtn)}"`);
    await p.close();

    p = await open(b); await toStop(p, n - 2); await sleep(2500);
    await p.click(tourBtn); await sleep(12000);
    const st2 = await p.evaluate(() => window.__tour && window.__tour.state);
    ok('tour ends in replay', st2 === 'done' && /Replay/.test(await btnText(p, tourBtn)), `state ${st2}, button "${await btnText(p, tourBtn)}"`);
    await p.close();

    p = await open(b); await toStop(p, 1); await sleep(2500);
    await p.evaluate(() => document.querySelector('#lgrid [data-lp="ne"], [data-lp="ne"]').click()); await sleep(1200);
    const wasOpen = await p.evaluate(() => document.getElementById('lpanel').classList.contains('on'));
    await p.click(tourBtn); await sleep(1000);
    // the clicked overview closes; the tour may already show its own overview for the next stop
    const after = await p.evaluate(() => { const el = document.getElementById('lpanel'); return { on: el.classList.contains('on') && el.dataset.tour !== '1', st: window.__tour && window.__tour.state }; });
    ok('tour with a panel open', wasOpen && !after.on && after.st === 'playing', `panel was ${wasOpen}, clicked panel still open ${after.on}, state ${after.st}`);
    ok('no page errors (tour)', !p.errs.length, p.errs.join(' | '));
    await p.close();
  }
  ,
  async theme(b) {
    const accent = (p) => p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--ac').trim().toUpperCase());
    const bg = (p) => p.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const mode = async (p, m) => { await p.evaluate((m) => { localStorage.setItem('lab-theme', m); }, m); await p.reload({ waitUntil: 'load' }); await p.waitForFunction(() => document.body.classList.contains('lab-ready'), null, { timeout: 120000 }); await sleep(800); };
    let p = await open(b); await toStop(p, 0); await sleep(1500);
    await p.click('#setBtn'); await sleep(400);
    const sheet = await p.evaluate(() => ({ theme: document.querySelector('[aria-labelledby="setTheme"]').hidden, modes: [...document.querySelectorAll('[data-set^="mode:"]')].filter((x) => x.offsetParent).length }));
    ok('one theme', sheet.theme && sheet.modes === 3, JSON.stringify(sheet));
    await p.keyboard.press('Escape');
    await mode(p, 'light'); await toStop(p, 0); await sleep(2500);
    ok('light colors', await bg(p) === 'rgb(255, 255, 255)' && await accent(p) === '#1A4BE0', `${await bg(p)} ${await accent(p)}`);
    // mean brightness of a screenshot of the room's centre (the WebGL buffer itself is cleared after each frame)
    const lum = async () => { const v = p.viewportSize(), buf = await p.screenshot({ clip: { x: v.width / 2 - 100, y: v.height / 2 - 100, width: 200, height: 200 } }); return p.evaluate(async (b64) => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode(); const g = document.createElement('canvas'); g.width = im.width; g.height = im.height; const x = g.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, g.width, g.height).data; let t = 0; for (let k = 0; k < d.length; k += 4) t += d[k] + d[k + 1] + d[k + 2]; return t / (d.length / 4) / 3; }, buf.toString('base64')); };
    const lightLum = await lum();
    await mode(p, 'dark'); await toStop(p, 0); await sleep(2500);
    ok('dark colors', await bg(p) === 'rgb(17, 17, 17)' && await accent(p) === '#6F95FF', `${await bg(p)} ${await accent(p)}`);
    const darkLum = await lum();
    ok('room dims in dark', darkLum < lightLum * 0.75, `light ${lightLum.toFixed(1)}, dark ${darkLum.toFixed(1)}`);
    await mode(p, 'light'); await toStop(p, 0); await sleep(1500);
    const mb = await p.$('#modeBtn');
    if (!mb) ok('mode button', false, 'no #modeBtn');
    else {
      await p.click('#modeBtn'); await sleep(300); const a = await p.evaluate(() => [document.documentElement.dataset.theme, localStorage.getItem('lab-theme')]);
      await p.click('#modeBtn'); await sleep(300); const c = await p.evaluate(() => [document.documentElement.dataset.theme, localStorage.getItem('lab-theme')]);
      ok('mode button', a[0] === 'dark' && a[1] === 'dark' && c[0] === 'light' && c[1] === 'light', `${a} then ${c}`);
    }
    const yellow = await p.evaluate(() => { const bad = new Set(['rgb(246, 224, 22)', 'rgb(244, 217, 108)']); const hits = []; document.querySelectorAll('body *').forEach((e) => { if (!e.offsetParent && getComputedStyle(e).position !== 'fixed') return; const cs = getComputedStyle(e); for (const k of ['color', 'backgroundColor', 'borderTopColor']) if (bad.has(cs[k])) hits.push((e.id || e.className || e.tagName) + ' ' + k); }); return hits.slice(0, 5); });
    ok('no yellow', !yellow.length, yellow.join(', '));
    ok('no page errors (theme)', !p.errs.length, p.errs.join(' | '));
    await p.close();
    p = await open(b, { init: () => { localStorage.setItem('lab-palette', 'bottle'); localStorage.setItem('lab-theme', 'light'); } });
    ok('old palette', !p.errs.length && await bg(p) === 'rgb(255, 255, 255)', `${await bg(p)} ${p.errs.join(' | ')}`);
    await p.close();
  }

};

(async () => {
  if (!SUITES[suite]) { console.log('suites: ' + Object.keys(SUITES).join(', ')); process.exit(2); }
  const b = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
  try { await SUITES[suite](b); } catch (e) { ok('suite ran', false, e.message.split('\n').slice(0, 12).join(' / ')); }
  await b.close();
  const f = results.filter((r) => !r).length; console.log(`${results.length - f}/${results.length} passed`); process.exit(f ? 1 : 0);
})();
