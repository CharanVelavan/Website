import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const finishes = {
  rgb_faf9f5: 0xe4ebf9, rgb_f0ede6: 0xe4ebf9, rgb_131312: 0x0b101a,
  rgb_d97757: 0x124eef, rgb_c71d1d: 0x174bff,
  rgb_95c7db: 0x122442, rgb_133c45: 0x090f1a,
};

// Batch the exterior CAD meshes per joint. Retain the instanced treads.
function assemble(model) {
  const groups = new Map();
  const finish = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.29, metalness: 0.3, envMapIntensity: 0.54 });
  const color = new THREE.Color();
  model.traverse((part) => {
    if (!part.isMesh) return;
    const { geometry, material, parent } = part;
    if (part.isInstancedMesh) {
      material.dispose();
      part.material = new THREE.MeshStandardMaterial({ flatShading: true, color: 0x121825, roughness: 0.67, envMapIntensity: 0.37 });
      part.receiveShadow = true;
      return;
    }

    const paint = finishes[material.name];
    if (paint) color.setHex(paint);
    else color.setScalar(Math.max(0.014, material.color.g * 0.85));
    const baked = geometry.clone();
    part.updateMatrix();
    baked.applyMatrix4(part.matrix);
    if (!baked.attributes.normal) baked.computeVertexNormals();
    const colors = new Float32Array(baked.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i);
    baked.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    if (!groups.has(parent)) groups.set(parent, []);
    groups.get(parent).push({ part, baked });
  });
  for (const [parent, parts] of groups) {
    const joined = mergeGeometries(parts.map(({ baked }) => baked));
    const shell = new THREE.Mesh(joined, finish);
    shell.receiveShadow = shell.castShadow = true;
    parent.add(shell);
    for (const { part, baked } of parts) {
      part.removeFromParent();
      part.geometry.dispose();
      part.material.dispose();
      baked.dispose();
    }
  }
}

function screen(parent, x, y, z, width, height, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  draw(canvas.getContext("2d"));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const display = new THREE.Mesh(new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map, transparent: true }));
  display.rotation.y = Math.PI / 2;
  display.position.set(x, y, z);
  parent.add(display);
}

