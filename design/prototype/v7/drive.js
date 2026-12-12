const deskDrive = { craft: 'deskbot', max: 0.5, turn: 2, margin: 0.2, height: 0.22, back: 0.7, rise: 0.42 };
const neDrive = { craft: 'nephele', max: 0.35, turn: 1.2, margin: 0.35, height: 1.56, back: 1.45, rise: 1.6 };
const driveRay = new THREE.Ray(), driveBox = new THREE.Box3(), driveHit = V3(), driveDelta = V3();
let groundDrive = null;
const driving = () => groundDrive !== null && !groundDrive.parking;
const controllingCraft = () => piloting() || driving();
const releaseCraft = () => driving() ? parkDrive() : releaseControl();

function splitNepheleBodies() {
  const { ne_static: body, ne2, ne3 } = labRoom.nodes;
  if (!body || !ne2 || !ne3) return;
  const geo = body.geometry, index = geo.index, position = geo.getAttribute('position');
  const divide = (ne2.position.x + ne3.position.x) / 2 - body.position.x;
  const indices = [[], []];
  // The bake joined both bodies into one mesh, with a gap between the robots on the X axis.
  for (let i = 0; i < (index ? index.count : position.count); i += 3) {
    const a = index ? index.getX(i) : i, b = index ? index.getX(i + 1) : i + 1, c = index ? index.getX(i + 2) : i + 2;
    indices[(position.getX(a) + position.getX(b) + position.getX(c)) / 3 > divide ? 0 : 1].push(a, b, c);
  }
  if (indices.some((part) => !part.length)) return;
  const otherBody = body.clone(false);
  body.parent.add(otherBody);
  [ne2, ne3].forEach((robot, i) => {
    const mesh = i === 0 ? body : otherBody;
    const part = new THREE.BufferGeometry();
    Object.entries(geo.attributes).forEach(([key, value]) => part.setAttribute(key, value));
    part.setIndex(indices[i]);
    mesh.geometry = part;
    robot.attach(mesh);
  });
}

function groundRobots() {
  const { ne2, ne3 } = labRoom.nodes;
  return [
    ...deskBots.roamers.map((bot) => ({ object: bot.mount, bot, spec: deskDrive })),
    ...[ne2, ne3].filter(Boolean).map((object) => ({ object, spec: neDrive }))
  ];
}

function pickDrive(hit) {
  if (groundDrive || hop || piloting()) return null;
  let distance = hit && hit.object.userData.id !== 'ne' ? hit.distance : Infinity, found = null;
  for (const target of groundRobots()) {
    // A roaming DeskBot advertises driving even on the tour. Nephele still opens its case there.
    if (!ENTER.on && !target.bot) continue;
    const { object, spec: { margin, height } } = target, p = object.getWorldPosition(V3());
    driveBox.min.set(p.x - margin, p.y, p.z - margin);
    driveBox.max.set(p.x + margin, p.y + (target.bot ? 0.26 * object.scale.x : height), p.z + margin);
    if (!walkRay.ray.intersectBox(driveBox, driveHit)) continue;
    const d = walkRay.ray.origin.distanceTo(driveHit);
    if (d < distance) { distance = d; found = target; }
  }
  if (!found) return null;
  const blocker = walkRay.intersectObjects([...labRoom.walls, ...labRoom.walkables.slice(1)], false)[0];
  return blocker && blocker.distance < distance ? null : found;
}

const driveShadow = new THREE.Mesh(blob.geometry, blob.material.clone());
driveShadow.visible = false; driveShadow.renderOrder = blob.renderOrder;
driveShadow.scale.setScalar(1.45); driveShadow.material.opacity = 0.55;

const terrainLink = document.createElement('a');
terrainLink.id = 'terrainLink';
terrainLink.className = 'pill';
terrainLink.href = '/drive';
terrainLink.target = '_blank';
terrainLink.rel = 'noopener';
terrainLink.textContent = 'Drive me in an entirely new terrain →';
terrainLink.hidden = true;
document.body.appendChild(terrainLink);

