// ===================== Fly the drone: inside Enter the lab, a click on the Bird's AI drone hands it to you =====================
// Kinematic flight, not physics: the drone speeds up, glides to a stop, banks into turns and never leaves the room.
const PILOT = { craft: null, pos: V3(), yaw: 0, vel: V3() };
const FLY = { acc: 3, max: 1.6, climb: 1.0, damp: 4, yawRate: 1.8, bank: 0.25, wall: 0.25, bench: 0.2, lo: V3(-3, 0.15, -2.2), hi: V3(3, 2.3, 2.2) };
const flyKeys = new Set(), padIn = { mx: 0, mz: 0, yaw: 0, up: 0 };
const KEYMAP = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', KeyE: 'u', KeyQ: 'd' };
let flyHome = null, flyHomeQ = null, flyYaw0 = 0, flyBoxes = [], hop = null, flyLast = 0, chase = null, flyTilt = { roll: 0, pitch: 0 };
const piloting = () => PILOT.craft !== null;
const flyQ = new THREE.Quaternion(), flyQ2 = new THREE.Quaternion(), flyE = new THREE.Euler();
const fwdOf = (yaw) => V3(Math.sin(yaw), 0, Math.cos(yaw));
const craftBoxes = (wall, bench) => [
  ...labRoom.walls.map((m) => new THREE.Box3().setFromObject(m).expandByScalar(wall)),
  ...labRoom.walkables.slice(1).map((m) => new THREE.Box3().setFromObject(m).expandByScalar(bench))
];
function craftButton(label, description) {
  document.body.classList.toggle('piloting', label !== 'Exit lab');
  exitEl.lastChild.textContent = ' ' + label;
  exitEl.setAttribute('aria-label', description + ' (Escape)');
}
function chaseCraft(current, pos, f, back, rise, aim, dt) {
  const goal = pos.clone().addScaledVector(f, -back).add(V3(0, rise, 0));
  goal.x = THREE.MathUtils.clamp(goal.x, -3.25, 3.25); goal.z = THREE.MathUtils.clamp(goal.z, -2.45, 2.6); goal.y = THREE.MathUtils.clamp(goal.y, 0.35, 2.6);
  const next = current ? current.lerp(goal, reduced ? 1 : damp(5, dt)) : goal;
  lookFrom(next, aim, false);
  return next;
}
// the drone's pose in world space, whatever its parents do
function flyPose(o, pos, q) {
  o.position.copy(o.parent.worldToLocal(pos.clone()));
  o.quaternion.copy(o.parent.getWorldQuaternion(flyQ2).invert().multiply(q));
}
function flyQuat(yaw, pitch, roll) {
  // heading, then tilt in the heading's own frame, on top of the way the model rests
  flyE.set(pitch, 0, roll, 'XZY'); flyQ.setFromEuler(flyE);
  return new THREE.Quaternion().setFromAxisAngle(UP, yaw).multiply(flyQ).multiply(new THREE.Quaternion().setFromAxisAngle(UP, -flyYaw0)).multiply(flyHomeQ);
}
const blobTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,.55)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const blob = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, fog: false, opacity: 0 }));
blob.visible = false; blob.renderOrder = 2; scene.add(blob);

