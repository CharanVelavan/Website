
// Native scrolling for Lite and reduced motion. In 3D we drive the same scroll position,
// so tab order, anchor navigation and the no-script layout all agree.
// any carousel row: the awards row by default, also each job's picture row (ui.js)
function awSetup(row = document.querySelector('#achievements .wins')) {
  if (!row || !row.children.length) return;
  // only the award cards' oversized photos drift (parallax); a gallery picture fits its card
  const cards = [...row.children], photos = cards.map(card => card.querySelector('.win > img'));
  const controls = row.nextElementSibling, [prev, next] = controls.querySelectorAll('button');
  const progress = controls.querySelector('i'), listeners = new Set(), last = cards.length - 1;
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const linkedCard = () => cards.findIndex(card => '#' + card.id === location.hash);
  let index = Math.max(0, linkedCard());
  let animated, width, step, position = 0, target = 0, frame = 0, drag, suppressClick = false;
  const clamp = x => Math.max(0, Math.min(last * step, x));
  function paint() {
    const offset = clamp(row.scrollLeft), centre = Math.round(offset / step);
    progress.style.width = (1 + offset / step) / cards.length * 100 + '%';
    prev.disabled = centre === 0;
    next.disabled = centre === last;
    if (animated) photos.forEach((img, i) => {
      if (!img) return;
      // Limit travel to the spare pixels on either side of the oversized image.
      const limit = (width / .85 - width) / 2;
      const shift = Math.max(-limit, Math.min(limit, (offset - i * step) * .4));
      img.style.transform = 'translateX(' + shift + 'px)';
    });
    if (index === centre) return;
    index = centre;
    listeners.forEach(fn => fn(index, cards[index].id.slice(3)));
  }
  // the 0.08 ease is per 60 fps frame; scaled by the real frame time, a slow device settles as fast
  let tickAt = 0;
  function tick(now) {
    frame = 0;
    const dt = tickAt ? Math.min(0.1, (now - tickAt) / 1000) : 1 / 60; tickAt = now;
    position += (target - position) * (1 - Math.pow(1 - .08, dt * 60));
    if (Math.abs(target - position) < .5) position = target;
    row.scrollLeft = position;
    if (position !== target) frame = requestAnimationFrame(tick); else tickAt = 0;
    paint();
  }
  function move(x) {
    target = clamp(x);
    if (!animated) { row.scrollLeft = target; paint(); }
    else if (!frame) frame = requestAnimationFrame(tick);
  }
  function go(i) { if (Number.isFinite(i)) move(Math.round(i) * step); }
  function layout() {
    width = cards[0].getBoundingClientRect().width;
    if (!width) return;
    step = width + parseFloat(getComputedStyle(row).columnGap);
    cancelAnimationFrame(frame); frame = 0; drag = null;
    animated = !LITE && !preference.matches && !document.documentElement.classList.contains('lite');
    row.classList.toggle('aw-motion', animated);
    if (!animated) photos.forEach(img => img?.style.removeProperty('transform'));
    row.scrollLeft = position = target = index * step;
    paint();
  }
  controls.hidden = false;
  layout();
  new ResizeObserver(layout).observe(row);
  window.addEventListener('hashchange', () => {
    const linked = linkedCard();
    if (linked >= 0) go(linked);
  });
  preference.addEventListener('change', layout);
  row.addEventListener('scroll', () => { if (!animated) paint(); });
  prev.onclick = () => go(index - 1);
  next.onclick = () => go(index + 1);
  row.addEventListener('keydown', e => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key) || e.altKey || e.metaKey || e.ctrlKey) return;
    e.preventDefault(); e.stopPropagation();
    go(index + (e.key === 'ArrowLeft' ? -1 : 1));
  });
  row.addEventListener('focusin', e => {
    const k = cards.findIndex(card => card.contains(e.target));
    if (k >= 0) go(k);
  });
  row.addEventListener('wheel', e => {
    if (!animated || e.ctrlKey || (!e.shiftKey && Math.abs(e.deltaY) >= Math.abs(e.deltaX))) return;
    const delta = e.shiftKey && e.deltaY ? e.deltaY : e.deltaX;
    if (!delta) return;
    e.preventDefault();
    move(target + delta * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? row.clientWidth : 1));
  }, { passive: false });
  row.addEventListener('dragstart', e => { if (animated) e.preventDefault(); });
  row.addEventListener('pointerdown', e => {
    suppressClick = false;
    if (!animated || !e.isPrimary || e.button !== 0) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, start: position };
  });
  row.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!suppressClick) {
      if (Math.hypot(dx, dy) < 8) return;
      if (Math.abs(dx) < Math.abs(dy)) { drag = null; return; }
      row.setPointerCapture(e.pointerId);
      suppressClick = true;
    }
    move(drag.start - dx * 1.4);
  });
  function release(e) {
    if (drag?.id !== e.pointerId) return;
    drag = null;
    if (suppressClick) go(target / step);
  }
  for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, release);
  row.addEventListener('click', e => {
    if (suppressClick && e.detail) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  return { go, get index() { return index; }, onCentre(fn) { listeners.add(fn); return () => listeners.delete(fn); } };
}
