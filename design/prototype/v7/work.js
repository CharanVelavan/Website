const { mergeGeometries: mergeWorkGeometries } = await import('three/addons/utils/BufferGeometryUtils.js');
const workSec = document.getElementById('experience');
const workStops = [...(workSec?.querySelectorAll('[data-work-stop]') ?? [])];
const WORK = window.__work = { group: null, items: [], w: 0, x: null, active: -1 };
// the stops take their full height from the first paint (extra.css, body.work-on.lay-lab): set later, when the bench
// is built, they would grow above a visitor who is already further down and push the page away
if (workSec) document.body.classList.add('work-on');
// The open front of the room gives the drawers clearance from both side benches and Nephele.
const WORK_X = -0.25, WORK_Z = 1.48, WORK_STEP = 0.81, WORK_TOP = 0.84, WORK_TRAVEL = 0.34;

function workParts(material) {
  const parts = [];
  const add = (geo, x, y, z, hex, rx, rz) => {
    geo.rotateX(rx).rotateZ(rz).translate(x, y, z);
    const color = new THREE.Color(hex), rgb = new Float32Array(geo.attributes.position.count * 3);
    for (let i = 0; i < rgb.length; i += 3) color.toArray(rgb, i);
    geo.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
    parts.push(geo);
  };
  return {
    box(w, h, d, x, y, z, color, rx = 0) { add(new THREE.BoxGeometry(w, h, d), x, y, z, color, rx, 0); },
    cyl(r, h, x, y, z, color, rx = 0, rz = 0) { add(new THREE.CylinderGeometry(r, r, h, 16), x, y, z, color, rx, rz); },
    mesh() {
      const geometry = mergeWorkGeometries(parts);
      parts.forEach((g) => g.dispose());
      return new THREE.Mesh(geometry, material);
    }
  };
}

function workPanel(w, h, tex) {
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
}

function workPlate(copy) {
  const tex = canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#101c2b'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#34547d'; g.lineWidth = 2; g.strokeRect(9, 9, w - 18, h - 18);
    g.fillStyle = '#5898ed'; g.fillRect(10, 10, 4, h - 20);
    g.fillStyle = '#f4f7ff'; g.font = '600 34px Switzer, sans-serif'; g.fillText(copy.company, 26, 52, 460);
    g.fillStyle = '#c4d3e7'; g.font = '24px Switzer, sans-serif'; g.fillText(copy.dates, 26, 84, 460);
    g.fillText(copy.role, 26, 112, 460);
    g.fillStyle = '#89bbff'; g.font = '600 65px Switzer, sans-serif'; g.fillText(copy.result, 26, 192, 460);
    g.fillStyle = '#edf2ff'; g.font = '25px Switzer, sans-serif'; g.fillText(copy.detail, 26, 228, 460);
  });
  const plate = workPanel(0.56, 0.28, tex);
  plate.position.set(0, 0.745, 0.096); plate.rotation.x = -Math.PI / 2 + 0.11;
  plate.userData.copy = copy;
  return plate;
}

function workScreen() {
  return workPanel(0.494, 0.262, canvasTex(512, 272, (g, w, h) => {
    g.fillStyle = '#112037'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1d3354'; g.fillRect(0, 0, w, 48); g.fillRect(0, 48, 104, h - 48);
    g.fillStyle = '#f4f7fc'; g.font = '600 26px Switzer, sans-serif'; g.fillText('Software inventory', 22, 33);
    for (let i = 0; i < 4; i++) {
      const y = 67 + i * 45;
      g.fillStyle = i === 0 ? '#64a5ff' : '#3b587a'; g.fillRect(14, y + 9, 70, 6);
      g.fillStyle = '#213b5d'; g.fillRect(122, y, 368, 34);
      g.fillStyle = '#97afcc'; g.fillRect(138, y + 13, 116 + (i % 3) * 32, 7);
      g.fillStyle = '#70e2ab'; g.fillRect(450, y + 12, 10, 10);
    }
  }));
}

