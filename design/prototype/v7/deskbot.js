const deskBotTurn = -Math.PI / 2;
const deskBotFolder = 'models/deskbot/';
const deskBotLoader = new GLTFLoader().setDRACOLoader(dracoLoader);
const deskBots = { desk: null, roamers: [] };
const deskBotMotion = matchMedia('(prefers-reduced-motion: reduce)');
const deskBotBounds = { left: -2.8, right: 2.8, back: -2, front: 2.2 };
const deskBotRay = new THREE.Ray();
const deskBotHit = V3();
const deskBotPathLength = (box) => deskBotRay.intersectBox(box, deskBotHit)
  ? deskBotRay.origin.distanceToSquared(deskBotHit) : Infinity;
let deskBotModel, deskBotBlocks;

function loadDeskBot() {
  return deskBotModel ??= deskBotLoader.loadAsync(deskBotFolder + 'deskbot.glb')
    .then((gltf) => gltf.scene)
    .catch((error) => { deskBotModel = null; throw error; });
}

const { mergeGeometries: deskBotMergeGeo } = await import('three/addons/utils/BufferGeometryUtils.js');
// the parts the lab moves (head, eyes, arms) keep their own nodes; the instanced track links are left alone
const deskBotMovers = new Set(['db_neck_pan', 'db_neck_tilt', 'db_eye_l', 'db_eye_r', 'db_arm_l', 'db_arm_r']);
// the lite bot's materials differ only in colour, so each part (the body, and each part the lab moves) becomes one
// mesh with vertex colours: 49 draws a bot become about 9, and every lab bot clones this
// most lite meshes carry no normals, so they are drawn flat (as GLTFLoader draws them)
const deskBotPaint = [false, true].map((flatShading) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.1, flatShading }));
function deskBotBatch(model) {
  model.updateMatrixWorld(true);
  const groups = new Map(), rel = new THREE.Matrix4();
  model.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.children.length || deskBotMovers.has(o.name) || Array.isArray(o.material)) return;
    let a = o.parent; while (a !== model && !deskBotMovers.has(a.name)) a = a.parent;
    const key = [a.uuid, Object.keys(o.geometry.attributes).sort().join(), !!o.geometry.index].join('|');
    if (!groups.has(key)) groups.set(key, { a, list: [] });
    groups.get(key).list.push(o);
  });
  for (const { a, list } of groups.values()) {
    const inv = a.matrixWorld.clone().invert();
    const geo = deskBotMergeGeo(list.map((o) => {
      const g = o.geometry.clone().applyMatrix4(rel.multiplyMatrices(inv, o.matrixWorld)), c = o.material.color, n = g.attributes.position.count;
      const rgb = new Float32Array(n * 3); for (let k = 0; k < rgb.length; k += 3) c.toArray(rgb, k);
      g.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
      return g;
    }));
    if (!geo) continue;
    const mesh = new THREE.Mesh(geo, deskBotPaint[geo.attributes.normal ? 0 : 1]);
    mesh.castShadow = list[0].castShadow; mesh.receiveShadow = list[0].receiveShadow;
    a.add(mesh); list.forEach((o) => o.removeFromParent());
  }
  return model;
}

function deskBotRig(model, scale = 1) {
  const mount = new THREE.Group();
  model.rotation.y = deskBotTurn;
  model.updateMatrixWorld(true);
  model.position.y = -new THREE.Box3().setFromObject(model).min.y;
  mount.scale.setScalar(scale);
  mount.add(model);
  return mount;
}

// The GLB already has the viewer's pivots in metres. Its CAD axes X/Y/Z map
// to local X/-Z/Y. Keep the viewer's angles relative to each joint's rest pose.
function deskBotJoints(mount, tracks = false) {
  const part = name => mount.getObjectByName('db_' + name);
  return {
    mount, scale: mount.scale.x, pan: part('neck_pan'), tilt: part('neck_tilt'),
    left: part('arm_l'), right: part('arm_r'), eyeL: part('eye_l'), eyeR: part('eye_r'),
    tracks: tracks ? [deskBotTrack(part('track_l_links')), deskBotTrack(part('track_r_links'))] : null,
    angle: 0
  };
}
function poseDeskBot(bot, t, yaw, pitch, gaze, lift, blend = 1) {
  const { clamp, lerp } = THREE.MathUtils;
  bot.pan.rotation.y = lerp(bot.pan.rotation.y, clamp(yaw, -Math.PI / 2, Math.PI / 2), blend);
  bot.tilt.rotation.z = lerp(bot.tilt.rotation.z, clamp(pitch, -0.349, 0.349), blend);
  // The eyes roll about the viewing axis. Keep both lenses rigid.
  const roll = clamp(gaze * 0.17, -0.17, 0.17);
  bot.eyeL.rotation.x = roll + 0.08 * Math.sin(t * 0.9);
  bot.eyeR.rotation.x = roll + 0.08 * Math.sin(t * 0.9 + 1);
  // Stay within the viewer's shoulder range even when the head looks away.
  bot.left.rotation.z = lerp(bot.left.rotation.z, 0.08 * lift, blend);
  bot.right.rotation.z = lerp(bot.right.rotation.z, 0.46 * lift, blend);
}

