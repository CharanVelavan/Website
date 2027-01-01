import base64, os, re, sys, time, urllib.parse, urllib.request
# Switzer is inlined at build time from Fontshare and cached in .fontcache/; its licence bars committing it to a
# public repo, so the built pages (living-lab-v7.html, test-v7.html) and the cache are git-ignored.
CACHE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.fontcache')
def fetch(u, tries=4):
    for i in range(tries):
        try: return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=30).read()
        except OSError:
            if i == tries - 1: raise
            time.sleep(2 ** i)
def switzer():
    os.makedirs(CACHE, exist_ok=True); faces = ''
    for w in ('400', '600'):
        p = os.path.join(CACHE, f'switzer-{w}.woff2')
        if not os.path.exists(p):
            css = fetch('https://api.fontshare.com/v2/css?f[]=switzer@400,600&display=swap').decode()
            urls = {wt: 'https:' + u for u, wt in re.findall(r"url\('?(//[^)']+\.woff2)'?\).*?font-weight:\s*(\d+)", css, re.S)}
            open(p, 'wb').write(fetch(urls[w]))
        faces += "@font-face{font-family:'Switzer';font-weight:%s;font-style:normal;font-display:swap;src:url(data:font/woff2;base64,%s) format('woff2')}\n" % (w, base64.b64encode(open(p, 'rb').read()).decode())
    return faces
# the Tamil name lockup: Anek Tamil 600 (OFL), subset by Google Fonts to just the letters of the name, inlined so it never flashes a fallback
TAMIL = 'சரண் வேலவன்'
def anek():
    p = os.path.join(CACHE, 'anek-tamil-name.woff2')
    if not os.path.exists(p):
        css = urllib.request.urlopen(urllib.request.Request('https://fonts.googleapis.com/css2?family=Anek+Tamil:wght@600&display=block&text=' + urllib.parse.quote(TAMIL), headers={'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'}), timeout=30).read().decode()
        open(p, 'wb').write(fetch(re.search(r"url\((https://[^)]+)\)", css).group(1)))
    return "@font-face{font-family:'Anek Tamil';font-weight:600;font-style:normal;font-display:block;src:url(data:font/woff2;base64,%s) format('woff2')}\n" % base64.b64encode(open(p, 'rb').read()).decode()
os.chdir(os.path.dirname(os.path.abspath(__file__)) + '/v7')
R = lambda f: open(f).read()
# the baked room: lab.glb ships next to the page; its metadata is inlined
def labmeta():
    # phones load the KTX2 set when tools/ktx2.py has made it
    # phones get KTX2: full-size atlases when the phone has the memory (6 GB or more), half-size otherwise
    glb = "'models/lab.glb'"
    if os.path.exists('../models/lab-phone.glb'):
        full = "(navigator.deviceMemory || 4) >= 6 ? 'models/lab-phone-full.glb' : " if os.path.exists('../models/lab-phone-full.glb') else ''
        glb = "mobile ? " + full + "'models/lab-phone.glb' : 'models/lab.glb'"
    # ?glb=lab-phone-full picks another model set from models/, for measuring
    glb = "((location.search.match(/[?&]glb=([\\w-]+)/) || [])[1] ? 'models/' + location.search.match(/[?&]glb=([\\w-]+)/)[1] + '.glb' : " + glb + ")"
    return "const LAB_GLB = " + glb + ";\nconst LABMETA = " + open('../models/lab.json').read().strip() + ";\n"
# the intro's logos and the About panel come from the site's one profile (src/content/profile.json)
import html, json
PROFILE = json.load(open('../../../src/content/profile.json'))

def phone_logo(key, file, name):
    return (f'<img loading="lazy" class="phone-logo {html.escape(key)}" '
            f'src="img/{html.escape(file)}" alt="{html.escape(name)}">')

