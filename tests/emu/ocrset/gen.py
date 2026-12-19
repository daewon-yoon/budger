# 비추기·결제 화면 읽기 실험용 합성 그림(실제 가게·카드 정보 없음). python3 gen.py <ttf>
import json, random, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont
F = sys.argv[1] if len(sys.argv) > 1 else '/tmp/suit.ttf'
random.seed(7)
def font(n, w=None):
    f = ImageFont.truetype(F, n)
    try: f.set_variation_by_axes([w or 700])
    except Exception: pass
    return f
won = lambda n: f'{n:,}'
truth = {}
ITEMS = ['삼각김밥', '바나나우유', '생수 2L', '컵라면', '아메리카노', '카페라떼', '샌드위치', '초코과자', '두부', '계란 10구', '우유 900ml', '세제 리필']
# 20장: 계산대 손님 화면 8, 가격표 8, 영수증 위 합계 4
for i in range(20):
    amt = random.choice([1500, 2300, 3800, 4500, 6900, 12300, 15800, 23400, 38900, 54200, 7700, 9900, 18600, 2800, 31000, 47500, 5600, 11200, 26700, 8400])
    kind = 'pos' if i < 8 else 'tag' if i < 16 else 'rcpt'
    if kind == 'pos':
        im = Image.new('RGB', (900, 520), (12, 18, 30)); d = ImageDraw.Draw(im)
        d.text((40, 30), random.choice(['합계 금액', '받을 금액', '결제하실 금액']), font=font(44), fill=(190, 200, 210))
        d.text((40, 120), random.choice(ITEMS) + ' 외 ' + str(random.randint(1, 5)) + '건', font=font(36, 500), fill=(150, 160, 170))
        d.text((40, 230), won(amt) + '원', font=font(150, 800), fill=random.choice([(120, 255, 140), (255, 255, 255), (255, 210, 80)]))
        d.text((40, 430), '할인 ' + won(random.choice([0, 300, 500, 1000])) + '원', font=font(34, 500), fill=(150, 160, 170))
    elif kind == 'tag':
        im = Image.new('RGB', (700, 460), (250, 250, 245)); d = ImageDraw.Draw(im)
        d.rectangle([0, 0, 700, 70], fill=random.choice([(220, 30, 40), (240, 200, 20), (30, 90, 200)]))
        d.text((24, 12), random.choice(['행사', '1+1', '특가', '오늘의 가격']), font=font(40), fill=(255, 255, 255))
        d.text((24, 100), random.choice(ITEMS), font=font(52), fill=(20, 20, 20))
        old = amt + random.choice([500, 1000, 2000])
        d.text((24, 190), won(old) + '원', font=font(40, 500), fill=(130, 130, 130)); d.line([(20, 215), (260, 215)], fill=(130, 130, 130), width=4)
        d.text((24, 260), won(amt), font=font(130, 800), fill=(20, 20, 20)); d.text((24 + 75 * len(won(amt)), 330), '원', font=font(50), fill=(20, 20, 20))
        d.text((24, 410), '100g당 ' + won(random.randint(300, 2000)) + '원', font=font(28, 500), fill=(90, 90, 90))
    else:
        im = Image.new('RGB', (640, 800), (246, 246, 240)); d = ImageDraw.Draw(im); y = 30
        for _ in range(5):
            it = random.choice(ITEMS); p = random.randint(9, 60) * 100
            d.text((30, y), it, font=font(32, 500), fill=(40, 40, 40)); d.text((440, y), won(p), font=font(32, 500), fill=(40, 40, 40)); y += 56
        d.line([(30, y + 10), (610, y + 10)], fill=(80, 80, 80), width=2)
        d.text((30, y + 40), '합 계', font=font(44), fill=(10, 10, 10)); d.text((330, y + 34), won(amt), font=font(60, 800), fill=(10, 10, 10))
    # 사진처럼: 살짝 기울기·흐림·밝기
    im = im.rotate(random.uniform(-6, 6), expand=True, fillcolor=(60, 60, 60)).filter(ImageFilter.GaussianBlur(random.uniform(0.3, 1.6)))
    im.save(f'p{i:02d}.jpg', quality=82); truth[f'p{i:02d}.jpg'] = {'kind': kind, 'amt': amt}
# 10장: 결제 화면 캡처(결제 수단 목록 + 할인 문구)
METHODS = ['신한카드', '현대카드', '삼성카드', 'KB국민카드', '하나카드', '카카오페이', '네이버페이', '토스페이', '지역화폐', '페이코']
DISC = ['즉시할인 10%', '첫 결제 3,000원 할인', '포인트 1,200원 사용', '쿠폰 2,000원', '청구할인 5%', '무이자 3개월']
for i in range(10):
    im = Image.new('RGB', (1080, 1900), (255, 255, 255)); d = ImageDraw.Draw(im)
    d.text((60, 60), '결제하기', font=font(64), fill=(10, 10, 10)); amt = random.choice([12900, 34500, 8800, 56000, 23100])
    d.text((60, 170), '총 결제금액 ' + won(amt) + '원', font=font(48), fill=(10, 10, 10))
    ms = random.sample(METHODS, 4); ds = random.sample(DISC, 2); y = 320
    d.text((60, y), '결제 수단', font=font(40, 500), fill=(110, 110, 110)); y += 80
    for j, m in enumerate(ms):
        d.rounded_rectangle([50, y, 1030, y + 150], 24, outline=(225, 225, 230), width=3, fill=(255, 255, 255) if j else (245, 247, 255))
        d.ellipse([90, y + 50, 140, y + 100], outline=(60, 60, 60), width=5)
        d.text((180, y + 40), m, font=font(46), fill=(15, 15, 15))
        if j < 2: d.text((180, y + 98), ds[j], font=font(30, 500), fill=(230, 60, 40))
        y += 180
    d.rounded_rectangle([50, 1720, 1030, 1840], 30, fill=(20, 110, 255)); d.text((380, 1748), won(amt) + '원 결제', font=font(52), fill=(255, 255, 255))
    im.save(f's{i:02d}.png'); truth[f's{i:02d}.png'] = {'kind': 'pay', 'amt': amt, 'methods': ms, 'discounts': ds}
json.dump(truth, open('truth.json', 'w'), ensure_ascii=False, indent=1)
print(len(truth))
