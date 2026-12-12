// ===================== the timeline route: a big DeskBot drives a neon PCB trace through the milestones =====================
// The #timeline section is tall (body.route-on); how far the page is through it (u) drives DeskBot from 2022 to now.
// Copper pads mark the milestones and light as it passes; one caption shows, for the last pad reached.
const ROUTE = { bot: null, tracks: null, trace: null, pads: [], padS: [], curve: null, s: 0, w: 0, built: '', cam: null, k: -1,
  years: TIMELINE.map((t) => t[0]) };
window.__route = ROUTE;
const routeSec = document.getElementById('timeline');
const ROUTE_BLUE = new THREE.Color(0.16, 0.52, 1.0);
// u from 0.05 to 0.95 runs the whole route, so it starts and ends standing still
const routeS = (u) => clamp01((u - 0.05) / 0.9), routeU = (s) => 0.05 + s * 0.9;
const routeRaw = () => { const r = routeSec.getBoundingClientRect(); return -r.top / Math.max(1, r.height - innerHeight); };

function routeTrace(curve) {
  const N = 400, W = 0.24, pos = [], side = [], along = [], idx = [], P = V3(), T = V3();
  for (let i = 0; i < N; i++) {
    const s = i / (N - 1); curve.getPointAt(s, P); curve.getTangentAt(s, T);
    const nx = -T.z, nz = T.x, l = Math.hypot(nx, nz) || 1;
    for (const k of [-1, 1]) { pos.push(P.x + nx / l * W / 2 * k, 0.014, P.z + nz / l * W / 2 * k); side.push(k); along.push(s); }
    if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aX', new THREE.Float32BufferAttribute(side, 1)); g.setAttribute('aS', new THREE.Float32BufferAttribute(along, 1)); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uColor: { value: ROUTE_BLUE.clone() }, uS: { value: 0 }, uT: { value: 0 }, uLen: { value: curve.getLength() }, uOn: { value: 0 } },
    vertexShader: 'attribute float aX; attribute float aS; varying float vX; varying float vS; void main() { vX = aX; vS = aS; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    // a bright core with a soft glow either side; the part DeskBot has driven is lit, the rest dim; a pulse runs ahead of it
    fragmentShader: `uniform vec3 uColor; uniform float uS, uT, uLen, uOn; varying float vX; varying float vS;
      void main() {
        float x = abs(vX), core = 1.0 - smoothstep(0.12, 0.22, x), glow = exp(-x * 3.2) * (1.0 - smoothstep(0.7, 1.0, x));
        float done = 1.0 - smoothstep(uS - 0.002, uS + 0.002, vS);
        float ahead = (vS - uS) * uLen, head = mod(uT * 1.2, 1.6);
        float pulse = step(0.0, ahead) * exp(-pow((ahead - head) / 0.12, 2.0)) * (1.0 - smoothstep(1.0, 1.6, head));
        float k = mix(0.28, 1.0, done) + pulse * 1.4;
        vec3 c = mix(uColor, vec3(0.85, 0.95, 1.0), core * (done * 0.45 + pulse * 0.6));
        gl_FragColor = vec4(c, (core * 0.95 + glow * 0.55) * k * uOn);
      }`
  });
  return new THREE.Mesh(g, m);
}

function buildRoute() {
  if (!deskBots.lite || ROUTE.built === layId) return;
  ROUTE.built = layId;
  if (ROUTE.trace) { ROUTE.trace.geometry.dispose(); scene.remove(ROUTE.trace); ROUTE.pads.forEach((p) => scene.remove(p)); }
  const pts = pins.map((p) => V3(p.position.x, 0, p.position.z));
  ROUTE.curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  ROUTE.trace = routeTrace(ROUTE.curve); ROUTE.trace.renderOrder = 2; scene.add(ROUTE.trace);
  // each pad sits where the curve passes its milestone: the arc length fraction of the nearest sample
  const S = 600, samples = ROUTE.curve.getSpacedPoints(S);
  ROUTE.padS = pts.map((q) => { let best = 0, d = Infinity; samples.forEach((v, i) => { const e = v.distanceToSquared(q); if (e < d) { d = e; best = i; } }); return best / S; });
  const padGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.016, 32);
  ROUTE.pads = pts.map((q) => {
    const m = new THREE.MeshStandardMaterial({ color: 0xb87333, metalness: 0.9, roughness: 0.32, emissive: ROUTE_BLUE, emissiveIntensity: 0 });
    const d = new THREE.Mesh(padGeo, m); d.position.set(q.x, 0.012, q.z); d.userData.lit = false; d.visible = false; scene.add(d); return d;
  });
  if (!ROUTE.bot) deskBots.lite.then((model) => {
    const mount = deskBotRig(model.clone(), 0.66 * 3.5); mount.name = 'deskbot-route'; mount.visible = false;
    ROUTE.tracks = ['db_track_l_links', 'db_track_r_links'].map((n) => deskBotTrack(mount.getObjectByName(n)));
    ROUTE.bot = mount; scene.add(mount);
    document.body.classList.add('route-on'); readScroll();
  }).catch((e) => console.warn('route DeskBot', e));
}

