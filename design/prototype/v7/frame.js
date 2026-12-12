
// ===================== the engine: home chapters, and any project bay =====================
const homeOnly = [ring];
// one label, on the front plinth only: its name and the way in
const ringTags = plinths.map((p) => {
  const open = !!CASES[p.id], el = mkTag(`<b>${p.name}</b> <i>${open ? 'Open →' : p.soon ? 'Case study soon' : ''}</i>`, open ? 'tag link front' : 'tag front');
  if (open) { el.dataset.id = p.id; el.setAttribute('role', 'button'); el.addEventListener('click', () => openProject(p.id, el)); }
  return el;
});
// scope: only the open project's things stay in the world
function ensureBay(id) { const B = BAYS[id]; if (B && !B.built) { B.build(); B.objs.forEach((o) => { if (!o.parent) scene.add(o); }); B.built = true; if (lookDay !== null) tintWorld(world3D(!lookDay)); } return B; }
// a bay you've left gives its GPU memory back; three uploads it again if you return
function freeBay(B) {
  const seen = new Set(), free = (x) => { if (x && !seen.has(x)) { seen.add(x); x.dispose(); } };
  B.objs.forEach((o) => o.traverse((c) => { free(c.geometry); [].concat(c.material || []).forEach((m) => ['map', 'emissiveMap', 'alphaMap'].forEach((k) => free(m[k]))); }));
}
function setScope() {
  Object.entries(BAYS).forEach(([id, B]) => { if (id === route) B.live = true; else if (B.live) { B.live = false; freeBay(B); } });
  homeOnly.forEach((o) => { o.visible = !route; }); arch.gateway.visible = route === 'ba';
  lab.visible = !route || route === 'ba'; drone.visible = !route || route === 'ba';
  Object.entries(BAYS).forEach(([id, B]) => B.objs.forEach((o) => { o.visible = route === id; }));
  terrainMat.uniforms.uField.value = route === 'ba' ? 1 : 0;
  people.forEach((p) => { p.visible = false; }); linkMat.opacity = 0; pktMat.opacity = 0; packets.forEach((s) => { s.visible = false; });
  if (LAY.grp) LAY.grp.visible = !route; if (LAY.scope) LAY.scope(route);
  hideTags(); setExplode(0);
}

