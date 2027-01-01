// node design/prototype/tools/atlases.mjs [day|night|geo ...]: splits the baked room into the files a laptop loads. From
// models/lab.glb and lab-night.glb (the Blender exports, which stay as the fallback for browsers without AVIF) it writes
//   lab-geo.glb                          the room without its atlases (day and night share the geometry and UVs)
//   lab-day.glb, lab-night-av.glb        the atlases alone, as AVIF, in a GLB used only as a container
//   lab-day-half.glb, lab-night-half.glb the same at half size, shown first on a slow connection
// An AVIF atlas must score at least as well as the WebP it replaces, PSNR and SSIM, against the original bake
// (design/blender/out*/*.png, which are not in Git); its quality goes up until it does, or the WebP stays. Run it again
// after every bake. sharp comes with Next.js.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const sharp = createRequire(import.meta.url)('sharp'); sharp.concurrency(2);
const at = (p) => fileURLToPath(new URL(p, import.meta.url)), M = '../models/';
const SETS = { day: ['lab.glb', 'out', 'lab-day'], night: ['lab-night.glb', 'out_night', 'lab-night-av'] };
// bakes cleaned up by hand after baking: their PNG is not what was shipped, so the shipped WebP is the original
const SHIPPED = new Set(['night bake_ne']);

function readGLB(f) {
  const b = readFileSync(at(M + f)), n = b.readUInt32LE(12), json = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n);
  return { json, views: json.bufferViews.map((v) => bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)) };
}
function writeGLB(f, json, views) {
  const parts = []; let n = 0; const add = (b) => { parts.push(b); n += b.length; }, pad = () => add(Buffer.alloc(-n & 3));
  json.bufferViews = views.map((b, i) => { pad(); const v = { ...json.bufferViews?.[i], buffer: 0, byteOffset: n, byteLength: b.length }; add(b); return v; }); pad();
  json.buffers = [{ byteLength: n }];
  let j = Buffer.from(JSON.stringify(json)); j = Buffer.concat([j, Buffer.alloc(-j.length & 3, 32)]);
  const head = Buffer.alloc(20), mid = Buffer.alloc(8); head.write('glTF'); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + j.length + n, 8); head.writeUInt32LE(j.length, 12); head.write('JSON', 16); mid.writeUInt32LE(n); mid.write('BIN\0', 4);
  writeFileSync(at(M + f), Buffer.concat([head, j, mid, ...parts])); console.log(f, Math.round((28 + j.length + n) / 1024), 'KB');
}
const pack = (f, images) => writeGLB(f, { asset: { version: '2.0' }, images: images.map(({ name, type }, i) => ({ name, mimeType: type, bufferView: i })) }, images.map((i) => i.data));

// PSNR, and SSIM over 8x8 blocks of brightness, where the atlas is covered
function score(a, b, w, h, mask) {
  let se = 0, n = 0, s = 0, m = 0; const y = (p, i) => 0.299 * p[i * 3] + 0.587 * p[i * 3 + 1] + 0.114 * p[i * 3 + 2];
  for (let i = 0; i < w * h; i++) if (!mask || mask[i] === 255) { n++; for (let c = 0; c < 3; c++) se += (a[i * 3 + c] - b[i * 3 + c]) ** 2; }
  for (let v = 0; v + 8 <= h; v += 8) block: for (let u = 0; u + 8 <= w; u += 8) {
    let sa = 0, sb = 0, aa = 0, bb = 0, ab = 0;
    for (let j = 0; j < 8; j++) for (let k = 0; k < 8; k++) { const i = (v + j) * w + u + k; if (mask && mask[i] !== 255) continue block; const p = y(a, i), q = y(b, i); sa += p; sb += q; aa += p * p; bb += q * q; ab += p * q; }
    sa /= 64; sb /= 64; const va = aa / 64 - sa * sa, vb = bb / 64 - sb * sb, cov = ab / 64 - sa * sb; s += ((2 * sa * sb + 6.5) * (2 * cov + 58.5)) / ((sa * sa + sb * sb + 6.5) * (va + vb + 58.5)); m++;
  }
  return [10 * Math.log10(65025 * 3 * n / se), s / m];
}
const rgb = (x) => sharp(x).removeAlpha().raw().toBuffer();

