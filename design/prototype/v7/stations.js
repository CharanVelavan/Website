// After the tour the room pulls back into a small diorama on the left (frame.js). Beside it one turntable at a time comes
// in: the kit of the job on screen, with the company's logo, then the four competition trophies for Achievements.
const { mergeGeometries: mergeWorkGeometries } = await import('three/addons/utils/BufferGeometryUtils.js');
// in front of the room and to its right, as the diorama camera sees it; STAND_S scales the desk-sized kit up to the room
const STAND_AT = V3(4.6, 0, 6.6), STAND_S = 3.2, STAND_R = 1.05;
const STAND = window.__stand = { group: null, items: [], trophy: null, k: 0, active: -1 };
// carousel order: NBUC (Bird's AI drone), AICTE (the DEMS board), ITU (the UAV swarm), SIH (WaterBot)
const TROPHY_CASTS = [['ba_drone', 0xd8ac4a], ['de_static', 0xd8ac4a, [-0.035, 0.006, -0.075, 0.16, 0.13, 0.075]], ['sw_fleet', 0xc9ccd2], ['wb_boat', 0xb4774a]];
const standRay = new THREE.Raycaster(), standNdc = new THREE.Vector2();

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
    const screen = workScreen(); screen.position.set(0, 0.183, -0.163); screen.rotation.x = -0.22;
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


// a canvas plate with the company's logo (its name until the image arrives), a nameplate at the front of the turntable
function standLogo(file, name, mono) {
  const tex = canvasTex(512, 200, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1f24'; g.font = '600 56px Switzer, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, w / 2, h / 2, w - 60); });
  if (file) {
    const img = new Image();
    img.onload = () => {
      const g = tex.image.getContext('2d'), w = tex.image.width, h = tex.image.height, s = Math.min((w - 80) / img.width, (h - 60) / img.height);
      let src = img;
      if (mono) {  // a white logo: paint it black so it shows on the white plate
        src = document.createElement('canvas'); src.width = img.width; src.height = img.height;
        const m = src.getContext('2d'); m.drawImage(img, 0, 0); m.globalCompositeOperation = 'source-in'; m.fillStyle = '#1b1f24'; m.fillRect(0, 0, src.width, src.height);
      }
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.drawImage(src, (w - img.width * s) / 2, (h - img.height * s) / 2, img.width * s, img.height * s); tex.needsUpdate = true;
    };
    img.src = file;
  }
  return new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.586), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
}

function standDisc(material, accent) {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(STAND_R, STAND_R * 1.04, 0.14, 64), material); disc.position.y = -0.07; g.add(disc);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(STAND_R * 1.02, 0.018, 8, 96), accent); ring.rotation.x = Math.PI / 2; ring.position.y = -0.005; g.add(ring);
  return g;
}

