/* 폰 크기 + PC 크기 브라우저 두 개를 가짜 구글·Supabase에 붙여 로그인부터 전부 지우기까지 눌러 본다.  node tests/devsync-two.js  (그림은 out/devsync/) */
const http=require('http'),fs=require('fs'),path=require('path');const {chromium,devices}=require('playwright');
const ROOT=path.join(__dirname,'..'),OUT=path.join(ROOT,'out/devsync');fs.mkdirSync(OUT,{recursive:true});
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
const srv=http.createServer((q,r)=>{let f=decodeURIComponent(q.url.split('?')[0]);if(f.endsWith('/'))f+='index.html';if(f==='/api/config'){r.writeHead(200,{'content-type':'application/json'});return r.end(JSON.stringify({supabaseUrl:'https://fake.supabase.co',supabaseAnonKey:'pub'}));}
 const p=path.join(ROOT,f);if(!fs.existsSync(p)){r.writeHead(404);return r.end('{}');}r.writeHead(200,{'content-type':T[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);});
let seq=0;const db=new Map();let drive=null,down=false,who='test@example.com',users=1,noFn=false,wipeDown=false,auth=[];const bodies=[];
const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};
async function fake(c,B){await c.route(u=>/supabase\.co|googleapis\.com|mybudger/.test(u.host),async rt=>{const q=rt.request(),u=new URL(q.url());if(q.method()==='OPTIONS')return rt.fulfill({status:200,headers:cors});const J=(o,s=200)=>rt.fulfill({status:s,headers:cors,contentType:'application/json',body:JSON.stringify(o)});
 if(u.pathname==='/api/config')return J({supabaseUrl:'https://fake.supabase.co',supabaseAnonKey:'pub'});if(u.host.includes('mybudger'))return J({},404);
 if(u.pathname.endsWith('/authorize')){auth.push(u.search);return rt.fulfill({status:200,contentType:'text/html',body:'<script>location.replace('+JSON.stringify(u.searchParams.get('redirect_to')+'&code=abc')+')</script>'});}
 if(u.pathname.endsWith('/settings'))return J({external:{google:true}});
 if(u.pathname.endsWith('/token'))return J({access_token:'at',refresh_token:'rt',provider_token:'gt',user:{email:who,user_metadata:{full_name:'김테스트',given_name:'테스트'}}});
 if(u.pathname.endsWith('/logout'))return J({});
 if(u.host.includes('googleapis')){if(u.pathname.includes('upload')){drive=JSON.parse(q.postData().split('\r\n\r\n')[2].split('\r\n')[0]);return J({id:'f1'});}if(q.method()==='DELETE'){drive=null;return rt.fulfill({status:204,headers:cors});}if(u.searchParams.get('alt'))return J(drive);return J({files:drive?[{id:'f1'}]:[]});}
 if(down)return rt.abort();
 if(u.pathname.endsWith('ggb_account_delete')){if(noFn||q.headers().authorization!=='Bearer at')return J({},404);users--;return rt.fulfill({status:204,headers:cors});}
 if(wipeDown&&/ggb_(wipe|push)$/.test(u.pathname))return rt.abort();
 const a=JSON.parse(q.postData()),fn=u.pathname.split('/').pop();bodies.push(q.postData());
 if(fn==='ggb_pull')return J([...db.values()].filter(r=>r.hh===a.p_hh&&r.seq>a.p_since).sort((x,y)=>x.seq-y.seq).slice(0,1000));
 if(fn==='ggb_push'){for(const r of a.p_rows){const k=a.p_hh+r.id,o=db.get(k);if(!o||o.updated<=r.updated)db.set(k,{...r,hh:a.p_hh,author:a.p_author,seq:++seq});}return J(a.p_rows.length);}
 if(fn==='ggb_wipe'){for(const[k,r]of db)if(r.hh===a.p_hh&&r.author===a.p_author)db.delete(k);return J(null);}
 return J(null);});}
let bad=0;const ok=(n,x,i)=>{if(!x)bad++;console.log(x?'PASS':'FAIL',n,x?'':JSON.stringify(i));};
(async()=>{await new Promise(k=>srv.listen(0,k));const B='http://localhost:'+srv.address().port;const b=await chromium.launch();
 const ph=await b.newContext({...devices['Pixel 7'],serviceWorkers:'block',locale:'ko-KR',timezoneId:'Asia/Seoul'}),pc=await b.newContext({viewport:{width:1440,height:900},serviceWorkers:'block',locale:'ko-KR',timezoneId:'Asia/Seoul',deviceScaleFactor:2});
 await fake(ph);await fake(pc);const P=await ph.newPage(),C=await pc.newPage(),errs=[];for(const p of[P,C])p.on('pageerror',e=>errs.push(e.message));
 const st=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('ggb.v1')));const act=async(p,a)=>{await p.evaluate(a=>{const x=document.createElement('button');x.dataset.act=a;x.hidden=true;document.body.appendChild(x);x.click();x.remove();},a);await p.waitForTimeout(500);};
 const live=s=>s.txs.filter(t=>!t.deleted);
 await P.goto(B+'/');await P.evaluate(()=>{const n=Date.now(),d=new Date();const day=i=>{const x=new Date(d-i*864e5);return new Date(x-x.getTimezoneOffset()*6e4).toISOString().slice(0,10)};const L=[['스타벅스','cafe',5600],['이마트','groc',48200],['GS25','conv',3900],['쿠팡','shop',27900],['김밥천국','food',8500]];
  localStorage.setItem('ggb.web','1');localStorage.setItem('ggb.v1',JSON.stringify({v:1,onboarded:true,welcomed:true,budget:1200000,me:{id:'phoneid',name:'하늘',mode:'solo',sex:'f',updated:n},cycle:{on:true,starts:['2026-12-03'],len:28,plen:5},family:[{id:'f',name:'비밀가족'}],recur:[{id:'rr',rule:{freq:'m',day:d.getDate()},last:day(3),auto:true,tpl:{t:'spend',amt:17000,merchant:'넷플릭스',cat:'sub',acc:'a_card',share:'full'}}],txs:L.map(([m,c,a],i)=>({id:'t'+i,t:'spend',amt:a,merchant:m,cat:c,date:day(0),time:'1'+i+':00',acc:'a_card',share:'full',status:'confirmed',source:'sms',src:'sms',created:n,updated:n}))}));});
 await P.reload();await P.waitForTimeout(1500);
 // PC 먼저 로그인(빈 기기)
 await C.goto(B+'/');await C.evaluate(()=>localStorage.setItem('ggb.web','1'));await C.goto(B+'/index.html');await C.waitForTimeout(1200);
 await C.screenshot({path:OUT+'/pc-1-start.png'});
 await P.goto(B+'/index.html?tab=x');await P.waitForTimeout(800);await P.click('[data-act="settings"],[data-go="set"],[aria-label*="설정"]').catch(()=>{});await P.waitForTimeout(600);await P.screenshot({path:OUT+'/phone-1-settings.png'});
 await act(P,'google-in');await P.waitForTimeout(3500);await P.screenshot({path:OUT+'/phone-2-done.png'});
 ok('폰 로그인 뒤 올라감',db.size>10,db.size);ok('주소의 code 지움',!P.url().includes('code'),P.url());ok('토큰 안 남김',!(await P.evaluate(()=>JSON.stringify(localStorage))).includes('"at"'));
 await C.click('[data-act="google-in"]');await C.waitForTimeout(3500);await C.screenshot({path:OUT+'/pc-2-done.png'});
 let a=await st(P),c=await st(C);ok('PC에 같은 기록',live(c).length===live(a).length&&live(a).length===6,[live(a).length,live(c).length]);ok('예산·이름',c.budget===1200000&&c.me.name==='하늘'&&c.me.id==='phoneid');ok('몸 리듬·가족·성별 안 감',!c.cycle.on&&!c.cycle.starts.length&&!(c.family||[]).length&&c.me.sex===undefined,[c.cycle,c.family,c.me]);
 ok('서버는 암호문만',!bodies.join('').match(/스타벅스|비밀가족|하늘|2026-12-03/));
 await act(C,'sheet-close');await C.waitForTimeout(500);await C.screenshot({path:OUT+'/pc-3-book.png'});
 // PC에서 적기 → 폰
 const say=async(p,t)=>{const i=p.locator('#bookIn, .bookin input, .bookin textarea').first();await i.fill(t);await i.press('Enter');await p.waitForTimeout(2600);};
 await act(P,'sheet-close');
 try{await say(C,'점심 김밥 4500');}catch(e){console.log('say',String(e).slice(0,200));}
 c=await st(C);ok('PC에 적힘',live(c).length===7,live(c).length);
 await act(P,'dev-now');a=await st(P);ok('폰에 보임',live(a).length===7&&a.txs.some(t=>t.amt===4500),live(a).length);
 // 폰 적는 도중(입력칸 포커스)엔 화면을 다시 그리지 않음 + PC 고침이 저절로(20초 주기)
 await C.evaluate(()=>{const s=JSON.parse(localStorage.getItem('ggb.v1'));});
 await P.evaluate(()=>{const s=JSON.parse(localStorage.getItem('ggb.v1'));const t=s.txs.find(x=>x.id==='t1');t.amt=50000;t.updated=Date.now();localStorage.setItem('ggb.v1',JSON.stringify(s));});await P.goto(B+'/index.html');await P.waitForTimeout(2500);
 const f=C.locator('input,textarea').first();if(await f.count()){await f.focus();await C.keyboard.type('쓰는중');}
 await C.waitForTimeout(21000);c=await st(C);ok('20초 안에 저절로',c.txs.find(t=>t.id==='t1').amt===50000,c.txs.find(t=>t.id==='t1').amt);ok('적던 글 그대로',(await f.inputValue().catch(()=>''))==='쓰는중',await f.inputValue().catch(()=>''));await f.fill('');await f.blur();await C.waitForTimeout(600);ok('다 적고 나면 새 금액 보임',(await C.locator('body').innerText()).includes('50,000'));
 // 오프라인 → 다시
 down=true;await act(C,'account');await act(C,'dev-now');await C.waitForTimeout(500);ok('서버 안 닿아도 기록 그대로',live(await st(C)).length===7);down=false;await act(C,'dev-now');await C.waitForTimeout(600);await C.screenshot({path:OUT+'/pc-4-account.png'});
 // 같은 브라우저 두 창
 const C2=await pc.newPage();C2.on('pageerror',e=>errs.push(e.message));await C2.goto(B+'/index.html');await C2.waitForTimeout(2000);ok('둘째 창도 같은 기록',live(await st(C2)).length===7);await C2.close();
 // 서버 기록 지우기
 C.on('dialog',d=>d.accept());P.on('dialog',d=>d.accept());await act(C,'dev-del');await C.waitForTimeout(800);ok('서버 비움',[...db.values()].every(r=>!r.data));await act(P,'dev-now');a=await st(P);ok('폰은 멈추고 기록 그대로',!a.dev&&live(a).length===7,[a.dev&&1,live(a).length]);
 await act(P,'dev-toggle');await P.waitForTimeout(1500);ok('다시 켜기',(await st(P)).dev?.joined&&[...db.values()].some(r=>r.data));
 // 로그아웃·전부 지우기
 await act(C,'dev-toggle');await C.waitForTimeout(1500);ok('PC 다시 이음(같은 기록, 묻지 않음)',live(await st(C)).length===7&&!(await C.locator('[data-join]').count()));await act(C,'google-out');await C.waitForTimeout(800);ok('로그아웃',!(await C.evaluate(()=>localStorage.getItem('ggb.goog')))&&live(await st(C)).length===7);
 // 계정 지우기: 다른 계정·함수 없음이면 아무것도 안 지움 → 기록만 실패 → 끝까지
 const goog=p=>p.evaluate(()=>localStorage.getItem('ggb.goog')),rows=()=>[...db.values()].some(r=>r.data),n0=live(await st(P)).length;
 await act(P,'account');await P.screenshot({path:OUT+'/phone-3-account.png'});
 who='other@example.com';await act(P,'acct-del');await P.waitForTimeout(2500);ok('다른 계정이면 안 지움',users===1&&rows()&&drive&&await goog(P));who='test@example.com';
 noFn=true;await act(P,'acct-del');await P.waitForTimeout(2500);ok('서버 함수 없으면 안 지움',users===1&&rows()&&drive&&await goog(P));noFn=false;
 wipeDown=true;await act(P,'acct-del');await P.waitForTimeout(3000);ok('기록을 못 지우면 열쇠 남김',users===0&&rows()&&drive&&await goog(P)&&(await P.locator('#sheet').innerText()).includes('아직 못 지웠어요'));wipeDown=false;users=1;
 await act(P,'acct-del');await P.waitForTimeout(3000);await P.screenshot({path:OUT+'/phone-4-deleted.png'});ok('계정 지우기',users===0&&!rows()&&!drive&&!(await goog(P)),[users,rows(),drive]);ok('기기 기록은 그대로',live(await st(P)).length===n0&&n0>0,n0);
 ok('토큰 안 남김(지우기)',!(await P.evaluate(()=>JSON.stringify(localStorage)+JSON.stringify(sessionStorage))).includes('"at"'));
 await act(P,'google-in');await P.waitForTimeout(3000);ok('다시 로그인하면 새로 시작',!!drive&&rows()&&live(await st(P)).length===n0);
 await act(P,'wipe-final');await P.waitForTimeout(1500);ok('전부 지우기: 서버도',[...db.values()].every(r=>!r.data)&&!(await P.evaluate(()=>localStorage.getItem('ggb.goog'))));
 ok('오류 없음',!errs.length,errs);console.log(auth[0]&&decodeURIComponent(auth[0]).slice(0,200));await b.close();srv.close();console.log(bad?bad+' FAIL':'ALL PASS');})();
