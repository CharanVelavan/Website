// node design/prototype/tools/outlines.js [url=http://localhost:3000/]: traces the opening's five floating objects, at rest
// and through the opening's own camera, into v7/intro-outlines.html: the outlines that stand in for them while the lab
// loads. Run it against the built site, and again whenever introModels (v7/intro-models.js), the intro camera or the baked
// room changes. Units: 1000 is the object's largest side, from its centre.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const url = process.argv[2] || 'http://localhost:3000/';
const out = path.join(__dirname, '../v7/intro-outlines.html');
// views: the desktop set (the shape of a laptop's browser window), and the phone one (a wider lens, so the outer objects lean more)
const VIEWS = { desk: [1440, 800], phone: [390, 844] };

// the mask's border as closed loops of pixel corners: filled pixels keep to the right of each step
function loops(mask, W, H) {
  const on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && mask[y * W + x], next = new Map(), key = (x, y) => y * (W + 1) + x;
  const edge = (x0, y0, x1, y1) => { const k = key(x0, y0); if (!next.has(k)) next.set(k, []); next.get(k).push([x1, y1]); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (on(x, y)) {
    if (!on(x, y - 1)) edge(x, y, x + 1, y); if (!on(x + 1, y)) edge(x + 1, y, x + 1, y + 1);
    if (!on(x, y + 1)) edge(x + 1, y + 1, x, y + 1); if (!on(x - 1, y)) edge(x, y + 1, x, y);
  }
  const all = [];
  for (const [k, list] of next) while (list.length) {
    const start = [k % (W + 1), Math.floor(k / (W + 1))], loop = [start]; let p = list.pop();
    while (p[0] !== start[0] || p[1] !== start[1]) { loop.push(p); p = next.get(key(...p)).pop(); }
    all.push(loop);
  }
  return all;
}
const area = (l) => Math.abs(l.reduce((a, [x, y], i) => { const [u, v] = l[(i + 1) % l.length]; return a + x * v - u * y; }, 0) / 2);
// Douglas-Peucker: drop the points that lie within e of the line between their neighbours
function simplify(pts, e) {
  if (pts.length < 3) return pts;
  const [ax, ay] = pts[0], [bx, by] = pts[pts.length - 1], len = Math.hypot(bx - ax, by - ay); let far = 0, at = 0;
  for (let i = 1; i < pts.length - 1; i++) { const [x, y] = pts[i], d = len ? Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / len : Math.hypot(x - ax, y - ay); if (d > far) { far = d; at = i; } }
  return far <= e ? [pts[0], pts[pts.length - 1]] : [...simplify(pts.slice(0, at + 1), e).slice(0, -1), ...simplify(pts.slice(at), e)];
}
const simplifyLoop = (l, e) => { const m = l.length >> 1; return [...simplify(l.slice(0, m + 1), e).slice(0, -1), ...simplify([...l.slice(m), l[0]], e).slice(0, -1)]; };

(async () => {
  const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome', args: ['--use-angle=metal', '--enable-gpu'] }), sets = {};
  for (const [view, [width, height]] of Object.entries(VIEWS)) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    await page.route(url, async (route) => {
      const response = await route.fetch(); let body = await response.text();
      for (const [a, b] of [['const INTRO = {', 'const INTRO = window.__intro = {'], ['function introFadeMaterial(', 'window.__trace = { renderer, presentDeskBot };\nfunction introFadeMaterial(']]) { if (!body.includes(a)) throw new Error('not in the page: ' + a); body = body.replace(a, b); }
      await route.fulfill({ response, body });
    });
    await page.goto(url);
    await page.waitForFunction(() => window.__intro?.objects.length === 5 && window.__intro.objects.every((o) => o.userData.pixels > 0), null, { timeout: 30000 });
    const K = 4; // pixels traced per CSS pixel
    const shots = await page.evaluate(async (K) => {
      const THREE = await import('three'), { renderer, presentDeskBot } = window.__trace, { objects, cam } = window.__intro, W = innerWidth, H = innerHeight;
      const stage = document.querySelector('.intro-stage').getBoundingClientRect(), pin = document.querySelector('.intro-pin').getBoundingClientRect(), phone = matchMedia('(max-width: 860px), (max-height: 500px) and (orientation: landscape)').matches;
      const white = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, toneMapped: false }), res = [];
      for (const model of objects) {
        const d = model.userData, { spec } = d, home = model.parent, scene = new THREE.Scene(), cam2 = cam.clone(); cam2.clearViewOffset();
        scene.overrideMaterial = white; scene.add(model); model.visible = true;
        model.position.copy(d.rest); model.quaternion.copy(d.rotation); model.scale.setScalar(d.pixels);
        if (d.bot) presentDeskBot(d.bot, 1, 0, 0, 0); // as he stands about a second in, when he lands
        // one square round the object, K times the page's size
        const unit = (phone ? Math.min(stage.width * 0.19, stage.height * 0.29) : Math.min(stage.width * 0.23, stage.height * 0.28)) * spec.size;
        const cx = stage.left + stage.width * spec.x, cy = stage.top - pin.top + stage.height * spec.y, side = Math.ceil(unit * 1.7), n = side * K;
        cam2.setViewOffset(W, H, cx - side / 2, cy - side / 2, side, side);
        const rt = new THREE.WebGLRenderTarget(n, n), px = new Uint8Array(n * n * 4), color = renderer.getClearColor(new THREE.Color()).clone(), alpha = renderer.getClearAlpha();
        renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, cam2);
        renderer.readRenderTargetPixels(rt, 0, 0, n, n, px); renderer.setRenderTarget(null); renderer.setClearColor(color, alpha); rt.dispose();
        // the object as it is drawn, for the lines inside the outline
        const rt2 = new THREE.WebGLRenderTarget(n, n, { samples: 4 }), lit = new Uint8Array(n * n * 4), seen = home.children.map((o) => [o, o.visible]), bg = home.background;
        home.add(model); home.background = null; home.children.forEach((o) => { if (o !== model && !o.isLight) o.visible = false; });
        renderer.setRenderTarget(rt2); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(home, cam2); renderer.readRenderTargetPixels(rt2, 0, 0, n, n, lit);
        renderer.setRenderTarget(null); renderer.setClearColor(color, alpha); rt2.dispose(); home.background = bg; seen.forEach(([o, v]) => { o.visible = v; });
        let tone = ''; for (let y = n - 1; y >= 0; y--) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; tone += String.fromCharCode(Math.round(255 * Math.pow((lit[i] * 0.21 + lit[i + 1] * 0.72 + lit[i + 2] * 0.07) / 255, 1 / 2.2))); }
        let bits = ''; for (let y = n - 1; y >= 0; y--) for (let x = 0; x < n; x++) bits += px[(y * n + x) * 4] > 127 ? 1 : 0;
        res.push({ id: spec.id, x: spec.x, y: spec.y, size: spec.size, unit, n, bits, tone });
      }
      return res;
    }, K);
    sets[view] = shots.map(({ id, x, y, size, unit, n, bits, tone }) => {
      const s = 1000 / (unit * K), keep = loops(Uint8Array.from(bits, Number), n, n).filter((l) => area(l) > (unit * K) ** 2 * 0.0006);
      const mask = Uint8Array.from(bits, Number), line = (ls, e) => ls.map((l) => 'M' + simplifyLoop(l, e).map(([a, b]) => `${Math.round((a - n / 2) * s)} ${Math.round((b - n / 2) * s)}`).join('L') + 'Z').join('');
      // inside: blur the tones a little, split them in two (Otsu), and keep the larger patches that don't touch the border
      const R = Math.round(unit * K * 0.006), sum = new Float64Array((n + 1) * (n + 1)), blur = new Float32Array(n * n);
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) sum[(j + 1) * (n + 1) + i + 1] = tone.charCodeAt(j * n + i) + sum[j * (n + 1) + i + 1] + sum[(j + 1) * (n + 1) + i] - sum[j * (n + 1) + i];
      for (let j = R; j < n - R - 1; j++) for (let i = R; i < n - R - 1; i++) blur[j * n + i] = (sum[(j + R + 1) * (n + 1) + i + R + 1] - sum[(j - R) * (n + 1) + i + R + 1] - sum[(j + R + 1) * (n + 1) + i - R] + sum[(j - R) * (n + 1) + i - R]) / (2 * R + 1) ** 2;
      const hist = new Array(256).fill(0); for (let i = 0; i < n * n; i++) if (mask[i]) hist[Math.round(blur[i])]++;
      const total = hist.reduce((a, b) => a + b), mean = hist.reduce((a, b, i) => a + b * i, 0) / total; let w = 0, m = 0, best = 0, cut = 128;
      hist.forEach((h, i) => { w += h / total; m += h * i / total; const v = w > 0 && w < 1 ? (mean * w - m) ** 2 / (w * (1 - w)) : 0; if (v > best) { best = v; cut = i; } });
      const inner = loops(Uint8Array.from(mask, (on, i) => on && blur[i] > cut ? 1 : 0), n, n).filter((l) => area(l) > (unit * K) ** 2 * 0.0016);
      const detail = view === 'desk' ? line(inner, 0.004 * unit * K) : '';
      const d = keep.map((l) => 'M' + simplifyLoop(l, 0.9 * K / 2).map(([a, b]) => `${Math.round((a - n / 2) * s)} ${Math.round((b - n / 2) * s)}`).join('L') + 'Z').join('');
      return { id, x, y, size, d, detail };
    });
    await page.close();
  }
  await browser.close();
  const order = sets.desk.map((o) => o.id).sort();
  const svg = order.map((id) => {
    const a = sets.desk.find((o) => o.id === id), b = sets.phone.find((o) => o.id === id), set = (o, k) => `<g class="${k}"><path class="dash" d="${o.d}"/><path class="full" d="${o.d}"/>${o.detail ? `<path class="in" d="${o.detail}"/>` : ''}</g>`;
    return `<svg data-outline="${id}" viewBox="-500 -500 1000 1000" style="--x:${+(a.x * 100).toFixed(2)}%;--y:${+(a.y * 100).toFixed(2)}%;--s:${a.size}">${set(a, 'wide')}${set(b, 'slim')}</svg>`;
  }).join('\n');
  fs.writeFileSync(out, svg + '\n'); console.log(out, svg.length, 'bytes', order.join(' '));
})().catch((e) => { console.error(e); process.exitCode = 1; });