async function set(which) {
  const [src, bakes, out] = SETS[which], { json, views } = readGLB(src), full = [], half = [];
  for (const im of json.images) {
    const now = Buffer.from(views[im.bufferView]), { width: w, height: h } = await sharp(now).metadata(), png = at(`../../blender/${bakes}/${im.name}.png`);
    const shipped = SHIPPED.has(`${which} ${im.name}`); if (!shipped && !existsSync(png)) throw new Error(`no original for ${im.name}: ${png}`);
    const from = () => { const s = sharp(shipped ? now : png, { limitInputPixels: false }).removeAlpha(); return s.resize(w, h, { kernel: 'lanczos3' }); };
    const ref = await from().raw().toBuffer(), raw = () => sharp(ref, { raw: { width: w, height: h, channels: 3 } });
    let mask = null; if (!shipped && (await sharp(png).metadata()).hasAlpha) { mask = await sharp(png, { limitInputPixels: false }).extractChannel(3).resize(w, h).raw().toBuffer(); if (!mask.includes(255)) mask = null; }
    let best = { data: now, type: 'image/webp' }, note = 'keeps its WebP';
    if (!shipped) {
      const goal = score(ref, await rgb(now), w, h, mask);
      for (let q = 54; q <= 82; q += 4) {
        const data = await raw().avif({ quality: q, effort: 4, chromaSubsampling: '4:2:0' }).toBuffer(); if (data.length >= now.length) break;
        const got = score(ref, await rgb(data), w, h, mask); if (got[0] >= goal[0] && got[1] >= goal[1]) { best = { data, type: 'image/avif' }; note = `AVIF q${q}, ${got.map((v, i) => `${goal[i].toFixed(i ? 4 : 2)} -> ${v.toFixed(i ? 4 : 2)}`).join(', ')}`; break; }
      }
    }
    full.push({ name: im.name, ...best }); half.push({ name: im.name, type: 'image/avif', data: await raw().resize(w / 2, h / 2, { kernel: 'lanczos3' }).avif({ quality: 62, effort: 4, chromaSubsampling: '4:2:0' }).toBuffer() });
    console.log(which, im.name, w, `${now.length >> 10} -> ${best.data.length >> 10} KB`, note, `half ${half.at(-1).data.length >> 10} KB`);
  }
  pack(`${out}.glb`, full); pack(`${SETS[which][2].replace('-av', '')}-half.glb`, half);
}
function geo() {
  const { json, views } = readGLB('lab.glb'), drop = new Set(json.images.map((i) => i.bufferView)), kept = views.map((_, i) => i).filter((i) => !drop.has(i)), to = new Map(kept.map((o, i) => [o, i]));
  // only the atlases go: each image keeps its name, which is how the page finds it in the pack
  const walk = (o) => { if (o && typeof o === 'object') for (const k in o) if (k === 'bufferView') o[k] = to.get(o[k]); else walk(o[k]); };
  json.images = json.images.map(({ name }) => ({ name })); json.bufferViews = kept.map((i) => json.bufferViews[i]); walk(json.accessors); walk(json.meshes); walk(json.nodes);
  for (const t of json.textures) { t.source = t.extensions?.EXT_texture_webp?.source ?? t.source; delete t.extensions; }
  for (const k of ['extensionsUsed', 'extensionsRequired']) if (json[k]) json[k] = json[k].filter((e) => e !== 'EXT_texture_webp');
  writeGLB('lab-geo.glb', json, kept.map((i) => views[i]));
}
const todo = process.argv.slice(2); for (const t of todo.length ? todo : ['geo', 'day', 'night']) await (t === 'geo' ? geo() : set(t));
