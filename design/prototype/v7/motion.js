
// ===================== motion: count-up numbers and word-by-word headings (the HTML keeps the final text) =====================
// ranges, arrow versions and model names ("15-20", "1.0 to 3.0", "RX65N") do not count
const COUNT_RE = /^([^\dA-Za-z]*)(\d[\d,]*(?:\.\d+)?)([^\d]*)$/;
function countTo(el) {
  const m = el.textContent.trim().match(COUNT_RE); if (!m) return;
  const [, pre, num, post] = m, to = parseFloat(num.replace(/,/g, '')), dec = (num.split('.')[1] || '').length, comma = num.includes(',');
  const fmt = (v) => pre + (comma ? v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : v.toFixed(dec)) + post;
  // hold the final width, so the text around it does not move while the digits grow
  el.style.display = 'inline-block'; el.style.minWidth = el.getBoundingClientRect().width + 'px'; el.style.fontVariantNumeric = 'tabular-nums';
  const t0 = performance.now(), D = 900, final = el.textContent;
  const step = (t) => { const k = Math.min(1, (t - t0) / D); el.textContent = k < 1 ? fmt(to * (1 - Math.pow(1 - k, 4))) : final; if (k < 1) requestAnimationFrame(step); };
  el.textContent = fmt(0); requestAnimationFrame(step);
}
// each word of a heading in its own span; the spaces stay text, so the heading wraps as before
function splitWords(h) {
  let i = 0; const walk = (n) => [...n.childNodes].forEach((c) => {
    if (c.nodeType === 1) return walk(c);
    if (c.nodeType !== 3 || !c.textContent.trim()) return;
    const f = document.createDocumentFragment();
    c.textContent.split(/(\s+)/).forEach((w) => { if (!w) return; if (/^\s+$/.test(w)) { f.append(w); return; } const s = document.createElement('span'); s.className = 'w'; s.style.setProperty('--i', i++); s.textContent = w; f.append(s); });
    c.replaceWith(f);
  });
  walk(h); h.classList.add('split');
}
if (!reduced) {
  const seen = new WeakSet();
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return; io.unobserve(e.target);
    if (e.target.classList.contains('split')) e.target.classList.add('in'); else countTo(e.target);
  }), { threshold: 0.6 });
  const watch = (root) => root.querySelectorAll('.kpis strong, .fig strong').forEach((el) => { if (!seen.has(el)) { seen.add(el); io.observe(el); } });
  document.querySelectorAll('.xch h2, #timeline h2').forEach((h) => { splitWords(h); io.observe(h); });
  watch(document);
  // case studies write their tabs on demand
  new MutationObserver(() => watch(document.getElementById('proj'))).observe(document.getElementById('proj'), { childList: true, subtree: true });
}

// Delegation survives bento rebuilds and project controls created on demand.
// Individual rotate/translate properties leave the lab's scroll transforms intact.
{
  const fine = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  let active;
  function reset() {
    if (!active) return;
    active.style.removeProperty('rotate');
    active.style.removeProperty('translate');
    active = null;
  }
  function follow(e) {
    if (!fine.matches || e.pointerType === 'touch') return;
    const el = e.target.closest('.bento a.cell, .btn.primary');
    if (el !== active) reset();
    if (!el) return;
    active = el;
    const r = el.getBoundingClientRect();
    const x = 2 * (e.clientX - r.left) / r.width - 1, y = 2 * (e.clientY - r.top) / r.height - 1;
    const distance = Math.hypot(x, y), scale = 6 / Math.max(1, distance);
    if (el.classList.contains('cell')) el.style.rotate = distance ? `${-y} ${x} 0 ${distance * scale}deg` : 'none';
    else el.style.translate = `${x * scale}px ${y * scale}px`;
  }
  if (!reduced && !LITE) {
    document.addEventListener('pointermove', follow);
    document.addEventListener('pointerout', e => { if (active && !active.contains(e.relatedTarget)) reset(); });
    fine.addEventListener('change', reset);
    window.addEventListener('blur', reset);
  }
}