// ===================== layout of the project view =====================
const homeSecs = homeIds.map((id) => document.getElementById(id));
const labSection = document.getElementById('lab');
// the camera holds the lab overview through the intro, then follows the plinths, flight path and contact
const stopsEl = document.getElementById('stops');
let homeStops, RN;
// after the tour the camera pulls back until the room is a small diorama on the left (one stop per job and per
// achievement group), then comes back in for contact
const experience = document.getElementById('experience');
const contactEl = document.getElementById('contact');
const afterStops = () => [...document.querySelectorAll('#experience [data-work-stop], #achievements [data-aw-stop]'), contactEl];
function updateHomeStops() {
  RN = layId === 'lab' ? TOUR.length : plinths.length;
  stopsEl.innerHTML = '<i></i>'.repeat(RN);
  homeStops = [labSection, ...stopsEl.children, ...(layId === 'lab' ? afterStops() : [])];
}
const lastStop = () => homeStops.length - 1;
// how far the room has pulled back into the diorama: 0 in the tour and at contact, 1 beside the jobs and awards
const dioramaK = (sp) => layId !== 'lab' ? 0 : ease(clamp01(sp - RN)) * (1 - ease(clamp01(sp - (lastStop() - 1))));
updateHomeStops();
onLabLayout = (id) => { applyLayout(id); updateHomeStops(); readScroll(); };
const dotsEl = document.getElementById('dots');
homeSecs.forEach((s, i) => { const b = document.createElement('button'); b.className = 'dot'; b.type = 'button'; b.setAttribute('aria-label', i ? 'Chapter ' + i : 'Overview'); b.addEventListener('click', () => go(s.id)); dotsEl.appendChild(b); });
const dots = [...dotsEl.children];
const pphoto = document.getElementById('pphoto'), pcap = document.getElementById('pcap'), railEl = document.getElementById('rail'), pcardEl = document.getElementById('pcard'), ptick = document.getElementById('pticker'), plabel = document.getElementById('plabel'), chipsEl = document.getElementById('chips'), plate = document.getElementById('pplate'), ptrack = document.getElementById('ptrack'), rbody = document.getElementById('rbody'), spinHint = document.getElementById('spinhint');
try { history.scrollRestoration = 'manual'; } catch (e) {}
let T0 = 480, morphK = 0, shownTab = null, shownLabel = -1, shownHash = -1, selTab = 'overview', psecs = [];
// the photo, then the 3D frame, as shares of the height: on a short phone (a Nord 4 shows 696px) less, so the cards
// underneath keep more than half the screen
const phoneFrame = () => innerHeight < 760 ? [0.3, 0.32] : [0.36, 0.38];
const geomPhone = (k) => {
  const W = innerWidth, H = innerHeight, [fa, fb] = phoneFrame(), a = { x: 16, y: 60, w: W - 32, h: Math.round(H * fa), rt: 20, rb: 20 }, b = { x: 0, y: 0, w: W, h: Math.round(H * fb), rt: 0, rb: 22 };
  const p = mixRect(a, b, k); return { photo: p, shift: 0, chipsTop: p.y + p.h + 6 };
};
function geomDesk(k) {
  const W = innerWidth, H = innerHeight, pw = Math.min(1240, W - 64), ph = Math.min(720, H - 140), px = (W - pw) / 2, py = 70, lw = Math.round(pw * 0.46);
  return {
    photo: mixRect({ x: px + 10, y: py + 10, w: lw - 10, h: ph - 20, rt: 16, rb: 16 }, { x: 0, y: 0, w: W, h: H, rt: 0, rb: 0 }, k),
    rail: mixRect({ x: px + lw + 12, y: py + 6, w: pw - lw - 18, h: ph - 12 }, { x: W - 444, y: 70, w: 428, h: H - 86 }, k),
    card: { x: px, y: py, w: pw, h: ph }, tickerY: py + ph + 16, shift: k * 460
  };
}
function mixRect(a, b, k) { const o = {}; for (const key in a) o[key] = a[key] + (b[key] - a[key]) * k; return o; }
const placeRect = (el, r) => { el.style.left = r.x + 'px'; el.style.top = r.y + 'px'; el.style.width = r.w + 'px'; el.style.height = r.h + 'px'; };
function layoutProject() { T0 = Math.round(60 + innerHeight * phoneFrame()[0] + 6 + 52 + 14); document.documentElement.style.setProperty('--T0', T0 + 'px'); }
const tabName = (C, k) => C.tabs.find((x) => x[0] === k)[1];
const pcard = (C, s, body) => `<div class="pc"><h2>${s.title}</h2><p>${s.line}</p>${body || ''}</div>`;
function renderProject(C) {
  pphoto.querySelector('img').src = `img/${C.photo}.webp`; pphoto.querySelector('img').style.objectPosition = C.pos;
  pcap.querySelector('.tg').textContent = C.tg; pcap.querySelector('h1').textContent = C.name; pcap.querySelector('.sb').textContent = C.sub;
  document.getElementById('crumb').textContent = `Work / ${C.name}`;
  railEl.querySelector('[data-next]').textContent = `${CASES[C.next].short || CASES[C.next].name} →`; railEl.setAttribute('aria-label', `${C.name} case study`);
  const tabBtns = C.tabs.map(([k, n]) => `<button type="button" role="tab" id="tab-${k}" aria-controls="rbody" data-goto="${k}" aria-selected="${k === 'overview'}" tabindex="${k === 'overview' ? 0 : -1}">${n}</button>`).join('');
  document.getElementById('tabs').innerHTML = tabBtns; chipsEl.innerHTML = tabBtns.replace(/ role="tab" id="tab-\w+" aria-controls="rbody"/g, '');
  document.getElementById('ptick').innerHTML = C.tick.concat(C.tick).map((p) => `<span>${p}</span>`).join('');
  ptrack.innerHTML = C.secs.map((s) => `<section class="ps" id="ps-${s.id}" data-sec="${s.id}" style="--h:${s.h || 115}vh">${s.id === 'cs' ? `<div class="pintro">${H.tldr(C)}${H.assoc(C)}${H.detail(C)}<div class="pcue">Scroll and the photo turns into 3D ↓</div></div>` : pcard(C, s, C.phone[s.id])}</section>`).join('');
  psecs = [...ptrack.querySelectorAll('.ps')]; armVideos(ptrack);
}
function open3D(id, fromEl, sec) {
  // only a tile's picture flies (measured now, before the grid is hidden); from a label or chip the case study simply appears
  const C = CASES[id], cell = fromEl && fromEl.closest && fromEl.closest('.cell'), from = cell && !reduced ? rectOf(cell.querySelector('.ph')) : null;
  const prevB = route && BAYS[route]; if (prevB && prevB.leave) prevB.leave();
  route = id; ensureBay(id); renderProject(C);
  document.body.classList.add('proj'); setScope(); layoutProject();
  help.hidden = true; selTab = 'overview'; shownTab = null; shownLabel = -1; shownHash = -1; spinYaw = 0; spinVel = 0;
  const i = sec ? C.secs.findIndex((s) => s.id === sec) : -1;
  scrollTo(0, i > 0 ? Math.max(0, secTarget(psecs[i])) : 0);
  readScroll(); smoothP = scrollP;
  if (BAYS[id].enter) BAYS[id].enter();
  if (from && from.w > 0) flyIn(from, C);
}
function close3D() {
  if (!route) return;
  const B = BAYS[route]; if (B.leave) B.leave();
  route = null; document.body.classList.remove('proj'); setScope(); snapDrone();
  canvas.style.clipPath = ''; spinHint.classList.remove('on'); ptrack.innerHTML = ''; psecs = [];
}
// FLIP: the picture sits at its destination and is moved there with transform, clipped to the source's shape on the way
function flyPhoto(C, from, to, dur, done) {
  const c = document.createElement('img'); c.src = `img/${C.photo}.webp`; c.alt = ''; c.className = 'flyimg'; c.style.objectPosition = C.pos; placeRect(c, to); document.body.appendChild(c);
  const s = Math.max(from.w / to.w, from.h / to.h), ix = (to.w - from.w / s) / 2, iy = (to.h - from.h / s) / 2;
  const dx = from.x + from.w / 2 - (to.x + to.w / 2), dy = from.y + from.h / 2 - (to.y + to.h / 2);
  const anim = c.animate([
    { transform: `translate(${dx}px, ${dy}px) scale(${s})`, clipPath: `inset(${iy}px ${ix}px round ${(from.r || 18) / s}px)` },
    { transform: 'none', clipPath: `inset(0px 0px round ${to.r || 16}px)` }
  ], { duration: dur, easing: 'cubic-bezier(.23,1,.32,1)', fill: 'forwards' });
  let fin = false; const end = () => { if (fin) return; fin = true; c.remove(); if (done) done(); };
  anim.onfinish = end; anim.oncancel = end; setTimeout(end, dur + 300);
}
const rectOf = (el) => { const b = el.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height, r: parseFloat(getComputedStyle(el).borderTopLeftRadius) || 16 }; };
function flyIn(from, C) {
  const g = (narrow() ? geomPhone(0) : geomDesk(0)).photo, to = { x: g.x, y: g.y, w: g.w, h: g.h, r: g.rt };
  pphoto.style.visibility = 'hidden'; pcap.style.visibility = 'hidden';
  flyPhoto(C, from, to, 640, () => { pphoto.style.visibility = ''; pcap.style.visibility = ''; });
}
// going back plays the same path in reverse, faster, landing on the tile you came from
function flyBack(id, from) {
  const tile = bento.querySelector(`.cell[data-id="${id}"] .ph`); if (!tile) return;
  const to = rectOf(tile); if (to.y + to.h < 0 || to.y > innerHeight || to.w < 1) return;
  tile.style.visibility = 'hidden'; flyPhoto(CASES[id], from, to, 480, () => { tile.style.visibility = ''; });
}
const secTarget = (s) => { const top = s.getBoundingClientRect().top + scrollY; return narrow() ? top - T0 : top - (innerHeight * 0.5 - s.offsetHeight * 0.5); };
function scrollToSec(s, instant) { if (s) scrollTo({ top: Math.max(0, secTarget(s)), behavior: instant ? 'auto' : smooth() }); }
function gotoSec(id) { const i = CASES[route].secs.findIndex((s) => s.id === id); if (i > 0) scrollToSec(psecs[i]); }
function gotoTab(tab) {
  track('tab', { id: route, tab });
  if (!narrow() && morphK < 0.5 && !(route === 'p10' && tab === 'explode')) { selTab = tab; return; }
  const secs = CASES[route].secs; scrollToSec(psecs.find((s, i) => secs[i].tab === tab && secs[i].id !== 'cs'));
}
function chapterStep(d) { const cur = Math.round(scrollP); scrollToSec(psecs[Math.max(0, Math.min(psecs.length - 1, cur + d))]); }