def phone_top():
    person = PROFILE['person']
    employer = next((job['company'] for job in PROFILE['experience'] if job.get('current')), None)
    role = person['jobTitle'].replace(' Intern', ' intern')
    if employer:
        role += ' at ' + employer
    return (f'<div class="phone-identity"><h1>{html.escape(person["name"])}</h1>'
            f'<span class="ta" lang="ta">{TAMIL}</span>'
            f'<p>{html.escape(role)}</p>'
            '<span class="available">Open to work</span></div>')

def phone_employers():
    marks = ''.join(f'<a href="/about#internships">{phone_logo(job["id"], job["logo"], job["company"])}</a>'
                    for job in PROFILE['experience'])
    return f'<nav class="phone-employers" aria-label="Where I have worked">{marks}</nav>'

def about():
    e = lambda x: html.escape(str(x)); P = PROFILE['person']
    xp = ''.join(f'<li><small>{e(j["dates"])}</small><b>{e(j["company"])}</b><span>{e(j["role"])}</span></li>' for j in PROFILE['experience'])
    ed = ''.join(f'<li><b>{e(d["degree"])}</b><span>{e(d["school"])}</span></li>' for d in PROFILE['education'])
    return (f'<div class="ab-in"><button type="button" class="ab-x" data-close-about aria-label="Close">×</button>'
            f'<header><img src="img/photo.webp" alt=""><div><h2 id="aboutTitle">{e(P["name"])}</h2><p>{e(P["jobTitle"])} · {e(P["location"])}</p></div></header>'
            f'<p class="ab-sum">{e(P["summary"])}</p><h3>Experience</h3><ol class="ab-xp">{xp}</ol><h3>Education</h3><ul class="ab-ed">{ed}</ul>'
            f'<h3>Skills</h3><p class="ab-sk">{"".join(f"<span>{e(k)}</span>" for k in P["skills"])}</p>'
            f'<div class="ab-links"><a class="btn" href="{e(P["linkedin"])}" target="_blank" rel="noopener">LinkedIn ↗</a><a class="btn" href="{e(P["github"])}" target="_blank" rel="noopener">GitHub ↗</a>'
            f'<a class="btn" href="mailto:{e(P["email"])}">Email</a><a class="btn primary" href="/about">Full about page →</a></div></div>')

def phone_recognition():
    e = html.escape
    logos = {item['href']: item for item in PROFILE['logos']}
    def icon(path):
        return (f'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
                f'stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="{path}"/></svg>')
    diagonal = icon('M5 19 19 5M5 5h14v14')
    def job(item):
        # The desktop logo tooltips already contain the short role followed by the year.
        mark = logos.get('#xp-' + item['id'])
        role = mark['tip'].partition(' · ')[0] if mark else item['role']
        badge = '<span class="current">Current</span>' if item.get('current') else diagonal
        logo = phone_logo(item['id'], item['logo'], item['company'])
        return (f'<a class="job" href="/about#internships"><span class="job-mark">{logo}{badge}</span>'
                f'<b>{e(role)}</b><small>{e(item["dates"])}</small></a>')

    marks, awards, cover = [], [], ''
    for item in PROFILE['highlights']:
        mark = logos.get('#aw-' + item['id'])
        if mark:
            marks.append(phone_logo(mark['name'].lower(), mark['file'], mark['name']))
        event = item['title'].split(', ', 1)[-1]
        if item['id'] == 'nbuc' and mark:
            event = f'{mark["name"]} {item["event"].split()[0]} {item["year"]}'
            cover = (f'<a class="award" href="{e(item["more"])}"><img loading="lazy" src="img/{e(item["photo"])}.webp" '
                     f'style="object-position:{e(item["pos"])}" alt="Presenting at {e(event)}">'
                     f'<span class="jump">{diagonal}</span><span class="chip"><b>{e(item["result"])}</b> {e(event)}</span></a>')
            continue
        if item['id'].startswith('sih'):
            event += ', ' + item['event'].partition(' · ')[0]
            arrow = icon('M9 5l7 7-7 7')
        else:
            event += ' ' + item['year']
            arrow = ''
        awards.append(f'<a class="chip" href="{e(item["more"])}"><b>{e(item["result"])}</b> <span>{e(event)}</span>{arrow}</a>')
    def count(kind):
        return sum(item['kind'] == kind for item in PROFILE['more'])
    return f'''<div id="phone-proof">
    <section aria-labelledby="phone-work-title">
      <h2 id="phone-work-title">Where I have worked</h2>
      <div class="jobs">{''.join(map(job, PROFILE["experience"]))}</div>
    </section>
    <section id="phone-recognition" aria-labelledby="phone-recognition-title">
      <div class="recognition"><h2 id="phone-recognition-title">Recognition</h2><div class="marks">{''.join(marks)}</div></div>
      {cover}
      <div class="awards">{''.join(awards)}</div>
      <a class="more" href="/about"><b>{count("Paper")} papers + {count("ITU contribution")} ITU contribution<br>{count("Certificate")} certificates</b>
        <span>See all {icon("M3 12h18m-7-7 7 7-7 7")}</span></a>
    </section>
  </div>'''

