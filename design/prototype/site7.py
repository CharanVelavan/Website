# python3 design/prototype/site7.py: builds the v7 lab into the Next.js site, where / serves it (next.config.mjs).
# package.json runs it before `next build` and `next dev`. It writes public/lab.html, one page per case study in
# public/projects/<slug>.html (served at /projects/<slug>), and copies the lab's img/, media/, og/ and models/ into
# public/. Switzer is inlined here from Fontshare (assemble7.py), so all of that is git-ignored.
# Each case study includes the plain HTML that Lite mode shows.
import hashlib, html, json, os, re, shutil, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..', '..')
PUBLIC = os.path.join(ROOT, 'public')
CONTENT = os.path.join(ROOT, 'src', 'content')
SITE = 'https://www.charanvelavan.com'
HOME_TITLE = 'Charan Velavan · Embedded Systems Engineer'
e = lambda s: html.escape(str(s), quote=True)
load = lambda f: json.load(open(os.path.join(CONTENT, f)))
P, PERSON, LAB_CASES = load('profile.json'), load('person.ld.json'), load('lab-cases.json')

subprocess.run([sys.executable, os.path.join(HERE, 'assemble7.py')], check=True, stdout=subprocess.DEVNULL)
s = open(os.path.join(HERE, 'living-lab-v7.html')).read()
cases = json.loads(subprocess.run(['node', os.path.join(HERE, 'tools', 'prerender.mjs')], check=True, capture_output=True, text=True).stdout)
# next.config.mjs and the sitemap serve these slugs from src/content/lab-cases.json: the two lists must agree
assert sorted(c['slug'] for c in cases) == sorted(LAB_CASES), ([c['slug'] for c in cases], LAB_CASES)
# next.config.mjs puts the slugs into a route pattern unescaped
assert all(re.fullmatch(r'[A-Za-z0-9-]+', x) for x in LAB_CASES), LAB_CASES
# The two logo rows point to the matching sections of the detailed profile.
def logo(name, file, scale=None):
    return (f'<img class="lg" src="img/{e(file)}" alt="{e(name)}"{f" style=--s:{float(scale)}" if scale else ""}>' if file
            else f'<span class="lg wm">{e(name)}</span>')

def logos():
    # in colour, in the first screen: who I worked for, then who recognised the work. Each says what I did there on hover
    # and focus, and jumps to it.
    def group(key, label):
        href = "/about#internships" if key == "worked" else "/about#achievements"
        items = ''.join(f'<li><a href="{href}"{" class=mono" if l.get("mono") else ""}>{logo(l["name"], l["file"], scale=l.get("scale"))}'
                        f'<span class="tip">{e(l["tip"])}</span></a></li>' for l in P['logos'] if l['group'] == key)
        return f'<div class="lgroup"><small>{label}</small><ul>{items}</ul></div>'
    assert {l['group'] for l in P['logos']} == {'worked', 'recognised'}
    return (f'<nav class="logos" aria-label="Where I have worked and been recognised">{group("worked", "Worked at")}'
            f'{group("recognised", "Recognised by")}</nav>\n')

def creds():
    return '<p class="cred">' + ''.join(f'<span>{e(c)}</span>' for c in P['person']['credentials']) + '</p>\n'

for mark, part in (('<!--@logos-->', logos()), ('<!--@creds-->', creds())):
    assert s.count(mark) == 1, mark
    s = s.replace(mark, part)

# ---------- the head ----------
# the page is built for the artifact host, which wraps it in a document: here it gets its own, with the head tags in the
# head. assemble7.py's title and share tags are dropped and written per page below.
for a, b in [
    ('<meta name="claude:viewport-fit-sides" content="cover">\n', ''),
    # case studies live at /projects/<slug> on the site (#/projects/<slug> elsewhere, and old shared links still open)
    ("const ROUTE_BASE = '#/projects/';", "const ROUTE_BASE = '/projects/';"),
    # a page opened on a case study gets the home title back when the case study closes
    ('const BASE_TITLE = document.title;', f'const BASE_TITLE = {json.dumps(HOME_TITLE)};'),
    ('"https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js",\n', '"/vendor/three/build/three.module.js",\n'),
    ('"https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/",', '"/vendor/three/examples/jsm/",'),
    ('"https://cdn.jsdelivr.net/npm/camera-controls@3.1.2/dist/camera-controls.module.min.js"', '"/vendor/camera-controls.module.min.js"'),
    ('<link rel="modulepreload" href="https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js">', '<link rel="modulepreload" href="/vendor/three/build/three.module.js">'),
    # the Draco and Basis decoders (lab.js)
    ("'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/", "'/vendor/three/examples/jsm/libs/"),
]:
    assert a in s, a
    s = s.replace(a, b)
