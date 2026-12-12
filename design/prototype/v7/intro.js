// Meet Charan: the photo and five floating 3D objects, drawn into the lab's canvas on the plain page background.
// As the page leaves, the objects drift up and fade.
const introEl = document.getElementById('intro'), introPhoto = document.getElementById('introPhoto');
const introPin = introEl.querySelector('.intro-pin'), introStage = introEl.querySelector('.intro-stage');
const veil = document.getElementById('veil');
const introScene = new THREE.Scene(), introCam = new THREE.PerspectiveCamera(38, 1, camera.near, camera.far);
introScene.environment = scene.environment;
const introBg = new THREE.Color(css('--bg'));
introCam.position.set(0, 0, 10);
introScene.add(new THREE.HemisphereLight(0xffffff, 0x3a4560, 1.5));
const introKey = new THREE.DirectionalLight(0xffffff, 2.4); introKey.position.set(3, 4, 7); introScene.add(introKey);
const introRim = new THREE.DirectionalLight(0x9fb8ff, 1.2); introRim.position.set(-5, -2, 3); introScene.add(introRim);
const INTRO = { q: 0, objects: [], cam: introCam, drawn: 0, calls: 0, on: false };
// the objects drift and fade over the last part of the pinned scroll
const INTRO_DRIFT = 0.45;
let introLayoutDirty = true;
const introPtr = { x: 0, y: 0, tx: 0, ty: 0 };
addEventListener('pointermove', (e) => { if (!INTRO.on) return; introPtr.tx = e.clientX / innerWidth * 2 - 1; introPtr.ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });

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

function introFrame(rawDt) {
  if (route) {
    INTRO.on = false;
    veil.style.clipPath = '';
    return false;
  }
  const r = introEl.getBoundingClientRect(), H = innerHeight;
  if (r.top >= H) {
    INTRO.on = false;
    veil.style.opacity = '0';
    veil.style.clipPath = '';
    return true;
  }
  // Only the strip above the arriving intro still belongs to the hero.
  veil.style.opacity = '0';
  veil.style.clipPath = r.top > 0 ? `inset(0 0 ${H - r.top}px 0)` : '';
  if (r.bottom <= 0) { INTRO.on = false; return false; }
  const pin = introPin.getBoundingClientRect();
  const q = clamp01(-r.top / Math.max(1, r.height - pin.height));
  INTRO.q = q;
  INTRO.on = q < 1;
  loadIntroModels();
  if (introLayoutDirty) introLayout(pin);
  // The viewport offset moves the whole composition with the pin as it enters and leaves.
  if (pin.top !== 0) introCam.setViewOffset(innerWidth, H, 0, -pin.top, innerWidth, H);
  else introCam.clearViewOffset();
  introCam.updateMatrixWorld();

  const t = clock.elapsedTime, k = reduced ? 0 : damp(5, Math.min(rawDt, 0.05));
  introPtr.x += (introPtr.tx - introPtr.x) * k;
  introPtr.y += (introPtr.ty - introPtr.y) * k;
  const st = introPhoto.style;
  if (!reduced) {
    st.setProperty('--ry', `${-8 + introPtr.x * 9}deg`);
    st.setProperty('--rx', `${4 - introPtr.y * 7}deg`);
    st.setProperty('--gx', `${50 + introPtr.x * 40}%`);
    st.setProperty('--gy', `${40 + introPtr.y * 40}%`);
  }
  const drift = ease(clamp01((q - INTRO_DRIFT) / (1 - INTRO_DRIFT)));
  for (const model of INTRO.objects) poseIntroModel(model, drift, 1 - drift, t);
  introButtons(pin);
  if (stripTo(introEl)) renderIntro();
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

// The bot uses a small viewport in the existing canvas. Keep the still for Lite and while the GLB loads.
const heroScene = new THREE.Scene(), heroCam = new THREE.PerspectiveCamera(32, 1, 0.01, 4);
heroScene.environment = introScene.environment;
heroScene.add(introKey.clone(), introRim.clone());
heroCam.position.set(0, 0.23, 0.54);
heroCam.lookAt(0, 0.125, 0);
let heroBot;
function heroBotFrame(t) {
  if (!deskBots.model) return;
  const slot = bento.querySelector('.bot-view');
  if (!stageView(slot, heroCam)) return;
  if (!heroBot) {
    heroBot = deskBotRig(deskBots.model.clone());
    heroScene.add(heroBot);
  }
  slot.classList.add('live-model');
  heroBot.rotation.y = -0.4 + (reduced ? 0 : 0.18 * Math.sin(t * 0.8));
  renderer.autoClear = false;
  renderer.clearDepth();
  renderer.render(heroScene, heroCam);
  renderer.autoClear = true;
}
