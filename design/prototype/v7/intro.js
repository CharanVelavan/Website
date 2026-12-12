// Meet Charan draws into the lab's canvas before the tour takes over.
const introEl = document.getElementById('intro'), introPhoto = document.getElementById('introPhoto');
const introPin = introEl.querySelector('.intro-pin'), introStage = introEl.querySelector('.intro-stage');
const veil = document.getElementById('veil');
const introScene = new THREE.Scene(), introCam = new THREE.PerspectiveCamera(38, 1, camera.near, camera.far);
introScene.environment = scene.environment;
const introCurtain = new THREE.Scene(), introCurtainCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2);
introCurtainCam.position.z = 1;
const introBg = new THREE.Color(css('--bg'));
const introCurtainMat = new THREE.MeshBasicMaterial({ color: introBg, transparent: true, depthWrite: false, toneMapped: false });
introCurtain.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), introCurtainMat));
introCam.position.set(0, 0, 10);
introScene.add(new THREE.HemisphereLight(0xffffff, 0x3a4560, 1.5));
const introKey = new THREE.DirectionalLight(0xffffff, 2.4); introKey.position.set(3, 4, 7); introScene.add(introKey);
const introRim = new THREE.DirectionalLight(0x9fb8ff, 1.2); introRim.position.set(-5, -2, 3); introScene.add(introRim);
const INTRO = { q: 0, slide: 0, badges: [], objects: [], cam: introCam, labCam: camera, labStart: () => homeCam(0), drawn: 0, calls: 0, on: false };
const SLIDE_AT = [0.24, 0.51, 0.75], INTRO_MOVE = 0.82, BADGES_OUT = 0.81;
const FLY0 = SLIDE_AT[1], FLY_STEP = 0.013, FLY_DUR = 0.12;
let introLayoutDirty = true, introBadgesStarted = false;
const introPtr = { x: 0, y: 0, tx: 0, ty: 0 };
addEventListener('pointermove', (e) => { if (!INTRO.on) return; introPtr.tx = e.clientX / innerWidth * 2 - 1; introPtr.ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });

