
// DeskBots at work. Four bots are baked into the room at their chores (design/blender/bots.py); their heads and arms
// move here. Hover a bot (tap on a phone) and a card says what it is doing now. A tap on a roaming bot still drives it.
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
const hubRay = new THREE.Raycaster(), hubNdc = new THREE.Vector2(), hubQ = new THREE.Quaternion(), hubZ = V3(0, 0, 1), hubY = V3(0, 1, 0);

function hubSetup() {
  if (HUB.card || !labRoom.ready) return;
  for (const id of Object.keys(CHORES)) {
    const root = labRoom.nodes[id];
    if (!root) continue;
    const part = (n) => { const o = labRoom.nodes[id + '_' + n]; return o && { o, q: o.quaternion.clone() }; };
    HUB.bots.push({ id, root, head: part('head'), arms: [part('arm_l'), part('arm_r')], phase: HUB.bots.length * 1.7 });
  }
  HUB.card = mkTag('', 'tag botcard');
  HUB.card.setAttribute('role', 'status');
}

// the bot under the pointer: a station bot, a roaming one or the desk one
function hubHit(e) {
  const list = [...HUB.bots.map((b) => b.root), ...deskBots.roamers.map((r) => r.mount), deskBots.desk?.mount].filter(Boolean);
  if (!list.length) return null;
  hubNdc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); hubRay.setFromCamera(hubNdc, camera);
  let o = hubRay.intersectObjects(list, true)[0]?.object;
  while (o && !list.includes(o)) o = o.parent;
  if (!o) return null;
  const station = HUB.bots.find((b) => b.root === o);
  return { obj: o, chore: station ? station.id : o === deskBots.desk?.mount ? 'desk' : 'roam' };
}

function hubShow(hit) {
  if (!hit) { if (!HUB.pinned) HUB.at = null; return; }
  if (HUB.at?.obj !== hit.obj) { HUB.at = hit; HUB.step = 0; HUB.stepT = 0; hubText(); }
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
  if (!reduced) for (const b of HUB.bots) {
    const c = CHORES[b.id], tt = t + b.phase, [l, r] = c.arm(tt);
    if (b.head) b.head.o.quaternion.copy(b.head.q).multiply(hubQ.setFromAxisAngle(hubY, c.head(tt)));
    // a turn about the shoulder's z lifts the arm (bots.py turns it about Blender's y, which is three's -z)
    b.arms.forEach((a, k) => { if (a) a.o.quaternion.copy(a.q).multiply(hubQ.setFromAxisAngle(hubZ, k ? r : l)); });
  }
  HUB.pinned = Math.max(0, HUB.pinned - dt);
  if (!HUB.pinned && HUB.at?.pinnedOnly) HUB.at = null;
  if (!on || !HUB.at || driving()) { tagOp(HUB.card, 0); return; }
  HUB.stepT += dt;
  if (HUB.stepT > 2.4) { HUB.stepT = 0; HUB.step = (HUB.step + 1) % CHORES[HUB.at.chore].steps.length; hubText(); }
  // table bots are 0.7 of the real 0.25 m DeskBot, floor bots 1.1
  const p = HUB.at.obj.getWorldPosition(V3());
  place(HUB.card, p.add(V3(0, p.y > 0.5 ? 0.26 : 0.36, 0)), true);
}
