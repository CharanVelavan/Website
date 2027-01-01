// Meet Charan: the photo and five floating 3D objects, drawn into the lab's canvas on the plain page background.
// As the page leaves, the objects drift up and fade.
const introEl = document.getElementById('intro'), introPhoto = document.getElementById('introPhoto');
const introPin = introEl.querySelector('.intro-pin'), introStage = introEl.querySelector('.intro-stage');
const introScene = new THREE.Scene(), introCam = new THREE.PerspectiveCamera(38, 1, camera.near, camera.far);
introScene.environment = scene.environment;
const introBg = new THREE.Color(css('--bg'));
introCam.position.set(0, 0, 10);
const introSky = new THREE.HemisphereLight(0xffffff, 0xaab4c4, 1.5);
introScene.add(introSky);
const introKey = new THREE.DirectionalLight(0xffffff, 2.2); introKey.position.set(-0.6, 1.4, 0.9); introScene.add(introKey);
const introRim = new THREE.DirectionalLight(0xffffff, 0.6); introRim.position.set(0.8, 0.5, -0.6); introScene.add(introRim);
const INTRO = { q: 0, objects: [], cam: introCam, drawn: 0, calls: 0, on: false };
let introLayoutDirty = true;
const introPtr = { x: 0, y: 0, tx: 0, ty: 0 };
addEventListener('pointermove', (e) => { if (route || reduced) return; introPtr.tx = e.clientX / innerWidth * 2 - 1; introPtr.ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });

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
  introLayoutDirty = false;
}
new ResizeObserver(() => { introLayoutDirty = true; }).observe(introStage);
addEventListener('resize', () => { introLayoutDirty = true; });

function renderIntro() {
  introScene.background = introBg;
  renderer.render(introScene, introCam);
  INTRO.calls = renderer.info.render.calls;
  INTRO.drawn++;
}
function tintIntro() { introBg.set(css('--bg')); }
themeHooks.push(tintIntro);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', tintIntro);

// Only the opening advances time into scroll. Once interrupted or complete the
// two transitions are pure functions of the document position, in either direction.
const heroPin = hero.querySelector('.hero-pin');
const origin = document.createElement('div');
origin.className = 'intro-origin';
// The opening follows the load. Its clock counts from the start of the visit, or from when a tab opened in the background
// is first looked at: the glide waits until the greeting can be read (1.8 s after it is painted) and the objects have been
// there for 0.6 s, but never past 3.8 s. If the engine itself is later than that, the page stays where it is
const opening = { zero: 0, glide: 0, y: 0 }, OPEN_READ = 1800, OPEN_SEEN = 600, OPEN_LAST = 3800, OPEN_GLIDE = 900;
if (document.hidden) document.addEventListener('visibilitychange', () => { opening.zero = performance.now(); }, { once: true });
else if (performance.now() > OPEN_LAST) document.body.classList.remove('playing');
if (!reduced) {
  document.body.classList.add('lab-flow');
  introPhoto.replaceWith(origin);
  profile.querySelector('img').replaceWith(introPhoto);
  new ResizeObserver(() => {
    if (route) return;
    introLayoutDirty = true;
    heroPin.style.setProperty('--pin-top', Math.min(0, innerHeight - heroPin.offsetHeight) + 'px');
  }).observe(heroPin);
}
function playOpening(now) {
  if (!document.body.classList.contains('playing')) return;
  if (route || reduced || location.hash || Math.abs(scrollY - opening.y) > 2) {
    document.body.classList.remove('playing');
    return;
  }
  if (!opening.glide) {
    const painted = performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? opening.zero + 400;
    const seen = INTRO.objects.length === introModels.length && now - INTRO.loaded > OPEN_SEEN;
    if (now < painted + OPEN_READ || (!seen && now < opening.zero + OPEN_LAST)) return;
    opening.glide = now;
  }
  const k = clamp01((now - opening.glide) / OPEN_GLIDE);
  opening.y = Math.round(hero.offsetTop * ease(k));
  scrollTo({ top: opening.y, behavior: 'instant' });
  if (k === 1) document.body.classList.remove('playing');
}

