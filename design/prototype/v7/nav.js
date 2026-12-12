
// ===================== Street View: fixed viewpoints in the room. A drag turns the view in place; a ring, a floor click or
// the arrow keys glide to the next viewpoint. The camera never orbits, so it never swings through a wall. =====================
const EYE = 1.55;
const NAV = { at: -1, views: [], links: [], built: false, hover: null, rings: new THREE.Group(), go: (i, instant) => goView(i, instant), build: () => buildViews() };
scene.add(NAV.rings);
const ringGeo = new THREE.RingGeometry(0.13, 0.18, 40).rotateX(-Math.PI / 2);
const navRay = new THREE.Raycaster(), navNdc = new THREE.Vector2(), DOWN = V3(0, -1, 0);
// where a viewpoint stands on the floor (or the bench top under it)
function floorBelow(p) { navRay.set(V3(p.x, 3, p.z), DOWN); navRay.far = 4; const h = navRay.intersectObjects(labRoom.walkables, false)[0]; return V3(p.x, (h ? h.point.y : 0) + 0.012, p.z); }
// the high corner views look over the room; the rest stand in it
const grounded = (v) => v.id !== 'over' && v.id !== 'back';
// a tour shot can stand outside the room (the wide phone framings): as a place to walk to it moves in toward what it looks at
const ROOM = [['x', -3, 3], ['z', -2.2, 2.4], ['y', 0.3, 2.3]];
function inRoom(pos, look) {
  const d = pos.clone().sub(look); let t = 1;
  ROOM.forEach(([a, lo, hi]) => { const v = look[a] + d[a] * t; if (v > hi) t = (hi - look[a]) / d[a]; else if (v < lo) t = (lo - look[a]) / d[a]; });
  return look.clone().addScaledVector(d, Math.max(0, t));
}
function buildViews() {
  if (!labRoom.walls.length) return;
  const V = [], add = (id, pos, look) => V.push({ id, pos: pos.clone(), look: look.clone() });
  ['over', 'back', 'shelf'].forEach((id) => { const k = stopKey(id); add(id, k.pos, k.look); });
  TOUR.filter((id) => CASES[id] && EXHIBITS[id]).forEach((id) => { const look = exV(id, 'F'); add(id, inRoom(keyFor(id, 'tour').pos, look), look); });
  add('desk', V3(0, EYE, -0.9), V3(0, 1.0, -2.3));
  add('bench', V3(-1.9, EYE, -0.2), V3(-3.1, 1.0, -0.2));
  // standing points on a 1.2 m grid, kept clear of the walls, the benches and the exhibits
  labRoom.walls[0].parent.updateMatrixWorld(true);
  const blocks = [...labRoom.walls, ...labRoom.walkables.slice(1), ...labRoom.picks].map((m) => new THREE.Box3().setFromObject(m).expandByScalar(0.4));
  for (const x of [-2.4, -1.2, 0, 1.2, 2.4]) for (const z of [-1.2, 0, 1.2, 2.2]) {
    const p = V3(x, EYE, z);
    if (blocks.some((b) => b.min.x < x && x < b.max.x && b.min.z < z && z < b.max.z && b.max.y > 0.3 && b.min.y < EYE)) continue;
    add(`floor${V.length}`, p, z > -1 ? V3(x * 0.4, 0.75, -2.2) : V3(x, 0.75, z - 2));
  }
  // two viewpoints link when they are within 3.5 m and nothing stands between them
  const walls = [...labRoom.walls, ...labRoom.walkables.slice(1)];
  const clear = (a, b) => { const d = b.clone().sub(a), len = d.length(); navRay.set(a, d.normalize()); navRay.far = len; return !navRay.intersectObjects(walls, false).length; };
  const L = V.map(() => []);
  V.forEach((a, i) => V.forEach((b, j) => { if (j > i && a.pos.distanceTo(b.pos) < 3.5 && clear(a.pos, b.pos)) { L[i].push(j); L[j].push(i); } }));
  // a viewpoint left alone links to its nearest neighbour it can see
  L.forEach((l, i) => { if (l.length) return; const j = V.map((b, k) => [k, b.pos.distanceTo(V[i].pos)]).filter(([k]) => k !== i && clear(V[i].pos, V[k].pos)).sort((a, b) => a[1] - b[1])[0]; if (j) { l.push(j[0]); L[j[0]].push(i); } });
  NAV.views = V; NAV.links = L; NAV.built = true;
}
// glide to viewpoint i, facing what it looks at
function goView(i, instant) {
  if (!NAV.built) buildViews(); const v = NAV.views[i]; if (!v) return;
  ENTER_FLY.on = false; enterExplore(); NAV.at = i; lookFrom(v.pos, v.look, !instant && !reduced); placeRings(); track('lab_view', { id: v.id });
}
const viewIndex = (id) => { if (!NAV.built) buildViews(); return NAV.views.findIndex((v) => v.id === id); };
// standing: only the open-floor spots, not the project close-ups (Enter starts there)
function viewNear(p, standing) { let best = -1, bd = 1e9; NAV.views.forEach((v, i) => { if (!grounded(v) || (standing && !/^(floor|desk|bench)/.test(v.id))) return; const d = Math.hypot(v.pos.x - p.x, v.pos.z - p.z); if (d < bd) { bd = d; best = i; } }); return best; }
// the rings show where you can go from here; from the high corners, the closest viewpoints
function placeRings() {
  NAV.rings.clear(); if (!NAV.built) return;
  const here = camera.position, ids = NAV.at >= 0 ? NAV.links[NAV.at] : NAV.views.map((v, i) => [i, v.pos.distanceTo(here)]).filter(([i]) => grounded(NAV.views[i])).sort((a, b) => a[1] - b[1]).slice(0, 6).map(([i]) => i);
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(css('--ac')), transparent: true, opacity: 0.7, depthWrite: false, fog: false });
  ids.filter((j) => grounded(NAV.views[j])).forEach((j) => { const r = new THREE.Mesh(ringGeo, mat); r.position.copy(floorBelow(NAV.views[j].pos)); r.userData.view = j; NAV.rings.add(r); });
}
// the pointer on the floor: the hover ring follows it, and a click goes to the viewpoint nearest that spot
function floorHit(e) {
  navNdc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); navRay.setFromCamera(navNdc, camera); navRay.far = 40;
  return navRay.intersectObjects(labRoom.walkables, false).find((h) => h.face && h.face.normal.clone().transformDirection(h.object.matrixWorld).y > 0.6) || null;
}
function navTap(e) { if (!NAV.built) buildViews(); const h = floorHit(e); if (!h) return; const i = viewNear(h.point); if (i >= 0) goView(i); }
function navHover(e) { const h = e && floorHit(e); NAV.hover = h ? h.point : null; }
// arrow up / down: the linked viewpoint most in front of (or behind) the camera
function navStep(dir) {
  if (!NAV.built) buildViews();
  const here = camera.position, fwd = camera.getWorldDirection(V3()).setY(0).normalize();
  const pool = NAV.at >= 0 ? NAV.links[NAV.at] : NAV.views.map((_, i) => i);
  let best = -1, bs = 0.3;
  pool.forEach((j) => { if (!grounded(NAV.views[j])) return; const d = NAV.views[j].pos.clone().sub(here).setY(0); if (d.length() < 0.2) return; const s = d.normalize().dot(fwd) * dir; if (s > bs) { bs = s; best = j; } });
  if (best >= 0) goView(best);
}
// each frame: rings only while you look round; the hover ring under the pointer
function navFrame(dt, t, inLab) {
  const on = inLab && EX.on; NAV.rings.visible = on && !controllingCraft();
  if (on) NAV.rings.children.forEach((r, k) => { r.material.opacity = 0.55 + 0.2 * Math.sin(t * 3 + k); });
  if (!on && NAV.at >= 0) NAV.at = -1;
  const want = inLab && NAV.hover ? 0.55 : 0; marker.material.opacity += (want - marker.material.opacity) * damp(12, dt);
  if (NAV.hover) marker.position.copy(NAV.hover).add(V3(0, 0.012, 0));
  pilotFrame();
}
themeHooks.push(() => { NAV.rings.children.forEach((r) => r.material.color.set(css('--ac'))); marker.material.color.set(css('--ac')); });