function takeDrive(target) {
  if (!ENTER.on) enterLab(null, true);
  ENTER_FLY.on = false;
  cc.zoomTo(1, false);
  const { object, bot, spec } = target, home = object.getWorldPosition(V3());
  const homeQ = object.getWorldQuaternion(new THREE.Quaternion());
  const facing = fwdOf(0).applyQuaternion(homeQ), yaw = Math.atan2(facing.x, facing.z);
  const floor = new THREE.Box3().setFromObject(labRoom.walkables[0]).expandByVector(V3(-spec.margin, 0, -spec.margin));
  const boxes = craftBoxes(spec.margin, spec.margin);
  const [min, max] = EXHIBITS.sa.box;
  boxes.push(new THREE.Box3(V3(...min), V3(...max)).expandByScalar(spec.margin));
  boxes.forEach((b) => { b.min.y = -1; b.max.y = 2; });
  const neck = bot && object.getObjectByName('db_neck_pan');
  groundDrive = { ...target, home, homeQ, yaw, homeYaw: yaw, floor, boxes, neck, neckYaw: neck?.rotation.y,
    moving: 0, pos: home.clone(), speed: 0, spin: 0, path: [home], chase: null, last: performance.now(), parking: false };
  if (!bot) labRoom.walkables[0].parent.add(driveShadow);
  closePanel();
  NAV.at = -1; NAV.hover = null; hoverId = null;
  flyKeys.clear(); Object.assign(padIn, { mx: 0, mz: 0, yaw: 0, up: 0 });
  document.body.classList.add('driving');
  craftButton('Park', spec.craft === 'deskbot' ? 'Park DeskBot' : 'Park Nephele');
  pilotHint(true);
}

function driveRoamerClear(x, z, bot) {
  const d = groundDrive;
  if (!d || d.bot === bot) return true;
  const gap = deskDrive.margin + d.spec.margin;
  const from = bot.mount.position;
  return [d.pos, d.home].every((p) => {
    const distance = Math.hypot(p.x - x, p.z - z);
    return distance >= gap || distance > Math.hypot(p.x - from.x, p.z - from.z);
  });
}

function driveClear(d, from, to, others) {
  const { min, max } = d.floor;
  if (to.x < min.x || to.x > max.x || to.z < min.z || to.z > max.z) return false;
  driveDelta.subVectors(to, from);
  const length = driveDelta.length();
  if (!length) return true;
  driveRay.set(from, driveDelta.divideScalar(length));
  for (const box of d.boxes) {
    if (!box.containsPoint(from) && driveRay.intersectBox(box, driveHit) && driveHit.distanceTo(from) <= length) return false;
    if (box.containsPoint(to)) return false;
  }
  for (const { pos, radius } of others) {
    const x = pos.x - from.x, z = pos.z - from.z;
    const t = THREE.MathUtils.clamp(x * driveDelta.x + z * driveDelta.z, 0, length);
    if (t > 0 && Math.hypot(x - t * driveDelta.x, z - t * driveDelta.z) < radius) return false;
  }
  return true;
}

function parkDrive() {
  const d = groundDrive;
  d.parking = true; d.speed = d.spin = 0;
  flyKeys.clear(); hintEl.classList.remove('on');
  terrainLink.hidden = true;
  document.body.classList.remove('driving');
  craftButton('Exit lab', 'Exit the lab');
  if (ENTER.on) goView(viewNear(camera.position, true));
}

function driveStep(d, dt, others) {
  const clamp = THREE.MathUtils.clamp;
  const key = (k) => Number(flyKeys.has(k));
  const throttle = clamp(key('f') - key('b') + padIn.mz, -1, 1);
  const steer = clamp(key('l') - key('r') - padIn.mx, -1, 1);
  const { max, turn } = d.spec;
  d.speed = throttle ? d.speed + clamp(throttle * max - d.speed, -max * 3 * dt, max * 3 * dt) : d.speed * Math.exp(-5 * dt);
  d.spin += (steer * turn - d.spin) * damp(10, dt);
  d.yaw = wrapA(d.yaw + d.spin * dt);
  const distance = d.speed * dt, next = d.pos.clone().addScaledVector(fwdOf(d.yaw), distance);
  if (Math.abs(distance) < 1e-6 || !driveClear(d, d.pos, next, others)) { d.speed = 0; return 0; }
  const path = d.path;
  // Keep the shortest clear part of the trail back to the previous waypoint.
  if (path.length > 1 && driveClear(d, path.at(-2), next, others)) path[path.length - 1] = next;
  else path.push(next);
  d.pos.copy(next);
  return distance;
}

