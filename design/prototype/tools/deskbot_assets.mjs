// From the site root: node design/prototype/tools/deskbot_assets.mjs
import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Box3, Matrix3, Matrix4, Quaternion, Vector3 } from 'three';

const out = fileURLToPath(new URL('../models/deskbot/', import.meta.url));
const source = fileURLToPath(new URL('../../../../Deskbot/', import.meta.url));
const models = join(source, 'outputs/deskbot_web/models');
const names = ['TorsoB10', 'InternalsB10', 'MountsB10', 'HeadB6', 'ArmsC', 'Drive', 'PowerBoard', 'BoughtParts'];
const internalAssets = new Set(['InternalsB10', 'MountsB10', 'PowerBoard', 'BoughtParts']);
const omitted = /^(FOV_Check|Charger_IP2326|PowerPCB_DB-PWR|PCB_(XH|VH|U1|U3|U4|K1|J11))/;
const repeated = /^Track_(Link_PETG|Pin_Steel)$/;

const liteSkin = {
  TorsoB10: /^(Torso_Shell|Chest_Bezel|Light_Bar|Side_Accent|Speaker_Membrane|Sensor_Window|Top_Cap|Rear_Door|USB_Plug|Filter_Pad)/,
  HeadB6: /^(Head_Pod|Tilt_Bracket|Head_Deck|Housing|Retaining_Ring|FacePlate|GlowRing|Sensor|VentModule|LCD_Glass|Brow_Fascia|Window_|Camera_Lens|Eye_Mount_Cup|TPU_Seal|Eye_Roll_Skirt)/,
  ArmsC: /^(Palm_[LR]|Palm_Lid|Finger_Pad|Thumb_[LR]|Thumb_Pad|Shoulder_Disc|Forearm_Shell|Forearm_Lid)/,
  Drive: /^(Track_(Link|Guard|Frame|LED)|Sprocket|Idler_[LR]|Wheel_Disc|Hub_Cap|Gear_Cover)/,
  InternalsB10: /^(EStop_16mm_head|Main_Switch_(lever|bushing))$/,
  BoughtParts: /^Chest_LCD_12030$/,
};
const internalGroups = [
  [/^Drive_Motor_L_/, 'Drive_Motor_L'], [/^Drive_Motor_R_/, 'Drive_Motor_R'],
  [/^Main_Switch_/, 'Main_Switch'], [/^EStop_16mm_/, 'EStop'],
  [/^ESP32_/, 'ESP32_DevKit'],
];
const bomMap = [
  [/^ESP32_DevKit$/, 'CTRL-01'],
  [/^Pi5$|^Pi_Active_Cooler$/, 'SBC-01'],
  [/^(AI_Kit_HAT_PCB|Hailo8L_M2_2242)$/, 'SBC-02'],
  [/^(LCD_Glass|LCD_PCB)_STANDIN$/, 'DSP-01'],
  [/^Chest_LCD_12030$/, 'DSP-02'],
  [/^Camera_(Module3_PCB|AF_Body|Lens|FPC_Connector)$/, 'CAM-01'],
  [/^(Amp_MAX98357A|Speaker_3968)$/, 'AUD-01'],
  [/^Drive_Motor_[LR]$/, 'DRV-01'],
  [/^(Track_Link_PETG|Track_Pin_Steel|Drive_Axle|Idler_Axle|Sprocket_Drive|684_|Pinion_17T|Gear_23T)/, 'MECH-01'],
  [/^Pan_Bearing_6804$/, 'MECH-02'],
  [/^(Tilt_Servo_MG996R|Roll_Servo_ES9051|Pan_Servo_MG90S|Shoulder_Servo_[LR]_MG90S|Gripper_Servo_9g_[LR]|Roll_Servo_9g_[LR])$/, 'ACT-01'],
  [/^(DRV8871_[LR]|PCA9685)$/, 'DRV-02'],
  [/^Battery_3S1P_21700$/, 'PWR-01'],
  [/^(Fuse_F0_holder|EStop|Main_Switch)$/, 'PWR-03'],
  [/^PowerBoard$/, 'PCB-01'],
];
const labels = {
  AI_Kit_HAT_PCB: 'AI Kit HAT board',
  Amp_MAX98357A: 'MAX98357A amplifier',
  Battery_3S1P_21700: '21700 battery pack',
  Chest_LCD_12030: 'Chest LCD',
  ESP32_DevKit: 'ESP32 DevKit',
  EStop: 'E-stop switch',
  Pi5: 'Raspberry Pi 5',
  PowerBoard: 'Power board',
  Speaker_3968: '3968 speaker',
};

