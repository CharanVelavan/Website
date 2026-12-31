// The light/dark transitions: a different one plays on every switch. The lab (design/prototype/v7/settings.js) and the
// Next.js pages (src/lib/theme-reveal.js) share this file. The lab's Settings picks which ones are in the shuffle.
//
// The effects marked "TheUncoder" are from https://theuncoder.com/theme-transitions, published there as free, copy-ready
// code. Settings credits the author. The others are drawn from the projects in the lab.
//
// An effect is one of two kinds:
// - a reveal: `frame(t, c, E)` (with `css`, `dark`, `light`) uncovers a snapshot of the new theme over the old one
// - a cover: `flip` is the moment (0 to 1) when its drawing hides the whole page and the theme changes underneath
// `draw(layer, c)` returns a function of t that moves whatever is drawn on top. A cover always has one.
(() => {
  const E = { c: (v) => Math.min(1, Math.max(0, v)), s: (t, a, b) => E.c((t - a) / (b - a)), io: (t) => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2), o: (t) => 1 - (1 - t) ** 3 };
  const mix = (a, b, k) => a + (b - a) * k;
  const ACC = '#3F6DF5', BG = { dark: '#111111', light: '#FFFFFF' };
  const range = (n) => Array.from({ length: n }, (_, i) => i);
  const px = (v) => v.toFixed(1);
  const poly = (pts) => `polygon(${pts.map(([x, y]) => `${px(x)}px ${px(y)}px`).join(', ')})`;
  const shapes = (d) => `path("${d.join('')}")`;
  const circle = (x, y, r) => `M${px(x - r)} ${px(y)}a${px(r)} ${px(r)} 0 1 0 ${px(2 * r)} 0a${px(r)} ${px(r)} 0 1 0 ${px(-2 * r)} 0Z`;
  const svg = (layer, c, inner) => { layer.innerHTML = `<svg width="${c.W}" height="${c.H}" viewBox="0 0 ${c.W} ${c.H}" style="position:absolute;inset:0;overflow:visible">${inner}</svg>`; return layer.firstChild; };
  const at = (el, x, y, more = '') => el.setAttribute('transform', `translate(${px(x)} ${px(y)}) ${more}`);

  // ---------- masks shared by TheUncoder's effects ----------
  const CIRC = (p, v) => `radial-gradient(circle at ${p}, #000 var(${v}), transparent calc(var(${v}) + 1px))`;
  const T = 'var(--vt-x) var(--vt-y)', G8 = range(8).map((i) => i + 1);
  const INK = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'%3E%3Cfilter id='i' x='-20%25' y='-20%25' width='140%25' height='140%25'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.045' numOctaves='3' seed='7'/%3E%3CfeDisplacementMap in='SourceGraphic' scale='26' xChannelSelector='R' yChannelSelector='G'/%3E%3C/filter%3E%3Ccircle cx='100' cy='100' r='66' filter='url(%23i)'/%3E%3C/svg%3E\")";
  const leadLag = (mid, size, rep) => ({ 'mask-image': `${CIRC(T, '--l4')}, ${mid}, ${CIRC(T, '--l3')}`, 'mask-size': `100% 100%, ${size}, 100% 100%`, 'mask-repeat': `no-repeat, ${rep}, no-repeat`, 'mask-composite': 'add, intersect, add' });
  const dim = (k) => (t) => ({ filter: `brightness(${(1 - k * E.io(t)).toFixed(3)})` });

  // ---------- drawings for the project effects (centred on 0,0; about 60 units wide) ----------
  const DRONE = `<g stroke="${ACC}" stroke-width="4" stroke-linecap="round"><path d="M-18-18 18 18M18-18-18 18"/></g><rect x="-9" y="-11" width="18" height="22" rx="6" fill="${ACC}"/><circle cy="-5" r="3" fill="#fff"/>`
    + [[-18, -18], [18, -18], [-18, 18], [18, 18]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11" fill="${ACC}" fill-opacity=".22" stroke="${ACC}" stroke-width="1.5"/><path class="rot" data-x="${x}" data-y="${y}" d="M-9 0H9" stroke="${ACC}" stroke-width="2.5"/>`).join('');
  const spin = (el, t) => el.querySelectorAll('.rot').forEach((r) => r.setAttribute('transform', `translate(${r.dataset.x} ${r.dataset.y}) rotate(${t * 2900 % 360})`));
  const BOAT = `<path d="M-52 8H52L40 28H-42Z" fill="${ACC}"/><path d="M-52 8H52L50 12H-50Z" fill="#fff" fill-opacity=".75"/><path d="M-34-8H16L22-14H-28Z" fill="#16307E"/><path d="M-22-8V8M8-8V8M32 8V-24" stroke="#16307E" stroke-width="3"/><circle cx="32" cy="-26" r="4" fill="#FFB020"/>`;
  const SCOUT = `<g shape-rendering="crispEdges"><path fill="#90aeff" d="M9 0h2v1H9zM3 4h10v1H3zM2 5h1v1H2zM13 5h1v1h-1z"/><path fill="#cfdcff" d="M3 6h10v5H3zM6 11h4v1H6z"/><path fill="#5982f5" d="M9 1h2v1H9zM8 2h1v1H8zM7 3h1v1H7zM3 5h10v1H3zM2 6h1v5H2zM13 6h1v5h-1zM3 11h3v1H3zM10 11h3v1h-3zM7 12h2v1H7z"/><path fill="#3057cb" d="M1 7h1v3H1zM14 7h1v3h-1zM2 11h1v1H2zM13 11h1v1h-1zM3 12h4v1H3zM9 12h4v1H9zM5 7h2v3H5zM9 7h2v3H9zM6 13h4v1H6z"/><path fill="#5982f5" d="M5 14h2v1H5zM9 14h2v1H9z"/></g>`;

  const FX = [
    // ===================== from the projects =====================
    { id: 'search', name: 'Search grid', from: 'Bird’s AI drone', len: 1900, n: 100, poster: .5,
      prep(c) { c.rows = c.H > c.W ? 5 : 4; c.rh = c.H / c.rows; },
      // which row the drone is on, and how far along it is
      where(t, c) { const s = Math.min(t * c.rows, c.rows - 1e-6), i = Math.floor(s), f = s - i, over = 46 * c.k; return { i, f, x: mix(-over, c.W + over, i % 2 ? 1 - f : f) }; },
      frame(t, c) {
        const p = this.where(t, c);
        return { clipPath: shapes(range(c.rows).map((i) => {
          const y = i * c.rh, end = i < p.i || t === 1 ? c.W : i > p.i ? 0 : E.c(i % 2 ? 1 - p.x / c.W : p.x / c.W) * c.W;
          const [a, b] = i % 2 ? [c.W - end, c.W] : [0, end];
          return `M${px(a)} ${px(y)}L${px(b)} ${px(y)}L${px(b)} ${px(y + c.rh + 1)}L${px(a)} ${px(y + c.rh + 1)}Z`;
        })) };
      },
      draw(layer, c) {
        const g = svg(layer, c, `<g><path d="M0 ${-c.rh / 2}V${c.rh / 2}" stroke="${ACC}" stroke-width="${3 * c.k}"/><g>${DRONE}</g></g>`).firstChild;
        return (t) => { const p = this.where(t, c); at(g, p.x, (p.i + .5) * c.rh); g.lastChild.setAttribute('transform', `scale(${1.5 * c.k}) rotate(${p.i % 2 ? -90 : 90})`); spin(g, t); };
      } },
    { id: 'detect', name: 'Human detected', from: 'Bird’s AI drone', len: 1600, poster: .5,
      prep(c) {
        const found = c.mini ? [] : [...document.querySelectorAll('h1, h2, h3, img, canvas, button, p')].map((el) => el.getBoundingClientRect())
          .filter((r) => r.width > 70 && r.height > 24 && r.width < c.W * .7 && r.height < c.H * .6 && r.left >= 8 && r.top >= 8 && r.right <= c.W - 8 && r.bottom <= c.H - 8);
        const picked = [];
        for (const r of found) if (picked.length < 4 && !picked.some((q) => r.left < q.r + 30 && r.right > q.l - 30 && r.top < q.b + 30 && r.bottom > q.t - 30)) picked.push({ l: r.left - 8, t: r.top - 8, r: r.right + 8, b: r.bottom + 8 });
        for (const [l, t, r, b] of [[.12, .18, .34, .6], [.6, .3, .84, .78], [.42, .1, .54, .32]]) if (picked.length < 3) picked.push({ l: l * c.W, t: t * c.H, r: r * c.W, b: b * c.H });
        c.boxes = picked;
      },
      box(i, t, c) { const q = c.boxes[i], e = E.io(E.s(t, .46 + i * .04, .9 + i * .03)); return [mix(q.l, 0, e), mix(q.t, 0, e), mix(q.r, c.W, e), mix(q.b, c.H, e)]; },
      frame(t, c) { return { clipPath: shapes(c.boxes.map((_, i) => { let [l, y, r, b] = this.box(i, t, c); if (t < .4 + i * .02) { r = l; b = y; } return `M${px(l)} ${px(y)}L${px(r)} ${px(y)}L${px(r)} ${px(b)}L${px(l)} ${px(b)}Z`; })) }; },
      draw(layer, c) {
        const s = svg(layer, c, c.boxes.map((_, i) => `<g><path fill="none" stroke="${ACC}" stroke-width="${3.5 * c.k}"/><g><rect width="${64 * c.k}" height="${20 * c.k}" fill="${ACC}"/><text x="${7 * c.k}" y="${14.5 * c.k}" font-size="${12 * c.k}" font-family="ui-monospace, monospace" fill="#fff">${['0.98', '0.94', '0.91', '0.87'][i]}</text></g></g>`).join(''));
        return (t) => [...s.children].forEach((g, i) => {
          const [l, y, r, b] = this.box(i, t, c), a = E.o(E.s(t, i * .06, .16 + i * .06)), o = (1 - a) * 40 * c.k, m = Math.min(26 * c.k, (r - l) / 3, (b - y) / 3);
          const [L, Y, R, B] = [l - o, y - o, r + o, b + o];
          g.firstChild.setAttribute('d', `M${L} ${Y + m}V${Y}H${L + m}M${R - m} ${Y}H${R}V${Y + m}M${R} ${B - m}V${B}H${R - m}M${L + m} ${B}H${L}V${B - m}`);
          at(g.lastChild, L, Y - 20 * c.k); g.style.opacity = a * (1 - E.s(t, .8, .95));
        });
      } },
    { id: 'swarm', name: 'Swarm', from: '6G UAV swarm', len: 1600, poster: .52,
      prep(c) {
        const [nx, ny] = c.W > c.H ? [5, 3] : [3, 5], w = c.W / nx, h = c.H / ny; c.reach = Math.hypot(w * .75, h * .5) * 1.04;
        c.spots = range(nx * ny).map((i) => { const y = Math.floor(i / nx), x = (i % nx + .5 + (y % 2 ? .22 : -.22)) * w; return { x, y: (y + .5) * h, d: Math.hypot(x - c.x, (y + .5) * h - c.y) / c.R }; });
      },
      frame(t, c) { return { clipPath: shapes(c.spots.map((p) => circle(p.x, p.y, E.io(E.s(t, .3 + p.d * .2, .8 + p.d * .2)) * c.reach))) }; },
      draw(layer, c) {
        const links = c.spots.flatMap((p, i) => c.spots.slice(i + 1).filter((q) => Math.hypot(p.x - q.x, p.y - q.y) < c.reach * 1.75).map((q) => [p, q]));
        const s = svg(layer, c, `<g stroke="${ACC}" stroke-width="${1.5 * c.k}" stroke-dasharray="${5 * c.k}">${links.map(() => '<line/>').join('')}</g><g>${c.spots.map(() => `<g>${DRONE}</g>`).join('')}</g>`);
        return (t) => {
          const now = c.spots.map((p) => { const e = E.o(E.s(t, p.d * .08, .38 + p.d * .08)); return [mix(c.x, p.x, e), mix(c.y, p.y, e)]; });
          links.forEach(([p, q], i) => { const a = now[c.spots.indexOf(p)], b = now[c.spots.indexOf(q)], l = s.firstChild.children[i]; l.setAttribute('x1', a[0]); l.setAttribute('y1', a[1]); l.setAttribute('x2', b[0]); l.setAttribute('y2', b[1]); });
          s.firstChild.style.opacity = .7 * E.s(t, .2, .4) * (1 - E.s(t, .65, .85));
          [...s.lastChild.children].forEach((g, i) => at(g, ...now[i], `scale(${.8 * c.k})`)); s.lastChild.style.opacity = 1 - E.s(t, .78, .97); spin(s, t);
        };
      } },
    { id: 'cells', name: 'Cell handover', from: '5G and O-RAN', len: 1400, poster: .5,
      prep(c) {
        const s = Math.max(c.W, c.H) / 10, w = s * Math.sqrt(3); c.hex = s; c.cells = [];
        for (let j = 0; j * s * 1.5 < c.H + s; j++) for (let i = 0; i * w < c.W + w; i++) { const x = i * w + (j % 2 ? w / 2 : 0), y = j * s * 1.5; c.cells.push({ x, y, d: Math.hypot(x - c.x, y - c.y) / (c.R + s) }); }
      },
      hexagon: (p, r) => 'M' + range(6).map((i) => `${px(p.x + r * Math.sin(i * Math.PI / 3))} ${px(p.y - r * Math.cos(i * Math.PI / 3))}`).join('L') + 'Z',
      frame(t, c) { return { clipPath: shapes(c.cells.map((p) => this.hexagon(p, E.o(E.s(t, p.d * .68, p.d * .68 + .3)) * c.hex * 1.03))) }; },
      draw(layer, c) {
        const s = svg(layer, c, c.cells.map((p) => `<path d="${this.hexagon(p, c.hex * .97)}" fill="${ACC}" fill-opacity=".18" stroke="${ACC}" stroke-width="${3 * c.k}"/>`).join(''));
        return (t) => [...s.children].forEach((el, i) => { const a = c.cells[i].d * .68; el.style.opacity = E.s(t, a - .08, a) * (1 - E.s(t, a + .1, a + .3)); });
      } },
    { id: 'blink', name: 'Nephele blink', from: 'Nephele robot', len: 1600, flip: .47, poster: .3,
      draw(layer, c) {
        const { W, H } = c, u = Math.min(W, H), gap = u * .2, ew = u * .24, eh = u * .32;
        layer.innerHTML = '<div style="position:absolute;inset:0;background:#0B1020"></div>'; const face = layer.firstChild, box = document.createElement('div');
        box.style.cssText = 'position:absolute;inset:0'; layer.append(box);
        const s = svg(box, c, `<rect fill="none" stroke="#7FE3FF" stroke-width="${7 * c.k}"/><rect fill="none" stroke="#7FE3FF" stroke-width="${7 * c.k}"/>`);
        return (t) => {
          // k: how far the page has shrunk into the eyes. lid: how far they are shut
          const k = E.io(E.s(t, 0, .32)) * (1 - E.io(E.s(t, .62, 1))), lid = E.s(t, .34, .43) * (1 - E.s(t, .51, .6)), y = H / 2;
          const holes = [-1, 1].map((d, i) => {
            const w = mix(W / 2, ew, k), h = mix(H, eh, k) * (1 - lid), x = mix(W * (.25 + .5 * i), W / 2 + d * gap, k), r = Math.min(k * ew / 2, w / 2, h / 2), el = s.children[i];
            Object.entries({ x: x - w / 2, y: y - h / 2, width: w, height: Math.max(h, .5), rx: r }).forEach(([a, v]) => el.setAttribute(a, v));
            return `M${px(x - w / 2 + r)} ${px(y - h / 2)}h${px(w - 2 * r)}a${px(r)} ${px(r)} 0 0 1 ${px(r)} ${px(r)}v${px(h - 2 * r)}a${px(r)} ${px(r)} 0 0 1 ${px(-r)} ${px(r)}h${px(2 * r - w)}a${px(r)} ${px(r)} 0 0 1 ${px(-r)} ${px(-r)}v${px(2 * r - h)}a${px(r)} ${px(r)} 0 0 1 ${px(r)} ${px(-r)}Z`;
          });
          face.style.clipPath = `path(evenodd, "M0 0H${W}V${H}H0Z${holes.join('')}")`; s.style.opacity = E.s(k, .6, 1);
        };
      } },
    { id: 'mood', name: 'Mood pixels', from: 'DEMS emotion monitor', len: 1900, flip: .5, poster: .62,
      draw(layer, c) {
        const cell = Math.max(c.W, c.H) / 28, w = Math.ceil(c.W / cell), h = Math.ceil(c.H / cell), cv = document.createElement('canvas'), g = cv.getContext('2d');
        cv.width = w; cv.height = h; cv.style.cssText = `position:absolute;left:0;top:0;width:${w * cell}px;height:${h * cell}px;image-rendering:pixelated`; layer.replaceChildren(cv);
        const noise = range(w * h).map(() => [Math.random(), Math.random()]), cx = Math.floor(w / 2), cy = Math.floor(h / 2);
        return (t) => {
          g.clearRect(0, 0, w, h);
          const on = E.s(t, 0, .3) * 1.01, off = E.s(t, .74, 1), mood = E.s(t, .42, .6) * 2 - 1, base = mix(c.toDark ? 238 : 22, c.toDark ? 22 : 238, E.s(t, .36, .62));
          for (let i = 0; i < w * h; i++) {
            const [a, b] = noise[i]; if (a >= on || b < off) continue;
            const x = i % w - cx, y = Math.floor(i / w) - cy, v = Math.round(base + (b - .5) * 26);
            const face = t > .26 && x * x + y * y <= 33, eye = Math.abs(x) === 2 && (y === -2 || y === -1), mouth = Math.abs(x) <= 3 && y === 2 + Math.round(mood * [1, 1, 0, -1][Math.abs(x)]);
            g.fillStyle = face ? (eye || mouth ? '#fff' : ACC) : `rgb(${v},${v},${v})`; g.fillRect(i % w, Math.floor(i / w), 1, 1);
          }
        };
      } },
    { id: 'bandpass', name: 'Bandpass', from: 'THz filter', len: 1500, n: 72, poster: .52,
      curve(t, c) {
        const rise = E.io(E.s(t, .12, .45)), open = E.io(E.s(t, .42, 1)), A = c.H * (.72 * rise + .8 * open), w = c.W * (.022 + 1.3 * open), base = c.H * mix(.9, .86, open) + c.H * .14 * (1 - E.s(t, 0, .14));
        return range(141).map((i) => { const x = i / 140 * c.W, d = (x - c.W / 2) / w; return [x, base + Math.sin(i * .9 + t * 26) * 4 * c.k * (1 - open) - A * Math.exp(-d * d)]; });
      },
      frame(t, c) { return { clipPath: poly(t === 1 ? this.curve(1, c).map(([x]) => [x, -2]).concat([[c.W, c.H], [0, c.H]]) : [...this.curve(t, c), [c.W, c.H + 2], [0, c.H + 2]]) }; },
      draw(layer, c) {
        const s = svg(layer, c, `<path d="M${c.W / 2} 0V${c.H}" stroke="${ACC}" stroke-opacity=".5" stroke-width="${1.5 * c.k}" stroke-dasharray="${6 * c.k}"/><polyline fill="none" stroke="${ACC}" stroke-width="${4 * c.k}" stroke-linejoin="round"/>`);
        return (t) => { s.lastChild.setAttribute('points', this.curve(t, c).map((p) => p.map(px).join()).join(' ')); s.firstChild.style.opacity = E.s(t, .1, .2) * (1 - E.s(t, .5, .7)); };
      } },
    { id: 'sweep', name: 'Clean sweep', from: 'WaterBot', len: 1700, n: 72, poster: .55,
      // the edge of the clean water: a V that opens behind the boat. Going light, the boat comes back the other way
      nose: (t, c) => mix(-70 * c.k, c.W + c.H * .2 + 80 * c.k, mix(t, E.io(t), .35)),
      edge(t, c) { const b = this.nose(t, c); return range(41).map((i) => { const y = i / 40 * c.H, d = Math.abs(y - c.H / 2); return [b - d * .4 + Math.sin(y / (26 * c.k) - t * 22) * Math.min(9 * c.k, d * .1), y]; }).map(([x, y]) => [c.toDark ? x : c.W - x, y]); },
      frame(t, c) { const far = c.toDark ? -2 : c.W + 2; return { clipPath: poly([...this.edge(t, c), [far, c.H], [far, 0]]) }; },
      draw(layer, c) {
        const s = svg(layer, c, `<polyline fill="none" stroke="${ACC}" stroke-opacity=".35" stroke-width="${16 * c.k}"/><polyline fill="none" stroke="#BFD0FF" stroke-width="${4 * c.k}"/><g>${BOAT}</g>`);
        return (t) => { const pts = this.edge(t, c).map((p) => p.map(px).join()).join(' '), x = this.nose(t, c); s.children[0].setAttribute('points', pts); s.children[1].setAttribute('points', pts); at(s.lastChild, c.toDark ? x : c.W - x, c.H / 2 + Math.sin(t * 20) * 3 * c.k, `scale(${(c.toDark ? 1.5 : -1.5) * c.k} ${1.5 * c.k}) rotate(${Math.sin(t * 20) * 2})`); };
      } },
    { id: 'scout', name: 'Scout’s switch', from: 'Scout, the pixel robot', len: 2100, n: 72, poster: .66,
      // the bottom of the blind: Scout tugs its cord, then rides it down
      rail(t, c) { return -8 * c.k + Math.sin(E.s(t, .36, .48) * Math.PI) * 26 * c.k + E.io(E.s(t, .48, 1)) * (c.H + 230 * c.k); },
      frame(t, c) { return { clipPath: `inset(0px 0px ${px(Math.max(0, c.H - this.rail(t, c)))}px 0px)` }; },
      draw(layer, c) {
        const s = svg(layer, c, `<rect width="${c.W}" height="${10 * c.k}" fill="${ACC}"/><path stroke="${ACC}" stroke-width="${3 * c.k}"/><g>${SCOUT}</g>`), x = c.W * .7, size = 7 * c.k;
        return (t) => {
          const y = this.rail(t, c), end = y + 110 * c.k * E.o(E.s(t, 0, .16)), j = E.s(t, .08, .36), sway = Math.sin(t * 24) * 7 * (1 - E.s(t, .36, .8)) * E.s(t, .34, .37);
          s.children[0].setAttribute('y', y); s.children[1].setAttribute('d', `M${x} ${y}L${x + sway * c.k} ${end}`);
          // he leaps in from the right and catches the cord by his antenna
          at(s.lastChild, mix(c.W + 90 * c.k, x + sway * c.k, j) - 8 * size, mix(c.H * .5, end, j) - Math.sin(j * Math.PI) * c.H * .16 - 2 * c.k, `rotate(${j < 1 ? (1 - j) * 40 : -sway} ${8 * size} 0) scale(${size})`);
        };
      } },

    // ===================== TheUncoder =====================
    { id: 'eclipse', name: 'Eclipse', len: 1150, vars: ['--l1'], css: { 'mask-image': `radial-gradient(circle at ${T}, #000 calc(var(--l1) - 48px), transparent var(--l1))` },
      frame: (t, c) => ({ '--l1': (E.io(t) * (c.R + 64)) + 'px' }) },
    { id: 'blinds', name: 'Column blinds', len: 1100, vars: G8.map((n) => '--p' + n),
      css: { 'mask-image': G8.map(() => 'linear-gradient(#000, #000)').join(', '), 'mask-repeat': 'no-repeat', 'mask-size': G8.map((n) => `12.7% var(--p${n})`).join(', ') },
      dark: { 'mask-position': G8.map((n) => `${((n - 1) * 100 / 7).toFixed(4)}% 0%`).join(', ') }, light: { 'mask-position': G8.map((n) => `${((n - 1) * 100 / 7).toFixed(4)}% 100%`).join(', ') },
      frame: (t, c) => Object.fromEntries(G8.map((n, i) => { const k = c.x > c.W / 2 ? 7 - i : i; return ['--p' + n, (E.io(E.s(t, k * .06, k * .06 + .58)) * 100) + '%']; })) },
    { id: 'ink', name: 'Ink blot', len: 1200, vars: ['--l1'], css: { 'mask-image': INK, 'mask-repeat': 'no-repeat', 'mask-size': 'var(--l1) var(--l1)', 'mask-position': 'calc(var(--vt-x) - var(--l1) / 2) calc(var(--vt-y) - var(--l1) / 2)' },
      frame: (t, c) => ({ '--l1': (E.io(t) * c.R * 3.4) + 'px' }) },
    { id: 'sunset', name: 'Sunset and sunrise', len: 1750, flip: .4, poster: .5,
      draw(layer, c) {
        const night = c.toDark, stars = night ? range(40).map(() => `<i style="position:absolute;left:${Math.random() * 100}%;top:${Math.random() * 70}%;width:${Math.max(1, 2 * c.k)}px;aspect-ratio:1;border-radius:50%;background:#fff"></i>`).join('') : '';
        layer.innerHTML = `<div style="position:absolute;inset:-10% 0;background:${night ? 'linear-gradient(to bottom, #0b0b14 0%, #12164a 38%, #2B36F0 66%, #ff7a45 86%, #ffc46b 100%)' : 'linear-gradient(to top, #fff8ec 0%, #ffd9a8 34%, #ff9e6b 52%, #8fb0ff 76%, #2B36F0 100%)'}"></div><div style="position:absolute;inset:0">${stars}</div>`
          + `<p style="position:absolute;inset:50% 0 auto;margin:0;text-align:center;font:italic 400 ${Math.max(9, Math.min(72, c.W * .06))}px/1.05 Georgia, serif;color:${night ? '#f4efe6' : '#1b1a2e'}">${night ? 'Good night.' : 'Good morning.'}</p>`;
        const [sky, dots, say] = layer.children;
        return (t) => {
          const out = 1 - E.s(t, .64, .98), a = E.s(t, .22, .42);
          sky.style.transform = `translateY(${(1 - E.io(E.s(t, 0, .36))) * (night ? -112 : 112)}%)`; sky.style.opacity = out; dots.style.opacity = E.s(t, .24, .45) * (1 - E.s(t, .7, .95));
          say.style.opacity = a * (1 - E.s(t, .68, .88)); say.style.transform = `translateY(${-30 - 20 * E.o(a) - 15 * E.s(t, .68, .88)}%)`;
        };
      } },
    { id: 'sunmoon', name: 'Sun and moon', len: 1100, vars: ['--l1', '--l2', '--l3', '--l4', '--l5', '--a1'], css: { 'mask-repeat': 'no-repeat' },
      dark: { 'mask-image': `${CIRC(T, '--l1')}, ${CIRC('var(--l4) var(--l5)', '--l2')}`, 'mask-composite': 'subtract' },
      light: { 'mask-image': `${CIRC(T, '--l1')}, repeating-conic-gradient(from var(--a1) at ${T}, #000 0deg 5deg, transparent 6deg 14deg, #000 15deg), ${CIRC(T, '--l3')}`, 'mask-composite': 'add, intersect' },
      frame(t, c) {
        const e = E.io(t), R = c.R;
        if (!c.toDark) return { '--l1': e * 1.02 * R + 'px', '--l3': e * 1.5 * R + 'px', '--a1': e * 50 + 'deg' };
        let ux = c.x - c.W / 2, uy = c.y - c.H / 2; const m = Math.hypot(ux, uy) || 1; ux /= m; uy /= m;
        const a = Math.min(e / .6, 1), b = e < .6 ? 0 : (e - .6) / .4, d = .3 * a + 1.4 * b;
        return { '--l1': (.62 * a + .4 * b) * R + 'px', '--l2': (.56 * a - .36 * b) * R + 'px', '--l4': (c.x + ux * d * R) + 'px', '--l5': (c.y + uy * d * R) + 'px' };
      } },
    { id: 'cubes', name: 'Rolling cubes', len: 1660, flip: .5, poster: .3,
      draw(layer, c) {
        const cols = c.W > 700 ? 16 : 9, z = c.W / cols, rows = Math.ceil(c.H / z), a = 380 / 1660, s = 420 / 1660, dir = c.toDark ? 1 : -1;
        layer.innerHTML = `<div style="position:absolute;inset:0;display:grid;perspective:1800px;grid-template-columns:repeat(${cols}, ${z}px);grid-auto-rows:${z}px">${`<i style="background:${BG[c.toDark ? 'dark' : 'light']};backface-visibility:hidden;box-shadow:inset 0 0 0 .5px rgba(127,127,127,.25)"></i>`.repeat(cols * rows)}</div>`;
        const tiles = [...layer.firstChild.children].map((el, i) => [el, Math.hypot((i % cols + .5) * z - c.x, (Math.floor(i / cols) + .5) * z - c.y) / c.R * s]);
        return (t) => tiles.forEach(([el, d]) => { el.style.transform = `rotateX(${dir * (90 * (1 - E.io(E.s(t, d, d + a))) - 90 * E.io(E.s(t, .505 + d, .505 + d + a)))}deg)`; });
      } },
    { id: 'slash', name: 'The slash', len: 900, vars: ['--p1'], css: { 'mask-image': 'linear-gradient(225deg, #000 var(--p1), transparent calc(var(--p1) + .3%))' }, frame: (t) => ({ '--p1': (E.io(t) * 101) + '%' }) },
    { id: 'diamond', name: 'Diamond iris', len: 1000,
      frame(t, c) { const r = E.io(t) * Math.max(c.x + c.y, c.W - c.x + c.y, c.x + c.H - c.y, c.W - c.x + c.H - c.y) * 1.02; return { clipPath: poly([[c.x, c.y - r], [c.x + r, c.y], [c.x, c.y + r], [c.x - r, c.y]]) }; } },
    { id: 'venetian', name: 'Venetian slats', len: 950, vars: ['--l1', '--l2'], css: { 'mask-image': 'repeating-linear-gradient(to bottom, #000 0 var(--l1), transparent var(--l1) var(--l2))' },
      frame: (t, c) => ({ '--l1': (E.io(t) * c.H / 12 * 1.04) + 'px', '--l2': (c.H / 12) + 'px' }) },
    { id: 'checker', name: 'Checkerboard', len: 1150, vars: ['--p1', '--p2', '--l1'],
      css: { 'mask-image': 'linear-gradient(225deg, #000 var(--p2), transparent calc(var(--p2) + .3%)), repeating-conic-gradient(#000 0 25%, transparent 0 50%), linear-gradient(225deg, #000 var(--p1), transparent calc(var(--p1) + .3%))', 'mask-size': '100% 100%, var(--l1) var(--l1), 100% 100%', 'mask-repeat': 'no-repeat, repeat, no-repeat', 'mask-composite': 'add, intersect, add' },
      frame: (t, c) => ({ '--p1': (E.io(E.s(t, 0, .62)) * 101) + '%', '--p2': (E.io(E.s(t, .38, 1)) * 101) + '%', '--l1': (c.W / 8) + 'px' }) },
    { id: 'split', name: 'Split doors', len: 950, vars: ['--p1'], css: { 'mask-image': 'linear-gradient(to right, transparent calc(50% - var(--p1)), #000 calc(50% - var(--p1)) calc(50% + var(--p1)), transparent calc(50% + var(--p1)))' }, frame: (t) => ({ '--p1': (E.io(t) * 50.5) + '%' }) },
    { id: 'ripple', name: 'Ripple', len: 1250, vars: ['--l1', '--l2', '--l3', '--l4'], css: leadLag(`repeating-radial-gradient(circle at ${T}, #000 0 var(--l1), transparent var(--l1) var(--l2))`, '100% 100%', 'no-repeat'),
      frame(t, c) { const P = Math.max(c.mini ? 8 : 22, c.R / 14); return { '--l1': ((.15 + .85 * E.io(t)) * P) + 'px', '--l2': P + 'px', '--l3': (E.o(E.s(t, 0, .7)) * c.R * 1.05) + 'px', '--l4': (E.io(E.s(t, .3, 1)) * c.R * 1.03) + 'px' }; } },
    { id: 'halftone', name: 'Halftone', len: 1250, vars: ['--l1', '--l2', '--l3', '--l4'], css: leadLag('radial-gradient(circle, #000 var(--l1), transparent calc(var(--l1) + 1px))', 'var(--l2) var(--l2)', 'repeat'),
      frame(t, c) { const S = Math.max(c.mini ? 8 : 12, c.W / 50); return { '--l1': ((.1 + .9 * E.io(t)) * S * .72) + 'px', '--l2': S + 'px', '--l3': (E.o(E.s(t, 0, .75)) * c.R * 1.05) + 'px', '--l4': (E.io(E.s(t, .35, 1)) * c.R * 1.03) + 'px' }; } },
    { id: 'starburst', name: 'Starburst', len: 1100,
      frame(t, c) { const o = E.io(t) * c.R * 1.95; return { clipPath: poly(range(16).map((i) => { const a = i * Math.PI / 8 + t * Math.PI / 4, r = i % 2 ? o * .55 : o; return [c.x + Math.sin(a) * r, c.y - Math.cos(a) * r]; })) }; } },
    { id: 'tide', name: 'The tide', len: 1300,
      frame(t, c) { const A = c.H * .06, L = c.H + A - E.io(t) * (c.H + 2 * A + 2); const p = range(25).map((i) => [i / 24 * c.W, L + A * Math.sin(i / 24 * Math.PI * 3 + t * Math.PI * 5)]).concat([[c.W, c.H], [0, c.H]]); return { clipPath: poly(c.toDark ? p.map(([x, y]) => [x, c.H - y]) : p) }; } },
    { id: 'zipper', name: 'Zipper', len: 1200,
      frame(t, c) {
        const a = E.io(t) * c.H * 1.9, s = E.io(E.s(t, .2, 1)) * (c.H + 4), mx = c.W / 2, z = Math.max(c.mini ? 1 : 3, c.W / 170), n = 18, p = [[0, 0], [c.W, 0], [c.W, s]];
        const edge = (x1, y1, x2, y2) => { const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1; for (let j = 1; j < n; j++) { const u = j / n, k = j % 2 ? z : -z; p.push([x1 + dx * u - dy / l * k, y1 + dy * u + dx / l * k]); } };
        edge(c.W, s, mx, a); p.push([mx, a]); edge(mx, a, 0, s); p.push([0, s]);
        return { clipPath: poly(c.toDark ? p : p.map(([x, y]) => [x, c.H - y])) };
      } },
    { id: 'twin', name: 'Two suns', len: 1100, vars: ['--l1', '--l2'], css: { 'mask-image': `${CIRC('0 0', '--l1')}, ${CIRC('100% 100%', '--l2')}`, 'mask-composite': 'add' },
      frame(t, c) { const D = Math.hypot(c.W, c.H) * .78; return { '--l1': (E.io(t) * D) + 'px', '--l2': (E.io(E.s(t, .08, 1)) * D) + 'px' }; } },
    { id: 'crt', name: 'CRT scanlines', len: 1000, vars: ['--l1'], css: { 'mask-image': 'repeating-linear-gradient(to bottom, #000 0 var(--l1), transparent var(--l1) 6px)' }, frame: (t) => ({ '--l1': (E.io(t) * 6.3) + 'px' }),
      old: (t) => ({ filter: `brightness(${(1 + .5 * Math.max(0, Math.sin(t * 38)) * (1 - t)).toFixed(3)})` }) },
    { id: 'mosaic', name: 'Mosaic', len: 1250, vars: ['--l1', '--l2', '--l3', '--l4'],
      css: { 'mask-image': `${CIRC(T, '--l4')}, repeating-linear-gradient(to right, #000 0 var(--l1), transparent var(--l1) var(--l2)), repeating-linear-gradient(to bottom, #000 0 var(--l1), transparent var(--l1) var(--l2)), ${CIRC(T, '--l3')}`, 'mask-composite': 'add, intersect, intersect, add' },
      frame(t, c) { const S = Math.max(c.mini ? 10 : 16, c.W / 20); return { '--l1': ((.08 + .92 * E.io(t)) * S * 1.02) + 'px', '--l2': S + 'px', '--l3': (E.o(E.s(t, 0, .72)) * c.R * 1.05) + 'px', '--l4': (E.io(E.s(t, .35, 1)) * c.R * 1.03) + 'px' }; } },
    { id: 'drop', name: 'The drop', len: 900, css: { filter: 'drop-shadow(0 30px 50px rgba(0, 0, 0, .35))' }, frame: (t, c) => ({ transform: `translateY(${((c.toDark ? -1 : 1) * (1 - E.o(t)) * 100).toFixed(2)}%)` }), old: dim(.4), poster: .2 },
    { id: 'card', name: 'Card morph', len: 1000, old: dim(.35),
      frame(t, c) { const e = E.io(t), k = 1 - e, b = c.b; return { clipPath: `inset(${b.t * k}px ${(c.W - b.l - b.w) * k}px ${(c.H - b.t - b.h) * k}px ${b.l * k}px round ${b.h / 2 * k + Math.sin(e * Math.PI) * 24 * c.k}px)` }; } },
    { id: 'stripes', name: 'Racing stripes', len: 1000, vars: ['--l1', '--l2', '--l3'], css: { 'mask-image': 'repeating-linear-gradient(115deg, #000 0 var(--l1), transparent var(--l1) var(--l2))', 'mask-position': 'var(--l3) 0' },
      frame(t, c) { const P = Math.max(c.mini ? 12 : 24, c.W / 28); return { '--l1': (E.io(t) * P * 1.03) + 'px', '--l2': P + 'px', '--l3': (t * P * 3) + 'px' }; } },
  ];

  // ---------- the CSS: each effect's mask, on the page's snapshot and on its preview in Settings ----------
  const root = document.documentElement, decl = (o) => Object.entries(o).map(([k, v]) => `${k}:${v}`).join(';');
  const css = [...new Set(FX.flatMap((f) => f.vars || []))].map((v) => { const [s, i] = { l: ['<length>', '0px'], p: ['<percentage>', '0%'], a: ['<angle>', '0deg'] }[v[2]]; return `@property ${v}{syntax:"${s}";inherits:false;initial-value:${i}}`; });
  for (const f of FX) for (const [k, dir] of [['css', ''], ['dark', '.vt-dark'], ['light', '.vt-light']]) if (f[k]) css.push(`html.vt-${f.id}${dir}::view-transition-new(root),.fxt[data-fx="${f.id}"]${dir} .fx-new{${decl(f[k])}}`);
  css.push('.fx-layer{position:fixed;inset:0;z-index:2147483000;overflow:hidden;pointer-events:none;contain:strict}', '.fx-layer.over{view-transition-name:theme-fx}',
    '::view-transition-group(theme-fx),::view-transition-new(theme-fx){animation:none;mix-blend-mode:normal}',
    '.fxt{position:relative;display:block;overflow:hidden;contain:strict;pointer-events:none}', '.fxt>*{position:absolute;inset:0}', '.fx-old,.fx-new{--c:#111;background:#fff}', '.fx-dark{--c:#f2f2f2;background:#111}',
    '.fx-old::before,.fx-new::before{content:"";position:absolute;left:12%;top:28%;width:52%;height:10%;border-radius:9px;background:var(--c);box-shadow:0 1.1em 0 -.1em color-mix(in srgb,var(--c) 35%,transparent)}');
  document.head.append(Object.assign(document.createElement('style'), { textContent: css.join('\n') }));

  // ---------- which ones are in the shuffle ----------
  const read = (k) => { try { const v = JSON.parse(localStorage.getItem(k)); return Array.isArray(v) ? v : []; } catch { return []; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage is optional */ } };
  // stored as the ones switched off, so a new effect starts in the shuffle
  let off = new Set(read('lab-fx-off')), bag = read('lab-fx-bag'), last = null;
  addEventListener('storage', (e) => { if (e.key === 'lab-fx-off') off = new Set(read('lab-fx-off')); });
  const isOn = (f) => !off.has(f.id);
  // every chosen effect plays once, in random order, before any repeats
  function next() {
    if (api.force) return FX.find((f) => f.id === api.force);
    const on = FX.filter(isOn).map((f) => f.id);
    bag = bag.filter((id) => on.includes(id));
    if (!bag.length) {
      bag = on; for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
      if (bag.length > 1 && bag.at(-1) === last) bag.unshift(bag.pop());
    }
    last = bag.pop(); write('lab-fx-bag', bag);
    return FX.find((f) => f.id === last);
  }

  // ---------- playing one ----------
  // c: what an effect needs to know. x, y: the pressed button. k: the scale of its drawing (1 on a laptop)
  const context = (W, H, b, toDark, mini) => { const x = b.l + b.w / 2, y = b.t + b.h / 2; return { x, y, W, H, b, toDark, mini, k: E.c(Math.min(W, H) / 800 * (mini ? 1.5 : 1) + (mini ? 0 : .15)), R: Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) }; };
  const sample = (f, key, c) => { const n = f.n || 48; return range(n + 1).map((i) => ({ ...f[key](i / n, c, E), offset: i / n })); };
  const clock = (len) => ({ duration: len, easing: 'linear', fill: 'both' });
  let current = null;
  // ends a transition that is still playing, with its theme applied
  const settle = () => { if (current) current(); };
  // change must update the DOM synchronously. Resolves when the transition is over
  function play(button, toDark, change) {
    settle();
    const f = !matchMedia('(prefers-reduced-motion: reduce)').matches && document.startViewTransition && next();
    if (!f) { change(); return Promise.resolve(); }
    const r = button.getBoundingClientRect(), c = context(innerWidth, innerHeight, { l: r.left, t: r.top, w: r.width, h: r.height }, toDark);
    if (f.prep) f.prep(c);
    const layer = Object.assign(document.createElement('div'), { className: 'fx-layer', ariaHidden: 'true' }), names = [`vt-${f.id}`, toDark ? 'vt-dark' : 'vt-light'];
    let applied = false, frame = 0, anims = [];
    // Without theme-snap, elements with a colour transition would still be fading as the new theme shows.
    const apply = () => { if (applied) return; applied = true; root.classList.add('theme-snap'); change(); getComputedStyle(document.body).color; root.classList.remove('theme-snap'); };
    return new Promise((done) => {
      let stop = () => {};
      const end = () => { if (current !== end) return; current = null; cancelAnimationFrame(frame); apply(); stop(); anims.forEach((a) => a.cancel()); layer.remove(); root.classList.remove(...names); done(); };
      current = end;
      // the drawing follows the reveal's own clock when there is one, so the two stay together on a slow page
      const run = (tick) => { const t0 = performance.now(); const step = () => { tick(E.c((anims.length ? anims[0].currentTime : performance.now() - t0) / f.len)); frame = requestAnimationFrame(step); }; step(); };
      if (f.flip) {
        // timers, not frames: a tab in the background still changes theme
        const timers = [setTimeout(apply, f.len * f.flip), setTimeout(end, f.len)]; stop = () => timers.forEach(clearTimeout);
        document.body.append(layer); run(f.draw(layer, c)); return;
      }
      root.style.setProperty('--vt-x', c.x + 'px'); root.style.setProperty('--vt-y', c.y + 'px'); root.classList.add(...names);
      let tick;
      const vt = document.startViewTransition(() => { if (current !== end) return; apply(); if (f.draw) { layer.classList.add('over'); document.body.append(layer); tick = f.draw(layer, c); tick(0); } });
      stop = () => vt.skipTransition();
      vt.ready.then(() => {
        if (current !== end) return;
        // cancelled at the end: left in place, they would also apply to the next transition
        const move = (key, part) => anims.push(root.animate(sample(f, key, c), { ...clock(f.len), pseudoElement: `::view-transition-${part}(root)` }));
        move('frame', 'new'); if (f.old) move('old', 'old');
        if (tick) run(tick);
      }).catch(() => {}); // skipped: the theme has still changed
      vt.finished.then(end, end);
    });
  }

  // ---------- Settings: a grid of previews to pick from ----------
  // a preview rests on one frame, and plays when it is pointed at, focused or pressed
  function preview(el, f) {
    const W = el.clientWidth, H = el.clientHeight, c = context(W, H, { l: W * .84, t: H * .1, w: W * .08, h: W * .08 }, true, true), rest = f.poster ?? .45;
    if (f.prep) f.prep(c);
    el.classList.add('vt-dark'); el.style.setProperty('--vt-x', c.x + 'px'); el.style.setProperty('--vt-y', c.y + 'px'); el.style.fontSize = H * .2 + 'px';
    el.innerHTML = '<span class="fx-old"></span><span class="fx-new fx-dark"></span><span></span>';
    const [old, fresh, layer] = el.children, tick = f.draw && f.draw(layer, c), anims = [];
    if (f.flip) fresh.hidden = true;
    else { anims.push(fresh.animate(sample(f, 'frame', c), clock(f.len))); if (f.old) anims.push(old.animate(sample(f, 'old', c), clock(f.len))); }
    const show = (t) => { anims.forEach((a) => { a.pause(); a.currentTime = t * f.len; }); if (f.flip) old.classList.toggle('fx-dark', t >= f.flip); if (tick) tick(t); };
    let frame = 0;
    show(rest);
    return () => {
      if (frame || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const t0 = performance.now(), step = () => { const t = (performance.now() - t0) / f.len; if (t > 1.25 || !el.isConnected) { frame = 0; show(rest); return; } show(Math.min(t, 1)); frame = requestAnimationFrame(step); };
      frame = requestAnimationFrame(step);
    };
  }
  function picker(box, changed) {
    const group = (title, list) => `<h4>${title}</h4><div class="fxgrid">${list.map((f) => `<button type="button" data-fx-id="${f.id}"${f.from ? ` title="${f.from}"` : ''}><span class="fxt" data-fx="${f.id}" aria-hidden="true"></span><span class="fxn">${f.name}</span></button>`).join('')}</div>`;
    box.innerHTML = '<div class="fxall"><button type="button" class="pill" data-fx-all="on">Select all</button><button type="button" class="pill" data-fx-all="off">Clear</button></div>'
      + group('From my projects', FX.filter((f) => f.from)) + group('By TheUncoder', FX.filter((f) => !f.from));
    const sync = () => { box.querySelectorAll('[data-fx-id]').forEach((b) => b.setAttribute('aria-pressed', String(!off.has(b.dataset.fxId)))); changed(api.count(), FX.length); };
    box.querySelectorAll('[data-fx-id]').forEach((b) => {
      const f = FX.find((x) => x.id === b.dataset.fxId), go = preview(b.firstChild, f);
      b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') go(); });
      b.addEventListener('focus', () => { if (b.matches(':focus-visible')) go(); });
      b.addEventListener('click', () => { if (isOn(f)) off.add(f.id); else off.delete(f.id); write('lab-fx-off', [...off]); go(); sync(); });
    });
    box.querySelectorAll('[data-fx-all]').forEach((b) => b.addEventListener('click', () => { off = new Set(b.dataset.fxAll === 'on' ? [] : FX.map((f) => f.id)); write('lab-fx-off', [...off]); sync(); }));
    sync();
  }

  const api = window.ThemeFX = { play, settle, picker, count: () => FX.filter(isOn).length, ids: FX.map((f) => f.id), force: null };
})();