// ===================== scroll → progress =====================
let scrollP = 0, smoothP = 0;
const chaps = [...document.querySelectorAll('.xch')]; let beforeLab = true;
function readScroll() {
  const H = innerHeight, phone = route && narrow();
  const secs = route ? psecs : homeStops, line = phone ? T0 : H * 0.5; let p = 0;
  secs.forEach((s, i) => { const r = s.getBoundingClientRect(); if (r.top <= line + 0.5) p = i + Math.min(1, (line - r.top) / r.height); });
  scrollP = THREE.MathUtils.clamp(phone ? p : p - 0.5, 0, Math.max(0, secs.length - 1));
  if (!route) {
    const labTop = labSection.getBoundingClientRect().top;
    beforeLab = labTop > 0;
    if (beforeLab) scrollP = 0;
    else {
      // By the first stop's centre both mappings reach 1. The approach starts at 0 at the intro boundary.
      const first = stopsEl.firstElementChild.getBoundingClientRect();
      const approach = first.top + first.height / 2 - line - labTop;
      if (approach > 0 && -labTop < approach) scrollP = clamp01(-labTop / approach);
      // The header isn't a stop. Cross the space before it continuously instead of
      // holding halfway out until the first job crosses the reading line.
      if (experience && layId === 'lab' && !narrow() && scrollP >= RN && scrollP < RN + 1) {
        const last = stopsEl.lastElementChild.getBoundingClientRect();
        scrollP = RN + clamp01((line - last.top - last.height / 2) / (0.56 * H));
      }
    }
  }
  // the lab's own controls step aside once a chapter fills most of the screen
  const inChap = !route && chaps.some((c) => { const r = c.getBoundingClientRect(); return Math.min(r.bottom, H) - Math.max(r.top, 0) > H * 0.3; });
  if (inChap !== document.body.classList.contains('inchap')) document.body.classList.toggle('inchap', inChap);
  document.getElementById('progress').style.transform = `scaleX(${Math.min(1, scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight))})`;
}
addEventListener('scroll', readScroll, { passive: true });
function resize() { renderer.setSize(innerWidth, innerHeight, false); if (route) layoutProject(); readScroll(); }
addEventListener('resize', resize); resize(); applyTheme();
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
new MutationObserver(applyTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

// ===================== drag to turn, and phone tilt =====================
let spinYaw = 0, spinVel = 0, spinW = 0, dragging = null, tiltX = 0, tiltY = 0, tilt0 = null;
canvas.addEventListener('pointerdown', (e) => { if (!route || spinW < 0.5) return; dragging = { x: e.clientX, id: e.pointerId }; spinVel = 0; canvas.classList.add('grabbing'); });
addEventListener('pointermove', (e) => { if (!dragging || e.pointerId !== dragging.id) return; const dx = e.clientX - dragging.x; dragging.x = e.clientX; spinVel = -dx * 0.009; spinYaw += spinVel; if (Math.abs(dx) > 2 && !dragging.told) { dragging.told = 1; track('spin', { id: route }); } });
const endDrag = () => { dragging = null; canvas.classList.remove('grabbing'); };
addEventListener('pointerup', endDrag); addEventListener('pointercancel', endDrag);
// phone tilt nudges the camera a little; Android sends it freely, iOS asks once on the first tap
addEventListener('deviceorientation', (e) => {
  if (e.gamma == null || !narrow()) return;
  if (!tilt0) tilt0 = { g: e.gamma, b: e.beta };
  tilt0.g += (e.gamma - tilt0.g) * 0.01; tilt0.b += (e.beta - tilt0.b) * 0.01; // slowly re-centre
  tiltX = THREE.MathUtils.clamp((e.gamma - tilt0.g) / 25, -1, 1); tiltY = THREE.MathUtils.clamp((e.beta - tilt0.b) / 25, -1, 1);
});
addEventListener('pointerdown', function askTilt() {
  removeEventListener('pointerdown', askTilt);
  if (window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission && narrow()) DeviceOrientationEvent.requestPermission().catch(() => {});
}, { once: true });

// ===================== home: the lab, the flight path, contact =====================
// camera keys: the whole ring from above the front, each plinth from outside the ring, the flight path from above, the bench
function ringCam(q) {
  const k = clamp01(q / Math.max(1, RN - 1)) * (RN - 1), k0 = Math.floor(Math.min(k, RN - 1.0001)), u = k - k0, ph = narrow();
  const a = ringAngle(k0) + (ringAngle(k0 + 1) - ringAngle(k0)) * u, top = plinths[k0].top + (plinths[Math.min(k0 + 1, RN - 1)].top - plinths[k0].top) * u;
  const out = ringOut(a), P = out.clone().multiplyScalar(RING_R), right = V3(Math.sin(a), 0, -Math.cos(a));
  const pos = out.clone().multiplyScalar(RING_R + (ph ? 4.4 : 3.7)).add(V3(0, ph ? 1.9 : 2.2, 0));
  // look a little toward the bench so it stays in the background; on desktop the plinth sits right of the card
  const look = P.clone().lerp(V3(0, 0, 0), 0.12).add(V3(0, Math.min(top, 1.1) * 0.7 + (ph ? 0.45 : 0), 0)).addScaledVector(right, ph ? 0 : -0.95);
  return { pos, look };
}
// the diorama: the whole room from far out in front, a little above; contact: back in, at Charan's desk
const DIORAMA = { pos: V3(7.56, 5.79, 16.5), look: V3(1.56, -0.3, 2.68), fit: 0.9 }, LAB_HOME = { pos: V3(1.2, 1.65, 2.3), look: V3(-0.2, 1.05, -1.6) };
function homeKey(i) {
  const ph = narrow();
  if (layId === 'lab' && i > RN) return i >= lastStop() ? LAB_HOME : DIORAMA;
  // other lab layouts (layouts.js) bring their own overview, stops and flight-path shot; contact always ends at the bench
  if (layId !== 'ring' && i <= RN + 1) return i === 0 ? LAY.over() : i <= RN ? LAY.cam(i - 1) : LAY.tl ? LAY.tl() : LAY.pinsRing ? homeKeyRing(RN + 1, ph) : tlOver(ph);
  return homeKeyRing(i, ph);
}
function homeKeyRing(i, ph) {
  if (i === 0) { const o = ringOut(ringAngle(0) + 0.15); return { pos: o.clone().multiplyScalar(ph ? 11.5 : 9.5).add(V3(0, ph ? 6.2 : 4.6, 0)), look: V3(0, 0.6, 0) }; }
  if (i <= RN) return ringCam(i - 1);
  if (i === RN + 1) return ph ? { pos: V3(0.4, 15.5, 10.5), look: V3(0.1, 0, 0.6) } : { pos: V3(-0.2, 9.8, 10.6), look: V3(3.1, 0, 0.9) };
  return ph ? { pos: V3(1.0, 2.7, 5.0), look: V3(0.15, 0.85, 0) } : { pos: V3(0.5, 1.35, 1.5), look: V3(-0.45, 0.95, -0.15) };
}
// between two plinths the camera orbits round the ring (not across it), holding still on each one
function homeCam(sp) {
  const i = Math.min(Math.floor(sp), Math.max(RN + 1, lastStop())), f = hold(sp - i);
  if (i >= 1 && i < RN) return layId === 'ring' ? ringCam(i - 1 + f) : LAY.cam(i - 1 + f);
  const a = homeKey(i), b = homeKey(i + 1); return { pos: lerpV(a.pos, b.pos, f), look: lerpV(a.look, b.look, f) };
}
// shift moves the picture's centre left (desktop rail); shiftY moves it up (phone chapter cards)
let phRise = 0.44;
function setView(r, shift, fov, shiftY = 0) {
  view = r; const H = innerHeight;
  renderer.setViewport(r.x, H - r.y - r.h, r.w, r.h); renderer.setScissor(r.x, H - r.y - r.h, r.w, r.h); renderer.setScissorTest(true);
  // widen the lens with the vertical shift so the visible slice keeps the same field of view
  camera.fov = shiftY > 0.5 ? THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(fov / 2)) * (r.h + shiftY) / r.h)) : fov; camera.aspect = (r.w + shift) / (r.h + shiftY);
  if (shift > 0.5 || shiftY > 0.5) camera.setViewOffset(r.w + shift, r.h + shiftY, shift, shiftY, r.w, r.h); else camera.clearViewOffset();
  camera.updateProjectionMatrix();
}
const chCards = [...document.querySelectorAll('section.ch .card')];
const labCardEl = document.querySelector('#lab .card');
const dioCol = document.querySelector('#experience .xin');  // the card column beside the diorama
let dioGlow = [-1, -1];
let visible = true;  document.addEventListener('visibilitychange', () => { visible = !document.hidden; });
if (!reduced) document.body.classList.add('motion');

