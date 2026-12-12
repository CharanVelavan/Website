// The exploded view shares the room's baked atlases and the DeskBot lite model.
const introModels = [
  { id: 'ba', node: 'ba_drone', x: 0.19, y: 0.22, z: 1.15, size: 1.2, pitch: 0.37, yaw: -0.35 },
  { id: 'de', node: 'de_board', x: 0.80, y: 0.23, z: -0.75, size: 1, pitch: 0.2, yaw: -0.28 },
  { id: 'or', node: 'or_static', x: 0.17, y: 0.68, z: -0.35, size: 1, pitch: 0.38, yaw: 0.32 },
  { id: 'p10', x: 0.82, y: 0.67, z: 0.6, size: 1.06, pitch: 0.12, yaw: -0.38 },
  { id: 'thz', node: 'tz_holder_mesh', x: 0.62, y: 0.86, z: -1.1, size: 0.68, pitch: 0.22, yaw: 0.3 }
];
const introFadeMats = new Map();
const introModelPoint = V3(), introLabPoint = V3(), introLabRotation = new THREE.Quaternion();
let introModelsStarted = false, introTouchModel = null;

function introRadioMesh(source, model) {
  // Blender joins the B210, PC and monitor into or_static. Select the radio and
  // its whips in proj_or's local coordinates (the placement in projects.py).
  const region = new THREE.Box3(V3(-0.078, -0.002, -0.028), V3(0.147, 0.27, 0.136));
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
  if (spec.id === 'or' && !introRadioMesh(source, model)) return;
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
  introScene.add(pivot);
  INTRO.objects.push(pivot);
  introLayoutDirty = true;
}

function loadIntroModels() {
  if (introModelsStarted || !labRoom.ready) return;
  introModelsStarted = true;
  for (const spec of introModels) {
    if (spec.node) addIntroModel(spec, labRoom.nodes[spec.node]);
  }
  deskBots.lite?.then(() => addIntroModel(introModels.find((spec) => spec.id === 'p10'), deskBots.desk?.mount))
    .catch((error) => console.warn('Intro DeskBot', error));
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
  return fade;
}

function poseIntroModel(model, q, alpha) {
  model.visible = alpha > 0.005;
  if (!model.visible) return;
  const d = model.userData, { spec } = d;
  if (alpha !== d.alpha || (alpha < 1 && document.documentElement.classList.contains('theming'))) {
    d.alpha = alpha;
    for (const part of d.parts) part.mesh.material = alpha === 1 ? part.material :
      Array.isArray(part.material) ? part.material.map((m) => introFadeMaterial(m, alpha)) : introFadeMaterial(part.material, alpha);
  }
  model.position.copy(d.rest);
  model.quaternion.copy(d.rotation);
  model.scale.setScalar(d.pixels);
  if (q < INTRO_MOVE || reduced) return;
  const droneFlight = spec.id === 'ba';
  const u = clamp01((q - (droneFlight ? INTRO_MOVE : INTRO_MOVE + 0.027)) / (droneFlight ? 0.105 : 0.124));
  const flight = ease(u);
  // Transform the exhibit's pose into the overlay camera's space. Both cameras
  // have the same lens, so scale, orientation and projected position agree on landing.
  introLabPoint.copy(d.center);
  d.source.localToWorld(introLabPoint);
  if (layId !== 'lab') {
    const stand = plinthOf(spec.id === 'thz' ? 'tz' : spec.id);
    introLabPoint.copy(spec.id === 'ba' ? wpos(drone, V3(0, 0.15, 0)) : wpos(stand.holder, V3(0, 0.1, 0)));
  }
  introLabPoint.applyMatrix4(camera.matrixWorldInverse).add(introCam.position);
  model.position.lerp(introLabPoint, flight);
  if (droneFlight) model.position.y += Math.sin(Math.PI * u) * 1.3;
  d.source.getWorldQuaternion(introLabRotation);
  introLabRotation.premultiply(camera.quaternion.clone().invert()).multiply(d.originalRotation);
  model.quaternion.slerp(introLabRotation, flight);
  model.scale.setScalar(THREE.MathUtils.lerp(d.pixels, 1, flight));
}

const introModelButtons = Object.fromEntries([...introEl.querySelectorAll('[data-intro-model]')]
  .map((button) => [button.dataset.introModel, button]));
const introLines = [...introEl.querySelectorAll('[data-intro-line]')].map((li) => {
  const link = li.firstElementChild, line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  introEl.querySelector('.intro-lines').appendChild(line);
  return { id: li.dataset.introLine, link, line };
});
for (const [id, button] of Object.entries(introModelButtons)) {
  button.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') button.dataset.tip = 'true'; });
  button.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') delete button.dataset.tip; });
  button.addEventListener('click', (e) => {
    if (e.pointerType === 'touch' && introTouchModel !== button) {
      if (introTouchModel) delete introTouchModel.dataset.tip;
      introTouchModel = button;
      button.dataset.tip = 'true';
    } else if (id !== 'thz') openProject(id, button);
  });
}
addEventListener('pointerdown', (e) => {
  if (introTouchModel && !introTouchModel.contains(e.target)) {
    delete introTouchModel.dataset.tip;
    introTouchModel = null;
  }
}, { passive: true });

function introConnect(slide, q, pin) {
  if (slide !== 1) {
    if (introTouchModel) delete introTouchModel.dataset.tip;
    introTouchModel = null;
    return;
  }
  // Measure row positions before updating the overlay.
  const rows = introLines.map(({ link }) => link.getBoundingClientRect());
  const points = {};
  for (const model of INTRO.objects) {
    const button = introModelButtons[model.name];
    button.style.removeProperty('--intro-light');
    button.hidden = !model.visible;
    if (!model.visible) continue;
    introModelPoint.copy(model.position).project(introCam);
    const x = (introModelPoint.x + 1) * innerWidth / 2 - pin.left, y = (1 - introModelPoint.y) * innerHeight / 2 - pin.top;
    points[model.name] = { x, y };
    button.style.transform = `translate(${x}px, ${y}px)`;
  }
  introLines.forEach(({ id, link, line }, i) => {
    const point = points[id], u = clamp01((q - SLIDE_AT[0] - i * 0.039) / 0.046);
    const show = !!point && (reduced || u > 0);
    line.style.visibility = show ? 'visible' : 'hidden';
    link.toggleAttribute('data-lit', show);
    if (!show) return;
    const button = introModelButtons[id], row = rows[i];
    const x = row.right - pin.left + 6, y = (row.top + row.bottom) / 2 - pin.top;
    const drawn = reduced ? 1 : ease(u);
    line.setAttribute('x1', x); line.setAttribute('y1', y);
    line.setAttribute('x2', THREE.MathUtils.lerp(x, point.x, drawn));
    line.setAttribute('y2', THREE.MathUtils.lerp(y, point.y, drawn));
    line.toggleAttribute('data-lit', button.dataset.tip === 'true' || button === document.activeElement || link.matches(':hover, :focus-visible'));
    const intensity = reduced ? 0.7 : 0.52 + 0.48 * Math.sin(Math.PI * u);
    const current = Number(button.style.getPropertyValue('--intro-light'));
    if (intensity > current) button.style.setProperty('--intro-light', intensity);
  });
}
