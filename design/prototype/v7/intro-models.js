// The exploded view shares the room's baked atlases and the DeskBot lite model.
const introModels = [
  { id: 'ba', node: 'ba_drone', x: 0.19, y: 0.22, z: 1.15, size: 1.2, pitch: 0.37, yaw: -0.35 },
  { id: 'de', node: 'de_static', cut: [-0.035, 0.006, -0.075, 0.16, 0.13, 0.075], x: 0.80, y: 0.23, z: -0.75, size: 1, pitch: 0.2, yaw: -0.28 },
  { id: 'or', node: 'or_static', cut: [-0.078, -0.002, -0.028, 0.147, 0.27, 0.136], x: 0.17, y: 0.68, z: -0.35, size: 1, pitch: 0.38, yaw: 0.32 },
  { id: 'p10', x: 0.82, y: 0.67, z: 0.6, size: 1.06, pitch: 0.25, yaw: 0.08 },
  { id: 'thz', node: 'tz_holder_mesh', x: 0.62, y: 0.86, z: -1.1, size: 0.68, pitch: 0.22, yaw: 0.3 }
];
const introFadeMats = new Map();
const introModelPoint = V3();
let introModelsStarted = false, introTouchModel = null, introBotAdded = false;

function introCutMesh(source, model, cut) {
  // Blender joins each bay's static parts into one mesh (or_static: the B210, PC and monitor; de_static: the board,
  // its easel and the bench). Keep the triangles inside the box, in the bay's local coordinates (projects.py).
  const region = new THREE.Box3(V3(cut[0], cut[1], cut[2]), V3(cut[3], cut[4], cut[5]));
  const transform = source.parent.matrixWorld.clone().invert().multiply(source.matrixWorld);
  const { attributes, index } = source.geometry;
  if (!index) return false;
  const geometry = new THREE.BufferGeometry();
  const points = Array.from({ length: 3 }, () => V3()), indices = [], bounds = new THREE.Box3();
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2);
    [a, b, c].forEach((vertex, j) => points[j].fromBufferAttribute(attributes.position, vertex));
    if (!points.every((point) => region.containsPoint(introModelPoint.copy(point).applyMatrix4(transform)))) continue;
    indices.push(a, b, c);
    points.forEach((point) => bounds.expandByPoint(point));
  }
  if (!indices.length) return false;
  Object.entries(attributes).forEach(([name, attr]) => geometry.setAttribute(name, attr));
  geometry.setIndex(indices);
  geometry.boundingBox = bounds;
  geometry.boundingSphere = bounds.getBoundingSphere(new THREE.Sphere());
  model.geometry = geometry;
  return true;
}

function addIntroModel(spec, source) {
  if (!source) return;
  const model = source.clone(), pivot = new THREE.Group();
  source.updateWorldMatrix(true, true);
  source.matrixWorld.decompose(model.position, model.quaternion, model.scale);
  if (spec.cut && !introCutMesh(source, model, spec.cut)) return;
  const bounds = new THREE.Box3().setFromObject(model), center = bounds.getCenter(V3()), size = bounds.getSize(V3());
  const parts = [];
  model.traverse((mesh) => {
    if (!mesh.isMesh) return;
    parts.push({ mesh, material: mesh.material });
    mesh.castShadow = mesh.receiveShadow = false;
  });
  model.position.sub(center);
  pivot.name = spec.id;
  pivot.add(model);
  pivot.visible = false;
  pivot.userData = {
    spec, source, center: source.worldToLocal(center), size: Math.max(size.x, size.y, size.z), parts,
    originalRotation: model.quaternion.clone().invert(), rest: V3(), pixels: 0, alpha: -1,
    rotation: new THREE.Quaternion().setFromEuler(new THREE.Euler(spec.pitch, spec.yaw, 0))
  };
  if (spec.id === 'p10') pivot.userData.bot = deskBotJoints(model, true);
  introScene.add(pivot);
  INTRO.loaded = pivot.userData.loaded = performance.now() + INTRO.objects.length * 75;
  INTRO.objects.push(pivot); landOutline(spec.id, INTRO.loaded);
  introLayoutDirty = true;
}

// the traced outline (intro-outlines.html) that stands where an object will be: it fades as the object fades in over it
function landOutline(id, at = performance.now()) {
  const outline = introEl.querySelector(`[data-outline="${id}"]`);
  if (!outline) return;
  outline.style.transitionDelay = Math.max(0, at - performance.now()) + 150 + 'ms';
  outline.classList.add('landed');
}
deskBots.lite.catch(() => landOutline('p10'));

