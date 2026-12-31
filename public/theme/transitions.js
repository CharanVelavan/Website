// The light/dark transitions. The circle plays by default; Settings in the lab adds others, each drawn from a project, and
// the chosen ones take turns. The lab (design/prototype/v7/settings.js) and the Next.js pages (src/lib/theme-reveal.js)
// share this file.
//
// An effect is one of two kinds:
// - a reveal: `frame(t, c)` uncovers a snapshot of the new theme over the old one
// - a cover: `flip` is the moment (0 to 1) when its drawing hides the whole page and the theme changes underneath
// `draw(layer, c)` returns a function of t that moves whatever is drawn on top. A cover always has one.
(() => {
  const E = { c: (v) => Math.min(1, Math.max(0, v)), s: (t, a, b) => E.c((t - a) / (b - a)), io: (t) => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2), o: (t) => 1 - (1 - t) ** 3 };
  const mix = (a, b, k) => a + (b - a) * k;
  const ACC = '#3F6DF5';
  const range = (n) => Array.from({ length: n }, (_, i) => i);
  const px = (v) => v.toFixed(1);
  const poly = (pts) => `polygon(${pts.map(([x, y]) => `${px(x)}px ${px(y)}px`).join(', ')})`;
  const shapes = (d) => `path("${d.join('')}")`;
  const circle = (x, y, r) => `M${px(x - r)} ${px(y)}a${px(r)} ${px(r)} 0 1 0 ${px(2 * r)} 0a${px(r)} ${px(r)} 0 1 0 ${px(-2 * r)} 0Z`;
  const svg = (layer, c, inner) => { layer.innerHTML = `<svg width="${c.W}" height="${c.H}" viewBox="0 0 ${c.W} ${c.H}" style="position:absolute;inset:0;overflow:visible">${inner}</svg>`; return layer.firstChild; };
  const at = (el, x, y, more = '') => el.setAttribute('transform', `translate(${px(x)} ${px(y)}) ${more}`);

  // ---------- drawings for the project effects (centred on 0,0; about 60 units wide) ----------
  const DRONE = `<g stroke="${ACC}" stroke-width="4" stroke-linecap="round"><path d="M-18-18 18 18M18-18-18 18"/></g><rect x="-9" y="-11" width="18" height="22" rx="6" fill="${ACC}"/><circle cy="-5" r="3" fill="#fff"/>`
    + [[-18, -18], [18, -18], [-18, 18], [18, 18]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11" fill="${ACC}" fill-opacity=".22" stroke="${ACC}" stroke-width="1.5"/><path class="rot" data-x="${x}" data-y="${y}" d="M-9 0H9" stroke="${ACC}" stroke-width="2.5"/>`).join('');
  const spin = (el, t) => el.querySelectorAll('.rot').forEach((r) => r.setAttribute('transform', `translate(${r.dataset.x} ${r.dataset.y}) rotate(${t * 2900 % 360})`));
  const BOAT = `<path d="M-52 8H52L40 28H-42Z" fill="${ACC}"/><path d="M-52 8H52L50 12H-50Z" fill="#fff" fill-opacity=".75"/><path d="M-34-8H16L22-14H-28Z" fill="#16307E"/><path d="M-22-8V8M8-8V8M32 8V-24" stroke="#16307E" stroke-width="3"/><circle cx="32" cy="-26" r="4" fill="#FFB020"/>`;
  const SCOUT = `<g shape-rendering="crispEdges"><path fill="#90aeff" d="M9 0h2v1H9zM3 4h10v1H3zM2 5h1v1H2zM13 5h1v1h-1z"/><path fill="#cfdcff" d="M3 6h10v5H3zM6 11h4v1H6z"/><path fill="#5982f5" d="M9 1h2v1H9zM8 2h1v1H8zM7 3h1v1H7zM3 5h10v1H3zM2 6h1v5H2zM13 6h1v5h-1zM3 11h3v1H3zM10 11h3v1h-3zM7 12h2v1H7z"/><path fill="#3057cb" d="M1 7h1v3H1zM14 7h1v3h-1zM2 11h1v1H2zM13 11h1v1h-1zM3 12h4v1H3zM9 12h4v1H9zM5 7h2v3H5zM9 7h2v3H9zM6 13h4v1H6z"/><path fill="#5982f5" d="M5 14h2v1H5zM9 14h2v1H9z"/></g>`;

  let drawn = 0; // keeps the ids inside each drawing unique

  const FX = [
    // grows out of the pressed button
    { id: 'circle', name: 'Circle', len: 700, n: 1, ease: 'cubic-bezier(.22, 1, .36, 1)', poster: .12, frame: (t, c) => ({ clipPath: `circle(${px(c.R * t)}px at ${px(c.x)}px ${px(c.y)}px)` }) },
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
    { id: 'nephele', name: 'Hello, Nephele', from: 'Nephele 2.0', len: 2000, n: 80, poster: .57,
      // the robot rises, glances around and blinks. Its eyes open onto the new theme, which grows out of them
      prep(c) { c.s = Math.min(c.W / 300, c.H / 420); c.eye = c.H * .42 + 6 * c.s; c.far = Math.hypot(c.W / 2 + 27 * c.s, Math.max(c.eye, c.H - c.eye)) * 1.04; },
      eyes(t, c) {
        const open = E.o(E.s(t, .49, .56)), grow = E.io(E.s(t, .58, 1));
        return [-27, 27].map((x) => [c.W / 2 + x * c.s, c.eye, mix(13 * c.s, c.far, grow) * E.s(t, .485, .49), mix(24 * c.s * open, c.far, grow)]);
      },
      frame(t, c) { return { clipPath: shapes(this.eyes(t, c).map(([x, y, a, b]) => `M${px(x - a)} ${px(y)}a${px(a)} ${px(b)} 0 1 0 ${px(2 * a)} 0a${px(a)} ${px(b)} 0 1 0 ${px(-2 * a)} 0Z`)) }; },
      draw(layer, c) {
        const id = `nephele-${++drawn}`, two = '<ellipse/><ellipse/>';
        const s = svg(layer, c, `<defs><mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${c.W}" height="${c.H}"><rect width="${c.W}" height="${c.H}" fill="#fff"/><g fill="#000">${two}</g></mask>
          <linearGradient id="${id}b"><stop stop-color="#0E1013"/><stop offset=".3" stop-color="#3A3F48"/><stop offset=".6" stop-color="#1B1E23"/><stop offset="1" stop-color="#0A0B0D"/></linearGradient>
          <linearGradient id="${id}h" x2="0" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#D9DEE6"/></linearGradient></defs>
          <g mask="url(#${id})"><g><g stroke="#565D69" stroke-width="1.5"><path d="M-68 86H68L112 128H-112Z" fill="url(#${id}b)"/><path d="M-112 128H112L99 480H-99Z" fill="url(#${id}b)"/></g>
          <g fill="#F4F6F9" font-family="Switzer, system-ui, sans-serif" font-weight="700" text-anchor="middle"><text y="186" font-size="34" textLength="158">NEPHELE</text><text y="222" font-size="28" textLength="48">2.0</text></g>
          <path d="M-24 60H24V88H-24Z" fill="#8A919C"/>
          <g><rect x="-100" y="-68" width="200" height="134" rx="7" fill="url(#${id}h)" stroke="#AEB6C2" stroke-width="1.5"/><circle cy="-51" r="5.5" fill="#15181D"/><circle cx="1.5" cy="-52.5" r="1.6" fill="#7FA2FF"/>
          <rect x="-74" y="-36" width="148" height="86" rx="5" fill="#070C11"/><g fill="#E6FAFF" stroke="#54D3F5" stroke-width="3" stroke-opacity=".75">${two}</g></g></g></g>
          <g fill="none" stroke="#54D3F5" stroke-width="${3 * c.s}">${two}</g>`);
        const holes = s.querySelector('mask g').children, robot = s.children[1].firstChild, head = robot.lastElementChild, lit = head.lastElementChild, rims = s.lastElementChild;
        const oval = (el, x, y, a, b) => Object.entries({ cx: x, cy: y, rx: a, ry: b }).forEach(([k, v]) => el.setAttribute(k, v));
        const side = c.x > c.W / 2 ? 1 : -1;
        return (t) => {
          const up = E.s(t, 0, .26), rise = 1 + 2.2 * (up - 1) ** 3 + 1.2 * (up - 1) ** 2; // a small overshoot as it stops
          at(robot, c.W / 2, c.H * .42 + (1 - rise) * c.H * .75, `scale(${c.s})`);
          // first towards the pressed button, then the other way, then straight ahead
          const look = side * (E.io(E.s(t, .2, .27)) - 2 * E.io(E.s(t, .31, .37)) + E.io(E.s(t, .4, .45)));
          head.setAttribute('transform', `rotate(${look * 3} 0 66)`);
          const lid = 1 - E.s(t, .43, .485);
          [...lit.children].forEach((el, i) => oval(el, (i ? 27 : -27) + look * 11, 6 - Math.abs(look) * 3, 13, Math.max(1.2, 24 * lid)));
          lit.style.opacity = t < .49 ? 1 : 0;
          this.eyes(t, c).forEach(([x, y, a, b], i) => { oval(holes[i], x, y, a, b); oval(rims.children[i], x, y, a, b); });
          rims.style.opacity = E.s(t, .485, .49) * (1 - E.s(t, .62, .78));
        };
      } },
    { id: 'mood', name: 'Mood pixels', from: 'DEMS', len: 1900, flip: .5, poster: .62,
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
    { id: 'scout', name: 'Scout’s switch', from: 'Pixel robot', len: 2100, n: 72, poster: .66,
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

  ];

  const root = document.documentElement;
  const css = ['.fx-layer{position:fixed;inset:0;z-index:2147483000;overflow:hidden;pointer-events:none;contain:strict}', '.fx-layer.over{view-transition-name:theme-fx}',
    '::view-transition-group(theme-fx),::view-transition-new(theme-fx){animation:none;mix-blend-mode:normal}',
    '.fxt{position:relative;display:block;overflow:hidden;contain:strict;pointer-events:none}', '.fxt>*{position:absolute;inset:0}', '.fx-old,.fx-new{--c:#111;background:#fff}', '.fx-dark{--c:#f2f2f2;background:#111}',
    '.fx-old::before,.fx-new::before{content:"";position:absolute;left:12%;top:28%;width:52%;height:10%;border-radius:9px;background:var(--c);box-shadow:0 1.1em 0 -.1em color-mix(in srgb,var(--c) 35%,transparent)}'];
  document.head.append(Object.assign(document.createElement('style'), { textContent: css.join('\n') }));

  // ---------- which ones are in the shuffle ----------
  const read = (k) => { try { const v = JSON.parse(localStorage.getItem(k)); return Array.isArray(v) ? v : null; } catch { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage is optional */ } };
  const saved = () => new Set(read('lab-fx') || ['circle']);
  let on = saved(), bag = read('lab-fx-bag') || [], last = null;
  addEventListener('storage', (e) => { if (e.key === 'lab-fx') on = saved(); });
  const choose = (ids) => { on = new Set(ids); write('lab-fx', ids); };
  const chosen = () => FX.filter((f) => on.has(f.id)).map((f) => f.id);
  // every chosen effect plays once, in random order, before any repeats
  function next() {
    if (api.force) return FX.find((f) => f.id === api.force);
    const ids = chosen();
    bag = bag.filter((id) => ids.includes(id));
    if (!bag.length) {
      bag = ids; for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
      if (bag.length > 1 && bag.at(-1) === last) bag.unshift(bag.pop());
    }
    last = bag.pop(); write('lab-fx-bag', bag);
    return FX.find((f) => f.id === last);
  }

  // ---------- playing one ----------
  // c: what an effect needs to know. x, y: the pressed button. k: the scale of its drawing (1 on a laptop)
  const context = (W, H, b, toDark, mini) => { const x = b.l + b.w / 2, y = b.t + b.h / 2; return { x, y, W, H, b, toDark, mini, k: E.c(Math.min(W, H) / 800 * (mini ? 1.5 : 1) + (mini ? 0 : .15)), R: Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) }; };
  const sample = (f, key, c) => { const n = f.n || 48; return range(n + 1).map((i) => ({ ...f[key](i / n, c), offset: i / n })); };
  const clock = (f) => ({ duration: f.len, easing: f.ease || 'linear', fill: 'both' });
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
    const layer = Object.assign(document.createElement('div'), { className: 'fx-layer', ariaHidden: 'true' });
    let applied = false, frame = 0, anims = [];
    // Without theme-snap, elements with a colour transition would still be fading as the new theme shows.
    const apply = () => { if (applied) return; applied = true; root.classList.add('theme-snap'); change(); getComputedStyle(document.body).color; root.classList.remove('theme-snap'); };
    return new Promise((done) => {
      let stop = () => {};
      const end = () => { if (current !== end) return; current = null; cancelAnimationFrame(frame); apply(); stop(); anims.forEach((a) => a.cancel()); layer.remove(); done(); };
      current = end;
      // the drawing follows the reveal's own clock when there is one, so the two stay together on a slow page
      const run = (tick) => { const t0 = performance.now(); const step = () => { tick(E.c((anims.length ? anims[0].currentTime : performance.now() - t0) / f.len)); frame = requestAnimationFrame(step); }; step(); };
      if (f.flip) {
        // timers, not frames: a tab in the background still changes theme
        const timers = [setTimeout(apply, f.len * f.flip), setTimeout(end, f.len)]; stop = () => timers.forEach(clearTimeout);
        document.body.append(layer); run(f.draw(layer, c)); return;
      }
      let tick;
      const vt = document.startViewTransition(() => { if (current !== end) return; apply(); if (f.draw) { layer.classList.add('over'); document.body.append(layer); tick = f.draw(layer, c); tick(0); } });
      stop = () => vt.skipTransition();
      vt.ready.then(() => {
        if (current !== end) return;
        // cancelled at the end: left in place, they would also apply to the next transition
        anims.push(root.animate(sample(f, 'frame', c), { ...clock(f), pseudoElement: '::view-transition-new(root)' }));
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
    el.style.fontSize = H * .2 + 'px';
    el.innerHTML = '<span class="fx-old"></span><span class="fx-new fx-dark"></span><span></span>';
    const [old, fresh, layer] = el.children, tick = f.draw && f.draw(layer, c), anims = [];
    if (f.flip) fresh.hidden = true;
    else anims.push(fresh.animate(sample(f, 'frame', c), clock(f)));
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
    box.innerHTML = `<div class="fxall"><button type="button" class="pill" data-fx-all>Select all</button><button type="button" class="pill" data-fx-reset>Reset</button></div><div class="fxgrid">${FX.map((f) => `<button type="button" data-fx-id="${f.id}"><span class="fxt" aria-hidden="true"></span><span class="fxn">${f.name}<small>${f.from || 'Default'}</small></span></button>`).join('')}</div>`;
    const sync = () => { box.querySelectorAll('[data-fx-id]').forEach((b) => b.setAttribute('aria-pressed', String(on.has(b.dataset.fxId)))); changed(on.size, FX.length); };
    box.querySelectorAll('[data-fx-id]').forEach((b) => {
      const f = FX.find((x) => x.id === b.dataset.fxId), go = preview(b.firstChild, f);
      b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') go(); });
      b.addEventListener('focus', () => { if (b.matches(':focus-visible')) go(); });
      b.addEventListener('click', () => { choose(FX.map((x) => x.id).filter((id) => (id === f.id ? !on.has(id) : on.has(id)))); go(); sync(); });
    });
    box.querySelector('[data-fx-all]').addEventListener('click', () => { choose(FX.map((f) => f.id)); sync(); });
    box.querySelector('[data-fx-reset]').addEventListener('click', () => { choose(['circle']); sync(); });
    sync();
  }

  const api = window.ThemeFX = { play, settle, picker, count: () => chosen().length, ids: FX.map((f) => f.id), force: null };
})();
