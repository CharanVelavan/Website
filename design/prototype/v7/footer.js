
// ===================== footer: a flip-dot sign that Scout stands on =====================
// One canvas of dots, each flipping between two faces. The sign rests on the name (or the visitor's own message), the
// links borrow it while they are pointed at, and the pointer and Scout's landings flip whatever they touch.
function setupFooter() {
  const footer = document.getElementById('footer'), wrap = footer.querySelector('.sign');
  const canvas = document.getElementById('sign'), ctx = canvas.getContext('2d');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  // ---------- letters: the usual 5x7 font, five columns a letter, ASCII 32 to 90 ----------
  const FONT = '000000000000005F00000007000700147F147F14242A7F2A12231308646236495522500005030000001C2241000041221C00' +
    '14083E081408083E080800503000000808080808006060000020100804023E5149453E00427F400042615149462141454B31' +
    '1814127F1027454545393C4A49493001710905033649494936064949291E003636000000563600000814224100' +
    '141414141400412214080201510906324979413E7E1111117E7F494949363E414141227F4141221C7F494949417F090909013E4149497A' +
    '7F0808087F00417F41002040413F017F081422417F404040407F020C027F7F0408107F3E4141413E7F090909063E4151215E7F09192946' +
    '464949493101017F01013F4040403F1F2040201F3F4038403F631408146307087008076151494543';
  const column = (ch, x) => {
    if (ch === '♥') return [0x0E, 0x1F, 0x3E, 0x1F, 0x0E][x];
    const n = ch.charCodeAt(0) - 32;
    return n >= 0 && n < 59 ? parseInt(FONT.substr(n * 10 + x * 2, 2), 16) : 0;
  };
  const clean = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/<3|❤️?/g, '♥').replace(/[‘’]/g, "'").toUpperCase();

  // ---------- the dots ----------
  const FLIP = 0.24; // seconds a dot takes to turn over
  const NAME = 'Charan Velavan';
  let cols = 0, rows = 0, pitch = 1, width = 0, dpr = 1;
  let turn, word, next, due, hotFrom, hotTo, blue; // per dot: face (0 to 1), its place in the word, a change on its way, a touch
  let resting = NAME, shown = '', ink, off, accent;

  function rasterise(text) {
    const bits = new Uint8Array(cols * rows), max = Math.floor((cols - 3) / 6), t = clean(text);
    let lines = [t];
    if (t.length > max) {
      lines = [];
      for (const w of t.split(' ')) {
        const last = lines[lines.length - 1];
        if (last !== undefined && (last + ' ' + w).length <= max) lines[lines.length - 1] += ' ' + w; else lines.push(w);
      }
      if (lines.length > 2 || lines.some((l) => l.length > max)) lines = [t.slice(0, max), t.slice(max, max * 2)];
    }
    const top = Math.round((rows - (lines.length * 9 - 2)) / 2);
    lines.forEach((line, l) => [...line].forEach((ch, i) => {
      for (let x = 0; x < 5; x++) for (let y = 0, c = column(ch, x); y < 7; y++) {
        if (c >> y & 1) bits[(top + l * 9 + y) * cols + 2 + i * 6 + x] = 1;
      }
    }));
    return bits;
  }
  // the change spreads out from the column that caused it, so the word visibly comes from the link or from Scout
  function show(text, from = null) {
    if (text === shown || !cols) return;
    shown = text;
    const bits = rasterise(text), now = performance.now(); let n = 0, cx = 0, cy = 0;
    for (let i = 0; i < bits.length; i++) {
      if (bits[i] !== next[i]) { n++; cx += i % cols; cy += Math.floor(i / cols); }
      next[i] = bits[i];
      due[i] = now + (from === null ? 0 : Math.abs(i % cols - from) * 280 / cols);
    }
    if (reduced) settle(); else wake();
    return n ? [cx / n, cy / n] : null; // the middle of what changed
  }
  function settle() { word.set(next); due.fill(0); hotTo.fill(0); blue.fill(0); turn.set(word); draw(); }
  function touch(cx, cy, r) {
    const now = performance.now();
    for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(rows - 1, cy + r); y++) {
      for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(cols - 1, cx + r); x++) {
        if (Math.hypot(x - cx, y - cy) > r) continue;
        const i = y * cols + x; hotFrom[i] = now; hotTo[i] = now + 380 + Math.random() * 260;
      }
    }
    wake();
  }
  function ripple(cx, cy, reach) {
    const now = performance.now();
    for (let i = 0; i < turn.length; i++) {
      const d = Math.hypot(i % cols - cx, Math.floor(i / cols) - cy);
      if (d <= reach) { hotFrom[i] = now + d * 17; hotTo[i] = hotFrom[i] + 170; }
    }
    wake();
  }

  function stepDots(now, dt) {
    let busy = false;
    for (let i = 0; i < turn.length; i++) {
      if (due[i]) { if (now >= due[i]) { word[i] = next[i]; due[i] = 0; } else busy = true; }
      const hot = now >= hotFrom[i] && now < hotTo[i], want = hot ? 1 - word[i] : word[i];
      if (now < hotTo[i]) busy = true;
      if (want) { if (hot) blue[i] = 1; else if (turn[i] < 0.5 || turn[i] === 1) blue[i] = 0; }
      if (turn[i] !== want) { turn[i] = clamp(turn[i] + (want ? dt : -dt) / FLIP, 0, 1); busy = true; }
    }
    return busy;
  }
  function draw() {
    ctx.setTransform(dpr * pitch, 0, 0, dpr * pitch, 0, 0);
    ctx.clearRect(0, 0, cols, rows);
    const faces = [new Path2D(), new Path2D(), new Path2D()];
    for (let i = 0; i < turn.length; i++) {
      const x = i % cols + 0.5, y = Math.floor(i / cols) + 0.5, a = turn[i];
      const path = faces[a < 0.5 ? 0 : 1 + blue[i]], squash = Math.max(0.1, Math.abs(Math.cos(a * Math.PI)));
      path.moveTo(x + 0.4 * Math.SQRT1_2, y - 0.4 * Math.SQRT1_2);
      path.ellipse(x, y, 0.4, 0.4 * squash, -Math.PI / 4, 0, Math.PI * 2);
    }
    [off, ink, accent].forEach((c, k) => { ctx.fillStyle = c; ctx.fill(faces[k]); });
  }
  function paint() {
    const css = getComputedStyle(document.documentElement), v = (k) => css.getPropertyValue(k).trim();
    ink = v('--ink'); off = v('--line'); accent = v('--ac');
    if (cols) draw();
  }

  // ---------- Scout ----------
  const bot = footer.querySelector('.fscout'), says = footer.querySelector('.fscout-says');
  const SIZE = 48, GRAVITY = 2600;
  bot.append(document.querySelector('#scout svg').cloneNode(true));
  const svg = bot.firstElementChild;
  const S = { x: 0, y: 0, vx: 0, vy: 0, mode: 'off', goal: null, lean: 0, opening: false, thrown: false };
  let hush;
  const floor = () => canvas.offsetTop - SIZE + 3 + pitch * 0.1; // his feet end 3px above the bottom of his box
  const rightEdge = () => wrap.clientWidth - SIZE;
  const cell = () => (S.x + SIZE / 2) / pitch;
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  function say(text, ms = 2600) {
    clearTimeout(hush); says.textContent = text; says.classList.add('on'); placeScout();
    hush = setTimeout(() => says.classList.remove('on'), ms);
  }
  function placeScout() {
    const x = S.mode === 'walk' ? Math.round(S.x / 3) * 3 : S.x; // he walks in whole pixels of his own
    bot.style.transform = `translate(${x}px, ${S.y}px)`;
    svg.style.transform = S.lean ? `rotate(${S.lean}deg)` : '';
    const left = x + SIZE + 10 + says.offsetWidth > wrap.clientWidth;
    says.style.transform = `translate(${left ? x - 8 - says.offsetWidth : x + SIZE + 8}px, ${S.y + 8}px)`;
  }
  function setMode(m) {
    S.mode = m;
    for (const [c, k] of [['held', 'held'], ['air', 'air'], ['walking', 'walk']]) bot.classList.toggle(c, m === k);
  }
  function land(speed) {
    splash(wrap.getBoundingClientRect().left + S.x + SIZE / 2);
    if (S.opening) { S.opening = false; ripple(cell(), 0, 14); show(resting, cell()); say('Go on, throw me.', 5000); }
    else ripple(cell(), 0, clamp(speed / 60, 5, 40));
    if (S.thrown && speed > 700) say(pick(['Again!', 'Nice arm.', 'Logged as a bug.', 'That one hurt.']));
    S.thrown = false;
  }
  function stepScout(dt) {
    if (S.mode === 'held') { S.lean += (clamp(S.vx / 40, -35, 35) - S.lean) * Math.min(1, dt * 12); S.vx *= Math.exp(-dt * 8); placeScout(); return true; }
    if (S.mode === 'air') {
      S.vy += GRAVITY * dt; S.x += S.vx * dt; S.y += S.vy * dt; S.lean *= Math.exp(-dt * 10);
      if (S.x < 0 || S.x > rightEdge()) { S.x = clamp(S.x, 0, rightEdge()); S.vx *= -0.5; }
      if (S.vy > 0 && S.y >= floor()) {
        const speed = S.vy; S.y = floor(); land(speed);
        if (speed > 420) { S.vy = -speed * 0.32; S.vx *= 0.6; }
        else { S.vx = S.vy = S.lean = 0; S.goal = null; setMode('idle'); }
      }
      placeScout(); return true;
    }
    if (S.mode === 'walk') {
      const d = S.goal - S.x, step = 190 * dt;
      if (Math.abs(d) <= step) { S.x = S.goal; setMode('idle'); } else S.x += Math.sign(d) * step;
      placeScout(); return S.mode === 'walk';
    }
    return false;
  }

  // ---------- one loop, which sleeps when nothing moves or the sign is off screen ----------
  let raf = 0, last = 0, inView = false;
  function wake() { if (!raf && inView) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  function tick(now) {
    const dt = clamp((now - last) / 1000, 0, 0.034); last = now; raf = 0;
    const moving = stepScout(dt), flipping = stepDots(performance.now(), dt);
    if (flipping) draw();
    if ((moving || flipping) && inView) raf = requestAnimationFrame(tick);
  }

  function layout() {
    const w = wrap.clientWidth; if (!w || w === width) return;
    const share = width ? S.x / Math.max(1, width - SIZE) : 0.72;
    width = w; dpr = Math.min(devicePixelRatio || 1, 2.5);
    [cols, rows] = w >= 640 ? [87, 11] : [45, 20];
    pitch = w / cols;
    const n = cols * rows;
    turn = new Float32Array(n); word = new Uint8Array(n); next = new Uint8Array(n); blue = new Uint8Array(n);
    due = new Float64Array(n); hotFrom = new Float64Array(n); hotTo = new Float64Array(n);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(rows * pitch * dpr); canvas.style.height = rows * pitch + 'px';
    S.x = share * (w - SIZE);
    const waiting = S.mode === 'off' && !reduced;
    if (waiting) S.y = floor() - 220; else { S.y = floor(); setMode('idle'); }
    bot.style.visibility = waiting ? 'hidden' : '';
    if (!waiting && !S.opening) { next.set(rasterise(shown || resting)); shown = shown || resting; settle(); } else draw();
    placeScout();
  }
  paint(); layout();
  new ResizeObserver(layout).observe(wrap);
  themeHooks.push(paint); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', paint);

  // the opening: the sign is blank until Scout drops onto it, and the name spreads from where he lands
  new IntersectionObserver(([e]) => {
    inView = e.isIntersecting;
    if (inView && e.intersectionRatio > 0.55 && S.mode === 'off') { S.opening = true; bot.style.visibility = ''; setMode('air'); }
    if (inView) wake();
  }, { threshold: [0, 0.6] }).observe(canvas);

  // ---------- touching the sign ----------
  const at = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / pitch - 0.5, (e.clientY - r.top) / pitch - 0.5]; };
  let trail = null;
  if (!reduced) {
    canvas.addEventListener('pointermove', (e) => {
      const [x, y] = at(e), [px, py] = trail || [x, y], n = Math.ceil(Math.hypot(x - px, y - py)) || 1;
      for (let k = 1; k <= n; k++) touch(px + (x - px) * k / n, py + (y - py) * k / n, 1.5);
      trail = [x, y];
    });
    canvas.addEventListener('pointerleave', () => { trail = null; });
    canvas.addEventListener('pointerdown', (e) => { ripple(...at(e), 26); });
    // Scout looks at a mouse and walks after it, but stops short so he is easy to pick up
    footer.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || S.mode === 'held' || S.mode === 'off') return;
      const r = wrap.getBoundingClientRect(), d = e.clientX - r.left - S.x - SIZE / 2, dy = e.clientY - r.top - S.y - SIZE / 2;
      bot.style.setProperty('--look-x', (Math.abs(d) < 30 ? 0 : Math.sign(d)) + 'px');
      bot.style.setProperty('--look-y', (Math.abs(dy) < 30 ? 0 : Math.sign(dy)) + 'px');
      if (S.mode === 'air' || (S.mode === 'idle' && Math.abs(d) < 110)) return;
      S.goal = clamp(S.x + d - Math.sign(d) * 60, 0, rightEdge());
      if (Math.abs(S.goal - S.x) > 3) { setMode('walk'); wake(); }
    });
  }

  // ---------- picking Scout up: he follows the pointer exactly, and leaves with its speed ----------
  const QUIPS = ['He built me. I’m proof.', 'I live down here.', 'He’s still debugging me.', 'Trust me, I’m hardware.'];
  let grab = null;
  bot.addEventListener('pointerdown', (e) => {
    if (reduced || e.button || S.opening) return;
    bot.setPointerCapture(e.pointerId);
    grab = { id: e.pointerId, dx: e.clientX - S.x, dy: e.clientY - S.y, x: e.clientX, y: e.clientY, moved: false, path: [[e.timeStamp, e.clientX, e.clientY]] };
    S.vx = S.vy = 0; setMode('held'); wake();
  });
  bot.addEventListener('pointermove', (e) => {
    if (!grab || e.pointerId !== grab.id) return;
    if (!grab.moved) { if (Math.hypot(e.clientX - grab.x, e.clientY - grab.y) < 6) return; grab.moved = true; say('Hey! Put me down.', 1800); }
    const prev = grab.path[grab.path.length - 1];
    grab.path.push([e.timeStamp, e.clientX, e.clientY]); while (grab.path.length > 2 && e.timeStamp - grab.path[0][0] > 90) grab.path.shift();
    S.vx = (e.clientX - prev[1]) / Math.max(4, e.timeStamp - prev[0]) * 1000;
    S.x = clamp(e.clientX - grab.dx, 0, rightEdge());
    S.y = Math.min(e.clientY - grab.dy, footer.offsetHeight - wrap.offsetTop - SIZE - 16); // never past the end of the page
    placeScout();
  });
  function release(e) {
    if (!grab || e.pointerId !== grab.id) return;
    const g = grab, [t0, x0, y0] = g.path[0], dt = e.timeStamp - t0, still = e.timeStamp - g.path[g.path.length - 1][0] > 80;
    grab = null; setMode('air');
    if (!g.moved) { S.vx = 0; S.vy = -430; if (e.type === 'pointerup') say(pick(QUIPS)); }
    else {
      S.thrown = true;
      S.vx = still || dt < 8 ? 0 : clamp((e.clientX - x0) / dt * 1000, -2600, 2600);
      S.vy = still || dt < 8 ? 0 : clamp((e.clientY - y0) / dt * 1000, -2000, 2000);
      // dropped below the sign, he jumps back up onto it
      if (S.y > floor()) S.vy = -Math.sqrt(2 * GRAVITY * (S.y - floor() + 40));
    }
    wake();
  }
  bot.addEventListener('pointerup', release); bot.addEventListener('pointercancel', release);
  bot.addEventListener('click', (e) => { if (!e.detail || reduced) say(pick(QUIPS)); }); // Enter or Space: he answers, without the jump

  // ---------- links and the visitor's own message ----------
  const input = document.getElementById('signText');
  let back;
  for (const a of footer.querySelectorAll('[data-say]')) {
    const on = () => {
      if (S.mode === 'off' || S.opening) return;
      clearTimeout(back); const r = a.getBoundingClientRect(), c = canvas.getBoundingClientRect();
      show(a.dataset.say, (r.left + r.width / 2 - c.left) / pitch);
    };
    const leave = () => { clearTimeout(back); back = setTimeout(() => { if (shown) show(resting, cols / 2); }, 160); };
    a.addEventListener('pointerenter', on); a.addEventListener('pointerleave', leave);
    a.addEventListener('focus', on); a.addEventListener('blur', leave);
  }
  const mail = document.getElementById('footMail'), address = mail.href;
  input.addEventListener('input', () => {
    clearTimeout(back); const text = input.value.trim();
    resting = text || NAME;
    // the mail button takes whatever is on the sign with it
    mail.href = text ? address + '?subject=' + encodeURIComponent('Hi from your website') + '&body=' + encodeURIComponent(text + '\n\n') : address;
    mail.setAttribute('aria-label', text ? 'Email me this message' : 'Email me');
    if (S.mode === 'off' || S.opening) return;
    const spot = show(resting); if (spot && !reduced) ripple(...spot, 7); // each letter lands with a splash
  });
  mail.addEventListener('click', () => { if (input.value.trim()) track('sign_message'); });
  // Enter, or the dots: a wave of blue runs across the sign and Scout jumps it
  footer.querySelector('.sign-form').addEventListener('submit', (e) => {
    e.preventDefault(); track('sign_flash');
    if (reduced || S.mode === 'off' || S.opening) return;
    splash(canvas.getBoundingClientRect().left);
    const now = performance.now();
    for (let i = 0; i < turn.length; i++) { hotFrom[i] = now + (i % cols + Math.floor(i / cols) * 0.6) * 620 / cols; hotTo[i] = hotFrom[i] + 210; }
    if (S.mode !== 'held' && S.mode !== 'air') { S.vx = 0; S.vy = -560; setMode('air'); }
    wake();
  });

  // ---------- the lights: the same switch as the one in the header, and the sign says what it will do ----------
  const lights = document.getElementById('footMode');
  const syncLights = () => {
    const d = isDark(); lights.classList.toggle('dark', d); lights.dataset.say = d ? 'Lights on' : 'Lights off';
    lights.setAttribute('aria-label', d ? 'Switch to light mode' : 'Switch to dark mode');
  };
  lights.addEventListener('click', () => {
    const m = isDark() ? 'light' : 'dark'; revealMode(m, lights); store.set('lab-theme', m); track('mode', { mode: m, via: 'footer' });
  });
  themeHooks.push(syncLights); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', syncLights); syncLights();

  // ---------- the header leaves once the terminal card reaches it, so it never covers the ending ----------
  const header = document.querySelector('header.bar'), card = document.querySelector('#contact .card');
  const clearHeader = () => { const r = card.getBoundingClientRect(); if (r.height) header.classList.toggle('away', r.top < innerHeight * 0.08 + 1); };
  new IntersectionObserver(clearHeader, { rootMargin: '0px 0px -92% 0px', threshold: [0, 0.01] }).observe(card);
  new IntersectionObserver(clearHeader).observe(footer); // a jump to the end can skip the card altogether
}
setupFooter();
