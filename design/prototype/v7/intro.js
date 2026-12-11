
// The intro: who I am in three scroll steps; the logos are 3D badges that fly at you and land in a grid.
// It draws its own small scene on the lab's canvas while it is on screen (frame.js asks introFrame first). The veil, which
// hides the canvas at the hero, is clipped to below the intro, so the badges scroll away with the page.
const introEl = document.getElementById('intro'), introPhoto = document.getElementById('introPhoto');
const introScene = new THREE.Scene(), introCam = new THREE.PerspectiveCamera(35, 1, 0.1, 80);
introCam.position.set(0, 0, 10);
introScene.add(new THREE.HemisphereLight(0xffffff, 0x3a4560, 1.5));
const introKey = new THREE.DirectionalLight(0xffffff, 2.4); introKey.position.set(3, 4, 7); introScene.add(introKey);
const introRim = new THREE.DirectionalLight(0x9fb8ff, 1.2); introRim.position.set(-5, -2, 3); introScene.add(introRim);
const INTRO = { q: 0, slide: 0, badges: [], cam: introCam, drawn: 0, on: false };
// the steps: who (to 0.3), what (to 0.58), where (the badges fly in from 0.58 and have all landed by 0.96)
const SLIDE_AT = [0.3, 0.58], FLY0 = 0.58, FLY_STEP = 0.03, FLY_DUR = 0.2;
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
  introLayout();
}
// the badges land in the part of the screen the words leave free
function introLayout() {
  const W = innerWidth, H = innerHeight, k = 2 * introCam.position.z * Math.tan(THREE.MathUtils.degToRad(introCam.fov / 2)) / H; // metres per pixel at z = 0
  introCam.aspect = W / H; introCam.updateProjectionMatrix();
  const foot = introEl.querySelector('.intro-foot').getBoundingClientRect(), head = introEl.querySelector('.islide[data-s="2"] .ihead').getBoundingClientRect();
  const copy = introEl.querySelector('.intro-copy').getBoundingClientRect(), pin = introEl.querySelector('.intro-pin').getBoundingClientRect();
  let R;
  if (W > 860 && !matchMedia('(max-height: 500px) and (orientation: landscape)').matches) R = { l: copy.right + 32, r: W - 24, t: pin.top + 100, b: pin.top + (foot.top - pin.top) - 16 };
  else if (W > H) R = { l: W * 0.5, r: W - 16, t: pin.top + 70, b: pin.top + (foot.top - pin.top) - 10 };
  else R = { l: 22, r: W - 22, t: pin.top + (head.bottom - pin.top) - 18 + 16, b: pin.top + (foot.top - pin.top) - 14 };
  R.t -= pin.top; R.b -= pin.top;
  const n = INTRO.badges.length, gap = 0.26, rw = R.r - R.l, rh = R.b - R.t;
  // the column count that gives the biggest badges
  let best = { s: 0, c: 1 };
  for (let c = 1; c <= 4; c++) { const rows = Math.ceil(n / c), s = Math.min(rw / (c * BADGE.w + (c - 1) * gap), rh / (rows * BADGE.h + (rows - 1) * gap)); if (s > best.s) best = { s, c }; }
  const sc = Math.min(1.25, best.s * k), cols = best.c, rows = Math.ceil(n / cols);
  const cx = ((R.l + R.r) / 2 - W / 2) * k, cy = -((R.t + R.b) / 2 - H / 2) * k;
  INTRO.badges.forEach((b, i) => {
    const row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols), col = i - row * cols;
    const x = cx + (col - (inRow - 1) / 2) * (BADGE.w + gap) * sc, y = cy - (row - (rows - 1) / 2) * (BADGE.h + gap) * sc;
    const a = i * 2.4, u = b.userData; u.s = sc; u.grid.set(x, y, 0);
    // on the way in each one passes close in front of you, a little off centre
    u.peak.set(x * 0.3 + Math.cos(a) * 0.5, y * 0.3 + Math.sin(a) * 0.35, 6.3);
  });
}
addEventListener('resize', () => { if (INTRO.badges.length) introLayout(); });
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
// the About panel
const aboutEl = document.getElementById('about'), aboutBtn = document.getElementById('aboutBtn');
aboutBtn.addEventListener('click', () => { aboutEl.showModal(); track('about_open', {}); });
aboutEl.addEventListener('click', (e) => { if (e.target === aboutEl || e.target.closest('[data-close-about]')) aboutEl.close(); });
aboutEl.addEventListener('close', () => aboutBtn.focus({ preventScroll: true }));
themeHooks.push(() => { introScene.background = new THREE.Color(css('--bg')); });
introScene.background = new THREE.Color(css('--bg'));
buildBadges();