// The hero and Meet use the same slow orbit and a scroll-driven look and nod.
// Rotate the parent, leaving the imported model's forward axis intact.
// aim (the hero only) hands the pose over to the cursor: k is how much, 0 to 1.
function presentDeskBot(bot, t, progress, x, y, aim) {
  if (reduced || deskBotMotion.matches) return;
  const { lerp, clamp } = THREE.MathUtils;
  const turn = progress * 1.25, k = aim ? aim.k : 0;
  const orbit = -0.48 + 0.4 * Math.sin(t * 0.25);
  let yaw = 0.5 * Math.sin(t * 0.5) + x * 0.32 - turn * 0.6;
  let pitch = 0.14 - 0.1 * Math.sin(t * 0.33) - y * 0.11 - 0.2 * Math.sin(progress * Math.PI);
  let gaze = x - progress, lift = 0.54 - 0.4 * Math.sin(t * 0.7), spin = turn;
  if (k) {
    // the body turns part of the way on its tracks, and the head does the rest
    spin += (aim.body - orbit) * k;
    yaw = lerp(yaw, aim.yaw - aim.body, k);
    pitch = lerp(pitch, aim.pitch, k);
    gaze = lerp(gaze, clamp(aim.yaw, -1, 1), k);
    // with the cursor on him, he waves
    lift = lerp(lift, 0.3 + aim.near * (0.45 + 0.25 * Math.sin(t * 7)), k);
  }
  bot.mount.rotation.y = orbit + spin;
  poseDeskBot(bot, t, yaw, pitch, gaze, lift);
  if (bot.angle !== spin) {
    const delta = (spin - bot.angle) * 0.085;
    stepDeskBotTracks(bot, -delta, delta);
    bot.angle = spin;
  }
}

function deskBotFree(x, z, self) {
  const { left, right, back, front } = deskBotBounds;
  if (x < left || x > right || z < back || z > front) return false;
  if (!driveRoamerClear(x, z, self)) return false;
  for (const box of deskBotBlocks) {
    if (x >= box.min.x && x <= box.max.x && z >= box.min.z && z <= box.max.z) return false;
  }
  for (const bot of deskBots.roamers) {
    if (bot === self) continue;
    const p = bot.mount.position;
    if ((p.x - x) ** 2 + (p.z - z) ** 2 < 0.35 ** 2) return false;
  }
  return true;
}

function deskBotTarget(bot) {
  const { left, right, back, front } = deskBotBounds;
  const p = bot.mount.position;
  deskBotRay.origin.set(p.x, 0, p.z);
  for (let i = 0; i < 16; i++) {
    const x = THREE.MathUtils.randFloat(left, right), z = THREE.MathUtils.randFloat(back, front);
    const dx = x - p.x, dz = z - p.z, distance = Math.hypot(dx, dz);
    if (distance < 0.45 || !deskBotFree(x, z, bot)) continue;
    deskBotRay.direction.set(dx / distance, 0, dz / distance);
    let clear = true;
    for (const box of deskBotBlocks) {
      if (deskBotPathLength(box) < distance ** 2) { clear = false; break; }
    }
    if (!clear) continue;
    bot.target.set(x, z);
    return;
  }
}

function deskBotTrack(mesh) {
  const matrix = new THREE.Matrix4();
  const scale = V3();
  const links = Array.from({ length: mesh.count }, (_, i) => {
    const position = V3(), rotation = new THREE.Quaternion();
    mesh.getMatrixAt(i, matrix);
    matrix.decompose(position, rotation, scale);
    return { position, rotation };
  });
  const center = new THREE.Box3().setFromPoints(links.map((link) => link.position)).getCenter(V3());
  links.sort((a, b) => Math.atan2(a.position.y - center.y, a.position.x - center.x)
    - Math.atan2(b.position.y - center.y, b.position.x - center.x));
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  // With ascending polar angles the lower run goes toward +X. Reverse
  // it so links touching the floor travel backwards when the bot advances.
  links.reverse();
  const pitch = links[0].position.distanceTo(links[1].position);
  return { mesh, links, pitch, phase: 0 };
}

