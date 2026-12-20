'use strict';
// Each town owns all freight, reservations, purchasers and receipts in its save.
// Routes and UI live outside the ledger. Nothing here consults a clock or DOM.
function createTownEconomy(api){
 const catalog={
  rice:{food:'주먹밥',price:20},medicinal_herb:{food:'약초',price:30},
  wild_berry:{food:'산딸기',price:16},wooden_chest:{food:'목함',price:88},
  seafish:{food:'생선',price:24},meat:{food:'고기',price:30},egg:{food:'삶은 달걀',price:9}
 };
 const roles=['행상','나들이객','사냥꾼','선비','짐꾼','군졸','양반'];
 // 손님 역할 레벨: each town keeps experience per role. Every level above 1 adds 8% to that role's purse,
 // and floor(Σ√(레벨−1)÷2) more people (at most six) come each market day, so raising roles evenly pays best.
 const steps=[20,50,90,140,200,270,350,440,540];
 const levelOf=xp=>1+steps.filter(n=>xp>=n).length;
 const roleLevel=(a,r)=>levelOf(a.trade.roleXp[r]||0);
 const wallet=(a,r)=>1+.08*(roleLevel(a,r)-1);
 const extraGuests=a=>Math.min(6,Math.floor(roles.reduce((n,_,r)=>n+Math.sqrt(roleLevel(a,r)-1),0)/2));
 // Each named regular likes one kind of shop, from what that role buys, and asks a 숙련 (b.rank) of 2~4 there.
 // Shop, 숙련, gift and amount each hash the uid with their own salt, so they vary independently of one another.
 const likes=[['stall','inn','fishmonger','fairground'],['stall','fairground','herbs'],['stall','herbs','butcher'],['stall','inn','fishmonger','salon'],
  ['stall','inn','fishmonger','butcher'],['stall','herbs','butcher'],['stall','salon','fishmonger']];
 const mix=(n,salt)=>{let h=Math.imul(n^Math.imul(salt,0x27d4eb2f),0x9e3779b1);h=Math.imul(h^h>>>16,0x85ebca6b);return (h^h>>>13)>>>0};
 const liking=q=>{const list=likes[q.role]||likes[0];return {shop:list[mix(q.uid,1)%list.length],rank:2+mix(q.uid,2)%3}};
 // The one gift on binding: 40~120 coins, 평판 +5, or a new named guest introduced.
 const present=q=>{const k=mix(q.uid,3)%3;return k===0?{kind:'money',n:40+10*(mix(q.uid,4)%9)}:k===1?{kind:'fame'}:{kind:'friend'}};
 // 귀한 손님: imagined people only. They wear the guests' own clothes (kinds 0~11) and carry three times the purse.
 const rares=[
  {id:'silk',name:'비단 거상',role:0,kind:6,line:'좋은 물건이 있다 들었소'},
  {id:'traveler',name:'팔도 유람객',role:1,kind:1,line:'이 고을 구경을 왔소'},
  {id:'hunter',name:'산골 명포수',role:2,kind:8,line:'산 너머에서 소문을 들었네'},
  {id:'painter',name:'떠돌이 화원',role:3,kind:7,line:'장터 풍경을 그리러 왔소'},
  {id:'inspector',name:'암행 선비',role:3,kind:3,line:'고을 인심을 살피러 왔소'},
  {id:'guild',name:'보부상 행수',role:4,kind:10,line:'우리 패가 쉬어 가겠소'},
  {id:'captain',name:'노장 수문장',role:5,kind:11,line:'성문 지키던 시절이 생각나는군'},
  {id:'minister',name:'낙향 대감',role:6,kind:9,line:'고향 장터가 그리웠네'}
 ];
 const rareReady=(a,r)=>roleLevel(a,r.role)>=4&&a.trade.fame>=40;
 const guestbook=()=>{const book=state.realm.guestbook??={rare:{}};book.rare??={};return book};
 const given=['연복','금분','무길','도담','복동','강쇠','소월','해랑','풍년','은실','서진','윤호','단비','점례','홍길','연서','수복','재운','설아','정화','호진','유림','덕구','태강','미리','나리','범석','해인','인수','진명','설희','봄이','강산','찬우','다은','시우','모아','산들','운학','월향','만득','보람','연화','두식','현이','이랑','장수','소담'];
 const family=['김','이','최','한','윤','문','황','박','정','홍','조','배','강','허','서','신','노','권','오','차'];
 const length=60;
 const reasons={far:'먼 길',queue:'긴 줄',empty:'품절',price:'가격',closed:'휴업',road:'길 막힘',rain:'비'};
 const quote={far:'길이 너무 멀구나',queue:'다음에 올게요',empty:'다 팔렸네…',price:'용돈이 모자라네',closed:'문을 닫았네',road:'어디로 가지?',rain:'비가 오네, 다음에 와야지'};
 const types={stall:['rice','medicinal_herb','wild_berry','wooden_chest'],inn:['rice','egg','meat','seafish'],herbs:['medicinal_herb'],salon:['wild_berry'],
  fishmonger:['seafish'],butcher:['meat'],fairground:['egg','rice','wild_berry','wooden_chest']};
 const short={stall:'시전',inn:'주막',herbs:'약방',salon:'기방',fishmonger:'생선가게',butcher:'푸줏간',fairground:'장터'};
 // 주막 차림: rice keeps its old 한 상 차림. Eggs, meat and fish come by porter like rice and are cooked
 // into their own dish. 선비 · 짐꾼 · 군졸 · 양반 each lean to one; anyone may order any of them.
 const dishes={rice:'한 상 차림',egg:'달걀찜 상',meat:'장국밥',seafish:'생선구이 상'};
 const taste=['','','','egg','rice','meat','seafish'];
 const shop=b=>!!b&&Object.hasOwn(types,b.k);
 const running=b=>shop(b)&&b.phase==='done'&&!b.paused;
 const site=(a,id)=>a.sites.find(b=>b.id===id);
 const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const pt=(x,y)=>({x,y});
 const count=b=>Object.values(b.shelf).reduce((n,x)=>n+x,0);
 const capacity=b=>(b.k==='fairground'?16:b.lv>1?18:10)+perk(b,'store');
 const clerks=b=>(b.lv===2||b.k==='salon'||b.k==='fairground')&&b.hands!==1?2:1;
 const incoming=(a,b)=>a.trade.freight.reduce((n,f)=>n+(f.to===b.id?f.qty:0),0);
 const inbound=(a,b,k)=>a.trade.freight.reduce((n,f)=>n+(f.to===b.id&&f.item===k?f.qty:0),0);
 // Unasked, an inn keeps at most two of each new ingredient, so rice always has room on its shelf.
 const par=(a,b,k)=>b.k==='inn'&&k!=='rice'?2-(b.shelf[k]||0)-inbound(a,b,k):Infinity;
 const reserved=(a,b,k)=>a.trade.guests.filter(g=>g.target===b.id&&(!k||g.item===k)).length;
 const free=(a,b,k)=>Math.max(0,(b.shelf[k]||0)-reserved(a,b,k));
 const space=(a,b)=>capacity(b)-count(b)-incoming(a,b);
 const name=(b,k)=>b.k==='inn'?dishes[k]:b.k==='herbs'?'약차':b.k==='salon'?'풍류 다과상':b.k==='butcher'?'고기 국밥':catalog[k].food;
 const basePrice=(b,k)=>catalog[k].price+(b.k==='inn'?k==='meat'||k==='seafish'?14:10:b.k==='herbs'?8:b.k==='salon'?40:b.k==='butcher'?8:0);
 // 서당 연구 and 장인 비법서 add a whole percent to every price of that kind of shop (api.lift). With none the sum is
 // left as it was, so prices stay exactly the same.
 const lifted=(b,v)=>{const up=api.lift?.(b.k)||0;return up?v*(100+up)/100:v};
 // 시세 (almanac.js): each good's going rate this 장, 0.8~1.25. Shop prices follow it, and so does what a guest will pay.
 const sise=k=>api.quote?.(k)??1;
 const price=(b,k,a)=>Math.max(1,Math.floor(lifted(b,basePrice(b,k)+(a?streets.profile(a,b).margin:0))*(1+(api.tax()-10)/100)*(1+b.priceStep*.15)*sise(k)));
 const duration=(b,a)=>(b.k==='salon'?b.lv>1?12.54:14.62:b.k==='inn'?11.36:b.k==='herbs'?4.26:b.k==='butcher'?6.2:b.k==='fishmonger'?3.4:b.k==='fairground'?2.5:2.84)*(a?streets.profile(a,b).work*(api.service?api.service(a,b):1):1);
 const nowOf=a=>a.trade.time;
 // 숙련 1~5 (rank) is apart from 증축 (lv). Each paid order is a use; at 25 · 70 · 150 · 280 uses the next rank is ready.
 // A rank brings two points for 솜씨 (만족 +2), 이름값 (고를 때 +3) and 곳간 (진열 +1), four at most on each.
 // The 객주 ranks too: its 보부상 lodgers pay by the night (village-life.js). 대상전 takes no guest's money, so it has none.
 const rankSteps=[25,70,150,280];
 function perk(b,k){return b.perks?.[k]||0}
 const ranked=b=>shop(b)||b?.k==='gaekju';
 const rankReady=b=>ranked(b)&&(b.rank||1)<5&&(b.uses||0)>=rankSteps[(b.rank||1)-1];
 const spare=b=>2*((b.rank||1)-1)-perk(b,'craft')-perk(b,'name')-perk(b,'store');
 // 기대치: a named guest brings their own expectation (0~10), anyone else what their role expects (m.hope, in tenths).
 // Each point expected takes half a point off 만족, so a fully expected guest is 5 less pleased. A guest who comes
// once (귀한 손님, 게시판 초청, 특별 일행) expects nothing and leaves the role's expectation as it was.
 const once=g=>!!(g.rare||g.invited||g.special);
 const hope=(a,g)=>once(g)?0:g.expect??(a.trade.hope[g.role]||0)/10;
 // 흥·난장: each purchase adds half a 흥 (the clock shows whole ones); at fever the next 장 opens a 난장 of two 장.
 const fever=100;
 const festive=a=>a.trade.nanjang>0;
 // 날씨 (almanac.js): 0 맑음 · 1 비 · 2 눈.
 const rainy=()=>api.sky?.()===1;
 function zero(){
  return {arrivals:0,buyers:0,orders:0,units:0,coins:0,fees:0,regulars:0,companions:0,likes:0,
    missed:{far:0,queue:0,empty:0,price:0,closed:0,road:0,rain:0},requests:{},byShop:{},walks:{}}
 }
 function ensure(a){
  const m=a.trade??={version:1,time:0,next:1,freight:[],guests:[],regulars:[],requests:[],residents:[],
   book:[],total:zero(),period:zero(),history:[],traffic:{},wave:0,until:0,party:[],fame:0,roads:{},supply:0,spill:0,settled:0};
  // Earlier versions credited the farm on arrival. Preserve that cash and
  // its historical gross without manufacturing shoppers or new receipts.
  m.priorGross??=Math.max(0,(a.sold||0)-m.total.coins);
  for(const b of a.sites)init(b);
  m.ribbons??=(m.total.orders?1:0)|(m.residents.some(r=>r.arrived)?4:0);
  // Saves from before 손님 역할 레벨 start every role at 0 and have no bonds yet.
  if(!Array.isArray(m.roleXp)||m.roleXp.length!==roles.length||!m.roleXp.every(Number.isFinite))
   m.roleXp=roles.map((_,i)=>Number.isFinite(m.roleXp?.[i])?m.roleXp[i]:0);
  if(!Array.isArray(m.bonds))m.bonds=[];
  // The last 장 whose time has run out (장말 결산). A save from before it has seen every 장 that ended.
  m.closed??=m.wave&&m.time<m.until?m.wave-1:m.wave;
  // Saves from before 기대치 · 흥 · 날씨: nobody expects anything yet, 흥 0, no 난장.
  if(!Array.isArray(m.hope)||m.hope.length!==roles.length||!m.hope.every(Number.isFinite))
   m.hope=roles.map((_,i)=>Number.isFinite(m.hope?.[i])?m.hope[i]:0);
  m.heung??=0;m.nanjang??=0;m.rush??=null;
  // Goods sold were one an order until a 난장 could sell two; nobody had turned back in the rain.
  for(const c of [m.total,m.period,...m.history])if(c){c.units??=c.orders;if(c.missed)c.missed.rain??=0}
  if(!Array.isArray(m.wet))m.wet=[0,0];
  if(state?.realm)guestbook();
  return m
 }
 function init(b){
  if(shop(b)){
   b.shelf??={};b.priceStep??=0;b.hands??=2;b.sales??=0;b.units??=0;b.fees??=0;
  }
  // Old saves start at 0 uses on purpose: 숙련 is a new system, so sales made before it do not count.
  if(ranked(b)){b.rank??=1;b.uses??=0;b.perks??={craft:0,name:0,store:0}}
  if(b.k==='field'||b.k==='workshop'||api.herd?.[b.k]){
    b.share??=b.k==='workshop'?0:1;
    b.routeTo??=0
  }
  if(b.k==='board')b.invite??=-1;
 }
 function entry(a,msg,tag='알림',shop=0){
  const m=a.trade;
  m.book.unshift({when:Math.floor(m.time),wave:m.wave,msg,tag,shop});
  if(m.book.length>36)m.book.length=36;api.update(a)
 }
 // A late checkout belongs to the wave in which that person entered.
 function both(a,g,fn){
   const m=a.trade,c=g.originWave===m.wave?m.period:m.history.find(q=>q.wave===g.originWave);
   if(c)fn(c);fn(m.total)
 }
 function supply(a,b,k,n,from,manual=false){
  if(!running(b)||!types[b.k].includes(k)||!Number.isSafeInteger(n)||n<1)return 0;
  n=Math.min(n,space(a,b),manual?api.bag(k):par(a,b,k));
  if(n<=0)return 0;
  if(manual)api.give(k,-n);
  const m=a.trade;
  const same=m.freight.find(f=>f.to===b.id&&f.from===(from||0)&&f.phase==='pickup'&&f.item===k&&f.qty+n<=6);
  if(same){same.qty+=n;return n}
  m.freight.push({id:m.next++,to:b.id,from:from||0,item:k,qty:n,worker:0,phase:'pickup',time:m.time});
  return n
 }
 // 곳간에서 채우기 (b.restock; an old save has no switch and reads on): a running shop not on 수동 출고 that is down to
 // its last one of a good sends for up to five from the 곳간, the realm's shared stock (api.bag), which keeps kept[k] for
 // 군량: the 남한산성 군량 (쌀 5 · 약초 2 · 목함 1) and two 군량 꾸러미 (쌀 3 each). It is an ordinary 출고: a porter
 // fetches them from the 곳간 nearest the shop (or the hand cart) and they go on the shelf only when he arrives. An inn
 // still takes no more than two of each new ingredient unasked.
 const kept={rice:11,medicinal_herb:2,wooden_chest:1};
 const restocks=b=>running(b)&&b.restock!==false&&!b.manual;
 function restock(a){
  const shops=a.sites.filter(restocks).sort((x,y)=>count(x)+incoming(a,x)-count(y)-incoming(a,y));
  for(const b of shops){
   const depot=a.sites.filter(s=>s.k==='store'&&s.phase!=='build').sort((p,q)=>d(p,b)-d(q,b))[0];
   if(!walk(a,api.door(a,depot),api.loading(a,b)))continue;
   for(const k of types[b.k]){
    const have=free(a,b,k)+inbound(a,b,k),extra=api.bag(k)-(kept[k]||0);
    if(have>=2||extra<1)continue;
    supply(a,b,k,Math.min(5-have,extra,par(a,b,k)),depot?.id,true)
   }
  }
 }
 // Farms reserve one for the grower. A workshop can send the entire batch by choice.
 // An exclusive route never leaks to another outlet, even while its recipient is full.
 function consign(a,b,key,n){
  const keep=b.k==='workshop'?0:1;
  if(!b.share||n<=keep)return 0;
  // An inn already holding its two of an ingredient is no buyer: it must not set the batch size or take a turn.
  const options=a.sites.filter(s=>(!b.routeTo||s.id===b.routeTo)&&running(s)&&!s.manual&&types[s.k].includes(key)&&space(a,s)>0&&par(a,s,key)>0);
  const weight=s=>count(s)+incoming(a,s)+d(s,b)*.23+(s.k==='stall'?.4:0);
  options.sort((x,y)=>weight(x)-weight(y));
  let sent=0,quota=b.share===2?n-keep:Math.min(n-keep,options[0]?.lv+1||0);
  for(const s of options){
   if(sent>=quota)break;
   sent+=supply(a,s,key,quota-sent,b.to)
  }
  return sent
 }
 // Cache immutable walking legs. Road work, movement and demolition all invalidate
 // this cache. No cache or half-built path is ever written to the save.
 const legs=new WeakMap();
 function walk(a,p,q){
   if(!p||!q)return null;
   let cache=legs.get(a.trade);
   if(!cache){cache=new Map();legs.set(a.trade,cache)}
   const fixed=[p.x,p.y,q.x,q.y].every(n=>Number.isInteger(n*2)),key=p.x+','+p.y+'>'+q.x+','+q.y;
   if(fixed&&cache.has(key))return cache.get(key);
   const way=api.route(a,p,q);
   if(!way)return null;
   let u=p,travel=0,paving=0;
   for(const v of way){
     const speed=api.speed(a,(u.x+v.x)/2,(u.y+v.y)/2);
     const length=d(u,v);
     travel+=length/speed;
     if(speed>1.25)paving+=length;
     u=v
   }
   const leg={way,travel,paving};
   if(fixed){if(cache.size>=768)cache.clear();cache.set(key,leg)}
   return leg
 }
 function route(a,p,goal){
  const leg=walk(a,p,goal);if(!leg)return false;
  p.path=leg.way.slice();return true
 }
 // Return the actual extra time to visit the door on a road to the exit.
 // Count paved segments along the journey, not isolated stones near a building.
 function journey(a,p,entrance,exit,direct){
   const to=walk(a,p,entrance),out=walk(a,entrance,exit);
   if(!to||!out||!direct)return null;
   return {leg:to.way,extra:Math.max(0,to.travel+out.travel-direct.travel)/api.pace(p),road:to.paving+out.paving}
 }
 function freightPoint(a,f){
  return f.phase==='pickup'?api.door(a,site(a,f.from)):api.loading(a,site(a,f.to))
 }
 function assign(a,p){
  const f=a.trade.freight.find(f=>!f.worker&&(!site(a,f.to)||walk(a,api.door(a,site(a,f.from)),api.loading(a,site(a,f.to))))&&route(a,p,freightPoint(a,f)));
  if(!f)return false;
  f.worker=p.id;p.freight=f.id;p.delay=0;p.action=f.phase==='pickup'?'walk':'carry';return true
 }
 function release(a,p){
  if(!p.freight)return;
  const f=a.trade.freight.find(q=>q.id===p.freight);
  if(f){f.worker=0;f.phase='pickup'}
  delete p.freight;p.path=[];p.action='idle'
 }
 function carry(a,p,dt){
  const m=a.trade,f=m.freight.find(q=>q.id===p.freight);
  if(!f){release(a,p);return}
  if(p.path.length){api.advance(a,p,dt);return}
  const goal=freightPoint(a,f);
  if(!goal||d(p,goal)>.46){
   if(!route(a,p,goal))release(a,p);
   return
  }
  if(f.phase==='pickup'){
   f.phase='carry';p.action='carry';route(a,p,freightPoint(a,f));return
  }
  const b=site(a,f.to);
  if(!b){api.give(f.item,f.qty)}
  else{
   b.shelf[f.item]=(b.shelf[f.item]||0)+f.qty;m.supply+=f.qty;
   entry(a,p.name+' → '+short[b.k]+'　'+name(b,f.item)+' '+f.qty+'개 진열','입고');
   api.tell(a,p,name(b,f.item)+' +'+f.qty+' 진열','stock')
  }
  m.freight.splice(m.freight.indexOf(f),1);release(a,p);p.delay=.2
 }
 function withdraw(a,b,k){
  const n=free(a,b,k);
  if(n>0){api.give(k,n);b.shelf[k]-=n;entry(a,short[b.k]+' 물품 '+n+'개 회수','회수')}
  return n
 }
 // The running shops that complete a good combo with b. A partner shared by a pair and a set counts once, at the
 // share of its strongest combo (w: 100 · 70 · 40% by distance, 건-16).
 function partners(a,b){
  if(!shop(b))return [];
  const near=new Map();
  for(const t of streets.profile(a,b).ties)if(t.points>0)for(const q of t.others)near.set(q,Math.max(near.get(q)||0,t.w));
  return [...near].filter(([q])=>running(q)).map(([q,w])=>({k:q.k,w}))
 }
 const affinity=(a,b)=>partners(a,b).map(p=>p.k);
 // Guests weigh partners by that share: 만족 +6, 1.03 s more patience and a step up the list each, faded.
 const pull=(a,b)=>partners(a,b).reduce((n,p)=>n+p.w,0);
 const listed=(a,b)=>a.trade.guests.filter(g=>g.target===b.id);
 const row=(a,b)=>listed(a,b).filter(g=>['line','counter','serve'].includes(g.state)).sort((x,y)=>x.join-y.join||x.id-y.id);
 const houseRoom=(a,b)=>b.k==='home'&&b.phase==='done'?b.lv-a.trade.residents.filter(r=>r.house===b.id).length:0;
 // 정착 예물: 20 + 0.6 × the 만족 of the visit they asked on (the latest one with an order), 20~80전; 70 if none is kept.
 const dowry=r=>Math.round(20+.6*Math.max(0,Math.min(100,r?.diary?.find(e=>Number.isFinite(e?.points))?.points??70)));
 const placeOf=(a,g)=>api.gateName(a,g.gate);
 // This short personal history follows the person after leaving the field.
 // Snapshot paid items and final satisfaction, never a pointer to a mutable shop.
 function profile(a,g){
  const entry={wave:g.originWave||a.trade.wave,amount:g.spentToday||0,points:g.orders?g.satisfaction:null,
    purchases:g.purchases||[],reason:g.orders?'':g.reason,via:g.friend||'',sat:!!g.rested};
  const diary=[entry,...(g.diary||[])].slice(0,4);
  return {diary,invitedBy:g.invitedBy||g.friend||'',introduced:g.introduced||0,uid:g.uid,name:g.name,role:g.role,gate:g.gate,kind:g.kind,visits:g.visits,spent:g.spent,likes:g.likes,lastShop:g.last||g.lastShop,...(g.expect!=null?{expect:g.expect}:{})}
 }
 // Amenities are small enough for the two-tile side strips. They still block
 // passage. Only working facilities give a benefit, at most once per type.
 const small=b=>!!b&&['rest','garden','board','coop','pigsty','wellhead','laundry'].includes(b.k);
 const radius=b=>small(b)?1:2;
 const beside=(a,b,k)=>a.sites.filter(s=>s.k===k&&s.phase==='done'&&!s.paused&&d(s,b)<=4.51);
 // garden = the share of the nearest 화단 (1 touching, .7 a cell off, 건-16): 만족 +5, 1.7 s of patience, a step up
 // the list, all times that share. rest = the seconds a nearby seat adds to the wait, faded the same way: 4 for a
 // 평상, 6 for the 정자 carried from the last game, which rests 1.5 times as well (its 만족 +5 becomes +8, 7.5 to the
 // whole point). Sitting down after shopping is the same wherever the seat is.
 const lift=(a,b,k,n=()=>1)=>Math.max(0,...beside(a,b,k).map(s=>n(s)*streets.fade(s,b,4.51)));
 const appeal=(a,b)=>({garden:lift(a,b,'garden'),rest:lift(a,b,'rest',s=>s.pavilion?6:4),pavilion:beside(a,b,'rest').some(s=>s.pavilion)});
 const invite=a=>a.sites.find(q=>q.k==='board'&&q.phase==='done'&&q.invite>=0);
 function mark(a,n){
   const m=a.trade;
   m.ribbons??=0;
   if(m.ribbons&(1<<n))return;
   m.ribbons|=1<<n;
   const item=ribbons[n];
   entry(a,item[0]+' · 성문에 '+item[1]+'을 달았습니다.','달성');
   api.tell(a,null,item[0]+' 달성 · '+item[1]+' 획득','news')
 }
 const ribbons=[
   ['첫 장사','홍등','가게에서 손님 1명에게 물건을 파세요.'],
   ['다시 찾은 맛','청등','한 번 왔던 손님에게 다시 판매하세요.'],
   ['우리 고을 사람','연등','이주를 허락한 손님을 새집까지 맞이하세요.'],
   ['소문난 장날','금등','한 차례의 특별 일행 중 2명에게 판매하세요.']
 ];
 function forecast(a){
   const m=a.trade;
   const next=m.wave+1,party=api.festival(a),board=invite(a);
   const festival=next+(3-next%3)%3;
   return {next,festival,party,board,ready:m.fame>=8}
 }
 function seekSeat(a,g){
   const b=site(a,g.last);
   if(!b||b.k==='inn'||g.rested)return false;
   const seats=beside(a,b,'rest').sort((p,q)=>d(p,g)-d(q,g));
   for(const seat of seats){
     if(a.trade.guests.some(o=>o.bench===seat.id))continue;
     const q=api.door(a,seat);
     if(!route(a,g,q))continue;
     g.state='toSeat';g.bench=seat.id;g.action='walk';
     speak(g,'평상에서 잠시 쉬자',1.6);return true
   }
   return false
 }
 function restAt(a,g,dt){
   const b=site(a,g.bench),q=b&&api.door(a,b);
   if(!q){delete g.bench;g.path=[];complete(a,g);return}
   if(g.path.length){api.advance(a,g,dt);return}
   if(d(q,g)>.46){
     if(!route(a,g,q)){delete g.bench;complete(a,g)}
     return
   }
   if(g.state==='toSeat'){
     g.state='sitting';g.restBegan=g.age;g.action='sit';g.standUp=g.age+5.26;
     speak(g,'시원한 그늘이네',1.78)
   }
   if(g.age>=g.standUp){
     g.rested=true;delete g.bench;
     g.satisfaction=Math.min(100,g.satisfaction+(b.pavilion?8:5));
     b.sittings=(b.sittings||0)+1;
     complete(a,g)
   }
 }
 function wave(a){
  const m=a.trade;
  if(m.wave){
   const {walks,...record}=m.period;m.history.unshift({...record,wave:m.wave,theme:m.event});
   if(m.history.length>4)m.history.pop();m.traffic=walks;m.period=zero()
  }
  m.wave++;m.until=m.time+length;
  // The second 장 of a 난장 closes it: 흥 starts again from 평판 ÷ 4 (at most 40). A full gauge opens the next one.
  if(festive(a)&&!--m.nanjang)m.heung=Math.min(40,Math.floor(m.fame/4));
  const fete=!festive(a)&&m.heung>=fever;
  if(fete)m.nanjang=2;
  // Store facts at opening, never references to mutable store objects.
  m.period.opening=a.sites.filter(running).map(b=>({
   id:b.id,k:b.k,x:b.x,y:b.y,stock:count(b),clerks:clerks(b),price:b.priceStep,...(b.face?{face:b.face}:{})
  }));
  const repeat=m.regulars.filter(r=>r.due<=m.wave&&!m.guests.some(g=>g.uid===r.uid)).slice(0,5);
  const offers=Math.min(4,Math.floor(m.fame/12));
  const festival=m.wave%3===0&&m.fame>=8;
  const group=festival?api.festival(a):null;
  m.event=group?.title||'';
  const ads=invite(a);m.promotion=ads?roles[ads.invite]:'';
  m.period.special=0;m.period.invited=0;
  m.party=[];
  let j=0,walkins=0;
  const add=(when,extras)=>m.party.push({at:m.time+when,...extras});
  for(const r of repeat){
   add(1+j*8,{returning:r.uid});
   if(j<3||r.likes>=2)add(2+j*8,{friend:r.name,gate:r.gate,role:r.role});
   j++
  }
  for(let i=0;i<8+offers;i++){
   const when=[.12,6.7,8.46,18.42,25.64,28.73,39.23,47.52,5.55,26.77,38.8,44.3][i];
   if(i<j)continue;
   add(when,{});walkins++
  }
  for(const when of [3.3,14.6,22.1,32.9,42.7,50.4].slice(0,extraGuests(a))){add(when,{});walkins++}
  // A rare guest whose role is at level 4 comes on 4% of market days while 평판 is 40 or more,
  // unless that person is already at a market, or on the way to one, in any town of the realm.
  for(const [i,r] of rares.entries())
   if(rareReady(a,r)&&!Object.values(state.villages).some(v=>v.trade&&(v.trade.guests.some(g=>g.rare===r.id)||v.trade.party.some(o=>o.rare===r.id)))&&Math.random()<.04)
    add(30.4+i*1.7,{rare:r.id,role:r.role,gate:i%4});
  if(a.works?.k==='quay'&&a.works.phase==='done'){
    add(4.45,{role:0,gate:4,party:'뱃손님'});add(27.71,{role:1,gate:4,party:'뱃손님'})
  }
  if(a.sites.some(b=>b.k==='salon'&&running(b))){
    add(2.72,{role:6,gate:1,party:'양반 시회'});add(3.51,{role:6,gate:1,party:'양반 시회'});
    add(34.21,{role:6,gate:2,party:'풍류객'})
  }
  for(const [i,b] of a.sites.filter(q=>running(q)&&streets.profile(a,q).boost===3).entries()){
    add(9.12+i*3.35,{role:({stall:0,inn:3,herbs:2,salon:6,fishmonger:0,butcher:5,fairground:1})[b.k],gate:i%4,party:'골목 단골 초대'})
  }
  const news=api.season?api.season(a,add,m):[];
  if(['port','jeju','incheon'].includes(a.id))for(let i=0;i<Object.keys(state.realm?.host?.posts||{}).length;i++)
    add(18.82+i*7.73,{role:0,gate:0,party:'뱃길 통상단'});
  if(ads)for(let i=0;i<2;i++)add(12.1+i*24.3,{role:ads.invite,gate:i?3:0,party:'게시판 초청',invited:true});
  if(group)for(let i=0;i<3;i++)add(17+i*1.15,{role:group.role,gate:group.gate,party:group.title,special:true});
  m.party.sort((p,q)=>p.at-q.at);
  // In a 난장 one more walk-in comes every 90/W seconds (W walk-ins on the list), so they come every 0.6 of the usual.
  m.rush=festive(a)&&walkins?{at:m.time+45/walkins,gap:90/walkins}:null;
  entry(a,m.wave+'차 장터 · '+m.party.length+'명 예정'+(group?' · '+group.title:''),'장날');
  if(fete){const s='난장이 섰습니다 · 두 장 동안 손님이 몰려듭니다';entry(a,s,'난장');api.tell(a,null,s,'nanjang')}
  for(const s of news)entry(a,s,'마을');
  if(m.event)api.tell(a,null,m.event+' 일행이 옵니다.','news');
  else if(news.length)api.tell(a,null,news[0],'news')
 }
 function newName(a,i){
  const used=new Set([...a.workers,...a.trade.guests,...a.trade.regulars,...a.trade.requests].map(q=>q.name));
  for(let j=i;j<i+960;j++){
   let s=given[(j-1)%given.length];
   if(j>given.length)s=family[Math.floor((j-1)/given.length-1)%family.length]+s;
   if(!used.has(s))return s
  }
  return '행인'+i
 }
 // Reuse the eight base itineraries in the building survey. They are a
 // controlled sample for comparing sites, never phantom customers or sales.
 const entries=[0,0,1,3,2,0,3,1],departures=[3,2,3,0,1,1,2,0];
 const baseRoles=[0,1,2,3,4,1,5,0],patience=[11,6,13,8,5,10,4,14];
 function itinerary(a,index,wave=1,gate=entries[index%8],role=baseRoles[(index+(wave-1)*3)%8]){
   const v=api.gate(a,gate),lane=((index%3)-1)*.5;
   const leaveAt=departures[index%8];
   return {ty:'visitor',x:v[0]||lane,y:v[1]||lane,dx:-v[0],dy:-v[1],kind:role,role,gate,
     leaveAt:leaveAt===gate?3-gate:leaveAt,patience:patience[index%8],stroll:index%4===0?2.65:0}
 }
 const timeBudget=(g,bonus,garden)=>g.patience+(g.friend?2:0)+bonus*1.03+(g.stroll||0)+1.7*(+garden||0);
 // Invalidate on all changes to walkability, frontage, or neighbours.
 const surveys=new WeakMap();
 function survey(a,plot=null,old=null){
   let known=surveys.get(a.trade);
   if(!known){known=new Map();surveys.set(a.trade,known)}
   const key=(plot?[plot.k,plot.x,plot.y,plot.face||0,old?.id||0]:['road']).join('/')+'|'+
    a.sites.map(b=>b.id+'.'+b.lv+'.'+b.x+'.'+b.y+(b.phase==='done'&&!b.paused?'+':'-')).join();
   if(known.has(key))return known.get(key);
   let test=a,b=plot;
   if(plot&&!a.sites.includes(plot)){
     b={...plot,lv:old?.lv||1,id:old?.id||-1,phase:'done'};
     test={...a,sites:[...a.sites.filter(x=>x!==old),b],trade:{roads:a.trade.roads}};
   }
   const front=b?api.door(test,b):null;
   const bonus=b?pull(test,b):0,amenities=b?appeal(test,b):{};
   let count=0,sum=0,num=0,via=0;
   const paths=[],traffic={};
   for(let i=0;i<8;i++){
     const p=itinerary(test,i),exit=exitGoal(test,p),direct=walk(test,p,exit);
     if(!direct)continue;
     if(front){
       const trip=journey(test,p,front,exit,direct);if(!trip)continue;
       const good=trip.extra<=timeBudget(p,bonus,amenities.garden)+streets.profile(test,b).travel;
       sum+=trip.extra;num++;
       if(good){count++;if(trip.road>.2)via++}
       paths.push({from:p,good,extra:trip.extra,points:[p,...trip.leg]})
     }else{
       const steps=new Set([p,...direct.way].map(t=>Math.round(t.x)+','+Math.round(t.y)));
       for(const cell of steps)traffic[cell]=(traffic[cell]||0)+1
     }
   }
   const data={front,amenities,count,average:num?sum/num:null,bonus,via,paths,traffic};
   if(known.size>168)known.clear();
   known.set(key,data);return data
 }
 // Occupation affects needs and budget. Appearance survives shopping,
 // introductions, repeat visits and immigration independently of the queue.
 function outfit(a,role,booking){
  if(role===6)role=3;
  const people=a.trade.guests;
  const host=booking.friend&&people.find(g=>g.name===booking.friend&&g.role===role);
  if(host)return host.kind===role?role+6:role;
  const load=k=>people.filter(g=>g.kind===k).length*3+a.workers.filter(w=>w.look===k).length;
  return load(role)>load(role+6)?role+6:role
 }
 function enter(a,o){
  const m=a.trade,prev=m.regulars.find(r=>r.uid===o.returning);
  if(o.returning&&!prev)return;
  if(prev)m.regulars.splice(m.regulars.indexOf(prev),1);
  const id=m.next++,index=m.total.arrivals;
  const visit=itinerary(a,index,m.wave,prev?.gate??o.gate,prev?.role??o.role);
  const {role,gate}=visit;
  // 비: of the 나들이객 who walk in, or come to see the sights, three in ten turn back at the gate; for every ten 짐꾼
  // walking in, or 보부상 · 짐꾼 parties, three more come in out of the rain. m.wet counts tenths toward the next one.
  // A 난장 구경꾼 is a walk-in like the rest.
  const wet=rainy()&&!prev&&!o.friend&&!o.rare&&!o.special&&!o.invited&&!o.rich&&!o.rain,walkin=o.role==null&&(!o.party||o.rush);
  const stroll=wet&&role===1&&(walkin||/나들이|꽃놀이|구경/.test(o.party||''));
  const porter=wet&&role===4&&(walkin||/보부상|짐꾼/.test(o.party||''));
  if(o.friend){
    const host=m.guests.find(g=>g.name===o.friend);
    if(host)host.introduced=(host.introduced||0)+1
  }
  const rare=!prev&&rares.find(r=>r.id===o.rare);
  const who=prev||(rare?{uid:id,name:rare.name,kind:rare.kind,role,gate,visits:0,likes:0,spent:0,rare:rare.id}:
   {uid:id,name:newName(a,index+1),kind:outfit(a,role,o),role,gate,visits:0,likes:0,spent:0});
  const g={...visit,...who,id,distance:0,age:0,scale:1,
    action:'walk',path:[],state:'look',target:0,orders:0,enter:m.time,visits:who.visits+1,
    patience:visit.patience+(role===6?19:0)+(prev?3:0),limit:[1.27,1.04,1.24,1.20,1,1.04,1.19,1.31][index%8]+(prev?.likes||0)*.034,
    purse:Math.round(([142,37,108,76,42,90,156][role]+(prev?28:0))*(o.rich?1.5:1)*(api.purse?api.purse(a):1)*wallet(a,role)*(rare?3:1)),from:placeOf(a,who),friend:o.friend||'',party:o.party||'',invited:!!o.invited,special:!!o.special,
    stops:[],satisfaction:0,wait:0,spentToday:0,originIndex:index,originWave:m.wave};
  if(g.gate===4&&a.works)a.works.arrivals=(a.works.arrivals||0)+1;
  m.guests.push(g);api.update(a);both(a,g,c=>{c.arrivals++;if(prev)c.regulars++;if(o.friend)c.companions++});
  if(o.friend||prev)entry(a,g.name+(prev?' 재방문 '+g.visits+'회차':' · '+o.friend+'의 소개'),'입소문');
  speak(g,prev?'지난번 그 집으로!':o.friend?o.friend+'의 추천':rare?rare.line:o.party||g.from+' '+roles[role],2.25);
  if(rare)meet(a,g,rare);
  if(stroll&&(m.wet[0]+=3)>=10){
   m.wet[0]-=10;g.wet=true;g.leaveAt=g.gate;both(a,g,c=>c.missed.rain=(c.missed.rain||0)+1);
   entry(a,g.name+' · '+reasons.rain+' 때문에 돌아감','이탈');speak(g,quote.rain,2.25);leave(a,g);return
  }
  if(porter&&(m.wet[1]+=3)>=10){m.wet[1]-=10;m.party.push({at:m.time+1.3,role:4,gate:g.gate,party:'비 피하는 짐꾼',rain:true});m.party.sort((p,q)=>p.at-q.at)}
  choose(a,g)
 }
 // The realm's guest book remembers each rare guest. Only the first visit anywhere gets the banner; one met
 // only in the last game (carried) has that first visit in this game, which replaces the carried entry.
 function meet(a,g,r){
  const seen=guestbook().rare[r.id],again=seen&&!seen.carried;
  if(again)seen.visits++;else guestbook().rare[r.id]={town:a.id,wave:a.trade.wave,visits:1};
  const s=again?r.name+' · 다시 찾아옴':'귀한 손님 · '+r.name+' 첫 방문';
  entry(a,s,'귀한 손님');api.tell(a,g,s,again?'visit':'rare')
 }
 function speak(g,s,l=1.9){g.bubble=s;g.sayUntil=g.age+l}
 function preferences(g){
  // New goods are appended so earlier rankings and prices stay identical.
  return [['rice','wooden_chest','wild_berry','medicinal_herb','seafish','egg','meat'],['wild_berry','rice','medicinal_herb','egg','seafish'],['medicinal_herb','rice','wild_berry','wooden_chest','meat','egg'],['rice','wild_berry','medicinal_herb','seafish','egg'],['rice','wild_berry','medicinal_herb','meat','egg','seafish'],['medicinal_herb','rice','wild_berry','wooden_chest','meat'],['wild_berry','rice','medicinal_herb','wooden_chest','seafish','meat']][g.role]
 }
 function exitGoal(a,g){const v=api.gate(a,g.leaveAt);return pt(v[0]||.5,v[1]||-.5)}
 function leave(a,g){
  g.state='leave';g.action='walk';g.target=0;g.item='';g.path=[];
  if(!route(a,g,exitGoal(a,g)))g.gone=true
 }
 function miss(a,g,reason){
  g.reason=reason;g.target=0;g.path=[];g.item='';
  if(!g.orders){
   both(a,g,s=>{s.missed[reason]++;if(reason==='empty')s.requests[g.wish]=(s.requests[g.wish]||0)+1});
   entry(a,g.name+' · '+reasons[reason]+' 때문에 돌아감','이탈')
  }
  g.action='idle';g.state='pass';g.waitUntil=g.age+1.35;
  speak(g,reason==='empty'?catalog[g.wish].food+' 품절':quote[reason],2);
  if(reason==='empty')api.soldout?.(a,g.wish,g)
 }
 // Price is fixed at reservation. Held items still belong to the shelf until checkout.
 function choose(a,g,second=false){
  const goal=exitGoal(a,g),options=[],wish=preferences(g);
  const direct=walk(a,g,goal);
  const active=a.sites.filter(b=>running(b)&&!g.stops.includes(b.id));
  g.wish=wish[0];let closest=null,near=Infinity,reason='closed',furthest=0;
  const fail=(n,key)=>{if(n>furthest){furthest=n;reason=key}};
  for(const b of active){
   if(b.k==='salon'&&g.role!==6&&g.role!==3)continue;
   const door=api.door(a,b),trip=journey(a,g,door,goal,direct);
   if(!trip){fail(1,'road');continue}
   if(trip.extra<near){near=trip.extra;closest=b}
   const bonus=pull(a,b),flair=streets.profile(a,b);
   const detour=trip.extra;
   const {garden,rest}=appeal(a,b);
   const timeLeft=timeBudget(g,bonus,garden)+flair.travel;
   if(detour>timeLeft){fail(2,'far');continue}
   const line=listed(a,b),queue=line.length,service=duration(b,a);
   const wait=Math.floor(queue/clerks(b))*service;
   for(const k of types[b.k]){
    // Every inn dish ranks with the meal (rice). Their own dish is one step ahead, the others a little behind.
    const order=wish.indexOf(b.k==='inn'?'rice':k);if(order<0)continue;
    const dish=b.k==='inn'&&k!=='rice'?taste[g.role]===k?-2.4:.6:0;
    const cost=price(b,k,a),value=lifted(b,basePrice(b,k)+flair.margin)*sise(k);
    if(!free(a,b,k)){fail(3,'empty');continue}
    if(g.purse<cost||cost>Math.round(value*(g.limit||1.2))){fail(4,'price');continue}
    if(queue>=clerks(b)*4||wait+detour>timeLeft+1.3+rest){fail(5,'queue');continue}
    const favorite=b.k==='salon'&&g.role===6?39:(b.k==='inn'&&[0,3,4].includes(g.role)||b.k==='herbs'&&[2,5].includes(g.role)||b.k==='fishmonger'&&[0,3,4,6].includes(g.role)||b.k==='butcher'&&[2,4,5].includes(g.role)||b.k==='fairground'&&[0,1].includes(g.role))?3.8:0;
    const familiarity=g.lastShop===b.id?2.1:0;
    // 이름값 counts only on what the guest came for (the same match that pleases them at the till), so it reorders
    // the shops that can serve them and never draws a guest to one without it.
    const named=k===g.wish||b.k==='inn'&&k===taste[g.role]?3*perk(b,'name'):0;
    options.push({b,k,cost,bonus,trip,rest,garden,flair,value:order*2.4+dish+detour+wait*.63-garden-(rest?.5:0)-bonus-favorite+b.priceStep*1.3-familiarity-named})
   }
  }
  const pick=options.sort((p,q)=>p.value-q.value)[0];
  if(pick){
   const {b,k,cost,bonus,trip,rest,garden,flair}=pick;
   Object.assign(g,{state:'going',reason:'',target:b.id,item:k,price:cost,offer:b.priceStep,detour:trip.extra,
     onStone:trip.road,maxWait:g.patience+rest,garden,combo:bonus,streetHappy:flair.happy,serviceTime:duration(b,a),action:'walk',wait:0,path:trip.leg.slice()});
   if(second)speak(g,b.k==='salon'?'풍류 한 자락!':b.k==='inn'?'주막에도 들르자':b.k==='herbs'?'약차 한 잔!':'장도 보고 가세');
   return true
  }
  if(second)return false;
  g.reason=reason;g.state='browse';g.action='walk';
  const dest=closest&&reason!=='far'?api.door(a,closest):pt(0,0);
  if(!route(a,g,dest))miss(a,g,'road');
  return false
 }
 function nextPosition(a,b,index,back){
  const door=api.door(a,b);if(!door)return;
  const x=Math.sign(door.x-b.x),y=Math.sign(door.y-b.y);
  const side=clerks(b)===1?0:index%2?-.5:.5;
  const skip=back?Math.max(1,Math.floor(index/clerks(b))):0;
  for(const [s,f] of [[side,skip],[side+skip,0],[side-skip,0],[side,0],[0,0]]){
   const q=pt(door.x+x*f+y*s,door.y+y*f+x*s);
   if(api.walkable(a,q.x,q.y))return q
  }
 }
 function line(a,b){
  // Counter service outranks new arrivals. Extra counters can close between orders.
  const all=row(a,b),busy=new Set(all.filter(g=>g.state!=='line').map(g=>g.slot));
  let back=0;
  for(const g of all){
   if(g.state!=='line')continue;
   const open=[0,1].find(i=>i<clerks(b)&&!busy.has(i));
   const index=open??(clerks(b)+back++);
   const q=nextPosition(a,b,index,open===undefined);
   if(!q){miss(a,g,'road');continue}
   if(open!==undefined){
    g.slot=open;busy.add(open);g.state='counter';
    if(!route(a,g,q))miss(a,g,'road')
   }else if(g.linePos!==index){
    g.linePos=index;route(a,g,q);speak(g,'차례를 기다려요',1.4)
   }
  }
 }
 function offer(a,g){
   // A rare guest is a passing visitor: never a regular, never a settler.
   if(g.rare)return;
   const m=a.trade,p=profile(a,g);
   if(g.likes>=2&&m.requests.length<3&&!m.requests.some(r=>r.uid===g.uid)){
    m.requests.push({...p,wave:m.wave});
    const s=p.name+'의 이주 신청 · 사람 탭에서 허락하세요.';
    entry(a,s,'정착');
    api.tell(a,null,s,'request');
    speak(g,'여기에 살고 싶어요!',2.5);
    return
   }
   if(m.regulars.length<12&&(g.satisfaction>=70||g.likes>0))m.regulars.push({...p,due:m.wave+1})
 }
 function complete(a,g){
  const m=a.trade;
  if(g.orders&&!g.done){
   g.done=true;
   if(g.satisfaction>=70){
    g.likes++;m.fame=Math.min(100,m.fame+3);
    both(a,g,c=>c.likes++);speak(g,g.likes>=2?'여기 마음에 들어요!':'벗에게도 알려야지',2.1);
    grow(a,g.role,Math.ceil(g.satisfaction/10))
   }else speak(g,'잘 먹었습니다');
   if(!once(g))expect(a,g,g.satisfaction>=70);
   offer(a,g)
  }
  g.action='idle';g.state='rest';g.waitUntil=g.age+1.48
 }
 // 기대치 after a paying visit: the guest's own expectation moves one point (up if pleased, down if not, 0~10), starting
 // from what the role expects; the role moves a tenth of a point (m.hope, 0~100).
 function expect(a,g,up){
  const m=a.trade,d=up?1:-1;
  g.expect=Math.max(0,Math.min(10,(g.expect??Math.floor(m.hope[g.role]/10))+d));
  m.hope[g.role]=Math.max(0,Math.min(100,m.hope[g.role]+d))
 }
 // A satisfied guest leaves ceil(만족/10) experience to its role. A new level is announced once.
 function grow(a,r,n){
  const m=a.trade,before=roleLevel(a,r);
  m.roleXp[r]+=n;
  const now=roleLevel(a,r);
  if(now>before){const s=roles[r]+' 손님 '+now+'단계 · 지갑 +8%';entry(a,s,'손님');api.tell(a,null,s,'news')}
 }
 // A named regular paying at the kind of shop they like, at the 숙련 they ask, is bound for good with one gift.
 // b.rank is the shop's 숙련 (1~5); a regular binds only once the liked shop reaches the rank they ask.
 function bind(a,b,g){
  const m=a.trade,like=liking(g);
  if(b.k!==like.shop||(b.rank||1)<like.rank||m.bonds.some(q=>q.uid===g.uid))return;
  const gift=present(g);
  // The introduced guest comes two seconds later, or at once with under three seconds of market left (a town off screen
  // steps a fifth of a second at a time): a new market day clears the party, and the guest with it.
  const friend={friend:g.name,gate:g.gate,role:g.role},now=!m.hold&&m.until-m.time<3;
  m.bonds.push({uid:g.uid,name:g.name,role:g.role,kind:g.kind,shop:b.k,rank:like.rank,gift,wave:m.wave});
  if(gift.kind==='money'){state.money+=gift.n;m.period.gift=(m.period.gift||0)+gift.n}
  else if(gift.kind==='fame')m.fame=Math.min(100,m.fame+5);
  else if(!now){m.party.push({at:m.time+2,...friend});m.party.sort((p,q)=>p.at-q.at)}
  const s=g.name+' · '+short[b.k]+' 단골 맺음 · 선물 '+(gift.kind==='money'?gift.n+'전':gift.kind==='fame'?'평판 +5':'새 손님 소개');
  entry(a,s,'단골',b.id);api.tell(a,g,s,'news');api.bound?.(a,g,b);speak(g,'이 집 단골이 되겠소!',2.2);
  if(gift.kind==='friend'&&now)enter(a,friend)
 }
 function settleSale(a,b,g){
  if(g.state!=='serve'||g.target!==b.id||!running(b)||g.purse<g.price||!(b.shelf[g.item]>0)){
   miss(a,g,'empty');return
  }
  const m=a.trade,k=g.item,fee=g.slot===1?3:0;
  // In a 난장 a guest takes two when the shelf holds one nobody has asked for and the purse covers both.
  const n=festive(a)&&free(a,b,k)>=1&&g.purse>=2*g.price?2:1,cost=g.price*n;
  const happy=Math.round(Math.max(0,Math.min(100,88-g.detour*2.2-g.wait*4.5-9*(g.offer??b.priceStep)+6*g.combo+(g.streetHappy||0)+5*(+g.garden||0)+(api.comfort?api.comfort(a,b):0)+2*perk(b,'craft')+(k===g.wish||b.k==='inn'&&k===taste[g.role]?9:-5)-.5*hope(a,g))));
  const first=!g.orders;
  // Atomic debit → receipt. This state transition is the only source of retail income.
  b.shelf[k]-=n;b.units+=n;b.uses=(b.uses||0)+1;b.sales+=cost;b.fees+=fee;a.sold+=cost;
  g.purse-=cost;g.spent+=cost;g.spentToday+=cost;g.orders++;
  if(!festive(a))m.heung=Math.min(fever,m.heung+.5);
  (g.purchases??=[]).push({shop:b.id,store:b.k,item:k,paid:cost,...(n>1?{n}:{})});
  g.satisfaction=Math.round((g.satisfaction*(g.orders-1)+happy)/g.orders);
  g.stops.push(b.id);g.target=0;g.last=b.id;g.lastItem=k;g.item='';g.state='paid';
  g.waitUntil=g.age+1.28;g.action='idle';g.paidAt=g.age;
  both(a,g,c=>{
    if(first){
     c.buyers++;
     if(g.special)c.special=(c.special||0)+1;
     if(g.invited)c.invited=(c.invited||0)+1
    }
    c.orders++;c.units=(c.units||0)+n;c.coins+=cost;c.fees+=fee;
    c.byShop[b.id]=(c.byShop[b.id]||0)+cost
  });
  entry(a,g.name+' · '+short[b.k]+' '+name(b,k)+(n>1?' 2개':'')+' '+cost+'전'+(fee?' · 품삯 3전':''),'결제',b.id);
  const tax=api.paid(a,b,g,k,cost,fee,happy,n)||0;both(a,g,c=>{c.tax=(c.tax||0)+tax});
  if(first){
    mark(a,0);if(g.visits>1)mark(a,1);
    const cohort=g.originWave===m.wave?m.period:m.history.find(p=>p.wave===g.originWave);
    if(g.special&&cohort?.special>=2)mark(a,3)
  }
  // The first time a new dish sells anywhere in the realm, announce it once and remember it.
  if(b.k==='inn'&&k!=='rice'&&state.realm&&!(state.realm.dishes??=[]).includes(k)){
    state.realm.dishes.push(k);const news='새 차림 개발! · '+dishes[k];
    entry(a,news,'개발');api.tell(a,null,news,'dish')
  }
  speak(g,'+'+cost+'전',1.28);
  if(g.visits>1&&!g.rare)bind(a,b,g)
 }
 function tickGuest(a,g,dt){
  g.age+=dt;
  if(g.bench){restAt(a,g,dt);return}
  if(g.state==='moving'){
   const home=site(a,g.home);const q=home&&api.door(a,home);
   if(!q)return;
   if(g.path.length){g.action='walk';api.advance(a,g,dt);return}
   if(d(g,q)>.48){route(a,g,q);return}
   const resident=a.trade.residents.find(r=>r.uid===g.uid);
   if(resident&&!resident.arrived){
    resident.arrived=true;g.gone=true;
    // 정착 예물 (건-25): one gift on moving in, counted as 선물 in this 장's ledger. The academy keeps no purse.
    if(!state.academy){const n=dowry(resident);resident.gift=n;state.money+=n;a.trade.period.gift=(a.trade.period.gift||0)+n}
    mark(a,2);api.settle(a,resident,g);entry(a,g.name+' · 새 주민으로 합류','정착');
    if(resident.gift)entry(a,g.name+' · 정착 예물 '+resident.gift+'전','정착')
   }
   return
  }
  const b=site(a,g.target);
  if(g.target&&!running(b)){miss(a,g,'closed');return}
  if(g.state==='line'){
   g.wait+=dt;
   if(g.wait>(g.maxWait??g.patience)){miss(a,g,'queue');return}
  }
  if(g.path.length){
   // The gates move out when a town becomes 읍성 (here or while away): a guest on the way out heads for the gate as it is now.
   if(g.state==='leave'&&d(g.path.at(-1),exitGoal(a,g))>.5){leave(a,g);if(g.gone)return}
   g.action='walk';api.advance(a,g,dt);
   const cell=Math.round(g.x)+','+Math.round(g.y);
   if(cell!==g.cell){
    g.cell=cell;const log=a.trade.period.walks;log[cell]=(log[cell]||0)+1
   }
   return
  }
  g.action='idle';
  if(b){g.dx=b.x-g.x;g.dy=b.y-g.y}
  switch(g.state){
   case 'leave':
    if(d(g,exitGoal(a,g))>.5)leave(a,g);
    if(!g.path.length)g.gone=true;break;
   case 'going':
    g.state='line';g.join=nowOf(a);g.linePos=-1;break;
   case 'counter':
    g.state='serve';api.update(a);g.action='buy';g.begin=g.age;g.service=g.age+(g.serviceTime||duration(b,a));
    speak(g,b.k==='salon'?'한 곡 청하오':b.k==='inn'?(g.item==='rice'?'한 상':dishes[g.item])+' 부탁하오':b.k==='herbs'?'약차 한 잔 주세요':name(b,g.item)+' 하나요',1.7);break;
   case 'serve':
    g.action='buy';
    if(['inn','salon'].includes(b.k)&&g.age>=g.begin+2.38&&g.age<g.service-2.38){
      g.action='eat';if(g.tableAt!==g.begin){g.tableAt=g.begin;speak(g,b.k==='salon'?'가락이 좋구려!':'따끈하구나!',1.88)}
    }
    if(g.age>=g.service)settleSale(a,b,g);
    break;
   case 'browse':
    if(g.reason!=='far'&&g.reason!=='road'&&choose(a,g))return;
    miss(a,g,g.reason);break;
   case 'paid':
    if(g.age<g.waitUntil)return;
    if(g.orders===1&&g.purse>=16&&g.combo&&g.satisfaction>=63&&(g.originIndex??g.uid)%3!==0){
     if(choose(a,g,true))return
    }
    if(!seekSeat(a,g))complete(a,g);break;
   case 'pass':
    if(g.age>=g.waitUntil){
     if(g.orders){complete(a,g);return}
     if(g.visits>1&&a.trade.regulars.length<12&&g.likes>0)a.trade.regulars.push({...profile(a,g),due:a.trade.wave+2,likes:g.likes-1});
     a.trade.fame=Math.max(0,a.trade.fame-1);leave(a,g)
    }break;
   case 'rest':if(g.age>=g.waitUntil)leave(a,g);break
  }
 }
 function accept(a,uid,home){
  const m=a.trade,r=m.requests.find(q=>q.uid===uid);
  if(!r)return false;
  home=home||a.sites.find(s=>houseRoom(a,s)>0);
  if(!home||houseRoom(a,home)<=0)return false;
  const v=api.gate(a,r.gate),g=m.guests.find(q=>q.uid===r.uid)||{...r,id:m.next++,ty:'visitor',x:v[0],y:v[1],distance:0,age:0,scale:1,path:[],action:'idle',purse:0,from:placeOf(a,r),wait:0,orders:0,spentToday:0};
  if(!route(a,g,api.door(a,home)))return false;
  m.requests.splice(m.requests.indexOf(r),1);
  m.residents.push({...r,house:home.id,arrived:false});
  if(!m.guests.includes(g))m.guests.push(g);
  Object.assign(g,{state:'moving',target:0,home:home.id,action:'walk'});
  speak(g,'새집으로 가세!',2.35);entry(a,g.name+' · 이주를 허락했습니다.','정착');
  return true
 }
 function dismiss(a,uid){
  const m=a.trade,i=m.requests.findIndex(r=>r.uid===uid);
  if(i<0)return;
  const r=m.requests.splice(i,1)[0];
  if(m.regulars.length<12)m.regulars.push({...r,due:m.wave+2,likes:0});
  entry(a,r.name+' · 다음에 다시 만나기로 했습니다.','정착')
 }
 function recall(a,b){
  for(const field of a.sites)if(field.routeTo===b.id){field.routeTo=0;field.share=0}
 
  const m=a.trade;
  for(const g of m.guests)if(g.target===b.id)miss(a,g,'closed');
  for(const f of m.freight.filter(f=>f.to===b.id)){
   const p=a.workers.find(p=>p.freight===f.id);if(p)release(a,p);
   api.give(f.item,f.qty)
  }
  m.freight=m.freight.filter(f=>f.to!==b.id);
  if(shop(b))for(const k of types[b.k])withdraw(a,b,k)
 }
 function reroute(a){
  legs.delete(a.trade);surveys.delete(a.trade);
  for(const p of a.workers)if(p.freight){
   const f=a.trade.freight.find(f=>f.id===p.freight);
   if(!f||!route(a,p,freightPoint(a,f)))release(a,p);
  }
  for(const g of a.trade.guests){
   const b=site(a,g.target);
   if(!api.walkable(a,g.x,g.y)){
    const edge=a.sites.find(s=>s.k!=='field'&&Math.abs(g.x-s.x)<radius(s)-.36&&Math.abs(g.y-s.y)<radius(s)-.36);
    const q=edge&&api.door(a,edge);if(q){g.x=q.x;g.y=q.y}
   }
   if(g.bench){
    const seat=site(a,g.bench),q=seat&&api.door(a,seat);
    if(q&&d(g,q)<.45)continue;
    if(q&&route(a,g,q)){g.state='toSeat';g.action='walk'}
    else{delete g.bench;g.path=[];complete(a,g)}
    continue
   }
   if(g.state==='moving'){route(a,g,api.door(a,site(a,g.home)));continue}
   if(g.state==='leave'){leave(a,g);continue}
   if(g.state==='browse'){choose(a,g);continue}
   if(!b)continue;
   const q=api.door(a,b);
   if(g.state!=='going'&&q&&d(g,q)<1.6&&!g.path.length)continue;
   if(!route(a,g,q))miss(a,g,'road');
   else{g.state='going';g.linePos=-1}
  }
 }
 function tick(a,dt){
  const m=a.trade;
  m.time+=dt;
  const open=a.sites.filter(running);
  if(open.length){
   // The 장 closes when its time runs out, held or not; the next opens only when not held.
   if(m.wave&&m.closed<m.wave&&m.time>=m.until){m.closed=m.wave;api.close?.(a,{...m.period,wave:m.wave})}
   if(!m.hold&&m.time>=m.until)wave(a);
   // 난장: the extra walk-ins keep coming until the 장 closes.
   if(m.rush&&festive(a)&&m.time>=m.rush.at&&m.time<m.until){m.party.push({at:m.time,party:'난장 구경꾼',rush:true});m.party.sort((p,q)=>p.at-q.at);m.rush.at+=m.rush.gap}
   while(m.party.length&&m.party[0].at<=m.time&&m.guests.length<24)enter(a,m.party.shift());
  }
  for(const g of m.guests)tickGuest(a,g,dt);
  for(const b of open)line(a,b);
  restock(a);
  if(m.guests.some(g=>g.gone))m.guests=m.guests.filter(g=>!g.gone)
 }
 const states={toSeat:'평상으로 이동',sitting:'평상에서 쉬는 중',going:'가게로 이동',browse:'둘러보는 중',line:'대기',counter:'매대 앞',serve:'주문 중',paid:'결제 완료',leave:'떠나는 길',pass:'발길 돌림',rest:'쉬는 중',moving:'새집으로 이동'};
 return {ensure,init,small,radius,appeal,forecast,ribbons,survey,tick,carry,assign,release,consign,supply,kept,restocks,withdraw,recall,reroute,types,shop,running,site,
   name,price,count,duration,capacity,rankSteps,ranked,rankReady,spare,clerks,reserved,free,space,incoming,inbound,par,affinity,partners,pull,listed,row,accept,dismiss,houseRoom,dowry,states,reasons,short,roles,catalog,length,preferences,exitName:(a,g)=>api.gateName(a,g.leaveAt),
   steps,levelOf,roleLevel,wallet,extraGuests,liking,present,rares,rareReady,hope,fever,festive,quote:sise};
}