function homeFrame(dt, t, sp) {
  const phone = narrow(), line = innerHeight * 0.5;
  // Chapter dots follow the sections. The camera follows the finer stops.
  let ch = 0; homeSecs.forEach((s, k) => { if (s.getBoundingClientRect().top <= line) ch = k; });
  dots.forEach((d, k) => d.setAttribute('aria-current', String(k === ch)));
  // the drone rests on the bench
  drone.position.copy(DRONE_HOME); drone.rotation.set(0, -0.5, 0); setExplode(0);
  // chapter cards fade and rise as their chapter arrives and leave faster (on phone, before they run under the 3D frame above)
  chCards.forEach((c) => { const r = c.getBoundingClientRect(), H = innerHeight; c.classList.toggle('in', phone ? r.bottom > H * 0.5 && r.top < H * 0.96 : r.top < H * 0.82 && r.bottom > H * 0.18); });
  // Gate both layers on the same camera progress, including fast jumps and reverse scroll.
  if (experience) {
    const handoff = layId === 'lab' && !phone;
    labCardEl.classList.toggle('departed', handoff && sp > RN + 0.16);
    experience.classList.toggle('waiting', handoff && sp < RN + 0.98);
    experience.classList.toggle('pinned', handoff && dioCol.getBoundingClientRect().top <= 76);
  }
  // on a phone the picture rises above the chapter card; during the lab tour the card is just its title, so it rises less
  // with a project's overview open the picture centres in the space above its sheet (under the header)
  const sheet = phone && document.body.classList.contains('lp-open') ? document.getElementById('lpanel').offsetHeight : 0;
  // the lab card is short on a narrow phone (its chips are one row), so the picture rises only as far as it needs
  const labCard = phone && innerWidth <= 400 && labCardEl.classList.contains('in') ? labCardEl.offsetHeight : 0, rest = labCard ? Math.min(0.44, 0.6 * (labCard / innerHeight + 0.06)) : 0.44;
  phRise += ((sheet ? THREE.MathUtils.clamp((sheet - 60) / innerHeight, 0, 0.6) : document.body.classList.contains('touring') ? 0.16 : rest) - phRise) * (reduced ? 1 : damp(4, dt));
  const screen = { x: 0, y: 0, w: innerWidth, h: innerHeight }, fov = phone ? 60 : 38;
  const rise = phone ? screen.h * phRise * clamp01((sp - 0.3) / 0.5) : 0;
  // the diorama sits in the left part of the screen; the cards take the right
  // the hills around the room fade into the page, so the room floats
  const dk = dioramaK(sp); terrainMat.uniforms.uHide.value = dk; terrainMat.mesh.visible = dk < 0.98;
  // 20 m out, a 5 mm near plane leaves too little depth precision and the baked floor fights the rug and decals
  camera.near = 0.005 + 0.6 * dk;
  // the diorama centres in the free space left of the card column; where that space is narrow the lens widens so it stays clear
  const free = phone || !dk || !dioCol ? innerWidth : dioCol.getBoundingClientRect().left, fit = phone ? 1 : 1 + (Math.min(1, free / (DIORAMA.fit * screen.h)) - 1) * dk;
  // dark mode lights a soft glow behind the diorama (body::after, extra.css); written only when it changes
  const glow = [phone ? 0 : Math.round(dk * 50) / 50, Math.round(free / 16) * 8];
  if (glow[0] !== dioGlow[0] || glow[1] !== dioGlow[1]) { dioGlow = glow; document.documentElement.style.setProperty('--dk', glow[0]); document.documentElement.style.setProperty('--dio-x', glow[1] + 'px'); document.body.classList.toggle('dio-glow', glow[0] > 0); }
  setView(screen, (innerWidth - free) * dk, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(fov / 2)) / fit)), rise);
  const cam = LAY.camera ? LAY.camera(homeCam(sp), dt, sp) : homeCam(sp);
  camera.position.copy(cam.pos); camera.lookAt(cam.look); camera.updateMatrixWorld();
  standFrame(dt, t, sp);
  // the ring: the plinth in front lights its lip, lifts its object a little and gets the only label; only it moves on its own
  const q = sp - 1, inRing = sp > 0.75 && sp < RN + 0.35, qc = THREE.MathUtils.clamp(q, 0, RN - 1);
  const front = !inRing ? -1 : LAY.front ? LAY.front(qc) : LAY.order[Math.round(qc)];
  const settled = inRing && (LAY.settled ? LAY.settled(qc) : Math.abs(q - Math.round(q)) < 0.3);
  if (LAY.frame) LAY.frame(dt, t, sp, front);
  zoomEl.classList.toggle('on', !!LAY.draggable && inRing);
  plinths.forEach((p, k) => {
    const on = k === front ? 1 : 0;
    p.lift += (on - p.lift) * (reduced ? 1 : damp(10, dt)); p.holder.position.y = p.base + 0.04 * p.lift; p.lipMat.emissiveIntensity = 1.2 * p.lift;
    if (on && p.idle && !reduced) p.idle(t, dt);
    place(ringTags[k], wpos(p.g, V3(0, p.top + 0.04, 0)), on && settled && !LAY.ownTags);
    ringTags[k].style.pointerEvents = on && settled ? 'auto' : 'none'; ringTags[k].classList.toggle('hot', !!on);
  });
  spinProps(dt, front >= 0 && plinths[front].id === 'ba' && !reduced ? 0.06 : 0);
  sun.position.set(4, 8, 5); sun.target.position.set(0, 0, 0); sun.target.updateMatrixWorld();
  setLook(!darkTheme); scene.fog.near = 9; scene.fog.far = 70;
  Sound.update({ hum: 0, ticks: 0, water: 0 }, t);
}