// a badge: a slab in the brand's colour, with a white face for the logo and what I did there
function roundRect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
}
const BADGE = { w: 1.6, h: 1, fw: 1.48, fh: 0.88 };
const slabGeo = new THREE.ExtrudeGeometry(roundRect(BADGE.w, BADGE.h, 0.16), { depth: 0.08, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 4, curveSegments: 10 }).translate(0, 0, -0.04);
const faceGeo = new THREE.ShapeGeometry(roundRect(BADGE.fw, BADGE.fh, 0.11), 10).translate(0, 0, 0.081);
// the brand colour is read off the logo itself: the mean of its saturated pixels
function brandOf(img, mono) {
  if (mono) return '#26262B';
  const c = document.createElement('canvas'); c.width = c.height = 24; const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, 24, 24); const d = g.getImageData(0, 0, 24, 24).data, bins = Array.from({ length: 12 }, () => [0, 0, 0, 0]), hsl = {}, col = new THREE.Color();
  // the biggest group of saturated pixels by hue (a mean of ZOHO's four colours is olive)
  for (let i = 0; i < d.length; i += 4) {
    const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]); if (d[i + 3] < 128 || mx - mn < 60) continue;
    col.setRGB(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255).getHSL(hsl); const bn = bins[Math.floor(hsl.h * 12) % 12]; bn[0] += d[i]; bn[1] += d[i + 1]; bn[2] += d[i + 2]; bn[3]++;
  }
  const [r, gg, b, n] = bins.sort((a, c) => c[3] - a[3])[0];
  return n > 6 ? `rgb(${Math.round(r / n)},${Math.round(gg / n)},${Math.round(b / n)})` : '#1A4BE0';
}
function faceTex(img, name, tip, mono) {
  const W = 740, H = 440, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, W, H);
  // the logo fits a box in the upper part
  const bw = 520, bh = 170, k = Math.min(bw / (img.naturalWidth || bw), bh / (img.naturalHeight || bh)), iw = (img.naturalWidth || bw) * k, ih = (img.naturalHeight || bh) * k;
  // a mono logo is white on its own: drawn black here, as in the hero's logo row
  if (mono) g.filter = 'brightness(0)'; g.drawImage(img, (W - iw) / 2, 40 + (bh - ih) / 2, iw, ih); g.filter = 'none';
  g.fillStyle = '#E6E6E6'; g.fillRect(70, 244, W - 140, 2);
  g.textAlign = 'center'; g.fillStyle = '#111111'; g.font = "600 50px Switzer, system-ui, sans-serif"; g.fillText(name, W / 2, 314, W - 60);
  g.fillStyle = '#3E3E3E'; g.font = "400 36px Switzer, system-ui, sans-serif"; g.fillText(tip, W / 2, 372, W - 60);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  // the face's UVs are its shape's own coordinates, centred on 0
  t.repeat.set(1 / BADGE.fw, 1 / BADGE.fh); t.offset.set(0.5, 0.5); return t;
}
async function buildBadges() {
  const items = [...document.querySelectorAll('#introLogos li')];
  await document.fonts.ready;
  for (const [i, li] of items.entries()) {
    const img = li.querySelector('img');
    try { await img.decode(); } catch (e) { continue; }
    const name = img.alt, tip = li.querySelector('span').textContent;
    const mono = li.hasAttribute('data-mono');
    const slab = new THREE.MeshPhysicalMaterial({ color: brandOf(img, mono), roughness: 0.32, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.18, transparent: true });
    // unlit and not tone-mapped, so the face stays paper white and the words stay sharp
    const face = new THREE.MeshBasicMaterial({ map: faceTex(img, name, tip, mono), toneMapped: false, transparent: true });
    const b = new THREE.Group(); b.add(new THREE.Mesh(slabGeo, slab), new THREE.Mesh(faceGeo, face));
    // where it comes from (far away, round a spiral) and where it lands (set by introLayout)
    const a = i * 2.4;
    b.userData = { i, mats: [slab, face], from: V3(Math.cos(a) * 3.2, Math.sin(a) * 2.2, -34), grid: V3(), peak: V3(), spin: i % 2 ? 1 : -1, s: 1 };
    b.visible = false; introScene.add(b); INTRO.badges.push(b);
  }
  introLayoutDirty = true;
}

