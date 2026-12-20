'use strict';
// 비결 장수 (건-23). On the first 장 of each 정월 (the calendar's first 60 s slot of a year) a hint seller walks into the
// town in view, or the best held town when none is in view, and stands there until that slot ends. His shop holds up to
// three combos nobody has found yet whose buildings the realm can already build (every member open at its best
// 고을 등급): two good ones and, when there is one, a bad one as a warning at half price. 1단 names one building of the
// set (the last), 60전; 2단 names them all, though not where to put them, 110전; after a 1단, 2단 costs the difference.
// Prices grow ×(1 + 0.25 a year after the first 정월), at most ×2. A hint is kept for good in state.realm.hints
// {id: 1|2} and shown in the 조합 tab of the 장부; what he did not sell leaves with him. The price is spent from the
// town's 장 as 비결 (gazette.spend), so the 결산 card shows it. He never sells a combo already found or open in the
// book. The offers are drawn from the year, not Math.random, so his coming moves no other luck.
// A save from before him (no state.realm.peddler) waits for the next 정월; the academy never sees him.
const peddler=(()=>{
 const base=[60,110];
 const live=()=>!!state?.realm&&!state.academy;
 const plain=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
 const scale=year=>Math.min(2,1+.25*Math.max(0,year-1));
 const price=(c,tier,year)=>Math.round(base[tier-1]*scale(year)*(c.points<0?.5:1));
 const combo=id=>streets.combos.find(c=>c.id===id);
 const place=id=>places[id]?.[0]||'';
 // Every member can be built at 고을 등급 rank (a slot of alternatives needs one of them).
 const reach=(c,rank)=>c.members.every(m=>[].concat(m).some(k=>dominion.need(k)<=rank));
 const top=()=>Math.max(0,...dominion.owned().map(id=>dominion.deed(id).rank||0));
 // Bought hints, repaired in place: known combos only, 1 or 2.
 function hints(){
   if(!live())return {};
   const r=state.realm;if(!plain(r.hints))r.hints={};
   for(const id of Object.keys(r.hints))if(!combo(id)||![1,2].includes(r.hints[id]))delete r.hints[id];
   return r.hints
 }
 const tier=c=>{const h=live()&&state.realm.hints;return plain(h)&&[1,2].includes(h[c.id])?h[c.id]:0};
 // What the book shows of a hidden combo: 1단 the last building, 2단 all of them; '？' for the rest.
 function clue(c){
   const n=tier(c);if(!n)return '';
   return c.members.map((m,i)=>n>1||i===c.members.length-1?[].concat(m).map(k=>streets.labels[k]).join('·'):'？').join(' + ')
 }
 // The visit {year, town, w, offers, gone}. A broken one, or none (a save from before him), waits for the next 정월.
 function visit(){
   const r=state.realm,p=r.peddler;
   if(!plain(p)||!Number.isSafeInteger(p.year))return r.peddler={year:almanac.now().year};
   if(p.town!=null&&!(dominion.towns.includes(p.town)&&Number.isSafeInteger(p.w)&&Array.isArray(p.offers)))return r.peddler={year:p.year};
   return p
 }
 // The visit while he stands in a held town: his 장 is the calendar slot he came in.
 function open(){
   const p=live()&&state.realm.peddler;
   return plain(p)&&p.town&&!p.gone&&Array.isArray(p.offers)&&almanac.now().w===p.w&&dominion.held(p.town)?p:null
 }
 // A fixed shuffle for the year.
 const roll=(id,year)=>{let h=(year+1)*2654435761>>>0;for(const ch of id)h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;return h};
 function stock(year){
   const rank=top(),h=hints(),mix=list=>list.sort((x,y)=>roll(x.id,year)-roll(y.id,year));
   const left=streets.combos.filter(c=>!streets.known(c)&&(h[c.id]||0)<2&&reach(c,rank));
   const good=mix(left.filter(c=>c.points>0)),bad=mix(left.filter(c=>c.points<0));
   const pick=[...good.slice(0,2),...bad.slice(0,1)];
   for(const c of [...good.slice(2),...bad.slice(1)])if(pick.length<3)pick.push(c);
   return pick.sort((x,y)=>(y.points>0)-(x.points>0)).map(c=>c.id)
 }
 // The held town with a market at the highest 등급, then the most sold.
 const best=()=>dominion.owned().map(id=>state.villages?.[id]).filter(a=>a?.trade).sort((x,y)=>dominion.tier(y)-dominion.tier(x)||(y.sold||0)-(x.sold||0))[0]||null;
 // Called from tycoon.tick after the calendar step with the held town in view (or null).
 // Returns {came: town, year} on the step he comes, {left: town id} on the step his 장 ends, otherwise null.
 function tick(here){
   if(!live()||!state.realm.lands)return null;
   const p=visit(),n=almanac.now();
   if(p.town&&!p.gone&&n.w!==p.w){p.gone=true;return {left:p.town}}
   if(n.year<=p.year||n.w%24!==0)return null;
   const a=here?.trade&&dominion.held(here.id)?here:best(),offers=a?stock(n.year):[];
   state.realm.peddler=offers.length?{year:n.year,town:a.id,w:n.w,offers}:{year:n.year};
   return offers.length?{came:a,year:n.year}:null
 }
 const cost=(c,want,year)=>price(c,want,year)-(tier(c)?price(c,tier(c),year):0);
 // A line for the desk either way.
 function buy(a,id,want){
   if(!live())return '';
   const p=open(),c=combo(id);
   if(!p||p.town!==a?.id)return '비결 장수가 이 고을에 없습니다.';
   if(!c||!p.offers.includes(id)||![1,2].includes(want))return '';
   if(streets.known(c))return '이미 찾은 조합입니다.';
   if(tier(c)>=want)return '이미 산 비결입니다.';
   const n=cost(c,want,p.year);
   if(state.money<n)return '소지금이 부족합니다 · '+n+'전';
   state.money-=n;hints()[id]=want;gazette.spend(a,'hint',n);
   return '비결 '+want+'단 · '+clue(c)+' · '+n+'전'
 }
 // The 조합 tab's way in while he stands in this town, or where he is.
 function entry(a,btn){
   const p=open();if(!p)return '';
   return p.town===a.id?btn('view:hintshop','비결 장수 · 조합 비결 사기　〉','wide picked'):'<p class="marketHint">비결 장수가 '+place(p.town)+'에 와 있습니다 · 이번 장까지</p>'
 }
 // The shop: each offer with its hint line and what is already told, 1단 and 2단 with their prices.
 function panel(a,btn){
   const p=open();
   let h='<h3>비결 장수<span>소지금 '+state.money.toLocaleString()+'전</span></h3>';
   if(!p||p.town!==a.id)return h+'<p class="marketHint">'+(p?'비결 장수는 '+place(p.town)+'에 있습니다.':'비결 장수가 떠났습니다. 다음 정월 첫 장에 다시 옵니다.')+'</p><p class="marketHint">산 비결은 장부 조합 탭에 남습니다.</p>';
   h+='<p class="marketHint">찾지 못한 조합의 짝을 알려 드리오. 1단은 건물 하나, 2단은 모두 알려 주오. 자리는 손수 찾으시오. 이번 장이 끝나면 떠나겠소.</p><div class="studyList">';
   for(const id of p.offers){
     const c=combo(id);if(!c)continue;
     const bad=c.points<0,n=tier(c),told=clue(c);
     h+='<div class="study offer'+(bad?' bad':'')+'"><b>'+(bad?'경고':'비결')+'</b><span>'+c.hint+(told?'<br>✧ '+told:'')+'</span><div class="buys">'+
      (streets.known(c)?'<small>이미 찾음</small>':n>1?'<small>모두 앎</small>':(n?'':btn('hint:'+id+'.1','1단 '+cost(c,1,p.year)+'전'))+btn('hint:'+id+'.2','2단 '+cost(c,2,p.year)+'전'))+'</div></div>'
   }
   return h+'</div><p class="marketHint">나쁜 짝은 반값에 경고로 팝니다. 산 비결은 장부 조합 탭에 남습니다.</p>'
 }
 return {base,price,reach,hints,tier,clue,open,tick,buy,entry,panel}
})();