function eye(ctx) {
  const iris = ctx.createRadialGradient(128, 128, 0, 128, 128, 126);
  for (const [r, color] of [[0, "#030812"], [0.43, "#091733"], [0.53, "#1554fe"],
    [0.57, "#bde2ff"], [0.61, "#50aeff"], [0.72, "#125eff"], [0.88, "#071733"],
    [0.94, "#214798"], [0.96, "#060d1c"], [1, "#050810"]]) {
    iris.addColorStop(r, color);
  }
  ctx.fillStyle = iris;
  ctx.beginPath();
  ctx.arc(128, 128, 128, 0, Math.PI * 2);
  ctx.fill();
  const reflection = ctx.createLinearGradient(0, 0, 30, 146);
  reflection.addColorStop(0, "#e1f1ff91");
  reflection.addColorStop(1, "#5499ff00");
  ctx.fillStyle = reflection;
  ctx.beginPath();
  ctx.arc(128, 128, 107, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff";
  for (const [x, y, radius] of [[98, 94, 16], [128, 79, 5]]) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function waveform(ctx) {
  ctx.fillStyle = "#080e19";
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = "#80bdff";
  ctx.shadowColor = "#0059ff";
  ctx.shadowBlur = 12;
  for (let i = 0; i < 31; i++) {
    const h = 5 + 108 * Math.sin(Math.PI * i / 30) ** 2 * Math.cos(i * 0.35) ** 2;
    ctx.fillRect(22 + i * 7, 128 - h / 2, 4, h);
  }
}

// A soft contact shadow stays attached to each tread as they separate.
function shadow(parent) {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: `varying vec2 vUv;
      void main() {
        vUv = uv * 2. - 1.;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `varying vec2 vUv;
      void main() {
        vec2 p = max(abs(vUv) - vec2(.17,.11), 0.);
        float d = dot(p,p);
        gl_FragColor = vec4(.025,.05,.11, .79*exp(-28.*d) + .24*exp(-6.*d));
      }`,
  });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.15), mat);
  plane.rotation.x = -Math.PI / 2;
  plane.position.set(-parent.position.x, -0.044, 0);
  parent.add(plane);
}

// Lift and seat each part along its physical joint. Scrolling backwards
// retraces the same path, even if a visitor jumps straight to a section.
const { smoothstep, damp, clamp } = THREE.MathUtils;
function travel(t, lift, seat) {
  return smoothstep(t, lift, lift + 0.22) - smoothstep(t, seat, seat + 0.2);
}

function rig(model) {
  assemble(model);
  const part = (name) => model.getObjectByName(`db_${name}`);
  const neck = part("neck_pan");
  const tilt = part("neck_tilt");
  const sides = ["l", "r"].map((side, i) => {
    const sign = i ? 1 : -1;
    const track = part(`track_${side}`);
    const arm = part(`arm_${side}`);
    const lcd = part(`eye_${side}`);
    screen(lcd, 0.0342, 0, -sign * 0.0052, 0.035, 0.035, eye);
    shadow(track);
    return { track, arm, lcd, sign };
  });
  screen(part("root"), 0.0562, 0.088, 0, 0.085, 0.057, waveform);

  return (progress, angle, lookX, lookY) => {
    const separation = travel(progress, 0.01, 0.76);
    const yaw = smoothstep(progress, 0.03, 0.8);
    const glance = smoothstep(progress, 0.78, 1);
    const pan = travel(progress, 0.09, 0.68);
    const bracket = travel(progress, 0.06, 0.71);
    model.rotation.y = angle + yaw * 1.32;
    model.scale.setScalar(1 - separation * 0.31);
    model.position.y = -0.119 - separation * 0.006;
    neck.position.y = 0.142 + pan * 0.046;
    neck.rotation.y = 0.17 - 0.4 * yaw - 0.78 * glance + lookX * 0.19;
    tilt.position.y = 0.01485 + bracket * 0.034;
    tilt.rotation.z = 0.09 + 0.03 * separation - lookY * 0.11;
    for (const { track, arm, lcd, sign } of sides) {
      const delay = sign * 0.024;
      const chassis = travel(progress, 0.22 + delay, 0.48 - delay);
      const reach = travel(progress, 0.16 + delay, 0.58 - delay);
      const lens = travel(progress, 0.055 + delay, 0.76 - delay);
      track.position.z = sign * (0.079 + 0.065 * chassis);
      arm.position.z = sign * (0.0845 + 0.102 * reach);
      arm.position.y = 0.116 + 0.016 * reach;
      arm.rotation.z = 0.12 * reach;
      lcd.position.z = sign * (0.046 + 0.031 * lens);
      lcd.position.y = 0.06015 + 0.04 * lens;
      lcd.rotation.x = sign * 0.065 * lens + 0.035 * lookX;
    }
  };
}

function dispose(root) {
  root.traverse((object) => {
    object.geometry?.dispose();
    object.material?.map?.dispose();
    object.material?.dispose();
    if (object.isInstancedMesh) object.dispose();
  });
}

export function mountDeskBot(canvas, onReady) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!gl?.getExtension("EXT_color_buffer_float")) return;
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 3);
  camera.position.set(0.54, 0.24, -0.405);
  camera.lookAt(0, 0, 0);
  const scene = new THREE.Scene();
  // Pre-filter a studio's softboxes once, then sample the reflections as
  // the robot turns. Only the rigid outer shells cast into the shadow map.
  const room = new RoomEnvironment(renderer);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const studio = pmrem.fromScene(room, 0.03);
  scene.environment = studio.texture;
  pmrem.dispose();
  room.dispose();

  const key = new THREE.DirectionalLight(0xffffff, 2.1);
  key.position.set(0.65, 0.62, -0.21);
  key.castShadow = true;
  key.shadow.camera = new THREE.OrthographicCamera(-0.24, 0.24, 0.24, -0.24, 0.1, 1.6);
  key.shadow.mapSize.set(768, 768);
  key.shadow.normalBias = 0.0008;
  key.shadow.bias = -0.00025;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const rim = new THREE.DirectionalLight(0x9bc6ff, 1.3);
  rim.position.set(-5, 1, -2);
  scene.add(key, rim, new THREE.HemisphereLight(0xffffff, 0x9fb6dc, 0.23));

  const decoder = new DRACOLoader().setDecoderPath(process.env.VENDOR_BASE + "/three/examples/jsm/libs/draco/gltf/");
  decoder.setWorkerLimit(2);
  const figure = canvas.closest("figure");
  const story = figure.parentElement;
  let pose, frame, last, drag, disposed = false, visible = false;
  let turn = 0, angle = 0, x = 0, y = 0, targetX = 0, targetY = 0;

  // Render on demand. Once the neck and turntable settle there is no idle loop.
  function render(now) {
    frame = null;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    const bounds = story.getBoundingClientRect();
    const stage = figure.getBoundingClientRect();
    const progress = clamp((stage.top - bounds.top) / Math.max(1, bounds.height - stage.height), 0, 1);
    x = damp(x, targetX, 7, dt);
    y = damp(y, targetY, 7, dt);
    angle = damp(angle, turn, 12, dt);
    pose(progress, angle, x, y);
    renderer.render(scene, camera);
    if (Math.abs(targetX - x) + Math.abs(targetY - y) + Math.abs(angle - turn) > 0.001) request();
  }
  function request() {
    if (!visible || document.hidden) {
      cancelAnimationFrame(frame);
      frame = null;
    } else if (pose && !frame) {
      frame = requestAnimationFrame(render);
    }
  }
  function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    request();
  }
  function move(event) {
    if (drag) {
      turn = drag.angle - (event.clientX - drag.x) * 5 / canvas.clientWidth;
    } else {
      targetX = event.clientX * 2 / innerWidth - 1;
      targetY = event.clientY * 2 / innerHeight - 1;
    }
    request();
  }
  function keys(event) {
    if (event.key === "Home") turn = 0;
    else if (event.key === "ArrowRight") turn -= Math.PI / 8;
    else if (event.key === "ArrowLeft") turn += Math.PI / 8;
    else return;
    event.preventDefault();
    request();
  }

  const events = new AbortController();
  const options = { signal: events.signal };
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    request();
  });
  observer.observe(canvas);
  const size = new ResizeObserver(resize);
  size.observe(canvas);
  window.addEventListener("scroll", request, { ...options, passive: true });
  window.addEventListener("pointermove", move, options);
  document.addEventListener("visibilitychange", request, options);
  canvas.addEventListener("keydown", keys, options);
  canvas.addEventListener("pointerdown", (event) => {
    canvas.setPointerCapture(event.pointerId);
    drag = { angle: turn, x: event.clientX };
  }, options);
  canvas.addEventListener("lostpointercapture", () => { drag = null; }, options);

  new GLTFLoader().setDRACOLoader(decoder).loadAsync(process.env.MODELS_BASE + "/deskbot/deskbot-lite.glb")
    .then(({ scene: model }) => {
      if (disposed) return dispose(model);
      scene.add(model);
      pose = rig(model);
      resize();
      onReady(true);
    })
    .catch(() => { if (!disposed) onReady(false); })
    .finally(() => decoder.dispose());

  return () => {
    disposed = true;
    cancelAnimationFrame(frame);
    events.abort();
    size.disconnect();
    observer.disconnect();
    key.shadow.dispose();
    studio.dispose();
    dispose(scene);
    renderer.dispose();
  };
}