const deskBotLinkPosition = V3(), deskBotLinkRotation = new THREE.Quaternion();
const deskBotLinkScale = V3(1, 1, 1), deskBotLinkMatrix = new THREE.Matrix4();
function stepDeskBotTracks(bot, left, right = left) {
  bot.tracks.forEach((track, side) => {
    const { mesh, links, pitch } = track;
    const phase = track.phase = THREE.MathUtils.euclideanModulo(track.phase + (side ? right : left) / (pitch * bot.scale), 1);
    for (let i = 0; i < links.length; i++) {
      const a = links[i], b = links[(i + 1) % links.length];
      deskBotLinkPosition.lerpVectors(a.position, b.position, phase);
      deskBotLinkRotation.slerpQuaternions(a.rotation, b.rotation, phase);
      mesh.setMatrixAt(i, deskBotLinkMatrix.compose(deskBotLinkPosition, deskBotLinkRotation, deskBotLinkScale));
    }
    mesh.instanceMatrix.needsUpdate = true;
  });
}

// Fetch one batched, articulated model alongside the room. All small views
// share geometry and materials. Only the exploded case loads the full assembly.
deskBots.lite = deskBotLoader.loadAsync(deskBotFolder + 'deskbot-lite.glb')
  .then(({ scene }) => (deskBots.model = deskBotBatch(scene)));
deskBots.lite.catch(error => console.warn('DeskBot model', error));
function startDeskBots(room) {
  const lite = deskBots.lite;
  lite.then((model) => {
    deskBots.model = model;
    // the desk bot is smaller than the real one, so it sits in scale with the bench
    const mount = deskBotRig(model.clone(), 0.7);
    mount.name = 'deskbot-desk';
    mount.position.set(...deskBotSpot);
    deskBots.desk = deskBotJoints(mount);
    room.add(mount);
  }).catch((error) => console.warn('DeskBot model', error));

  lite.then((model) => {
    deskBotBlocks = [...labRoom.walls, ...labRoom.walkables.slice(1)].map((mesh) => {
      const box = new THREE.Box3().setFromObject(mesh).expandByScalar(0.2);
      box.min.y = -1;
      box.max.y = 1;
      return box;
    });
    for (const { box: [min, max] } of Object.values(EXHIBITS)) {
      if (min[1] < 0.2) deskBotBlocks.push(new THREE.Box3(V3(...min), V3(...max)).expandByScalar(0.12));
    }
    // the bots at work on the floor (lab.json bots, baked) block the roaming ones too
    for (const { pos } of Object.values(LABMETA.bots || {})) if (pos[1] < 0.2) deskBotBlocks.push(new THREE.Box3().setFromCenterAndSize(V3(...pos), V3(0.6, 2, 0.6)));
    plinthOf('p10').holder.add(deskBotRig(model.clone(), 1.5));
    const shadowMaterial = blob.material.clone();
    shadowMaterial.opacity = 0.55;
    const starts = [[-1.55, 0.35], [1.15, -0.85], [0.25, 1.65], [-1.8, -1.05]];
    for (const [x, z] of starts.slice(0, narrow() ? 1 : 4)) {
      const mount = deskBotRig(model.clone(), 1.1);
      mount.name = 'deskbot-roamer';
      mount.position.set(x, 0, z);
      const shadow = new THREE.Mesh(blob.geometry, shadowMaterial);
      shadow.position.y = 0.012;
      shadow.scale.setScalar(1.03);
      mount.add(shadow);
      deskBots.roamers.push({ ...deskBotJoints(mount, true), target: new THREE.Vector2(x, z) });
      room.add(mount);
    }
  }).catch((error) => console.warn('DeskBot floor model', error));
}