// ===================== a project: the case study morphs into its 3D bay =====================
function keyAt(B, i, tt, phone) {
  const k = B.key(i, tt);
  if (phone && (B.phoneZoom || 1.35) !== 1) k.pos = k.look.clone().add(k.pos.clone().sub(k.look).multiplyScalar(B.phoneZoom || 1.35));
  return k;
}
function projectFrame(dt, t, sp) {
  // on phone progress counts from a section's top crossing the reading line (just under the chips), so the chapter is
  // its whole part; rounding lit the next chip while half the current section's cards were still on screen
  // it reads the scroll itself, not the smoothed camera progress, so a tapped chip lights when the page stops
  const C = CASES[route], B = BAYS[route], secs = C.secs, n = secs.length, phone = narrow(), ch = THREE.MathUtils.clamp(phone ? Math.floor(scrollP + 1e-3) : Math.round(sp), 0, n - 1), W = innerWidth, H = innerHeight;
  // morph: the case-study photo dissolves into the live scene, then the panel opens out
  const m = clamp01(sp), photoA = 1 - smoothstep(m, 0.1, 0.42);
  const kG = ease(clamp01(phone ? (m - 0.12) / 0.78 : (m - 0.3) / 0.6)); morphK = kG;
  const g = phone ? geomPhone(kG) : geomDesk(kG), r = g.photo;
  placeRect(pphoto, r); pphoto.style.borderRadius = `${r.rt}px ${r.rt}px ${r.rb}px ${r.rb}px`; pphoto.style.opacity = photoA;
  placeRect(pcap, r); pcap.style.borderRadius = pphoto.style.borderRadius; pcap.style.opacity = 1 - clamp01(kG * 2.6);
  canvas.style.clipPath = `inset(${r.y}px ${W - r.x - r.w}px ${H - r.y - r.h}px ${r.x}px round ${r.rt}px ${r.rt}px ${r.rb}px ${r.rb}px)`;
  if (phone) { chipsEl.style.top = g.chipsTop + 'px'; plate.style.height = g.chipsTop + 52 + 'px'; }
  else {
    placeRect(railEl, g.rail); railEl.style.setProperty('--ra', kG.toFixed(3));
    placeRect(pcardEl, g.card); pcardEl.style.opacity = 1 - clamp01(kG * 1.7);
    ptick.style.top = g.tickerY + 'px'; ptick.style.opacity = 1 - clamp01(kG * 3);
  }
  // tabs: picked by hand in the case study, driven by scroll once in 3D
  const tab = !phone && kG < 0.5 ? selTab : secs[ch].tab;
  if (tab !== shownTab) {
    shownTab = tab; rbody.innerHTML = C.html[tab]; rbody.scrollTop = 0; rbody.classList.remove('swap'); void rbody.offsetWidth; rbody.classList.add('swap'); armVideos(rbody);
    rbody.setAttribute('aria-labelledby', 'tab-' + tab);
    if (route === 'p10') syncDeskBotExplode();
    document.querySelectorAll('[data-goto]').forEach((b) => { const on = b.dataset.goto === tab; b.setAttribute('aria-selected', String(on)); if (b.getAttribute('role') === 'tab') b.tabIndex = on ? 0 : -1; });
    const chip = chipsEl.querySelector(`[data-goto="${tab}"]`); if (chip && phone) chipsEl.scrollTo({ left: chip.offsetLeft - (chipsEl.clientWidth - chip.offsetWidth) / 2, behavior: 'smooth' });
  }
  if (!phone) {
    if (ch !== shownLabel && ch > 0) { shownLabel = ch; const s = secs[ch]; plabel.children[0].innerHTML = s.title; plabel.children[1].textContent = s.line; }
    plabel.style.opacity = ch > 0 ? clamp01((kG - 0.85) / 0.15) : 0;
  }
  if (ch !== shownHash) { shownHash = ch; try { history.replaceState(history.state, '', C.route + (ch > 0 ? '/' + secs[ch].id : '')); } catch (e) {} if (ch > 0) track('chapter', { id: route, sec: secs[ch].id }); }

  const ctx = { m, kG, phone, ch };
  B.update(dt, t, sp, ctx);
  if (B.asm) B.asm.step(dt, m);
  // camera: holds the photo's angle until the photo has dissolved
  const i = Math.min(Math.floor(sp), n - 2);
  let f = hold(sp - i);
  if (i === 0) f = ease(clamp01((m - 0.4) / 0.6));
  if (B.remap) f = B.remap(i, sp, f);
  const a = keyAt(B, i, sp - i, phone), b = keyAt(B, i + 1, 0, phone);
  camera.position.lerpVectors(a.pos, b.pos, f); const look = a.look.clone().lerp(b.look, f);
  // drag to turn: orbit the look point in chapters that allow it, easing back elsewhere
  const canSpin = !!secs[ch].spin && kG > 0.9;
  spinW += ((canSpin ? 1 : 0) - spinW) * damp(4, dt);
  // momentum after a drag: spinVel is radians per 60Hz frame, decayed the same at any refresh rate
  if (!dragging) { spinYaw += spinVel * dt * 60; spinVel *= Math.exp(-5 * dt); if (!canSpin) spinYaw *= 1 - damp(3, dt); }
  if (Math.abs(spinYaw * spinW) > 1e-4) camera.position.sub(look).applyAxisAngle(V3(0, 1, 0), spinYaw * spinW).add(look);
  spinHint.classList.toggle('on', canSpin && Math.abs(spinYaw) < 0.05 && !reduced);
  // desktop: just above the chapter caption, which sits bottom left
  if (canSpin) { spinHint.style.left = r.x + (r.w - g.shift) / 2 + 'px'; spinHint.style.top = (phone ? r.y + r.h - 34 : Math.min(r.y + r.h - 64, H - 24 - plabel.offsetHeight - 44)) + 'px'; }
  canvas.classList.toggle('spin', canSpin);
  // phone tilt: a small parallax around the look point
  if (phone && (tiltX || tiltY) && !reduced && sp > 0.5) { const rgt = V3().subVectors(camera.position, look).cross(V3(0, 1, 0)).normalize(), d = camera.position.distanceTo(look); camera.position.addScaledVector(rgt, -tiltX * d * 0.06).add(V3(0, tiltY * d * 0.04, 0)); }
  setView(r, g.shift, phone ? 38 + 8 * kG : 38);
  camera.near = B.near ? B.near(sp) : 0.03; camera.updateProjectionMatrix();
  camera.lookAt(look); camera.updateMatrixWorld();
  if (!B.sunFollows) { sun.target.position.copy(STUDIO); sun.position.copy(STUDIO).add(V3(4, 7, 3)); sun.target.updateMatrixWorld(); }
  setLook(!!B.day || !darkTheme);
  scene.fog.near = B.fog ? B.fog[0] : 9; scene.fog.far = B.fog ? B.fog[1] : 70;
  B.overlay(t, sp, ctx);
  Sound.update(B.audio ? B.audio(sp) : {}, t);
}