// a hop never cuts across the bench: up first, across above the pad, then straight down onto it (or on, for a take-off)
function hopPath(from, end) {
  const top = Math.max(from.y, flyHome.y + 0.45), pts = [from.clone()];
  if (from.y < top - 1e-3) pts.push(V3(from.x, top, from.z));
  pts.push(V3(flyHome.x, top, flyHome.z), end.clone());
  return { pts, len: pts.reduce((s, q, i) => (i ? s + q.distanceTo(pts[i - 1]) : 0), 0) };
}
function hopAt(h, e) {
  let L = h.len * e;
  for (let i = 1; i < h.pts.length; i++) { const a = h.pts[i - 1], b = h.pts[i], d = a.distanceTo(b); if (L <= d || i === h.pts.length - 1) return PILOT.pos.lerpVectors(a, b, d ? Math.min(1, L / d) : 1); L -= d; }
}
function takeControl(id) {
  const d = labRoom.nodes.ba_drone; if (id !== 'drone' || !d || piloting() || groundDrive || !ENTER.on) return;
  // the rest pose is the clip's first frame
  labRoom.baT = 0; if (labRoom.mixer) labRoom.mixer.setTime(0); d.updateMatrixWorld(true);
  if (!hop || hop.kind !== 'land') { flyHome = d.getWorldPosition(V3()); flyHomeQ = d.getWorldQuaternion(new THREE.Quaternion()); }
  const from = hop && hop.kind === 'land' ? PILOT.pos.clone() : flyHome.clone();
  const yaw = Math.atan2(-flyHome.x, -flyHome.z);
  const to = flyHome.clone().add(V3(0, 0.45, 0)).add(fwdOf(yaw).multiplyScalar(0.4)); clampFly(to, null);
  PILOT.craft = 'drone'; PILOT.pos.copy(from); PILOT.vel.set(0, 0, 0); PILOT.yaw = hop && hop.kind === 'land' ? PILOT.yaw : 0;
  hop = { kind: 'up', t: 0, dur: 0.9, ...hopPath(from, to), yaw0: PILOT.yaw, yaw1: yaw };
  flyBoxes = craftBoxes(FLY.wall, FLY.bench);
  chase = null; flyKeys.clear(); Object.assign(padIn, { mx: 0, mz: 0, yaw: 0, up: 0 }); flyLast = performance.now();
  craftButton('Land', 'Land the drone');
  NAV.at = -1; pilotHint(); track('lab_fly', { craft: id });
}
// hands the drone back: it glides home to its pad, the camera steps back to the nearest standing view
function releaseControl() {
  if (!piloting()) return;
  PILOT.craft = null; flyKeys.clear();
  hop = { kind: 'land', t: 0, dur: 1.3, ...hopPath(PILOT.pos, flyHome), yaw0: PILOT.yaw, yaw1: flyYaw0 };
  craftButton('Exit lab', 'Exit the lab');
  if (ENTER.on) goView(viewNear(camera.position, true));
}
// inside the box, and pushed out of the walls and the benches
function clampFly(p, v) {
  ['x', 'y', 'z'].forEach((a) => { const c = THREE.MathUtils.clamp(p[a], FLY.lo[a], FLY.hi[a]); if (c !== p[a] && v) v[a] = 0; p[a] = c; });
  flyBoxes.forEach((b) => {
    if (!b.containsPoint(p)) return;
    const pen = [['x', b.min.x - p.x], ['x', b.max.x - p.x], ['y', b.min.y - p.y], ['y', b.max.y - p.y], ['z', b.min.z - p.z], ['z', b.max.z - p.z]].sort((a, c) => Math.abs(a[1]) - Math.abs(c[1]));
    // never out through the floor
    const [a, by] = pen.find(([a, d]) => !(a === 'y' && p.y + d < FLY.lo.y)); p[a] += by + Math.sign(by) * 1e-4; if (v) v[a] = 0;
  });
  return p;
}
const ease3 = (x) => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
function flyStep(dt) {
  const k = (c) => flyKeys.has(c) ? 1 : 0;
  const fin = THREE.MathUtils.clamp(k('f') - k('b') + padIn.mz, -1, 1), side = THREE.MathUtils.clamp(padIn.mx, -1, 1);
  const turn = THREE.MathUtils.clamp(k('l') - k('r') - padIn.yaw, -1, 1), up = THREE.MathUtils.clamp(k('u') - k('d') + padIn.up, -1, 1);
  PILOT.yaw += turn * FLY.yawRate * dt;
  const f = fwdOf(PILOT.yaw), right = V3(-f.z, 0, f.x);
  // speed up toward what the input asks for; with no input, glide to a stop
  const want = f.multiplyScalar(fin * FLY.max).add(right.multiplyScalar(side * FLY.max)), hv = V3(PILOT.vel.x, 0, PILOT.vel.z);
  if (fin || side) { const dv = want.sub(hv), m = FLY.acc * dt; if (dv.length() > m) dv.setLength(m); hv.add(dv); } else hv.multiplyScalar(Math.exp(-FLY.damp * dt));
  let vy = PILOT.vel.y; if (up) vy += THREE.MathUtils.clamp(up * FLY.climb - vy, -FLY.acc * dt, FLY.acc * dt); else vy *= Math.exp(-FLY.damp * dt);
  PILOT.vel.set(hv.x, vy, hv.z); PILOT.pos.addScaledVector(PILOT.vel, dt); clampFly(PILOT.pos, PILOT.vel);
  // nose down into speed, a bank into turns
  const fv = PILOT.vel.dot(fwdOf(PILOT.yaw)) / FLY.max, sv = PILOT.vel.dot(V3(-Math.cos(PILOT.yaw), 0, Math.sin(PILOT.yaw))) / FLY.max;
  const roll = THREE.MathUtils.clamp(-turn * 0.6 * Math.max(0.3, Math.abs(fv)) * FLY.bank - sv * FLY.bank, -FLY.bank, FLY.bank);
  flyTilt.roll += (roll - flyTilt.roll) * damp(6, dt); flyTilt.pitch += (fv * 0.18 - flyTilt.pitch) * damp(6, dt);
}
const blobRay = new THREE.Raycaster();
function pilotFrame() {
  const d = labRoom.nodes.ba_drone; if (!d || (!piloting() && !hop)) { blob.visible = false; return; }
  const now = performance.now(), dt = Math.min(0.25, (now - flyLast) / 1000); flyLast = now;
  if (hop) {
    hop.t += dt; const e = ease3(Math.min(1, hop.t / hop.dur));
    hopAt(hop, e); PILOT.yaw = hop.yaw0 + (hop.yaw1 - hop.yaw0) * e;
    flyTilt.roll *= 1 - e; flyTilt.pitch *= 1 - e;
    if (hop.t >= hop.dur) { if (hop.kind === 'land') { hop = null; labRoom.baT = 0; blob.visible = false; if (labRoom.mixer) labRoom.mixer.setTime(0); return; } hop = null; }
  } else for (let s = dt; s > 1e-4; s -= 1 / 60) flyStep(Math.min(s, 1 / 60));
  flyPose(d, PILOT.pos, flyQuat(PILOT.yaw, flyTilt.pitch, flyTilt.roll));
  // the shadow on whatever is under it
  blobRay.set(PILOT.pos, V3(0, -1, 0)); blobRay.far = 4; const h = blobRay.intersectObjects(labRoom.walkables, false)[0];
  blob.visible = !!h; if (h) { const y = PILOT.pos.y - h.point.y; blob.position.set(PILOT.pos.x, h.point.y + 0.01, PILOT.pos.z); blob.scale.setScalar(1 + y * 0.5); blob.material.opacity = 0.7 * Math.max(0, 1 - y / 2.6); }
  if (!piloting()) return;
  // the camera rides behind and a little above, kept inside the room
  const f = fwdOf(PILOT.yaw);
  chase = chaseCraft(chase, PILOT.pos, f, 1.3, 0.42, PILOT.pos.clone().addScaledVector(f, 0.6), dt);
}
// first use: one line on the keys (or the thumbs)
const hintEl = document.createElement('div'); hintEl.id = 'pilotHint'; hintEl.setAttribute('role', 'status'); document.body.appendChild(hintEl);
let hintT = 0;
function pilotHint(ground) {
  const touch = document.body.classList.contains('touchy');
  hintEl.innerHTML = ground
    ? touch ? 'Left thumb to drive and turn' : '<kbd>W</kbd><kbd>S</kbd> drive · <kbd>A</kbd><kbd>D</kbd> turn · <kbd>Esc</kbd> park'
    : touch ? 'Left thumb: fly · Right thumb: turn, climb' : '<kbd>W</kbd><kbd>S</kbd> fly · <kbd>A</kbd><kbd>D</kbd> turn · <kbd>E</kbd><kbd>Q</kbd> up and down · <kbd>Esc</kbd> land';
  hintEl.classList.add('on'); clearTimeout(hintT); hintT = setTimeout(() => hintEl.classList.remove('on'), 5000);
}
addEventListener('keydown', (e) => { const c = KEYMAP[e.code]; if (!controllingCraft() || !c || e.metaKey || e.ctrlKey || e.altKey) return; e.preventDefault(); flyKeys.add(c); });
addEventListener('keyup', (e) => { const c = KEYMAP[e.code]; if (c) flyKeys.delete(c); });
addEventListener('blur', () => flyKeys.clear());
// the last pointer decides whether the thumb pad shows
addEventListener('pointerdown', (e) => document.body.classList.toggle('touchy', e.pointerType === 'touch'), true);
// the thumb pad: left flies (up = forward, sideways = slide), right turns (sideways) and climbs (up)
const padEl = document.createElement('div'); padEl.id = 'pad';
padEl.innerHTML = '<div class="thumb l" aria-hidden="true"><i></i></div><div class="thumb r" aria-hidden="true"><i></i></div>';
document.body.appendChild(padEl);
padEl.querySelectorAll('.thumb').forEach((z) => {
  const knob = z.firstChild, left = z.classList.contains('l'); let o = null;
  const set = (x, y) => { if (left) { padIn.mx = x; padIn.mz = -y; } else { padIn.yaw = x; padIn.up = -y; } knob.style.transform = `translate(${x * 40}px, ${y * 40}px)`; };
  z.addEventListener('pointerdown', (e) => { e.preventDefault(); z.setPointerCapture(e.pointerId); o = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
  z.addEventListener('pointermove', (e) => { if (!o || e.pointerId !== o.id) return; let x = (e.clientX - o.x) / 44, y = (e.clientY - o.y) / 44; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } set(x, y); });
  const end = (e) => { if (o && e.pointerId === o.id) { o = null; set(0, 0); } };
  z.addEventListener('pointerup', end); z.addEventListener('pointercancel', end);
});
const PILOT_API = { PILOT, take: takeControl, release: releaseControl, fwd: () => fwdOf(PILOT.yaw), get home() { return flyHome; } };
