// node v9.js <page.html> <suite> [--viewport WxH] [--touch] [--reduced]: the v9 step 1 checks (design/plan/v9-step1-plan.md).
// Prints PASS name / FAIL name: why, and exits 1 on any FAIL.
const { chromium } = require('playwright'); const path = require('path');
const args = process.argv.slice(2), file = args[0], suite = args[1];
// a built page on disk, or an http address (the dev server serves the home page with its chapters)
const PAGE = /^https?:/.test(file) ? file : 'file://' + path.resolve(file);
const vpArg = (args[args.indexOf('--viewport') + 1] || '').match(/^(\d+)x(\d+)$/);
const REDUCED = args.includes('--reduced');
const TOUCH = args.includes('--touch'), VP = vpArg && args.includes('--viewport') ? { width: +vpArg[1], height: +vpArg[2] } : null;
const results = [];
const ok = (name, cond, why) => { results.push(!!cond); console.log(cond ? `PASS ${name}` : `FAIL ${name}: ${why}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function open(b, { viewport = VP || { width: 1440, height: 900 }, touch = TOUCH, init, settle = 800, reducedMotion } = {}) {
  const c = await b.newContext({ viewport, isMobile: touch, hasTouch: touch, reducedMotion });
  // the boot terminal plays on a first visit only; the intro suite checks it
  await c.addInitScript(() => { try { localStorage.setItem('boot-seen', '1'); } catch (e) {} });
  if (init) await c.addInitScript(init);
  const p = await c.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message));
  await p.goto(PAGE, { waitUntil: 'load' });
  await p.waitForFunction(() => document.body.classList.contains('lab-ready'), null, { timeout: 120000 });
  if (settle) await sleep(settle); return p;
}
// the page lined up with tour stop k (0 = the overview)
const toStop = (p, k) => p.evaluate((k) => { const el = document.getElementById('stops').children[k]; scrollTo({ top: el.getBoundingClientRect().top + scrollY + el.offsetHeight / 2 - innerHeight / 2, behavior: 'instant' }); }, k);
const stopNow = (p) => p.evaluate(() => Math.round((window.__p || 0) - 1));
// wait until frames run and the camera (and a phone's view offset) stops moving; at SwiftShader's few fps a camera ease
// takes seconds, so a fixed sleep reads a camera still on its way
const camStill = (p) => p.evaluate(() => { window.__still = null; }).then(() => p.waitForFunction(() => { const c = __cc.camera.position, y = __cc.camera.projectionMatrix.elements[9],
  f = __renderer.info.render.frame, l = window.__still, d = l && f > l.f ? c.distanceTo(l.c) + Math.abs(y - l.y) : 1; window.__still = { c: c.clone(), y, f }; return d < 1e-4; }, null, { polling: 250, timeout: 20000 }).catch(() => {}));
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
  async awards(b) {
    const { achievements } = await import('../../../src/lib/achievements.js');
    const fs = require('fs');
    for (const a of achievements) {
      const file = path.resolve(__dirname, '../../../public/achievements', a.slug + '.html');
      const doc = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
      const p = await b.newPage();
      const valid = await p.evaluate(([html, title, slug]) => {
        const d = new DOMParser().parseFromString(html, 'text/html');
        return d.querySelector('h1')?.textContent === title && d.images.length > 0 &&
          [...d.images].every(i => i.alt && i.loading === 'lazy') &&
          d.querySelector('link[rel=canonical]')?.href.endsWith('/achievements/' + slug);
      }, [doc, a.title, a.slug]);
      ok(a.slug, valid, file); await p.close();
    }
    const centre = async (p, i) => p.waitForFunction(i => {
      const r = document.querySelectorAll('.win')[i].getBoundingClientRect();
      return window.__awards.index === i && Math.abs(r.left + r.width / 2 - innerWidth / 2) < 2;
    }, i, { timeout: 8000 }).then(() => true, () => false);
    const show = p => p.$eval('.wins', el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const offsets = p => p.$eval('.win', el => {
      const r = el.getBoundingClientRect();
      return [r.left, el.querySelector('img').getBoundingClientRect().left - r.left];
    });
    const p = await open(b); await show(p);
    const start = await offsets(p);
    await drag(p, -210, 0);
    ok('drag snaps to card 1', await centre(p, 1), 'off centre');
    const end = await offsets(p);
    ok('image counters drag', end[0] < start[0] && end[1] > start[1], JSON.stringify({ start, end }));
    await p.mouse.wheel(392, 0);
    ok('horizontal wheel moves one step', await centre(p, 2), 'wheel failed');
    await p.click('.aw-controls [aria-label=Previous]');
    ok('previous button', await centre(p, 1), 'button failed');
    await p.mouse.move(p.viewportSize().width / 2, p.viewportSize().height / 2);
    const y = await p.evaluate(() => scrollY);
    await p.mouse.wheel(0, 110); await sleep(500);
    ok('vertical wheel scrolls page', await p.evaluate(y => scrollY > y, y) && await centre(p, 1), 'wheel captured');
    await p.focus('.wins'); await p.keyboard.press('ArrowLeft');
    ok('left moves one card', await centre(p, 0), 'arrow failed');
    await p.evaluate(() => { window.centres = []; window.__awards.onCentre((i,id) => window.centres.push([i,id])); window.__awards.go(2); });
    ok('go and centre callback', await centre(p, 2) && await p.evaluate(() => window.centres.some(([i,id]) => i === 2 && id === 'itu')), 'missing itu');
    await p.focus('#aw-sih h3 a');
    ok('focus centres title', await centre(p, 3), 'focus failed');
    ok('no awards errors', !p.errs.length, p.errs.join(' | ')); await p.close();

    const phone = await open(b, { viewport: { width: 390, height: 844 }, touch: true });
    await show(phone);
    const client = await phone.context().newCDPSession(phone);
    const touch = (type, x) => client.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y: 422 }] : [] });
    await touch('touchStart', 290);
    for (let x = 270; x >= 90; x -= 20) await touch('touchMove', x);
    await touch('touchEnd');
    ok('phone swipe', await centre(phone, 1) && await phone.$eval('.win', el => Math.abs(el.offsetWidth - 304) < 2), 'phone layout or swipe');
    await phone.close();
    for (const mode of ['reduce', 'lite']) {
      const q = await b.newPage({ reducedMotion: mode === 'reduce' ? 'reduce' : 'no-preference' });
      await q.addInitScript(mode => { localStorage.setItem('boot-seen','1'); localStorage.setItem('lab-mode', mode === 'lite' ? 'lite' : '3d'); }, mode);
      await q.goto(PAGE); await q.waitForFunction(() => !!window.__awards);
      await q.evaluate(() => window.__awards.go(1));
      ok(mode + ' native snap', await centre(q, 1) && await q.$eval('.wins', el =>
        getComputedStyle(el).scrollSnapType.includes('mandatory') && [...el.querySelectorAll('.win, img')].every(n => getComputedStyle(n).transform === 'none')), 'motion still enabled');
      await q.close();
    }
  },
  async extras(b) {
    const fresh = await b.newPage();
    await fresh.addInitScript(() => {
      window.scrambled = false;
      new MutationObserver(() => {
        const s = document.querySelector('#boot pre')?.textContent;
        if (s && /[%#@?!]/.test(s.replaceAll('charan@lab',''))) window.scrambled = true;
      }).observe(document, { childList: true, subtree: true, characterData: true });
    });
    await fresh.goto(PAGE); await fresh.waitForSelector('#boot[hidden]', { state: 'attached' });
    ok('boot resolves glyphs', await fresh.evaluate(() => window.scrambled && /whoami[\s\S]*opening the lab ... ok/.test(document.querySelector('#boot pre').textContent)), 'no scramble or final text');
    await fresh.close();
    const still = await b.newPage({ reducedMotion: 'reduce' });
    await still.goto(PAGE, { waitUntil: 'domcontentloaded' });
    ok('reduced boot has all lines', await still.$eval('#boot pre', n => n.textContent.endsWith('opening the lab ... ok')), 'unfinished text');
    await still.waitForSelector('.bento a.cell', { state: 'attached' });
    for (const sel of ['.bento a.cell', '#copy']) {
      const idle = await still.$eval(sel, el => {
        el.dispatchEvent(new PointerEvent('pointermove', { bubbles:true, pointerType:'mouse' }));
        return !el.style.rotate && !el.style.translate;
      });
      ok(sel + ' stays still', idle, 'motion despite preference');
    }
    await still.close();
    const p = await open(b, { touch: false, viewport: { width: 1440, height: 900 } });
    for (const [sel, prop] of [['.bento a.cell','rotate'], ['#copy','translate']]) {
      const el = p.locator(sel).first();
      await el.evaluate(n => n.scrollIntoView({block:'center', behavior:'instant'})); await sleep(500);
      // the 180 ms transition needs a few frames; the software renderer draws the 3D page slowly
      await el.hover({ position: { x: 14, y: 14 } }); await sleep(900);
      const read = () => el.evaluate((n,k) => getComputedStyle(n)[k], prop);
      const value = await read(), nums = value.match(/-?[0-9.]+/g)?.map(Number) || [];
      const amount = prop === 'rotate' ? Math.abs(nums.at(-1)) : Math.hypot(...nums);
      ok(prop + ' bounded', amount > 0 && amount <= 6.01, value);
      await p.mouse.move(1,1);
      // the transition clock moves with drawn frames: give a slow software renderer up to 5 s
      for (let i = 0; i < 25 && await read() !== 'none'; i++) await sleep(200);
      ok(prop + ' resets', await read() === 'none', await read());
    }
    await p.close();
    const q = await open(b, { viewport: {width:390,height:844}, touch:true });
    await toStop(q, 1); await q.waitForSelector('.lp-grab');
    for (const [sel, pseudo] of [['.tag.link','::before'],['.lp-grab','::after']]) {
      const hit = await q.$eval(sel, (el,p) => parseFloat(getComputedStyle(el,p).height), pseudo);
      ok(sel + ' touch area', hit >= 44, hit);
    }
    await q.close();
  },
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
  },

  async drive(b) {
    const state = (p) => p.evaluate(() => {
      const d = window.__drive;
      return { craft: d.craft, pos: d.object?.getWorldPosition(d.object.position.clone()).toArray(),
        yaw: d.yaw, margin: d.margin, entered: window.__nav.enter.on, camera: window.__cc.camera.position.toArray() };
    });
    const distance = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]));
    const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
    const along = (a, b) => (b.pos[0] - a.pos[0]) * Math.sin(a.yaw) + (b.pos[2] - a.pos[2]) * Math.cos(a.yaw);
    const hold = async (p, key, ms) => {
      await p.keyboard.down(key); await sleep(ms); await p.keyboard.up(key);
    };
    const pick = async (p, name, touch) => {
      const pt = await p.evaluate(async (name) => {
        const o = name === 'deskbot-roamer' ? window.__scene.getObjectByName(name) : window.__room.nodes[name];
        if (name === 'deskbot-roamer') {
          // Use a lane clear of the other roamers so this run reaches the rear bench.
          o.position.set(-1.2, 0, 0.35);
          o.rotation.y = Math.PI;
        }
        const w = o.getWorldPosition(o.position.clone());
        const y = name === 'deskbot-roamer' ? 0.08 : 0.65;
        const cc = window.__cc;
        cc.setLookAt(w.x + 0.3, w.y + y + 0.4, w.z + 0.9, w.x, w.y + y, w.z, false);
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        w.setY(w.y + y).project(cc.camera);
        return { x: (w.x + 1) * innerWidth / 2, y: (1 - w.y) * innerHeight / 2 };
      }, name);
      if (touch) await p.touchscreen.tap(pt.x, pt.y); else await p.mouse.click(pt.x, pt.y);
    };
    for (const touch of [false, true]) {
      const label = touch ? 'phone' : 'desktop';
      const p = await open(b, { viewport: touch ? { width: 412, height: 915 } : { width: 1440, height: 900 }, touch });
      try {
        await p.emulateMedia({ reducedMotion: 'reduce' });
        await p.waitForFunction(() => window.__scene.getObjectByName('deskbot-roamer'), null, { timeout: 15000 });
        await toStop(p, 0); await sleep(1200);
        await p.evaluate(() => window.__nav.enterLab());
        await pick(p, 'deskbot-roamer', touch);
        if (!await p.evaluate(() => !!window.__drive)) {
          ok(`take DeskBot by ${touch ? 'tap' : 'click'}`, false, 'window.__drive is undefined');
          continue;
        }
        const start = await state(p);
        ok(`take DeskBot by ${touch ? 'tap' : 'click'}`, start.craft === 'deskbot' && start.entered, JSON.stringify(start));
        if (start.craft !== 'deskbot') continue;
        // a tile flying to an off-screen object once made the phone page 1648 px wide (the browser zoomed out)
        if (touch) { const iw = await p.evaluate(() => innerWidth + ' ' + document.documentElement.scrollWidth); ok('phone page keeps its width while driving', iw === '412 412', iw); }
        const park = p.locator('#exitLab');
        ok(`Park shown and lab bar hidden (${label})`, (await park.textContent()).trim() === 'Park' && !await p.locator('#labbar').isVisible(), await park.textContent());
        if (touch) {
          const pad = await p.locator('#pad .l').boundingBox();
          const cdp = await p.context().newCDPSession(p);
          const x = pad.x + pad.width / 2, y = pad.y + pad.height / 2;
          const thumb = async (dx, dy) => {
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx, y: y + dy }] });
            await sleep(1000);
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
            await sleep(900);
          };
          await thumb(0, -50); const forward = await state(p);
          await thumb(50, 0); const right = await state(p);
          ok('left thumb drives and turns DeskBot', along(start, forward) > 0.2 && turn(forward.yaw, right.yaw) < -0.4,
            `moved ${along(start, forward).toFixed(2)} m, turned ${turn(forward.yaw, right.yaw).toFixed(2)} rad`);
          await park.tap();
          ok('phone Park keeps the lab open', await p.evaluate(() => window.__drive.craft === null && window.__nav.enter.on));
          continue;
        }
        await hold(p, 'w', 1000); const forward = await state(p);
        ok('DeskBot forward in one second', along(start, forward) > 0.3, `moved ${along(start, forward).toFixed(3)} m along facing`);
        const cameraAlong = along(forward, { pos: forward.camera });
        ok('DeskBot camera follows from behind and above', cameraAlong < -0.35 && forward.camera[1] - forward.pos[1] > 0.2,
          JSON.stringify(forward.camera));
        await sleep(1100);
        const still = await state(p);
        await hold(p, 'a', 620); await sleep(850); const left = await state(p);
        await hold(p, 'd', 620); await sleep(850); const right = await state(p);
        ok('A and D turn DeskBot in place', turn(still.yaw, left.yaw) > 0.5 && turn(left.yaw, right.yaw) < -0.5 && distance(still.pos, right.pos) < 0.02,
          JSON.stringify({ still, left, right }));
        await p.evaluate(() => {
          const d = window.__drive, room = window.__room;
          const boxes = [...room.walls, ...room.walkables.slice(1)].map((o) => new window.__THREE_Box3().setFromObject(o));
          window.driveClearance = { gap: Infinity, edge: Infinity, rise: 0, count: 0 };
          const initialY = d.object.getWorldPosition(d.object.position.clone()).y;
          const sample = () => {
            if (d.craft !== 'deskbot') return;
            const { x, y, z } = d.object.getWorldPosition(d.object.position.clone()), m = window.driveClearance;
            m.gap = Math.min(m.gap, ...boxes.map(({ min, max }) => Math.hypot(Math.max(min.x - x, x - max.x, 0), Math.max(min.z - z, z - max.z, 0))));
            m.edge = Math.min(m.edge, 3 - Math.abs(x), 2.2 - Math.abs(z));
            m.rise = Math.max(m.rise, Math.abs(y - initialY)); m.count++;
            requestAnimationFrame(sample);
          };
          requestAnimationFrame(sample);
        });
        await hold(p, 'ArrowUp', 8000);
        const sample = await p.evaluate(() => window.driveClearance);
        ok('DeskBot floor, room and obstacle clearance after eight seconds',
          sample.count > 8 && sample.gap >= start.margin - 0.001 && sample.gap < start.margin + 0.06 && sample.edge >= start.margin - 0.001 && sample.rise < 0.001,
          JSON.stringify(sample));
        const beforePark = await state(p);
        const home = await p.evaluate(() => window.__drive.home.toArray());
        await p.keyboard.press('Escape');
        const parked = await state(p);
        await p.waitForFunction(() => !window.__drive.object, null, { timeout: 20000 });
        const back = await p.evaluate(() => {
          const o = window.__scene.getObjectByName('deskbot-roamer');
          return o.getWorldPosition(o.position.clone()).toArray();
        });
        ok('Escape parks DeskBot at home', parked.craft === null && parked.entered && distance(home, beforePark.pos) > 0.3 && distance(home, back) < 0.05,
          `home gap ${distance(home, back).toFixed(3)} m`);
        const idle = await p.evaluate(() => window.__scene.getObjectByName('deskbot-roamer').rotation.y);
        await p.emulateMedia({ reducedMotion: 'no-preference' });
        const wandered = await p.waitForFunction(({ home, idle }) => {
          const o = window.__scene.getObjectByName('deskbot-roamer');
          const p = o.getWorldPosition(o.position.clone());
          return p.distanceTo(p.clone().fromArray(home)) > 0.05 || Math.abs(Math.sin(o.rotation.y - idle)) > 0.15;
        }, { home, idle }, { timeout: 12000 }).then(() => true, () => false);
        ok('DeskBot resumes wandering', wandered, 'its pose did not change after parking');
        await p.keyboard.press('Escape');
        ok('second Escape leaves the lab', !(await state(p)).entered);

        await p.evaluate(() => window.__nav.enterLab());
        await pick(p, 'ne2', false);
        const nephele = await state(p);
        ok('take Nephele by click', nephele.craft === 'nephele' && nephele.entered, JSON.stringify(nephele));
        if (nephele.craft !== 'nephele') continue;
        await hold(p, 'ArrowUp', 1400); const driven = await state(p);
        ok('Nephele drives on the floor', along(nephele, driven) > 0.25 && Math.abs(nephele.pos[1] - driven.pos[1]) < 0.001,
          `moved ${along(nephele, driven).toFixed(3)} m along facing`);
      } catch (error) {
        ok(`drive flow (${label})`, false, error.message);
      } finally {
        ok(`no page errors (drive ${label})`, !p.errs.length, p.errs.join(' | '));
        await p.context().close();
      }
    }
  },

  async nav(b) {
    const cam = (p) => p.evaluate(() => { const c = window.__cc.camera, d = c.getWorldDirection(new c.position.constructor()); return { p: c.position.toArray(), d: d.toArray() }; });
    const dist = (a, c) => Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]);
    const angle = (a, c) => Math.acos(Math.max(-1, Math.min(1, a[0] * c[0] + a[1] * c[1] + a[2] * c[2]))) * 180 / Math.PI;
    let p = await open(b); await toStop(p, 0); await sleep(2500);
    const hasNav = await p.evaluate(() => !!window.__nav);
    if (!hasNav) { ok('views exist', false, 'window.__nav is undefined'); await p.close(); return; }
    await p.evaluate(() => window.__nav.build());
    const info = await p.evaluate(() => ({ n: window.__nav.views.length, ids: window.__nav.views.map((v) => v.id) }));
    const need = ['ba', 'ne', 'sw', 'tz', 'or', 'de', 'wb', 'ss', 'sa'];
    ok('views exist', info.n >= 12 && need.every((id) => info.ids.includes(id)), `${info.n} views: ${info.ids.join(',')}`);
    const clear = await p.evaluate(() => { const N = window.__nav, T = N.views[0].pos.constructor, rc = new (window.__THREE_Raycaster)(); let bad = []; N.links.forEach((l, i) => l.forEach((j) => { const a = N.views[i].pos, c = N.views[j].pos, d = c.clone().sub(a), len = d.length(); rc.set(a, d.normalize()); rc.far = len; if (rc.intersectObjects(window.__room.walls, false).length) bad.push(i + '-' + j); })); return { bad, isolated: N.links.filter((l) => !l.length).length }; });
    ok('links clear', !clear.bad.length && !clear.isolated, JSON.stringify(clear));
    // a click on the floor below the centre glides to the nearest viewpoint
    await toStop(p, 0); await sleep(600); await camStill(p);
    const c0 = await cam(p);
    // click the floor under a viewpoint the canvas shows (not under the lab card or a label)
    const fp = await p.evaluate(() => { const cam = window.__cc.camera; for (const v of window.__nav.views) { const g = v.pos.clone(); g.y = 0; const s = g.project(cam);
      const x = (s.x + 1) / 2 * innerWidth, y = (1 - s.y) / 2 * innerHeight; if (s.z < 1 && x > 40 && x < innerWidth - 40 && y > 100 && y < innerHeight - 100 && document.elementFromPoint(x, y)?.tagName === 'CANVAS') return { x, y }; } return null; });
    if (fp) await p.mouse.click(fp.x, fp.y); await sleep(600); await camStill(p);
    const c1 = await cam(p), at1 = await p.evaluate(() => window.__nav.at);
    ok('click floor glides', at1 >= 0 && dist(c0.p, c1.p) > 0.5, `at ${at1}, moved ${dist(c0.p, c1.p).toFixed(2)} m, clicked ${JSON.stringify(fp)}`);
    // a drag turns the view in place; dragging right turns to look left, as in Street View
    // 700 ms between samples: under SwiftShader a frame can take over 300 ms, and two reads of one frame look still
    const still = async () => { let a = await cam(p); for (let k = 0; k < 24; k++) { await sleep(700); const c = await cam(p); if (dist(a.p, c.p) < 0.003 && angle(a.d, c.d) < 0.3) return c; a = c; } return a; };
    const c2 = await still(); await drag(p, 120, 0); const c3 = await still();
    const turnedLeft = c2.d[2] * c3.d[0] - c2.d[0] * c3.d[2] < 0;
    ok('drag turns in place', dist(c2.p, c3.p) < 0.02 && angle(c2.d, c3.d) > 10 && turnedLeft, `moved ${dist(c2.p, c3.p).toFixed(3)} m, turned ${angle(c2.d, c3.d).toFixed(1)} deg, left ${turnedLeft}`);
    const box = await p.evaluate(async () => { const N = window.__nav, out = []; for (let k = 0; k < 30; k++) { N.go(Math.floor(Math.random() * N.views.length), true); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); const q = window.__cc.camera.position; if (q.x < -3.5 || q.x > 3.5 || q.z < -2.6 || q.y < 0.1) out.push(q.toArray().map((x) => x.toFixed(2)).join(',')); } return out; });
    ok('never in a wall', !box.length, box.join(' | '));
    // keys: up moves to a linked view in front
    await p.evaluate(() => window.__nav.go(window.__nav.views.findIndex((v) => v.id === 'ne'), true)); await sleep(600);
    const k0 = await cam(p), atK0 = await p.evaluate(() => window.__nav.at);
    await p.keyboard.press('ArrowUp'); await sleep(1800);
    const k1 = await cam(p), atK1 = await p.evaluate(() => window.__nav.at), mv = [k1.p[0] - k0.p[0], 0, k1.p[2] - k0.p[2]];
    ok('keys move', atK1 !== atK0 && mv[0] * k0.d[0] + mv[2] * k0.d[2] > 0, `at ${atK0} -> ${atK1}`);
    ok('no page errors (nav)', !p.errs.length, p.errs.join(' | '));
    await p.close();
    // phone: a vertical swipe on the room scrolls the page and does not start looking round
    p = await open(b, { viewport: { width: 412, height: 915 }, touch: true }); await toStop(p, 1); await sleep(2500);
    const y0 = await p.evaluate(() => scrollY);
    const cdp = await p.context().newCDPSession(p);
    await cdp.send('Input.synthesizeScrollGesture', { x: 206, y: 600, yDistance: -300, speed: 800, gestureSourceType: 'touch' }); await sleep(800);
    const y1 = await p.evaluate(() => scrollY), ex = await p.evaluate(() => window.__ex.on);
    ok('phone vertical swipe scrolls', y1 - y0 > 150 && !ex, `scrolled ${y1 - y0}, exploring ${ex}`);
    await p.close();
  }

  ,
  async enter(b) {
    const cam = (p) => p.evaluate(() => { const c = window.__cc.camera, d = c.getWorldDirection(new c.position.constructor()); return d.toArray(); });
    const angle = (a, c) => Math.acos(Math.max(-1, Math.min(1, a[0] * c[0] + a[1] * c[1] + a[2] * c[2]))) * 180 / Math.PI;
    const st = (p) => p.evaluate(() => ({ y: scrollY, entered: document.body.classList.contains('entered'), on: !!(window.__nav.enter && window.__nav.enter.on), ex: window.__ex.on, at: window.__nav.at }));
    let p = await open(b); await toStop(p, 1); await sleep(2500);
    if (!await p.$('#enterBtn')) { ok('enter locks scroll', false, 'no #enterBtn'); await p.close(); return; }
    const y0 = await p.evaluate(() => scrollY);
    await p.click('#enterBtn'); await sleep(1500);
    const s1 = await st(p);
    await p.mouse.move(700, 400); await p.mouse.wheel(0, 500); await sleep(800);
    const s2 = await st(p);
    ok('enter locks scroll', s1.entered && s2.entered && Math.abs(s2.y - s1.y) < 2, JSON.stringify([s1, s2]));
    // scrolling inside never leaves the mode
    for (let k = 0; k < 3; k++) { await p.mouse.wheel(0, 300); await sleep(200); }
    await sleep(1000); const s3 = await st(p);
    ok('scroll inside does not leave', s3.on && s3.ex && s3.entered, JSON.stringify(s3));
    // three more views, then Escape: the page is back where it was
    await p.evaluate(() => { const N = window.__nav; [0, 3, 6].forEach((k) => N.go(N.views.findIndex((v) => v.id.startsWith('floor')) + k, true)); }); await sleep(500);
    await p.keyboard.press('Escape'); await sleep(1000);
    const s4 = await st(p);
    ok('exit restores', !s4.entered && !s4.on && !s4.ex && Math.abs(s4.y - y0) < 2, `y0 ${y0} ${JSON.stringify(s4)}`);
    // the exit button
    await p.click('#enterBtn'); await sleep(1200);
    const eb = await p.evaluate(() => { const e = document.getElementById('exitLab'); if (!e) return null; const r = e.getBoundingClientRect(); return { w: r.width, h: r.height, vis: getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none' }; });
    if (eb && eb.vis) { await p.click('#exitLab'); await sleep(800); }
    const s5 = await st(p);
    ok('exit button', eb && eb.vis && eb.w >= 44 && eb.h >= 44 && !s5.entered, JSON.stringify([eb, s5]));
    ok('no page errors (enter)', !p.errs.length, p.errs.join(' | '));
    await p.close();
    // phone: a sideways swipe turns the view, a tap on a ring moves there
    p = await open(b, { viewport: { width: 412, height: 915 }, touch: true }); await toStop(p, 1); await sleep(2500);
    await p.tap('#enterBtn'); await sleep(1500);
    const cdp = await p.context().newCDPSession(p);
    const touch = async (pts) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pts[0]] }); for (const q of pts.slice(1)) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [q] }); await sleep(16); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
    const d0 = await cam(p);
    await touch(Array.from({ length: 11 }, (_, i) => ({ x: 130 + i * 15, y: 520 }))); await sleep(1200);
    const d1 = await cam(p), sp = await st(p);
    ok('phone swipe turns', sp.entered && angle(d0, d1) > 8, `turned ${angle(d0, d1).toFixed(1)} deg ${JSON.stringify(sp)}`);
    const ring = await p.evaluate(() => { const N = window.__nav, c = window.__cc.camera; for (const r of N.rings.children) { const q = r.position.clone().project(c); const x = (q.x + 1) / 2 * innerWidth, y = (1 - q.y) / 2 * innerHeight; if (q.z < 1 && x > 30 && x < innerWidth - 30 && y > 200 && y < innerHeight - 140) return { x, y, view: r.userData.view }; } return null; });
    let rOk = false, rWhy = JSON.stringify(ring);
    if (ring) { const a0 = sp.at; await p.touchscreen.tap(ring.x, ring.y); await sleep(1200); const a1 = await p.evaluate(() => window.__nav.at); rOk = a1 !== a0 && a1 >= 0; rWhy += ` at ${a0} -> ${a1}`; }
    ok('phone tap a ring', rOk, rWhy);
    await p.close();
  }

  ,
  // motion.js: headings rise word by word and numbers count up, once; reduced motion and the final text stay untouched
  async motion(b) {
    let p = await open(b);
    const H = '#timeline h2';
    const h0 = await p.evaluate((H) => { const h = document.querySelector(H); return { words: h.querySelectorAll('.w').length, text: h.textContent }; }, H);
    // the timeline heading rises with its card, as the lab reaches the timeline
    await p.evaluate(() => document.getElementById('timeline').scrollIntoView({ behavior: 'instant' })); 
    const h1 = await p.waitForFunction((H) => { const w = [...document.querySelectorAll(H + ' .w')].pop(); return w && getComputedStyle(w).opacity === '1'; }, H, { timeout: 10000 }).then(() => true, () => false);
    ok('heading splits and rises', h0.words >= 3 && h1 && h0.text === 'Five years, one route.', JSON.stringify({ h0, h1 }));
    // record every figure the results show (desktop: the #rbody tab; phone: the #ps-results page): the count can finish before the test looks
    await p.evaluate(() => { window.__kv = () => [...document.querySelectorAll('.kpis strong')].filter((e) => e.getBoundingClientRect().height > 0); window.__kt = new Set(); new MutationObserver(() => window.__kv().forEach((e) => window.__kt.add(e.textContent))).observe(document.body, { childList: true, subtree: true, characterData: true }); });
    await p.evaluate(() => { location.hash = '#/projects/ai-native-network-uav'; }); await sleep(2500);
    await p.click(await p.isVisible('#tab-results') ? '#tab-results' : '#chips [data-goto="results"]'); await p.waitForFunction(() => window.__kv().length === 4, null, { timeout: 10000 }).catch(() => {});
    const kp = () => p.evaluate(() => window.__kv().map((e) => e.textContent));
    // the count starts when the figures are in view, after the page glides there; it lasts 0.9 s
    await p.waitForFunction(() => window.__kv().some((e) => e.style.minWidth), null, { timeout: 6000 }).catch(() => {}); await sleep(1200);
    await p.waitForFunction(() => window.__kv().map((e) => e.textContent).join('|') === '~98%|~147 MB|32–33%|<50 ms', null, { timeout: 10000 }).catch(() => {}); const end = await kp();
    const mid = await p.evaluate(() => [...window.__kt].filter((t) => !['~98%', '~147 MB', '32–33%', '<50 ms'].includes(t)).slice(0, 4));
    ok('numbers count up', mid.length > 0 && end.join('|') === '~98%|~147 MB|32–33%|<50 ms', JSON.stringify({ mid, end }));
    ok('a range does not count', ![...await p.evaluate(() => [...window.__kt])].some((t) => t.endsWith('–33%') && t !== '32–33%'), JSON.stringify(mid));
    ok('no page errors (motion)', !p.errs.length, p.errs.join(' | '));
    await p.close();
    const c = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }); await c.addInitScript(() => localStorage.setItem('boot-seen', '1'));
    const q = await c.newPage(); await q.goto(PAGE); await sleep(5000);
    ok('reduced motion: no split', await q.evaluate(() => !!document.querySelector('#timeline h2') && !document.querySelector('.split')), 'split headings with reduced motion');
    await c.close();
  },
  async evidence(b) {
    const p = await open(b, { reducedMotion: REDUCED ? 'reduce' : 'no-preference' });
    const profile = require('../../../src/content/profile.json').more, projects = require('../models/lab.json').projects;
    const stop = (k) => p.evaluate((k) => {
      const r = document.querySelector('#evidence #papers').getBoundingClientRect();
      scrollTo({ top: scrollY + r.top + k / 8 * (r.height - innerHeight), behavior: 'instant' });
    }, k);
    await stop(0);
    await p.waitForFunction(() => window.__evidence?.w > 0.99, null, { timeout: 10000 }).catch(() => {});
    const state = await p.evaluate(({ profile, projects }) => {
      const wall = window.__evidence, rows = [...document.querySelectorAll('#evidence-list li')];
      if (!wall?.group?.visible) return {};
      const pos = wall.trace.geometry.attributes.position, camera = __cc.camera;
      const v = camera.position.clone().set(-0.125, 1.775, -2.45).project(camera);
      const match = profile.every(({ title, kind, meta, url }, i) => {
        const item = wall.items[i], li = rows[i];
        return item?.title === title && item.kind === kind && item.meta === meta && li?.querySelector('b').textContent === title &&
          li.querySelector('small').textContent === kind + ' · ' + meta && (li.querySelector('a')?.getAttribute('href') ?? null) === url;
      });
      const wires = ['ba', 'tz', 'sw'].map((id, i) => {
        const wire = wall.wires.find(w => w.project === id);
        if (!wire || wall.items[i]?.project !== id) return false;
        const start = camera.position.clone().fromBufferAttribute(pos, wire.first);
        const end = camera.position.clone().fromBufferAttribute(pos, wire.last);
        return start.distanceTo(wall.items[i].position) < 0.18 && end.distanceTo(camera.position.clone().fromArray(projects[id].center)) < 0.3;
      });
      return { match: match && rows.length === 8 && wall.items.length === 8 && wall.cards.count === 8 && wall.pins.count === 8 &&
        wall.cards.material.map.isCanvasTexture, wires: wall.wires.length === 3 && wires.every(Boolean),
        facing: v.z > -1 && v.z < 1 && Math.hypot(v.x, v.y) < 0.3 && camera.position.z > -2.45,
        phone: innerWidth <= 860 || innerHeight <= 500 };
    }, { profile, projects });
    ok('eight pinned cards match the profile and HTML links', state.match, JSON.stringify(state));
    ok('three wires connect their cards to the project centres', state.wires, JSON.stringify(state));
    ok('pegboard faces the camera within 15% of centre', state.facing, JSON.stringify(state));
    if (state.match && state.facing) {
      const spot = await p.evaluate(() => {
        const m = __evidence.cards.matrix.clone();
        __evidence.cards.getMatrixAt(0, m);
        const v = __cc.camera.position.clone().setFromMatrixPosition(m), z = v.z;
        v.project(__cc.camera);
        return { x: (1 + v.x) * innerWidth / 2, y: (1 - v.y) * innerHeight / 2, z };
      });
      if (TOUCH) await p.touchscreen.tap(spot.x, spot.y); else await p.mouse.move(spot.x, spot.y);
      const raised = await p.waitForFunction(({ z, item }) => {
        const { cards, tag } = __evidence, m = cards.matrix.clone();
        cards.getMatrixAt(0, m);
        return Math.abs(m.elements[14] - z - 0.06) < 0.001 && m.getMaxScaleOnAxis() > 1.05 &&
          tag.getBoundingClientRect().height >= 44 && +getComputedStyle(tag).opacity > 0.9 &&
          tag.textContent.includes(item.title) && tag.textContent.includes(item.meta) && tag.querySelector('a')?.getAttribute('href') === item.url;
      }, { z: spot.z, item: profile[0] }, { timeout: 6000 }).then(() => true, () => false);
      ok('hover or tap lifts the paper 6 cm and shows its linked caption', raised, JSON.stringify(spot));
      if (state.phone) {
        for (let k = 0; k < 8; k++) {
          await stop(k + 1);
          const focused = await p.waitForFunction(k => {
            const wall = __evidence, v = wall.items[k].position.clone().project(__cc.camera);
            const tags = document.querySelectorAll('#evidence .evidence-tag:not([hidden])');
            return Math.hypot(v.x, v.y) < 0.1 && tags.length === 1 && tags[0].textContent.includes(wall.items[k].title) &&
              tags[0].getBoundingClientRect().bottom > innerHeight * 0.85;
          }, k, { timeout: 5000 }).then(() => true, () => false);
          ok('phone frames card ' + (k + 1) + ' with one bottom caption', focused, profile[k].title);
        }
      }
      if (REDUCED) ok('wire pulse stays still', await p.evaluate(() => __evidence.trace.material.uniforms.uT.value === 0), 'time advanced');
    }
    ok('no page errors (evidence)', !p.errs.length, p.errs.join(' | '));
    await p.close();
  },
  // the trophy shelf: four metal trophies on the right wall; the carousel's centre card turns the camera to its trophy
  async trophies(b) {
    const p = await open(b), phone = (VP || { width: 1440 }).width < 600;
    await p.waitForFunction(() => window.__trophies && window.__trophies.items.length === 4, null, { timeout: 30000 }).catch(() => {});
    const T = await p.evaluate(() => window.__trophies ? window.__trophies.items.map((t) => { let m = 0; t.traverse((o) => { if (o.isMesh && o.material.metalness > m) m = o.material.metalness; }); return m; }) : []);
    ok('four metal trophies', T.length === 4 && T.every((m) => m >= 0.9), JSON.stringify(T));
    if (T.length !== 4) { await p.close(); return; }
    // the screen point of trophy k with the lab camera
    const scr = (k) => p.evaluate((k) => { const o = window.__trophies.items[k], v = o.getWorldPosition(o.position.clone()).add(new o.position.constructor(0, 0.12, 0)).project(window.__cc.camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, z: v.z }; }, k);
    await p.evaluate(() => { const s = document.getElementById('achievements'); scrollTo({ top: s.getBoundingClientRect().top + scrollY, behavior: 'instant' }); }); await sleep(2000);
    const live = await p.evaluate(() => ({ on: window.__trophies.w > 0.9, drawn: !document.getElementById('stage').hidden }));
    ok('the shelf shows above the carousel', live.on, JSON.stringify(live));
    await p.evaluate(() => window.__awards.go(0)); await sleep(600); await camStill(p); const a0 = await scr(0);
    await p.evaluate(() => window.__awards.go(3)); await sleep(600); await camStill(p); const a3 = await scr(3), a0b = await scr(0);
    const W = await p.evaluate(() => innerWidth), H = await p.evaluate(() => innerHeight);
    ok('the centre card turns the camera to its trophy', Math.abs(a0.x - W / 2) < W * 0.12 && Math.abs(a3.x - W / 2) < W * 0.12 && Math.abs(a0b.x - W / 2) > W * 0.15, JSON.stringify([a0, a3, a0b]));
    ok('the trophy sits above the cards', a3.y > 0 && a3.y < H * (phone ? 0.42 : 0.4), JSON.stringify(a3));
    // a click on another trophy (one on screen: a phone shows only the centre one) brings its card to the centre
    let t2 = null, k2 = -1;
    for (const k of [2, 1, 0]) { const t = await scr(k); if (t.x > 20 && t.x < W - 20 && t.z < 1) { t2 = t; k2 = k; break; } }
    if (!t2) ok('a trophy click centres its card', phone, 'no other trophy on screen');
    else {
      if (phone) await p.touchscreen.tap(t2.x, t2.y); else await p.mouse.click(t2.x, t2.y);
      const got = await p.waitForFunction((k) => window.__awards.index === k, k2, { timeout: 4000 }).then(() => true, () => false);
      ok('a trophy click centres its card', got, JSON.stringify([k2, t2]));
    }
    ok('no page errors (trophies)', !p.errs.length, p.errs.join(' | '));
    await p.close();
  },
  async work(b) {
    const jobs = require('../../../src/content/profile.json').experience;
    const p = await open(b, { reducedMotion: REDUCED ? 'reduce' : 'no-preference' });
    const toWork = (i) => p.evaluate((i) => {
      const stop = document.querySelectorAll('#experience [data-work-stop]')[i];
      scrollTo({ top: stop.getBoundingClientRect().top + scrollY, behavior: 'instant' });
    }, i);
    await toWork(0);
    await p.waitForFunction(() => window.__work?.items.length === 4, null, { timeout: 30000 });
    const layout = await p.evaluate(() => window.__work.items.map(({ id, root, plate }) => ({
      id, x: root.position.x, y: root.position.y, z: root.position.z,
      bench: root.parent === window.__work.group, copy: plate.userData.copy, texture: plate.material.map.isCanvasTexture
    })));
    ok('four stations in one row on one bench', layout.length === 4 && layout.every((s, i) =>
      s.id === jobs[i].id && s.bench && s.y === layout[0].y && s.z === layout[0].z && (i === 0 || s.x > layout[i - 1].x)), JSON.stringify(layout));
    ok('drawer plates match profile.json', layout.every(({ copy, texture }, i) => texture &&
      [copy.company, copy.dates, copy.role, copy.result, copy.detail].every((s, k) =>
        s === [jobs[i].company, jobs[i].dates, jobs[i].role, ...jobs[i].figure][k])), JSON.stringify(layout.map((s) => s.copy)));

    const settled = (i) => p.waitForFunction((i) => {
      const w = window.__work;
      return w.active === i && w.items.every((s, k) => s.open === Number(k === i));
    }, i, { timeout: 8000 }).then(() => true, () => false);
    const phone = p.viewportSize().width < 700;
    for (let i = 0; i < jobs.length; i++) {
      await toWork(i);
      const arrived = await settled(i);
      const state = await p.evaluate((i) => {
        const w = window.__work, s = w.items[i], camera = window.__cc.camera;
        const screen = s.root.localToWorld(s.root.position.clone().set(0, 0.94, 0.1)).project(camera);
        const { width, height } = s.plate.geometry.parameters;
        const plateBottom = Math.max(...[-width / 2, width / 2].flatMap((x) => [-height / 2, height / 2].map((y) =>
          (1 - s.plate.localToWorld(s.root.position.clone().set(x, y, 0)).project(camera).y) / 2)));
        const card = s.stop.querySelector('.job').getBoundingClientRect();
        return { x: (screen.x + 1) / 2, y: (1 - screen.y) / 2, z: screen.z, plateBottom,
          cardTop: card.top / innerHeight, cardBottom: card.bottom / innerHeight,
          drawers: w.items.map((s) => s.drawer.position.z), lights: w.items.map((s) => s.led.visible),
          plates: w.items.map((s) => s.plate.visible), laptop: w.items[1].screen?.visible };
      }, i);
      ok(`${jobs[i].company} opens and powers on`, arrived && state.drawers.every((z, k) => k === i ? z > 0.25 : z === 0) &&
        state.plates.every((on, k) => on === (k === i)) && state.lights.every((on, k) => on === (k === i)) && state.laptop === (i === 1), JSON.stringify(state));
      ok(`${jobs[i].company} within 15% of screen centre`, Math.abs(state.x - 0.5) <= 0.15 && Math.abs(state.y - 0.5) <= 0.15 &&
        Math.abs(state.z) < 1, JSON.stringify(state));
      if (phone) ok(`${jobs[i].company} card fits below the station`, state.plateBottom < state.cardTop && state.cardBottom <= 1, JSON.stringify(state));
    }
    const frame = await p.evaluate(() => window.__renderer.info.render.frame);
    const renders = await p.waitForFunction((n) => window.__renderer.info.render.frame > n, frame, { timeout: 3000 }).then(() => true, () => false);
    ok('the room keeps drawing behind Experience', renders, 'renderer stopped while Experience covered the viewport');
    ok('case study targets are at least 44 px high', await p.$$eval('#experience .job .btn', (links) =>
      links.length > 0 && links.every((a) => a.getBoundingClientRect().height >= 44)), 'an experience link is under 44 px');
    await p.evaluate((id) => { location.hash = 'xp-' + id; }, jobs[1].id);
    ok('the company deep link opens its workstation', await settled(1), 'the laptop drawer did not open at its company link');

    if (TOUCH) {
      await toWork(0);
      await settled(0);
      const { width, height } = p.viewportSize(), cdp = await p.context().newCDPSession(p);
      // headless Chrome rejects a touch start at 90% of a landscape tablet's height ("Position out of bounds")
      await cdp.send('Input.synthesizeScrollGesture', { x: width / 2, y: height * (width > height ? 0.8 : 0.9), yDistance: -height * 0.73, speed: 850, gestureSourceType: 'touch' });
      ok('a touch swipe moves to the next station', await settled(1), 'the laptop drawer did not open after swiping');
      await cdp.detach();
    }
    await p.evaluate(() => document.querySelector('#timeline').scrollIntoView({ behavior: 'instant' }));
    const left = await p.waitForFunction(() => window.__work.active === -1 && !window.__work.group.visible &&
      window.__work.items.every((s) => s.open === 0), null, { timeout: 4000 }).then(() => true, () => false);
    ok('all drawers close when leaving Experience', left, 'a drawer stayed open or the bench stayed visible');
    ok('no page errors (work)', !p.errs.length, p.errs.join(' | '));
    await p.context().close();

    const c = await b.newContext({ viewport: VP || { width: 390, height: 844 }, isMobile: TOUCH, hasTouch: TOUCH });
    await c.addInitScript(() => { localStorage.setItem('boot-seen', '1'); localStorage.setItem('lab-mode', 'lite'); });
    const lite = await c.newPage(), liteErrors = [];
    lite.on('pageerror', (e) => liteErrors.push(e.message));
    await lite.goto(PAGE, { waitUntil: 'load' });
    await lite.waitForFunction(() => document.body.classList.contains('lite'));
    const html = await lite.$$eval('#experience .job', (cards) => cards.map((s) => s.innerText));
    ok('Lite keeps the four full experience cards', html.length === 4 && jobs.every((job, i) =>
      [job.company, job.role, job.dates, ...job.figure, ...job.delivered].every((value) => html[i].includes(value))), JSON.stringify(html));
    ok('no page errors (work Lite)', !liteErrors.length, liteErrors.join(' | '));
    await c.close();
  },
  // dark mode draws the night bake (models/lab-night.glb) on the room's meshes; light mode puts the day bake back
  async night(b) {
    const p = await open(b);
    const mode = async (m) => { await p.evaluate((m) => localStorage.setItem('lab-theme', m), m); await p.reload({ waitUntil: 'load' }); await p.waitForFunction(() => document.body.classList.contains('lab-ready'), null, { timeout: 120000 }); };
    await mode('dark');
    const n = await p.waitForFunction(() => window.__night > 0 && window.__night, null, { timeout: 60000 }).then((h) => h.jsonValue(), () => 0);
    ok('dark mode draws the night bake', n >= 5, String(n));
    await p.click('#setBtn'); await sleep(400); await p.click('[data-set="mode:light"]'); await sleep(1200);
    ok('light mode puts the day bake back', await p.evaluate(() => window.__night) === 0, String(await p.evaluate(() => window.__night)));
    ok('no page errors (night)', !p.errs.length, p.errs.join(' | '));
    await p.close();
  },
  // DeskBots at work: four at their chores (shadows baked, bots drawn live), heads and arms moving; hover (tap) shows what each is doing
  async hub(b) {
    const p = await open(b), phone = (VP || { width: 1440 }).width < 600;
    await p.waitForFunction(() => window.__hub && window.__hub.card && window.__scene.getObjectByName('deskbot-roamer'), null, { timeout: 30000 }).catch(() => {});
    const n = await p.evaluate(() => window.__hub ? window.__hub.bots.length : 0);
    ok('four bots at work', n === 4, String(n));
    if (n !== 4) { await p.close(); return; }
    // drawn live where the bake put them (their shadows are in the bake)
    const off = await p.evaluate(async () => { const m = (await (await fetch('models/lab.json')).json()).bots;
      return __hub.bots.map((b) => b.root.getWorldPosition(b.root.position.clone()).distanceTo(new b.root.position.constructor(...m[b.id].pos))); });
    ok('each sits at its baked spot', off.every((d) => d < 0.02), JSON.stringify(off));
    const size = await p.evaluate(() => ({ roam: __scene.getObjectByName('deskbot-roamer').scale.x, desk: __scene.getObjectByName('deskbot-desk').scale.x }));
    ok('floor bots bigger, the desk bot smaller', size.roam >= 1 && size.desk < 1, JSON.stringify(size));
    // find a lab stop with a station bot on screen, not under a label or a card
    let spot = null;
    for (let k = 0; k < await stopCount(p) && !spot; k++) {
      await toStop(p, k); await sleep(600);
      // the tour flies the camera to the stop: take the bot's place on screen once it is still
      await camStill(p);
      spot = await p.evaluate(() => { for (const b of __hub.bots) { const v = b.root.getWorldPosition(b.root.position.clone()); v.y += 0.08; v.project(__cc.camera);
        const x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight; if (v.z < 1 && x > 40 && x < innerWidth - 40 && y > 120 && y < innerHeight - 120 && document.elementFromPoint(x, y)?.tagName === 'CANVAS') return { id: b.id, x, y }; } return null; });
    }
    ok('a bot at work is in view on the tour', !!spot, JSON.stringify(spot));
    if (!spot) { await p.close(); return; }
    const pose = () => p.evaluate((id) => [...['head', 'arm_l', 'arm_r'].map((n) => __hub.bots.find((b) => b.id === id)[n === 'head' ? 'head' : 'arms'])].flat().filter(Boolean).map((a) => a.o.quaternion.toArray().map((x) => +x.toFixed(4)).join()), spot.id);
    const q0 = await pose(); await sleep(900); const q1 = await pose();
    ok('its head and arms move while it works', q0.some((q, i) => q !== q1[i]), JSON.stringify([q0, q1]));
    if (phone) await p.touchscreen.tap(spot.x, spot.y); else await p.mouse.move(spot.x, spot.y, { steps: 4 });
    await sleep(900);
    const card = await p.evaluate(() => { const c = document.querySelector('#tags .botcard'); return c && { op: c.style.opacity, text: c.textContent }; });
    ok('hover or tap shows what it is doing', card && card.op === '1' && /Fixing wires|Soldering|Sorting parts|Coiling cables/.test(card.text), JSON.stringify(card));
    await sleep(2600);
    const card2 = await p.evaluate(() => document.querySelector('#tags .botcard').textContent);
    ok('the card moves on to the next step', card2 !== card?.text, JSON.stringify([card?.text, card2]));
    ok('no page errors (hub)', !p.errs.length, p.errs.join(' | '));
    await p.close();
  },
  // the timeline: a big DeskBot drives a neon trace on the floor as the page scrolls; copper pads light as it passes
  async route(b) {
    const p = await open(b);
    await p.waitForFunction(() => window.__route && window.__route.bot && window.__scene.getObjectByName('deskbot-roamer'), null, { timeout: 30000 }).catch(() => {});
    if (!await p.evaluate(() => !!(window.__route && window.__route.bot))) { ok('big DeskBot exists', false, 'window.__route.bot missing'); await p.close(); return; }
    // u = how far through the timeline section the page is (0 at its start, 1 at its end)
    const at = async (u) => { await p.evaluate((u) => { const s = document.getElementById('timeline'), top = s.getBoundingClientRect().top + scrollY; scrollTo({ top: top + u * (s.offsetHeight - innerHeight), behavior: 'instant' }); }, u); await sleep(1800); };
    const st = () => p.evaluate(() => { const R = window.__route, c = window.__cc.camera, bp = R.bot.getWorldPosition(R.bot.position.clone());
      return { vis: R.bot.visible, scale: R.bot.scale.x, roam: window.__scene.getObjectByName('deskbot-roamer').scale.x, s: R.s, pos: bp.toArray(), cam: c.position.toArray(),
        lit: R.pads.map((d) => !!d.userData.lit), trace: R.trace.visible, col: R.trace.material.uniforms.uColor.value.toArray(),
        tags: [...document.querySelectorAll('#tags .tag')].filter((t) => t.classList.contains('on') || (t.style.opacity !== '0' && t.style.visibility !== 'hidden' && t.offsetParent && getComputedStyle(t).opacity > 0.1)).length,
        yb: document.querySelectorAll('#tlYears button').length }; });
    await toStop(p, 0); await sleep(1200);
    const off = await st();
    ok('big DeskBot hidden away from the timeline', !off.vis, JSON.stringify(off.vis));
    await at(0.15); const a = await st();
    await at(0.7); const c = await st();
    ok('big DeskBot is big and twice a roaming one', a.scale >= 2.2 && a.scale > a.roam * 2, `${a.scale} vs ${a.roam}`);
    ok('it moves forward with the scroll', a.vis && c.vis && c.s > a.s + 0.2, JSON.stringify([a.s, c.s]));
    ok('the trace glows neon blue', a.trace && a.col[2] > 0.8 && a.col[2] > a.col[0] * 2, JSON.stringify(a.col));
    ok('pads light as it passes', c.lit[0] && !c.lit[c.lit.length - 1] && c.lit.filter(Boolean).length > a.lit.filter(Boolean).length, JSON.stringify([a.lit, c.lit]));
    ok('the camera follows from behind and above', Math.hypot(c.cam[0] - c.pos[0], c.cam[2] - c.pos[2]) < 3.5 && c.cam[1] > c.pos[1] + 0.6, JSON.stringify([c.cam, c.pos]));
    ok('one caption at most', c.tags <= 1, String(c.tags));
    ok('a year bar', c.yb >= 5, String(c.yb));
    // a year jumps the route to its first milestone
    await p.click('#tlYears button[data-year="2024"]');
    const k24 = await p.evaluate(() => window.__route.years.indexOf('2024'));
    // the page jumps back from 0.7 and the bot drives back to its pad: its pad is lit already, so wait
    // (up to 10 s at SwiftShader's frame rate) for the later pads to go dark
    let y = await st();
    for (let i = 0; i < 20 && !(y.lit[k24] && !y.lit[k24 + 2]); i++) { await sleep(500); y = await st(); }
    // 2024 has two milestones (k24, k24 + 1); the 2025 one is not reached yet
    ok('year button jumps to its milestone', k24 > 0 && y.lit[k24] && !y.lit[k24 + 2], JSON.stringify([k24, y.lit]));
    ok('no page errors (route)', !p.errs.length, p.errs.join(' | '));
    await p.close();
  },
  // the awards and jobs chapters (site7 writes them into public/lab.html): no line said twice, one action per award, short job notes
  async copy(b) {
    const p = await open(b);
    const r = await p.evaluate(() => ({
      alts: [...document.querySelectorAll('.xch img')].map((i) => i.alt).filter(Boolean),
      acts: [...document.querySelectorAll('.win .actions')].map((a) => a.querySelectorAll('a').length),
      res: [...document.querySelectorAll('.win')].map((w) => (w.querySelector('.res') || {}).textContent || ''),
      bullets: [...document.querySelectorAll('#experience li')].length,
      jobs: [...document.querySelectorAll('#experience .job, #experience article')].length,
    }));
    ok('pictures carry no repeated text', r.alts.length === 0, JSON.stringify(r.alts));
    ok('one action per award', r.acts.length === 4 && r.acts.every((n) => n === 1), JSON.stringify(r.acts));
    ok('each award shows its result', r.res.length === 4 && r.res.every(Boolean), JSON.stringify(r.res));
    ok('two notes per job', r.jobs > 0 && r.bullets <= r.jobs * 2, JSON.stringify(r));
    await p.close();
  },
  // the lab bar stays on screen and clear of an open project panel, at every width that puts the panel at the side
  async barfit(b) {
    for (const [w, h, touch] of [[426, 844, true], [390, 844, true], [354, 780, true], [780, 354, true], [913, 323, true], [952, 427, true], [900, 700, false], [861, 700, false], [1024, 768, true], [1280, 800, false], [1440, 900, false]]) {
      const p = await open(b, { viewport: { width: w, height: h }, touch });
      await toStop(p, 1); await p.waitForFunction(() => document.body.classList.contains('lp-open'), null, { timeout: 15000 }).catch(() => {}); await sleep(900);
      const r = await p.evaluate(() => { const a = document.getElementById('labbar').getBoundingClientRect(), q = document.getElementById('lpanel').getBoundingClientRect(); return { open: document.body.classList.contains('lp-open'), l: Math.round(a.left), r: Math.round(a.right), t: Math.round(a.top), b: Math.round(a.bottom), pl: Math.round(q.left), pt: Math.round(q.top), pb: Math.round(q.bottom), side: q.left > innerWidth / 2 }; });
      const clear = r.r <= r.pl + 4 || r.b <= r.pt || r.t >= r.pb || !r.side;
      ok(`bar fits at ${w}x${h}`, r.open && r.l >= 0 && r.r <= w && clear, JSON.stringify(r));
      await p.close();
    }
  },
  async deskbot(b) {
    const setups = [
      { viewport: { width: 1440, height: 900 }, touch: false, count: 4, label: 'desktop' },
      { viewport: { width: 412, height: 915 }, touch: true, count: 1, label: 'phone' }
    ];
    for (const { viewport, touch, count, label } of setups) {
      const p = await open(b, { viewport, touch, settle: 0 });
      try {
        await p.waitForFunction((count) => {
          const scene = window.__scene;
          const roots = scene.getObjectsByProperty('name', 'db_root');
          return roots.some((root) => root.getWorldPosition(root.position.clone()).y > 0.7)
            && scene.getObjectsByProperty('name', 'deskbot-roamer').length === count;
        }, count, { timeout: 15000 });
        ok(`desk bot and ${count} roamers (${label})`, true);
        await toStop(p, 0);
        await sleep(10000);
        const floor = await p.evaluate(() => {
          const room = window.__room;
          const walls = [...room.walls, ...room.walkables.slice(1)].map((wall) => new window.__THREE_Box3().setFromObject(wall));
          const bots = window.__scene.getObjectsByProperty('name', 'deskbot-roamer');
          return bots.map((bot) => {
            const { x, z } = bot.getWorldPosition(bot.position.clone());
            const clearance = Math.min(...walls.map(({ min, max }) =>
              Math.hypot(Math.max(min.x - x, x - max.x, 0), Math.max(min.z - z, z - max.z, 0))));
            return { x, z, clearance };
          });
        });
        // the bots share the lite model: the whole lab stays under a draw-call budget (the room alone is about 41)
        const calls = await p.evaluate(() => window.__renderer.info.render.calls);
        ok(`lab draw calls in budget (${label})`, calls <= (count > 1 ? 360 : 200), `${calls} calls`);
        ok(`roamers stay in bounds with wall and bench clearance (${label})`,
          floor.length === count && floor.every(({ x, z, clearance }) =>
            x >= -2.8 && x <= 2.8 && z >= -2 && z <= 2.2 && clearance >= 0.2), JSON.stringify(floor));

        await p.locator('[data-bar="all"]').click();
        await p.locator('#lgrid [data-lp="p10"]').click();
        const panel = p.locator('#lpanel.on[data-id="p10"] #lpTitle');
        const title = await panel.textContent();
        ok(`All projects opens DeskBot (${label})`, title === 'DeskBot', title);
        if (!touch) {
          // the "drag to turn" hint stays clear of the chapter caption
          await p.evaluate(() => { location.hash = '#/projects/deskbot'; }); await sleep(3000);
          await p.locator('#proj [data-goto="explode"]').first().click();
          await p.waitForFunction(() => document.getElementById('spinhint').classList.contains('on'), null, { timeout: 20000 }).catch(() => {});
          const hit = await p.evaluate(() => {
            const a = document.getElementById('spinhint').getBoundingClientRect(), b = document.getElementById('plabel').getBoundingClientRect();
            return { on: document.getElementById('spinhint').classList.contains('on'), overlap: a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom };
          });
          ok('spin hint clear of the caption (desktop)', hit.on && !hit.overlap, JSON.stringify(hit));
        }
        if (touch) {
          // a tapped chip lights as soon as the page stops on its section, not when the camera catches up
          await p.evaluate(() => { location.hash = '#/projects/deskbot'; }); await sleep(3000);
          await p.tap('#chips [data-goto="explode"]');
          await p.waitForFunction(() => { const y = scrollY, w = window.__lastY; window.__lastY = y; return w === y && y > 0; }, null, { polling: 300, timeout: 10000 });
          await sleep(400);
          const lit = await p.evaluate(() => (document.querySelector('#chips [aria-selected="true"]') || {}).dataset?.goto);
          ok('tapped chip lights its tab (phone)', lit === 'explode', `lit ${lit}`);
        }
      } catch (error) {
        ok(`DeskBot flow (${label})`, false, error.message);
      } finally {
        ok(`no page errors (DeskBot ${label})`, !p.errs.length, p.errs.join(' | '));
        await p.context().close();
      }
    }
  },

  async pilot(b) {
    const S = (p) => p.evaluate(() => { const P = window.__pilot && window.__pilot.PILOT; if (!P) return null; const d = window.__room.nodes.ba_drone, w = d.getWorldPosition(d.position.clone()), c = window.__cc.camera.position; return { craft: P.craft, x: w.x, y: w.y, z: w.z, yaw: P.yaw, cam: c.distanceTo(w), entered: document.body.classList.contains('entered') }; });
    const hold = async (p, key, ms) => { await p.keyboard.down(key); await sleep(ms); await p.keyboard.up(key); await sleep(300); };
    // inside the lab, at the drone's view, a click on the drone takes control
    const takeByClick = async (p, tap) => {
      await p.evaluate(() => { window.__nav.enterLab(); const N = window.__nav; N.go(N.views.findIndex((v) => v.id === 'ba'), true); }); await sleep(1500);
      const pt = await p.evaluate(() => { const d = window.__room.nodes.ba_drone, w = d.getWorldPosition(d.position.clone()).project(window.__cc.camera); return { x: (w.x + 1) / 2 * innerWidth, y: (1 - w.y) / 2 * innerHeight }; });
      if (tap) await p.touchscreen.tap(pt.x, pt.y); else await p.mouse.click(pt.x, pt.y);
      await sleep(1800);
    };
    let p = await open(b); await toStop(p, 1); await sleep(2000);
    if (!await p.evaluate(() => !!window.__pilot)) { ok('take control', false, 'window.__pilot is undefined'); await p.close(); return; }
    await takeByClick(p, false);
    const s0 = await S(p);
    ok('take control', s0.craft === 'drone' && s0.entered, JSON.stringify(s0));
    const fwd = await p.evaluate(() => window.__pilot.fwd().toArray());
    await hold(p, 'w', 1000); const s1 = await S(p);
    const along = (s1.x - s0.x) * fwd[0] + (s1.z - s0.z) * fwd[2];
    ok('fly forward', along > 0.4, `moved ${along.toFixed(2)} m along facing`);
    ok('camera follows', s1.cam > 0.8 && s1.cam < 2.0, `camera ${s1.cam.toFixed(2)} m from the drone`);
    await hold(p, 'e', 1000); const s2 = await S(p);
    await hold(p, 'q', 600); const s3 = await S(p);
    ok('climb', s2.y - s1.y > 0.3 && s3.y < s2.y - 0.1, `up ${(s2.y - s1.y).toFixed(2)}, down ${(s2.y - s3.y).toFixed(2)}`);
    // 8 s straight on: it never leaves the room, never touches a wall
    await hold(p, 'w', 8000); const s4 = await S(p);
    const wallGap = await p.evaluate(() => { const d = window.__room.nodes.ba_drone, w = d.getWorldPosition(d.position.clone()); let m = 9; window.__room.walls.forEach((o) => { const bx = new window.__THREE_Box3().setFromObject(o); m = Math.min(m, bx.distanceToPoint(w)); }); return m; });
    ok('boundary', s4.x >= -3.001 && s4.x <= 3.001 && s4.z >= -2.201 && s4.z <= 2.201 && s4.y <= 2.301 && wallGap >= 0.249, `at ${[s4.x, s4.y, s4.z].map((v) => v.toFixed(2))}, wall gap ${wallGap.toFixed(3)}`);
    await hold(p, 'q', 5000); const s5 = await S(p);
    ok('floor', s5.y >= 0.15, `y ${s5.y.toFixed(3)}`);
    // Escape once lands it (the drone glides home), twice leaves the lab
    const home = await p.evaluate(() => window.__pilot.home.toArray());
    await p.keyboard.press('Escape'); await sleep(2000);
    const s6 = await S(p), back = Math.hypot(s6.x - home[0], s6.y - home[1], s6.z - home[2]);
    await p.keyboard.press('Escape'); await sleep(800); const s7 = await S(p);
    ok('release', s6.craft === null && s6.entered && back < 0.05 && !s7.entered, `craft ${s6.craft}, ${back.toFixed(3)} m from its stand, entered after 2nd Esc ${s7.entered}`);
    ok('no page errors (pilot)', !p.errs.length, p.errs.join(' | '));
    await p.close();
    // phone: the pad's left thumb flies, its right thumb turns
    p = await open(b, { viewport: { width: 412, height: 915 }, touch: true }); await toStop(p, 1); await sleep(2000);
    await takeByClick(p, true);
    const pad = await p.evaluate(() => { const e = document.getElementById('pad'); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, vis: getComputedStyle(e).display !== 'none' && r.height > 40 }; });
    const cdp = await p.context().newCDPSession(p);
    const thumb = async (x, y, dx, dy, ms) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); for (let i = 1; i <= 6; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx * i / 6, y: y + dy * i / 6 }] }); await sleep(16); } await sleep(ms); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(300); };
    let padOk = false, why = JSON.stringify(pad);
    if (pad && pad.vis) {
      const a = await S(p); await thumb(pad.x + pad.w * 0.25, pad.y + pad.h / 2, 0, -50, 900); const c = await S(p);
      await thumb(pad.x + pad.w * 0.75, pad.y + pad.h / 2, 50, 0, 700); const d = await S(p);
      const moved = Math.hypot(c.x - a.x, c.z - a.z), turned = Math.abs(d.yaw - c.yaw);
      padOk = a.craft === 'drone' && moved > 0.2 && turned > 0.3; why += ` craft ${a.craft} moved ${moved.toFixed(2)} turned ${turned.toFixed(2)}`;
    }
    ok('touch pad', padOk, why);
    await p.close();
  }

  ,
  // the step 1 review findings (codex review of aaf88e7..a72e5cf)
  async review(b) {
    const st = (p) => p.evaluate(() => ({ y: scrollY, entered: document.body.classList.contains('entered'), on: window.__nav.enter.on, exit: !document.getElementById('exitLab').hidden, active: document.activeElement && document.activeElement.id }));
    // a case study opened from inside the lab leaves the mode, so the page scrolls again
    let p = await open(b, { viewport: { width: 1440, height: 900 }, touch: false }); await toStop(p, 1); await sleep(2000);
    await p.evaluate(() => window.__nav.enterLab()); await sleep(1200);
    await p.click('[data-bar="all"]'); await sleep(400); await p.click('#lgrid [data-lp="ne"]'); await sleep(1500);
    await p.click('#lpanel [data-lp-go]'); await sleep(2500);
    const cs = await st(p), wheelFree = await p.evaluate(() => { const e = new WheelEvent('wheel', { deltaY: 100, cancelable: true, bubbles: true }); document.body.dispatchEvent(e); return !e.defaultPrevented; });
    const route = await p.evaluate(() => window.__sp()[2]);
    ok('case study from inside unlocks', route && !cs.entered && !cs.on && !cs.exit && wheelFree, JSON.stringify({ route, cs, wheelFree }));
    await p.close();
    // the lab card, clicked before the lab: Exit goes back to that spot and to the card
    p = await open(b, { viewport: { width: 1440, height: 900 }, touch: false });
    await p.evaluate(() => { const c = document.getElementById('enterCard'); scrollTo({ top: c.getBoundingClientRect().bottom + scrollY - innerHeight + 24, behavior: 'instant' }); }); await sleep(1500);
    const pre = await p.evaluate(() => ({ y: scrollY, p: window.__p }));
    // the click may scroll the card fully into view first (it moves with the scroll): Exit returns to the spot it was clicked at
    await p.click('#enterCard'); await sleep(1500); pre.saved = await p.evaluate(() => window.__nav.enter.y); await p.keyboard.press('Escape'); await sleep(1000);
    const back = await st(p);
    ok('card entry restores', pre.p < 0.75 && !back.entered && Math.abs(pre.saved - pre.y) < 60 && Math.abs(back.y - pre.saved) < 2 && back.active === 'enterCard', JSON.stringify({ pre, back }));
    // walking views stay inside the room (the two high corner views look in from outside on purpose)
    const views = async () => p.evaluate(() => { window.__nav.build(); return window.__nav.views.filter((v) => v.id !== 'over' && v.id !== 'back' && (v.pos.x < -3.05 || v.pos.x > 3.05 || v.pos.z < -2.25 || v.pos.z > 2.45 || v.pos.y > 2.35)).map((v) => v.id + ' ' + v.pos.toArray().map((x) => x.toFixed(2))); });
    const outD = await views();
    // the drone takes off and lands from above its pad, never through the bench
    await p.evaluate(() => { const N = window.__nav; N.enterLab(); N.go(N.views.findIndex((v) => v.id === 'ba'), true); }); await sleep(1000);
    const hop = await p.evaluate(async () => {
      const P = window.__pilot, d = window.__room.nodes.ba_drone, raf = () => new Promise((r) => requestAnimationFrame(r)), S = [];
      const benches = window.__room.walkables.slice(1).map((m) => new window.__THREE_Box3().setFromObject(m));
      // at least 10 samples a run, however slow the frames (up to 8 s)
      const rec = async (ms) => { const t0 = performance.now(), n0 = S.length; while ((performance.now() - t0 < ms || S.length - n0 < 10) && performance.now() - t0 < 8000) { await raf(); S.push(d.getWorldPosition(d.position.clone())); } };
      P.take('drone'); await rec(1300);
      const home = P.home.clone(); P.PILOT.pos.set(home.x + 0.9, 0.3, home.z); P.PILOT.vel.set(0, 0, 0); await raf(); await raf();
      P.release(); await rec(1800);
      const bad = S.filter((q) => Math.hypot(q.x - home.x, q.z - home.z) > 0.05 && q.y < home.y + 0.3 && benches.some((bx) => bx.clone().expandByScalar(0.05).containsPoint(q)));
      return { n: S.length, bad: bad.slice(0, 4).map((q) => q.toArray().map((x) => x.toFixed(2)).join(',')), nbad: bad.length };
    });
    ok('drone hops from above', hop.n > 8 && !hop.nbad, JSON.stringify(hop));
    await p.close();
    p = await open(b, { viewport: { width: 412, height: 915 }, touch: true });
    const outP = await views();
    ok('walk views in the room', !outD.length && !outP.length, JSON.stringify({ desktop: outD, phone: outP }));
    // inside the lab a vertical swipe never scrolls the page
    await toStop(p, 1); await sleep(1500); await p.evaluate(() => window.__nav.enterLab()); await sleep(800);
    const ta = await p.evaluate(() => getComputedStyle(document.getElementById('stage')).touchAction);
    ok('entered blocks swipe', ta === 'none', `#stage touch-action ${ta}`);
    await p.evaluate(() => window.__nav.exitLab()); await sleep(800);
    // a tap on Pause pauses the tour on a phone
    await p.tap(tourBtn); await sleep(2500); await p.tap(tourBtn); await sleep(600);
    const ts = await p.evaluate(() => window.__tour.state);
    ok('phone pause tap', ts === 'paused', `tour ${ts}`);
    const small = await p.evaluate(() => [...document.querySelectorAll('#labbar button')].filter((e) => e.getClientRects().length).map((e) => [e.dataset.bar || e.id, e.getBoundingClientRect().height]).filter(([, h]) => h < 44));
    ok('toolbar 44 px', !small.length, JSON.stringify(small));
    const contrast = await p.evaluate(() => {
      const rgb = (c) => c.match(/[\d.]+/g).slice(0, 3).map(Number), lum = (c) => { const [r, g, b] = rgb(c).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      const out = [];
      for (const m of ['light', 'dark']) { document.documentElement.dataset.theme = m; for (const id of ['enterCard', 'enterBtn']) { const s = getComputedStyle(document.getElementById(id)), a = lum(s.color), c = lum(s.backgroundColor); out.push([m, id, +((Math.max(a, c) + 0.05) / (Math.min(a, c) + 0.05)).toFixed(2)]); } }
      return out;
    });
    ok('enter labels contrast', contrast.every((r) => r[2] >= 4.5), JSON.stringify(contrast));
    ok('no page errors (review)', !p.errs.length, p.errs.join(' | '));
    await p.close();
    // Lite has no 3D room, so no way in
    const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); await c.addInitScript(() => localStorage.setItem('lab-mode', 'lite'));
    p = await c.newPage(); await p.goto(PAGE, { waitUntil: 'load' }); await sleep(1500);
    const lite = await p.evaluate(() => ({ lite: document.body.classList.contains('lite'), shown: [...document.querySelectorAll('#enterCard, #enterBtn')].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden').map((e) => e.id) }));
    ok('lite hides enter', lite.lite && !lite.shown.length, JSON.stringify(lite));
    await p.close();
  }

  ,
  // step 3: the terminal boot, the 3D intro and its logo burst, the About panel
  async intro(b) {
    const vp = VP || { width: 1440, height: 900 };
    const fresh = async () => {
      const c = await b.newContext({ viewport: vp, isMobile: TOUCH, hasTouch: TOUCH, reducedMotion: REDUCED ? 'reduce' : 'no-preference' });
      const p = await c.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message));
      await p.goto(PAGE, { waitUntil: 'domcontentloaded' }); return p;
    };
    const bootOn = (p) => p.evaluate(() => { const e = document.getElementById('boot'); return !!e && !e.hidden && getComputedStyle(e).display !== 'none'; });
    let p = await fresh();
    const shown = await bootOn(p);
    await p.waitForFunction(() => /whoami/.test(document.querySelector('#boot pre').textContent), null, { timeout: 5000 }).catch(() => {});
    const typed = await p.evaluate(() => (document.querySelector('#boot pre') || {}).textContent || '');
    const gone = await p.waitForFunction(() => document.getElementById('boot').hidden, null, { timeout: 6000 }).then(() => true, () => false);
    ok('boot types whoami', shown && /whoami/.test(typed) && gone, JSON.stringify({ shown, typed: typed.slice(0, 60), gone }));
    await p.reload({ waitUntil: 'domcontentloaded' }); await sleep(300);
    ok('return visit skips boot', !await bootOn(p), 'boot showed again');
    const q = await fresh(); await sleep(300); await q.keyboard.press('Enter'); await sleep(600);
    ok('key skips boot', !await bootOn(q), 'boot still on 600 ms after a key'); await q.close();
    ok('hero is first, followed by Meet Charan', await p.evaluate(() => {
      const hero = document.querySelector('section');
      return hero.matches('.hero#top') && hero.nextElementSibling.id === 'intro' &&
        document.querySelector('#intro + #about + main > section').id === 'lab';
    }), 'expected hero, intro, About dialog and lab in that order');
    ok('veil covers the hero', await p.evaluate(() => {
      const veil = getComputedStyle(document.getElementById('veil'));
      return veil.opacity === '1' && veil.clipPath === 'none';
    }), 'canvas exposed at the top of the hero');
    // the slides follow the scroll
    await p.waitForFunction(() => window.__intro, null, { timeout: 60000 });
    const at = async (f, ms = 500) => {
      await p.evaluate((f) => {
        const s = document.getElementById('intro');
        const height = s.querySelector('.intro-pin').offsetHeight;
        scrollTo({ top: s.offsetTop + f * (s.offsetHeight - height), behavior: 'instant' });
      }, f);
      await sleep(ms);
      // the fade runs on drawn frames: wait (up to 5 s) until the slide the page chose is the one fully shown
      const shown = () => p.evaluate(() => [...document.querySelectorAll('.islide')]
        .find((slide) => Number(getComputedStyle(slide).opacity) > 0.95)?.dataset.s);
      for (let i = 0; i < 25 && await shown() !== await p.evaluate(() => document.getElementById('intro').dataset.slide); i++) await sleep(200);
      return shown();
    };
    const slides = [await at(0.05), await at(0.37), await at(0.69), await at(0.88)];
    ok('slides follow scroll', slides.join() === '0,1,2,3', slides.join());
    await at(0.37);
    await p.waitForFunction(() => window.__intro?.objects.length === 5, null, { timeout: 60000 });
    const objects = () => p.evaluate(() => window.__intro.objects.map((m) => {
      const v = m.position.clone().project(window.__intro.cam);
      return { id: m.name, visible: m.visible, x: v.x, y: v.y, z: v.z };
    }));
    const work = await objects();
    ok('five work objects on screen', work.map((m) => m.id).sort().join() === 'ba,de,or,p10,thz' &&
      work.every((m) => m.visible && Math.abs(m.x) < 1 && Math.abs(m.y) < 1 && Math.abs(m.z) < 1), JSON.stringify(work));
    ok('intro draw budget', await p.evaluate(() => window.__intro.calls <= 60), 'more than 60 intro draw calls in the work slide');
    if (REDUCED) {
      const still = await objects();
      await at(0.44);
      ok('reduced motion holds objects still', JSON.stringify(still) === JSON.stringify(await objects()), 'an object moved while scrolling the work slide');
    }

    // the DeskBot's button sits on the model (introConnect places it each frame): aim at the button itself
    await p.waitForFunction(() => { const b = document.querySelector('[data-intro-model="p10"]'); return b && !b.hidden && b.getBoundingClientRect().width > 0; }, null, { timeout: 10000 }).catch(() => {});
    const box = await p.locator('[data-intro-model="p10"]').boundingBox();
    const x = box.x + box.width / 2, y = box.y + box.height / 2;
    if (TOUCH) {
      await p.touchscreen.tap(x, y);
      ok('tap reveals DeskBot', await p.locator('[data-intro-model="p10"]').getAttribute('data-tip') === 'true', 'project name did not appear');
      await p.touchscreen.tap(x, y);
    } else {
      await p.mouse.move(x, y);
      await p.mouse.click(x, y);
    }
    ok('DeskBot opens its case study', await p.evaluate(() => location.hash.includes('/projects/deskbot') && document.body.classList.contains('proj')), 'DeskBot case study did not open');
    const caseIntro = await p.evaluate(() => getComputedStyle(document.getElementById('intro')).display);
    ok('case page hides intro', caseIntro === 'none', 'intro display ' + caseIntro);
    await p.goBack({ waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => !document.body.classList.contains('proj'));

    await p.waitForFunction(() => window.__intro?.badges.length === 7, null, { timeout: 60000 });
    let near = Infinity;
    for (const f of [0.53, 0.55, 0.57, 0.59, 0.61, 0.63, 0.65]) {
      await at(f, 250);
      near = Math.min(near, await p.evaluate(() => Math.min(...window.__intro.badges
        .filter((m) => m.visible).map((m) => m.position.distanceTo(window.__intro.cam.position)))));
    }
    ok(REDUCED ? 'badges stay back' : 'badges pop out', REDUCED ? near >= 9 : near < 5, `closest ${near.toFixed(2)} m`);
    await at(0.73);
    const bd = await p.evaluate(() => window.__intro.badges.map((m) => {
      const v = m.position.clone().project(window.__intro.cam);
      return [m.visible, v.x, v.y, v.z];
    }));
    ok('badges land on screen', bd.length === 7 && bd.every(([vis, x, y, z]) => vis && Math.abs(x) < 0.97 && Math.abs(y) < 0.97 && Math.abs(z) < 1), JSON.stringify(bd));
    ok('intro draws', await p.evaluate(() => window.__intro.drawn > 0), 'no intro frames drawn');
    // the About panel opens, Escape closes it, focus comes back
    await p.click('#aboutBtn'); await sleep(500);
    const open1 = await p.evaluate(() => { const d = document.getElementById('about'); return d.open && /Grundfos/.test(d.textContent) && /SSN/.test(d.textContent); });
    await p.keyboard.press('Escape'); await sleep(400);
    const shut = await p.evaluate(() => !document.getElementById('about').open && document.activeElement.id === 'aboutBtn');
    ok('about panel', open1 && shut, JSON.stringify({ open1, shut }));

    const seam = async (offset) => {
      await p.evaluate((offset) => {
        const lab = document.getElementById('lab');
        scrollTo({ top: lab.getBoundingClientRect().top + scrollY + offset, behavior: 'instant' });
      }, offset);
      await sleep(500);
      return p.evaluate(() => {
        const { labCam, labStart } = window.__intro;
        return { error: labCam.position.distanceTo(labStart().pos), pos: labCam.position.toArray(),
          veil: Number(getComputedStyle(document.getElementById('veil')).opacity) };
      });
    };
    const before = await seam(-8), after = await seam(8);
    const jump = Math.hypot(...after.pos.map((x, i) => x - before.pos[i]));
    ok('intro reaches lab overview and lifts veil', before.error < 0.3 && before.veil < 0.01, JSON.stringify(before));
    ok('camera crosses into the lab without a jump', jump < 0.5, `camera moved ${jump.toFixed(3)} m`);
    // the ending: the contact card is the same terminal, and types the ASCII sign-off when it comes into view
    await p.evaluate(() => document.getElementById('contact').scrollIntoView({ behavior: 'instant' }));
    await p.waitForFunction(() => document.getElementById('contact').classList.contains('typed'), null, { timeout: 12000 }).catch(() => {});
    const end = await p.evaluate(() => { const pre = document.querySelector('#contact .ascii'); return pre ? { text: pre.textContent, done: document.getElementById('contact').classList.contains('typed') } : null; });
    ok('ending types ascii', end && end.done && /\|____/.test(end.text) && /build --together/.test(end.text), JSON.stringify(end));
    // the phone layout only (intro.css: max-width 860px, or a landscape phone under 500 px high); a tablet in landscape keeps the desktop layout
    if (TOUCH && await p.evaluate(() => matchMedia('(max-width: 860px), (max-height: 500px) and (orientation: landscape)').matches)) {
      await at(0.37);
      ok('phone puts the photo above the work text', await p.evaluate(() => {
        const photo = document.getElementById('introPhoto').getBoundingClientRect();
        const copy = document.querySelector('#intro [data-s="1"]').getBoundingClientRect();
        return photo.bottom < copy.top && copy.bottom < innerHeight;
      }), 'photo and work text overlap or the text runs off screen');
    }
    ok('no page errors (intro)', !p.errs.length, p.errs.join(' | '));
    await p.close();
  }

};

(async () => {
  if (!SUITES[suite]) { console.log('suites: ' + Object.keys(SUITES).join(', ')); process.exit(2); }
  let b;
  try {
    b = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
    await SUITES[suite](b);
  } catch (e) {
    ok(b ? 'suite ran' : 'Chrome launch', false, e.message.split('\n').slice(0, b ? 12 : 1).join(' / '));
  } finally {
    await b?.close();
  }
  const f = results.filter((r) => !r).length; console.log(`${results.length - f}/${results.length} passed`); process.exit(f ? 1 : 0);
})();
