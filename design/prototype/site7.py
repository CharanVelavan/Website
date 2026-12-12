# python3 design/prototype/site7.py: builds the v7 lab into the Next.js site, where / serves it (next.config.mjs).
# package.json runs it before `next build` and `next dev`. It writes public/lab.html, one page per case study in
# public/projects/<slug>.html (served at /projects/<slug>), and copies the lab's img/, media/, og/ and models/ into
# public/. Switzer is inlined here from Fontshare (assemble7.py), so all of that is git-ignored.
# The text a search engine needs is in the HTML before any script runs: the achievements and experience chapters come
# from src/content/profile.json, and each case study page carries the plain case study that Lite mode shows.
import html, json, os, re, shutil, subprocess, sys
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
CASE_ID = {f'/projects/{c["slug"]}': c['id'] for c in cases}
# a link to a case study opens it in place (ui.js), the href stays for crawlers and new tabs
opens = lambda href: f' data-open="{e(CASE_ID[href])}"' if href in CASE_ID else ''

# ---------- the chapters, as plain HTML ----------
def logo(name, file, cls='lg', lazy=True, scale=None, alt=None):
    # a missing logo shows the name as a wordmark until the file arrives; scale evens out logos drawn small in their files
    return (f'<img class="{cls}" src="img/{e(file)}" alt="{e(name if alt is None else alt)}"{" loading=lazy" if lazy else ""}{f" style=--s:{float(scale)}" if scale else ""}>' if file
            else f'<span class="{cls} wm">{e(name)}</span>')

def logos():
    # in colour, in the first screen: who I worked for, then who recognised the work. Each says what I did there on hover
    # and focus, and jumps to it. The order of the list is the order they arrive in (--i, extra.css).
    n = iter(range(len(P['logos'])))
    def group(key, label):
        items = ''.join(f'<li style="--i:{next(n)}"><a href="{e(l["href"])}"{" class=mono" if l.get("mono") else ""}>{logo(l["name"], l["file"], lazy=False, scale=l.get("scale"))}'
                        f'<span class="tip">{e(l["tip"])}</span></a></li>' for l in P['logos'] if l['group'] == key)
        return f'<div class="lgroup"><small>{label}</small><ul>{items}</ul></div>'
    assert {l['group'] for l in P['logos']} == {'worked', 'recognised'}
    return (f'<nav class="logos" aria-label="Where I have worked and been recognised">{group("worked", "Worked at")}'
            f'{group("recognised", "Recognised by")}<span class="sheen" aria-hidden="true"></span></nav>\n')

def creds():
    return '<p class="cred">' + ''.join(f'<span>{e(c)}</span>' for c in P['person']['credentials']) + '</p>\n'

def link(href, text):
    return f'<a class="btn" href="{e(href)}"{opens(href)}>{text}</a>' if href else ''

