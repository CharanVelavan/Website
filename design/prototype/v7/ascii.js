
// ===================== a calm sea in ASCII =====================
// Cells hold a character, a strength (0 to 255) and how blue it is (0 to 255). The hero (intro-ascii.js) and the strip at
// the end of the footer draw the same water.
const ASCII = ' .:-=+*#%@|/\\x';
const asciiAt = Object.fromEntries([...ASCII].map((c, i) => [c, i]));
function asciiGrid(cols, rows) {
  const n = cols * rows;
  return { cols, rows, glyph: new Uint8Array(n), tone: new Uint8Array(n), blue: new Uint8Array(n) };
}
const seeded = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
// four swells crossing each other: kx, kz, speed, height
const SWELLS = [[0.9, 1.15, 0.8, 0.46], [-1.7, 1.5, -1.05, 0.32], [3.1, 1.9, 1.5, 0.2], [-5.2, 3.4, 2, 0.12]];
// view: cell size in px, the horizon's y, and scale, the px a thing one unit tall takes one unit away. light(x, y) adds
// to the water at a point on the screen: that is how ripples are drawn.
function drawSea(g, t, { cw, ch, horizon, scale }, light) {
  const { cols, rows, glyph, tone, blue } = g, FAR = 20;
  for (let r = Math.max(0, Math.ceil(horizon / ch)); r < rows; r++) {
    const py = (r + 0.5) * ch, sy = Math.max(0.004, (py - horizon) / scale), d = 1 / sy; if (d > FAR) continue;
    const gap = d * d * ch / scale, z = d + t * 0.3, haze = Math.min(1, (1 - d / FAR) * 1.7);
    // a swell finer than the gap between two rows would only shimmer, so it fades out with distance
    const w = SWELLS.map((s) => s[3] / (1 + (gap * s[1] * 0.45) ** 2));
    for (let c = 0; c < cols; c++) {
      const px = (c + 0.5) * cw, x = (px - cols * cw / 2) / scale * d; let h = 0, slope = 0;
      for (let k = 0; k < 4; k++) { const s = SWELLS[k], a = x * s[0] + z * s[1] + t * s[2]; h += Math.sin(a) * w[k]; slope += Math.cos(a) * w[k] * (0.5 + 0.25 * k); }
      const glow = light ? light(px, py) : 0, v = Math.min(1, Math.max(0.15, 0.38 + slope * 0.62 + h * 0.22) + glow * 0.75);
      const i = r * cols + c; glyph[i] = Math.min(7, Math.floor(v * 7.6)); tone[i] = 255 * haze * (0.3 + 0.7 * v); blue[i] = 255 * Math.min(1, glow * 1.6);
    }
  }
}

// the strip at the very end of the page: the same water, and what lands on the sign above sends a ripple through it
let splash = () => {};
function setupSeaStrip() {
  const el = document.getElementById('sea'), ctx = el.getContext('2d'), cw = 8, ch = 13, drops = [];
  let g = null, w = 0, h = 0, ink, blue, raf = 0, last = 0;
  const time = () => reduced ? 3 : performance.now() / 1000;
  function draw(t) {
    g.glyph.fill(0); g.tone.fill(0);
    while (drops.length && t - drops[0].t > 3) drops.shift();
    drawSea(g, t, { cw, ch, horizon: -4, scale: 190 }, drops.length ? (x, y) => {
      let v = 0; for (const d of drops) { const age = t - d.t, off = Math.hypot(x - d.x, y * 2.6) - age * 330; v += Math.exp(-(off * off) / 900) * (1 - age / 3); } return v;
    } : null);
    ctx.clearRect(0, 0, w, h);
    for (let lit = 0; lit < 2; lit++) {
      ctx.fillStyle = lit ? blue : ink;
      for (let i = 0; i < g.tone.length; i++) {
        if (!g.glyph[i] || (g.blue[i] > 90 ? 1 : 0) !== lit) continue;
        ctx.globalAlpha = g.tone[i] / 255 * (lit ? 0.95 : 0.4); ctx.fillText(ASCII[g.glyph[i]], i % g.cols * cw, (Math.floor(i / g.cols) + 0.5) * ch);
      }
    }
    ctx.globalAlpha = 1;
  }
  function tick(now) { raf = requestAnimationFrame(tick); if (now - last < 48) return; last = now; draw(time()); } // 20 a second
  function size() {
    if (!el.clientWidth) return;
    const dpr = Math.min(devicePixelRatio || 1, 2); w = el.clientWidth; h = el.clientHeight; el.width = w * dpr; el.height = h * dpr;
    g = asciiGrid(Math.ceil(w / cw), Math.ceil(h / ch)); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = '12px ui-monospace, "SF Mono", Menlo, monospace'; ctx.textBaseline = 'middle'; draw(time());
  }
  function colours() { const s = getComputedStyle(document.documentElement); ink = s.getPropertyValue('--ink').trim(); blue = s.getPropertyValue('--ac').trim(); if (g) draw(time()); }
  if (!reduced) splash = (clientX) => { drops.push({ x: clientX - el.getBoundingClientRect().left, t: time() }); if (drops.length > 5) drops.shift(); };
  colours(); themeHooks.push(colours); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', colours);
  new ResizeObserver(size).observe(el);
  new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); if (e.isIntersecting && !reduced) raf = requestAnimationFrame(tick); }).observe(el);
}
setupSeaStrip();