const mm = 0.001;
const frame = new Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1);
const axes = frame.clone().scale(new Vector3().setScalar(mm));
const ground = axes.clone().setPosition(0, 8 * mm, 0);
const headPlacement = axes.clone().setPosition(0, 11 * mm, 0);
// The KiCad export is already in metres and has its own origin.
const boardPlacement = new Matrix4().makeTranslation(-89.8 * mm, (83.4 + 8) * mm, -72.5 * mm);
const inverseFrame = frame.clone().invert();
const toWorld = (xyz, matrix = ground) => new Vector3(...xyz).applyMatrix4(matrix);
const localTo = (matrix, point) =>
  new Matrix4().makeTranslation(-point.x, -point.y, -point.z).multiply(matrix);

await mkdir(out, { recursive: true });
const temporary = await mkdtemp(join(out, '.deskbot-build-'));
try {
  execFileSync('npm', [
    'install', '--prefix', temporary, '--cache', join(temporary, 'cache'), '--no-audit', '--no-fund',
    '@gltf-transform/core@4.2.1', '@gltf-transform/extensions@4.2.1', '@gltf-transform/functions@4.2.1',
    'draco3dgltf@1.5.7', 'meshoptimizer@0.24.0',
  ], { stdio: 'inherit' });
  const require = createRequire(join(temporary, 'package.json'));
  const { Document, NodeIO, PropertyType } = require('@gltf-transform/core');
  const { EXTMeshGPUInstancing, KHRDracoMeshCompression } = require('@gltf-transform/extensions');
  const { copyToDocument, dedup, draco, prune, simplify, weld } = require('@gltf-transform/functions');
  const { MeshoptSimplifier } = require('meshoptimizer');
  const codec = require('draco3dgltf');
  const io = new NodeIO().registerExtensions([EXTMeshGPUInstancing, KHRDracoMeshCompression])
    .registerDependencies({ 'draco3d.encoder': await codec.createEncoderModule() });
  const assets = await Promise.all(names.map(async name => [name, await io.read(join(models, name + '.glb'))]));
  const bom = await readFile(join(source, 'bom/bom_budget_inr.csv'), 'utf8');
  const bomIds = new Set(bom.trim().split(/\r?\n/).slice(1).map(line => line.split(',')[0]));

  async function build(lite) {
    const doc = new Document();
    const buffer = doc.createBuffer();
    const gpu = doc.createExtension(EXTMeshGPUInstancing).setRequired(true);
    const scene = doc.createScene('DeskBot R0 CONCEPT');
    const root = doc.createNode('db_root');
    const joints = new Map([[root, new Vector3()]]);
    const parts = [];
    const buckets = new Map();
    const instances = new Map();
    scene.addChild(root);

    function pivot(name, parent, point, axis) {
      const node = doc.createNode(name)
        .setTranslation(point.clone().sub(joints.get(parent)).toArray())
        .setExtras({ axis });
      parent.addChild(node);
      joints.set(node, point);
      return node;
    }

    const pan = pivot('db_neck_pan', root, toWorld([0, 0, 134]), [0, 1, 0]);
    const tilt = pivot('db_neck_tilt', pan, toWorld([2, 0, 145.85], headPlacement), [0, 0, -1]);
    const eye = {
      l: pivot('db_eye_l', tilt, toWorld([0, 46, 206], headPlacement), [1, 0, 0]),
      r: pivot('db_eye_r', tilt, toWorld([0, -46, 206], headPlacement), [1, 0, 0]),
    };
    const arm = {
      l: pivot('db_arm_l', root, toWorld([0, 84.5, 108]), [0, 0, -1]),
      r: pivot('db_arm_r', root, toWorld([0, -84.5, 108]), [0, 0, -1]),
    };
    const track = {
      l: pivot('db_track_l', root, toWorld([-33.35, 79, 36]), [0, 0, -1]),
      r: pivot('db_track_r', root, toWorld([33.35, -79, 36]), [0, 0, -1]),
    };
    const inside = lite ? null : doc.createNode('db_inside');
    if (inside) {
      root.addChild(inside);
      joints.set(inside, new Vector3());
    }

    function catalog(node, name, label) {
      const id = bomMap.find(([pattern]) => pattern.test(name))?.[1] ?? null;
      if (id && !bomIds.has(id)) throw new Error('Unknown BOM ID: ' + id);
      const humanName = name.replaceAll('_', ' ').replace(/ L$/, ' (left)').replace(/ R$/, ' (right)');
      parts.push({ node: node.getName(), label: label ?? labels[name] ?? humanName, bom: id });
    }

    function meshFor(name, entries) {
      const mesh = doc.createMesh(name);
      for (const batch of entries.values()) {
        const vertexCount = batch.reduce((sum, entry) => sum + entry.prim.getAttribute('POSITION').getCount(), 0);
        const indexCount = batch.reduce((sum, entry) => sum + entry.prim.getIndices().getCount(), 0);
        const positions = new Float32Array(vertexCount * 3);
        const normals = batch[0].prim.getAttribute('NORMAL') ? new Float32Array(vertexCount * 3) : null;
        const indices = new Uint32Array(indexCount);
        const vec = new Vector3();
        let vertex = 0;
        let index = 0;
        for (const { prim, matrix } of batch) {
          const position = prim.getAttribute('POSITION').getArray();
          const normal = prim.getAttribute('NORMAL')?.getArray();
          const normalMatrix = new Matrix3().getNormalMatrix(matrix);
          for (let i = 0; i < position.length; i += 3) {
            vec.fromArray(position, i).applyMatrix4(matrix).toArray(positions, vertex * 3 + i);
            if (normals) vec.fromArray(normal, i).applyNormalMatrix(normalMatrix).toArray(normals, vertex * 3 + i);
          }
          const sourceIndices = prim.getIndices().getArray();
          const flipped = matrix.determinant() < 0;
          for (let i = 0; i < sourceIndices.length; i += 3) {
            indices[index++] = vertex + sourceIndices[i];
            indices[index++] = vertex + sourceIndices[i + (flipped ? 2 : 1)];
            indices[index++] = vertex + sourceIndices[i + (flipped ? 1 : 2)];
          }
          vertex += position.length / 3;
        }
        const primitive = doc.createPrimitive().setMaterial(batch[0].material)
          .setIndices(accessor('SCALAR', indices)).setAttribute('POSITION', accessor('VEC3', positions));
        if (normals) primitive.setAttribute('NORMAL', accessor('VEC3', normals));
        mesh.addPrimitive(primitive);
      }
      return mesh;
    }

    function accessor(type, values) {
      return doc.createAccessor().setType(type).setArray(values).setBuffer(buffer);
    }

    function collect(entries, mesh, matrix, materials) {
      for (const prim of mesh.listPrimitives()) {
        const material = materials.get(prim.getMaterial()) ?? null;
        const key = (material?.getExtras().buildKey ?? 'default') + Boolean(prim.getAttribute('NORMAL'));
        if (!entries.has(key)) entries.set(key, []);
        entries.get(key).push({ prim, material, matrix });
      }
    }

    for (const [asset, src] of assets) {
      const materials = copyToDocument(doc, src, src.getRoot().listMaterials());
      for (const [i, material] of src.getRoot().listMaterials().entries()) {
        materials.get(material).setExtras({ buildKey: asset + i });
      }
      const placement = asset === 'PowerBoard' ? boardPlacement : asset === 'HeadB6' ? headPlacement : ground;
      src.getRoot().getDefaultScene().traverse(node => {
        const mesh = node.getMesh();
        const name = node.getName();
        if (!mesh || omitted.test(name)) return;
        const comp = node.getParentNode()?.getName() ?? '';
        if (lite && !liteSkin[asset]?.test(name)) return;
        const side = comp.endsWith('_L') ? 'l' : 'r';
        let parent = root;
        let part = name;
        if (asset === 'HeadB6') {
          parent = tilt;
          if (/^(Neck_Fixed|Cable_Static)$/.test(comp) || name === 'TPU_Seal_Static') parent = pan;
          if (comp === 'Eye_Right' || name === 'Eye_Roll_Skirt_Right') parent = eye.l;
          if (comp === 'Eye_Left' || name === 'Eye_Roll_Skirt_Left') parent = eye.r;
        } else if (asset === 'ArmsC') {
          parent = arm[side];
        } else if (asset === 'Drive') {
          parent = track[side];
        } else if (internalAssets.has(asset)) {
          parent = inside ?? root;
          if (asset === 'PowerBoard') part = 'PowerBoard';
          if (asset === 'BoughtParts') part = comp;
          if (asset === 'InternalsB10') part = internalGroups.find(([pattern]) => pattern.test(name))?.[1] ?? name;
        }
        const matrix = new Matrix4().fromArray(node.getWorldMatrix());
        if (asset === 'Drive' && repeated.test(name)) {
          if (!instances.has(name)) {
            const entries = new Map();
            collect(entries, mesh, axes, materials);
            instances.set(name, { mesh: meshFor(name, entries), sides: new Map() });
          }
          const { sides } = instances.get(name);
          if (!sides.has(parent)) sides.set(parent, []);
          const instance = localTo(ground.clone().multiply(matrix).multiply(inverseFrame), joints.get(parent));
          // The mesh already has its axes and units baked in.
          instance.scale(new Vector3().setScalar(1 / mm));
          sides.get(parent).push(instance);
          return;
        }
        if (!buckets.has(parent)) buckets.set(parent, new Map());
        const byPart = buckets.get(parent);
        const key = lite ? '' : part;
        if (!byPart.has(key)) byPart.set(key, new Map());
        collect(byPart.get(key), mesh, localTo(placement.clone().multiply(matrix), joints.get(parent)), materials);
      });
    }

    const usedNames = new Set(Array.from(joints.keys(), node => node.getName()));
    for (const [parent, byPart] of buckets) {
      for (const [part, entries] of byPart) {
        if (lite) {
          parent.setMesh(meshFor(parent.getName() + '_skin', entries));
          continue;
        }
        const stem = 'db_' + part.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/_$/, '');
        let name = stem;
        for (let suffix = 2; usedNames.has(name); suffix++) name = stem + '_' + suffix;
        usedNames.add(name);
        const mesh = meshFor(name, entries);
        const node = doc.createNode(name).setMesh(mesh);
        parent.addChild(node);
        if (parent === inside) {
          // The explode view needs a separate origin for each internal part.
          const bounds = new Box3();
          const point = new Vector3();
          const attributes = mesh.listPrimitives().map(prim => prim.getAttribute('POSITION').getArray());
          for (const array of attributes) {
            for (let i = 0; i < array.length; i += 3) bounds.expandByPoint(point.fromArray(array, i));
          }
          const center = bounds.getCenter(new Vector3());
          node.setTranslation(center.toArray());
          for (const array of attributes) {
            for (let i = 0; i < array.length; i += 3) point.fromArray(array, i).sub(center).toArray(array, i);
          }
        }
        const eyeLabel = parent === eye.l ? 'Left eye' : parent === eye.r ? 'Right eye' : null;
        catalog(node, part, eyeLabel ? eyeLabel + ' ' + part.replaceAll('_', ' ').toLowerCase() : undefined);
      }
    }

    for (const [part, { mesh, sides }] of instances) {
      for (const [parent, matrices] of sides) {
        const translations = [];
        const rotations = [];
        for (const matrix of matrices) {
          const t = new Vector3(), q = new Quaternion(), scale = new Vector3();
          matrix.decompose(t, q, scale);
          if (scale.distanceTo(new Vector3(1, 1, 1)) > 1e-5) throw new Error('Unexpected track instance scale');
          translations.push(...t.toArray());
          rotations.push(...q.toArray());
        }
        const name = parent.getName() + (part.startsWith('Track_Link') ? '_links' : '_pins');
        const node = doc.createNode(name).setMesh(mesh).setExtension('EXT_mesh_gpu_instancing',
          gpu.createInstancedMesh()
            .setAttribute('TRANSLATION', accessor('VEC3', new Float32Array(translations)))
            .setAttribute('ROTATION', accessor('VEC4', new Float32Array(rotations))));
        parent.addChild(node);
        if (!lite) catalog(node, part, (name.startsWith('db_track_l') ? 'Left' : 'Right')
          + (name.endsWith('_links') ? ' track links' : ' track pins'));
      }
    }

    for (const mat of doc.getRoot().listMaterials()) mat.setExtras({});
    await doc.transform(
      weld(),
      simplify({ simplifier: MeshoptSimplifier, ratio: lite ? 0.10 : 0.25, error: lite ? 0.015 : 0.003 }),
      prune({ keepLeaves: true }),
      dedup({ propertyTypes: [PropertyType.MATERIAL, PropertyType.ACCESSOR] }),
      draco({ method: 'edgebreaker', encodeSpeed: 2, decodeSpeed: 5, quantizePosition: lite ? 12 : 14 }),
    );
    const file = lite ? 'deskbot-lite.glb' : 'deskbot.glb';
    const bytes = await io.writeBinary(doc);
    const limit = lite ? 400_000 : 2_500_000;
    if (bytes.length > limit) throw new Error(file + ' exceeds size budget: ' + bytes.length + ' bytes');
    await writeFile(join(out, file), bytes);
    if (!lite) await writeFile(join(out, 'deskbot-parts.json'), JSON.stringify(parts, null, 2) + '\n');
    console.log(file + ' ' + bytes.length + ' bytes');
  }

  await build(false);
  await build(true);
} finally {
  await rm(temporary, { recursive: true, force: true });
}
