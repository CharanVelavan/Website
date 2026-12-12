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
  return { mesh, links, phase: 0 };
}

const deskBotLinkPosition = V3(), deskBotLinkRotation = new THREE.Quaternion();
const deskBotLinkScale = V3(1, 1, 1), deskBotLinkMatrix = new THREE.Matrix4();
function stepDeskBotTracks(bot, left, right = left) {
  const distances = [left, right];
  bot.tracks.forEach((track, side) => {
    const { mesh, links } = track;
    const phase = track.phase = THREE.MathUtils.euclideanModulo(track.phase + distances[side] / (0.009 * bot.mount.scale.x), 1);
    for (let i = 0; i < links.length; i++) {
      const a = links[i], b = links[(i + 1) % links.length];
      deskBotLinkPosition.lerpVectors(a.position, b.position, phase);
      deskBotLinkRotation.slerpQuaternions(a.rotation, b.rotation, phase);
      mesh.setMatrixAt(i, deskBotLinkMatrix.compose(deskBotLinkPosition, deskBotLinkRotation, deskBotLinkScale));
    }
    mesh.instanceMatrix.needsUpdate = true;
  });
}

function startDeskBots(room) {
  // the lab uses the lite model for every bot (49 meshes, not 443); the case study loads the full one for its explode view
  const lite = deskBots.lite = deskBotLoader.loadAsync(deskBotFolder + 'deskbot-lite.glb').then(({ scene }) => deskBotBatch(scene));
  lite.then((model) => {
    deskBots.model = model;
    // the desk bot is smaller than the real one, so it sits in scale with the bench
    const mount = deskBotRig(model.clone(), 0.7);
    mount.name = 'deskbot-desk';
    mount.position.set(...deskBotSpot);
    const pan = mount.getObjectByName('db_neck_pan'), tilt = mount.getObjectByName('db_neck_tilt');
    deskBots.desk = {
      mount, pan, tilt, eyes: [mount.getObjectByName('db_eye_l'), mount.getObjectByName('db_eye_r')],
      clock: 0, blinkAt: THREE.MathUtils.randFloat(3, 6)
    };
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
      const tracks = ['db_track_l_links', 'db_track_r_links'].map((name) => deskBotTrack(mount.getObjectByName(name)));
      deskBots.roamers.push({ mount, tracks, target: new THREE.Vector2(x, z) });
      room.add(mount);
    }
  }).catch((error) => console.warn('DeskBot floor model', error));
}

const deskBotLook = V3();
function stepDeskBots(dt) {
  if (reduced || deskBotMotion.matches) return;
  const desk = deskBots.desk;
  if (desk) {
    desk.clock += dt;
    desk.pan.getWorldPosition(deskBotLook);
    deskBotLook.subVectors(camera.position, deskBotLook);
    // greet: for a moment after Enter the lab, every bot looks at you
    const close = deskBots.greet > 0 || deskBotLook.lengthSq() < 2.5 ** 2;
    const yaw = close ? Math.atan2(deskBotLook.x, deskBotLook.z) : Math.sin(desk.clock * 0.52) * 0.35;
    const pitch = close ? Math.atan2(deskBotLook.y, Math.hypot(deskBotLook.x, deskBotLook.z)) : Math.sin(desk.clock * 0.81) * 0.12;
    desk.pan.rotation.y += (THREE.MathUtils.clamp(yaw, -1.65, 1.65) - desk.pan.rotation.y) * damp(3, dt);
    desk.tilt.rotation.z += (THREE.MathUtils.clamp(pitch, -0.45, 0.55) - desk.tilt.rotation.z) * damp(3, dt);
    const age = desk.clock - desk.blinkAt;
    const blink = age >= 0 && age < 0.12 ? 1 - 0.92 * Math.sin(Math.PI * age / 0.12) : 1;
    for (const eye of desk.eyes) eye.scale.y = blink;
    if (age >= 0.12) desk.blinkAt = desk.clock + THREE.MathUtils.randFloat(3, 6);
  }
  const greet = deskBots.greet > 0;
  if (greet) deskBots.greet -= dt;
  for (const bot of deskBots.roamers) {
    if (groundDrive?.bot === bot) continue;
    bot.pan ||= bot.mount.getObjectByName('db_neck_pan');
    bot.mount.getWorldPosition(deskBotLook);
    const face = greet ? THREE.MathUtils.clamp(wrapA(Math.atan2(camera.position.x - deskBotLook.x, camera.position.z - deskBotLook.z) - bot.mount.rotation.y), -1.65, 1.65) : 0;
    if (bot.pan) bot.pan.rotation.y += (face - bot.pan.rotation.y) * damp(4, dt);
    if (greet) continue;
    const p = bot.mount.position, yaw = bot.mount.rotation.y;
    const dx = bot.target.x - p.x, dz = bot.target.y - p.z;
    const distance = Math.hypot(dx, dz);
    if (distance < 0.02) { deskBotTarget(bot); continue; }
    const turn = wrapA(Math.atan2(dx, dz) - yaw);
    bot.mount.rotation.y = wrapA(yaw + THREE.MathUtils.clamp(turn, -2.5 * dt, 2.5 * dt));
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
