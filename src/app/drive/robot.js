import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { ground } from "./physics.js";

// Batch the hundreds of rigid CAD parts within each joint. Keep the animated
// belts, sprockets, translucent parts and joint transforms intact.
function batchParts(model) {
  const groups = new Map();
  model.updateMatrixWorld();
  model.traverse((part) => {
    if (!part.isMesh) return;
    part.castShadow = true;
    if (part.isInstancedMesh || part.children.length || part.material.transparent ||
        part.name.startsWith("db_sprocket_drive_")) return;
    const { roughness, metalness } = part.material;
    const key = [part.parent.uuid, roughness, metalness, !!part.geometry.attributes.normal].join("/");
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(part);
  });
  for (const parts of groups.values()) {
    if (parts.length < 2) continue;
    const geometries = parts.map((part) => {
      const geometry = part.geometry.clone().applyMatrix4(part.matrix);
      const colors = new Float32Array(3 * geometry.attributes.position.count);
      for (let j = 0; j < colors.length; j += 3) part.material.color.toArray(colors, j);
      geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
      return geometry;
    });
    const combined = mergeGeometries(geometries);
    if (!combined) continue;
    const paint = parts[0].material.clone();
    paint.color.setHex(0xffffff);
    paint.vertexColors = true;
    const mesh = new THREE.Mesh(combined, paint);
    mesh.castShadow = true;
    parts[0].parent.add(mesh);
    parts.forEach((part) => part.removeFromParent());
  }
}

// The GLB stores mirrored, closed loops. Move the ground run toward -X on
// both sides. Links are identical, so only the fraction of an 8 mm pitch matters.
function track(model, side) {
  const belt = model.getObjectByName(`db_track_${side}_links`);
  const sprocket = model.getObjectByName(`db_sprocket_drive_${side}`);
  const matrix = new THREE.Matrix4(), rotation = new THREE.Quaternion();
  const position = new THREE.Vector3(), scale = new THREE.Vector3();
  const links = Array.from({ length: belt.count }, (_, i) => {
    belt.getMatrixAt(i, matrix);
    matrix.decompose(position, rotation, scale);
    return { p: position.clone(), q: rotation.clone() };
  });
  if (links[0].p.x < links[1].p.x) links.reverse();
  belt.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  let phase = 0;
  return (distance) => {
    if (!distance) return;
    sprocket.rotation.z -= distance / 0.03;
    phase = THREE.MathUtils.euclideanModulo(phase + distance / 0.008, 1);
    for (let i = 0; i < links.length; i++) {
      const a = links[i], b = links[(i + 1) % links.length];
      position.lerpVectors(a.p, b.p, phase);
      rotation.slerpQuaternions(a.q, b.q, phase);
      belt.setMatrixAt(i, matrix.compose(position, rotation, scale));
    }
    belt.instanceMatrix.needsUpdate = true;
  };
}

export function rig(model) {
  batchParts(model);
  const left = track(model, "l"), right = track(model, "r");
  const pan = model.getObjectByName("db_neck_pan");
  const tilt = model.getObjectByName("db_neck_tilt");
  const eyes = ["l", "r"].map((side) => model.getObjectByName(`db_eye_${side}`));
  const forward = new THREE.Vector3(), up = new THREE.Vector3(), lateral = new THREE.Vector3();
  const basis = new THREE.Matrix4();

  return (bot, dt) => {
    const { x, z, yaw } = bot;
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const height = (along, across) => ground(x + c * along + s * across, z - s * along + c * across);
    // Fit a contact plane to the four ends of the tread footprints.
    const fl = height(0.04, -0.079), fr = height(0.04, 0.079);
    const bl = height(-0.04, -0.079), br = height(-0.04, 0.079);
    forward.set(c, (fl + fr - bl - br) / 0.16, -s).normalize();
    lateral.set(s, (fr + br - fl - bl) / 0.316, c);
    up.crossVectors(lateral, forward).normalize();
    lateral.crossVectors(forward, up);
    model.position.set(x, (fl + fr + bl + br) / 4 + 0.001, z);
    model.quaternion.setFromRotationMatrix(basis.makeBasis(forward, up, lateral));
    left(bot.left * dt);
    right(bot.right * dt);
    const steer = (bot.right - bot.left) / 0.384;
    pan.rotation.y = steer * 0.65;
    tilt.rotation.z = -forward.y * 0.55;
    eyes.forEach((eye) => { eye.rotation.x = -steer * 0.18; });
  };
}
