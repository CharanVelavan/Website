import * as THREE from "three";
import { ground, radius, rampHeight, ramps, rocks } from "./physics.js";

// Keep repeated scenery to one draw per shape, including shadows.
function scatter(scene, shape, items) {
  const material = new THREE.MeshStandardMaterial({ flatShading: true });
  const mesh = new THREE.InstancedMesh(shape, material, items.length);
  const pose = new THREE.Object3D();
  items.forEach(([x, y, z, width, height, color], i) => {
    pose.position.set(x, y, z);
    pose.rotation.y = i * 1.79;
    pose.scale.set(width, height, width);
    pose.updateMatrix();
    mesh.setMatrixAt(i, pose.matrix);
    mesh.setColorAt(i, new THREE.Color(color));
  });
  mesh.castShadow = mesh.receiveShadow = true;
  scene.add(mesh);
}

function paint(x, z, color) {
  const r = Math.hypot(x, z);
  const lift = rampHeight(x, z);
  if (lift) {
    const ramp = ramps.find((item) => Math.abs(x - item.x) < 0.72 && Math.abs(z - item.z) < 0.72);
    const side = Math.abs(ramp.across ? z - ramp.z : x - ramp.x);
    const along = Math.abs(ramp.across ? x - ramp.x : z - ramp.z);
    if (side > 0.24 && side < 0.32) return color.setHex(0x1a4be0);
    if (side < 0.22 && Math.abs(along - side * 0.6 - 0.39) < 0.04) return color.setHex(0xffffff);
    return color.setHex(0x9babba);
  }
  if (Math.abs(r - radius) < 0.04) return color.setHex(0xf8f8ee);
  const path = Math.min(Math.abs(x + 0.13 * Math.sin(z * 2)), Math.abs(r - 2.05));
  const shade = 0.96 + 0.055 * Math.sin(6 * x + z) * Math.cos(8 * z) + 0.04 * Math.cos(x * 125 + z * 32);
  return color.setHex(path < 0.34 ? 0xe1c9a2 : r < 4 ? 0x9dbc78 : 0x709565).multiplyScalar(shade);
}

export function landscape(scene) {
  const geometry = new THREE.PlaneGeometry(11, 11, 320, 320).rotateX(-Math.PI / 2);
  const points = geometry.attributes.position;
  const colors = new Float32Array(points.count * 3);
  const color = new THREE.Color();
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i), z = points.getZ(i);
    points.setY(i, ground(x, z));
    paint(x, z, color).toArray(colors, i * 3);
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const field = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true }));
  field.receiveShadow = true;
  scene.add(field);

  const stones = rocks.map(([x, z, size]) => [x, ground(x, z), z, size, size * 1.15, 0x758395]);
  scatter(scene, new THREE.DodecahedronGeometry(1), stones);

  const posts = [], trunks = [], branches = [], peaks = [];
  for (let i = 0; i < 56; i++) {
    const angle = i * Math.PI * 2 / 56;
    const x = radius * Math.cos(angle), z = radius * Math.sin(angle);
    posts.push([x, ground(x, z) + 0.05, z, 0.022, 0.135, i % 2 ? 0xf5f8ff : 0x1a4be0]);
  }
  for (let i = 0; i < 92; i++) {
    const angle = i * 2.39996;
    // Leave the chase camera a full orbit outside the course boundary.
    const r = 5.14 + 0.24 * Math.sin(2.8 * i);
    const x = r * Math.cos(angle), z = r * Math.sin(angle);
    const y = ground(x, z), h = 0.75 + 0.34 * Math.sin(4.35 * i);
    trunks.push([x, y + h * 0.14, z, h * 0.045, h * 0.46, 0x715542]);
    branches.push([x, y + h * 0.55, z, h * 0.31, h * 0.7, 0x306b55],
      [x, y + h * 0.81, z, h * 0.23, h * 0.61, 0x427e61]);
    if (i < 36) peaks.push([x * 1.9, -0.7, z * 1.9, 2.9, 2.1 + Math.sin(i * 4), 0x7190a0]);
  }
  scatter(scene, new THREE.CylinderGeometry(1, 1, 1, 8), posts);
  scatter(scene, new THREE.CylinderGeometry(1, 1, 1, 6), trunks);
  scatter(scene, new THREE.ConeGeometry(1, 1, 7), branches);
  scatter(scene, new THREE.IcosahedronGeometry(1, 1), peaks);

  const sky = new THREE.HemisphereLight(0xf3f9ff, 0xd2c5ac, 1.8);
  const sun = new THREE.DirectionalLight(0xfff2d8, 2.1);
  sun.position.set(-3, 5, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, { left: -4, right: 4, bottom: -4, top: 4, near: 0.1, far: 14 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.003;
  scene.add(sky, sun);

  return (dark) => {
    scene.background = new THREE.Color(dark ? 0x162637 : 0xc6e7ff);
    scene.fog = new THREE.Fog(scene.background, 2.8, 11);
    sky.intensity = dark ? 1.05 : 1.8;
    sky.color.setHex(dark ? 0x94bbff : 0xf3f9ff);
    sun.intensity = dark ? 1.15 : 2.1;
    sun.color.setHex(dark ? 0xc3d9ff : 0xfff2d8);
  };
}