function driveParkStep(d, dt, others) {
  const path = d.path;
  if (d.pos.distanceToSquared(path.at(-1)) < 1e-10 && path.length > 1) path.pop();
  const home = driveClear(d, d.pos, d.home, others);
  if (home) path.length = 1;
  const goal = path.at(-1), delta = goal.clone().sub(d.pos), length = delta.length();
  if (!length) {
    d.spin = THREE.MathUtils.clamp(wrapA(d.homeYaw - d.yaw) / dt, -3, 3);
    d.yaw = wrapA(d.yaw + d.spin * dt);
    return 0;
  }
  const move = Math.min(length, 1.25 * dt), next = d.pos.clone().addScaledVector(delta, move / length);
  if (!driveClear(d, d.pos, next, others)) return 0;
  const yaw = Math.atan2(delta.x, delta.z);
  const turn = wrapA((home && length < 0.12 ? d.homeYaw : yaw) - d.yaw);
  d.spin = THREE.MathUtils.clamp(turn / dt, -3, 3);
  d.yaw = wrapA(d.yaw + d.spin * dt);
  d.pos.copy(move === length ? goal : next);
  return move;
}

function driveFrame() {
  const d = groundDrive;
  if (!d) return;
  const now = performance.now(), dt = Math.min(0.5, (now - d.last) / 1000); d.last = now;
  const others = groundRobots().filter(({ object }) => object !== d.object).map(({ object, spec }) => ({
    pos: object.getWorldPosition(V3()), radius: d.spec.margin + spec.margin
  }));
  let travel = 0, rotation = 0;
  for (let left = dt; left > 1e-5; left -= 1 / 60) {
    const step = Math.min(left, 1 / 60), yaw = d.yaw;
    travel += d.parking ? driveParkStep(d, step, others) : driveStep(d, step, others);
    rotation += wrapA(d.yaw - yaw);
  }
  const parked = d.parking && d.pos.distanceToSquared(d.home) < 1e-10 && Math.abs(wrapA(d.yaw - d.homeYaw)) < 1e-3;
  const yaw = parked ? d.homeYaw : d.yaw, f = fwdOf(yaw);
  flyPose(d.object, parked ? d.home : d.pos, new THREE.Quaternion().setFromAxisAngle(UP, yaw - d.homeYaw).multiply(d.homeQ));
  if (d.bot) {
    if (!d.parking && terrainLink.hidden && Math.abs(travel) + Math.abs(rotation) > 1e-5) {
      d.moving += dt;
      if (d.moving >= 2) {
        hintEl.classList.remove('on');
        terrainLink.hidden = false;
      }
    }
    const turn = rotation * 0.052;
    if (Math.abs(travel) + Math.abs(turn) > 1e-6) stepDeskBotTracks(d.bot, travel - turn, travel + turn);
    const target = d.neckYaw + 0.2 * d.spin / d.spec.turn;
    if (d.neck) d.neck.rotation.y = parked ? d.neckYaw : THREE.MathUtils.lerp(d.neck.rotation.y, target, damp(8, dt));
    if (parked) d.bot.target.set(d.home.x, d.home.z);
  } else {
    driveShadow.visible = !parked;
    driveShadow.position.set(d.pos.x, 0.01, d.pos.z);
  }
  if (parked) groundDrive = null;
  else if (!d.parking) {
    const aim = d.pos.clone().addScaledVector(f, d.spec.margin * 0.5).add(V3(0, d.spec.height * 0.45, 0));
    d.chase = chaseCraft(d.chase, d.pos, f, d.spec.back, d.spec.rise, aim, dt);
  }
}

const DRIVE_API = {
  get craft() { return driving() ? groundDrive.spec.craft : null; },
  get object() { return groundDrive?.object; },
  get home() { return groundDrive?.home; },
  get margin() { return groundDrive?.spec.margin; },
  get yaw() { return groundDrive?.yaw; }
};