assert 'cdn.jsdelivr.net' not in s, 'a module is still loaded from the CDN'
s = re.sub(r'<title>.*?</title>\n|<meta (?:name="description"|property="og:[a-z]+") content="[^"]*">\n', '', s)
cut = s.index('<style>')
head, body = s[:cut], s[cut:]
# the lab's own files are fetched from the site root, so pages under /projects/ find them too
absolute = lambda t: re.sub(r'''(["'`(])(img|media|models|og|deskbot)/''', r'\1/\2/', t)

# ---------- three.js, served from the site (some company networks block jsDelivr) ----------
# three's own minified build, under the name the import map uses. The same versions the import map names (package.json pins them); only the modules the lab imports, and theirs, are copied
NM, VENDOR = os.path.join(ROOT, 'node_modules'), os.path.join(PUBLIC, 'vendor')
JSM = os.path.join(NM, 'three', 'examples', 'jsm')
todo = [os.path.join(JSM, p) for p in ('environments/RoomEnvironment.js', 'geometries/RoundedBoxGeometry.js', 'loaders/DRACOLoader.js', 'loaders/GLTFLoader.js', 'loaders/KTX2Loader.js')]
seen = set()
while todo:
    p = os.path.normpath(todo.pop())
    if p in seen: continue
    seen.add(p)
    todo += [os.path.join(os.path.dirname(p), m) for m in re.findall(r"""from\s+['"](\.{1,2}/[^'"]+)['"]""", open(p).read())]
copies = [(p, os.path.join(VENDOR, 'three', 'examples', 'jsm', os.path.relpath(p, JSM))) for p in seen]
copies += [(os.path.join(NM, 'three', 'build', 'three.module.min.js'), os.path.join(VENDOR, 'three', 'build', 'three.module.js')),
           (os.path.join(NM, 'camera-controls', 'dist', 'camera-controls.module.min.js'), os.path.join(VENDOR, 'camera-controls.module.min.js'))]
copies += [(os.path.join(JSM, 'libs', d, f), os.path.join(VENDOR, 'three', 'examples', 'jsm', 'libs', d, f))
           for d, fs in (('draco/gltf', ('draco_decoder.js', 'draco_decoder.wasm', 'draco_wasm_wrapper.js')), ('basis', ('basis_transcoder.js', 'basis_transcoder.wasm'))) for f in fs]
for a, b in copies:
    os.makedirs(os.path.dirname(b), exist_ok=True); shutil.copyfile(a, b)

# ---------- addresses that change with the content ----------
# The page asks for its files at /v/<hash of the folder>/<folder>/..., which next.config.mjs serves from /<folder>/ and
# lets browsers keep for a year without asking again: a changed file gets a new address. The plain addresses still work.
def digest(files):
    h = hashlib.sha256()
    for name, f in sorted(files):
        h.update(name.encode() + b'\0' + hashlib.sha256(open(f, 'rb').read()).digest())
    return h.hexdigest()[:10]

def folder(d):
    top = os.path.join(HERE, d)
    return digest((os.path.relpath(os.path.join(r, f), top), os.path.join(r, f)) for r, _, fs in os.walk(top) for f in fs if f != '.DS_Store')

VERSIONS = {d: folder(d) for d in ('img', 'media', 'models')} | {'vendor': digest((os.path.relpath(b, VENDOR), b) for _, b in copies)}
# next.config.mjs reads it, so the React pages share the lab's copies of the models and decoders
json.dump(VERSIONS, open(os.path.join(PUBLIC, 'asset-versions.json'), 'w'))
versioned = lambda t: re.sub(r'''(["'`(])/(img|media|models|vendor)/''', lambda m: f'{m[1]}/v/{VERSIONS[m[2]]}/{m[2]}/', t)