// the year bar: one button per year, each jumps to that year's first milestone
const routeYears = document.getElementById('tlYears');
if (routeYears) {
  routeYears.innerHTML = [...new Set(ROUTE.years)].map((y) => `<button type="button" data-year="${y}">${y}</button>`).join('');
  routeYears.addEventListener('click', (e) => {
    const b = e.target.closest('[data-year]'); if (!b || !ROUTE.curve) return;
    const k = ROUTE.years.indexOf(b.dataset.year), top = routeSec.getBoundingClientRect().top + scrollY;
    scrollTo({ top: top + routeU(Math.min(1, ROUTE.padS[k] + 0.01)) * (routeSec.offsetHeight - innerHeight), behavior: 'instant' });
    track('timeline_year', { year: b.dataset.year });
  });
}

const routeFwd = V3(), routeP = V3();
// called by homeFrame with the camera it would use; returns the camera to use (the chase blended in) or the same one
function routeFrame(dt, t, cam) {
  if (layId !== 'lab' || !labRoom.ready) return cam;
  buildRoute();
  const raw = routeRaw(), on = document.body.classList.contains('route-on') && ROUTE.bot;
  const w = on ? THREE.MathUtils.smoothstep(raw, -0.12, 0.04) * (1 - THREE.MathUtils.smoothstep(raw, 0.96, 1.1)) : 0;
  ROUTE.w = w;
  const vis = w > 0.01;
  if (ROUTE.trace) { ROUTE.trace.visible = vis; ROUTE.trace.material.uniforms.uOn.value = w; ROUTE.trace.material.uniforms.uT.value = t; }
  deskBots.roamers.forEach((b) => { if (groundDrive?.bot !== b) b.mount.visible = !vis; });
  if (!on) return cam;
  ROUTE.bot.visible = vis; ROUTE.pads.forEach((p) => { p.visible = vis; });
  if (!vis) { ROUTE.k = -1; pinTags.forEach((el) => { el.style.pointerEvents = 'none'; }); return cam; }
  // DeskBot eases to its place on the route; its tracks turn with the distance it drives
  const sT = routeS(raw), s0 = ROUTE.s;
  ROUTE.s = reduced ? sT : s0 + (sT - s0) * damp(4, dt);
  const L = ROUTE.curve.getLength();
  ROUTE.curve.getPointAt(ROUTE.s, routeP); ROUTE.curve.getTangentAt(ROUTE.s, routeFwd);
  ROUTE.bot.position.copy(routeP); ROUTE.bot.rotation.y = Math.atan2(routeFwd.x, routeFwd.z);
  if (!reduced && Math.abs(ROUTE.s - s0) > 1e-5) stepDeskBotTracks({ mount: ROUTE.bot, tracks: ROUTE.tracks }, (ROUTE.s - s0) * L);
  ROUTE.trace.material.uniforms.uS.value = ROUTE.s;
  // pads light as DeskBot reaches them; the caption is the last one reached
  let k = -1;
  ROUTE.pads.forEach((p, i) => {
    const lit = ROUTE.s >= ROUTE.padS[i] - 0.004; p.userData.lit = lit; if (lit) k = i;
    const m = p.material; m.emissiveIntensity += ((lit ? 0.9 : 0) - m.emissiveIntensity) * (reduced ? 1 : damp(8, dt));
  });
  ROUTE.k = k;
  pinTags.forEach((el, i) => { const show = i === k; place(el, wpos(ROUTE.pads[i], V3(0, 0.32, 0)), show); el.style.pointerEvents = show ? 'auto' : 'none'; });
  // the chase camera: behind DeskBot and above it, looking a little ahead (on a phone higher, so the route ahead shows)
  // DeskBot's place is already eased, so the camera holds to it; only its heading is smoothed, so curves do not whip it round
  const ph = narrow(), back = ph ? 2.3 : 1.75, up = ph ? 2.3 : 1.25;
  if (!ROUTE.cam || reduced) ROUTE.cam = routeFwd.clone(); else ROUTE.cam.lerp(routeFwd, damp(3, dt)).normalize();
  const e = ease(w), H = ROUTE.cam;
  return { pos: lerpV(cam.pos, routeP.clone().addScaledVector(H, -back).add(V3(0, up, 0)), e), look: lerpV(cam.look, routeP.clone().addScaledVector(H, 0.7).add(V3(0, 0.15, 0)), e) };
}
