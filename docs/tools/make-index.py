#!/usr/bin/env python3
"""docs/index.html(시안 모아 보기)을 다시 만든다.
1) (선택) 시안 HTML 화면 찍기: 저장소 루트에서 python3 -m http.server 8765 → node docs/tools/make-thumbs.js
2) python3 docs/tools/make-index.py  — PNG·찍은 화면을 480px JPEG 썸네일(docs/thumbs/)로 줄이고 페이지를 만든다(Pillow 필요).
영상(mp4)은 화면에 보일 때 소리 없이 돌고, Lottie(json)는 tools/vendor/lottie_light.min.js로 바로 움직인다.
.md는 GitHub에서 보이게 링크한다."""
import html, json, os, re
from PIL import Image

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
THUMBS = os.path.join(ROOT, 'thumbs')
GH = 'https://github.com/daewon-yoon/budger/blob/main/docs/'
TW = 480
PIN = [
    ('design/v2/life/index.html', '버저 놀이터 · 만져 보는 모션'),
    ('design/v2/journey-index.html', '재설계 모아 보기'),
    ('design/v2/redesign/journey/journey-lite.html', '확정 여정 21단계'),
    ('design/v2/redesign/merged-v2.html', '확정 합친 화면 12장'),
    ('design/v2/redesign/buzzer/buzzer.html', '버저 버튼 점검안'),
    ('design/v2/cats/index.html', '대신 낸 돈·카테고리'),
    ('specs/04-hierarchy-tree.html', '화면 트리'),
    ('specs/09-advisor-engines.html', '버저 추천 엔진'),
]
MOTION = ['design/v2/rig/moves.mp4', 'design/v2/land/birth.mp4', 'design/v2/rig/flow.mp4', 'design/v2/motion3/hier.mp4',
          'design/v2/redesign/journey/journey-lite.mp4', 'design/v2/redesign/merged-v2.mp4']
SKIP_DIRS = {'tools', 'fonts', '__pycache__', 'thumbs'}

def title(p):
    try:
        m = re.search(r'<title>(.*?)</title>', open(p, encoding='utf-8', errors='ignore').read(4000), re.S | re.I)
        return html.unescape(m.group(1).strip()) if m and m.group(1).strip() else None
    except OSError:
        return None

def thumb(rel):
    """원본(PNG) 또는 찍어 둔 화면(thumbs/x.html.jpg)을 480px JPEG로. 썸네일 경로(docs 기준)나 None."""
    out = os.path.join(THUMBS, rel + '.jpg')
    src = os.path.join(ROOT, rel) if rel.lower().endswith('.png') else out
    if not os.path.exists(src):
        return None
    try:
        im = Image.open(src)
        if im.width > TW or src != out:
            if not (src != out and os.path.exists(out) and os.path.getmtime(out) >= os.path.getmtime(src)):
                im = im.convert('RGB')
                im.thumbnail((TW, TW * 3))
                if im.height > TW * 1.5:
                    im = im.crop((0, 0, im.width, int(TW * 1.5)))
                os.makedirs(os.path.dirname(out), exist_ok=True)
                im.save(out, 'JPEG', quality=72)
    except Exception:
        return None
    return 'thumbs/' + rel + '.jpg'

groups = {}
for d, ds, fs in os.walk(ROOT):
    ds[:] = sorted(x for x in ds if x not in SKIP_DIRS)
    rel = os.path.relpath(d, ROOT).replace(os.sep, '/')
    if rel == '.':
        continue
    for f in sorted(fs):
        ext = f.rsplit('.', 1)[-1].lower()
        if ext in ('html', 'png', 'mp4', 'md', 'svg') or (ext == 'json' and 'lottie' in rel):
            groups.setdefault(rel, []).append((f, ext))

E = html.escape
def card(p, label, ext):
    if ext == 'html':
        t = thumb(p)
        img = f'<img loading="lazy" src="{E(t)}" alt="">' if t else '<div class="ph">HTML</div>'
        return f'<a class="c" href="{E(p)}">{img}<b>{E(label)}</b></a>'
    if ext == 'png':
        t = thumb(p) or p
        return f'<a class="c" href="{E(p)}"><img loading="lazy" src="{E(t)}" alt=""><b>{E(label)}</b></a>'
    if ext == 'mp4':
        return f'<a class="c" href="{E(p)}"><video muted loop playsinline preload="none" data-src="{E(p)}"></video><b>{E(label)}</b></a>'
    if ext == 'svg':
        return f'<a class="c s" href="{E(p)}"><img loading="lazy" src="{E(p)}" alt=""><b>{E(label)}</b></a>'
    if ext == 'json':
        return f'<a class="c s" href="{E(p)}"><div class="lot" data-lottie="{E(p)}"></div><b>{E(label)}</b></a>'
    return ''