function portraitFrame(top, q) {
  const arriving = q < 1, k = smoothstep(q, 0.25, 1), reveal = smoothstep(q, 0.52, 0.97);
  hero.classList.toggle('arriving', arriving);
  heroPin.style.transform = arriving ? 'translateY(' + -top + 'px)' : '';
  hero.style.setProperty('--reveal', reveal);
  hero.style.setProperty('--caption', 1 - smoothstep(q, 0.05, 0.28));
  dockScout(q >= 0.7);
  introEl.style.setProperty('--copy', 1 - smoothstep(q, 0.06, 0.34));
  if (introEl.inert !== (q > 0.3)) introEl.inert = q > 0.3;
  if (!arriving) {
    introPhoto.style.transform = introPhoto.style.width = introPhoto.style.height = '';
    return;
  }
  // The same image stays mounted in the profile. Interpolate its crop as well
  // as its position to preserve the face when the two cards have different ratios.
  const from = origin.getBoundingClientRect(), to = profile.getBoundingClientRect();
  const s = introPhoto.style;
  s.width = THREE.MathUtils.lerp(from.width, to.width, k) + 'px';
  s.height = THREE.MathUtils.lerp(from.height, to.height, k) + 'px';
  const dx = (from.left - to.left) * (1 - k), dy = (from.top - to.top) * (1 - k);
  s.transform = `translate3d(${dx}px,${dy}px,0)`;
}

function introFrame(rawDt) {
  if (route) { INTRO.on = false; document.body.classList.remove('playing'); return; }
  playOpening(performance.now());
  const top = hero.getBoundingClientRect().top, H = innerHeight;
  const q = reduced ? 0 : top < 0.5 ? 1 : clamp01(1 - top / introPin.offsetHeight);
  if (!reduced && (INTRO.q !== q || introLayoutDirty && q < 1)) portraitFrame(top, q);
  INTRO.q = q;
  if (reduced || q > 0.72) startCounts();
  const t = clock.elapsedTime, k = reduced ? 0 : damp(5, Math.min(rawDt, 0.05));
  introPtr.x += (introPtr.tx - introPtr.x) * k;
  introPtr.y += (introPtr.ty - introPtr.y) * k;
  if (q === 1) { INTRO.on = false; return; }
  const pin = introPin.getBoundingClientRect();
  INTRO.on = q < 0.55 && pin.bottom > 0 && pin.top < H;
  if (!INTRO.on) return;
  loadIntroModels();
  if (introLayoutDirty) introLayout(pin);
  if (pin.top !== 0) introCam.setViewOffset(innerWidth, H, 0, -pin.top, innerWidth, H);
  else introCam.clearViewOffset();
  introCam.updateMatrixWorld();
  const drift = smoothstep(q, 0.06, 0.55);
  for (const model of INTRO.objects) {
    const enter = smoothstep(performance.now() - model.userData.loaded, 0, 500);
    poseIntroModel(model, drift, enter, t);
  }
  introButtons(pin);
  FIELD.step(pin, q);
  if (stripTo(introEl)) renderIntro();
}