function frame() {
  requestAnimationFrame(frame);
  if (!visible) return;
  const rawDt = clock.getDelta(), dt = Math.min(rawDt, 0.05), t = clock.elapsedTime;
  // the camera eases toward the scroll position from wherever it is (cuts with reduced motion)
  smoothP += (scrollP - smoothP) * (reduced || (!route && beforeLab) ? 1 : damp(4, rawDt)); window.__p = smoothP;
  // past the first stop of the tour the lab card shrinks to its title, so the exhibit is not hidden on a phone
  const touring = smoothP > 1.45 && smoothP < RN + 0.5; if (touring !== document.body.classList.contains('touring')) document.body.classList.toggle('touring', touring);
  stepTweens(rawDt);
  driveFrame();
  if (route) projectFrame(dt, t, smoothP); else homeFrame(dt, t, smoothP);
  cullTags();
  // a new pixel ratio resizes (and so clears) the canvas: change it before drawing, never after
  adaptRes(rawDt);
  if (route) { tagsEl.style.clipPath = ''; introFrame(rawDt); renderer.render(scene, camera); window.__calls = renderer.info.render.calls; return; }
  // the lab's labels stay inside the lab's strip, so none hang over Meet Charan or the pages after the lab
  const lr = { top: labSection.getBoundingClientRect().top, bottom: contactEl.getBoundingClientRect().bottom };
  tagsEl.style.clipPath = `inset(${Math.max(0, lr.top)}px 0 ${Math.max(0, innerHeight - lr.bottom)}px 0)`;
  // home: the plain page background everywhere; Meet Charan, the lab and each dedicated page draw in their own strip
  renderer.setScissorTest(false); renderer.setClearColor(introBg, 1); renderer.clear();
  introFrame(rawDt);
  if (stripTo(labSection, contactEl)) { renderer.render(scene, camera); window.__calls = renderer.info.render.calls; }
  if (beforeLab) heroBotFrame(t);
  PAGES.forEach((pg) => { if (stripTo(pg.el)) pg.draw(dt, t); });
}
// dynamic resolution: when frames run long (under ~47 fps) the canvas drops its pixel ratio a step; after a few smooth
// seconds it climbs back. A refresh-locked frame can't show headroom, so the climb waits and backs off after each drop
const DPR_Q = +(location.search.match(/[?&]dpr=([\d.]+)/) || [])[1]; // ?dpr=2.5 sets the cap, for measuring
// a phone starts at its screen's own ratio, up to 3.5x, so the 3D isn't stretched (a Nord 4 holds 60 fps at its full
// 3.5x); a slower one steps down from there
const DPR_MAX = Math.min(devicePixelRatio, DPR_Q || (mobile ? 3.5 : 2)), DPR_MIN = Math.min(DPR_MAX, 1);
const res = { dpr: DPR_MAX, ft: 16.7, n: 0, calm: 0, wait: 3 };
renderer.setPixelRatio(DPR_MAX); window.__dpr = DPR_MAX;
const RES_ON = !/[?&]res=0/.test(location.search); // ?res=0 pins the pixel ratio, for measuring
function adaptRes(rawDt) {
  if (!RES_ON || rawDt > 0.25) return; // a tab switch or a load stall, not the scene
  // a frame counts as at most two refreshes: a load hitch (a case study's bay arriving) is one to three long frames, and
  // uncapped a single 200 ms one dropped the ratio for half a minute. Capped, it takes about six slow frames in a row
  res.ft += (Math.min(rawDt * 1000, 33.4) - res.ft) * 0.06; res.n++; res.calm = res.ft < 18.5 ? res.calm + rawDt : 0;
  let next = res.dpr;
  if (res.n > 40 && res.ft > 21.5) next = Math.max(DPR_MIN, res.dpr * 0.85);
  else if (res.calm > res.wait) next = Math.min(DPR_MAX, res.dpr + 0.1);
  if (Math.abs(next - res.dpr) < 0.01) return;
  if (next < res.dpr) res.wait = Math.min(30, res.wait * 2); res.dpr = next; res.n = 0; res.calm = 0; res.ft = 16.7;
  renderer.setPixelRatio(next); window.__dpr = next;
}
const clock = new THREE.Clock();
themeHooks.push(applyTheme);
tlLine.visible = false; pins.forEach((p) => { p.visible = false; });
setScope();
worldReady = true;
{ const r = hereRoute(); if (r) openProject(r.id, null, r.sec, 'none'); else if (pendingOpen) openProject(...pendingOpen); }
snapDrone();
frame();