const deskBotLook = V3();
function stepDeskBots(dt, t, sp) {
  if (reduced || deskBotMotion.matches) return;
  const desk = deskBots.desk;
  if (desk) {
    desk.pan.getWorldPosition(deskBotLook);
    deskBotLook.subVectors(camera.position, deskBotLook);
    // greet: for a moment after Enter the lab, every bot looks at you
    const close = deskBots.greet > 0 || deskBotLook.lengthSq() < 2.5 ** 2;
    const yaw = close ? Math.atan2(deskBotLook.x, deskBotLook.z) : Math.sin(t * 0.5 + sp) * 0.55;
    const pitch = close ? Math.atan2(deskBotLook.y, Math.hypot(deskBotLook.x, deskBotLook.z)) : 0.12 * Math.sin(t * 0.33 + sp);
    poseDeskBot(desk, t, yaw, pitch, yaw, close ? 0.75 - 0.2 * Math.sin(t * 2) : 0.25, damp(6, dt));
  }
  const greet = deskBots.greet > 0;
  if (greet) deskBots.greet -= dt;
  for (const bot of deskBots.roamers) {
    if (groundDrive?.bot === bot) continue;
    bot.mount.getWorldPosition(deskBotLook);
    const face = greet ? THREE.MathUtils.clamp(wrapA(Math.atan2(camera.position.x - deskBotLook.x, camera.position.z - deskBotLook.z) - bot.mount.rotation.y), -1.65, 1.65) : 0;
    poseDeskBot(bot, t, face + 0.22 * Math.sin(sp), greet ? 0.31 : 0.1 * Math.sin(sp * 2), face, greet ? 0.9 : 0.12, damp(6, dt));
    if (greet) continue;
    const p = bot.mount.position, yaw = bot.mount.rotation.y;
    const dx = bot.target.x - p.x, dz = bot.target.y - p.z;
    const distance = Math.hypot(dx, dz);
    if (distance < 0.02) { deskBotTarget(bot); continue; }
    const turn = wrapA(Math.atan2(dx, dz) - yaw);
    const delta = THREE.MathUtils.clamp(turn, -2.5 * dt, 2.5 * dt);
    bot.mount.rotation.y = wrapA(yaw + delta);
    if (Math.abs(delta) > 0.001) stepDeskBotTracks(bot, -delta * 0.085 * bot.scale, delta * 0.085 * bot.scale);
    if (Math.abs(turn) > 0.06) continue;
    const step = Math.min(distance, 0.25 * dt);
    const x = p.x + dx / distance * step, z = p.z + dz / distance * step;
    if (!deskBotFree(x, z, bot)) { deskBotTarget(bot); continue; }
    p.set(x, p.y, z);
    stepDeskBotTracks(bot, step);
  }
}

const deskBotCenter = STUDIO.clone().add(V3(0, 0.14, 0));
const deskBotKeys = [V3(0.45, 0.29, 0.72), V3(0.4, 0.25, 0.67), V3(0.78, 0.52, 1.1)]
  .map((offset) => ({ pos: deskBotCenter.clone().add(offset), look: deskBotCenter }));
let deskBotCatalog;

function deskBotParts(model, catalog) {
  model.updateWorldMatrix(true, true);
  const bounds = new THREE.Box3();
  const center = bounds.setFromObject(model).getCenter(V3());
  return catalog.flatMap(({ node }) => {
    const part = model.getObjectByName(node);
    if (!part) return [];
    const origin = part.position.clone();
    const direction = bounds.setFromObject(part).getCenter(V3()).sub(center).normalize();
    direction.multiplyScalar(0.14);
    const offset = part.parent.worldToLocal(center.clone().add(direction))
      .sub(part.parent.worldToLocal(center.clone()));
    return [{ part, origin, offset }];
  });
}

function syncDeskBotExplode() {
  const bay = BAYS.p10;
  for (const button of document.querySelectorAll('#rbody [data-deskbot-explode], #ptrack [data-deskbot-explode]')) {
    button.disabled = !bay.parts?.length;
    button.setAttribute('aria-pressed', String(bay.exploded));
  }
}

BAYS.p10 = {
  objs: [], exploded: false,
  build() {
    this.group = new THREE.Group();
    this.group.position.copy(STUDIO);
    this.objs.push(this.group);
  },
  enter() {
    const visit = Symbol();
    this.visit = visit;
    loadDeskBot().then((model) => {
      if (this.visit !== visit) return;
      this.model = deskBotRig(model.clone());
      this.group.add(this.model);
    }).catch((error) => console.warn('DeskBot case model', error));

    deskBotCatalog ??= fetch('models/deskbot/deskbot-parts.json').then((response) => {
      if (!response.ok) throw new Error(response.status);
      return response.json();
    }).catch((error) => { deskBotCatalog = null; throw error; });

    Promise.all([loadDeskBot(), deskBotCatalog]).then(([, catalog]) => {
      if (this.visit !== visit || !this.model) return;
      this.parts = deskBotParts(this.model, catalog);
      syncDeskBotExplode();
    }).catch((error) => console.warn('DeskBot parts', error));
  },
  leave() {
    this.visit = null;
    this.exploded = false;
    this.parts = null;
    if (!this.model) return;
    this.model.removeFromParent();
    this.model.traverse((node) => { if (node.isInstancedMesh) node.dispose(); });
    this.model = null;
  },
  key(i) { return deskBotKeys[Math.min(i, 2)]; },
  update() {},
  overlay() {}
};

document.addEventListener('click', (event) => {
  if (route !== 'p10' || !event.target.closest('[data-deskbot-explode]')) return;
  const bay = BAYS.p10;
  if (!bay.parts?.length) return;
  bay.exploded = !bay.exploded;
  for (const { part, origin, offset } of bay.parts) {
    part.position.copy(origin).addScaledVector(offset, Number(bay.exploded));
  }
  syncDeskBotExplode();
});
