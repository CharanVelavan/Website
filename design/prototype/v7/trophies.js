
// Four metal casts of the winning projects on a shelf on the right wall. The awards carousel's centre card turns the
// camera to its trophy; a click or tap on a trophy brings its card to the centre.
const TROPHY = window.__trophies = { items: [], w: 0, z: null, k: 0 };
const trophySec = document.getElementById('achievements');
// carousel order: NBUC (Bird's AI drone), AICTE (the emotion board), ITU (the UAV swarm), SIH (WaterBot)
const TROPHY_CASTS = [['ba_drone', 0xd8ac4a], ['de_board', 0xd8ac4a], ['sw_fleet', 0xc9ccd2], ['wb_boat', 0xb4774a]];
const TROPHY_X = 3.31, TROPHY_Y = 1.735, TROPHY_Z = [-0.6, -0.15, 0.3, 0.75], TROPHY_FIG = 0.2;
const trophyRay = new THREE.Raycaster(), trophyNdc = new THREE.Vector2();

function trophyPlate(card) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 96;
  const x = c.getContext('2d'), res = card?.querySelector('.res')?.textContent || '', name = card?.querySelector('h3')?.textContent || '';
  x.fillStyle = '#b8924a'; x.fillRect(0, 0, 512, 96);
  x.fillStyle = '#2a1d0c'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '600 34px Switzer, system-ui, sans-serif'; x.fillText(res.toUpperCase(), 256, 32, 480);
  x.font = '500 24px Switzer, system-ui, sans-serif'; x.fillText(name, 256, 70, 480);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.028), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
}

function buildTrophies() {
  const env = labRoom.env, cards = [...document.querySelectorAll('#achievements .win')];
  const wood = new THREE.MeshStandardMaterial({ color: 0x6e4a2e, roughness: 0.55, envMap: env, envMapIntensity: 0.6 });
  const stone = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.35, metalness: 0.2, envMap: env });
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 1.8), wood);
  shelf.position.set(3.33, TROPHY_Y - 0.015, 0.075);
  const group = new THREE.Group(); group.name = 'trophy-shelf'; group.add(shelf); scene.add(group);
  TROPHY_CASTS.forEach(([node, color], i) => {
    const holder = new THREE.Group(); holder.name = 'trophy-' + i; holder.userData.k = i;
    holder.position.set(TROPHY_X, TROPHY_Y, TROPHY_Z[i]); holder.rotation.y = -Math.PI / 2;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.06, 32), stone); base.position.y = 0.03; holder.add(base);
    const plate = trophyPlate(cards[i]); plate.position.set(0, 0.03, 0.0805); plate.rotation.x = -0.12; holder.add(plate);
    const src = labRoom.nodes[node];
    if (src) {
      // a clone of the baked exhibit, cast in metal; renamed so the room's animation mixer never binds to it
      const fig = src.clone(true), metal = new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: 0.28, envMap: env, envMapIntensity: 1.25 });
      fig.traverse((o) => { o.name = 'trophy-' + o.name; if (o.isMesh) { o.material = metal; o.castShadow = o.receiveShadow = false; } });
      fig.position.set(0, 0, 0); fig.quaternion.identity(); fig.scale.setScalar(1); fig.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(fig), size = box.getSize(V3()), s = TROPHY_FIG / Math.max(size.x, size.y, size.z);
      fig.scale.setScalar(s);
      fig.position.set(-(box.min.x + box.max.x) / 2 * s, 0.06 - box.min.y * s, -(box.min.z + box.max.z) / 2 * s);
      holder.add(fig);
    }
    group.add(holder); TROPHY.items.push(holder);
  });
  // compile the new shaders now, not on the first frame that looks at the shelf
  warmRoom(group);
  document.body.classList.add('trophy-on');
  readScroll();
  awCarousel?.onCentre((k) => { TROPHY.k = k; });
  TROPHY.k = awCarousel?.index || 0;
  const hit = (e) => {
    const r = renderer.domElement.getBoundingClientRect();
    trophyNdc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    trophyRay.setFromCamera(trophyNdc, camera);
    // a sphere round each trophy (they stay on the shelf), so a small one is easy to hit with a finger
    TROPHY.balls ||= TROPHY.items.map((o) => { const s = new THREE.Box3().setFromObject(o).getBoundingSphere(new THREE.Sphere()); s.radius *= 1.15; return s; });
    let k = -1, bd = Infinity;
    TROPHY.balls.forEach((s, i) => { const at = trophyRay.ray.intersectSphere(s, V3()); if (at && at.distanceTo(trophyRay.ray.origin) < bd) { bd = at.distanceTo(trophyRay.ray.origin); k = TROPHY.items[i].userData.k; } });
    return k;
  };
  // the chapter lies over the canvas, so its see-through top takes the clicks
  const free = (e) => TROPHY.w > 0.5 && !e.target.closest('a, button, h2, .wins, .win');
  trophySec.addEventListener('click', (e) => { if (!free(e)) return; const k = hit(e); if (k >= 0) awCarousel?.go(k); });
  trophySec.addEventListener('pointermove', (e) => { trophySec.style.cursor = free(e) && hit(e) >= 0 ? 'pointer' : ''; });
}

// called by homeFrame after routeFrame with the camera it would use; returns the camera to use
function trophyFrame(dt, t, cam) {
  if (layId !== 'lab' || !labRoom.ready || !labRoom.env || !trophySec) return cam;
  if (!TROPHY.items.length) buildTrophies();
  const r = trophySec.getBoundingClientRect(), H = innerHeight;
  const w = TROPHY.w = THREE.MathUtils.smoothstep((Math.min(r.bottom, H) - Math.max(r.top, 0)) / H, 0.35, 0.85);
  if (w <= 0) { TROPHY.z = null; return cam; }
  const goal = TROPHY_Z[TROPHY.k] ?? TROPHY_Z[0];
  TROPHY.z = TROPHY.z === null || reduced ? goal : TROPHY.z + (goal - TROPHY.z) * damp(4, dt);
  const e = w * w * (3 - 2 * w);
  // from 1.6 m out, looking a little below the trophy, so it sits in the top fifth of the screen above the cards
  return { pos: lerpV(cam.pos, V3(TROPHY_X - 1.6, 1.75, TROPHY.z), e), look: lerpV(cam.look, V3(TROPHY_X, 1.51, TROPHY.z), e) };
}
