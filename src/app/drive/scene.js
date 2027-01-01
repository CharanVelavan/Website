import * as THREE from "three";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { ground, rocks, startPose, step } from "./physics.js";
import { landscape } from "./terrain.js";
import { rig } from "./robot.js";

function dispose(root) {
  root.traverse((object) => {
    object.geometry?.dispose();
    object.material?.dispose();
    if (object.isInstancedMesh || object.isLight) object.dispose();
  });
}

export function mountCourse(canvas, controls, setStatus) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(48, 1, 0.015, 20);
  const light = landscape(scene);
  const dark = matchMedia("(prefers-color-scheme: dark)");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const bot = startPose();
  const draco = new DRACOLoader().setDecoderPath(process.env.VENDOR_BASE + "/three/examples/jsm/libs/draco/gltf/");
  let model, pose, frame, last, disposed = false;
  let heading = bot.yaw;

  function render(dt) {
    if (!model) return;
    pose(bot, dt);
    // Use the unwrapped heading so the camera follows across complete turns.
    heading = reduced.matches || !dt ? bot.yaw : THREE.MathUtils.damp(heading, bot.yaw, 7, dt);
    const distance = camera.aspect < 0.8 ? 0.96 : 0.76;
    const c = Math.cos(heading), s = Math.sin(heading);
    const x = bot.x - distance * c, z = bot.z + distance * s;
    const y = model.position.y;
    // Raise the sight line over a boulder when reversing or pivoting near it.
    let cameraY = Math.max(y + 0.42, ground(x, z) + 0.27);
    for (const [rx, rz, size] of rocks) {
      const behind = (bot.x - rx) * c - (bot.z - rz) * s;
      if (behind <= 0 || behind > distance + size) continue;
      const offset = Math.abs((bot.x - rx) * s + (bot.z - rz) * c);
      const overlap = THREE.MathUtils.smoothstep(size + 0.14 - offset, 0, 0.22);
      const top = ground(rx, rz) + 1.15 * size;
      const lift = (top - y - 0.14) * distance / Math.max(behind, 0.3);
      cameraY = Math.max(cameraY, y + 0.22 + overlap * lift);
    }
    camera.position.set(x, cameraY, z);
    camera.lookAt(bot.x + c * 0.36, y + 0.1, bot.z - s * 0.36);
    renderer.render(scene, camera);
  }

  function resize() {
    const { clientWidth, clientHeight } = canvas;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
    renderer.setSize(clientWidth, clientHeight, false);
    camera.aspect = clientWidth / Math.max(clientHeight, 1);
    camera.updateProjectionMatrix();
    render(0);
  }

  function theme() {
    const mode = document.documentElement.dataset.labTheme;
    light(mode === "dark" || (mode !== "light" && dark.matches));
    render(0);
  }

  function tick(now) {
    frame = null;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const { throttle, turn } = controls();
    if (reduced.matches && !throttle && !turn) {
      stop();
      return;
    }
    step(bot, throttle, turn, dt);
    if (!throttle && !turn && Math.abs(bot.left) + Math.abs(bot.right) < 0.001) {
      stop();
      return;
    }
    render(dt);
    frame = requestAnimationFrame(tick);
  }

  function drive() {
    if (!model || frame) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = null;
    bot.left = bot.right = 0;
    render(0);
  }

  const observer = new MutationObserver(theme);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-lab-theme"] });
  dark.addEventListener("change", theme);
  window.addEventListener("resize", resize);
  resize();
  theme();
  new GLTFLoader().setDRACOLoader(draco).loadAsync(process.env.MODELS_BASE + "/deskbot/deskbot.glb")
    .then(({ scene: robot }) => {
      if (disposed) return dispose(robot);
      pose = rig(robot);
      model = robot;
      scene.add(model);
      render(0);
      setStatus("");
      drive();
    })
    .catch((error) => {
      if (disposed) return;
      console.error("DeskBot model", error);
      setStatus("DeskBot couldn’t load. Reload the page to try again.");
    })
    .finally(() => draco.dispose());

  return {
    drive,
    stop,
    destroy() {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      dark.removeEventListener("change", theme);
      window.removeEventListener("resize", resize);
      dispose(scene);
      renderer.dispose();
    },
  };
}
