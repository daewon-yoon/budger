# 합성 카드 이용내역 캡처 (실제 카드 정보 없음)
from PIL import Image, ImageDraw, ImageFont
import sys
F = '/System/Library/Fonts/AppleSDGothicNeo.ttc'
f = lambda s: ImageFont.truetype(F, s)
im = Image.new('RGB', (1170, 1800), 'white'); d = ImageDraw.Draw(im)
d.text((60, 80), '이용내역', fill='black', font=f(64))
d.text((60, 200), '12월 이용금액 총 48,400원', fill='black', font=f(44))
y = 330
for date, rows in [('12.18 (목)', [('스타벅스 강남점', '14:20', '4,500원'), ('GS25 역삼점', '09:10', '8,900원')]), ('12.17 (수)', [('교촌치킨 역삼점', '19:40', '35,000원')])]:
    d.text((60, y), date, fill=(120, 120, 120), font=f(40)); y += 90
    for m, tm, a in rows:
        d.text((60, y), m, fill='black', font=f(46)); w = d.textlength(a, font=f(46)); d.text((1110 - w, y), a, fill='black', font=f(46)); y += 64
        d.text((60, y), f'{tm} | 일시불', fill=(130, 130, 130), font=f(36)); y += 110
im.save(sys.argv[1])