function introLayout(pin) {
  const W = innerWidth, H = innerHeight, stage = introStage.getBoundingClientRect();
  introCam.fov = narrow() ? 60 : 38;
  introCam.aspect = W / H;
  const metres = 2 * Math.tan(THREE.MathUtils.degToRad(introCam.fov / 2)) / H;
  const l = stage.left, top = stage.top - pin.top, w = stage.width, h = stage.height;
  for (const model of INTRO.objects) {
    const d = model.userData, { x, y, z, size } = d.spec;
    const perPixel = (introCam.position.z - z) * metres;
    const maxSize = narrow() ? Math.min(w * 0.19, h * 0.29) : Math.min(w * 0.23, h * 0.28);
    d.rest.set((l + w * x - W / 2) * perPixel, (H / 2 - top - h * y) * perPixel, z);
    d.pixels = maxSize * perPixel * size / d.size;
  }
  const n = INTRO.badges.length, gap = 0.26;
  if (n) {
    let best = { size: 0, columns: 1 };
    for (let columns = 1; columns <= 4; columns++) {
      const rows = Math.ceil(n / columns);
      const size = Math.min((w - 20) / (columns * BADGE.w + (columns - 1) * gap), (h - 24) / (rows * BADGE.h + (rows - 1) * gap));
      if (size > best.size) best = { size, columns };
    }
    const scale = Math.min(1.25, best.size * metres * introCam.position.z), cols = best.columns, rows = Math.ceil(n / cols);
    const cx = (l + w / 2 - W / 2) * metres * introCam.position.z, cy = (H / 2 - top - h / 2) * metres * introCam.position.z;
    INTRO.badges.forEach((b, i) => {
      const row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols), col = i % cols;
      const x = cx + (col - (inRow - 1) / 2) * (BADGE.w + gap) * scale, y = cy - (row - (rows - 1) / 2) * (BADGE.h + gap) * scale;
      const a = i * 2.4, u = b.userData; u.s = scale; u.grid.set(x, y, 0);
      u.peak.set(x * 0.3 + Math.cos(a) * 0.5, y * 0.3 + Math.sin(a) * 0.35, 6.3);
    });
  }
  introLayoutDirty = false;
}
new ResizeObserver(() => { introLayoutDirty = true; }).observe(introStage);
addEventListener('resize', () => { introLayoutDirty = true; });
const eo2 = (x) => 1 - (1 - x) * (1 - x);
const tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), introTarget = V3();
function badgePose(b, q, t) {
  const u0 = THREE.MathUtils.clamp((q - FLY0 - b.userData.i * FLY_STEP) / FLY_DUR, 0, 1), u = reduced ? (u0 > 0 ? 1 : 0) : u0, d = b.userData;
  if (u < 0.6) introTarget.lerpVectors(d.from, d.peak, eo2(u / 0.6)); else introTarget.lerpVectors(d.peak, d.grid, ease((u - 0.6) / 0.4));
  // landed, it floats a little and leans toward the pointer
  const rest = u >= 1 && !reduced ? 1 : 0;
  introTarget.y += rest * Math.sin(t * 1.3 + d.i) * 0.025;
  tmpE.set((1 - u) * 0.7 + rest * introPtr.y * 0.22, (1 - u) * Math.PI * 1.6 * d.spin + rest * introPtr.x * 0.3, (1 - u) * 0.3 * d.spin);
  tmpQ.setFromEuler(tmpE); return u;
}
function poseIntroBadges(q, t) {
  const exit = ease(clamp01((q - SLIDE_AT[2]) / (BADGES_OUT - SLIDE_AT[2])));
  for (const b of INTRO.badges) {
    const u = badgePose(b, q, t), d = b.userData;
    b.visible = u > 0 && exit < 1;
    if (!b.visible) continue;
    if (!reduced) {
      introTarget.x += Math.cos(d.i * 2.4) * exit * 5;
      introTarget.y += Math.sin(d.i * 2.4) * exit * 3;
      introTarget.z -= exit * 9;
    }
    b.position.copy(introTarget);
    b.quaternion.copy(tmpQ);
    b.scale.setScalar(d.s);
    d.mats[0].opacity = d.mats[1].opacity = Math.min(1, u / 0.12) * (1 - exit);
  }
}

function renderIntro(room, rawDt) {
  adaptRes(rawDt);
  if (room > 0) {
    renderer.render(scene, camera);
    renderer.autoClear = false;
    renderer.clearDepth();
    introCurtainMat.opacity = 1 - room;
    if (room < 1) renderer.render(introCurtain, introCurtainCam);
  }
  introScene.background = room > 0 ? null : introBg;
  renderer.render(introScene, introCam);
  renderer.autoClear = true;
  INTRO.calls = renderer.info.render.calls + Number(room > 0 && room < 1);
  INTRO.drawn++;
}
function tintIntro() {
  introBg.set(css('--bg'));
  introCurtainMat.color.copy(introBg);
}
themeHooks.push(tintIntro);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', tintIntro);

