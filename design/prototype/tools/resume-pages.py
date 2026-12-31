# /// script
# requires-python = ">=3.10"
# dependencies = ["pypdfium2==5.0.0", "pillow==12.0.0"]
# ///
"""Run after replacing public/resume.pdf, from the repository root: uv run design/prototype/tools/resume-pages.py

Makes what the résumé viewer (public/cv/viewer.js) shows: a picture of each page, its text and links, and the spots Scout
points at. seo-check.mjs stops the build when the PDF is newer than these."""
import ctypes, hashlib, json, re
from pathlib import Path
import pypdfium2 as pdfium
import pypdfium2.raw as raw

root = Path(__file__).resolve().parents[3]
pdf, out = root / 'public/resume.pdf', root / 'public/cv'
doc = pdfium.PdfDocument(pdf)
sha = hashlib.sha256(pdf.read_bytes()).hexdigest()

def heading(page, text, nth=0):
    """The top of a piece of text, as a fraction of the page height from the top."""
    search, hit = page.get_textpage().search(text, match_case=True), None
    for _ in range(nth + 1):
        hit = search.get_next()
        assert hit, f'"{text}" is not in the résumé: update the spots in resume-pages.py and the tour in viewer.js'
    return 1 - page.get_textpage().get_charbox(hit[0], loose=True)[3] / page.get_height()

def links(page):
    w, h = page.get_size()
    pos, link, found = ctypes.c_int(0), raw.FPDF_LINK(), []
    while raw.FPDFLink_Enumerate(page, pos, link):
        action = raw.FPDFLink_GetAction(link)
        n = raw.FPDFAction_GetURIPath(doc, action, None, 0)
        buf = ctypes.create_string_buffer(n)
        raw.FPDFAction_GetURIPath(doc, action, buf, n)
        r = raw.FS_RECTF()
        raw.FPDFLink_GetAnnotRect(link, r)
        url = buf.value.decode()
        label = re.sub(r'\s+', ' ', page.get_textpage().get_text_bounded(r.left, r.bottom, r.right, r.top)).strip()
        found.append({'url': url, 'label': label or url, 'x': round(r.left / w, 4), 'y': round(1 - r.top / h, 4),
                      'w': round((r.right - r.left) / w, 4), 'h': round((r.top - r.bottom) / h, 4)})
    return found

pages = []
for i, page in enumerate(doc, 1):
    name = f'{i}-{sha[:8]}.webp'
    page.render(scale=2000 / page.get_width()).to_pil().convert('RGB').save(out / name, quality=82, method=6)
    w, h = page.get_size()
    pages.append({'src': f'/cv/{name}', 'width': round(w, 2), 'height': round(h, 2),
                  'text': page.get_textpage().get_text_bounded().replace('\r\n', '\n'), 'links': links(page)})
for old in out.glob('*.webp'):
    if sha[:8] not in old.name: old.unlink()

one, two = doc[0], doc[1]
def spot(page, top, bottom, x=0.03, right=0.97):
    return {'page': page, 'x': x, 'y': round(top - 0.008, 4), 'w': round(right - x, 4), 'h': round(bottom - top + 0.004, 4)}
main = 0.335  # the left edge of page 1's main column
spots = {
    'work': spot(0, heading(one, 'Grundfos', 1), heading(one, 'ZOHO Corporation'), main),
    'featured': spot(0, heading(one, 'FEATURED PROJECT'), 0.992, main),
    'projects': spot(1, heading(two, 'ENGINEERING PROJECTS'), heading(two, 'PUBLICATIONS')),
    'awards': spot(1, heading(two, 'PUBLICATIONS'), 0.992),
    'contact': spot(0, 0.018, heading(one, 'PROFILE') - 0.02),
}
email = next(l['url'] for p in pages for l in p['links'] if l['url'].startswith('mailto:'))
(out / 'pages.json').write_text(json.dumps({'pdf': sha, 'email': email, 'pages': pages, 'spots': spots}, ensure_ascii=False, indent=1) + '\n')
for p in pages: print(p['src'], (root / 'public' / p['src'][1:]).stat().st_size // 1024, 'KB', [l['url'] for l in p['links']])
print(spots)
