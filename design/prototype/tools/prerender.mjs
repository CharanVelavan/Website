// node tools/prerender.mjs: prints every case study as JSON, with the same plain HTML that Lite mode and print show.
// site7.py writes it into public/projects/<slug>.html, so each project has a real URL with its full text in the HTML.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const v7 = (f) => readFileSync(fileURLToPath(new URL(`../v7/${f}`, import.meta.url)), 'utf8');
// docHTML is taken from ui.js as it is, so the prerendered page and Lite mode can never drift apart
const docHTML = v7('ui.js').match(/^const docHTML = [\s\S]*?\.join\(''\) \+ '<\/article>';$/m)[0];
// cases.js only touches the DOM to pick a video format
const document = { createElement: () => ({ canPlayType: () => 'probably' }) };
const bom = JSON.parse(readFileSync(new URL('../../../src/content/deskbot-bom.json', import.meta.url), 'utf8'));
const { CASES } = new Function('document', 'DESKBOT_BOM', `${v7('cases.js')}\n${docHTML}\nObject.values(CASES).forEach((c) => { c.doc = docHTML(c); });\nreturn { CASES };`)(document, bom);

const out = Object.values(CASES).map((c) => ({ slug: c.slug, id: c.id, name: c.name, sub: c.sub, tg: c.tg, quick: c.quick, photo: c.photo, pos: c.pos || '50% 42%', doc: c.doc }));
for (const c of out) if (!c.slug || !c.doc.includes('<article')) throw new Error(`case ${c.id} did not render`);
process.stdout.write(JSON.stringify(out));