// Screen-space destinations come from the same camera and exhibit positions
// as picking. Read untransformed cells first, then write all the pictures.
const tilePoint = V3();
function tileFrame(flight) {
  const flying = flight > 0 && flight < 1;
  hero.classList.toggle('landed', flight === 1);
  const inactive = !reduced && (INTRO.q < 0.7 || flight > 0.03);
  if (hero.inert !== inactive) hero.inert = inactive;
  if (!flying && !hero.classList.contains('flying')) return;
  hero.classList.toggle('flying', flying);
  hero.style.setProperty('--labels', 1 - smoothstep(flight, 0, 0.26));
  const pictures = [...bento.querySelectorAll('.ph')];
  if (!flying) {
    for (const pic of pictures) pic.style.transform = pic.style.opacity = '';
    return;
  }
  const phone = narrow();
  const poses = pictures.map((pic, i) => {
    const cell = pic.closest('.cell'), id = cell.dataset.id;
    const r = cell.getBoundingClientRect(), w = pic.offsetWidth, h = pic.offsetHeight;
    // Only the last few rows are on screen when the tall phone grid pins.
    // Leave earlier photos above the viewport instead of pulling them back in.
    if (phone && (r.top + pic.offsetTop + h <= 0 || r.top + pic.offsetTop >= innerHeight)) return null;
    const k = smoothstep(flight, 0.014 * i, 0.91 + 0.009 * i);
    const exhibit = EXHIBITS[id];
    if (layId === 'lab' && exhibit) tilePoint.set(...exhibit.F);
    else plinthOf(id).holder.getWorldPosition(tilePoint);
    const target = project(tilePoint);
    const dx = (target.x - r.left - pic.offsetLeft - w / 2) * k;
    const dy = (target.y - r.top - pic.offsetTop - h / 2) * k - Math.sin(k * Math.PI) * 34;
    return { dx, dy, k };
  });
  pictures.forEach((pic, i) => {
    if (!poses[i]) { pic.style.transform = ''; pic.style.opacity = 0; return; }
    const { dx, dy, k } = poses[i];
    pic.style.transform = `translate3d(${dx}px,${dy}px,0) scale(${1 - 0.91 * k})`;
    pic.style.opacity = 1 - smoothstep(k, 0.83, 1);
  });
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

// The bot uses a small viewport in the existing canvas. Keep the still for Lite and while the GLB loads.
const heroScene = new THREE.Scene(), heroCam = new THREE.PerspectiveCamera(40, 1, 0.005, 4);
heroScene.environment = introScene.environment;
heroScene.add(introSky.clone(), introKey.clone(), introRim.clone());
heroCam.position.set(0, 0.27, 0.46);
heroCam.lookAt(0, 0.125, 0);
let heroBot;
// Like Scout, he watches the cursor, and looks around by himself once it has been still for 3 s. Touch has no cursor.
const heroAim = { k: 0, yaw: 0, pitch: 0, body: 0, near: 0, x: 0, y: 0, moved: -Infinity, t: 0 };
addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return;
  heroAim.x = e.clientX; heroAim.y = e.clientY; heroAim.moved = performance.now();
}, { passive: true });
document.documentElement.addEventListener('pointerleave', () => { heroAim.moved = -Infinity; });
function aimHeroBot(slot, t) {
  const a = heroAim, dt = Math.min(t - a.t, 0.05), r = slot.getBoundingClientRect();
  a.t = t;
  const dx = a.x - r.left - r.width / 2, dy = a.y - r.top - r.height * 0.3; // from his eyes
  const near = Math.abs(dx) < r.width / 2 && a.y > r.top && a.y < r.bottom;
  // he stays attentive while the cursor rests on him
  const awake = a.moved > -Infinity && (near || performance.now() - a.moved < 3000) && tileProgress < 0.26; // until the tile labels have faded
  a.k += ((awake ? 1 : 0) - a.k) * damp(awake ? 6 : 2, dt);
  if (!awake) return a;
  const reach = Math.max(r.width, 160); // how far in front of him the cursor is, in px
  const yaw = THREE.MathUtils.clamp(Math.atan2(dx, reach), -1.25, 1.25);
  const pitch = THREE.MathUtils.clamp(0.1 - Math.atan2(dy, reach) * 0.5, -0.349, 0.349);
  a.yaw += (yaw - a.yaw) * damp(9, dt);
  a.pitch += (pitch - a.pitch) * damp(9, dt);
  a.body += (yaw * 0.55 - a.body) * damp(4, dt); // the body follows the head
  a.near += (near - a.near) * damp(6, dt);
  return a;
}
function heroBotFrame(t) {
  if (!deskBots.model || (!reduced && INTRO.q < 0.8)) return;
  const slot = bento.querySelector('.bot-view');
  if (!stageView(slot, heroCam)) return;
  if (!heroBot) {
    heroBot = deskBotJoints(deskBotRig(deskBots.model.clone()), true);
    heroScene.add(heroBot.mount);
  }
  slot.classList.add('live-model');
  const scale = 1 - smoothstep(tileProgress, 0.84, 1);
  heroBot.mount.scale.setScalar(scale);
  heroBot.mount.position.y = 0.125 * (1 - scale);
  presentDeskBot(heroBot, t, tileProgress, introPtr.x, introPtr.y, aimHeroBot(slot, t));
  renderer.autoClear = false;
  renderer.clearDepth();
  renderer.render(heroScene, heroCam);
  renderer.autoClear = true;
}