let introSlideSet = -1;
function introFrame(rawDt) {
  if (route) {
    INTRO.on = false;
    veil.style.clipPath = '';
    return false;
  }
  const r = introEl.getBoundingClientRect(), H = innerHeight;
  if (r.top >= H) {
    INTRO.on = false;
    veil.style.opacity = '1';
    veil.style.clipPath = '';
    return true;
  }
  // Only the strip above the arriving intro still belongs to the hero.
  veil.style.opacity = r.top > 0 ? '1' : '0';
  veil.style.clipPath = r.top > 0 ? `inset(0 0 ${H - r.top}px 0)` : '';
  if (r.bottom <= 0) { INTRO.on = false; return false; }
  const pin = introPin.getBoundingClientRect();
  const q = clamp01(-r.top / Math.max(1, r.height - pin.height));
  INTRO.q = q;
  INTRO.on = q < 1;

  const slide = SLIDE_AT.filter((at) => q >= at).length;
  INTRO.slide = slide;
  if (slide !== introSlideSet) {
    introSlideSet = slide;
    introEl.dataset.slide = String(slide);
  }
  const end = ease(clamp01((q - 0.92) / 0.065));
  introEl.style.setProperty('--intro-finish-copy', 1 - end);
  introEl.toggleAttribute('data-finished', end >= 1);
  if (q >= 1) return false;

  if (!introBadgesStarted) {
    introBadgesStarted = true;
    buildBadges().catch((error) => console.warn('Intro badges', error));
  }
  loadIntroModels();
  if (introLayoutDirty) introLayout(pin);
  // The viewport offset moves the whole composition with the pin as it enters.
  if (pin.top !== 0) introCam.setViewOffset(innerWidth, H, 0, -pin.top, innerWidth, H);
  else introCam.clearViewOffset();
  introCam.updateMatrixWorld();

  const t = clock.elapsedTime, k = reduced ? 0 : damp(5, Math.min(rawDt, 0.05));
  introPtr.x += (introPtr.tx - introPtr.x) * k;
  introPtr.y += (introPtr.ty - introPtr.y) * k;
  const photoOut = ease(clamp01((q - 0.47) / 0.065)), st = introPhoto.style;
  st.setProperty('--po', 1 - photoOut);
  if (!reduced) {
    st.setProperty('--ry', `${-8 + introPtr.x * 9}deg`);
    st.setProperty('--rx', `${4 - introPtr.y * 7}deg`);
    st.setProperty('--ps', 1 - photoOut * 0.12);
    st.setProperty('--gx', `${50 + introPtr.x * 40}%`);
    st.setProperty('--gy', `${40 + introPtr.y * 40}%`);
  }
  poseIntroBadges(q, t);
  const work = 1 - ease(clamp01((q - 0.47) / (SLIDE_AT[1] - 0.47)));
  const flight = ease(clamp01((q - BADGES_OUT) / 0.035)) * (1 - ease(clamp01((q - (reduced ? 0.86 : 0.971)) / (reduced ? 0.12 : 0.019))));
  for (const model of INTRO.objects) poseIntroModel(model, q, Math.max(work, flight));
  introConnect(slide, q, pin);
  const room = labRoom.ready ? ease(clamp01((q - 0.82) / 0.17)) : 0;
  renderIntro(room, rawDt);
  return true;
}

// the ending: the contact card is the boot terminal again, and types its sign-off once, when it comes into view
const endCard = document.querySelector('#contact .endterm'), endPre = endCard && endCard.querySelector('.ascii');
if (endPre && reduced) endCard.parentElement.classList.add('typed');
else if (endPre) {
  const lines = endPre.innerHTML.split('\n'), prompt = '<b>charan@lab</b>:~$ ', cmd = './build --together';
  endPre.innerHTML = prompt + '<span class="cur"></span>';
  const show = (html) => { endPre.innerHTML = html + '<span class="cur"></span>'; };
  const type = (k) => { if (k <= cmd.length) { show(prompt + cmd.slice(0, k)); setTimeout(() => type(k + 1), 55); return; } line(1); };
  const line = (n) => { show(lines.slice(0, n + 1).join('\n')); if (n < lines.length - 1) setTimeout(() => line(n + 1), 90); else endCard.parentElement.classList.add('typed'); };
  new IntersectionObserver((es, ob) => { if (!es[0].isIntersecting) return; ob.disconnect(); setTimeout(() => type(0), 250); }, { threshold: 0.35 }).observe(endCard);
}