// one frame of the intro; true when it drew (the lab then has nothing to draw: the intro fills the screen above the hero)
let introSlideSet = -1, introLast = '';
function introFrame(rawDt) {
  const r = introEl.getBoundingClientRect(), H = innerHeight, on = r.bottom > 0 && !route;
  if (!on) { if (INTRO.on) { INTRO.on = false; veil.style.clipPath = ''; } return false; }
  INTRO.on = true;
  const q = THREE.MathUtils.clamp(-r.top / Math.max(1, r.height - H), 0, 1); INTRO.q = q;
  const slide = q < SLIDE_AT[0] ? 0 : q < SLIDE_AT[1] ? 1 : 2;
  if (slide !== introSlideSet) { introSlideSet = slide; introEl.dataset.slide = String(slide); clearTimeout(INTRO.lay); INTRO.lay = setTimeout(introLayout, 700); }
  const dt = Math.min(rawDt, 0.05), t = clock.elapsedTime, k = reduced ? 1 : damp(10, dt);
  introPtr.x += (introPtr.tx - introPtr.x) * damp(5, dt); introPtr.y += (introPtr.ty - introPtr.y) * damp(5, dt);
  // the photo turns with the pointer and the scroll, and steps back as the badges come
  const out = THREE.MathUtils.clamp((q - 0.5) / 0.1, 0, 1);
  const v = reduced ? `0|0|0|1|${1 - out}` : `${(-8 + introPtr.x * 9 - (q - 0.25) * 16).toFixed(2)}|${(4 - introPtr.y * 7).toFixed(2)}|${(-out * 40).toFixed(1)}|${(1 - out * 0.12).toFixed(3)}|${(1 - out).toFixed(3)}`;
  if (v !== introLast) {
    introLast = v; const [ry, rx, py, ps, po] = v.split('|'), st = introPhoto.style;
    st.setProperty('--ry', ry + 'deg'); st.setProperty('--rx', rx + 'deg'); st.setProperty('--py', py + 'px'); st.setProperty('--ps', ps); st.setProperty('--po', po);
    st.setProperty('--gx', (50 + introPtr.x * 40).toFixed(1) + '%'); st.setProperty('--gy', (40 + introPtr.y * 40).toFixed(1) + '%');
  }
  // the canvas shows above the intro's end; past it the veil covers the hero as before
  const clip = `inset(${Math.max(0, Math.round(r.bottom))}px 0 0 0)`; if (veil.style.clipPath !== clip) veil.style.clipPath = clip;
  // the badges scroll away with the page once the intro has passed
  const kpx = 2 * introCam.position.z * Math.tan(THREE.MathUtils.degToRad(introCam.fov / 2)) / H;
  introCam.position.y = -Math.max(0, H - r.bottom) * kpx;
  for (const b of INTRO.badges) {
    const u = badgePose(b, q, t), d = b.userData;
    b.visible = u > 0; if (!b.visible) { b.position.copy(d.from); continue; }
    b.position.lerp(introTarget, k); b.quaternion.slerp(tmpQ, k); b.scale.setScalar(d.s);
    const o = Math.min(1, u / 0.12); d.mats[0].opacity = d.mats[1].opacity = o;
  }
  adaptRes(rawDt);
  renderer.render(introScene, introCam); INTRO.drawn++;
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
