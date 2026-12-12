import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Bake each rigid assembly into one draw call. Keep the joints and the two
// instanced track belts from the original CAD model.
const finishes = {
  rgb_faf9f5: 0xe4ebf9, rgb_f0ede6: 0xe4ebf9, rgb_131312: 0x171b24,
  rgb_d97757: 0x174bff, rgb_c71d1d: 0x174bff, rgb_ccaa3c: 0x3885ff,
  rgb_133c45: 0x090f1a, rgb_c73cc7: 0x202330,
};

function assemble(model) {
  const groups = new Map();
  const finish = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.46, metalness: 0.14 });
  const color = new THREE.Color();
  model.traverse((part) => {
    if (!part.isMesh) return;
    const { geometry, material, parent } = part;
    const paint = finishes[material.name];
    if (paint) color.setHex(paint);
    else color.setScalar(Math.max(0.014, material.color.g * 0.85));
    if (part.isInstancedMesh) {
      if (!geometry.attributes.normal) geometry.computeVertexNormals();
      part.material = new THREE.MeshStandardMaterial({ color: 0x242833, roughness: 0.78 });
      return;
    }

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
    parent.add(new THREE.Mesh(joined, finish));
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
  for (const [r, color] of [[0, "#050912"], [0.46, "#081941"], [0.55, "#2375ff"],
    [0.59, "#92e1ff"], [0.65, "#50aeff"], [0.7, "#155bff"], [0.92, "#05102b"], [1, "#050810"]]) {
    iris.addColorStop(r, color);
  }
  ctx.fillStyle = iris;
  ctx.beginPath();
  ctx.arc(128, 128, 128, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(98, 92, 12, 0, Math.PI * 2);
  ctx.fill();
}

function waveform(ctx) {
  ctx.fillStyle = "#080e19";
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = "#519aff";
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
        vec2 p = max(abs(vUv) - vec2(.19,.12), 0.);
        float d = dot(p,p);
        gl_FragColor = vec4(.025,.05,.11, .7*exp(-70.*d) + .23*exp(-8.*d));
      }`,
  });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.15), mat);
  plane.rotation.x = -Math.PI / 2;
  plane.position.set(-parent.position.x * 0.4, -0.044, 0);
  parent.add(plane);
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
    const t = THREE.MathUtils.smoothstep(progress, 0, 1);
    model.rotation.y = angle + t * 1.27;
    model.scale.setScalar(1 - 0.28 * t);
    model.position.y = -0.119 - t * 0.001;
    neck.position.y = 0.142 + t * 0.075;
    neck.rotation.y = 0.17 + lookX * 0.25 - t * 0.32;
    tilt.rotation.z = 0.075 - lookY * 0.12;
    for (const { track, arm, lcd, sign } of sides) {
      track.position.z = sign * (0.079 + t * 0.057);
      arm.position.z = sign * (0.0845 + t * 0.087);
      arm.position.y = 0.116 + t * 0.023;
      lcd.position.z = sign * (0.046 + t * 0.022);
      lcd.position.y = 0.06015 + t * 0.033;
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
  if (!gl) return;
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 3);
  camera.position.set(0.54, 0.24, -0.405);
  camera.lookAt(0, 0, 0);
  const scene = new THREE.Scene();
  const key = new THREE.DirectionalLight(0xffffff, 2.15);
  key.position.set(5, 5, 2);
  const rim = new THREE.DirectionalLight(0xb4d4ff, 1.75);
  rim.position.set(-3, 2, -4);
  scene.add(key, rim, new THREE.HemisphereLight(0xffffff, 0xa2b1cc, 1.34));

  const decoder = new DRACOLoader().setDecoderPath("/vendor/three/examples/jsm/libs/draco/gltf/");
  decoder.setWorkerLimit(2);
  const figure = canvas.closest("figure");
  const intro = figure.previousElementSibling;
  const story = figure.nextElementSibling;
  let pose, frame, last, drag, disposed = false, visible = false;
  let turn = 0, angle = 0, x = 0, y = 0, targetX = 0, targetY = 0;

  // Render on demand. Once the neck and turntable settle there is no idle loop.
  function render(now) {
    frame = null;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    const distance = story.getBoundingClientRect().top - intro.getBoundingClientRect().top;
    const progress = distance > 0 ? (figure.getBoundingClientRect().top - intro.getBoundingClientRect().top) / distance : 0;
    x = THREE.MathUtils.damp(x, targetX, 7, dt);
    y = THREE.MathUtils.damp(y, targetY, 7, dt);
    angle = THREE.MathUtils.damp(angle, turn, 12, dt);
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
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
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

  new GLTFLoader().setDRACOLoader(decoder).loadAsync("/models/deskbot/deskbot.glb")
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
    dispose(scene);
    renderer.dispose();
  };
}