// ===================== Enter the lab: the page is held still, the room is yours =====================
const exitEl = document.createElement('button'); exitEl.type = 'button'; exitEl.id = 'exitLab'; exitEl.hidden = true;
exitEl.innerHTML = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg> Exit lab';
exitEl.setAttribute('aria-label', 'Exit the lab (Escape)'); document.body.appendChild(exitEl);
function enterLab(e, directDrive = false) {
  if (ENTER.on || route) return;
  // Exit comes back here: this spot on the page and the button that let you in
  ENTER.y = scrollY; ENTER.from = (e && e.currentTarget) || document.getElementById('enterBtn');
  // from outside the lab (the card at its entry): line the page up with the overview first
  if (!labRange(window.__p || 0)) syncScrollTo(0);
  Tour.stopNow(); closePanel(); if (!gridEl.hidden) toggleGrid(false);
  ENTER.on = true; document.body.classList.add('entered');
  // you come in through the open front of the room and stop at the door viewpoint, facing the room
  if (!NAV.built) buildViews(); enterExplore();
  if (!directDrive) {
    const i = viewNear(V3(0, 0, 2.6), true), v = NAV.views[i];
    if (reduced || !v) goView(i, true);
    else { goView(i, true); flyThroughDoor(i, v.pos.clone().add(V3(0, 0.45, 2.6)), v.look.clone().add(V3(0, 0.3, 0))); }
    deskBots.greet = 2.6; showGuide();
  }
  exitEl.hidden = false; exitEl.focus({ preventScroll: true }); track('lab_enter', {});
}
// the fly-in: 1.2 s, eased in and out; a drag, a ring or a project stops it where it is
const ENTER_FLY = { on: false };
function flyThroughDoor(i, from, fromLook) {
  const v = NAV.views[i], t0 = performance.now(), P = V3(), L = V3();
  ENTER_FLY.on = true; NAV.rings.visible = false; lookFrom(from, fromLook, false);
  const step = (now) => {
    if (!ENTER_FLY.on || !ENTER.on) { NAV.rings.visible = true; return; }
    const k = ease3(Math.min(1, (now - t0) / 1200));
    lookFrom(P.lerpVectors(from, v.pos, k), L.lerpVectors(fromLook, v.look, k), false);
    if (k < 1) { requestAnimationFrame(step); return; }
    ENTER_FLY.on = false; NAV.rings.visible = true; pulseHotspots();
  };
  requestAnimationFrame(step);
}
// the hotspots (the rings and the project labels) pulse once, so you see where to go
function pulseHotspots() {
  tagsEl.classList.remove('pulse'); void tagsEl.offsetWidth; tagsEl.classList.add('pulse');
  if (reduced) return;
  const t0 = performance.now();
  const step = (now) => { const k = (now - t0) / 900; NAV.rings.children.forEach((r) => r.scale.setScalar(1 + 0.6 * Math.sin(Math.PI * Math.min(1, k)))); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
// a short guide, once per visit: it closes on Got it or on the first drag, tap, key or wheel
const guideEl = document.createElement('div'); guideEl.id = 'labGuide'; guideEl.hidden = true; guideEl.setAttribute('role', 'note');
guideEl.innerHTML = '<ul><li><b>Drag</b> to look around</li><li><b>Tap a ring</b> to move</li><li><b>Tap a project</b> to open it</li></ul><button type="button">Got it</button>';
document.body.appendChild(guideEl);
let guideSeen = false;
function showGuide() {
  try { guideSeen = guideSeen || sessionStorage.getItem('labGuide') === '1'; } catch (e) { /* storage off: once per page load */ }
  if (guideSeen) return;
  guideSeen = true; try { sessionStorage.setItem('labGuide', '1'); } catch (e) { /* as above */ }
  guideEl.hidden = false;
  const close = () => {
    guideEl.hidden = true; ['pointerdown', 'keydown', 'wheel'].forEach((t) => removeEventListener(t, close, true));
  };
  guideEl.querySelector('button').onclick = close;
  // the click that let you in is already done; start listening on the next frame
  requestAnimationFrame(() => ['pointerdown', 'keydown', 'wheel'].forEach((t) => addEventListener(t, close, true)));
}
// toCase: a case study is opening; it keeps the page where it is and owns the focus
function exitLab(toCase) {
  if (!ENTER.on) return; if (controllingCraft()) releaseCraft(); ENTER.on = false; ENTER_FLY.on = false;
  document.body.classList.remove('entered'); exitEl.hidden = true; guideEl.hidden = true;
  if (toCase === true) return;
  scrollTo({ top: ENTER.y, behavior: 'instant' }); EX.anchor = scrollY;
  leaveExplore(); (ENTER.from && ENTER.from.isConnected ? ENTER.from : document.getElementById('enterBtn')).focus({ preventScroll: true });
}
NAV.enter = ENTER; NAV.enterLab = enterLab; NAV.exitLab = exitLab;
exitEl.addEventListener('click', () => (controllingCraft() ? releaseCraft() : exitLab()));
document.getElementById('enterCard').addEventListener('click', enterLab);
// inside, the wheel zooms the lens and never scrolls the page
addEventListener('wheel', (e) => { if (!ENTER.on) return; e.preventDefault(); if (!e.target.closest || !e.target.closest('#lpanel, #lgrid')) cc.zoom(-e.deltaY * 0.002, true); }, { passive: false });
// Chrome sends some wheel and trackpad events as not cancelable: put the page back if one scrolls it
addEventListener('scroll', () => { if (ENTER.on && Math.abs(scrollY - ENTER.y) > 1) scrollTo({ top: ENTER.y, behavior: 'instant' }); }, { passive: true });
// the keys that scroll a page do nothing inside (the arrows walk and turn, in lab.js)
const SCROLL_KEYS = [' ', 'PageUp', 'PageDown', 'Home', 'End'];
addEventListener('keydown', (e) => { if (ENTER.on && SCROLL_KEYS.includes(e.key) && !(e.target.closest && e.target.closest('input, textarea, button, #lpanel'))) e.preventDefault(); });
// Escape leaves, once nothing smaller is open (a panel, the project grid, the photo viewer close first)
addEventListener('keydown', (e) => {
  if (!ENTER.on || e.key !== 'Escape') return;
  if (controllingCraft() || (groundDrive?.parking && e.repeat)) {
    e.preventDefault(); e.stopImmediatePropagation();
    if (controllingCraft()) releaseCraft();
    return;
  }
  if (panelEl.classList.contains('on') || !gridEl.hidden || !lightbox.hidden) return;
  e.preventDefault(); exitLab();
}, true);