const WORK_MODELS = {
  grundfos(p) {
    p.box(0.3, 0.028, 0.29, -0.165, 0.014, -0.045, 0x37434f);
    p.cyl(0.107, 0.19, -0.187, 0.137, -0.044, 0x992f31, 0, Math.PI / 2);
    p.cyl(0.122, 0.052, -0.104, 0.137, -0.044, 0xc74842, 0, Math.PI / 2);
    p.cyl(0.058, 0.12, -0.048, 0.137, -0.044, 0x778390, 0, Math.PI / 2);
    p.cyl(0.073, 0.024, 0.017, 0.137, -0.044, 0xb2bdc6, 0, Math.PI / 2);
    p.cyl(0.045, 0.14, -0.103, 0.247, -0.052, 0x778390);
    p.cyl(0.064, 0.023, -0.103, 0.315, -0.052, 0xb2bdc6);
    for (let i = 0; i < 4; i++) p.cyl(0.112, 0.012, -0.259 + i * 0.034, 0.137, -0.044, 0x752529, 0, Math.PI / 2);
    p.box(0.2, 0.018, 0.17, 0.188, 0.018, 0.052, 0x287156);
    p.box(0.066, 0.012, 0.062, 0.19, 0.032, 0.046, 0x172331);
    p.box(0.182, 0.012, 0.018, 0.188, 0.031, 0.12, 0xb99c60);
    p.box(0.051, 0.032, 0.033, 0.223, 0.036, -0.028, 0xaeb8c1);
    p.box(0.153, 0.04, 0.081, 0.187, 0.024, -0.152, 0x242d39);
    p.box(0.06, 0.01, 0.022, 0.215, 0.045, -0.138, 0x7c8c9b);
    p.box(0.013, 0.016, 0.074, 0.22, 0.02, -0.084, 0x15212d);
    return [0.113, 0.029, 0.08];
  },
  zoho(p) {
    p.box(0.55, 0.029, 0.375, 0, 0.016, 0.026, 0x8293a1);
    p.box(0.4, 0.005, 0.14, 0, 0.033, -0.013, 0x202a37);
    for (let i = 0; i < 4; i++) p.box(0.37, 0.004, 0.015, 0, 0.037, 0.034 - i * 0.033, 0x465568);
    p.box(0.15, 0.004, 0.071, 0, 0.033, 0.137, 0x657a8b);
    p.box(0.547, 0.31, 0.027, 0, 0.18, -0.18, 0x202b39, -0.22);
    const screen = workScreen(); screen.position.set(0, WORK_TOP + 0.183, -0.163); screen.rotation.x = -0.22;
    return [0.236, 0.032, 0.175, screen];
  },
  ssn(p) {
    p.box(0.324, 0.035, 0.24, -0.139, 0.019, -0.062, 0x334254);
    p.box(0.23, 0.042, 0.151, -0.139, 0.052, -0.064, 0xa4b2bb);
    p.box(0.104, 0.014, 0.09, -0.139, 0.08, -0.064, 0x172741);
    p.box(0.059, 0.009, 0.06, -0.139, 0.093, -0.064, 0xc9a65d);
    p.box(0.016, 0.004, 0.038, -0.139, 0.099, -0.064, 0xf5dfa2);
    p.box(0.038, 0.004, 0.016, -0.139, 0.099, -0.064, 0xf5dfa2);
    for (const x of [-0.249, -0.029]) p.cyl(0.022, 0.081, x, 0.055, -0.064, 0xc9a65d, 0, Math.PI / 2);
    p.box(0.215, 0.012, 0.268, 0.169, 0.01, 0.04, 0x385476);
    p.box(0.198, 0.019, 0.247, 0.169, 0.023, 0.04, 0xe7dcc5);
    p.box(0.215, 0.008, 0.268, 0.169, 0.037, 0.04, 0x385476);
    p.box(0.015, 0.008, 0.266, 0.076, 0.041, 0.04, 0x23354e);
    p.box(0.105, 0.005, 0.048, 0.173, 0.043, 0.01, 0x829bb9);
    p.cyl(0.008, 0.194, 0.294, 0.013, 0.05, 0xb99c60, Math.PI / 2);
    return [-0.247, 0.037, 0.036];
  },
  techphosis(p) {
    p.box(0.46, 0.084, 0.28, 0, 0.055, -0.015, 0x3a4754);
    p.box(0.446, 0.065, 0.012, 0, 0.055, 0.132, 0x9aa9b6);
    for (let i = -4; i <= 4; i++) p.box(0.012, 0.013, 0.19, i * 0.032, 0.101, -0.021, 0x526270);
    p.box(0.051, 0.022, 0.017, 0.053, 0.06, 0.142, 0x1c2531);
    for (const x of [-0.172, 0.172]) {
      p.cyl(0.025, 0.031, x, 0.088, -0.116, 0xbc9f65);
      p.cyl(0.014, 0.272, x, 0.232, -0.116, 0x1b2632, 0, -Math.sign(x) * 0.13);
      p.cyl(0.024, 0.019, x, 0.06, 0.144, 0xbc9f65, Math.PI / 2);
    }
    p.box(0.15, 0.004, 0.048, 0, 0.109, 0.059, 0xa7b6c6);
    return [0.103, 0.098, 0.101];
  }
};

