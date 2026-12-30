// ===================== the hero's living background, in ASCII =====================
// One world behind the floating objects: a calm sea along the bottom, a 5G router whose radio waves ripple across it,
// and a drone swarm that draws shapes.
const FIELD = (() => {
  const quad = new THREE.PlaneGeometry(2, 2), GW = 24, GH = 40;
  const sheet = document.createElement('canvas'); sheet.width = GW * ASCII.length; sheet.height = GH;
  { const c = sheet.getContext('2d'); c.font = '600 34px ui-monospace, "SF Mono", Menlo, monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; [...ASCII].forEach((ch, i) => c.fillText(ch, (i + 0.5) * GW, GH / 2 + 1)); }
  const atlas = new THREE.CanvasTexture(sheet); atlas.flipY = false; atlas.generateMipmaps = false; atlas.minFilter = THREE.LinearFilter;
  const u = {
    atlas: { value: atlas }, cells: { value: null }, grid: { value: new THREE.Vector2(1, 1) }, cell: { value: new THREE.Vector2(10, 17) },
    H: { value: 1 }, top: { value: 0 }, dpr: { value: 1 }, fade: { value: 0 }, bg: { value: new THREE.Color() }, ink: { value: new THREE.Color() }, blue: { value: new THREE.Color() }
  };
  const wave = { x: 0, y: 0, r: -1 }; // the radio wave on its way out: where from, and how far it has got
  const vertexShader = 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }';
  const common = `precision highp float; uniform sampler2D atlas, cells; uniform vec2 grid, cell; uniform vec3 bg, ink, blue; uniform float H, top, dpr, fade;
    vec2 at(){ return vec2(gl_FragCoord.x / dpr, H - gl_FragCoord.y / dpr - top); }
    float glyph(float i, vec2 f){ return texture2D(atlas, vec2((i + clamp(f.x, .03, .97)) / ${ASCII.length}., f.y)).a; }`;
  const back = new THREE.Mesh(quad, new THREE.ShaderMaterial({ uniforms: u, vertexShader, depthTest: false, depthWrite: false, fragmentShader: common + `
    void main(){ vec2 p = at() / cell, c = floor(p); vec4 d = texture2D(cells, (c + .5) / grid);
      float lit = d.b, a = glyph(floor(d.r * 255. + .5), p - c) * d.g * fade * mix(.44, .95, lit);
      gl_FragColor = vec4(mix(bg, mix(ink, blue, lit), a), 1.); }` }));
  back.frustumCulled = false; back.renderOrder = -10; introScene.add(back);
  let g = null, data = null, tex = null, W = 0, H = 0, cw = 10, ch = 17, holes = [], last = 0, born = 0, gap = null;
  const raw = (c, v) => c.set(v).convertLinearToSRGB();
  function colours() { raw(u.bg.value, css('--bg')); raw(u.ink.value, css('--ink')); raw(u.blue.value, css('--ac')); }
  colours(); themeHooks.push(colours); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', colours);

  // the text keeps its own clear space, and the swarm uses what is left above it
  function measure(pin) {
    const r = document.createRange(), phone = narrow(); holes = [[0, 0, W, 58]]; // the header's row
    for (const el of introEl.querySelectorAll('.iname, .isub, .scout-home, .icreds li, .iscroll')) {
      r.selectNodeContents(el); const b = r.getBoundingClientRect(); if (b.width) holes.push([phone && !el.closest('.intro-foot') ? 0 : b.left - 16, b.top - pin.top - 6, phone && !el.closest('.intro-foot') ? W : b.right + 16, b.bottom - pin.top + 6]);
    }
    const text = holes.slice(1, -1); if (!phone) holes.push([0, Math.min(...text.map((q) => q[1])), Math.max(...text.map((q) => q[2])), Math.max(...text.map((q) => q[3]))]); // no wave crosses the text
    const name = introEl.querySelector('.iname').getBoundingClientRect(), y0 = 62, y1 = holes[1][1];
    gap = !narrow() && y1 - y0 > 120 ? { x: name.left + 130, y: (y0 + y1) / 2 - ch / 2 } : null;
  }
  function resize(pin) {
    W = innerWidth; H = innerHeight; [cw, ch] = narrow() ? [7, 11] : [8, 13];
    g = asciiGrid(Math.ceil(W / cw), Math.ceil(H / ch)); data = new Uint8Array(g.cols * g.rows * 4);
    tex?.dispose(); tex = new THREE.DataTexture(data, g.cols, g.rows); tex.magFilter = tex.minFilter = THREE.NearestFilter;
    u.cells.value = tex; u.grid.value.set(g.cols, g.rows); u.cell.value.set(cw, ch); u.H.value = H; measure(pin);
  }
  const put = (x, y, mark, tone, lit) => {
    const c = Math.floor(x / cw), r = Math.floor(y / ch); if (c < 0 || r < 0 || c >= g.cols || r >= g.rows) return;
    const i = r * g.cols + c; if (tone < g.tone[i] && lit <= g.blue[i]) return; g.glyph[i] = asciiAt[mark]; g.tone[i] = tone; g.blue[i] = lit;
  };

  // ---------- the swarm: loose flight, then a shape, then away again ----------
  const SHAPES = [['.###..#...#', '#...#.#...#', '#.....#...#', '#.....#...#', '#.....#...#', '#...#..#.#.', '.###....#..'],
    ['#####..###.', '#.....#...#', '####..#....', '....#.#.###', '....#.#...#', '#...#.#...#', '.###...###.'],
    ['###.....###', '.#.......#.', '..#.###.#..', '...#####...', '..#.###.#..', '.#.......#.', '###.....###']]
    .map((s) => s.flatMap((line, y) => [...line].flatMap((c, x) => c === '#' ? [[x - 5, y - 3]] : [])));
  const swarm = Array.from({ length: Math.max(...SHAPES.map((s) => s.length)) }, (_, i) => ({ x: -60 - i * 9, y: 90 + i % 7 * 16, vx: 0, vy: 0, a: seeded(i, 1) * 6.28, r: 0.4 + seeded(i, 2) }));
  const LOOP = 13;
  function flySwarm(t, dt) {
    const s = t + 5.2, turn = Math.floor(s / LOOP), k = s % LOOP, shape = SHAPES[turn % SHAPES.length], hold = gap && k > 5 && k < 10.5;
    const cx = W * (0.5 + 0.4 * Math.sin(t * 0.21 - 0.9)), cy = narrow() ? H * 0.13 : 128 + Math.sin(t * 0.5) * 30;
    swarm.forEach((d, i) => {
      const p = shape[i % shape.length];
      const tx = hold ? gap.x + p[0] * cw * 2 : cx + Math.cos(d.a + t * 0.7) * d.r * 150, ty = hold ? gap.y + p[1] * ch : cy + Math.sin(d.a * 2 + t * 0.9) * d.r * 42;
      const pull = hold ? 34 : 7, drag = 2 * Math.sqrt(pull); // critically damped, so nobody overshoots a place in the letter
      d.vx += ((tx - d.x) * pull - d.vx * drag) * dt; d.vy += ((ty - d.y) * pull - d.vy * drag) * dt; d.x += d.vx * dt; d.y += d.vy * dt;
      put(d.x + cw / 2, d.y + ch / 2, (i + Math.floor(t * 9)) % 2 ? 'x' : '+', hold ? 255 : 170, 255);
    });
  }

  // ---------- radio waves from the router, which bend round the mouse ----------
  const EVERY = 6.5, SPEED = 430, mouse = { x: -999, y: -999, on: false };
  addEventListener('pointermove', (e) => { mouse.on = e.pointerType === 'mouse'; mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { mouse.on = false; });
  const spot = V3();
  const HORIZON = () => H * (narrow() ? 0.925 : 0.765);
  const forming = (t) => { const k = (t + 5.2) % LOOP; return gap && k > 4.4 && k < 11; };
  function waves(t) {
    const keep = forming(t);
    const router = INTRO.objects.find((o) => o.name === 'or'); if (!router || !router.visible) { wave.r = -1; return; }
    spot.copy(router.position).project(introCam);
    const sx = (spot.x + 1) * W / 2 + (narrow() ? 12 : 48), sy = (1 - spot.y) * H / 2 - (narrow() ? 26 : 92), R = ((t + 5.4) % EVERY) * SPEED, reach = Math.hypot(W, H);
    wave.x = sx; wave.y = sy; wave.r = R < reach ? R : -1;
    if (R > reach) return;
    const step = 1.15 * cw;
    for (let k = 0; k < 3; k++) {
      const r = R - k * 40; if (r < 14) continue;
      const tone = 235 * (1 - k * 0.28) * Math.max(0, 1 - r / (reach * 0.8)), n = Math.ceil(6.283 * r / step);
      for (let j = 0; j < n; j++) {
        const a = j / n * 6.283; let x = sx + Math.cos(a) * r, y = sy + Math.sin(a) * r;
        if (mouse.on) { const dx = x - mouse.x, dy = y - mouse.y, d2 = dx * dx + dy * dy, push = 34 * Math.exp(-d2 / 9000) / Math.max(1, Math.sqrt(d2)); x += dx * push; y += dy * push; }
        if (y > HORIZON() - ch) continue; // from there on the water carries it
        if (keep && Math.abs(x - gap.x) < cw * 14 && Math.abs(y - gap.y) < ch * 5.5) continue; // nor the swarm's shape
        const q = Math.abs(Math.sin(a)); put(x, y, q < 0.38 ? '|' : q > 0.86 ? '-' : Math.cos(a) * Math.sin(a) > 0 ? '/' : '\\', tone, 255);
      }
    }
  }

  // ---------- one frame ----------
  function step(pin, q) {
    if (!g || W !== innerWidth || H !== innerHeight) { resize(pin); last = 0; }
    const now = performance.now(); if (!born) born = now;
    u.dpr.value = renderer.getPixelRatio(); u.top.value = pin.top;
    u.fade.value = (reduced ? 1 : Math.min(1, (now - born) / 700)) * (1 - smoothstep(q, 0.06, 0.5));
    if (reduced && last && !holesDirty) return;
    if (now - last < 40) return; // 24 a second: characters should tick, not glide
    const dt = Math.min(0.05, (now - last) / 1000), t = reduced ? 3 : (now - born) / 1000; last = now;
    if (holesDirty) { measure(pin); holesDirty = false; }
    g.glyph.fill(0); g.tone.fill(0); g.blue.fill(0);
    const hz = HORIZON(), { x: sx, y: sy, r: R } = wave, reach = Math.hypot(W, H);
    // the rings meet the water at the horizon and lie down on it; the mouse leaves its own small ripples
    drawSea(g, t, { cw, ch, horizon: hz, scale: narrow() ? 230 : 480 }, reduced ? null : (x, y) => {
      let v = 0;
      if (R > 0) { const d = Math.hypot(x - sx, hz - sy + (y - hz) * 2.3); for (let k = 0; k < 3; k++) { const o = d - R + k * 40; v += Math.exp(-(o * o) / 200) * (1 - k * 0.28); } v *= Math.max(0, 1 - R / (reach * 0.95)); }
      if (mouse.on && mouse.y > hz - 20) { const d = Math.hypot(x - mouse.x, (y - mouse.y) * 2.3); v += Math.max(0, Math.sin(d * 0.11 - t * 7)) * Math.exp(-d / 80) * 0.8; }
      return v;
    });
    if (!reduced) { waves(t); flySwarm(t, dt); }
    const SOFT = 34; // the clear space round the text has a soft edge
    for (const [x0, y0, x1, y1] of holes) for (let r = Math.max(0, Math.floor((y0 - SOFT) / ch)); r < Math.min(g.rows, (y1 + SOFT) / ch); r++) for (let c = Math.max(0, Math.floor((x0 - SOFT) / cw)); c < Math.min(g.cols, (x1 + SOFT) / cw); c++) {
      const x = (c + 0.5) * cw, y = (r + 0.5) * ch, d = Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(y0 - y, 0, y - y1)), i = r * g.cols + c;
      if (d <= 0) g.tone[i] = 0; else if (d < SOFT && y > HORIZON() - ch) g.tone[i] *= d / SOFT;
    }
    for (let i = 0, j = 0; i < g.tone.length; i++, j += 4) { data[j] = g.glyph[i]; data[j + 1] = g.tone[i]; data[j + 2] = g.blue[i]; data[j + 3] = 255; }
    tex.needsUpdate = true;
  }
  let holesDirty = false;
  new ResizeObserver(() => { holesDirty = true; }).observe(introEl.querySelector('.intro-copy'));
  document.fonts?.ready.then(() => { holesDirty = true; });
  return { step };
})();