def chapters():
    h = P['highlights']
    work_kit = {'grundfos': 'Pump, RX65N board and debug probe', 'zoho': 'Laptop with a software inventory dashboard',
                'ssn': 'THz filter chip, test fixture and notebook', 'techphosis': 'USRP B210 with two antennas'}
    wins = ''.join(
        f'<article class="win" id="aw-{e(w["id"])}">'
        # the photo is decoration: the card's own words describe it, so it has no alt text to read twice
        f'<img src="img/{e(w["photo"])}.webp" alt="" loading="lazy" style="object-position:{e(w["pos"])}">'
        f'<div class="wt"><small>{e(w["event"] if w["year"] in w["event"] else w["year"] + " · " + w["event"])}</small><strong class="res">{e(w["result"])}</strong>'
        f'<h3><a href="{e(w["more"])}">{e(w["title"].removeprefix(w["result"] + ", "))}</a></h3><p>{e(w["line"])}</p>'
        f'<div class="actions">{link(w["project"], "Case study")}</div></div></article>'
        for w in h)
    projects = {'IEEE ICOEI': ('ba', "Bird’s AI"), 'Journal of Optics': ('tz', 'THz filter'), 'ITU FG-AINN': ('sw', 'UAV swarm')}
    def item(m):
        pid, name = next((pair for venue, pair in projects.items() if m['meta'].startswith(venue)), ('', ''))
        content = (f'<small><span>{e(m["kind"])}</span> · <span>{e(m["meta"])}</span></small>'
                   f'<b>{e(m["title"])}</b>' + (f'<small>Project · {e(name)}</small>' if pid else ''))
        content = f'<a href="{e(m["url"])}"{opens(m["url"])}>{content}</a>' if m['url'] else f'<div>{content}</div>'
        return f'<li data-project="{pid}">{content}</li>'
    papers = [m for m in P['more'] if m['kind'] in ('Paper', 'ITU contribution')]
    awards = [m for m in P['more'] if m['kind'] == 'Award']
    certs = [m for m in P['more'] if m['kind'] == 'Certificate']
    assert len(papers) + len(awards) + len(certs) == len(P['more']), 'a new kind in profile.json needs a group'
    jobs = P['experience']
    def tile(g):
        # a picture slot: a striped tile until the photo arrives. A photo opens in the case-study lightbox (data-lb, ui.js)
        # and has alt="" because its caption shows under it
        pic = (f'<button type="button" class="gopen" data-lb="img/{e(g["src"])}" data-cap="{e(g["caption"])}" aria-label="Open the picture: {e(g["caption"])}">'
               f'<img src="img/{e(g["src"])}" alt="" loading="lazy"></button>') if g.get('src') else '<span class="ph" aria-hidden="true"></span>'
        return f'<figure class="gcard{"" if g.get("src") else " empty"}">{pic}<figcaption>{e(g["caption"])}</figcaption></figure>'
    controls = ('<div class="aw-controls" hidden><span aria-hidden="true"><i></i></span>'
                '<button type="button" aria-label="Previous">←</button><button type="button" aria-label="Next">→</button></div>')
    mono = {l['file'] for l in P['logos'] if l.get('mono')}  # white logos, drawn black on the white chips
    lc = lambda j, c: c + (' mono' if j['logo'] in mono else '')
    xp = ''.join(
        f'<div class="xstop" id="xp-{e(j["id"])}" data-work-stop><article class="job" data-job="{e(j["id"])}">'
        f'<div class="jh">{logo(j["company"], j["logo"], cls=lc(j, "lg jl"), alt="")}<div class="jt"><h3>{e(j["company"])}</h3><p>{e(j["role"])}</p></div>'
        f'<div class="jm"><small>{e(j["dates"])}</small>' + ('<span class="live">Current</span>' if j.get('current') else '') + '</div></div>'
        f'<div class="jd"><div class="jfig"><p class="fig"><strong>{e(j["figure"][0])}</strong><span>{e(j["figure"][1])}</span></p>'
        f'<p class="tools">{"".join(f"<span>{e(t)}</span>" for t in j.get("tools", []))}</p>'
        f'<small class="kit">On the turntable: {e(work_kit.get(j["id"], "").lower())}</small></div>'
        f'<div class="jdid"><ul>{"".join(f"<li>{e(d)}</li>" for d in j["delivered"])}</ul>'
        + (f'<p class="note">{e(j["note"])}</p>' if j.get('note') else '')
        + (f'<div class="actions">{link(j["link"], "Case study")}</div>' if j.get('link') else '')
        + '</div></div></article>'
        + (f'<div class="gal" role="group" aria-label="Pictures from {e(j["company"])}" tabindex="0">{"".join(map(tile, j["gallery"]))}</div>{controls}'
           if j.get('gallery') else '')
        + '</div>'
        for j in jobs)
    # the title, a counter and a logo per company stay at the top of the column while the jobs scroll under them
    tabs = ''.join(f'<a href="#xp-{e(j["id"])}" aria-label="{e(j["company"])}"{" aria-current=true" if i == 0 else ""}>{logo(j["company"], j["logo"], cls=lc(j, "lg"), alt="")}</a>'
                   for i, j in enumerate(jobs))
    xhead = (f'<div class="xhead"><p class="eyebrow"><span>Internships</span><span class="xcount"><b>01</b> / {len(jobs):02d}</span></p>'
             f'<h2 id="xpTitle">Where I have <em>worked.</em></h2><nav class="xtabs" aria-label="Internships">{tabs}</nav></div>')
    head = lambda gid, title, n, more='': f'<div class="ghead"><h3 id="{gid}-h">{title} <span class="count">{n}</span></h3>{more}</div>'
    certs_line = ('<p class="certs"><b>Certificates</b> ' + ' · '.join(f'{e(c["title"])} ({e(c["meta"])})' for c in certs) + '</p>') if certs else ''
    plural = lambda n, word: f'{n} {word}{"" if n == 1 else "s"}'
    lede = f'{plural(len(h), "competition win")}, {plural(len(papers), "paper")} published and {plural(len(awards), "award")}.'
    # after the lab, beside the room (pulled back into a diorama): where I worked, then what the work won (v10.1)
    return (f'<section class="xch" id="experience" aria-labelledby="xpTitle"><div class="xin">{xhead}<div class="jobs">{xp}</div></div></section>\n'
            f'<section class="xch" id="achievements" aria-labelledby="awTitle"><div class="xin">'
            f'<div class="agroup xstop" id="competitions" data-aw-stop aria-labelledby="competitions-h">'
            f'<div class="ahead"><p class="eyebrow"><span>Achievements</span></p><h2 id="awTitle">Recognised <em>for the work.</em></h2><p class="lede">{lede}</p></div>'
            + head('competitions', 'Competitions', len(h), '<a class="more" href="/achievements">View all <span aria-hidden="true">→</span></a>')
            + f'<div class="wins" role="group" aria-labelledby="competitions-h" tabindex="0">{wins}</div>{controls}</div>'
            # papers and awards are short lists: one screen, two columns
            + f'<div class="agroup xstop apair" id="papers" data-aw-stop>'
            f'<div class="acol">{head("papers", "Papers published", len(papers))}<ul class="alist">{"".join(map(item, papers))}</ul></div>'
            f'<div class="acol" id="awards">{head("awards", "Awards", len(awards))}<ul class="alist">{"".join(map(item, awards))}</ul>{certs_line}</div></div>'
            + '</div></section>\n')

