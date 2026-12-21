/* 오소리 리그 + 모션 12종 (디자인 design/v2/rig/rig.js 그대로, 전역 오염 막으려고 BRig로 감쌈) */
window.BRig = (() => {
const DOME="M10 200 C10 104 60 44 130 44 C200 44 250 104 250 200Z",STRIPE="M130 44 C142 44 148 60 148 84 L146 132 C146 146 140 156 130 156 C120 156 114 146 114 132 L112 84 C112 60 118 44 130 44Z";
const K='#0b0b0c',Wh='#f4f4f5';
function badgerSVG(id,{sticker=false,vb="-70 -200 400 440",base=false}={}){ // base: 타일처럼 아래가 잘리는 자리에서 몸 아래를 잉크로 이어 둔다(폴짝 뛸 때 발밑이 비지 않게)
 const sil=`<circle cx="62" cy="62" r="18"/><circle cx="198" cy="62" r="18"/><path d="${DOME}"/><rect x="66" y="180" width="34" height="32" rx="11"/><rect x="160" y="180" width="34" height="32" rx="11"/>`;
 // 스티커(어두운 바탕)면 잔상은 흰색·옅게, 필터 그룹 밖에 (외곽선이 붙어 회색 판이 되지 않게)
 const gh=(sticker?[.22,.12,.06]:[.32,.18,.09]).map(o=>`<g class="gh" opacity="0" fill="${sticker?Wh:K}" data-o="${o}">${sil}</g>`).join('');
 return `<svg viewBox="${vb}" class="bsvg" id="${id}" overflow="visible" aria-hidden="true" focusable="false">
 <defs><filter id="st-${id}" x="-30%" y="-30%" width="160%" height="160%"><feMorphology in="SourceAlpha" operator="dilate" radius="11" result="d"/><feFlood flood-color="${Wh}"/><feComposite in2="d" operator="in" result="o"/><feMerge><feMergeNode in="o"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
 <ellipse class="shadow" cx="130" cy="216" rx="96" ry="9" fill="${K}" opacity=".14"/>
 <g class="dust" fill="#c4c4c8">${[[40,206],[220,206],[10,196],[250,196],[90,212],[170,212]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="9" opacity="0"/>`).join('')}</g>
 <g class="lines" stroke="${K}" stroke-width="6" stroke-linecap="round" opacity="0"><path d="M70 230v40M130 236v56M190 230v40"/></g>
 ${sticker?gh:''}<g ${sticker?`filter="url(#st-${id})"`:''}>${sticker?'':gh}
 <g class="tl"><g class="br"><g class="rig">
  ${base?`<rect x="10" y="196" width="240" height="300" fill="${K}"/>`:''}
  <g class="ftL"><rect x="66" y="190" width="34" height="22" rx="11" fill="${K}"/></g><g class="ftR"><rect x="160" y="190" width="34" height="22" rx="11" fill="${K}"/></g>
  <g class="head">
   <g class="earL"><circle cx="62" cy="62" r="18" fill="${K}"/><g class="acc a-muff" opacity="0"><circle cx="60" cy="64" r="22" fill="#c4c4c8" stroke="#8e8e96" stroke-width="3"/></g><g class="acc a-flower" opacity="0">${[0,72,144,216,288].map(d=>`<circle cx="52" cy="38" r="7.5" fill="${Wh}" stroke="#d4d4d8" stroke-width="2" transform="rotate(${d} 52 48)"/>`).join('')}<circle cx="52" cy="48" r="6" fill="#ffc21a"/></g><g class="acc a-snow" opacity="0"><path d="M45 56 Q47 41 62 41 Q77 41 79 56 Q70 50 62 52 Q54 50 45 56Z" fill="${Wh}" stroke="#d4d4d8" stroke-width="2"/></g></g><g class="earR"><circle cx="198" cy="62" r="18" fill="${K}"/><g class="acc a-muff" opacity="0"><circle cx="200" cy="64" r="22" fill="#c4c4c8" stroke="#8e8e96" stroke-width="3"/></g><g class="acc a-snow" opacity="0"><path d="M181 56 Q183 41 198 41 Q213 41 215 56 Q206 50 198 52 Q190 50 181 56Z" fill="${Wh}" stroke="#d4d4d8" stroke-width="2"/></g></g>
   <g class="chL" style="transform:scale(0)"><circle cx="34" cy="172" r="34" fill="${K}"/></g><g class="chR" style="transform:scale(0)"><circle cx="226" cy="172" r="34" fill="${K}"/></g>
   <path d="${DOME}" fill="${K}"/><path class="stripe" d="${STRIPE}" fill="${Wh}"/><ellipse class="nose" cx="130" cy="150" rx="11" ry="8" fill="${K}"/>
   <g class="blush" opacity="0" fill="${Wh}"><ellipse cx="74" cy="140" rx="12" ry="6.5" opacity=".2"/><ellipse cx="186" cy="140" rx="12" ry="6.5" opacity=".2"/></g>
   <g class="gz"><g class="blk"><g class="eyes">
    <g class="e eo"><circle cx="96" cy="118" r="7" fill="${Wh}"/><circle cx="164" cy="118" r="7" fill="${Wh}"/></g>
    <g class="e eh" opacity="0"><path d="M88 121q8-10 16 0M156 121q8-10 16 0" stroke="${Wh}" stroke-width="5" fill="none" stroke-linecap="round"/></g>
    <g class="e ec" opacity="0"><path d="M88 121q8 6 16 0M156 121q8 6 16 0" stroke="${Wh}" stroke-width="5" fill="none" stroke-linecap="round"/></g>
    <g class="e ef" opacity="0"><path d="M88 119h16M156 119h16" stroke="${Wh}" stroke-width="5" stroke-linecap="round"/></g>
    <g class="e ex" opacity="0"><path d="M89 112l14 12M103 112l-14 12M157 112l14 12M171 112l-14 12" stroke="${Wh}" stroke-width="5" stroke-linecap="round"/></g>
    <g class="e ew" opacity="0"><circle cx="96" cy="118" r="10.5" fill="${Wh}"/><circle cx="164" cy="118" r="10.5" fill="${Wh}"/></g>
    <g class="e es" opacity="0" fill="${Wh}"><path d="M96 106c1.6 7.4 4.6 10.4 12 12c-7.4 1.6-10.4 4.6-12 12c-1.6-7.4-4.6-10.4-12-12c7.4-1.6 10.4-4.6 12-12z"/><path d="M164 106c1.6 7.4 4.6 10.4 12 12c-7.4 1.6-10.4 4.6-12 12c-1.6-7.4-4.6-10.4-12-12c7.4-1.6 10.4-4.6 12-12z"/></g>
    <g class="e el" opacity="0" fill="${Wh}"><path d="M96 128c-9-6.5-13-11-13-16a7 7 0 0 1 13-3.6a7 7 0 0 1 13 3.6c0 5-4 9.5-13 16z"/><path d="M164 128c-9-6.5-13-11-13-16a7 7 0 0 1 13-3.6a7 7 0 0 1 13 3.6c0 5-4 9.5-13 16z"/></g>
    <g class="e ez" opacity="0" fill="${Wh}"><path d="M88.5 117a7.5 7.5 0 0 0 15 0zM156.5 117a7.5 7.5 0 0 0 15 0z"/></g>
    <g class="e eq" opacity="0"><circle cx="96" cy="118" r="7" fill="${Wh}"/><path d="M156 121q8-10 16 0" stroke="${Wh}" stroke-width="5" fill="none" stroke-linecap="round"/></g>
    <g class="e eg" opacity="0"><rect x="72" y="103" width="116" height="30" rx="13" fill="${K}" stroke="${Wh}" stroke-width="5.5"/><path d="M86 125l13-14M104 125l8-9M150 125l13-14" stroke="${Wh}" stroke-width="4.5" stroke-linecap="round" opacity=".55"/></g>
    <g class="e eu" opacity="0"><path d="M88 123l16-7M172 123l-16-7" stroke="${Wh}" stroke-width="5" stroke-linecap="round"/></g>
   </g></g></g>
   <g class="acc a-band" opacity="0"><path d="M60 46 Q130 -12 200 46" fill="none" stroke="#8e8e96" stroke-width="8" stroke-linecap="round"/></g>
   <g class="acc a-snow a-snowcap" opacity="0"><path d="M88 66 Q92 40 130 37 Q168 40 172 66 Q160 55 146 59 Q130 50 114 59 Q100 55 88 66Z" fill="${Wh}" stroke="#d4d4d8" stroke-width="2"/></g>
   <g class="acc a-leaf" opacity="0"><g transform="rotate(-14 130 46)"><path d="M130 50 C96 44 84 12 104 -4 C112 6 122 -2 130 -12 C138 -2 148 6 156 -4 C176 12 164 44 130 50Z" fill="#ffc21a"/><path d="M130 50V6M130 30l-16-12M130 30l16-12" fill="none" stroke="#b88200" stroke-width="3.5" stroke-linecap="round"/></g></g>
   <g class="acc a-party" opacity="0"><path d="M104 52 L134 -6 L164 48 Q134 38 104 52Z" fill="#ffc21a"/><path d="M117 27l30 6M124 13l17 4" stroke="${K}" stroke-width="5" stroke-linecap="round"/><circle cx="134" cy="-6" r="9" fill="${Wh}" stroke="#d4d4d8" stroke-width="2"/></g>
   <g class="acc a-santa" opacity="0"><path d="M84 62 C92 22 138 -6 176 6 C198 12 208 26 206 34 C192 24 180 32 174 58 Z" fill="#e5484d"/><path d="M82 64 Q128 44 176 58" fill="none" stroke="#d4d4d8" stroke-width="21" stroke-linecap="round"/><path d="M82 64 Q128 44 176 58" fill="none" stroke="${Wh}" stroke-width="16" stroke-linecap="round"/><circle cx="207" cy="35" r="11" fill="${Wh}" stroke="#d4d4d8" stroke-width="2.5"/></g>
  </g>
 </g></g></g></g>
 <g class="wx" aria-hidden="true"></g>
 <g class="fx" font-family="SUIT,sans-serif" font-weight="800" fill="${K}">
  <text class="z z1" x="220" y="40" font-size="40" opacity="0">z</text><text class="z z2" x="250" y="10" font-size="30" opacity="0">z</text><text class="z z3" x="274" y="-14" font-size="22" opacity="0">z</text>
  <path class="sweat" d="M238 40c10 14 14 22 14 28a14 14 0 0 1-28 0c0-6 4-14 14-28z" fill="#9ad0ff" opacity="0"/>
  <g class="spark" opacity="0" stroke="${K}" stroke-width="6" stroke-linecap="round"><path d="M-10 60l-22-12M-14 100h-26M270 60l22-12M274 100h26"/></g>
  <rect class="scanl" x="-6" y="40" width="272" height="7" rx="3.5" fill="${Wh}" opacity="0"/>
  <g class="mag" opacity="0"><circle cx="0" cy="0" r="30" fill="${Wh}" fill-opacity=".16" stroke="${Wh}" stroke-width="9"/><path d="M22 22l26 26" stroke="${Wh}" stroke-width="12" stroke-linecap="round"/></g>
  <g class="coin" opacity="0"><circle cx="130" cy="-60" r="22" fill="#e4e4e7" stroke="${K}" stroke-width="5"/><path d="M130 -72v24" stroke="${K}" stroke-width="5" stroke-linecap="round"/></g>
 </g></svg>`}
const EO='cubic-bezier(.23,1,.32,1)',SP='linear(0,.009,.035 2.1%,.141,.281 6.7%,.723 12.9%,.938 16.7%,1.017,1.077 22.4%,1.095,1.1 26.5%,1.094,1.077 31.6%,1.019 40%,.996 47.2%,.99 55.2%,1.001 71.3%,1)';
const sl=ms=>new Promise(r=>setTimeout(r,ms));
function B(root){const q=s=>root.querySelector(s),qa=s=>[...root.querySelectorAll(s)];
 const o={root,rig:q('.rig'),head:q('.head'),earL:q('.earL'),earR:q('.earR'),eyes:q('.eyes'),chL:q('.chL'),chR:q('.chR'),stripe:q('.stripe'),shadow:q('.shadow'),dust:qa('.dust circle'),lines:q('.lines'),gh:qa('.gh'),fx:q('.fx'),coin:q('.coin'),spark:q('.spark'),sweat:q('.sweat'),z:qa('.z'),ftL:q('.ftL'),ftR:q('.ftR'),tl:q('.tl'),br:q('.br'),gz:q('.gz'),blk:q('.blk'),blush:q('.blush'),nose:q('.nose'),wx:q('.wx'),scanl:q('.scanl'),mag:q('.mag'),acc:qa('.acc')};
 const org=(el,x,y)=>{el.style.transformOrigin=`${x}px ${y}px`};
 org(o.rig,130,212);org(o.head,130,205);org(o.earL,62,78);org(o.earR,198,78);org(o.eyes,130,118);org(o.chL,60,172);org(o.chR,200,172);org(o.shadow,130,216);o.gh.forEach(g=>org(g,130,212));org(o.ftL,83,212);org(o.ftR,177,212);org(o.tl,130,212);org(o.br,130,212);org(o.blk,130,118);org(o.nose,130,150);
 o.chL.style.transform=o.chR.style.transform='scale(0)';
 o.a=(el,kf,d,e=EO,extra={})=>el.animate(kf,{duration:d,easing:e,fill:'forwards',...extra}).finished;
 o.worn=[];o.wear=(names)=>{const w=[].concat(names||[]).flatMap(n=>n==='muff'?['muff','band']:[n]);o.worn=w;o.acc.forEach(g=>{const on=w.some(n=>g.classList.contains('a-'+n));g.setAttribute('opacity',on?1:0)})};
 o.face=(k)=>{root.querySelectorAll('.e').forEach(e=>e.setAttribute('opacity',e.classList.contains(k)?1:0))};
 return o}
// ---------- clips ----------
const C={
async idle(b){b.a(b.rig,[{transform:'scale(1,1)'},{transform:'scale(1.025,.975)'},{transform:'scale(1,1)'}],1800,'ease-in-out');
 await sl(600);await b.a(b.eyes,[{transform:'scaleY(1)'},{transform:'scaleY(.1)'},{transform:'scaleY(1)'}],180,'ease-in-out');
 await sl(400);await b.a(b.earR,[{transform:'rotate(0)'},{transform:'rotate(22deg)'},{transform:'rotate(-8deg)'},{transform:'rotate(0)'}],420,EO);await sl(400)},
async look(b){await b.a(b.eyes,[{transform:'translateX(0)'},{transform:'translateX(-12px)'}],220);b.a(b.head,[{transform:'rotate(0)'},{transform:'rotate(-6deg)'}],300);await sl(500);
 await b.a(b.eyes,[{transform:'translateX(-12px)'},{transform:'translateX(12px)'}],260);b.a(b.head,[{transform:'rotate(-6deg)'},{transform:'rotate(6deg)'}],340);await sl(500);
 b.a(b.head,[{transform:'rotate(6deg)'},{transform:'rotate(0)'}],300);await b.a(b.eyes,[{transform:'translateX(12px)'},{transform:'translateX(0) translateY(-6px)'},{transform:'none'}],400);await sl(300)},
async jump(b,dx=0,dy=-170,spin=0){ // 쇼옹: 웅크림 → 홀쭉하게 늘어나며 발사 + 잔상 → 꼭대기에서 귀 둥실 → 떨어지며 늘어남 → 납작 착지 + 먼지 → 출렁
 b.face('ec');b.a(b.earL,[{transform:'rotate(0)'},{transform:'rotate(-28deg)'}],200);b.a(b.earR,[{transform:'rotate(0)'},{transform:'rotate(28deg)'}],200);
 await b.a(b.rig,[{transform:'scale(1,1)'},{transform:'scale(1.22,.74)'}],220,EO);
 b.face('eo');
 const up=[{transform:'translate(0,0) scale(1.22,.74)'},{transform:`translate(${dx*.25}px,${dy*.45}px) scale(.66,1.42) rotate(${spin*.2}deg)`,offset:.25},{transform:`translate(${dx*.5}px,${dy}px) scale(1,1) rotate(${spin*.5}deg)`}];
 b.lines.animate([{opacity:0,transform:'translateY(0)'},{opacity:.6,transform:'translateY(10px)',offset:.3},{opacity:0,transform:'translateY(60px)'}],{duration:360,fill:'forwards'});
 b.gh.forEach((g,i)=>{g.animate(up,{duration:320,delay:(i+1)*35,easing:'cubic-bezier(.15,.85,.35,1)',fill:'forwards'});g.animate([{opacity:0},{opacity:g.dataset.o,offset:.15},{opacity:0}],{duration:420,delay:(i+1)*35,fill:'forwards'})});
 b.a(b.shadow,[{transform:'scale(1)',opacity:.14},{transform:`translateX(${dx*.5}px) scale(.45)`,opacity:.05}],320);
 b.a(b.earL,[{transform:'rotate(-28deg)'},{transform:'rotate(18deg) translateY(-8px)'}],380,EO);b.a(b.earR,[{transform:'rotate(28deg)'},{transform:'rotate(-18deg) translateY(-8px)'}],380,EO);
 await b.a(b.rig,up,320,'cubic-bezier(.15,.85,.35,1)');
 await sl(120);
 const down=[{transform:`translate(${dx*.5}px,${dy}px) scale(1,1) rotate(${spin*.5}deg)`},{transform:`translate(${dx}px,0) scale(.84,1.2) rotate(${spin}deg)`}];
 b.a(b.shadow,[{transform:`translateX(${dx*.5}px) scale(.45)`,opacity:.05},{transform:`translateX(${dx}px) scale(1)`,opacity:.14}],260,'cubic-bezier(.5,0,.9,.5)');
 b.a(b.earL,[{transform:'rotate(18deg) translateY(-8px)'},{transform:'rotate(-10deg) translateY(-14px)'}],260);b.a(b.earR,[{transform:'rotate(-18deg) translateY(-8px)'},{transform:'rotate(10deg) translateY(-14px)'}],260);
 await b.a(b.rig,down,260,'cubic-bezier(.5,0,.9,.5)');
 b.dust.forEach((d,i)=>{const s=i%2?1:-1;d.animate([{opacity:.9,transform:`translate(${dx}px,0) scale(.4)`},{opacity:0,transform:`translate(${dx+s*(30+i*8)}px,${-10-i*3}px) scale(1.4)`}],{duration:480,easing:EO,fill:'forwards'})});
 b.a(b.earL,[{transform:'rotate(-10deg) translateY(-14px)'},{transform:'rotate(20deg) translateY(6px)'},{transform:'rotate(-6deg)'},{transform:'rotate(0)'}],620,EO);b.a(b.earR,[{transform:'rotate(10deg) translateY(-14px)'},{transform:'rotate(-20deg) translateY(6px)'},{transform:'rotate(6deg)'},{transform:'rotate(0)'}],620,EO);
 await b.a(b.rig,[{transform:`translate(${dx}px,0) scale(1.32,.68)`},{transform:`translate(${dx}px,0) scale(.9,1.1)`,offset:.35},{transform:`translate(${dx}px,0) scale(1.04,.97)`,offset:.65},{transform:`translate(${dx}px,0) scale(1,1)`}],560,EO)},
async flip(b){await C.jump(b,0,-200,360);b.rig.getAnimations().forEach(a=>a.cancel())},
async eat(b){b.face('eo');b.a(b.eyes,[{transform:'translateY(0)'},{transform:'translateY(-10px)'}],200);
 await b.a(b.coin,[{opacity:1,transform:'translateY(-80px)'},{opacity:1,transform:'translateY(110px) scale(.7)'}],520,'cubic-bezier(.5,0,.9,.4)');b.coin.animate([{opacity:0}],{duration:1,fill:'forwards'});
 b.stripe.animate([{fill:'#ffc21a'},{fill:'#f4f4f5'}],{duration:500,fill:'forwards'});
 b.face('eh');b.a(b.eyes,[{transform:'translateY(-10px)'},{transform:'none'}],200);
 b.a(b.chL,[{transform:'scale(0)'},{transform:'scale(1.15)'},{transform:'scale(1)'}],380,EO);b.a(b.chR,[{transform:'scale(0)'},{transform:'scale(1.15)'},{transform:'scale(1)'}],380,EO);
 b.a(b.spark,[{opacity:0,transform:'scale(.6)'},{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(1.3)'}],600);
 await b.a(b.rig,[{transform:'scale(1)'},{transform:'scale(1.12,.9)'},{transform:'scale(.97,1.04)'},{transform:'scale(1)'}],520,EO);
 for(let i=0;i<3;i++){await b.a(b.rig,[{transform:'scale(1)'},{transform:'scale(1.03,.97) translateY(2px)'},{transform:'scale(1)'}],220)}// 오물오물
 await sl(300);b.a(b.chL,[{transform:'scale(1)'},{transform:'scale(0)'}],300);await b.a(b.chR,[{transform:'scale(1)'},{transform:'scale(0)'}],300);b.face('eo')},
async deflate(b){b.face('ef');b.a(b.earL,[{transform:'rotate(0)'},{transform:'rotate(-38deg) translateY(16px)'}],500,EO);b.a(b.earR,[{transform:'rotate(0)'},{transform:'rotate(38deg) translateY(16px)'}],500,EO);
 b.a(b.sweat,[{opacity:0,transform:'translateY(-10px)'},{opacity:1,transform:'translateY(0)',offset:.3},{opacity:0,transform:'translateY(40px)'}],1200);
 await b.a(b.rig,[{transform:'scale(1)'},{transform:'scale(.74,.96)',offset:.5},{transform:'scale(.8,.93)',offset:.7},{transform:'scale(.78,.94)'}],900,'ease-out');
 await sl(700);b.a(b.earL,[{transform:'rotate(-38deg) translateY(16px)'},{transform:'none'}],400,EO);b.a(b.earR,[{transform:'rotate(38deg) translateY(16px)'},{transform:'none'}],400,EO);await b.a(b.rig,[{transform:'scale(.78,.94)'},{transform:'scale(1)'}],500,SP);b.face('eo')},
async sleep(b){b.face('ec');b.a(b.earL,[{transform:'none'},{transform:'rotate(-14deg) translateY(6px)'}],600);b.a(b.earR,[{transform:'none'},{transform:'rotate(14deg) translateY(6px)'}],600);
 b.z.forEach((z,i)=>z.animate([{opacity:0,transform:'translate(0,0)'},{opacity:1,offset:.3},{opacity:0,transform:'translate(20px,-40px)'}],{duration:1600,delay:i*350,fill:'forwards'}));
 for(let i=0;i<2;i++){await b.a(b.rig,[{transform:'scale(1)'},{transform:'scale(1.06,.95)'},{transform:'scale(1)'}],1100,'ease-in-out')}
 b.a(b.earL,[{transform:'rotate(-14deg) translateY(6px)'},{transform:'none'}],300);b.a(b.earR,[{transform:'rotate(14deg) translateY(6px)'},{transform:'none'}],300);b.face('eo');await sl(300)},
async shy(b){b.face('ec');await b.a(b.rig,[{transform:'translateY(0)'},{transform:'translateY(150px) scale(1.06,.94)'}],380,EO);await sl(400);b.face('eo');
 await b.a(b.rig,[{transform:'translateY(150px)'},{transform:'translateY(95px)'}],300,EO);await b.a(b.eyes,[{transform:'translateX(0)'},{transform:'translateX(-10px)'},{transform:'translateX(10px)'},{transform:'none'}],900,'ease-in-out');
 await b.a(b.rig,[{transform:'translateY(95px)'},{transform:'translateY(-14px) scale(.92,1.1)',offset:.6},{transform:'none'}],520,EO)},
async bounce(b){b.face('eh');for(let i=0;i<3;i++){await b.a(b.rig,[{transform:'translateY(0) scale(1.1,.9)'},{transform:'translateY(-50px) scale(.92,1.1)',offset:.45},{transform:'translateY(0) scale(1.12,.88)',offset:.9},{transform:'translateY(0) scale(1)'}],420,'ease-in-out');
 b.a(b.earL,[{transform:'none'},{transform:'rotate(16deg) translateY(-8px)'},{transform:'none'}],420);b.a(b.earR,[{transform:'none'},{transform:'rotate(-16deg) translateY(-8px)'},{transform:'none'}],420)}b.face('eo');await sl(300)},
async no(b){b.face('ef');await b.a(b.head,[{transform:'rotate(0)'},{transform:'rotate(-9deg)'},{transform:'rotate(9deg)'},{transform:'rotate(-6deg)'},{transform:'rotate(4deg)'},{transform:'rotate(0)'}],700,'ease-in-out');b.face('eo');await sl(400)},
async dizzy(b){b.face('ex');await b.a(b.rig,[{transform:'rotate(0)'},{transform:'rotate(-10deg)'},{transform:'rotate(8deg)'},{transform:'rotate(-6deg)'},{transform:'rotate(4deg)'},{transform:'rotate(0)'}],1400,'ease-in-out');b.face('eo');await sl(300)},
async dash(b){// 옆으로 쇼옹: 가로로 늘어나며 사라졌다 반대편에서 등장
 await b.a(b.rig,[{transform:'none'},{transform:'scale(1.1,.9) translateX(-12px)'}],180,EO);
 b.lines.animate([{opacity:0},{opacity:.5},{opacity:0}],{duration:300,fill:'forwards'});
 await b.a(b.rig,[{transform:'scale(1.1,.9) translateX(-12px)'},{transform:'translateX(380px) scale(1.7,.6)'}],260,'cubic-bezier(.6,0,.9,.6)');
 b.rig.animate([{transform:'translateX(-380px) scale(1.7,.6)'}],{duration:1,fill:'forwards'});await sl(200);
 await b.a(b.rig,[{transform:'translateX(-380px) scale(1.7,.6)'},{transform:'translateX(14px) scale(.9,1.08)',offset:.7},{transform:'none'}],460,EO);await sl(200)},
};

/* ---------- 살아 있는 버저: 대화·공감·혼자 놀기 클립 (2026-12-22) ----------
   전부 제자리(중립)로 돌아오며 끝난다. 귀 두 짝은 ears(), 몸은 b.rig, 고개는 b.head */
const N='none',IO='ease-in-out';
const ears=(b,l,r,d,e)=>{b.a(b.earL,l.map(t=>({transform:t})),d,e);return b.a(b.earR,r.map(t=>({transform:t})),d,e)};
const rig=(b,k,d,e)=>b.a(b.rig,k.map(t=>typeof t==='string'?{transform:t}:t),d,e);
const head=(b,k,d,e)=>b.a(b.head,k.map(t=>({transform:t})),d,e);
const eyes=(b,k,d,e)=>b.a(b.eyes,k.map(t=>({transform:t})),d,e);
const blush=(b,on,d=260)=>b.blush&&b.blush.animate([{opacity:on?0:1},{opacity:on?1:0}],{duration:d,fill:'forwards'});
Object.assign(C,{
// 끄덕끄덕: "응, 맞아요"
async nod(b){b.face('eh');for(let i=0;i<2;i++){rig(b,[N,'scale(1.04,.95)',N],260,IO);await head(b,[N,'translateY(13px)',N],260,IO)}await sl(160);b.face('eo')},
// 갸웃: "응? 잘 모르겠어요"
async tilt(b){b.face('eo');ears(b,[N,'rotate(-6deg)'],[N,'rotate(24deg) translateY(-6px)'],320);eyes(b,[N,'translate(5px,-4px)'],320);
 await head(b,[N,'rotate(11deg)'],340,SP);await sl(620);await b.a(b.eyes,[{transform:'scaleY(1)'},{transform:'scaleY(.1)'},{transform:'scaleY(1)'}],160,IO);await sl(260);
 ears(b,['rotate(-6deg)',N],['rotate(24deg) translateY(-6px)',N],360);eyes(b,['translate(5px,-4px)',N],300);await head(b,['rotate(11deg)','rotate(-3deg)',N],420)},
// 생각 중: 눈은 위로, 귀가 번갈아 쫑긋, 몸은 천천히 좌우
async think(b){b.face('eo');eyes(b,[N,'translate(9px,-9px)'],300);head(b,[N,'rotate(-4deg)'],400);
 for(let i=0;i<3;i++){rig(b,[N,i%2?'rotate(2.5deg)':'rotate(-2.5deg)',N],520,IO);await b.a(i%2?b.earL:b.earR,[{transform:N},{transform:`rotate(${i%2?-20:20}deg) translateY(-5px)`},{transform:N}],520,EO)}
 head(b,['rotate(-4deg)',N],300);await eyes(b,['translate(9px,-9px)',N],300)},
// 귀 기울이기: 귀 쫑긋 + 몸을 살짝 내밂 (사용자가 말을 적는 동안)
async listen(b){b.face('eo');ears(b,[N,'rotate(-14deg) translateY(-9px)'],[N,'rotate(14deg) translateY(-9px)'],260,SP);await rig(b,[N,'scale(.97,1.05)'],260);
 await sl(700);ears(b,['rotate(-14deg) translateY(-9px)',N],['rotate(14deg) translateY(-9px)',N],340);await rig(b,['scale(.97,1.05)',N],340)},
// 번쩍: 뭔가 알아챔
async perk(b){b.face('ew');ears(b,[N,'rotate(-18deg) translateY(-12px)'],[N,'rotate(18deg) translateY(-12px)'],200,SP);
 await rig(b,[N,'scale(1.08,.9)','translateY(-20px) scale(.92,1.12)','scale(1.05,.95)',N],480,EO);await sl(380);
 b.face('eo');await ears(b,['rotate(-18deg) translateY(-12px)',N],['rotate(18deg) translateY(-12px)',N],320)},
// 빼꼼: 위로 쑥 올라와 왼쪽 위(확인할 거)를 봄
async peekUp(b){b.face('eo');await rig(b,[N,'translateY(-26px) scale(.95,1.07)'],360,SP);eyes(b,[N,'translate(-9px,-9px)'],240);head(b,[N,'rotate(-5deg)'],300);
 await sl(520);await b.a(b.earL,[{transform:N},{transform:'rotate(-24deg)'},{transform:'rotate(8deg)'},{transform:N}],420,EO);await sl(420);
 head(b,['rotate(-5deg)',N],300);eyes(b,['translate(-9px,-9px)',N],260);await rig(b,['translateY(-26px) scale(.95,1.07)','scale(1.04,.96)',N],420,EO)},
// 하품: 길게 늘어났다가 부르르
async yawn(b){b.face('ec');ears(b,[N,'rotate(-20deg) translateY(8px)'],[N,'rotate(20deg) translateY(8px)'],700,IO);
 b.a(b.nose,[{transform:N},{transform:'scale(1.5,2.1)'},{transform:'scale(1.5,2.1)',offset:.75},{transform:N}],1500,IO);
 await rig(b,[N,{transform:'scale(.95,1.1)',offset:.45},{transform:'scale(.95,1.1)',offset:.75},'scale(1.05,.95)',N],1500,IO);
 ears(b,['rotate(-20deg) translateY(8px)',N],['rotate(20deg) translateY(8px)',N],260);b.face('ez');
 await rig(b,[N,'rotate(-5deg)','rotate(5deg)','rotate(-3deg)','rotate(2deg)',N],420);await sl(500);b.face('eo')},
// 기지개
async stretch(b){b.face('ec');await rig(b,[N,'scale(1.14,.88)'],420,IO);ears(b,[N,'rotate(-26deg) translateY(-10px)',N],[N,'rotate(26deg) translateY(-10px)',N],900,IO);
 await rig(b,['scale(1.14,.88)','scale(.9,1.16)'],460,EO);await sl(260);b.face('eh');await rig(b,['scale(.9,1.16)','scale(1.05,.95)',N],480,EO);await sl(260);b.face('eo')},
// 신나서 씰룩씰룩
async wiggle(b){b.face('eh');for(let i=0;i<3;i++){ears(b,[N,'rotate(14deg)',N],[N,'rotate(14deg)',N],300);await rig(b,[N,'rotate(-7deg) translateY(-6px)',N,'rotate(7deg) translateY(-6px)',N],300,IO)}await sl(140);b.face('eo')},
// 콧노래: 느긋하게 좌우
async hum(b){b.face('ec');for(let i=0;i<2;i++){head(b,[N,'rotate(-5deg)',N,'rotate(5deg)',N],1300,IO);await rig(b,[N,'translateY(-4px) scale(.99,1.02)',N,'translateY(-4px) scale(.99,1.02)',N],1300,IO)}b.face('eo')},
// 킁킁: 코가 벌름
async sniff(b){b.face('eo');head(b,[N,'translateY(-6px)'],200);for(let i=0;i<3;i++){await b.a(b.nose,[{transform:N},{transform:'scale(1.35,1.25) translateY(-2px)'},{transform:N}],190,IO)}
 await eyes(b,[N,'translateX(7px)','translateX(-7px)',N],520,IO);await head(b,['translateY(-6px)',N],240)},
// 쓰다듬 받기: 눈 웃음 + 볼터치 + 손 쪽으로 기댐
async pet(b){b.face('eh');blush(b,1);ears(b,[N,'rotate(-16deg) translateY(7px)'],[N,'rotate(16deg) translateY(7px)'],220);
 await rig(b,[N,'scale(1.07,.93)'],200,EO);for(let i=0;i<2;i++){await rig(b,['scale(1.07,.93)','scale(1.09,.91) rotate(-4deg)','scale(1.07,.93)','scale(1.09,.91) rotate(4deg)','scale(1.07,.93)'],560,IO)}
 ears(b,['rotate(-16deg) translateY(7px)',N],['rotate(16deg) translateY(7px)',N],300);await rig(b,['scale(1.07,.93)','scale(.96,1.05)',N],380,EO);await sl(300);blush(b,0,500);b.face('eo')},
// 꿀꺽: 큰돈 나갔을 때. 눈이 커졌다가 땀 한 방울
async gulp(b){b.face('ew');ears(b,[N,'rotate(-12deg) translateY(-8px)'],[N,'rotate(12deg) translateY(-8px)'],180,SP);await rig(b,[N,'scale(.94,1.08)'],200,EO);await sl(420);
 b.a(b.sweat,[{opacity:0,transform:'translateY(-10px)'},{opacity:1,transform:'translateY(0)',offset:.3},{opacity:0,transform:'translateY(40px)'}],900);
 b.face('ef');ears(b,['rotate(-12deg) translateY(-8px)','rotate(-24deg) translateY(8px)'],['rotate(12deg) translateY(-8px)','rotate(24deg) translateY(8px)'],400);
 await rig(b,['scale(.94,1.08)','scale(1.08,.9)','scale(1.03,.97)'],520,EO);await sl(420);b.face('eo');ears(b,['rotate(-24deg) translateY(8px)',N],['rotate(24deg) translateY(8px)',N],360);await rig(b,['scale(1.03,.97)',N],300)},
// 반짝: 돈이 들어왔을 때. 별 눈 + 한 번 폴짝
async sparkle(b){b.face('es');b.a(b.spark,[{opacity:0,transform:'scale(.6)'},{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(1.3)'}],700);
 ears(b,[N,'rotate(16deg) translateY(-8px)',N],[N,'rotate(-16deg) translateY(-8px)',N],520);
 await rig(b,['scale(1.1,.9)',{transform:'translateY(-34px) scale(.93,1.1)',offset:.45},'scale(1.12,.88)','scale(.97,1.03)',N],560,EO);
 await b.a(b.eyes,[{transform:N},{transform:'scale(1.25)'},{transform:N},{transform:'scale(1.25)'},{transform:N}],700,IO);await sl(200);b.face('eo')},
// 하트 눈: 고마울 때
async love(b){b.face('el');blush(b,1);for(let i=0;i<2;i++){b.a(b.eyes,[{transform:N},{transform:'scale(1.3)'},{transform:N}],420,IO);await rig(b,[N,'scale(1.06,.95)',N],420,IO)}await sl(320);blush(b,0,400);b.face('eo')},
// 윙크
async wink(b){b.face('eq');ears(b,[N,N],[N,'rotate(18deg)','rotate(-6deg)',N],420,EO);await head(b,[N,'rotate(7deg)'],240,SP);await sl(480);b.face('eo');await head(b,['rotate(7deg)',N],260)},
// 화들짝: 졸다가 깸
async startle(b){b.face('ew');ears(b,[N,'rotate(-30deg) translateY(-12px)',N],[N,'rotate(30deg) translateY(-12px)',N],520,EO);
 await rig(b,[N,'translateY(-22px) scale(.9,1.14)','scale(1.1,.9)',N],380,EO);await head(b,[N,'rotate(-8deg)','rotate(8deg)','rotate(-5deg)','rotate(3deg)',N],420);b.face('eh');await sl(420);b.face('eo')},
// 꾸벅꾸벅: 한 번의 숨. 깨울 때까지 되풀이해서 부른다
async doze(b){b.face('ec');ears(b,['rotate(-14deg) translateY(6px)','rotate(-14deg) translateY(6px)'],['rotate(14deg) translateY(6px)','rotate(14deg) translateY(6px)'],100);
 head(b,[N,'rotate(5deg) translateY(5px)',N],2600,IO);await rig(b,[N,'scale(1.05,.95)',N],2600,IO)},
// 시무룩 → 토닥: 같이 속상해하고 금방 추스름
async aww(b){b.face('eu');ears(b,[N,'rotate(-30deg) translateY(12px)'],[N,'rotate(30deg) translateY(12px)'],420);await rig(b,[N,'scale(1.04,.94) translateY(4px)'],460,IO);await sl(700);
 await head(b,[N,'rotate(-5deg)','rotate(4deg)',N],620,IO);b.face('ec');await sl(260);b.face('eo');ears(b,['rotate(-30deg) translateY(12px)',N],['rotate(30deg) translateY(12px)',N],420,SP);await rig(b,['scale(1.04,.94) translateY(4px)','scale(.97,1.04)',N],420,EO)},
// 야호: 두 번 폴짝
async cheer(b){b.face('eh');for(let i=0;i<2;i++){ears(b,[N,'rotate(18deg) translateY(-8px)',N],[N,'rotate(-18deg) translateY(-8px)',N],380);
 await rig(b,['scale(1.1,.9)',{transform:`translateY(${-30-i*12}px) scale(.92,1.1) rotate(${i?6:-6}deg)`,offset:.45},'scale(1.12,.88)',N],380,EO)}
 b.a(b.spark,[{opacity:0,transform:'scale(.6)'},{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(1.3)'}],500);await sl(300);b.face('eo')},
// 까꿍: 아래로 숨었다가 눈만 → 쏙
async boo(b){b.face('ec');await rig(b,[N,'translateY(150px) scale(1.06,.94)'],320,'cubic-bezier(.5,0,.9,.5)');await sl(360);b.face('eo');
 await rig(b,['translateY(150px)','translateY(92px)'],260,EO);await eyes(b,[N,'translateX(-9px)','translateX(9px)',N],620,IO);b.face('ew');
 await rig(b,['translateY(92px)','translateY(-20px) scale(.9,1.12)','scale(1.08,.92)',N],480,EO);b.face('eh');await sl(380);b.face('eo')},
// 톡: 눌렸을 때
async boop(b){b.face('ec');await rig(b,[N,'scale(1.14,.84)','scale(.94,1.08)','scale(1.02,.98)',N],420,EO);b.face('eo')},
// 한쪽 보기(-1 왼쪽, 1 오른쪽): 탭을 누르면 그쪽을 힐끗
async glance(b,dir=-1){b.face('eo');head(b,[N,`rotate(${dir*5}deg)`,`rotate(${dir*5}deg)`,N],900,EO);b.a(dir<0?b.earL:b.earR,[{transform:N},{transform:`rotate(${dir*18}deg)`},{transform:N}],420,EO);
 await eyes(b,[N,`translateX(${dir*11}px)`,`translateX(${dir*11}px)`,N],900,EO)},
});

/* ---------- 기다리는 동안(기능별) · 계절·날씨 클립 (2026-12-22, 사용자: "기능별로 로딩중 스캔중 그럴 때도", "계절이나 눈비 크리스마스") ----------
   기다림 클립은 2초 안팎, 제자리에서 끝나 이어 붙여 되풀이할 수 있다 */
const fxa=(el,kf,d,e=IO)=>el&&el.animate(kf,{duration:d,easing:e,fill:'forwards'});
Object.assign(C,{
// 읽는 중(캡처·영수증·파일): 빛줄기가 위에서 아래로 훑고, 눈이 줄을 따라 좌우로
async scan(b){b.face('eo');fxa(b.scanl,[{opacity:0,transform:'translateY(0)'},{opacity:.95,offset:.12},{opacity:.95,offset:.88},{opacity:0,transform:'translateY(160px)'}],1900,'linear');
 head(b,[N,'rotate(-3deg)','rotate(3deg)','rotate(-3deg)','rotate(3deg)',N],1900,IO);
 await eyes(b,[N,'translate(-11px,-6px)','translate(11px,-3px)','translate(-11px,1px)','translate(11px,4px)','translate(-6px,7px)',N],1900,IO);
 await b.a(b.eyes,[{transform:'scaleY(1)'},{transform:'scaleY(.1)'},{transform:'scaleY(1)'}],170,IO);await sl(160)},
// 찾는 중(카드 알아보기·검색): 돋보기를 들고 킁킁 따라감
async hunt(b){b.face('eo');fxa(b.mag,[{opacity:0,transform:'translate(250px,60px) scale(.6)'},{opacity:1,transform:'translate(214px,104px) scale(1)',offset:.14},{opacity:1,transform:'translate(60px,118px) rotate(-12deg)',offset:.5},{opacity:1,transform:'translate(200px,128px) rotate(8deg)',offset:.86},{opacity:0,transform:'translate(250px,60px) scale(.6)'}],2300);
 head(b,[N,'rotate(5deg)','rotate(-6deg)','rotate(5deg)',N],2300,IO);eyes(b,[N,'translate(10px,2px)','translate(-10px,5px)','translate(10px,6px)',N],2300,IO);
 for(let i=0;i<5;i++){await b.a(b.nose,[{transform:N},{transform:'scale(1.35,1.25) translateY(-2px)'},{transform:N}],200,IO);await sl(230)}await sl(140)},
// 가져오는 중(연결·불러오기): 오소리답게 굴을 판다. 흙이 양옆으로 튐
async dig(b){b.face('ec');ears(b,[N,'rotate(-14deg) translateY(6px)'],[N,'rotate(14deg) translateY(6px)'],200);
 for(let i=0;i<5;i++){const s=i%2?1:-1;b.dust.slice(i%2?0:3,i%2?3:6).forEach((d,j)=>d.animate([{opacity:.95,transform:`translate(${s*10}px,4px) scale(.5)`},{opacity:.9,transform:`translate(${s*(54+j*22)}px,${-70-j*26}px) scale(1.1)`,offset:.55},{opacity:0,transform:`translate(${s*(84+j*30)}px,${-30-j*10}px) scale(.8)`}],{duration:520,delay:j*40,easing:'cubic-bezier(.2,.7,.4,1)',fill:'forwards'}));
  await rig(b,[N,`translateY(12px) scale(1.07,.9) rotate(${s*5}deg)`,N],300,IO)}
 b.face('eo');ears(b,['rotate(-14deg) translateY(6px)','rotate(-18deg) translateY(-9px)',N],['rotate(14deg) translateY(6px)','rotate(18deg) translateY(-9px)',N],520,EO);
 await rig(b,[N,'translateY(-14px) scale(.96,1.06)',N],520,EO);await eyes(b,[N,'translateX(-8px)','translateX(8px)',N],420,IO)},
// 세는 중(계산·정리): 동전이 하나씩 톡톡, 그때마다 끄덕
async count(b){b.face('eo');for(let i=0;i<3;i++){const x=(i-1)*46;fxa(b.coin,[{opacity:0,transform:`translate(${x}px,40px) scale(.5)`},{opacity:1,transform:`translate(${x}px,-6px) scale(1)`,offset:.35},{opacity:1,transform:`translate(${x}px,8px) scale(1)`,offset:.7},{opacity:0,transform:`translate(${x}px,50px) scale(.7)`}],520,EO);
  eyes(b,[N,`translate(${x*.2}px,-8px)`,N],520,IO);await head(b,[N,'translateY(8px)',N],520,IO)}
 b.face('eh');await rig(b,[N,'scale(1.05,.95)',N],300,IO);b.face('eo');await sl(120)},
// 가리는 중(카드번호 가리기): "안 볼게요" 눈을 꼭 감고 고개를 돌림. 한쪽 눈으로 살짝 봤다가 다시 감음
async mask(b){b.face('ec');ears(b,[N,'rotate(-26deg) translateY(10px)'],[N,'rotate(26deg) translateY(10px)'],260);await head(b,[N,'rotate(-9deg)'],300,SP);await rig(b,[N,'scale(1.04,.96)'],240);await sl(620);
 b.face('eq');await sl(300);b.face('ec');await rig(b,['scale(1.04,.96)','scale(1.08,.92)','scale(1.04,.96)'],220);await sl(380);
 ears(b,['rotate(-26deg) translateY(10px)',N],['rotate(26deg) translateY(10px)',N],300);head(b,['rotate(-9deg)',N],300);await rig(b,['scale(1.04,.96)',N],300);b.face('eo')},
// 부르르: 머리에 쌓인 눈·빗물을 턴다
async shake(b){b.face('ec');await rig(b,[N,'scale(1.1,.9)'],160,EO);
 b.dust.forEach((d,i)=>{const s=i%2?1:-1;d.animate([{opacity:1,transform:`translate(${s*-40}px,-150px) scale(.5)`},{opacity:0,transform:`translate(${s*(40+i*16)}px,${-190-i*8}px) scale(.9)`}],{duration:560,delay:120+i*20,easing:EO,fill:'forwards'})});
 ears(b,[N,'rotate(26deg)','rotate(-26deg)','rotate(20deg)','rotate(-14deg)',N],[N,'rotate(26deg)','rotate(-26deg)','rotate(20deg)','rotate(-14deg)',N],620,IO);
 await rig(b,['scale(1.1,.9)','rotate(-10deg)','rotate(10deg)','rotate(-8deg)','rotate(7deg)','rotate(-4deg)',N],620,IO);b.face('eh');await sl(360);b.face('eo')},
// 톡: 빗방울·눈송이가 코에 떨어짐
async drip(b){b.face('eo');eyes(b,[N,'translateY(-9px)'],200);await sl(260);b.face('ew');b.a(b.nose,[{transform:N},{transform:'scale(1.4,.7)'},{transform:N}],260,EO);
 await rig(b,[N,'scale(1.06,.93)','scale(.97,1.04)',N],340,EO);await b.a(b.eyes,[{transform:'scaleY(1)'},{transform:'scaleY(.1)'},{transform:'scaleY(1)'},{transform:'scaleY(.1)'},{transform:'scaleY(1)'}],380,IO);b.face('eo');await sl(120)},
// 여름: 선글라스 척
async cool(b){b.face('eo');await head(b,[N,'translateY(8px)'],180,IO);b.face('eg');await head(b,['translateY(8px)','translateY(-4px) rotate(-6deg)'],300,SP);
 ears(b,[N,'rotate(-12deg)',N],[N,'rotate(12deg)',N],500);await sl(1300);await head(b,['translateY(-4px) rotate(-6deg)',N],260);b.face('eo')},
});

/* ---------- 틀기 ----------
   reset: 클립이 남긴 움직임을 지우고 기본 얼굴로. 숨(br)·깜빡임(blk)·시선(gz)·기울기(tl) 층과 내리는 눈·비(wx)는 그대로 둔다.
   play:  한 마리에 클립은 한 번에 하나. 새 클립이 오면 앞 클립은 그 자리에서 끝난다(끝까지 갔으면 true, 끊겼으면 false).
          끊긴 클립이 기다림(sl) 뒤에 얼굴·몸을 다시 건드리지 못하게, 클립에는 죽으면 아무것도 안 하는 손잡이(h)를 준다 */
const NEVER=()=>new Promise(()=>{});
function reset(b){if(b._cur)b._cur();const keep=[b.br,b.blk,b.gz,b.tl];b.root.querySelectorAll('*').forEach(e=>!keep.includes(e)&&!(b.wx&&b.wx.contains(e))&&e.getAnimations&&e.getAnimations().forEach(a=>a.cancel()));b.chL.style.transform=b.chR.style.transform='scale(0)';b.face('eo')}
function play(b,clip,...args){reset(b);return new Promise(res=>{let dead=false;const h=Object.create(b);
 h.a=(...x)=>dead?NEVER():b.a(...x).catch(()=>NEVER());h.face=k=>{dead||b.face(k)};
 const kill=()=>{dead=true;b._cur=null;res(false)};b._cur=kill;
 Promise.resolve().then(()=>C[clip](h,...args)).catch(()=>{}).then(()=>{if(dead)return;b._cur=null;res(true)})})}

return { badgerSVG, B, C, sl, EO, SP, reset, play };
})();
