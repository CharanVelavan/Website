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
};

(async () => {
  if (!SUITES[suite]) { console.log('suites: ' + Object.keys(SUITES).join(', ')); process.exit(2); }
  const b = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
  try { await SUITES[suite](b); } catch (e) { ok('suite ran', false, e.message.split('\n').slice(0, 12).join(' / ')); }
  await b.close();
  const f = results.filter((r) => !r).length; console.log(`${results.length - f}/${results.length} passed`); process.exit(f ? 1 : 0);
})();
