const evidenceList = document.getElementById('evidence-list');
const evidenceTop = document.querySelector('#evidence #papers');
const evidenceView = evidenceTop?.querySelector('.evidence-view');
const EVIDENCE = window.__evidence = { items: [], wires: [], w: 0, selected: -1, caption: -1, step: -1, group: null, tag: null };
const evidenceCenter = V3(-0.125, 1.775, -2.45);
const evidenceLayout = [
  [-0.34, 1.62, 0.057], [-0.765, 1.59, -0.065], [0.105, 1.60, -0.04], [0.52, 1.64, 0.084],
  [-0.74, 1.975, 0.075], [-0.315, 2.005, -0.044], [0.085, 1.97, 0.045], [0.505, 2.0, -0.068]
];
const evidenceColors = { Paper: '#2053ba', 'ITU contribution': '#007369', Award: '#b04325', Certificate: '#704499' };

function evidenceAtlas(items) {
  const c = document.createElement('canvas');
  c.width = 2048; c.height = 880;
  const ctx = c.getContext('2d');
  items.forEach(({ kind, title, meta }, i) => {
    ctx.save(); ctx.translate(i % 4 * 512, Math.floor(i / 4) * 440);
    ctx.fillStyle = '#fcf8ec'; ctx.fillRect(0, 0, 512, 440);
    ctx.fillStyle = evidenceColors[kind]; ctx.fillRect(0, 0, 512, 18);
    ctx.font = '600 26px Switzer, sans-serif';
    ctx.fillText(kind.toUpperCase(), 32, 88);
    ctx.fillText(String(i + 1).padStart(2, '0'), 440, 88);
    ctx.fillStyle = '#1c2630'; ctx.font = '600 40px Switzer, sans-serif';
    const lines = [];
    let line = '';
    for (const word of title.split(' ')) {
      const next = line ? line + ' ' + word : word;
      if (ctx.measureText(next).width > 448 && line) { lines.push(line); line = word; }
      else line = next;
    }
    lines.push(line);
    const leading = Math.min(46, 218 / lines.length);
    lines.forEach((s, j) => ctx.fillText(s, 32, 155 + j * leading, 448));
    ctx.fillStyle = '#b4afa2'; ctx.fillRect(32, 352, 448, 2);
    ctx.fillStyle = '#394553'; ctx.font = '400 31px Switzer, sans-serif';
    ctx.fillText(meta, 32, 404, 448); ctx.restore();
  });
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  return map;
}

function evidenceBoard() {
  // The tools are baked into the room mesh, so the new pegboard sits just ahead of them.
  const c = document.createElement('canvas'); c.width = 1050; c.height = 510;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#946b48'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = '#bc9064'; ctx.fillRect(6, 6, c.width - 12, c.height - 12);
  for (let y = 15; y < c.height; y += 30) for (let x = 15; x < c.width; x += 30) {
    ctx.fillStyle = '#d9b48b'; ctx.beginPath(); ctx.arc(x, y + 1, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#614328'; ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
  }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.85), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
  board.position.copy(evidenceCenter); board.position.z -= 0.012;
  return board;
}