function buildStand() {
  const env = labRoom.env;
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.53, metalness: 0.12, envMap: env, envMapIntensity: 0.65 });
  const base = new THREE.MeshStandardMaterial({ color: 0xeef0f3, roughness: 0.6, envMap: env, envMapIntensity: 0.5 });
  const accent = new THREE.MeshBasicMaterial({ color: new THREE.Color(css('--ac')) });
  const group = STAND.group = new THREE.Group(); group.name = 'stand'; group.position.copy(STAND_AT); group.scale.setScalar(1.7);
  // the logos and the kit face the diorama camera
  const face = Math.atan2(DIORAMA.pos.x - STAND_AT.x, DIORAMA.pos.z - STAND_AT.z);
  document.querySelectorAll('#experience [data-work-stop]').forEach((stop) => {
    const job = stop.querySelector('.job'), id = job.dataset.job;
    if (!WORK_MODELS[id]) return;
    const P = workParts(material), screen = WORK_MODELS[id](P)[3];
    const kit = new THREE.Group(); kit.add(P.mesh()); if (screen) kit.add(screen);
    kit.scale.setScalar(STAND_S);
    const root = new THREE.Group(); root.name = 'stand-' + id; root.add(standDisc(base, accent), kit);
    const lg = job.querySelector('.jh img.lg'), plate = standLogo(lg && lg.getAttribute('src'), job.querySelector('h3').textContent, lg && lg.classList.contains('mono'));
    plate.scale.setScalar(0.62); plate.position.set(Math.sin(face) * STAND_R * 1.2, 0.06, Math.cos(face) * STAND_R * 1.2); plate.rotation.set(-0.3, face, 0, 'YXZ');
    root.add(plate); root.visible = false; group.add(root);
    STAND.items.push({ id, root, kit, a: 0, face });
  });
  // the trophies: the winning projects cast in metal, in a ring on one turntable
  const troot = new THREE.Group(); troot.name = 'stand-trophies'; troot.add(standDisc(base, accent));
  const ring = new THREE.Group(); troot.add(ring);
  const stone = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.35, metalness: 0.2, envMap: env });
  TROPHY_CASTS.forEach(([node, color, cut], i) => {
    const holder = new THREE.Group(), ang = i * Math.PI / 2; holder.name = 'trophy-' + i; holder.userData.k = i;
    holder.position.set(Math.sin(ang) * 0.6, 0, Math.cos(ang) * 0.6); holder.rotation.y = ang;
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.23, 0.16, 32), stone); plinth.position.y = 0.08; holder.add(plinth);
    const src = labRoom.nodes[node];
    if (src) {
      // a clone of the baked exhibit, cast in metal; renamed so the room's animation mixer never binds to it
      const fig = src.clone(true), metal = new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: 0.28, envMap: env, envMapIntensity: 1.25 });
      if (cut) introCutMesh(src, fig, cut);
      fig.traverse((o) => { o.name = 'trophy-' + o.name; if (o.isMesh) { o.material = metal; o.castShadow = o.receiveShadow = false; } });
      fig.position.set(0, 0, 0); fig.quaternion.identity(); fig.scale.setScalar(1); fig.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(fig), size = box.getSize(V3()), s = 0.75 / Math.max(size.x, size.y, size.z);
      fig.scale.setScalar(s);
      fig.position.set(-(box.min.x + box.max.x) / 2 * s, 0.16 - box.min.y * s, -(box.min.z + box.max.z) / 2 * s);
      holder.add(fig);
    }
    ring.add(holder);
  });
  troot.visible = false; group.add(troot);
  STAND.trophy = { id: 'trophies', root: troot, kit: ring, a: 0, face };
  // the trophies stay through every achievement screen
  STAND.groups = document.querySelectorAll('#achievements [data-aw-stop]').length;
  scene.add(group);
  warmRoom(group);
  awCarousel?.onCentre((k) => { STAND.k = k; });
  STAND.k = awCarousel?.index || 0;
  // a click on a trophy (not on a card) brings its card to the centre
  document.getElementById('achievements').addEventListener('click', (e) => {
    if (!troot.visible || e.target.closest('a, button, .win, .alist, h2, h3')) return;
    const r = renderer.domElement.getBoundingClientRect();
    standNdc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    standRay.setFromCamera(standNdc, camera);
    let o = standRay.intersectObject(ring, true)[0]?.object;
    while (o && o.userData.k === undefined) o = o.parent;
    if (o) awCarousel?.go(o.userData.k);
  });
}

// called by homeFrame with the eased scroll position: which turntable is in (a job's, or the trophies') and how far
function standFrame(dt, t, sp) {
  if (layId !== 'lab' || !labRoom.ready || !labRoom.env) return;
  const k = Math.round(sp) - (RN + 1);
  if (!STAND.group) { if (k < -1) return; buildStand(); }
  const jobs = STAND.items.length;
  // the jobs, then the trophies through all three achievement groups
  // nothing until the camera has nearly finished its pan out, so a turntable never fills the screen
  STAND.active = dioramaK(sp) < 0.9 ? -1 : k >= 0 && k < jobs ? k : k >= jobs && k < jobs + STAND.groups ? jobs : -1;
  const step = reduced ? 1 : damp(5, dt);
  [...STAND.items, STAND.trophy].forEach((it, i) => {
    const goal = Number(i === STAND.active);
    it.a += (goal - it.a) * step; if (Math.abs(goal - it.a) < 0.002) it.a = goal;
    const e = ease(it.a); it.root.visible = e > 0.005;
    if (!it.root.visible) return;
    // it rises out of the page and turns into view on its turntable
    it.root.position.y = -1.4 * (1 - e); it.root.scale.setScalar(0.4 + 0.6 * e);
    if (it === STAND.trophy) {
      // the centre card's trophy turns to the front
      const goalYaw = it.face - STAND.k * Math.PI / 2;
      it.kit.rotation.y = reduced ? goalYaw : it.kit.rotation.y + wrapA(goalYaw - it.kit.rotation.y) * damp(4, dt);
    } else it.kit.rotation.y = it.face + (1 - e) * Math.PI * 1.3 + (reduced ? 0 : Math.sin(t * 0.5) * 0.3);
  });
}