function buildWork() {
  const anchor = [workSec, ...workStops].find((el) => '#' + el.id === location.hash && Math.abs(el.getBoundingClientRect().top) < 3);
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.53, metalness: 0.12,
    envMap: labRoom.env, envMapIntensity: 0.65 });
  const glow = new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
    uniforms: { uColor: { value: ROUTE_BLUE.clone() } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uColor; varying vec2 vUv;
      void main() {
        float r = length(vUv * 2.0 - 1.0), core = 1.0 - smoothstep(0.17, 0.35, r);
        float glow = exp(-r * 3.2) * (1.0 - smoothstep(0.68, 1.0, r));
        gl_FragColor = vec4(mix(uColor, vec3(0.85, 0.95, 1.0), core * 0.6), core * 0.85 + glow * 0.5);
      }` });
  const glowPlane = new THREE.PlaneGeometry(0.069, 0.069);
  const group = WORK.group = new THREE.Group(); group.name = 'experience-bench'; group.position.set(WORK_X, 0, WORK_Z);
  const bench = workParts(material), width = WORK_STEP * 4;
  bench.box(width, 0.046, 0.64, 0, WORK_TOP - 0.023, 0, 0xb28b64);
  bench.box(width - 0.05, 0.032, 0.565, 0, 0.789, -0.016, 0x313f4e);
  bench.box(width - 0.05, 0.126, 0.035, 0, 0.733, -0.267, 0x313f4e);
  bench.box(width - 0.05, 0.038, 0.052, 0, 0.16, -0.25, 0x313f4e);
  for (const x of [-1.55, 0, 1.55]) for (const z of [-0.245, 0.245]) bench.box(0.046, 0.674, 0.046, x, 0.337, z, 0x374554);
  for (let i = -2; i <= 2; i++) bench.box(0.032, 0.13, 0.56, i * (WORK_STEP - 0.027), 0.736, -0.002, 0x455364);
  group.add(bench.mesh());

  const tray = workParts(material);
  tray.box(0.72, 0.019, 0.375, 0, 0.67, 0.1, 0x546575);
  tray.box(0.755, 0.104, 0.03, 0, 0.708, 0.288, 0x56677a);
  tray.box(0.18, 0.02, 0.018, 0, 0.709, 0.311, 0x182733);
  tray.box(0.57, 0.015, 0.29, 0, 0.735, 0.095, 0x172737, 0.11);
  for (const x of [-0.35, 0.35]) tray.box(0.022, 0.06, 0.38, x, 0.704, 0.098, 0x3e5062);
  const trayGeometry = tray.mesh().geometry;

  workStops.forEach((stop, i) => {
    const job = stop.querySelector('.job'), id = job.dataset.job;
    const copy = {
      company: job.querySelector('h3').textContent, role: job.querySelector('.jh p').textContent,
      dates: job.querySelector('.jh small').textContent, result: job.querySelector('.fig strong').textContent,
      detail: job.querySelector('.fig span').textContent
    };
    const root = new THREE.Group(); root.name = 'work-' + id; root.position.x = (i - 1.5) * WORK_STEP;
    const parts = workParts(material);
    const [lx, ly, lz, screen] = WORK_MODELS[id](parts);
    parts.cyl(0.01, 0.004, lx, ly, lz, 0x243c5a);
    const model = parts.mesh(); model.position.y = WORK_TOP;
    const led = new THREE.Mesh(glowPlane, glow); led.position.set(lx, WORK_TOP + ly + 0.0025, lz); led.rotation.x = -Math.PI / 2;
    const drawer = new THREE.Mesh(trayGeometry, material); drawer.name = root.name + '-drawer';
    const plate = workPlate(copy); drawer.add(plate);
    if (screen) root.add(screen);
    root.add(model, led, drawer); group.add(root);
    WORK.items.push({ id, root, stop, drawer, plate, led, screen, open: 0 });
  });
  scene.add(group);
  resetWork();
  warmRoom(group);
  if (anchor) anchor.scrollIntoView({ behavior: 'instant' });
  readScroll();
}

function workDrawers(active, step) {
  WORK.active = active;
  WORK.items.forEach((item, i) => {
    const on = i === active, goal = Number(on);
    item.open += (goal - item.open) * step;
    if (Math.abs(goal - item.open) < 0.001) item.open = goal;
    item.drawer.position.z = item.open * WORK_TRAVEL;
    item.plate.visible = item.open > 0.03;
    item.led.visible = on;
    if (item.screen) item.screen.visible = on;
  });
}

function resetWork() {
  if (!WORK.group || !WORK.group.visible) return;
  WORK.group.visible = false; WORK.w = 0; WORK.x = null;
  workDrawers(-1, 1);
}

function workFrame(dt, cam) {
  if (layId !== 'lab' || !labRoom.ready || !workStops.length) { resetWork(); return cam; }
  const H = innerHeight;
  let r = workSec.getBoundingClientRect();
  if (!WORK.group && r.top < H * 1.65 && r.bottom > -H * 0.65) { buildWork(); r = workSec.getBoundingClientRect(); }
  if (!WORK.group) return cam;
  const coverage = (Math.min(r.bottom, H) - Math.max(r.top, 0)) / H;
  if (coverage <= 0.32) { resetWork(); return cam; }
  const w = WORK.w = reduced ? Number(coverage >= 0.5) : THREE.MathUtils.smoothstep(coverage, 0.32, 0.9);
  if (!w) { resetWork(); return cam; }
  WORK.group.visible = true;
  const active = WORK.items.findIndex(({ stop }) => { const b = stop.getBoundingClientRect(); return b.top <= H / 2 && b.bottom > H / 2; });
  const goal = WORK_X + WORK.items[Math.max(0, active)].root.position.x;
  WORK.x = WORK.x === null || reduced ? goal : THREE.MathUtils.lerp(WORK.x, goal, damp(7, dt));

  const phone = narrow(), detail = phone || reduced ? 1 : 1 - THREE.MathUtils.smoothstep(r.top / H, 0.015, 0.185);
  const look = V3(WORK.x, 0.94, WORK_Z + 0.1);
  const pos = V3(WORK.x + (phone ? 0.61 : 0.83), phone ? 2.39 : 2.36, WORK_Z + (phone ? 2.6 : 2.1));
  pos.lerp(V3(WORK_X + 0.25, 2.95, 5.55), 1 - detail);
  look.lerp(V3(WORK_X, WORK_TOP, WORK_Z), 1 - detail);
  workDrawers(w > 0.91 && detail > 0.9 && Math.abs(WORK.x - goal) < 0.2 ? active : -1, reduced ? 1 : damp(10, dt));
  return { pos: lerpV(cam.pos, pos, w), look: lerpV(cam.look, look, w) };
}
