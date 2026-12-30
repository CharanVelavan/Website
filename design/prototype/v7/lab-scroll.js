
// ===================== the lab tour moves one stop a swipe =====================
// The lab is one long scroll with a stop for every project. A wheel or trackpad swipe used to run through several of
// them; here each swipe, however long, moves the camera one stop, and a nudge too small to mean it moves nothing.
// Before the first stop and after the last the page scrolls as usual. Touch works the same way.
const stopY = (k) => {
  if (k > stepper.LAST) return Math.round(contactEl.getBoundingClientRect().top + scrollY); // the terminal, right after the lab
  const r = stopsEl.children[k].getBoundingClientRect(); return Math.round(r.top + scrollY + r.height / 2 - innerHeight / 2); };
const stepper = {
  LAST: TOUR.length - 1, target: -1, at: 0, wheelAt: 0, sum: 0, spent: false, prev: 0,
  ready() { return !route && layId === 'lab' && !LITE && !ENTER.on && !driving(); },
  nearest() { let best = 0, d = Infinity; for (let k = 0; k <= this.LAST; k++) { const v = Math.abs(stopY(k) - scrollY); if (v < d) { d = v; best = k; } } return best; },
  go(k) { this.target = k; this.at = performance.now(); Tour.stopNow(); scrollTo({ top: stopY(k), behavior: smooth() }); },
  // the stop a move in this direction leads to; -1 when the page should scroll by itself
  next(dir) {
    const y = scrollY, busy = this.target >= 0 && performance.now() - this.at < 900, first = stopY(0), last = stopY(this.LAST);
    const end = narrow() ? this.LAST : this.LAST + 1; // on a phone the work history comes between the lab and the terminal
    if (busy) { const k = this.target + dir; return k < 0 || k > end ? -1 : k; }
    if (y < first - 4) return dir > 0 && y > first - innerHeight * 0.3 ? 0 : -1;
    if (y > last + 4) {
      if (end > this.LAST && y < stopY(end) - 4) return dir > 0 ? end : this.LAST;
      return dir < 0 && y < stopY(end) + (end > this.LAST ? 5 : innerHeight * 0.3) ? this.LAST : -1;
    }
    const near = this.nearest(), off = stopY(near) - y, k = Math.abs(off) > 40 && Math.sign(off) === dir ? near : near + dir;
    return k < 0 || k > end ? -1 : k;
  }
};
addEventListener('wheel', (e) => {
  if (e.ctrlKey || !stepper.ready() || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY) return;
  for (let n = e.target; n && n !== document.body && n.nodeType === 1; n = n.parentElement) { // a panel with more to read scrolls itself
    if (n.scrollHeight > n.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(n).overflowY)) { if (n === panelEl || panelEl.contains(n) || n.closest('#settings, #lgrid, .term, [role="dialog"]')) return; }
  }
  const now = performance.now(), dir = Math.sign(e.deltaY), size = Math.abs(e.deltaY) * (e.deltaMode ? 33 : 1), quiet = now - stepper.wheelAt > 160;
  // a new swipe: after a pause, in the other direction, or a clear push while the last one is still coasting
  if (quiet || dir !== Math.sign(stepper.prev) || (stepper.spent && now - stepper.at > 550 && size > Math.abs(stepper.prev) * 1.35 + 8)) { stepper.sum = 0; stepper.spent = false; }
  // a mouse wheel turned steadily keeps stepping, at a pace the camera can follow
  if (stepper.spent && now - stepper.at > 750 && size >= 90 && size === Math.abs(stepper.prev)) stepper.spent = false;
  stepper.wheelAt = now; stepper.prev = dir * size;
  if (stepper.spent) { if (e.cancelable) e.preventDefault(); return; } // the rest of a swipe that has already moved
  const k = stepper.next(dir); if (k < 0) { stepper.target = -1; return; }
  if (e.cancelable) e.preventDefault();
  stepper.sum += size; if (stepper.sum < 24) return;
  stepper.spent = true; stepper.go(k);
}, { passive: false });
// a finger: the first clear up or down movement is the step, and the rest of that swipe does nothing more. Sideways drags
// (look around), pinches and anything on a panel or button are left alone
let finger = null;
addEventListener('touchstart', (e) => {
  const t = e.touches[0]; finger = e.touches.length === 1 && stepper.ready() && !EX.on && !(e.target.closest && e.target.closest('#lpanel, #labbar, #lgrid, #settings, .term, [role="dialog"], input, textarea')) ? { x: t.clientX, y: t.clientY, mode: '' } : null;
}, { passive: true });
addEventListener('touchmove', (e) => {
  if (!finger) return; if (e.touches.length > 1) { finger = null; return; }
  const dx = e.touches[0].clientX - finger.x, dy = e.touches[0].clientY - finger.y;
  if (!finger.mode) {
    if (Math.hypot(dx, dy) < 4) return;
    if (Math.abs(dx) > Math.abs(dy) || !e.cancelable || stepper.next(dy < 0 ? 1 : -1) < 0) { finger = null; return; }
    finger.mode = 'swipe';
  }
  if (e.cancelable) e.preventDefault();
  if (finger.mode === 'swipe' && Math.abs(dy) > 22) { finger.mode = 'done'; const k = stepper.next(dy < 0 ? 1 : -1); if (k >= 0) stepper.go(k); }
}, { passive: false });
for (const type of ['touchend', 'touchcancel']) addEventListener(type, () => { finger = null; }, { passive: true });
addEventListener('keydown', (e) => {
  const dir = { ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[e.key];
  if (!dir || e.metaKey || e.ctrlKey || e.altKey || EX.on || !stepper.ready() || (e.target.closest && e.target.closest('input, textarea, select, button, a, [role="dialog"], #lpanel'))) return;
  const k = stepper.next(dir); if (k < 0) return;
  e.preventDefault(); if (!e.repeat || performance.now() - stepper.at > 750) stepper.go(k);
});
// anything else that leaves the page between two stops (the scrollbar, a swipe that began above the lab) settles on the nearer one
let settleT = 0;
addEventListener('scroll', () => {
  clearTimeout(settleT);
  settleT = setTimeout(() => {
    if (!stepper.ready() || EX.on || Tour.state === 'playing' || stepper.dragging || finger) return;
    const y = scrollY; if (y <= stopY(0) + 2 || y >= stopY(stepper.LAST) - 2) return;
    const k = stepper.nearest(); if (Math.abs(stopY(k) - y) > 3) stepper.go(k);
  }, 220);
}, { passive: true });
addEventListener('pointerdown', () => { stepper.dragging = true; }, true); addEventListener('pointerup', () => { stepper.dragging = false; }, true); addEventListener('pointercancel', () => { stepper.dragging = false; }, true);