def metadata(path, title, desc, image, ld):
    meta = (f'<title>{e(title)}</title>\n<meta name="description" content="{e(desc)}">\n'
            f'<link rel="canonical" href="{SITE}{path}">\n<meta property="og:type" content="website">\n'
            f'<meta property="og:url" content="{SITE}{path}">\n<meta property="og:title" content="{e(title)}">\n'
            f'<meta property="og:description" content="{e(desc)}">\n<meta property="og:image" content="{SITE}{e(image)}">\n'
            '<meta name="twitter:card" content="summary_large_image">\n<link rel="icon" href="/favicon.ico">\n'
            # Search Console's verification, as the Next.js layout sets it for the other pages
            '<meta name="google-site-verification" content="aIhJxGy3N1L0rXQEaRRkv11wS61WEvDuu7UKT_gWVjk">\n'
            '<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False).replace('</', '<\\/') + '</script>\n')
    return meta

def page(path, title, desc, image, ld, lite='', cap=None):
    meta = metadata(path, title, desc, '/og/' + image, ld)
    b = body.replace('<div id="litedoc"></div>', f'<div id="litedoc">{lite}</div>') if lite else body
    if cap:
        pc = '<div id="pcap"><h1></h1><span class="sb"></span><span class="tg"></span></div>'
        assert b.count(pc) == 1, pc
        ph = '<div id="pphoto" aria-hidden="true"><img src="" alt=""></div>'
        assert b.count(ph) == 1, ph
        b = b.replace(ph, f'<div id="pphoto" aria-hidden="true"><img src="img/{e(cap["photo"])}.webp" style="object-position:{e(cap["pos"])}" alt=""></div>')
        b = b.replace(pc, f'<div id="pcap"><h1>{e(cap["name"])}</h1><span class="sb">{e(cap["sub"])}</span><span class="tg">{e(cap["tg"])}</span></div>')
    return versioned(absolute('<!doctype html><html lang="en"><head>\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
                    + head + meta + '<style>[hidden]{display:none!important}</style>\n<script defer src="/cv/viewer.js"></script>\n<script defer src="/theme/transitions.js"></script>\n</head><body>\n' + b + '</body></html>\n'))

desc = 'Charan Velavan, embedded systems engineer: RTOS firmware, hardware-in-the-loop testing, edge AI and 5G. Ten projects in an interactive 3D lab.'
home_ld = {'@context': 'https://schema.org', '@graph': [
    {'@type': 'ProfilePage', '@id': f'{SITE}/#page', 'url': f'{SITE}/', 'name': 'Charan Velavan', 'mainEntity': {'@id': PERSON['@id']}},
    PERSON,
    {'@type': 'WebSite', '@id': f'{SITE}/#website', 'url': f'{SITE}/', 'name': 'Charan Velavan', 'publisher': {'@id': PERSON['@id']}}]}
# the home page counts its visits (public/count.js); the case study pages do not
open(os.path.join(PUBLIC, 'lab.html'), 'w').write(page('/', HOME_TITLE, desc, 'home.png', home_ld).replace('</head>', '<script defer src="/count.js"></script>\n</head>', 1))

# ---------- one page per case study ----------
os.makedirs(os.path.join(PUBLIC, 'projects'), exist_ok=True)
for c in cases:
    path = f'/projects/{c["slug"]}'
    image = f'{c["slug"]}.png' if os.path.exists(os.path.join(HERE, 'og', f'{c["slug"]}.png')) else 'home.png'
    summary = f'{c["quick"][0]} {c["quick"][1]}'
    ld = {'@context': 'https://schema.org', '@type': 'CreativeWork', 'name': c['name'], 'headline': f'{c["name"]}: {c["sub"]}',
          'description': summary, 'url': f'{SITE}{path}', 'image': f'{SITE}/img/{c["photo"]}.webp', 'keywords': c['tg'],
          'author': {k: PERSON[k] for k in ('@type', '@id', 'name', 'url')}}
    open(os.path.join(PUBLIC, 'projects', f'{c["slug"]}.html'), 'w').write(page(path, f'{c["name"]} · Charan Velavan', summary, image, ld, c['doc'], c))

for d in ('img', 'media', 'og', 'models', 'deskbot'):
    shutil.copytree(os.path.join(HERE, d), os.path.join(PUBLIC, d), dirs_exist_ok=True, ignore=shutil.ignore_patterns('*.json', '.DS_Store'))
shutil.copyfile(os.path.join(HERE, 'models/deskbot/deskbot-parts.json'),
                os.path.join(PUBLIC, 'models/deskbot/deskbot-parts.json'))
print(f'lab built into public/lab.html and {len(cases)} pages in public/projects/')
