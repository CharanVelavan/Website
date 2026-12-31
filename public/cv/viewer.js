// The résumé viewer, shared by the lab and the React pages. It opens on any plain click on a link to /resume.pdf; without
// JavaScript, or with a modifier key, the link still opens the PDF. It starts as a preview over the page; a button takes
// it to the full window and back. design/prototype/tools/resume-pages.py makes the page
// pictures, the link areas and the spots Scout points at from public/resume.pdf.
(() => {
  if (window.openResume) return;
  const PDF = '/resume.pdf', LINKS = 'a[href$="/resume.pdf"]:not([data-pdf])';
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: '/cv/viewer.css' });
  document.head.append(css);

  let loading, dialog;
  // the page data is small and comes early; the pictures wait until someone is about to open the résumé
  const load = () => (loading ||= fetch('/cv/pages.json', { signal: AbortSignal.timeout(6000) })
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .catch((e) => { loading = null; throw e; }));
  const warm = () => load().then((data) => data.pages.forEach((p) => { new Image().src = p.src; })).catch(() => {});
  const early = () => setTimeout(() => load().catch(() => {}), 1500);
  if (document.readyState === 'complete') early(); else addEventListener('load', early, { once: true });

  const icon = (d) => `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
  const SCOUT = `<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><g class="cv-head">
    <path fill="#90aeff" d="M9 0h2v1H9zM3 4h10v1H3zM2 5h1v1H2zM13 5h1v1h-1z"/>
    <path fill="#5982f5" d="M9 1h2v1H9zM8 2h1v1H8zM7 3h1v1H7zM3 5h10v1H3zM2 6h1v5H2zM13 6h1v5h-1zM3 11h3v1H3zM10 11h3v1h-3zM7 12h2v1H7z"/>
    <path fill="currentColor" d="M1 7h1v3H1zM14 7h1v3h-1zM2 11h1v1H2zM13 11h1v1h-1zM3 12h4v1H3zM9 12h4v1H9z"/>
    <g class="cv-eyes"><path fill="currentColor" d="M5 7h2v3H5zM9 7h2v3H9z"/><path fill="#5982f5" d="M5 9h2v1H5zM9 9h2v1H9z"/></g></g>
    <path fill="currentColor" d="M6 13h4v1H6z"/><path fill="#5982f5" d="M5 14h2v1H5zM9 14h2v1H9z"/></svg>`;

  // what Scout says, and the part of the résumé he points at
  const TOUR = [
    ['work', 'He’s at Grundfos right now, building firmware tools and test rigs. The rest is under NDA.'],
    ['featured', 'This is the big one. A chip reports how it’s doing, and he built every step up to the dashboard.'],
    ['projects', 'Drones, robots, a desktop pet. He doesn’t sit still.'],
    ['awards', 'Two papers and a shelf of awards. I’d like some credit.'],
    ['contact', 'He’s open to embedded, firmware and wireless roles. Say hello?']
  ];

  function build(data) {
    const el = document.createElement('dialog');
    el.id = 'cv-view';
    el.setAttribute('aria-label', 'Résumé');
    el.innerHTML = `<div class="cv-win"><div class="cv-bar"><b>Résumé</b>
        <button type="button" data-cv="out" aria-label="Zoom out">${icon('M5 12h14')}</button>
        <button type="button" data-cv="in" aria-label="Zoom in">${icon('M5 12h14M12 5v14')}</button>
        <button type="button" data-cv="full" aria-label="Full screen" aria-pressed="false"><span class="cv-grow">${icon('M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7')}</span><span class="cv-shrink">${icon('M20 10h-6V4M14 10l7-7M4 14h6v6M10 14l-7 7')}</span></button>
        <a class="cv-main" href="${PDF}" download="Charan-Velavan-Resume.pdf" data-pdf aria-label="Download the résumé">${icon('M12 4v11m-5-5 5 5 5-5M5 20h14')}<span>Download</span></a>
        <button type="button" data-cv="close" aria-label="Close the résumé">${icon('M6 6l12 12M18 6 6 18')}</button></div>
      <div class="cv-scroll" tabindex="0" role="group" aria-label="Résumé pages"><div class="cv-pages"></div></div></div>
      <div class="cv-guide"><button type="button" class="cv-scout" aria-label="Scout, the pixel robot. Press for a tour of the résumé.">${SCOUT}</button>
        <div class="cv-says"><p role="status"></p><div class="cv-acts"></div></div></div>`;
    const win = el.querySelector('.cv-win'), full = el.querySelector('[data-cv="full"]');
    const scroller = el.querySelector('.cv-scroll'), pages = el.querySelector('.cv-pages');
    const guide = el.querySelector('.cv-guide'), bot = el.querySelector('.cv-scout'), says = el.querySelector('.cv-says');
    const line = says.querySelector('p'), acts = says.querySelector('.cv-acts');
    const zoomOut = el.querySelector('[data-cv="out"]'), zoomIn = el.querySelector('[data-cv="in"]');
    const place = (node, b) => { for (const [k, v] of [['left', b.x], ['top', b.y], ['width', b.w], ['height', b.h]]) node.style[k] = v * 100 + '%'; };

    const sheets = data.pages.map((p, i) => {
      const sheet = document.createElement('div');
      sheet.className = 'cv-page';
      sheet.style.aspectRatio = `${p.width} / ${p.height}`;
      const img = Object.assign(new Image(), { src: p.src, alt: `Résumé, page ${i + 1} of ${data.pages.length}`, draggable: false });
      const text = Object.assign(document.createElement('div'), { className: 'cv-text', textContent: p.text });
      sheet.append(img, text);
      for (const l of p.links) {
        const a = Object.assign(document.createElement('a'), { href: l.url });
        a.setAttribute('aria-label', l.label);
        if (/^http/.test(l.url)) { a.target = '_blank'; a.rel = 'noopener'; }
        place(a, l); sheet.append(a);
      }
      pages.append(sheet);
      return sheet;
    });
    const spot = Object.assign(document.createElement('div'), { className: 'cv-spot' });

    // ---------- zoom: 1 fits the page to the window (viewer.css sets the width from --z) ----------
    const MAX = 3, clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v)), ease = (t) => 1 - (1 - t) ** 3;
    let zoom = 1, moving = 0, depth = 0;
    const layout = (z) => pages.style.setProperty('--z', z);
    function hold(z) {
      zoom = clamp(z, 1, MAX);
      zoomOut.setAttribute('aria-disabled', zoom <= 1); zoomIn.setAttribute('aria-disabled', zoom >= MAX); // not disabled: that would drop the focus
      layout(zoom);
    }
    // Move to a zoom and a scroll position together. where() reads the position from the page laid out at the new zoom.
    function moveTo(z, where) {
      cancelAnimationFrame(moving);
      const z0 = +pages.style.getPropertyValue('--z') || 1, x0 = scroller.scrollLeft, y0 = scroller.scrollTop, start = performance.now();
      hold(z);
      const [x, y] = where().map((v, i) => clamp(v, 0, i ? scroller.scrollHeight - scroller.clientHeight : scroller.scrollWidth - scroller.clientWidth));
      const at = (t) => { layout(z0 + (zoom - z0) * t); scroller.scrollTo({ left: x0 + (x - x0) * t, top: y0 + (y - y0) * t, behavior: 'instant' }); };
      if (calm()) return at(1);
      at(0);
      const tick = (now) => { const t = clamp((now - start) / 420, 0, 1); at(ease(t)); if (t < 1) moving = requestAnimationFrame(tick); };
      moving = requestAnimationFrame(tick);
    }
    function setZoom(z) {
      const cx = (scroller.scrollLeft + scroller.clientWidth / 2) / scroller.scrollWidth, cy = (scroller.scrollTop + scroller.clientHeight / 2) / scroller.scrollHeight;
      moveTo(z, () => [cx * scroller.scrollWidth - scroller.clientWidth / 2, cy * scroller.scrollHeight - scroller.clientHeight / 2]);
    }
    zoomOut.onclick = () => setZoom(zoom - 0.5);
    zoomIn.onclick = () => setZoom(zoom + 0.5);
    // a pinch on the trackpad zooms the résumé, not the browser, and keeps the spot under the pointer where it is
    let grip;
    function pinch(z, x, y) {
      cancelAnimationFrame(moving);
      // hold on to the same spot for the whole pinch: near an edge the page cannot follow at first, and catches up later
      if (!grip || grip.x !== x || grip.y !== y || performance.now() - grip.at > 300) {
        const sheet = sheets.findLast((s) => s.getBoundingClientRect().top <= y) || sheets[0], a = sheet.getBoundingClientRect();
        grip = { x, y, sheet, fx: (x - a.left) / a.width, fy: (y - a.top) / a.height };
      }
      grip.at = performance.now();
      hold(z);
      const b = grip.sheet.getBoundingClientRect();
      scroller.scrollBy({ left: b.left + grip.fx * b.width - x, top: b.top + grip.fy * b.height - y, behavior: 'instant' });
    }
    // Chrome, Edge and Firefox send a pinch as a wheel turn with Ctrl held (so Ctrl and a mouse wheel zoom too)
    el.addEventListener('wheel', (e) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      if (e.target.closest('.cv-win')) pinch(zoom * Math.exp(-clamp(e.deltaY * (e.deltaMode ? 16 : 1), -30, 30) * 0.01), e.clientX, e.clientY);
    }, { passive: false });
    // Safari on a Mac has its own events for it; on touch screens the browser's own pinch stays
    if (!navigator.maxTouchPoints) {
      let from = 1;
      el.addEventListener('gesturestart', (e) => { e.preventDefault(); from = zoom; });
      el.addEventListener('gesturechange', (e) => { e.preventDefault(); if (e.target.closest('.cv-win')) pinch(from * e.scale, e.clientX, e.clientY); });
      el.addEventListener('gestureend', (e) => e.preventDefault());
    }
    // the same lines stay in view while the window changes size
    scroller.addEventListener('scroll', () => { if (!resizing) depth = scroller.scrollTop / scroller.scrollHeight; }, { passive: true });
    let resizing = 0;
    new ResizeObserver(() => {
      clearTimeout(resizing);
      resizing = setTimeout(() => { resizing = 0; if (el.open && step >= 0) point(TOUR[step][0]); }, 120);
      scroller.scrollTop = depth * scroller.scrollHeight;
    }).observe(scroller);

    // ---------- preview and full window ----------
    function setFull(on) {
      win.classList.toggle('full', on);
      full.setAttribute('aria-pressed', on);
      full.setAttribute('aria-label', on ? 'Back to the preview' : 'Full screen');
    }
    full.onclick = () => setFull(!win.classList.contains('full'));

    // ---------- Scout ----------
    let step = -1;
    function say(text, buttons = []) {
      line.textContent = text;
      acts.replaceChildren(...buttons.map(([label, act, main]) => {
        const b = document.createElement(typeof act === 'string' ? 'a' : 'button');
        if (typeof act === 'string') b.href = act; else { b.type = 'button'; b.onclick = act; }
        if (main) b.className = 'cv-main';
        b.textContent = label;
        return b;
      }));
      says.hidden = !text;
      if (!text || calm()) return;
      says.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 180, easing: 'ease-out' });
      bot.querySelector('.cv-head').animate([{ transform: 'none' }, { transform: 'translateY(1px)' }, { transform: 'none' }], { duration: 280, iterations: 2, easing: 'steps(3)' });
    }
    function point(name) {
      const s = data.spots[name], sheet = sheets[s.page];
      if (spot.parentNode !== sheet || spot.dataset.name !== name) {
        sheet.append(spot); place(spot, s); spot.dataset.name = name;
        if (!calm()) spot.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' });
      }
      // in a small window he brings the part closer, so it can be read
      const small = scroller.clientWidth < 760, fit = sheet.offsetWidth / (+pages.style.getPropertyValue('--z') || 1);
      moveTo(small ? Math.min(2.4, scroller.clientWidth * 0.95 / (s.w * fit)) : 1, () => [
        pages.offsetLeft + (s.x + s.w / 2) * sheet.offsetWidth - scroller.clientWidth / 2, sheet.offsetTop + s.y * sheet.offsetHeight - 20]);
    }
    function go(n) {
      step = n;
      const [name, text] = TOUR[n], last = n === TOUR.length - 1;
      point(name);
      say(text, last ? [['Email him', data.email, true], ['Done', rest]] : [['Next', () => go(n + 1), true], ['Stop', rest]]);
      // the buttons were replaced: keep keyboard users in the tour
      acts.firstChild.focus({ preventScroll: true });
    }
    function rest() { step = -1; spot.remove(); say(''); setZoom(1); bot.focus({ preventScroll: true }); }
    const offer = () => say('Hi, I’m Scout. Want the quick tour?', [['Show me', () => go(0), true], ['No thanks', rest]]);
    bot.onclick = () => { if (step >= 0) go((step + 1) % TOUR.length); else if (says.hidden) offer(); else go(0); };

    // he hops over from wherever he is standing on the page, or in from the side
    function arrive() {
      says.hidden = true;
      const from = [...document.querySelectorAll('.fscout, #scout button')].map((b) => b.getBoundingClientRect())
        .find((r) => r.width && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth);
      if (calm()) return offer();
      const to = bot.getBoundingClientRect(), x = from ? from.left - to.left : -to.right - 20, y = from ? from.top - to.top : 0;
      bot.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: `translate(${x * 0.45}px, ${Math.min(y, 0) - 70}px)`, offset: 0.5 }, { transform: 'none' }],
        { duration: 620, delay: 160, fill: 'backwards', easing: 'ease-in-out' }).finished.then(() => { if (el.open && says.hidden) offer(); }, () => {});
    }

    // ---------- the page behind stays still ----------
    for (const type of ['touchstart', 'touchmove', 'pointerdown', 'pointermove']) el.addEventListener(type, (e) => e.stopPropagation(), { passive: true });
    el.addEventListener('wheel', (e) => { e.stopPropagation(); if (!e.target.closest('.cv-scroll')) e.preventDefault(); }, { passive: false });
    let leaving;
    // it grows out of the link that was pressed, and goes back into it (viewer.css slides it up on a phone instead)
    const FROM = () => matchMedia('(max-width: 700px)').matches ? { transform: 'translateY(100%)' } : { transform: 'scale(.55)', opacity: 0 };
    function leave() {
      if (leaving) return;
      if (calm()) return el.close();
      const timing = { duration: 240, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' };
      leaving = [win.animate(FROM(), timing), el.animate({ backgroundColor: 'transparent' }, timing), guide.animate({ opacity: 0, transform: 'translateY(16px)' }, timing)];
      leaving[0].finished.then(() => el.close(), () => {});
    }
    el.querySelector('[data-cv="close"]').onclick = leave;
    el.addEventListener('click', (e) => { if (e.target === el) leave(); });
    el.addEventListener('cancel', (e) => { e.preventDefault(); leave(); });
    el.addEventListener('close', () => { leaving?.forEach((a) => a.cancel()); leaving = null; step = -1; spot.remove(); cancelAnimationFrame(moving); });

    el.present = (from) => {
      win.style.transition = 'none';
      setFull(false);
      el.showModal();
      cancelAnimationFrame(moving); depth = 0; hold(1);
      scroller.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      const box = win.getBoundingClientRect();
      win.style.transition = '';
      win.style.transformOrigin = from ? `${from.left + from.width / 2 - box.left}px ${from.top + from.height / 2 - box.top}px` : '';
      if (!calm()) {
        const timing = { duration: 420, easing: 'cubic-bezier(.23,1,.32,1)' };
        win.animate([FROM(), { transform: 'none', opacity: 1 }], timing);
        el.animate([{ backgroundColor: 'transparent' }, {}], timing);
      }
      scroller.focus({ preventScroll: true });
      arrive();
    };
    return el;
  }

  let opening = false;
  window.openResume = async (from) => {
    if (opening || dialog?.open) return;
    opening = true;
    try {
      const data = await load();
      if (!css.sheet) await new Promise((ok, no) => { css.onload = ok; css.onerror = no; setTimeout(no, 6000); });
      // the React pages keep their theme on .lab-page
      const host = document.querySelector('.lab-page') || document.body;
      if (!dialog?.isConnected) { dialog = build(data); host.append(dialog); }
      dialog.present(from);
    } catch (e) { location.href = PDF; /* too slow or missing: the plain PDF */ } finally { opening = false; }
  };

  // While the viewer is open the page's shortcuts stay quiet; Enter, the arrows and Escape are the browser's own and still
  // work. The lab catches some keys on the window as they come in, so this has to be added first: this file loads first.
  for (const type of ['keydown', 'keyup']) addEventListener(type, (e) => { if (dialog?.open) e.stopImmediatePropagation(); }, true);

  const link = (e) => e.target.closest?.(LINKS);
  for (const type of ['pointerover', 'focusin']) document.addEventListener(type, (e) => { if (link(e)) warm(); }, { passive: true });
  document.addEventListener('click', (e) => {
    const a = link(e);
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    window.openResume(a.getBoundingClientRect());
  });
})();
