'use strict';
// 임기 말 치적 평가와 다음 판 이월 (E-1). A term closes at the end of 12월 of its tenth calendar year (열 번째
// 해), right after that half-year's 포폄. The first term counts from the year the save began (a save from
// before terms: the year it is first loaded in), or from the next year when that was after 6월, so it runs
// about 228~252 장; every later term is ten years, 240 장. The 어사 scores eight categories, plays them as a
// count-up and gives one of four titles; the game then goes on and the next term begins.
// Points per row = ⌊value × weight⌋, total = the sum. A strong term lands near 1,000 in every row:
//   재물        소지금 + 전장 + 다스리는 고을의 금고 + 산 땅값          100전당 1점
//   다스린 고을   지금 다스리는 고을                               곳당 200점
//   최고 품계     현감 1단계 … 관찰사 6단계                         단계당 200점
//   장수 레벨 합   영입한 장수 레벨의 합                             레벨당 10점
//   찾은 조합     조합 도감에 오른 좋은 조합 (냄새·소음은 빼고)          개당 40점
//   단골         다스리는 고을에서 단골을 맺은 손님                    명당 50점
//   누적 손님     모든 고을 장터에서 값을 치른 손님 (trade.total.buyers)  20명당 1점
//   역할 레벨 합   다스리는 고을 손님 역할 단계의 합                     단계당 6점
// Titles (the player's own magistrate, never a real person): 성실한 수령 0 · 이름난 목민관 2,500 ·
// 어진 방백 5,000 · 팔도 으뜸 목민관 8,000.
// 다음 판 이월 lives in localStorage 'kj.legacy', apart from the save slot: the combo book, the rare guests
// met, best records and one free 정자 in the start town. Never money. ui.js newGame marks state.heir and
// the first scene of that game takes the legacy once; any save loaded later already carries what it took.
// Carried combos sit apart in state.realm.heir.combos: they only open the combo book (streets.known), so
// the score and the first-discovery rewards stay with what this game forms itself (state.realm.combos).
const term=(()=>{
 const D=dominion,year=1440,span=10,store='kj.legacy',beat=.45,sum=.9;
 // [key, label, weight numerator, denominator, weight text]
 const rows=[
  ['wealth','재물',1,100,'100전당 1점'],
  ['towns','다스린 고을',200,1,'곳당 200점'],
  ['office','최고 품계',200,1,'단계당 200점'],
  ['generals','장수 레벨 합',10,1,'레벨당 10점'],
  ['combos','찾은 조합',40,1,'개당 40점'],
  ['bonds','단골',50,1,'명당 50점'],
  ['guests','누적 손님',1,20,'20명당 1점'],
  ['roles','역할 레벨 합',6,1,'단계당 6점']
 ];
 const titles=[
  [0,'성실한 수령','맡은 고을을 무탈하게 지켰습니다. 다음 임기가 더 기대됩니다.'],
  [2500,'이름난 목민관','장터가 붐비고 고을을 칭찬하는 소리가 이웃 고을까지 들립니다.'],
  [5000,'어진 방백','여러 고을이 함께 넉넉해졌습니다. 조정이 그 공을 높이 삽니다.'],
  [8000,'팔도 으뜸 목민관','팔도에 견줄 이가 없는 치적입니다. 그 이름이 오래 전해질 것입니다.']
 ];
 const rank=score=>titles.reduce((i,[min],j)=>score>=min?j:i,0);
 const end=(k,n=k.n)=>(k.year+span*(n+1))*year;
 const fmt=n=>Math.floor(n).toLocaleString();
 const nth=n=>n===1?'첫 임기':(['','','두','세','네','다섯','여섯','일곱','여덟','아홉','열'][n]||n)+' 번째 임기';
 const plain=x=>!!x&&typeof x==='object'&&!Array.isArray(x),finite=Number.isFinite;
 // A record keeps a finite score and a string title, or is dropped; its other fields only in their own type.
 function record(x){
  if(!plain(x)||!finite(x.score)||typeof x.title!=='string')return null;
  const o={score:x.score,title:x.title};
  for(const k of ['name','years'])if(typeof x[k]==='string')o[k]=x[k];
  if(finite(x.wealth))o.wealth=x.wealth;
  return o
 }
 // kj.legacy as a clean record, or null. Whatever is stored (another version, a hand edit, garbage), only
 // the fields below are kept, each in its own shape: combo and rare-guest ids that exist, finite numbers.
 function read(){
  try{
   const L=JSON.parse(localStorage.getItem(store));if(!plain(L))return null;
   const ids=new Set(streets.combos.map(c=>c.id)),rare=new Set(tycoon.rares.map(r=>r.id)),guests={};
   if(plain(L.guests))for(const [id,s] of Object.entries(L.guests))if(rare.has(id)&&plain(s))guests[id]={visits:finite(s.visits)?s.visits:1};
   return {runs:finite(L.runs)?Math.max(0,Math.floor(L.runs)):0,
    combos:Array.isArray(L.combos)?[...new Set(L.combos.filter(id=>ids.has(id)))]:[],
    guests,best:record(L.best),last:record(L.last),pavilion:!!L.pavilion}
  }catch{return null}
 }
 // The term record, backfilled for any save; a new game first takes its legacy.
 function prepare(){
  const r=state?.realm;if(!r)return null;
  if(state.heir){delete state.heir;adopt(r)}
  if(!r.term){const n=almanac.now();r.term={year:n.month>6?n.year+1:n.year,n:0,reviews:[]}}
  return r.term
 }
 function adopt(r){
  const L=read();if(!L)return;
  const book=r.guestbook??={rare:{}};book.rare??={};
  for(const [id,s] of Object.entries(L.guests))book.rare[id]??={...s,carried:1};
  r.heir={runs:L.runs,best:{...L.best},town:D.towns[0],pavilion:L.pavilion,combos:L.combos}
 }
 function values(){
  const ids=D.owned(),town=id=>state.villages?.[id],trade=id=>town(id)?.trade;
  const land=d=>D.prices.slice(0,D.count(d)).reduce((s,n)=>s+n,0);
  // 재물 in the four parts the window spells out under the rows.
  const parts={money:state.money,bank:state.bank||0,hold:ids.reduce((s,id)=>s+D.deed(id).hold,0),land:ids.reduce((s,id)=>s+land(D.deed(id)),0)};
  return {
   wealth:parts.money+parts.bank+parts.hold+parts.land,parts,
   towns:ids.length,
   office:almanac.court().grade+1,
   generals:Object.values(armory.stateOf().leaders).reduce((s,g)=>s+(g.lv||1),0),
   combos:streets.combos.filter(c=>c.points>0&&streets.formed(c)).length,
   bonds:ids.reduce((s,id)=>s+(trade(id)?.bonds?.length||0),0),
   guests:Object.values(state.villages||{}).reduce((s,a)=>s+(a.trade?.total?.buyers||0),0),
   roles:ids.reduce((s,id)=>s+(trade(id)?.roleXp?tycoon.roleSum(town(id)):0),0)
  }
 }
 function tally(){
  const v=values(),list=rows.map(([k,,num,den])=>({k,value:v[k],points:Math.floor(v[k]*num/den)}));
  list[0].parts=v.parts;
  return {rows:list,total:list.reduce((s,x)=>s+x.points,0)}
 }
 // Called from tycoon.tick after the 포폄 and the towns of that step. once() keeps it to one per term.
 // hold: that 포폄's card is up in the town desk. The review is taken and saved at once and its window waits for
 // the card to close (k.wait, saved with the game), so the two never share the screen: the 포폄 first.
 function tick(hold){
  const k=prepare();if(!k||state.academy)return;
  if(almanac.now().t>=end(k)){const n=k.n++;once('term:'+n,()=>{if(hold)k.wait=1;const rv=review(k,n);if(!hold)open(rv)})}
  if(k.wait&&!hold){delete k.wait;const rv=k.reviews.at(-1);if(rv)open(rv)}
 }
 function review(k,n){
  const close=end(k,n),{rows:list,total}=tally(),r=rank(total);
  // The best before this term: the cross-run record, the one this game started from, this save's reviews.
  const prior=Math.max(read()?.best?.score??-1,state.realm.heir?.best?.score??-1,...k.reviews.map(x=>x.total));
  const rv={n:n+1,from:almanac.at(close-span*year).name,to:almanac.at(close-1).name,t:Math.floor(almanac.now().t),
   name:state.name,rows:list,total,rank:r,prior:prior>=0?prior:null};
  // The review is kept and saved first: the window is its announcement (no notice), and nothing that goes
  // wrong with the legacy afterwards can lose it or throw out of the step.
  k.reviews.push(rv);if(k.reviews.length>5)k.reviews.shift();
  log(rv.from+'~'+rv.to+' 임기 · 어사 치적 평가 '+fmt(total)+'점 · '+titles[r][1],'임무');sound(988);save();
  let L=null;try{L=bequeath(rv)}catch{}
  rv.carry=L&&{combos:L.combos.length,guests:Object.keys(L.guests).length,best:L.best.score};
  if(!L)log('이월 기록을 저장하지 못했습니다','안내');
  save();return rv
 }
 // Merge this term into the cross-run record and store it; null when it cannot be stored. Only unlocks and
 // records: there is no money field. runs counts term reviews (one per bequest), not games.
 function bequeath(rv){
  const L=read(),best=L?.best||{},r=state.realm,top=rv.total>=(best.score??-1);
  const next={version:1,runs:(L?.runs||0)+1,
   combos:[...new Set([...(L?.combos||[]),...(r.heir?.combos||[]),...(r.combos||[])])],
   guests:{...L?.guests,...r.guestbook?.rare},
   best:{score:top?rv.total:best.score,title:top?titles[rv.rank][1]:best.title,name:top?rv.name:best.name,
    wealth:Math.max(best.wealth||0,rv.rows[0].value)},
   last:{score:rv.total,title:titles[rv.rank][1],name:rv.name,years:rv.from+'~'+rv.to},
   pavilion:true};
  try{localStorage.setItem(store,JSON.stringify(next))}catch{return null}
  return next
 }
 function shown(x){
  const n=x.value;
  return ({wealth:fmt(n)+'전',towns:n+'곳',office:almanac.offices[n-1]+' · '+n+'단계',generals:'Lv 합 '+n,
   combos:n+'개',bonds:n+'명',guests:fmt(n)+'명',roles:n+'단계'})[x.k]
 }
 function card(rv){
  const [,name,words]=titles[rv.rank],c=rv.carry,start=places[D.towns[0]][0],p=rv.rows[0].parts;
  const standing=rv.prior==null?'첫 치적 기록입니다.':rv.total>rv.prior?'지난 최고 '+fmt(rv.prior)+'점을 넘은 새 최고 기록입니다.':
   rv.total===rv.prior?'최고 기록과 같습니다 ('+fmt(rv.prior)+'점).':'최고 기록 '+fmt(rv.prior)+'점에는 못 미쳤습니다.';
  // 계속하기 goes on with this very game; the legacy is for a 새 여정 begun from the start screen.
  return '<div class="tmLead"><b>'+rv.from+' ~ '+rv.to+'</b><span>'+nth(rv.n)+' 10년을 마치며 어사가 고을을 두루 살폈습니다.</span></div>'+
   '<div class="tmRows">'+rv.rows.map((x,i)=>'<div class="tm" data-k="'+x.k+'"><b>'+rows[i][1]+'</b><span>'+shown(x)+'</span><small>'+rows[i][4]+'</small><strong>0</strong></div>').join('')+'</div>'+
   (p?'<p class="tmWealth">재물 '+fmt(rv.rows[0].value)+'전 = 소지금 '+fmt(p.money)+' + 전장 '+fmt(p.bank)+' + 고을 금고 '+fmt(p.hold)+' + 산 땅값 '+fmt(p.land)+'</p>':'')+
   '<div class="tmTotal"><span>치적 합계</span><strong>0</strong><small>점</small></div>'+
   '<div class="tmTitle"><i class="seal s2 big">績</i><b>'+name+'</b><span>어사 평 · '+words+'</span></div>'+
   '<p class="tmBest">'+esc(rv.name)+' · '+standing+'</p>'+
   '<p class="tmCarry">계속하기 · 이 판이 그대로 다음 임기로 이어집니다. 돈과 건물, 고을, 품계가 모두 그대로입니다.<br>'+
   (c?'새 여정 · 처음 화면에서 새 여정을 시작하면 조합 도감 '+c.combos+'개 · 귀한 손님 '+c.guests+'명 · 최고 기록 '+fmt(c.best)+'점 · '+start+' 정자 1채(값 없이)를 가져갑니다. 돈과 건물, 고을은 새 여정에 가져가지 않습니다.':
    '새 여정에 가져갈 기록을 저장하지 못했습니다. 이번 평가는 이 저장에만 남습니다.')+'</p>'+
   '<div class="tmFoot"><small>화면을 누르거나 아무 키나 누르면 끝까지 바로 봅니다.</small><button id="termGo" class="ok">계속하기</button></div>'
 }
 // The count-up runs on the game clock t: row by row, then the title. The total adds up what the rows show, so it
 // climbs with them and lands on the sum. A click or key skips it.
 let show=null,ticker=0;
 function paint(e){
  const box=document.querySelector('#overlay .termReview');if(!box||!show)return;
  let got=0;
  box.querySelectorAll('.tm').forEach((el,i)=>{
   const f=clamp((e-i*beat)/beat,0,1),n=Math.floor(show.rv.rows[i].points*f);got+=n;
   el.classList.toggle('on',f>0);el.querySelector('strong').textContent=fmt(n)
  });
  box.querySelector('.tmTotal strong').textContent=fmt(got);
  box.classList.toggle('done',e>=rows.length*beat+sum)
 }
 function stop(){clearInterval(ticker);ticker=0}
 function step(){
  if(panel!=='term'||!show){stop();show=null;return}
  const e=show.done?Infinity:t-show.at;paint(e);
  if(e>=rows.length*beat+sum){show.done=true;stop()}
 }
 function skip(){if(!show||show.done)return;show.done=true;stop();paint(Infinity)}
 function open(rv,again){
  stop();$('chatInput').blur();win('term','어사 치적 평가',card(rv),'termReview');
  const box=$('overlay');box.insertAdjacentHTML('afterbegin','<div id="termVeil"></div>');
  $('termVeil').onpointerdown=skip;
  box.querySelector('.termReview .pad').onclick=e=>{if(!e.target.closest('#termGo'))skip()};
  $('termGo').onclick=()=>{if(show&&!show.done)skip();else closeUI()};
  show={rv,at:t,done:!!again};paint(again?Infinity:0);
  if(!again)ticker=setInterval(step,40)
 }
 // The last review again, from the 성장 tab (hidden while a new review waits behind the 포폄 card).
 function replay(){const k=state.realm.term;if(k?.wait)return;const rv=k?.reviews?.at(-1);if(rv)open(rv,true)}
 // While the window is open a key skips the count-up, then Enter or Space continues. The browser's and the
 // system's keys (Ctrl/Meta/Alt combos, F1~F12, a lone modifier) and typing in a field pass untouched.
 const passes=e=>e.ctrlKey||e.metaKey||e.altKey||/^F\d+$/.test(e.code)||['Shift','Control','Alt','Meta','AltGraph','CapsLock','OS'].includes(e.key)||
  !!e.target?.closest?.('input,textarea,select');
 addEventListener('keydown',e=>{
  if(panel!=='term'||e.code==='Escape'||passes(e))return;
  e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;
  if(show&&!show.done)skip();else if(e.code==='Enter'||e.code==='Space')closeUI()
 },true);
 // The 정자 from the last term: free, from 초가마을, in the start town, once a game (heir.pavilionUsed is set
 // when it is placed; moving it keeps it, pulling it down loses it).
 const pavilion=a=>{const h=state.realm?.heir;return !!(h?.pavilion&&!h.pavilionUsed&&a&&a.id===h.town&&D.held(a.id)&&!a.sites.some(b=>b.pavilion))};
 // 성장 tab, first section: where the term stands, the weights the 어사 will use (in view from the first year),
 // and the last review.
 function desk(btn){
  const k=prepare();if(!k)return '';
  const now=almanac.now(),close=end(k),last=k.wait?null:k.reviews.at(-1),best=state.realm.heir?.best;
  // A first term begun after 6월 has the year it took office before its ten counted years.
  const left=Math.max(0,Math.ceil((close-now.t)/60)),yearNo=Math.min(span,now.year-k.year-span*k.n+1);
  return '<h3>임기<span>'+nth(k.n+1)+' · '+(yearNo<1?'부임한 해 · 다음 해부터 10년':yearNo+'년째 / 10년')+'</span></h3>'+
   '<p class="marketHint">어사 평가 점수 · 재물 100전당 1 · 고을 곳당 200 · 품계 단계당 200 · 장수 레벨당 10 · 조합 개당 40 · 단골 명당 50 · 손님 20명당 1 · 역할 단계당 6</p>'+
   '<p class="income">어사 치적 평가 · 열 번째 해('+almanac.at(close-1).name+') 12월 말 · '+left+'장 남음'+
   (last?'<br>지난 평가 '+last.from+'~'+last.to+' · '+fmt(last.total)+'점 · '+titles[last.rank][1]:'')+
   (best?.score!=null?'<br>지난 판 최고 '+fmt(best.score)+'점 · '+esc(best.title):'')+'</p>'+
   (pavilion(state.villages?.[state.realm.heir?.town])?'<p class="marketHint">'+places[state.realm.heir.town][0]+' 정자 · 지난 판 치적으로 한 채를 값 없이 지을 수 있습니다 (살림 · 장터 탭).</p>':'')+
   (last?btn('term:open','치적 평가 다시 보기','wide'):'')
 }
 return {prepare,tick,tally,rank,titles,rows,read,replay,pavilion,panel:desk}
})();