for mark, part in (('<!--@logos-->', logos()), ('<!--@creds-->', creds()), ('<!--@chapters-->', chapters())):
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
        b = b.replace(pc, f'<div id="pcap"><h1>{e(cap["name"])}</h1><span class="sb">{e(cap["sub"])}</span><span class="tg">{e(cap["tg"])}</span></div>')
    return absolute('<!doctype html><html lang="en"><head>\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
                    + head + meta + '<style>[hidden]{display:none!important}</style>\n</head><body>\n' + b + '</body></html>\n')

desc = 'Charan Velavan, embedded systems engineer: RTOS firmware, hardware-in-the-loop testing, edge AI and 5G. Ten projects in a 3D lab, plus awards and experience.'
home_ld = {'@context': 'https://schema.org', '@graph': [
    {'@type': 'ProfilePage', '@id': f'{SITE}/#page', 'url': f'{SITE}/', 'name': 'Charan Velavan', 'mainEntity': {'@id': PERSON['@id']}},
    PERSON,
    {'@type': 'WebSite', '@id': f'{SITE}/#website', 'url': f'{SITE}/', 'name': 'Charan Velavan', 'publisher': {'@id': PERSON['@id']}}]}
open(os.path.join(PUBLIC, 'lab.html'), 'w').write(page('/', HOME_TITLE, desc, 'home.png', home_ld))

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

# ---------- standalone awards, with the lab fonts and theme but no WebGL ----------
awards = json.loads(subprocess.run(['node', '--input-type=module', '-e',
    "import('./src/lib/achievements.js').then(m => console.log(JSON.stringify(m.achievements)))"],
    cwd=ROOT, check=True, capture_output=True, text=True).stdout)
assert len({a['slug'] for a in awards}) == len(awards)
assert all(re.fullmatch(r'[A-Za-z0-9-]+', a['slug']) for a in awards)
os.makedirs(os.path.join(PUBLIC, 'achievements'), exist_ok=True)
award_css = ''.join(re.findall(r'@font-face\{[^}]+}', body))
award_css += ''.join(open(os.path.join(HERE, 'v7', f)).read() for f in ('base.css', 'award-page.css'))

