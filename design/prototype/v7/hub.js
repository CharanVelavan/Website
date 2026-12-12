
// DeskBots at work. Four bots stand at their chores (design/blender/bots.py): the bake has their shadows, and here the
// lite model is drawn live at each spot, in its pose (lab.json bots), with its head and arms moving. Hover a bot (tap on a phone) and a card says what it is doing now. A tap on a roaming bot still drives it.
const HUB = window.__hub = { bots: [], card: null, at: null, pinned: 0, step: 0, stepT: 0 };
// what each bot is doing: a title and the steps it cycles through. arm(t) and head(t) give the swing in radians.
const CHORES = {
  bt1: { name: 'Fixing wires', steps: ['Tracing a loose lead', 'Re-seating it in socket 4', 'Testing the rail: 12 V, OK'],
    arm: (t) => [0, 0.12 * Math.sin(t * 7)], head: (t) => 0.18 * Math.sin(t * 0.6) },
  bt2: { name: 'Soldering', steps: ['Heating the iron to 340 °C', 'Soldering a header on the ESP32', 'Checking the joints'],
    arm: (t) => { const d = 0.1 * Math.max(0, Math.sin(t * 3)); return [d, d]; }, head: (t) => 0.12 * Math.sin(t * 0.4) },
  bt3: { name: 'Sorting parts', steps: ['Sorting resistors by value', 'Dropping 10 kΩ into bin 4', 'Counting what is left: 38'],
    arm: (t) => [0.3 * (1 - Math.cos(t * 2.1)), 0], head: (t) => 0.35 * Math.sin(t * 1.05) },
  bt4: { name: 'Coiling cables', steps: ['Coiling the USB-C leads', 'Tying lead 3 of 5', 'Hanging the coils up'],
    arm: (t) => [0.25 * Math.sin(t * 2.4), 0.25 * Math.sin(t * 2.4 + Math.PI)], head: (t) => 0.1 * Math.sin(t * 1.2) },
  roam: { name: 'On patrol', steps: ['Looking for dropped screws', 'Found one: M3 × 8', 'Back on patrol'], hint: 'Click it to drive' },
  desk: { name: 'Saying hi', steps: ['Watching you look around', 'Keeping an eye on the bench'] },
};
const hubRay = new THREE.Raycaster(), hubNdc = new THREE.Vector2(), hubC = V3(), hubS = new THREE.Sphere(), hubQ = new THREE.Quaternion(), hubZ = V3(0, 0, 1), hubY = V3(0, 1, 0);

function hubSetup() {
  if (HUB.card || !deskBots.model || !deskBots.desk) return;
  const D = THREE.MathUtils.DEG2RAD;
  for (const [id, { pos, scale, facing: [fx, , fz], head, arms }] of Object.entries(LABMETA.bots || {})) {
    if (!CHORES[id]) continue;
    const root = deskBotRig(deskBots.model.clone(), scale);
    root.name = 'deskbot-' + id;
    root.position.set(...pos);
    root.rotation.y = Math.atan2(fx, fz);
    // the bake's pose: the head turned about y, each arm lifted about its shoulder's z (Blender's -y)
    const part = (n, axis, a) => { const o = root.getObjectByName(n); if (!o) return null;
      o.quaternion.premultiply(hubQ.setFromAxisAngle(axis, a * D)); return { o, q: o.quaternion.clone() }; };
    HUB.bots.push({ id, root, head: part('db_neck_pan', hubY, head),
      arms: [part('db_arm_l', hubZ, arms[0]), part('db_arm_r', hubZ, arms[1])], phase: HUB.bots.length * 1.7 });
    deskBots.desk.mount.parent.add(root);
  }
  HUB.card = mkTag('', 'tag botcard');
  HUB.card.setAttribute('role', 'status');
}

// the bot under the pointer: a station bot, a roaming one or the desk one. Each is a sphere round the bot, a little
// larger on a phone, so a finger finds a bot a few pixels tall
function hubHit(e) {
  const list = [...HUB.bots.map((b) => [b.root, b.id]), ...deskBots.roamers.map((r) => [r.mount, 'roam']), [deskBots.desk?.mount, 'desk']];
  hubNdc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); hubRay.setFromCamera(hubNdc, camera);
  let best = null, bd = Infinity;
  for (const [obj, chore] of list) {
    if (!obj) continue;
    const s = obj.scale.x, c = obj.getWorldPosition(hubC); c.y += 0.12 * s;  // the lite bot is 0.25 m tall at scale 1
    hubS.set(c, (narrow() ? 0.2 : 0.14) * s);
    if (!hubRay.ray.intersectSphere(hubS, hubC)) continue;
    const d = hubC.distanceTo(hubRay.ray.origin);
    if (d < bd) { bd = d; best = { obj, chore }; }
  }
  return best;
}

function hubShow(hit) {
  if (!hit) { if (!HUB.pinned) HUB.at = null; return; }
  if (HUB.at?.obj !== hit.obj) { HUB.at = hit; HUB.step = 0; HUB.stepT = performance.now(); hubText(); }
}
function hubText() {
  const c = CHORES[HUB.at.chore];
  HUB.card.innerHTML = `<b>${c.name}</b> <i>${c.steps[HUB.step]}</i>${c.hint ? `<small>${c.hint}</small>` : ''}<span class="bar"><span style="animation-duration:2.4s"></span></span>`;
  HUB.card._w = 0; HUB.card._h = 0;
}
// pointer over the canvas (lab.js): returns true when it is over a bot
function hubHover(e) { const hit = hubHit(e); hubShow(hit); return !!hit; }
// a tap (lab.js, before the floor glide): pins the card for a few seconds; a roaming bot is left to drive.js
function hubTap(e) {
  const hit = hubHit(e);
  if (!hit || hit.chore === 'roam') return false;
  hit.pinnedOnly = true; HUB.at = null; hubShow(hit); HUB.pinned = 6;
  return true;
}

function hubFrame(dt, t, on) {
  hubSetup();
  if (!HUB.card) return;
  if (on && !reduced) for (const b of HUB.bots) {
    const c = CHORES[b.id], tt = t + b.phase, [l, r] = c.arm(tt);
    if (b.head) b.head.o.quaternion.copy(b.head.q).premultiply(hubQ.setFromAxisAngle(hubY, c.head(tt)));
    b.arms.forEach((a, k) => { if (a) a.o.quaternion.copy(a.q).premultiply(hubQ.setFromAxisAngle(hubZ, k ? r : l)); });
  }
  HUB.pinned = Math.max(0, HUB.pinned - dt);
  if (!HUB.pinned && HUB.at?.pinnedOnly) HUB.at = null;
  if (!on || !HUB.at || driving()) { tagOp(HUB.card, 0); return; }
  // real time, like the card's 2.4 s bar (frame time is clamped on a slow device)
  if (performance.now() - HUB.stepT > 2400) { HUB.stepT = performance.now(); HUB.step = (HUB.step + 1) % CHORES[HUB.at.chore].steps.length; hubText(); }
  // table bots are 0.7 of the real 0.25 m DeskBot, floor bots 1.1
  const p = HUB.at.obj.getWorldPosition(V3());
  place(HUB.card, p.add(V3(0, p.y > 0.5 ? 0.26 : 0.36, 0)), true);
}
