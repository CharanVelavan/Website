// node design/prototype/tools/seo-check.mjs: checks the pages site7.py built, as a search engine sees them before any
// script runs: each has its own title, canonical URL, absolute share image and valid JSON-LD, the home page names the
// employers, every case study page carries its case study, and the résumé is a PDF. `npm run build` runs it, and a
// failure (exit 1) stops the build.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const read = (f) => readFileSync(root + f, 'utf8');
const profile = JSON.parse(read('src/content/profile.json'));
const slugs = JSON.parse(read('src/content/lab-cases.json'));
const fails = [];
const check = (ok, msg) => { if (!ok) fails.push(msg); };
// what a crawler reads without running scripts: the HTML minus scripts and styles, with entities decoded
const text = (h) => h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/\s+/g, ' ');

function page(file, path) {
  const h = read(file);
  const titles = h.match(/<title>[^<]+<\/title>/g) || [];
  check(titles.length === 1, `${file}: ${titles.length} <title> tags`);
  check(h.includes(`<link rel="canonical" href="https://www.charanvelavan.com${path}">`), `${file}: canonical is not ${path}`);
  check(/<meta property="og:image" content="https:\/\/www\.charanvelavan\.com\/og\/[\w-]+\.png">/.test(h), `${file}: og:image is not absolute`);
  const ld = h.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  try { JSON.parse(ld[1]); } catch (e) { fails.push(`${file}: JSON-LD missing or invalid`); }
  check(!/["'`(](img|media|models|og)\//.test(h), `${file}: a relative asset path is left, which breaks under /projects/`);
  check(!h.includes('cdn.jsdelivr.net'), `${file}: loads from the CDN`);
  return text(h);
}

const home = page('public/lab.html', '/');
for (const t of [...profile.person.credentials, ...profile.logos.map((l) => l.tip)]) check(home.includes(t), `home: "${t}" is not in the HTML`);
// what was delivered at each job, and the achievements, are on /about (React), so the home page only names the employers
for (const j of profile.experience) check(home.includes(j.company), `home: ${j.company} is not in the HTML`);
// a case study link on the home page opens the case in place (ui.js) instead of reloading the whole lab
const labHtml = read('public/lab.html');
for (const m of labHtml.matchAll(/<a [^>]*href="\/projects\/([\w-]+)"[^>]*>/g)) if (slugs.includes(m[1])) check(/data-open="\w+"/.test(m[0]), `home: ${m[0]} has no data-open`);
const built = readdirSync(root + 'public/projects').filter((f) => f.endsWith('.html')).map((f) => f.slice(0, -5));
check(built.sort().join() === [...slugs].sort().join(), `projects: built ${built} but lab-cases.json lists ${slugs}`);
for (const s of slugs) {
  const t = page(`public/projects/${s}.html`, `/projects/${s}`);
  // DeskBot's page is laid out differently: My part, without Built and Result
  check((s === 'deskbot' ? /My part .{20,}/ : /Built .{20,} Result .{10,} My part/).test(t), `${s}: the case study text is not in the HTML`);
  // the page's own heading names the case before any script runs
  check(/<div id="pcap"><h1>[^<]+<\/h1>/.test(read(`public/projects/${s}.html`)), `${s}: #pcap h1 is empty`);
}
check(readFileSync(root + 'public/resume.pdf').subarray(0, 5).toString() === '%PDF-', 'public/resume.pdf is missing or is not a PDF');
// the résumé viewer shows pictures of the PDF's pages: they must be made from this PDF
const cv = JSON.parse(read('public/cv/pages.json'));
check(cv.pdf === createHash('sha256').update(readFileSync(root + 'public/resume.pdf')).digest('hex'), 'public/cv is out of date: run `uv run design/prototype/tools/resume-pages.py`');
for (const p of cv.pages) check(existsSync(root + 'public' + p.src), `${p.src} is missing`);
if (fails.length) { console.error(fails.join('\n')); process.exit(1); }
console.log(`ok: home + ${slugs.length} case study pages`);
