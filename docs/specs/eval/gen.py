import json,copy
from oracle import solve
V0={'mean':0,'sd':0}
def C(acc,name,cid,spent=0,met=True,earned=0,uses=0,nextB=0,debit=False): return dict(accId=acc,name=name,cardId=cid,spent=spent,met=met,earned=earned,uses=uses,vel=V0,nextB=nextB,debit=debit)
P={
 'couple':dict(label='직장인 커플',cards=[C('a1','굿데이','kb-goodday',spent=570000,uses=30,nextB=21000),C('a2','라이킷','lotte-likit15',uses=10),C('a3','알파벳S','hyundai-alphabet-s',uses=8)],
   locals=[dict(accId='l1',name='지역화폐',bal=30000,rate=10)],coupons=[dict(id='k1',name='편의점 1,000원',cat='conv',off=1000,min=5000,exp='2026-12-31')],wallets=[]),
 'solo20':dict(label='솔로 20대',cards=[C('b1','iD 생활','samsung-idselectall-life',uses=20),C('b2','무빙','hana-moving-allday',uses=12),C('b3','히든','bc-kbank-hidden',uses=5)],locals=[],coupons=[dict(id='k2',name='카페 20%',cat='cafe',rate=0.2,min=0,exp='2026-12-20')],wallets=['네이버페이']),
 'biz':dict(label='자영업자',cards=[C('c1','정석2','woori-jungseok2-super',earned=98000,uses=40),C('c2','Mr.Life','shinhan-mrlife',uses=15),C('c3','체크','lotte-likit15',debit=True,uses=5)],locals=[],coupons=[],wallets=[],taxOver=True),
 'local':dict(label='지역화폐 많이',cards=[C('d1','라이킷','lotte-likit15',uses=20)],locals=[dict(accId='l2',name='지역화폐',bal=200000,rate=10)],coupons=[],wallets=[]),
 'one':dict(label='카드 1장',cards=[C('e1','굿데이','kb-goodday',spent=300000,uses=50,nextB=15000)],locals=[],coupons=[],wallets=[]),
 'eight':dict(label='카드 8장',cards=[C('f1','Mr.Life','shinhan-mrlife',uses=9),C('f2','iD 생활','samsung-idselectall-life',uses=8),C('f3','iD 온라인','samsung-idselectall-online',uses=7),C('f4','히든','bc-kbank-hidden',uses=6),C('f5','굿데이','kb-goodday',spent=650000,uses=5,nextB=20000),C('f6','무빙','hana-moving-allday',earned=49000,uses=4),C('f7','My WE:SH','kb-mywesh',uses=3),C('f8','정석2','woori-jungseok2-super',uses=2)],locals=[],coupons=[],wallets=['카카오페이']),
}
S=[('conv',8500,'GS25','09:00','2026-12-15'),('cafe',6500,'스타벅스','15:00','2026-12-15'),('food',12000,'김밥천국','12:10','2026-12-15'),('groc',45000,'이마트','11:00','2026-12-19'),
   ('shop',30000,'쿠팡','20:00','2026-12-15'),('fuel',60000,'SK에너지','08:00','2026-12-15'),('deliv',25000,'배민','22:00','2026-12-15'),('health',15000,'온누리약국','18:00','2026-12-15'),
   ('groc',30000,'동네마트','19:00','2026-12-16'),('shop',300000,'가구몰','23:00','2026-12-15')]
out=[]
for pk,p in P.items():
    for i,(pl,amt,m,t,d) in enumerate(S):
        inp=dict(today=d,daysLeft=1,amt=amt,place=pl,merchant=m,time=t,taxOver=p.get('taxOver',False),cards=p['cards'],locals=p['locals'],coupons=p['coupons'],wallets=p['wallets'])
        exp=solve(inp)
        out.append(dict(id=f'{pk}-{i+1:02d}',profile=p['label'],input=inp,expect=exp))
json.dump(dict(note='버저 추천 B 엔진 평가 세트. 기획팀 독립 계산기(oracle.py, 스펙 08 v2 4절 점수식)로 만든 정답. vel=0이라 실적 가치는 이번 결제로 실적을 넘기면 nextB, 아니면 0. cardId는 cards.js 카탈로그 id. 지표: 1등(coupon·local·card·wallet 조합) 일치율 ≥95%, 후회 = expect.save − 추천 save 평균 ≤ 50원.',version='2026-12-12',cases=out),open('advisor-eval.json','w'),ensure_ascii=False,indent=1)
print(len(out))
for o in out[:60]: e=o['expect']; print(o['id'],e['coupon'],e['local'],e['card'],e['wallet'],e['save'],e['runnerUpGap'])
