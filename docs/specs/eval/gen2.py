import json,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from oracle2 import solve
V0={'mean':0,'sd':0}
def C(acc,name,cid,prev=0,spent=0,used=None,cnt=None,total=0,uses=0,nextB=0,debit=False,met=None):
    d=dict(accId=acc,name=name,cardId=cid,prevSpent=prev,spent=spent,used=used or {},cnt=cnt or {},total=total,earned=total,uses=uses,vel=V0,nextB=nextB,debit=debit)
    if met is not None: d['met']=met
    return d
P={
 'couple':dict(label='직장인 커플',cards=[C('a1','굿데이','kb-goodday',prev=650000,spent=570000,uses=30,nextB=21000),C('a2','라이킷','lotte-likit15',uses=10),C('a3','알파벳S','hyundai-alphabet-s',uses=8)],
   locals=[dict(accId='l1',name='지역화폐',bal=30000,rate=10)],coupons=[dict(id='k1',name='편의점 1,000원',cat='conv',off=1000,min=5000,exp='2026-12-31')],wallets=[]),
 'solo20':dict(label='솔로 20대',cards=[C('b1','iD 생활','samsung-idselectall-life',prev=500000,uses=20),C('b2','무빙','hana-moving-allday',uses=12),C('b3','히든','bc-kbank-hidden',prev=450000,uses=5)],locals=[],coupons=[dict(id='k2',name='카페 20%',cat='cafe',rate=0.2,min=0,exp='2026-12-20')],wallets=['네이버페이']),
 'biz':dict(label='자영업자',cards=[C('c1','정석2','woori-jungseok2-super',total=98000,uses=40),C('c2','Mr.Life','shinhan-mrlife',prev=600000,uses=15),C('c3','체크','lotte-likit15',debit=True,uses=5)],locals=[],coupons=[],wallets=[],taxOver=True),
 'local':dict(label='지역화폐 많이',cards=[C('d1','라이킷','lotte-likit15',uses=20)],locals=[dict(accId='l2',name='지역화폐',bal=200000,rate=10)],coupons=[],wallets=[]),
 'one':dict(label='카드 1장 (60만 못 채움)',cards=[C('e1','굿데이','kb-goodday',prev=350000,spent=300000,uses=50,nextB=15000)],locals=[],coupons=[],wallets=[]),
 'eight':dict(label='카드 8장 (한도 거의 참)',cards=[C('f1','Mr.Life','shinhan-mrlife',prev=600000,uses=9),C('f2','iD 생활','samsung-idselectall-life',prev=900000,used={'choice':9000},total=9000,uses=8),C('f3','iD 온라인','samsung-idselectall-online',prev=300000,uses=7),C('f4','히든','bc-kbank-hidden',prev=1200000,total=29000,uses=6),C('f5','굿데이','kb-goodday',prev=700000,spent=650000,used={'life':4000},uses=5,nextB=20000),C('f6','무빙','hana-moving-allday',total=49000,uses=4),C('f7','My WE:SH','kb-mywesh',prev=500000,uses=3),C('f8','정석2','woori-jungseok2-super',uses=2)],locals=[],coupons=[],wallets=['카카오페이']),
}
S=[('conv',8500,'GS25','09:00','2026-12-15'),('cafe',6500,'스타벅스','15:00','2026-12-15'),('food',12000,'김밥천국','12:10','2026-12-15'),('groc',45000,'이마트','11:00','2026-12-19'),
   ('shop',30000,'쿠팡','20:00','2026-12-15'),('fuel',60000,'SK에너지','08:00','2026-12-15'),('deliv',25000,'배민','22:00','2026-12-15'),('health',15000,'온누리약국','18:00','2026-12-15'),
   ('groc',30000,'동네마트','19:00','2026-12-16'),('shop',300000,'가구몰','23:00','2026-12-15')]
out=[]
for pk,p in P.items():
    for i,(pl,amt,m,t,d) in enumerate(S):
        inp=dict(today=d,daysLeft=1,amt=amt,place=pl,merchant=m,time=t,taxOver=p.get('taxOver',False),cards=p['cards'],locals=p['locals'],coupons=p['coupons'],wallets=p['wallets'])
        out.append(dict(id=f'{pk}-{i+1:02d}',profile=p['label'],input=inp,expect=solve(inp)))
note='버저 추천 B 엔진 평가 세트 v2 (2026-12-12). 정답은 기획팀 독립 계산기 specs/eval/oracle2.py — 검수 카탈로그 cards-verified-2026-12.json 기준(전월실적 구간 prevSpent, 혜택별 구간 한도 capByTier, used/cnt/total, 1회 상한, 180일 지난 카드 제외, 할인받은 결제 실적 제외). vel=0이라 실적 가치는 이번 결제로 다음 구간을 넘기면 nextB, 아니면 0. 지표: 1등 일치 ≥95%, 평균 후회 ≤50원.'
json.dump(dict(note=note,version='2026-12-12b',cases=out),open(sys.argv[1],'w'),ensure_ascii=False,indent=1)
for o in out: e=o['expect']; print(o['id'],e['coupon'],e['local'],e['card'],e['wallet'],e['save'],e['score'],e['runnerUpGap'])