bays = [f for f in ['bay-ba.js', 'bay-ne.js', 'bay-sw.js', 'bay-tz.js', 'bay-or.js', 'bay-de.js', 'bay-wb.js', 'bay-ss.js', 'bay-sa.js'] if os.path.exists(f)]
head = '''<meta charset="utf-8">
<title>Living Lab 3D</title>
<meta name="description" content="Charan Velavan — Embedded and firmware engineer. Ten projects, from circuit board to 5G link, in a 3D lab.">
<meta property="og:title" content="Charan Velavan — Embedded &amp; Firmware Engineer">
<meta property="og:description" content="Drones, robots, 5G, THz filters and an Alexa skill: ten projects in a 3D lab.">
<meta property="og:image" content="og/home.png">
<meta name="claude:viewport-fit-sides" content="cover">
<meta name="theme-color" content="#F7F7F7">
<link rel="modulepreload" href="https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js">
'''
body = R('body.html')
assert body.count('<!--@outlines-->') == 1
body = body.replace('<!--@outlines-->', R('intro-outlines.html')) # traced by tools/outlines.js
for key in ('email', 'linkedin', 'github'):
    body = body.replace('{{' + key + '}}', html.escape(PROFILE['person'][key]))
for name, render in (('about', about), ('phone-top', phone_top), ('phone-employers', phone_employers), ('phone-recognition', phone_recognition)):
    mark = f'<!--@{name}-->'
    assert body.count(mark) == 1, mark
    body = body.replace(mark, render())
out = head + '<style>\n' + switzer() + anek() + R('base.css') + R('proj.css') + R('extra.css') + R('intro.css') + R('scout.css') + R('footer.css') + '@media (max-width: 860px), (max-height: 500px) and (orientation: landscape) {\n' + R('proj-phone.css') + '}\n</style>\n' + body + '''<script type="importmap">
{ "imports": {
  "three": "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js",
  "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/",
  "camera-controls": "https://cdn.jsdelivr.net/npm/camera-controls@3.1.2/dist/camera-controls.module.min.js"
} }
</script>
<script type="module">
''' + 'const DESKBOT_BOM = ' + R('../../../src/content/deskbot-bom.json').strip() + ';\n' + R('cases.js') + R('ui.js').replace('// ===================== Lite stops here', R('settings.js') + R('scout.js') + R('ascii.js') + R('footer.js') + '\n// ===================== Lite stops here') + R('scene.js') + R('core3d.js') + R('ring.js') + R('layouts.js') + labmeta() + R('lab.js') + R('lab-scroll.js') + R('nav.js') + R('pilot.js') + R('drive.js') + R('deskbot.js') + R('hub.js') + R('bays-blender.js') + ''.join(R(b) for b in bays) + R('intro.js') + R('intro-models.js') + R('intro-ascii.js') + R('motion.js') + R('frame.js') + '</script>\n'
open('../living-lab-v7.html', 'w').write(out)
print(len(out), bays)