out = ['<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
       '<title>Budger 문서·시안 모아 보기</title><link rel="stylesheet" href="design/v2/fonts/fonts.css"><style>',
       ':root{color-scheme:dark}body{margin:0;background:#0b0b0c;color:#f4f4f5;font-family:SUIT,sans-serif;padding:32px 20px 80px;max-width:1240px;margin:auto}',
       "h1{font:800 34px 'Bricolage Grotesque',SUIT;margin:0 0 6px}h2{font-size:16px;margin:38px 0 12px;color:#a1a1aa;font-weight:700}",
       'p{color:#a1a1aa;margin:0 0 20px;line-height:1.6}a{color:#f4f4f5}',
       '.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:14px}',
       '.c{display:block;background:#141416;border-radius:16px;overflow:hidden;text-decoration:none;transition:background .15s}.c:hover{background:#1c1c1f}',
       '.c img,.c video,.c .ph,.c .lot{display:block;width:100%;aspect-ratio:16/10;object-fit:cover;object-position:left top;background:#0f0f11}',
       '.c.s img,.c .lot{object-fit:contain;background:#f4f4f5;padding:12px;box-sizing:border-box}.c .lot{background:#f4f4f5}',
       '.ph{display:grid!important;place-items:center;color:#52525b;font-weight:800}',
       '.c b{display:block;padding:10px 12px 12px;font-size:13px;font-weight:600;line-height:1.4;word-break:break-all}',
       '.big{grid-template-columns:repeat(auto-fill,minmax(280px,1fr))}.big .c b{font-size:15px}',
       '.m{display:inline-block;margin:10px 12px 0 0;font-size:13px;color:#a1a1aa}</style></head><body>',
       '<h1>Budger 문서·시안</h1><p>저장소 <code>docs/</code>를 그대로 열어 보는 페이지예요. 눌러서 열면 시안이 움직여요. '
       '영상과 버저 Lottie는 여기서 바로 돌아요. .md 문서는 GitHub에서 열려요. 처음이면 저장소 루트 '
       '<a href="https://github.com/daewon-yoon/budger/blob/main/CLAUDE.md">CLAUDE.md</a>부터.</p>',
       '<h2>먼저 볼 것</h2><div class="g big">']
for p, t in PIN:
    if os.path.exists(os.path.join(ROOT, p)):
        out.append(card(p, t, 'html'))
out.append('</div><h2>버저 모션</h2><div class="g big">')
for p in MOTION:
    if os.path.exists(os.path.join(ROOT, p)):
        out.append(card(p, p.split('/')[-1], 'mp4'))
out.append('</div>')
for g in sorted(groups):
    items = groups[g]
    cards = [card(f'{g}/{f}', (title(os.path.join(ROOT, g, f)) or f) if ext == 'html' else f, ext)
             for f, ext in items if ext != 'md']
    mds = [f'<a class="m" href="{E(GH + g + "/" + f)}">{E(f)} ↗</a>' for f, ext in items if ext == 'md']
    if not cards and not mds:
        continue
    out.append(f'<h2>{E(g)}/</h2>')
    if cards:
        out.append('<div class="g">' + ''.join(cards) + '</div>')
    out.append(''.join(mds))
out.append('''<script src="tools/vendor/lottie_light.min.js"></script><script>
const io = new IntersectionObserver((es) => es.forEach((e) => {
  const v = e.target;
  if (v.tagName === 'VIDEO') {
    if (e.isIntersecting) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause();
  } else if (e.isIntersecting && !v._a && window.lottie) {
    v._a = lottie.loadAnimation({ container: v, renderer: 'svg', loop: true, autoplay: true, path: v.dataset.lottie });
  } else if (v._a) { e.isIntersecting ? v._a.play() : v._a.pause(); }
}), { rootMargin: '200px' });
document.querySelectorAll('video[data-src],[data-lottie]').forEach((v) => io.observe(v));
</script></body></html>''')
open(os.path.join(ROOT, 'index.html'), 'w', encoding='utf-8').write('\n'.join(out))
print('docs/index.html', sum(len(v) for v in groups.values()), 'files')