def award_page(a, path):
    highlight = next((w for w in P['highlights'] if w['more'] == path), {})
    folder = '/images' + path + '/'
    photos = [src for src in a['images'] if src.startswith(folder)]
    if photos:
        photos += [folder + name for name in a['photoAlts'] if folder + name not in photos]
    else:
        photos = a['images'] or ['/img/' + highlight['photo'] + '.webp']
    alts = {m['src'].split('/')[-1]: m['caption'] for m in a.get('media', {}).get('images', [])}
    alts.update(a['photoAlts'])
    gallery = ''.join(f'<img loading="lazy" src="{e(src)}" alt="{e(alts[os.path.basename(src)])}">' for src in photos)
    links = dict(a['links'])
    if highlight.get('project'):
        links.setdefault('project', highlight['project'])
    labels = {'project': 'Case study', 'website': 'Event website', 'report': 'Read the report', 'github': 'GitHub'}
    actions = ''.join(f'<a class="btn{" primary" if key == "project" else ""}" href="{e(url)}">{e(labels.get(key, key.title()))}</a>'
                      for key, url in links.items() if url)
    ld = {'@context': 'https://schema.org', '@type': 'CreativeWork', 'name': a['title'],
          'description': a['shortDescription'], 'url': SITE + path, 'image': SITE + photos[0],
          'award': a['event'] + ' · ' + a['result'], 'author': {k: PERSON[k] for k in ('@type', '@id', 'name', 'url')}}
    meta = metadata(path, a['title'] + ' · Charan Velavan', a['shortDescription'], photos[0], ld)
    back = '<a class="btn" href="/#achievements">← Back to the lab</a>'
    def section(heading, text):
        return f'<section><h2>{heading}</h2><p>{e(text)}</p></section>'
    details = a['details']
    return ('<!doctype html><html lang="en"><head><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1">' + meta
            + '<script>try{const mode=localStorage.getItem("lab-theme");if(mode==="dark"||mode==="light")document.documentElement.dataset.theme=mode}catch{}</script>'
            + f'<style>{award_css}</style></head><body><article>{back}'
            + f'<header><strong>{e(a["event"])} · {e(a["year"])} · {e(a["result"])}</strong><h1>{e(a["title"])}</h1></header>'
            + section('Overview', a['summary']) + section('What I built' if links.get('project') else 'What I did', details['solution'])
            + section('Impact', details['impact']) + section('Result', details['recognition'])
            + f'<nav>{actions}</nav><div class="gallery">{gallery}</div>{back}</article></body></html>')

for award in awards:
    path = '/achievements/' + award['slug']
    open(PUBLIC + path + '.html', 'w').write(award_page(award, path))

# ---------- three.js, served from the site (some company networks block jsDelivr) ----------
# the same versions the import map names (package.json pins them); only the modules the lab imports, and theirs, are copied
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
copies += [(os.path.join(NM, 'three', 'build', 'three.module.js'), os.path.join(VENDOR, 'three', 'build', 'three.module.js')),
           (os.path.join(NM, 'camera-controls', 'dist', 'camera-controls.module.min.js'), os.path.join(VENDOR, 'camera-controls.module.min.js'))]
copies += [(os.path.join(JSM, 'libs', d, f), os.path.join(VENDOR, 'three', 'examples', 'jsm', 'libs', d, f))
           for d, fs in (('draco/gltf', ('draco_decoder.js', 'draco_decoder.wasm', 'draco_wasm_wrapper.js')), ('basis', ('basis_transcoder.js', 'basis_transcoder.wasm'))) for f in fs]
for a, b in copies:
    os.makedirs(os.path.dirname(b), exist_ok=True); shutil.copyfile(a, b)

for d in ('img', 'media', 'og', 'models', 'deskbot'):
    shutil.copytree(os.path.join(HERE, d), os.path.join(PUBLIC, d), dirs_exist_ok=True, ignore=shutil.ignore_patterns('*.json', '.DS_Store'))
shutil.copyfile(os.path.join(HERE, 'models/deskbot/deskbot-parts.json'),
                os.path.join(PUBLIC, 'models/deskbot/deskbot-parts.json'))
print(f'lab built into public/lab.html and {len(cases)} pages in public/projects/, {len(awards)} in public/achievements/')