function loadIntroModels() {
  if (!introBotAdded && deskBots.model) {
    addIntroModel(introModels.find(spec => spec.id === 'p10'), deskBotRig(deskBots.model.clone()));
    introBotAdded = true;
  }
  if (introModelsStarted || !labRoom.ready) return;
  introModelsStarted = true;
  for (const spec of introModels) {
    if (!spec.node) continue;
    addIntroModel(spec, labRoom.nodes[spec.node]);
    if (!INTRO.objects.some((o) => o.name === spec.id)) landOutline(spec.id); // not in the model: don't leave its outline behind
  }
}

function introFadeMaterial(material, alpha) {
  let fade = introFadeMats.get(material);
  if (!fade) {
    fade = material.clone();
    fade.transparent = true;
    fade.forceSinglePass = true;
    fade.onBeforeCompile = material.onBeforeCompile;
    fade.customProgramCacheKey = material.customProgramCacheKey;
    introFadeMats.set(material, fade);
  }
  fade.opacity = material.opacity * alpha;
  if (fade.color) fade.color.copy(material.color);
  if (material.map) fade.map = material.map; // the theme's
  return fade;
}

// drift: 0 at rest, 1 gone; each object floats a little and drifts up and outward as the page leaves
function poseIntroModel(model, drift, enter, t) {
  const alpha = enter * (1 - smoothstep(drift, 0.3, 1));
  model.visible = alpha > 0.005;
  if (!model.visible) return;
  const d = model.userData, { spec } = d;
  if (alpha !== d.alpha || (alpha < 1 && (revealing || document.documentElement.classList.contains('theming')))) {
    d.alpha = alpha;
    for (const part of d.parts) part.mesh.material = alpha === 1 ? part.material :
      Array.isArray(part.material) ? part.material.map((m) => introFadeMaterial(m, alpha)) : introFadeMaterial(part.material, alpha);
  }
  model.position.copy(d.rest);
  model.quaternion.copy(d.rotation);
  model.scale.setScalar(d.pixels);
  if (reduced) return;
  // it appears exactly where its outline was, so the floating (and DeskBot's own clock) starts from rest once it has landed
  const age = Math.max(0, performance.now() - d.loaded);
  if (d.bot) presentDeskBot(d.bot, 1 + age / 1000, INTRO.q, introPtr.x, introPtr.y);
  const i = introModels.indexOf(spec);
  model.position.y += Math.sin(t * 1.1 + i * 1.7) * 0.06 * smoothstep(age, 500, 2500) + (0.5 - spec.y) * drift * 9;
  model.position.x += drift * 7 * Math.sign(spec.x - 0.5);
  model.rotateY(drift * 0.9 * (i % 2 ? 1 : -1));
}

const introModelButtons = Object.fromEntries([...introEl.querySelectorAll('[data-intro-model]')]
  .map((button) => [button.dataset.introModel, button]));
for (const [id, button] of Object.entries(introModelButtons)) {
  button.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') button.dataset.tip = 'true'; });
  button.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') delete button.dataset.tip; });
  button.addEventListener('click', (e) => {
    if (e.pointerType === 'touch' && introTouchModel !== button) {
      if (introTouchModel) delete introTouchModel.dataset.tip;
      introTouchModel = button;
      button.dataset.tip = 'true';
    } else openProject(id === 'thz' ? 'tz' : id, button);
  });
}
addEventListener('pointerdown', (e) => {
  if (introTouchModel && !introTouchModel.contains(e.target)) {
    delete introTouchModel.dataset.tip;
    introTouchModel = null;
  }
}, { passive: true });

// each object keeps an invisible button over it: hover or focus shows its name, a click opens its case study
function introButtons(pin) {
  for (const model of INTRO.objects) {
    const button = introModelButtons[model.name];
    button.hidden = !model.visible || model.userData.alpha < 0.5;
    if (button.hidden) continue;
    introModelPoint.copy(model.position).project(introCam);
    const x = (introModelPoint.x + 1) * innerWidth / 2 - pin.left, y = (1 - introModelPoint.y) * innerHeight / 2 - pin.top;
    button.style.transform = `translate(${x}px, ${y}px)`;
  }
}