function evidenceWires(items) {
  const pos = [], tangent = [], side = [], along = [], indices = [];
  for (const item of items) {
    if (!item.project) continue;
    const start = item.position.clone(), end = V3(...LABMETA.projects[item.project].center);
    start.y -= 0.14;
    const y = { tz: 1.412, ba: 1.366, sw: 1.32 }[item.project];
    const curve = new THREE.CatmullRomCurve3([start, V3(start.x - 0.035, 1.438, -2.42),
      V3(-0.98, y, -2.39), V3(-1.26, y - 0.04, -2.35), V3(end.x + 0.28, end.y + 0.2, end.z - 0.1), end]);
    const first = side.length;
    for (let i = 0; i <= 80; i++) {
      const s = i / 80, p = curve.getPointAt(s), d = curve.getTangentAt(s), n = side.length;
      for (const k of [-1, 1]) { pos.push(p.x, p.y, p.z); tangent.push(d.x, d.y, d.z); side.push(k); along.push(s); }
      if (i) indices.push(n - 2, n - 1, n, n, n - 1, n + 1);
    }
    EVIDENCE.wires.push({ project: item.project, first, last: side.length - 1 });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aDir', new THREE.Float32BufferAttribute(tangent, 3));
  g.setAttribute('aX', new THREE.Float32BufferAttribute(side, 1));
  g.setAttribute('aS', new THREE.Float32BufferAttribute(along, 1)); g.setIndex(indices);
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true,
    uniforms: { uColor: { value: ROUTE_BLUE }, uT: { value: 0 } },
    vertexShader: `attribute vec3 aDir; attribute float aX, aS; varying float vX, vS;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.0);
        vec3 d = mat3(modelViewMatrix) * aDir;
        p.xyz += normalize(cross(d, p.xyz)) * aX * 0.022;
        vX = aX; vS = aS; gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `uniform vec3 uColor; uniform float uT; varying float vX, vS;
      void main() {
        float x = abs(vX), core = 1.0 - smoothstep(0.12, 0.22, x);
        float glow = exp(-x * 3.2) * (1.0 - smoothstep(0.7, 1.0, x));
        float pulse = 0.5 + 0.5 * cos(12.56 * vS - uT * 2.0);
        vec3 c = mix(uColor, vec3(0.85, 0.95, 1.0), core * (0.4 + pulse * 0.25));
        gl_FragColor = vec4(c, (core * 0.95 + glow * 0.55) * (0.72 + pulse * 0.28));
      }`
  });
  return new THREE.Mesh(g, m);
}

const evidencePose = new THREE.Object3D();
function poseEvidence(i, lift) {
  const { items, cards, pins } = EVIDENCE, item = items[i];
  item.lift = lift;
  const pose = evidencePose;
  pose.position.copy(item.position); pose.position.z += lift * 0.06;
  pose.rotation.z = evidenceLayout[i][2]; pose.scale.setScalar(1 + lift * 0.08);
  pose.updateMatrix(); cards.setMatrixAt(i, pose.matrix);
  pose.translateY(0.125 * pose.scale.x); pose.translateZ(0.009);
  pose.updateMatrix(); pins.setMatrixAt(i, pose.matrix);
  cards.instanceMatrix.needsUpdate = pins.instanceMatrix.needsUpdate = true;
}

function buildEvidence() {
  const wall = EVIDENCE, group = wall.group = new THREE.Group();
  group.name = 'evidence-wall';
  const offsets = [];
  evidenceList.querySelectorAll('li').forEach((li, i) => {
    const [kind, meta] = li.querySelectorAll('small span'), [x, y] = evidenceLayout[i];
    wall.items.push({ kind: kind.textContent, title: li.querySelector('b').textContent, meta: meta.textContent,
      project: li.dataset.project, content: li.firstElementChild, position: V3(x, y, evidenceCenter.z) });
    offsets.push(i % 4, 1 - Math.floor(i / 4));
  });
  const plane = new THREE.PlaneGeometry(0.36, 0.31);
  plane.setAttribute('tile', new THREE.InstancedBufferAttribute(new Float32Array(offsets), 2));
  const paper = new THREE.MeshBasicMaterial({ map: evidenceAtlas(wall.items), toneMapped: false });
  paper.onBeforeCompile = (shader) => {
    shader.vertexShader = 'attribute vec2 tile;\n' + shader.vertexShader.replace('#include <uv_vertex>',
      '#include <uv_vertex>\nvMapUv = (tile + mix(vec2(0.004), vec2(0.996), uv)) / vec2(4.0, 2.0);');
  };
  wall.cards = new THREE.InstancedMesh(plane, paper, wall.items.length);
  wall.pins = new THREE.InstancedMesh(new THREE.SphereGeometry(0.013, 12, 8),
    new THREE.MeshStandardMaterial({ color: 0xb62e21, roughness: 0.28, envMap: labRoom.env }), wall.items.length);
  wall.items.forEach((_, i) => poseEvidence(i, 0));
  wall.trace = evidenceWires(wall.items);
  group.add(evidenceBoard(), wall.cards, wall.pins, wall.trace); scene.add(group);
  wall.tag = mkTag('', 'tag evidence-tag'); wall.tag.hidden = true; evidenceView.appendChild(wall.tag);
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let dismiss;
  function pick(e) {
    clearTimeout(dismiss);
    if (wall.w < 0.9 || e.target !== evidenceView) return;
    ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
    ray.setFromCamera(ndc, camera);
    const i = ray.intersectObject(wall.cards, false)[0]?.instanceId ?? -1;
    evidenceView.style.cursor = i >= 0 ? 'pointer' : '';
    if (i >= 0 || e.type === 'click') selectEvidence(i);
    else if (wall.selected >= 0) dismiss = setTimeout(() => selectEvidence(-1), 450);
  }
  evidenceView.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') pick(e); });
  evidenceView.addEventListener('click', pick);
  evidenceView.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') selectEvidence(-1); });
}

function selectEvidence(i) {
  const wall = EVIDENCE;
  wall.selected = i;
  const caption = i < 0 ? wall.step : i;
  if (wall.caption === caption) return;
  wall.caption = caption;
  wall.tag.hidden = caption < 0;
  if (caption >= 0) wall.tag.replaceChildren(wall.items[caption].content.cloneNode(true));
  tagOp(wall.tag, caption < 0 ? 0 : 1);
}

function hideEvidence() {
  const wall = EVIDENCE;
  wall.w = 0; wall.step = -1; wall.focus = null;
  if (!wall.group?.visible) return;
  wall.group.visible = false; selectEvidence(-1);
  wall.items.forEach((item, i) => { if (item.lift) poseEvidence(i, 0); });
}

function evidenceFrame(dt, t, cam) {
  const wall = EVIDENCE, on = !!evidenceView && layId === 'lab' && labRoom.ready;
  if (wall.on !== on) {
    wall.on = on;
    document.body.classList.toggle('evidence-on', on);
    readScroll();
  }
  if (!on) { hideEvidence(); return cam; }
  const r = evidenceTop.getBoundingClientRect(), H = innerHeight;
  if (!wall.group && r.top < H * 1.5 && r.bottom > -H) buildEvidence();
  const w = THREE.MathUtils.smoothstep((Math.min(H, r.bottom) - Math.max(0, r.top)) / H, 0.25, 0.94);
  if (!w) { hideEvidence(); return cam; }
  wall.w = w; wall.group.visible = true;
  wall.trace.material.uniforms.uT.value = reduced ? 0 : t;
  const phone = narrow(), progress = clamp01(-r.top / Math.max(1, r.height - H));
  const step = phone ? Math.round(progress * wall.items.length) - 1 : -1;
  if (step !== wall.step) { wall.step = step; selectEvidence(-1); }
  wall.items.forEach((item, i) => {
    const goal = wall.selected === i ? 1 : 0;
    if (item.lift !== goal) poseEvidence(i, reduced || Math.abs(item.lift - goal) < 0.002 ? goal : item.lift + (goal - item.lift) * damp(14, dt));
  });
  const target = wall.items[step]?.position || evidenceCenter;
  const aspect = innerWidth / H, span = step < 0 ? Math.max(1.49, 1.96 / aspect) : Math.max(0.82, 0.58 / aspect);
  const dist = span / (2 * Math.tan(THREE.MathUtils.degToRad(phone ? 30 : 19)));
  const pos = target.clone().add(V3(0, 0, dist));
  if (!wall.focus || reduced) wall.focus = pos;
  else wall.focus.lerp(pos, damp(9, dt));
  const look = V3(wall.focus.x, wall.focus.y, evidenceCenter.z);
  return { pos: lerpV(cam.pos, wall.focus, w), look: lerpV(cam.look, look, w) };
}
