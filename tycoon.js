'use strict';
// Site coordinates, construction progress, navigation and cargo live in the same save as the RPG.
// No timers issue goods. Only the villager arriving at a depot can finish a delivery.
const tycoon=(()=>{
 const D=dominion,towns=D.towns;
 const types={
   field:['밭','tilled',0,0,'농부가 씨를 뿌리고 거두어 나릅니다. 첫 밭은 고을마다 무료입니다.'],
   home:['초가집','home',120,2,'일꾼 두 명이 살고 단골 한 명도 정착할 수 있습니다. 기와집으로 고치면 일꾼과 정착 자리가 하나씩 늘어요.'],
   wood:['목재소','mill',100,0,'일꾼이 나무를 다듬어 건설에 필요한 목재를 공급합니다.'],
   store:['곳간','depot',150,2,'수확물과 목재를 받습니다. 가까운 곳간으로 나르면 수량이 1개 늘어납니다.'],
   stall:['시전','bazaar',180,2,'수확물을 받아 진열합니다. 지나가는 손님이 골라 결제해야 매출이 납니다.'],
   workshop:['공방','workshop',190,3,'토끼 가죽 1개와 목재 1개로 목함을 만듭니다. 시전에서 목함을 팔 수 있습니다.'],
   inn:['주막','inn',210,2,'쌀 한 개로 한 상을 차립니다. 달걀·고기·생선이 들어오면 달걀찜 상·장국밥·생선구이 상도 냅니다. 시전이나 약방이 가까우면 연이어 찾는 손님이 늘어납니다.'],
   herbs:['약방','herbs',200,2,'약초 한 개로 약차를 내립니다. 사냥꾼과 군졸이 즐겨 찾습니다.'],
   road:['돌길','road',3,0,'한 칸에 3전입니다. 누른 채 끌어 길을 내세요. 다시 누르면 걷어냅니다.'],
   garden:['화단','garden',60,0,'붙은 가게를 찾는 손님은 1.7초 더 돌아갈 수 있고 구매 만족도가 5 오릅니다. 한 칸 떨어지면 70%입니다.'],
   rest:['평상','rest',90,1,'붙은 가게에서 4초 더 기다립니다(한 칸 떨어지면 70%). 장을 보고 평상에서 쉬면 만족도가 5 오릅니다.'],
   board:['장터 게시판','board',115,1,'고을마다 하나를 지을 수 있습니다. 다음 장부터 원하는 손님 두 명을 더 불러 보세요.'],
   mine:['탄광','mine',185,2,'광부가 석탄과 철광석을 캡니다. 운반을 마쳐야 대장간에서 쓰거나 대상전에 팔 수 있습니다.'],
   forge:['대장간','forge',245,3,'만들 군수품을 골라 주문하세요. 일손이 재료를 쓰고 완성품을 창고로 나릅니다.'],
   salon:['기방','salon',290,3,'월향루에서 양반과 선비가 가야금과 장구를 즐깁니다. 산딸기 한 개로 다과 한 상을 냅니다.'],
   barracks:['병영','barracks',225,3,'무기를 지급해 부대를 모집하고 병종별 훈련을 합니다. 무기를 만들거나 대상전에서 구할 수 있습니다.'],
   council:['비변사','council',240,3,'장수를 영입하고 대장과 부장을 임명합니다. 개인 장비는 장수를 고른 뒤 장비 탭에서 지급합니다.'],
   shipyard:['조선소','shipyard',275,4,'거북선과 판옥선을 건조하고 대포와 궁병을 배치합니다. 해전에서 입은 손상도 수리합니다.'],
   // 마을 확장 2차. Appended so number keys and the first two tabs keep their order.
   coop:['양계장','coop',70,1,'닭을 쳐 달걀 세 개를 거둡니다. 장터에서 삶은 달걀로, 주막에서 달걀찜 상으로 팝니다.'],
   pigsty:['돼지우리','pigsty',110,1,'돼지를 길러 고기 두 근을 냅니다. 푸줏간과 주막이 고기로 국밥을 끓입니다.'],
   byre:['외양간','byre',160,2,'소를 먹여 고기를 얻습니다. 붙은 밭은 쟁기질 덕분에 15% 빨리 자라고, 멀수록 70·40%로 줄어듭니다.'],
   wellhead:['우물','wellhead',50,0,'두 칸 안의 물길에 물을 댑니다. 붙은 주막·푸줏간·생선가게는 일이 10% 빨라지고, 한 칸 떨어지면 70%입니다.'],
   canal:['물길','paddy',4,0,'한 칸에 4전. 우물이나 강가(서쪽 끝)에서 물길을 이어 밭 두 칸 안까지 끌어오면 논이 됩니다. 논의 벼는 20% 빨리 자라고 두 개 더 거둡니다.'],
   laundry:['빨래터','laundry',45,0,'우물이나 물이 흐르는 물길, 강가 옆에만 짓습니다. 붙은 주막·푸줏간·장터 손님 만족도가 4 오르고, 멀수록 70·40%로 줄어듭니다.'],
   fishmonger:['생선가게','fishmonger',170,2,'바닷가 고을 전용입니다. 장날마다 고깃배가 생선을 부려 놓습니다. 주막이 있으면 생선 두 마리씩을 대 줍니다.'],
   butcher:['푸줏간','butcher',175,2,'돼지우리와 외양간의 고기로 국밥을 끓여 팝니다.'],
   fairground:['장터','fairground',150,2,'고을에 하나. 다섯 번째 장날마다 5일장이 서서 장꾼 열 명이 몰려옵니다.'],
   gaekju:['객주','gaekju',230,3,'보부상이 묵어 가며 장날마다 숙박비를 냅니다. 행상 손님도 늘어납니다.'],
   tradehall:['대상전','tradehall',260,3,'고을에 하나. 큰 상단이 드나들고, 이 고을에서 T로 팔면 0.9배 도매가를 받습니다.'],
   exchange:['전장','exchange',300,2,'돈을 맡기는 전장입니다. 장날마다 소지금의 1%(최대 60전) 이자가 붙고 손님 주머니가 두둑해집니다.'],
   office:['관청','office',320,4,'고을에 하나. 사또가 부임해 마을을 순시하고, 관노 둘이 일손이 됩니다. 양반 손님이 찾아옵니다.'],
   school:['서당','school',160,2,'훈장이 아이들을 가르칩니다. 선비 손님이 늘고 아이들이 서당을 오갑니다.'],
   wedding:['혼례장','wedding',240,3,'고을에 하나. 정착한 주민 둘이 혼례를 올리면 하객이 몰리고 다음 장날 아이가 태어납니다.'],
   // Trees: one tile each, paid when planted, half back when dug up.
   pine:['소나무','Pine0',30,0,'한 칸에 한 그루. 붙은 가게 손님 만족 +2, 한 칸 떨어지면 70%. 서당 곁에 세 그루면 송림 서당이 되어 유생이 더 옵니다. 심은 자리를 다시 누르면 반값에 캐냅니다.'],
   zelkova:['느티나무','Tree0',40,0,'마을 어귀의 정자나무. 붙은 가게 손님 만족 +2, 한 칸 떨어지면 70%. 누른 채 끌면 줄지어 심습니다.'],
   plum:['매화나무','Plum0',60,0,'봄을 알리는 매화. 붙은 가게 손님 만족 +3, 한 칸 떨어지면 70%.'],
   maple:['단풍나무','Maple0',70,0,'붙은 가게 손님 만족 +3, 한 칸 떨어지면 70%. 평상 곁에 단풍·은행 두 그루면 구경꾼이 찾아옵니다.'],
   ginkgo:['은행나무','Ginkgo0',90,0,'붙은 가게 손님 만족 +4, 한 칸 떨어지면 70%. 고을 나무가 여섯 그루 이상이면 장날마다 평판이 오릅니다.']
 };
 const crops=['rice','medicinal_herb','wild_berry'],cropNames=['벼','약초','산딸기'];
 const {ranks,milestones,tier,required}=D;
 const names=['만복','순이','덕수','두리','연이','칠성','바우','고운','찬솔','금이','다솔','초롱','구름','정이','산이','보리','소리','나래','해솔','달래','해님','마루'];
 const vows=[
  ['농부 만석','첫 논밭','밭을 지어 벼를 기르고 쌀을 한 번 배달하세요.','rice',1,100],
  ['이장 복동','한 지붕 두 식구','초가집을 완공해 새 주민을 맞으세요.','home',1,120],
  ['목수 덕수','대들보를 올리다','목재소에서 목재를 두 번 배달하세요.','wood',2,140],
  ['곳간지기','손을 맞잡고','곳간을 세우고 작물을 세 번 입고하세요.','depot',3,180],
  ['시전 행수','첫 장날','시전이나 대상전에서 농산물 다섯 개를 파세요.','sold',5,200],
  ['가죽 장인','사냥꾼의 부탁','초보자 사냥터에서 토끼를 잡고 공방에서 목함을 만드세요.','craft',1,300]
 ];
 const phases={build:'짓는 중',tend:'돌보기',seed:'파종',grow:'재배',cut:'수확',haul:'운반',mining:'채광',saw:'목재 손질',craft:'목함 제작',wait:'재료 대기',rest:'다음 작업',done:'완공'};
 const art={},uiRoot=$('townUI');
 let assign=false,gift=false,v=null,editing=false,planning='',selected=null,relocate=null,hover=null,subject=null,people=[],zoom=1,mag=1,panX=0,panY=0;
 let elapsed=0,refresh=0,signature='',confirmId=0,msg='',until=0,grain=0;
 let remote=null,categoryIndex=0,landAim=-1,widen='',stale=false,cut=new Set();
 const has=(v,k)=>v.sites.filter(s=>s.k===k&&s.phase!=='build');
 const jobName=s=>s.pavilion?'정자':s.k==='home'&&s.lv>1?'기와집':types[s.k][0],total=(k)=>state.bag[k]||0;
 const markets=Object.fromEntries(Object.entries(townRoutes).map(([id,keys])=>[id,keys.map(k=>places[k][0])]));
 const parties={
   farm:[0,0,'한강 나루 보부상'],market:[3,1,'한양 서당 유생'],jeonju:[1,3,'지리산 꽃놀이객'],
   incheon:[4,3,'나루 짐꾼'],pyong:[0,3,'대동강 상단'],ham:[2,0,'백두산 사냥꾼'],
   port:[4,1,'제주 뱃사람'],jeju:[1,1,'부산 나들이패'],gangneung:[2,0,'설악산 포수']
 };
 function festival(a){
   let [role,gate,title]=parties[a.id];
   if(a.id==='farm'&&state.visit.fort){role=5;gate=1;title='산성 수비대'}
   if(a.id==='market'&&state.visit.hahoe){role=1;gate=2;title='하회 탈놀이패'}
   if(a.id==='port'&&state.visit.stars){role=3;gate=2;title='경주 별지기'}
   return {role,gate,title}
 }
 let view='build',ride=1,heat=false,watch=null,chart='report',help=false,roadMode=false,dragRoad=null;
 const keyAt=(x,y)=>Math.round(x)+','+Math.round(y);
 const paved=(a,x,y)=>!!a?.trade?.roads[keyAt(x,y)];
 const surface=(a,x,y)=>paved(a,x,y)?1.48:Math.min(Math.abs(x),Math.abs(y))<=.85?1.14:1;
 const pace=p=>p.ty==='visitor'?1.95+.05*(p.kind%3):p.action==='carry'?1.8:p.job||p.freight?2.08:1.52+.12*p.kind;
 function directions(a,b){
   if(!b)return [];
   // The shop front faces the viewer. Prefer the side with a built approach.
   const r=biz.radius(b);
   return [[0,r],[r,0],[0,-r],[-r,0]].map(([dx,dy])=>heroAt(b.x+dx,b.y+dy)).filter(q=>walkable(a,q.x,q.y))
 }
 const lanes=createTownPaths(walkable,surface);
 const pathFor=lanes.walk;
 // The crossroads on the main road. Trees may never cut a door off from it.
 const hub={x:0,y:-2.5},reachable=q=>lanes.reaches(v,hub,q);
 function seals(s,k){
   const spots=()=>[...v.sites.map(b=>door(v,b)),...(townLand.coastal(v.id)?[]:[0,1].map(i=>works.end(v,{i})))];
   const before=spots().map(reachable),map=life.trees(v),key=keyAt(s.x,s.y);
   map[key]=k;lanes.reset(v);
   const cut=spots().some((q,i)=>before[i]&&!reachable(q));
   delete map[key];lanes.reset(v);
   return cut
 }
 const life=createVillageLife({space:(a,b)=>biz.space(a,b),supply:(a,b,k,n,from)=>biz.supply(a,b,k,n,from),merit:(a,n)=>merit(a,n),addWorker,dropWorker,door,advance,pathTo});
 const tabOf=k=>life.tabOf(k,Object.keys(types));
 const tiles=k=>k==='road'||k==='canal'||!!life.groves[k];
 const biz=createTownEconomy({
   herd:life.herd,service:life.service,comfort:life.comfort,purse:life.purse,
   bag:total,give,tax:()=>state.tax,lift:k=>insim.lift(k),walkable,door,advance,route:pathFor,
   speed:surface,pace,loading:(a,b)=>!b?door(a,b):directions(a,b).find(q=>q.y<b.y)||door(a,b),
   gateName:(a,k)=>k===4?(a.id==='jeju'?'부산 나루':'제주 나루'):markets[a.id][k],gate:(a,k)=>k===4?[12.5+(townReach(a.id)-10),-2.5]:townLand.gate(a.id,k),
   festival,
   // 날씨와 시세 (almanac.js): the realm's sky this month and each good's going rate this 장.
   sky:()=>almanac.sky().k,quote:k=>almanac.quote(k),
   // Village news first, then the calendar: a holiday crowd sized from everyone already invited.
   season(a,add,m){
     const notes=almanac.market(a,add,m,life.season(a,add,m));
     // A festival party takes the market's own announcement, so name the holiday here.
     // almanac.market puts the holiday line first in the wave it records.
     if(m.event&&m.holiday?.wave===m.wave)announce(a,notes[0]);
     insim.season(a,add);
     return notes
   },
   update(a){if(a===v)refresh=0},
   tell(a,p,s,why){
     // A new dish is news for the whole realm: shown wherever the player is, named for its town when elsewhere.
     if(why==='dish'){
       const here=a===v,line=here?s:places[a.id][0]+' · '+s;
       // The realm's first is the 조보 line instead (gazette.first); the log keeps both.
       announce(a,s);log(places[a.id][0]+' · '+s,'임무');if(here)sound(988);
       const news=gazette.first('dish',a,s);
       if(editing)say(line);else if(!news)queueNotice(line,'new');return
     }
     // A rare guest's first visit anywhere: the same news, with the centred banner while managing.
     if(why==='rare'){
       const here=a===v,line=here?s:places[a.id][0]+' · '+s;
       announce(a,s,p);log(places[a.id][0]+' · '+s,'임무');if(here)sound(988);
       const news=gazette.first('rare',a,p?.name);
       if(editing)fanfare={text:line,at:t,good:true};else if(!news)queueNotice(line,'new');return
     }
     // A 난장 opening is news wherever the player is: the court box once, named for its town when elsewhere.
     if(why==='nanjang'){
       const here=a===v,line=here?s:places[a.id][0]+' · '+s;
       announce(a,s);log(places[a.id][0]+' · '+s,'임무');if(here)sfx.play('nanjang');queueNotice(line,'new');
       return
     }
     // A request to settle waits in the 사람 tab: one line saying so, wherever the player is. The town desk holds the
     // notice line, so there 이방 says it; anywhere else it is a notice that is never dropped (it waits out the war
     // room). market.js asks once a request, so a request still waiting is never told again.
     if(why==='request'){
       const line=(a===v?'':places[a.id][0]+' · ')+s;
       announce(a,s);log(line,'안내');if(editing)whisper(line);else queueNotice(line,'mission');return
     }
     if(a===v){if(p&&why!=='stock')flash(p,s,'#ffed8b');if(why==='news')announce(a,s)}
   },
   // The first 품절 that turns a guest away in the town on screen: 이방 says once what puts the good back on the shelf.
   soldout(a,k,who){
     if(a!==v||state.realm?.flags?.soldout)return;
     const wish=who?biz.preferences(who):[k],active=v.sites.filter(b=>biz.running(b)&&(!who||b.k!=='salon'||who.role===6||who.role===3)),cand=[];
     for(const w of wish)for(const b of active)for(const x of biz.types[b.k])if((b.k==='inn'?'rice':x)===w&&!cand.includes(x))cand.push(x);
     const hasIn=x=>active.some(b=>biz.types[b.k].includes(x)&&biz.inbound(v,b,x)>0);
     const grown=x=>v.sites.some(b=>b.phase!=='build'&&(b.k==='field'&&crops[b.crop]===x||b.k==='workshop'&&x==='wooden_chest'||life.herd[b.k]?.good===x||b.k==='fishmonger'&&x==='seafish'));
     k=cand.find(x=>total(x)>0||hasIn(x))||cand.find(grown)||cand[0]||k;
     const g=goods[k],sellers=v.sites.filter(b=>biz.running(b)&&biz.types[b.k].includes(k)),keep=biz.kept[k]||0,stock=total(k);
     const on=sellers.filter(biz.restocks),room=on.some(b=>biz.space(v,b)>0);
     const coming=sellers.some(b=>biz.inbound(v,b,k))||room&&stock>keep;
     once('soldout',()=>whisper(g+' 품절 · '+(coming?'일꾼이 곳간에서 날라 채웁니다. 급하면 가게에서 ‘출고’를 누르세요.':
       !stock?'곳간에도 '+g+' 재고가 없습니다. 생산을 늘리거나 대상전에서 사 오세요.':
       !on.length?'가게의 ‘곳간에서 채우기’를 켜거나 ‘출고’를 누르면 다시 진열됩니다.':
       !room?'진열 칸이 다른 물건으로 찼습니다. 가게에서 ‘회수’로 자리를 비우세요.':
       '곳간 '+g+' '+keep+'개까지는 군량 몫으로 남겨 두어(지금 '+stock+'개) 저절로 채우지 않습니다. 가게에서 ‘출고’를 누르거나 '+(k==='wooden_chest'?'공방 판매분을 ‘전량’으로 바꾸세요.':'밭의 판매분을 늘리세요.'))))
   },
   // A 장 has run out (time up, held or not): its 결산 card when the town is in view, its records always.
   close(a,c){gazette.close(a,c,a===v)},
   bound(a,g,b){gazette.first('bond',a,{name:g.name,shop:biz.short[b.k]})},
   paid(a,b,g,key,price,fee,happy,n=1){
     const tax=D.receipt(a,b,price-fee);skill(3);sold(key,n);insim.earn(a,g,happy);
     if(a===v){log(g.name+' · '+biz.name(b,key)+(n>1?' '+n+'개':'')+' '+price+'전'+(fee?' (품삯 3전)':''),'거래');sfx.coin()}
     // The use that reaches any mark not yet taken lights the ▲ on the roof, with a short chime and a desk line.
     if(biz.rankSteps.indexOf(b.uses)>=b.rank-1){
       const s=jobName(b)+' '+b.id+'호 · 숙련을 올릴 수 있습니다(보너스 점 +2)';
       if(a===v){sound(1319);say(s,{later:true})}log((a===v?'':places[a.id][0]+' · ')+s,'안내')
     }
     merit(a,1);return tax
   },
   settle(a,r,g){
     const p=person(a.workers.length,g.x,g.y);
     p.id=1+Math.max(0,...a.workers.map(w=>w.id));p.name=r.name;p.settled=r.uid;p.origin=r.gate;p.look=r.kind;p.kind=r.kind%3;
     labor.prepare(r.kind);a.workers.push(p);
     merit(a,6);announce(a,r.name+' 정착 · 일손 +1'+(r.gift?' · 예물 '+r.gift+'전':''),g);log(places[a.id][0]+'에 '+r.name+'이 살게 되었습니다.'+(r.gift?' 예물 '+r.gift+'전을 받았습니다.':''),'임무');
     // 정착 예물 (market.js): the sum floats over the new house, and the court box keeps one line.
     if(r.gift){
       if(a===v){flash(biz.site(a,g.home)||g,'예물 +'+r.gift+'전','#ffe17a');sound(880)}
       queueNotice((a===v?'':places[a.id][0]+' · ')+r.name+' 정착 예물 '+r.gift+'전','new')
     }
     gazette.first('settle',a,r.name)
   }
 });
 const phase=(b,p,max=0)=>{b.phase=p;b.time=0;b.max=max};
 const insideSite=(a,b,r=biz.radius(b))=>Math.abs(a.x-b.x)<r&&Math.abs(a.y-b.y)<r;
 const hitSite=(x,y,list)=>list.some(s=>s.k!=='field'&&insideSite({x,y},s,biz.radius(s)-.36));
 const planted=(a,x,y)=>!!a?.trade?.trees?.[keyAt(x,y)];
 const blocked=(x,y)=>v&&(hitSite(x,y,v.sites)||planted(v,x,y));
 const cost=k=>k==='field'?(v.sites.some(b=>b.k==='field')?[75,1]:[0,0]):types[k].slice(2,4);
 const resources=([g,w])=>g?g+'전'+(w?' · 목재 '+w:''):'무료';
 const canPay=([g,w])=>state.money>=g&&total('timber')>=w;
 const stockMessage=()=>say('소지금이나 목재가 부족합니다. 목재소를 짓거나 T로 거래하세요.');
 const fee=([g,w])=>{state.money-=g;give('timber',-w);gazette.spend(v,'build',g)};
 const painter=createMarketPainter(art,biz);
 const works=townWorks({art,tier,advance,pathTo,say,canPay,fee,merit,announce,btn:(...args)=>btn(...args),ranks,milestones,painter});
 function load(){return Promise.all([...painter.names,...works.assets,'frame','lamp','delivery','banner',...crops.flatMap((_,i)=>[0,1,2].map(n=>'plant'+i+n))].map(async k=>{
     const poses=/^(guest\d+|restingB?|dinersB?)$/.test(k),file=n=>'village/'+(poses?'packed/':'')+n+'.webp';
     // New 2차 art may still be rendering; show a related sprite meanwhile.
     const im=await artLoad(file(k)).catch(e=>{if(!villageArtFallback[k])throw e;return artLoad(file(villageArtFallback[k]))});
     if(!poses){art[k]=im;return}
     // Keep the compact pose pages resident instead of decoding a full WebP
     // whenever a new customer walks in. No per-frame readback or resize.
     if(im.decode)await im.decode();
     const page=sheet(im.width,im.height);
     page.getContext('2d').drawImage(im,0,0);art[k]=page
   }))}
 function person(i,x,y){
   return {ty:'person',id:i+1,kind:i%3,x,y,dx:1,dy:0,distance:0,age:i*.67,action:'idle',path:[],job:0,delay:0,scale:.94,name:names[i%names.length]}
 }
 function scene(id){
   if(!state)return;
   state.villages??={};D.prepare();armory.stateOf();term.prepare();state.charter??={step:0,stats:{}};
   // The town in view first, so a deed already at 읍성 opens it wide on arrival.
   if(towns.includes(id))state.villages[id]??={id,next:1,sites:[],workers:[person(0,.1,-2.1),person(1,1.9,.5),person(2,-2.7,.1)],score:0,sold:0,notes:[]};
   const grew=[];
   for(const a of Object.values(state.villages)){
    a.obstacles??=[];biz.ensure(a);if(!D.widen(a))continue;
    // A 읍성 saved from before the wide board opens wide: say so once.
    life.keepBank(a);grew.push(a);once('wide:'+a.id,()=>{const s=places[a.id][0]+' · 읍성이 되어 성벽 밖 땅이 열렸습니다.';log(s,'임무');queueNotice(s,'new')})
   }
   // A save from before the combo book keeps every combo already standing, without fanfare.
   if(!state.realm.combos){state.realm.combos=[];for(const a of Object.values(state.villages))streets.discover(a)}
   gazette.prepare();
   remote=null;if(towns.includes(id)){
    v=state.villages[id];
    v.obstacles=barriers.filter(b=>Math.abs(b.x)<townReach(id)+1&&Math.abs(b.y)<townReach(id)+1);
    biz.ensure(v);lanes.reset(v);lookOver();people=v.workers;
    for(const r of v.trade.residents)labor.prepare(r.kind);
   }else if(id==='town'){
    people=[[-1.6,4],[.7,-3],[2.7,-2.5],[-3,2],[1.5,5],[0,-6],[-1,1.1],[4,3]].map(([x,y],i)=>person(i,x,y));
   }
   // Walkers still head for the old gates. The town in view is rerouted on the next tick, once mapSetup has
   // laid it out on the wide board (it may lay it out twice); a town off screen at once.
   for(const a of grew)if(a===v)stale=true;else biz.reroute(a)
 }
 function leave(){
  ride=1;watch=null;dragRoad=null;heat=false;editing=false;hawk=null;uiRoot.hidden=true;$('hud').style.visibility='';people=[];v=null;
  planning='';selected=relocate=subject=hover=chased=null;until=0;queuedLine=null;heldAt=''
 }
 // opt.banner ({text,at,good}) rides along when the line is news, as the desk's own results do.
 // opt.later: news that does not cut off the line on show (a 포폄 line, say, with 비결 장수 at the same 장): it waits its
 // turn under the board, unless the line on show is such news too. Lines from the player's own clicks never wait.
 // heldAt: while placing, the cell under the cursor when the player's own key or click (act) drew the line, a refusal
 // or a locked building: the line keeps the status line until the cursor leaves that cell. News holds no cell.
 let late=false,queuedLine=null,heldAt='',acting=false;
 const act=()=>{if(!acting){acting=true;queueMicrotask(()=>{acting=false})}};
 function say(s,opt){
   const later=!!opt?.later;
   if(later&&t<until&&!late&&s!==msg){queuedLine={s,at:t,a:v,banner:opt?.banner};return}
   msg=s;until=t+3.6;refresh=0;late=later;if(opt?.banner)fanfare=opt.banner;
   heldAt=!later&&acting&&planning&&hover?keyAt(hover.x,hover.y):''
 }
 function announce(a,s,b,opt){
   a.notes.unshift(s);a.notes.length=Math.min(5,a.notes.length);
   if(v===a){say(s,opt);if(b&&!editing)flash(b,s,'#fff5a4')}
 }
 // A closed 포폄: a log line everywhere, the result card in the town desk until it is closed (the town clock
 // waits under it: held). The desk holds the court box back, so there the card and the status line tell it.
 // The first 포폄 is told by its 조보 alone (the sheet carries the grades and any 승진), beside the card. A later
 // one: away from the desk one court-box line; in the desk the status line, and a 승진 line kept for after it.
 let card=null;
 function reviewed(r){
   if(!r.towns.length){refresh=0;return}
   const up=r.office[1]>r.office[0],rise=up?almanac.offices[r.office[1]]+'(으)로 승진':'';
   const s=r.year+' '+r.half+' 포폄 · '+r.towns.map(t=>t.name+' '+'下中上'[t.grade]+' 팔도 '+(t.before?t.before+'위 → ':'')+t.after+'위').join(' · ')+(up?' · '+rise:'');
   log(s,'임무');card={r};refresh=0;
   if(gazette.first('review',null,r))return;
   if(v)announce(v,s);
   if(!editing)queueNotice(r.year+' '+r.half+' 포폄 · '+r.towns.map(t=>t.name+' '+'下中上'[t.grade]).join(' · ')+(up?' · '+rise:''),'mission');
   else if(up)queueNotice(rise+' · 평판 +'+r.fame+' · 땅값 '+r.discount+'% 할인','mission')
 }
 // 서당 연구 ended, on the calendar or by 웃돈: a log line, and the banner while managing or a court-box line, once.
 function studied(list){
   for(const r of list){
     const s=(r.ok?'연구 완료 · ':'연구 실패 · ')+r.name,more=r.ok?r.line:'인심 '+r.back+' 돌려받음 · 다음 성공률 '+r.chance+'%';
     once('study:'+r.id+(r.ok?'':':'+r.fails),()=>{
       log(s+' · '+more,'임무');sound(r.ok?988:262);
       if(editing){fanfare={text:s,at:t,good:r.ok};say(s+' · '+more)}else queueNotice(s,'new')
     });
     refresh=0
   }
 }
 // 비결 장수 came or left (peddler.js): the log, the desk where he stands, and the court box once a year. At his own
 // town's desk the banner and the desk line tell it (as 연구 완료): a court-box line would wait for the desk to close,
 // perhaps after he has gone.
 function hawker(e){
   if(!e)return;
   if(e.came){
     const a=e.came,s='비결 장수가 왔습니다',here=a===v;
     once('peddler:'+e.year,()=>{
       log(places[a.id][0]+' · '+s+' · 이번 장까지 조합 비결을 팝니다','임무');
       if(here){announce(a,s+' · 이번 장까지',null,{later:true});sound(988)}
       if(here&&editing){fanfare={text:s,at:t,good:true};say(s+' · 이번 장까지 조합 비결을 팝니다',{later:true})}
       else queueNotice(here?s:places[a.id][0]+' · '+s,'new')
     });
     if(here)hawk=walker(true)
   }else{
     log(places[e.left][0]+' · 비결 장수가 떠났습니다','임무');
     if(v?.id===e.left)say('비결 장수가 떠났습니다 · 다음 정월에 다시 옵니다.')
   }
   refresh=0
 }
 // His figure in the town in view: not a guest (he buys nothing and is never counted). He walks in from the north gate
 // to just above the crossroads when he comes while the town is in view, stands there otherwise, and walks back out when his
 // 장 ends. Plots keep clear of both roads, and no tall roof stands in front of this spot (the crossroads itself sits
 // behind the south-east corner plot).
 let hawk=null;
 const stand={x:0,y:-1.5};
 function walker(enter){
   const [x,y]=townLand.gate(v.id,0),o={ty:'peddler',town:v.id,name:'비결 장수',kind:3,x:stand.x,y:stand.y,dx:0,dy:1,distance:0,age:0,action:'idle',path:[],scale:1};
   if(enter){o.x=x;o.y=y;if(!pathTo(v,o,stand)){o.x=stand.x;o.y=stand.y;o.path=[]}}
   return o
 }
 function hawkTick(dt){
   const p=peddler.open(),here=!!p&&p.town===v.id;
   if(hawk&&hawk.town!==v.id)hawk=null;
   if(!hawk&&here)hawk=walker(false);
   if(!hawk)return;
   hawk.age+=dt;
   if(!here&&!hawk.out){hawk.out=true;const [x,y]=townLand.gate(v.id,0);if(!pathTo(v,hawk,{x,y})){hawk=null;return}}
   if(hawk.path.length){hawk.action='walk';advance(v,hawk,dt);if(!hawk.path.length){hawk.action='idle';if(hawk.out)hawk=null}}
 }
 // The first time a combo stands anywhere: a banner, a sound, 평판 +5 for a good one.
 let fanfare=null;
 function reveal(a){
   for(const c of streets.discover(a)){
     const good=c.points>0,s='새 조합 · '+c.name,gain=good?'　평판 +5':'';
     if(good)a.trade.fame=Math.min(100,a.trade.fame+5);
     const here=a===v,line=here?s:places[a.id][0]+' · '+s;
     announce(a,s+gain);log(places[a.id][0]+' · '+s+gain,'임무');
     if(here){sound(good?988:262);flash(c.site,good?'평판 +5':c.name+' −'+(-c.points),good?'#fff09a':'#ff9d8c')}
     const news=good&&gazette.first('combo',a,c.name);
     if(editing)fanfare={text:line,at:t,good};else if(!news)queueNotice(line,'new')
   }
 }
 function merit(a,n){a.score+=n;due(a)}
 // 승급 신청 (건-21): a town no longer rises by itself. With every condition of the next rank met (they latch,
 // dominion.needs), the court box says so once per step; with one left, 이방 names it once per step. The line goes
 // through the court box even at the desk (held there, shown on the field): the desk message is taken by whatever
 // else comes in the same tick, such as the 완공 that met the last condition.
 function due(a){
   const d=D.deed(a.id);if(!d||d.fallen||d.rank>=3||state.academy)return;
   const left=D.needs(a).filter(([ok])=>!ok),n=d.rank+1,name=places[a.id][0]+' '+ranks[n];
   if(!left.length)once('rankready:'+a.id+':'+n,()=>{
     const s=name+' 승급 조건을 모두 채웠습니다 · 마을 화면 고을 이름 칸이나 성장 탭에서 승급 신청';
     log(s,'임무');queueNotice(s,'mission');refresh=0
   });
   else if(left.length===1)once('rankhint:'+a.id+':'+n,()=>whisper(name+' 승급까지 한 가지 남았습니다 · '+left[0][1]))
 }
 // The player's click takes the step: one rank, with the town held and every condition met.
 function promote(a){
   if(!a||!D.ready(a))return false;
   const opened=D.promote(a);if(opened)life.keepBank(a);
   const s=places[a.id][0]+'　·　'+ranks[tier(a)]+' 달성!';
   // On screen, 읍성 sounds and flashes once the board is laid out again (opened).
   announce(a,s);log(s,'임무');if(v===a&&!opened){miniDirty=true;sfx.play('rankup');flash(hero,ranks[tier(a)],'#ffff9b')}
   if(opened){
    // The board widens on the next tick (widen), never in the middle of a sale or a delivery.
    const w=places[a.id][0]+' · 읍성이 되어 성벽 밖 땅이 열렸습니다.';
    log(w,'임무');if(v===a)widen=a.id;else away(a,w)
   }
   gazette.first('rank'+tier(a),a);refresh=0;due(a);return true
 }
 // 읍성 reached in a town off screen: its walkers turn to the new gates, and the news shows once.
 function away(a,s){announce(a,s);biz.reroute(a);once('wide:'+a.id,()=>queueNotice(s,'new'))}
 // 환곡 구휼: once a game, a purse under 20전 after two markets (calendar 장) without income gets 200전.
 // Money in the 전장 counts as the purse, so banking it is neither a way in nor income.
 function relief(){
   const cash=state.money+(state.bank||0),w=almanac.now().w,p=state.realm.purse??={w,now:0,past:[],money:cash};
   if(cash>p.money)p.now+=cash-p.money;
   p.money=cash;
   for(;p.w<w;p.w++){p.past=[p.now,...p.past].slice(0,2);p.now=0}
   if(cash>=20||p.past.length<2||p.past.some(n=>n>0))return;
   once('relief',()=>{
     const s='환곡 구휼 200전';state.money+=200;p.money+=200;sound(735);log(s+' · 관아가 환곡을 풀어 살림을 도왔습니다.','임무');
     if(editing){fanfare={text:s,at:t,good:true};say(s+' · 관아가 환곡을 풀었습니다.')}else queueNotice(s,'mission')
   })
 }
 function record(k,n=1){
  const c=state.charter,stats=c.stats;stats[k]=(stats[k]||0)+n;
  while(c.step<vows.length){
   const [,title,,id,num,reward]=vows[c.step];if(!(stats[id]>=num))break;
   c.step++;state.money+=reward;give('timber',1);earn(30);
   const s=title+' 달성　+'+reward+'전 · 목재 +1';log(s,'임무');say(s);sound(735)
  }
 }
 function sold(k,n){if(crops.includes(k))record('sold',n)}
 function task(){
  const c=state.charter,q=vows[c.step];
  // The 6th 청 is done the moment the 군량 goes and folds to '완료' in every town. state.foodCart keeps it: true, or
  // false in a save from before the raid lost its 군량 heal (sent, then eaten there). It only supplies the fortress:
  // the 남한산성 raid is a challenge of its own, reached on foot.
  if(!q)return state.foodCart!=null?{who:'병자호란',title:'남한산성 군량',desc:'군량을 보냈습니다.',count:'완료',prize:'',done:true}:
   {who:'병자호란',title:'남한산성 군량',desc:'쌀 5개와 약초 2개를 목함 1개에 담아 보내세요. 마을 건설(K)에서 보낼 수 있습니다. 약초는 밭에 「약초」를 심거나 대상전·산 약초꾼에게서 구합니다.',count:'6 / 6',prize:''};
  return {who:q[0],title:q[1],desc:q[2],count:Math.min(c.stats[q[3]]||0,q[4])+' / '+q[4],prize:q[5]+'전 · 목재 1 · 경험치 30'}
 }
 function stockFort(){
   if(state.foodCart!=null||state.charter.step<vows.length)return;
   if(total('rice')<5||total('medicinal_herb')<2||total('wooden_chest')<1){say('군량에 쌀 5개, 약초 2개, 목함 1개가 필요합니다.');return}
   give('rice',-5);give('medicinal_herb',-2);give('wooden_chest',-1);
   state.foodCart=true;merit(v,3);say('군량이 남한산성에 닿았습니다. 백성의 청을 모두 마쳤습니다.');log('남한산성에 군량을 보냈습니다.','임무')
 }
 function tasks(){
  const q=task();return '<div class="card">백성의 청　'+state.charter.step+' / 6　·　'+q.who+'\n\n'+q.title+'　'+q.count+'\n'+q.desc+(q.prize?'\n보상　'+q.prize:'')+'</div>'+button('build',v?'이 고을 건설':'수원 개척')+button('go:practice','토끼 사냥')
 }
 function tip(){
   if(v&&!D.held(v.id))return D.deed(v.id)?'[함락] K를 눌러 의병을 모으고 '+places[v.id][0]+'을 되찾으세요.':'[다른 고을] 이곳은 자유롭게 방문할 수 있습니다. K에서 함락전 경로를 확인하세요.';
   return v?'['+places[v.id][0]+' · '+ranks[tier(v)]+']  백성 '+people.length+'명　'+(!v.sites.length?'K를 눌러 빈 터에 첫 밭을 놓으세요.':v.notes[0]||'K로 일터와 주민을 살펴보세요.'):''}
 function walkable(a,x,y){
   const e=townReach(a.id),d=e-10;
   const approach=(Math.abs(x)<=.75&&Math.abs(y)<=11.5+d)||(Math.abs(y)<=.75&&x<=11.5+d&&x>=(townLand.channel(a.id)?-17-d:-11.5-d));
   const jetty=townLand.coastal(a.id)&&x>=e&&x<=12.5+d&&y>=-2.5&&y<=.5;
   return (jetty||approach||Math.max(Math.abs(x),Math.abs(y))<=10.5+d)&&!hitSite(x,y,a.sites)&&!planted(a,x,y)&&!a.obstacles.some(b=>inside(x,y,b,.14))
 }
 function pathTo(a,p,d){
   if(!d){p.path=[];return false}
   p.path=a?(pathFor(a,p,d)||[]):findPath(p,d,openAt);
   return dist(p.path.at(-1)||p,d)<.48
 }
 function door(a,s){
   if(!s)return heroAt(0,-2.5);
   if(s.k==='field'){
     if(s.phase==='build')return heroAt(s.x+1.5,s.y+.25);
     return heroAt(s.x+(['seed','cut'].includes(s.phase)?Math.floor(3*s.time/s.max)-1:1),s.y+.5)
   }
   const all=directions(a,s);
   const front=biz.shop(s)?all.filter(q=>q.x>s.x||q.y>s.y):all;
   if(biz.shop(s)&&s.face){
     const door=front.find(q=>s.face===2?q.x>s.x:q.y>s.y);
     if(door)return door
   }
   return front.find(q=>paved(a,q.x,q.y))||front[0]||all[0]
 }
 function schedule(a,p){
   if(a.trade.freight.length&&(!p.prefer||!a.sites.some(s=>s.id===p.prefer&&!s.paused&&!s.worker&&['build','cut','saw','mining','seed','craft','haul','tend'].includes(s.phase)))&&biz.assign(a,p))return;
   const idle=a.sites.filter(b=>!b.worker&&!b.paused&&['build','seed','cut','saw','mining','craft','haul','tend'].includes(b.phase));
   const value=b=>(b.id===p.prefer?1100:0)+(b.priority?500:0)+({build:200,haul:140,cut:130}[b.phase]||0)+b.waiting-dist(p,b);
   let s=idle.sort((x,y)=>value(y)-value(x))[0];if(!s){biz.assign(a,p);return}
   if(s.phase==='craft'&&!s.paid&&(s.k==='forge'&&!s.queue||!D.pay(s))){phase(s,'wait');return}
   if(s.phase==='haul'){
    const bin=has(a,'store').sort((a,b)=>dist(a,s)-dist(b,s))[0];
    s.to=bin?.id||0
   }
   const goal=door(a,s);
   if(goal&&pathTo(a,p,goal)){
    s.worker=p.id;s.waiting=0;p.job=s.id;p.delay=0;p.action='walk';p.pickup=s.phase==='haul'
   }
 }
 function wander(a,p){
   if(p.delay>0)return;
   for(let i=0;i<8;i++){
    const sign=()=>Math.round((Math.random()-.5)*34)*.5,d=heroAt(sign(),sign());
    if(Math.random()<.62)d[Math.random()<.5?'x':'y']=Math.random()<.5?-.5:.5;
    if(dist(p,d)<2||!(a?walkable(a,d.x,d.y):openAt(d.x,d.y)))continue;
    pathTo(a,p,d);p.action=!a&&p.id%3===1?'carry':'walk';return
   }
   p.delay=.5
 }
 function advance(a,p,dt){
   const speed=pace(p);
   let left=dt;
   while(p.path.length&&left>0){
    const d=p.path[0],r=dist(p,d);if(r<.001){p.path.shift();continue}
    p.dx=(d.x-p.x)/r;p.dy=(d.y-p.y)/r;const actual=speed*(a?surface(a,(p.x+d.x)/2,(p.y+d.y)/2):1);
    let step=Math.min(r,left*actual);
    p.x+=p.dx*step;p.y+=p.dy*step;p.distance+=step;left-=step/actual;if(step>=r)p.path.shift()
   }
 }
 function addWorker(a,o){
   const p=person(a.workers.length,o.x??.1,o.y??-2.5);
   p.id=1+Math.max(0,...a.workers.map(w=>w.id));p.name=o.name;p.rank=o.rank;
   if(o.servant)p.servant=true;if(o.grown)p.grown=true;
   a.workers.push(p);if(a===v)refresh=0;return p
 }
 function dropWorker(a,p){
   const s=a.sites.find(b=>b.worker===p.id);if(s)s.worker=0;
   biz.release(a,p);a.workers.splice(a.workers.indexOf(p),1);
   if(subject===p)subject=null
 }
 function resizePopulation(a){
   const n=3+has(a,'home').reduce((n,b)=>n+1+b.lv,0);
   const local=a.workers.filter(p=>!p.settled&&!p.servant&&!p.freed&&!p.grown);
   for(let i=local.length;i<n;i++){
     const p=person(i,(i%3-1)*.5,-9.5+(i%4)*.75);
     p.id=1+Math.max(0,...a.workers.map(w=>w.id));
     a.workers.push(p)
   }
   for(const p of local.slice(n)){
    const s=a.sites.find(b=>b.worker===p.id);if(s)s.worker=0;
    biz.release(a,p);a.workers.splice(a.workers.indexOf(p),1)
   }
 }
 function complete(a,s){
   const k=s.k;
   if(a===v)refresh=0;
   if(k==='field')phase(s,'seed',3.6);
   else if(k==='wood')phase(s,'saw',6);
   else if(k==='mine')phase(s,'mining',7.5);
   else if(k==='workshop'||k==='forge')phase(s,'wait');
   else if(life.herd[k])phase(s,'tend',life.herd[k].tend);
   else phase(s,'done');
   life.completed(a,s);
   if(k==='home'){resizePopulation(a);record('home')}
   merit(a,3);announce(a,jobName(s)+' 완공'+(k==='home'?' · 주민 +2':''),s);if(a===v)sfx.play('done');
   reveal(a)
 }
 function deliver(a,b,p){
   if(b.k==='mine'||b.k==='forge'){
     const mining=b.k==='mine',d=D.deed(a.id);
     const loads=mining?{coal:2+(b.lv-1)+(b.to?1:0),iron_ore:1+(b.lv===2&&b.cycles%2===1?1:0)}:{[b.output]:1};
     const note=Object.entries(loads).map(([key,n])=>{give(key,n);return goods[key]+' +'+n}).join(' · ');
     if(mining)d.mined+=loads.coal;else d.made++;
     b.cycles++;b.paid=false;delete b.spent;delete b.output;phase(b,'rest',mining?11:1.6);
     if(a===v){refresh=0;if(!editing)flash(p,note,'#d7e6ff')}
     announce(a,note);merit(a,1);return
   }
   const h=life.herd[b.k];
   if(h){
     const n=h.n+(b.lv-1)+(b.to?1:0),sent=biz.consign(a,b,h.good,n);
     give(h.good,n-sent);b.cycles++;phase(b,'rest',h.rest);
     const note=goods[h.good]+' +'+n+(sent?'　출고 '+sent+'개':'');
     if(a===v){refresh=0;if(!editing)flash(p,note,'#ffe6c8')}
     announce(a,note);merit(a,1);return
   }
   const crop=b.k==='field',key=crop?crops[b.crop]:b.k==='wood'?'timber':'wooden_chest';
   let n=(crop?[5,3,6][b.crop]+life.harvestBonus(a,b):b.k==='wood'?2:1)+(b.lv-1);
   if(b.to&&b.k!=='workshop'){n++;if(crop)record('depot')}
   const sent=crop||b.k==='workshop'?biz.consign(a,b,key,n):0;
   n-=sent;
   if(crop){
    if(key==='rice'){
     give('straw',2);record('rice');
     if(state.quest===2&&a.id==='farm'){state.quest=3;state.masks=0;earn(45);log('수원에서 첫 쌀을 받았습니다. 하회마을로 떠나세요.','임무')}
    }
    skill(0)
   }else record(key==='timber'?'wood':'craft');
   give(key,n);b.cycles++;b.paid=false;delete b.spent;phase(b,'rest',b.k==='wood'?11:5);
   const summary=goods[key]+' +'+n+(sent?'　출고 '+sent+'개':'');
   if(v===a){refresh=0;if(!editing)flash(p,summary,'#c8ffc8')}announce(a,summary);merit(a,crop?2:1);
   // A 목함 kept before 남한산성 군량 is sent: said the first time a 공방 makes it, even before earlier 청 finish, by 이방
   // at the town desk (which holds the notice line), as a notice anywhere else.
   if(b.k==='workshop'&&n>0&&!state.foodCart)once('made:'+key,()=>{
     const s=(a===v?'':places[a.id][0]+' · ')+'공방에서 '+goods[key]+'을 만들었습니다 · 군량 보내기에 쓸 수 있습니다';
     log(s,'임무');if(editing)whisper(s);else queueNotice(s,'mission')
   })
 }
 function work(a,p,dt){
  p.age+=dt;p.delay-=dt;
  if(a&&a.works?.phase==='build'&&works.work(a,p,dt))return;
  if(!p.job&&!p.freight&&a)schedule(a,p);
  if(p.freight){biz.carry(a,p,dt);return}
  if(p.path.length){
    advance(a,p,dt);
    if(!p.path.length&&!p.job){p.action='idle';p.delay=.5+Math.random()*1.8}
    return
  }
  if(!p.job){wander(a,p);return}
  const b=a.sites.find(s=>s.id===p.job);
  if(!b){p.job=0;p.action='idle';return}
  if(p.pickup&&b.phase==='haul'){
   p.pickup=false;p.action='carry';pathTo(a,p,door(a,a.sites.find(s=>s.id===b.to)));return
  }
  if(b.phase==='haul'){
    const end=door(a,a.sites.find(s=>s.id===b.to));
    if(!end||dist(p,end)>.46){pathTo(a,p,end);return}
  }
  p.dx=b.x-p.x;p.dy=b.y-p.y;
  const farming=b.phase==='seed'||b.phase==='cut';
  if(farming){p.dx=.5;p.dy=1}
  p.action=({seed:'farm',cut:'harvest',haul:'carry',tend:'farm'})[b.phase]||'build';
  const row=farming?Math.floor(3*b.time/b.max):0;
  b.time+=dt;
  if(b.time<b.max){
   if(farming&&row!==Math.floor(3*b.time/b.max)){
    pathTo(a,p,door(a,b));p.action='walk'
   }
   return
  }
  const step=b.phase;b.worker=0;p.job=0;p.action='idle';p.delay=.4;
  if(step==='build')complete(a,b);
  else if(step==='seed')phase(b,'grow',[12,15,10][b.crop]*works.water(a,b)*life.growth(a,b)*almanac.growth()*insim.grow(b.crop));
  else if(step==='haul')deliver(a,b,p);
  else{
    phase(b,'haul');b.priority=false;
    // Keep the lifted bundle with this worker, including when a closer store just finished.
    const bin=has(a,'store').sort((x,y)=>dist(x,b)-dist(y,b))[0];
    b.to=bin?.id||0;pathTo(a,p,door(a,bin));b.worker=p.id;p.job=b.id;p.action='carry'
  }
 }
 function simulate(a,dt){
  for(const b of a.sites){
   if(!b.worker&&b.phase!=='done')b.waiting=Math.min(100,b.waiting+dt);
   if(!b.paused&&b.phase==='wait'&&(b.k!=='forge'||b.queue>0)&&D.enough(b))
     phase(b,'craft',b.k==='forge'?(b.lv===2?4.4:7.6)*streets.profile(a,b).work:5);
   if(b.phase==='rest'&&b.next!==undefined){b.crop=b.next;delete b.next}
   if((b.phase==='grow'||b.phase==='rest')&&(b.time+=dt)>=b.max){
    if(b.phase==='grow')phase(b,'cut',3.7);
    else if(b.k==='wood')phase(b,'saw',6);
    else if(b.k==='mine')phase(b,'mining',7.5);
    else if(b.k==='field')phase(b,'seed',3.6);
    else if(life.herd[b.k])phase(b,'tend',life.herd[b.k].tend);
    else phase(b,'wait')
   }
  }
  for(const p of a.workers)if(p.prefer)work(a,p,dt);
  for(const p of a.workers)if(!p.prefer)work(a,p,dt);
  biz.tick(a,dt)
 }
 function tick(dt){
  if(widen)opened();if(stale){stale=false;if(v)reroute()}
  if(editing&&ride===0){if((refresh-=dt)<=0){refresh=.2;paint()}return}
  if(!v)for(const p of people)work(null,p,dt);
  elapsed+=dt;
  for(const r of almanac.tick(dt))reviewed(r);
  hawker(peddler.tick(v&&D.held(v.id)?v:null));if(v)hawkTick(dt);else hawk=null;
  campaign.tick(dt);
  armory.duty(dt);
  if(state.realm?.lands)relief();
  for(const a of Object.values(state.villages||{})){
    if(!D.held(a.id))continue;
    if(a===v){simulate(a,dt);life.tick(a,dt)}
    else if(elapsed>=.2&&a.sites.length)simulate(a,elapsed);
    due(a)
  }
  if(elapsed>=.2)elapsed=0;
  // The term closes after this step's 포폄 and towns, so the 어사 reads the same state the step left.
  if(state.realm?.lands){term.tick(editing&&!!card);studied(insim.tick())}
  if(editing&&(refresh-=dt)<=0){refresh=.15;paint()}
 }
 // 읍성 reached in the town on screen: rebuild the scene on the wide board, as on re-entering. An open desk
 // reopens as it was: the tab, the building in hand or being moved, the selection, the person followed.
 function opened(){
  const a=state.villages[widen],s='읍성이 되어 성벽 밖 땅이 열렸습니다.';widen='';
  if(a!==v){if(a)away(a,places[a.id][0]+' · '+s);return}
  const desk=editing&&{view,categoryIndex,chart,planning,relocate,selected,subject,watch,chased,following,frontage,grain,ride,mag,zoom:fit(1)*mag,panX,panY};
  widenTown();reroute();
  if(desk){
   show();if(desk.view!=='inn')switchTab(desk.view);
   ({categoryIndex,chart,planning,relocate,selected,subject,watch,chased,following,frontage,grain,ride}=desk);
   // Seen whole, the desk now shows the whole wide board; zoomed in, it keeps the scale and the centre within the new limits.
   if(desk.mag>1){mag=Math.min(desk.zoom/fit(),2.6*span());shiftCamera(desk.panX,desk.panY)}
   aim=mag;paint()
  }
  announce(v,s);sfx.play('rankup');flash(hero,ranks[tier(v)],'#ffff9b');if(!editing)queueNotice(s,'new')
 }
 // Placement is a transaction: validate the full footprint before touching inventory or routes. bare: the ground
 // alone, without the hero standing there or the price (room counts sites with it).
 function issue(s,bare){
   if(!s||!types[s.k])return '건물을 골라 주세요.';
   const lock=!(gift||relocate?.pavilion)&&D.lock(v,s.k);if(lock)return lock;
   if(tiles(s?.k))return roadProblem(s);
   if(s?.k==='board'&&v.sites.some(b=>b!==relocate&&b.k==='board'))return '이 고을에는 장터 게시판이 이미 있습니다.';
   const rule=life.issue(v,s,relocate);if(rule)return rule;
   const r=biz.radius(s);
   if([s.x,s.y].some(c=>Math.abs(c)>townReach(v.id)-r))return '고을 경계를 넘습니다 · 초록색 터 안에 놓으세요.';
   if([s.x,s.y].some(c=>Math.abs(c)<1+r))return '큰길과 겹칩니다 · 초록색 터 안에 놓으세요.';
   const why=D.landIssue(v,s,r);if(why)return why;
   if(Object.keys(v.trade.roads).some(tile=>{const [x,y]=tile.split(',').map(Number);return insideSite({x,y},s)}))return '먼저 돌길을 걷어내세요.';
   if(Object.keys(life.canals(v)).some(tile=>{const [x,y]=tile.split(',').map(Number);return insideSite({x,y},s)}))return '먼저 물길을 걷어내세요.';
   if(life.grove(v).some(g=>insideSite(g,s)))return '먼저 나무를 캐내세요.';
   if(v.sites.some(b=>b!==relocate&&insideSite(b,s,biz.radius(b)+r)))return '다른 건물과 겹칩니다.';
   if(!bare&&insideSite(hero,s,r-.15))return '주인공이 서 있는 자리입니다.';
   if(portals.some(q=>insideSite(q,s,r+.2))||barriers.some(r=>inside(s.x,s.y,r,biz.radius(s)+.02)))return '길이나 나무와 겹칩니다.';
   if(s.k!=='field'&&life.grove(v).length&&!reachable(door(v,s)))return '나무에 막혀 입구로 갈 길이 없습니다.';
   if(!bare&&!relocate&&!gift&&!canPay(cost(s.k)))return '소지금 또는 목재가 부족합니다.';
   return ''
 }
 // The 4×4 sites a parcel opens as the board stands: spots only that parcel reaches, scanned from the outer edge in so
 // all four directions match and the free starting plot is left alone, taken one after another without sealing a door.
 function room(bit){
   const d=D.deed(v.id),lot=D.deedsOf(v.id)[bit];if(!d||!lot)return [];
   const [i,j]=lot,had=d.land,e=townReach(v.id),n0=v.sites.length,trees=life.grove(v).length,laid=[];
   d.land|=1<<bit;
   try{
     if(trees)lanes.reset(v);
     const live=trees?v.sites.filter(b=>b.k!=='field'&&reachable(door(v,b))):[];
     for(let w=e;w>=1;w--)for(let u=e;u>=1;u--){
       const s={ty:'site',k:'home',x:i*u,y:j*w,lv:1,phase:'done'};
       if(D.outer(s,2,v.id)===1<<bit&&!issue(s,true)){
         v.sites.push(s);
         if(trees){lanes.reset(v);if(!reachable(door(v,s))||!live.every(b=>reachable(door(v,b)))){v.sites.pop();lanes.reset(v);continue}live.push(s)}
         laid.push({k:'home',x:s.x,y:s.y})
       }
     }
   }finally{v.sites.length=n0;if(trees)lanes.reset(v);d.land=had}
   return laid
 }
 const roomLine=bit=>{const n=room(bit).length;return n?'큰 건물(4×4)을 '+n+'동 더 놓을 수 있습니다.':'길·나무·건물에 막혀 큰 건물(4×4)을 놓을 자리가 없습니다.'};
 function reroute(){
   lanes.reset(v);
   for(const p of people){
    if(!walkable(v,p.x,p.y)){
     // A resident on newly fenced land steps to its edge.
     const edge=v.sites.find(b=>b.k!=='field'&&insideSite(p,b,biz.radius(b)-.36));
     const pt=edge&&door(v,edge);if(pt){p.x=pt.x;p.y=pt.y}
    }
    if(p.freight)continue;
    if(p.civic&&v.works){pathTo(v,p,works.end(v,v.works));continue}
    const b=v.sites.find(s=>s.id===p.job);
    if(!b){p.path=[];p.action='idle';p.job=0;p.pickup=false;p.delay=0;continue}
    const dest=b.phase==='haul'&&!p.pickup?v.sites.find(s=>s.id===b.to):b;
    if(!dest)b.to=0;
    pathTo(v,p,door(v,dest));if(p.path.length)p.action=b.phase==='haul'&&!p.pickup?'carry':'walk'
   }
   biz.reroute(v);reveal(v);lookOver()
 }
 // 길 끊김 (건-26): the shops whose door cannot be reached from the crossroads. Worked out when the town's paths
 // change (arrival, reroute), never every frame.
 function lookOver(){cut=new Set(v?v.sites.filter(b=>biz.shop(b)&&!reachable(door(v,b))).map(b=>b.id):[])}
 function cancel(){
   compare=null;stopFollow();panStart=null;frontage=0;
   watch=null;assign=false;gift=false;planning='';selected=subject=hover=relocate=chased=null;confirmId=0;until=0;heldAt='';signature=''
 }
 function place(s){
   let error=issue(s);if(error){say(error);sfx.play('fail');paint();return}
   const moving=relocate;let b=moving;
   if(b){b.x=s.x;b.y=s.y;delete b.oldBank}
   else{
    const payment=gift?[0,0]:cost(s.k);fee(payment);
    b={ty:'site',label:gift?'정자':types[s.k][0],k:s.k,id:v.next++,x:s.x,y:s.y,lv:1,crop:grain,worker:0,waiting:0,cycles:0,paid:false,sales:0,payment};
    if(b.k==='forge'){b.order='spear';b.queue=0}
    if(gift){b.pavilion=1;state.realm.heir.pavilionUsed=1}
    phase(b,'build',biz.small(b)?2.6:s.k==='field'?3.9:6);biz.init(b);v.sites.push(b)
   }
   if(biz.shop(b))b.face=frontage;
   reroute();cancel();selected=b;
   say(jobName(b)+(moving?' 이전 완료':' 공사를 시작합니다.'));sfx.play('build');paint();save()
 }
 function edit(op){
   const b=selected;if(!b)return;
   if(op==='move'){cancel();planning=b.k;relocate=b;frontage=b.face||0;return}
   if(op==='remove'){
     if(confirmId!==b.id){confirmId=b.id;say(b.pavilion?'철거를 한 번 더 누르면 정자를 헙니다. 돌려받는 것이 없고, 이번 판에는 다시 지을 수 없습니다.':'철거를 한 번 더 누르면 건설 비용의 절반을 돌려받습니다.'+(b.rank>1||b.uses>0?' 숙련 '+b.rank+'단(이용 '+b.uses+'회)은 사라집니다.':''));return}
     if(b.k==='home'&&v.trade.residents.some(r=>r.house===b.id)){say('정착한 주민의 집입니다. 이전으로 집터를 바꿀 수 있어요.');return}
     biz.recall(v,b);
     D.refund(b);
     state.money+=Math.floor(b.payment[0]/2);give('timber',Math.floor(b.payment[1]/2));gazette.spend(v,'build',-Math.floor(b.payment[0]/2));
     if(b.phase!=='build')v.score=Math.max(0,v.score-3-(b.lv-1)*4);
     for(const p of people)if(p.prefer===b.id)p.prefer=0;
     life.removed(v,b);
     v.sites.splice(v.sites.indexOf(b),1);resizePopulation(v);reroute();cancel();say('터를 비웠습니다.');return
   }
   if(op==='upgrade'&&b.lv===1&&b.phase!=='build'&&upgradeLabel(b)){
    if(b.k==='home'&&tier(v)<2){say('기와마을이 되면 기와집으로 고칠 수 있습니다.');return}
    if(!canPay([180,2])){stockMessage();return}
    fee([180,2]);b.lv++;resizePopulation(v);merit(v,4);say('증축 완료　'+upgradeLabel(b));sfx.play('done')
   }
   if(op==='pause'&&b.phase!=='build'){b.paused=!b.paused;say(b.paused?'새 작업을 중지합니다.':'다시 운영합니다.');reveal(v)}
   if(op==='first'){b.priority=!b.priority;say(b.priority?'다음 일손을 먼저 배정합니다.':'일손을 고르게 배정합니다.')}
 }
 function chooseCrop(n){
   grain=n;
   if(!selected||selected.k!=='field')return;
   const b=selected;
   if(['build','rest','seed'].includes(b.phase)){b.crop=n;delete b.next}
   else{b.next=n;say('다음 파종부터 '+cropNames[n]+' 재배')}
 }
 // Entry from character selection always uses the single existing RPG save.
 function entryPoint(s){
   if(!s)return 'farm';
   if(s.realm?.battle)return s.realm.battle.from;
   const prior=id=>s.realm?.lands?s.realm.lands[id]&&!s.realm.lands[id].fallen:id==='farm'||s.villages?.[id]?.sites?.length||s.villages?.[id]?.works;
   return [s.place,s.lastTown,...towns].find(id=>towns.includes(id)&&prior(id))||'farm'
 }
 // Offer the next useful tool from the current state. Like keyboard shortcuts,
 // these suggestions never choose a plot, transfer stock or admit a family.
 function lesson(a){
   const m=a.trade,shops=a.sites.filter(biz.shop),shop=shops.find(biz.running)||shops[0];
   const farm=a.sites.find(s=>s.k==='field'),home=a.sites.find(s=>s.k==='home');
   if(ride===0)return ['일시 정지','준비가 끝나면 마을 시계를 다시 돌리세요.','계속','rate:1'];
   if(m.residents.length){
     const r=m.residents[0],p=a.workers.find(p=>p.settled===r.uid);
     if(p&&(a.firstSettlerSeen||p.prefer))return estate.founding(a);
     if(p)return ['정착 완료',r.name+'의 새 일터를 정해 주세요.','일손 보기','worker:'+p.id];
     const g=m.guests.find(g=>g.uid===r.uid);
     if(g)return ['이사하는 날',g.name+'이 새집에 도착하면 일손이 늘어요.','따라가기','stay:'+g.id]
   }
   if(!farm&&!shop)return ['첫 밭','큰길 옆 빈 터를 골라 보세요. 첫 밭은 무료입니다.','밭 고르기','plan:field'];
   if(!shop){
     if(total('timber')<2&&!a.sites.some(s=>s.k==='wood'))return ['목재 마련','시전을 짓는 데 목재 두 개가 듭니다.','목재소 고르기','plan:wood'];
     return ['시전 자리','V로 두 터를 비교하고 R로 입구를 돌립니다.','시전 고르기','plan:stall']
   }
   const ready=shops.filter(biz.running);
   if(!ready.length)return shop.phase==='build'?['가게 공사','백성이 가게를 짓고 있어요. 밭에서 판매분을 정해 보세요.',farm?'밭 보기':'밭 고르기',farm?'site:'+farm.id:'plan:field']:['가게 휴업','손님을 받으려면 가게에서 재개를 누르세요.','가게 보기','site:'+shop.id];
   const incoming=ready.find(b=>biz.incoming(a,b)),full=ready.find(b=>biz.count(b));
   if(m.requests.length){
     const available=a.sites.some(b=>biz.houseRoom(a,b)>0);
     return available?['새 이웃',m.requests[0].name+'의 이주 신청이 왔어요. 허락하면 집으로 갑니다.','신청 보기','view:people']:
      ['새 이웃','손님이 살 집이 필요해요. 집을 짓거나 증축하세요.',home?'집 보기':'초가집 고르기',home?'site:'+home.id:'plan:home']
   }
   if(!full){
     if(incoming)return ['운반 중','배달을 마치면 매대에 상품이 놓입니다.','매대 보기','site:'+incoming.id];
     if(!farm&&!(shop.k==='herbs'?total('medicinal_herb'):total('rice')))return ['다음 수확','빈 터에 밭을 놓고 작물을 선택하세요.','밭 고르기','plan:field'];
     return ['입고 준비',shop.k==='herbs'?'약초를 출고하거나 약초밭의 판매분을 정하세요.':'쌀 옆의 ×5를 누르거나 밭의 수확을 기다리세요.','출고하러 가기','site:'+shop.id]
   }
   if(m.hold&&m.time>=m.until)return ['개장 준비',biz.short[full.k]+'에 상품 '+biz.count(full)+'개가 진열됐어요. 손님을 맞아 보세요.','개장','hold'];
   const guest=m.guests.find(g=>g.target);
   if(!m.total.orders&&guest)return ['첫 손님',guest.name+'의 주문과 결제를 따라가 보세요.','따라가기','stay:'+guest.id];
   if(m.total.likes&&!home)return ['단골 맞이','두 번 만족한 손님이 살 수 있게 초가집을 지어 보세요.','초가집 고르기','plan:home'];
   if(m.regulars.length)return ['입소문','다시 찾아올 손님과 산 물건이 단골 수첩에 남아요.','수첩 보기','diary'];
   return ['장터 살피기','L로 장부에서 손님의 발길과 이탈 이유를 살펴보세요.','장부 열기','view:book']
 }
 function coach(){
   const el=$('vcoach');
   el.hidden=!v.intro||view!=='build'||!!(planning||subject||watch||panStart);
   if(el.hidden)return;
   if(v.intro===2){swap('vcoach',btn('guide',v.firstSettlerSeen?'성장 안내　＋':'첫 장날 안내　＋'));return}
   const [label,body,action,which]=lesson(v);
   swap('vcoach','<b>'+label+'</b><span>'+body+'</span>'+btn('learn:'+which.replace(':','/'),action,'picked')+btn('guide','접기'))
 }
 function manage(id){
   if(!towns.includes(id)||!state)return;
   if(state.realm.battle)id=state.realm.battle.from;
   if(editing)exit();
   if(!D.deed(id)){
     const base=D.baseOf(id)||entryPoint(state);
     if(zone!==base)travel(base);
     show({ty:'military',to:id});return
   }
   if(zone!==id)travel(id);
   show()
 }
 function show(obj){
   if(!state)return;if(editing){exit();return}
   if(panel)closeUI();
   if(state.realm?.battle&&v?.id!==state.realm.battle.from)travel(state.realm.battle.from);
   if(!v)travel(entryPoint(state));
   if(!D.deed(v.id)){manage(v.id);return}
   if(!D.held(v.id))obj={ty:'military',to:v.id};
   state.lastTown=v.id;
   if(obj?.ty==='opening'&&!v.trade.residents.length){
     if(!v.sites.length&&!v.trade.wave&&v.intro==null)v.trade.hold=true;
     v.intro??=1
   }
   keys.clear();route=[];target=null;going=false;resetStride();clearNotices();
   cancel();ride=1;view='build';chart='report';heat=false;editing=true;mag=1;panX=panY=0;grain=0;refresh=0;
   categoryIndex=0;landAim=-1;
   if(obj?.ty==='civic')view='growth';
   else if(obj?.ty==='military')view='military';
   else if(obj?.ty==='visitor'){watch=obj;view='people'}
   else if(obj?.ty==='peddler')view='hintshop';
   else if(obj?.ty==='site'){selected=obj;categoryIndex=tabOf(obj.k)}
   else if(obj?.ty==='person'&&people.includes(obj))subject=obj;
   else if(obj?.ty==='local')chased=obj;
   if(['visitor','person','local'].includes(obj?.ty)&&lead())track();
   uiRoot.hidden=false;$('hud').style.visibility='hidden';
   uiRoot.innerHTML='<div id="ledger"></div><div id="vclock"></div><div id="vcoach" hidden></div><div id="vreview" hidden></div><aside id="planner"><div id="vhead"></div><div id="vtabs"></div><div id="plots"></div><div id="details"></div><div id="petition"></div><div id="vnav">'+(D.held(v.id)?btn('market','대상전 T'):'')+btn('map','팔도 지도 M')+btn('exit','돌아가기 K')+'</div></aside><div id="vfoot"><span id="vmsg"></span>'+btn('out','−')+btn('fit','전체')+btn('in','＋')+'</div>';
   paint();render();
   if(state.realm.battle||obj?.ty==='military'){stopFollow();warRoom.open(v,'march',obj?.to)}
 }
 function exit(){
   endDraw();ride=1;editing=false;uiRoot.hidden=true;$('hud').style.visibility='';cancel();keys.clear();world.style.cursor='default';updateHUD();save()
 }
 function key(e){
   act();if(warRoom.on){warRoom.key(e);return true}
   if(editing&&!D.held(v.id)&&!['KeyJ','KeyK','KeyM','Escape'].includes(e.code))return true;
   if(!editing&&e.code==='KeyJ'){
     if(!e.repeat){if(!v||!D.deed(v.id))travel(entryPoint(state));show({ty:'military'})}
     return true
   }
   if(editing&&e.code==='KeyJ'){if(!e.repeat){stopFollow();warRoom.open(v,'march')}return true}
   if(e.code==='KeyK'){if(!e.repeat)show();return true}
   if(!editing)return false;
   if(view!=='inn'&&['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code)){
     e.preventDefault();if(mag>1){
       following=false;const d=e.code.slice(-1);
       const n=e.code.startsWith('Arrow')?({ArrowUp:'W',ArrowDown:'S',ArrowLeft:'A',ArrowRight:'D'})[e.code]:d;
       shiftCamera(panX+43*((n==='A')-(n==='D')),panY+43*((n==='W')-(n==='S')))
     }return true
   }
   if(e.repeat)return true;
   if(e.code==='KeyF')follow();
   else if(e.code==='KeyV'&&biz.shop({k:planning}))pinSite();
   else if(e.code==='KeyR'&&view==='build'&&biz.shop(selected||{k:planning})){
     const q=selected||hover,at=q&&door(v,q);
     rotate(at?at.x>q.x?1:2:frontage===2?1:2);paint();if(selected)save()
   }
   // Esc closes what is open, one thing a press: the 포폄 card (its own 닫기), the inn, a plan or a choice, a tab. It
   // never leaves the town (K does). A window (임기 말 평가 …) is closed before this, in play.js.
   else if(e.code==='Escape'){
     const shut=!$('vreview').hidden&&$('vreview').querySelector('[data-v="review:close"]');
     if(shut)shut.click();
     else if(view==='inn'){change('outside');paint()}else if(planning||selected||subject||watch||following){cancel();paint()}else if(D.held(v.id)&&view!=='build'){switchTab('build');paint()}else{say('K로 마을을 나갑니다.');paint()}
   }
   else if(e.code==='KeyM'||e.code==='KeyT'||e.code==='KeyQ'){exit();ui(({KeyM:'atlas',KeyT:'shop',KeyQ:'tasks'})[e.code])}
   else if(e.code==='KeyL'){switchTab(view==='book'?'build':'book');paint()}
   else if(e.code==='Space'){e.preventDefault();ride=ride?0:1;paint()}
   else if(/^Digit[1-9]$/.test(e.code)){switchTab('build');plan(Object.keys(types)[+e.code.slice(-1)-1]);paint()}
   return true
 }
 const btn=(act,s,cls='')=>'<button data-v="'+act+'" class="'+cls+'">'+s+'</button>';
 function plan(k){
   if(k==='pavilion'){if(term.pavilion(v)){cancel();categoryIndex=tabOf('rest');planning='rest';gift=true}return}
   if(!types[k])return;
   const lock=D.lock(v,k);
   cancel();categoryIndex=tabOf(k);
   if(lock){say(lock);return}
   if(D.unlock[k])courtBox().tips['new:'+k]=1;
   planning=k
 }
 // A missing prerequisite in the march screen leads to a preview, never
 // an automatic purchase or a pre-placed building.
 function prepareMarch(need){
   if(!editing||!v||!D.held(v.id))return;
   if(need==='growth')switchTab('growth');
   else if(['barracks','council','shipyard'].includes(need)){
     switchTab('build');categoryIndex=1;
     const site=v.sites.find(s=>s.k===need);
     if(site)selected=site;else plan(need)
   }
   paint();render()
 }
 const estate=createEstateDesk(btn);
 const desk=createTownDesk(biz,btn);
 const inn=createTavern(art,biz,painter,btn);
 function switchTab(to){
   cancel();view=D.held(v.id)?to:'military';chart='report';landAim=-1;
   if($('details'))$('details').scrollTop=0
 }
 function change(op,value){
   const b=selected;
   if(op==='view')switchTab(value);
   else if(op==='cabinet'){
     if(!D.held(v.id)&&value!=='march')return true;
     stopFollow();warRoom.open(v,value)
   }
   else if(op==='plots'){switchTab('build');categoryIndex=+value||0}
   else if(op==='parcel'&&view==='growth'){
     const i=+value;
     if(D.deedsOf(v.id)[i]&&!(D.deed(v.id).land&(1<<i))){landAim=i;mag=1;shiftCamera(0,0);say(D.deedsOf(v.id)[i][2]+' 땅을 지도에 표시했습니다.')}
   }
   else if(op==='buyland'&&view==='growth'&&+value===landAim&&landAim>=0){
     const price=D.cost(v),e=D.buy(v,landAim);
     if(e)say(e);
     else{
       gazette.spend(v,'land',price);
       const area=D.deedsOf(v.id)[landAim][2],more=roomLine(landAim);landAim=-1;
       merit(v,4);announce(v,area+' 매입 · '+more);sound(731)
     }
   }
   else if(op==='term')term.replay();
   else if(op==='promote'&&!promote(v)){say(D.held(v.id)?D.required(v)+' 조건을 먼저 채우세요.':'함락된 고을은 승급을 신청할 수 없습니다.');sfx.play('fail')}
   else if(op==='study'&&view==='study')say(insim.start(value));
   else if(op==='book'&&view==='study')say(insim.buy(value));
   else if(op==='rush'&&view==='study'){const r=insim.rush();if(typeof r==='string')say(r);else studied([r])}
   else if(op==='hint'&&view==='hintshop'){const [id,n]=value.split('.');say(peddler.buy(v,id,+n))}
   else if(op==='review'){card=value==='open'&&state.realm.reviews?.length?{r:state.realm.reviews.at(-1)}:null;if(!card)term.tick(false)}
   else if(op==='levy'){
     const amount=D.collect(v.id);
     say(amount?'고을 금고에서 '+amount+'전을 받았습니다.':'최대 40전은 방비를 위해 금고에 둡니다.')
   }
   else if(op==='forge'&&b?.k==='forge'&&b.phase!=='build'&&D.recipes[value]){
     if(b.queue>0&&b.order!==value)say('먼저 대기 주문을 취소하세요.');
     else if(b.queue>=9)say('주문을 아홉 건까지 걸 수 있습니다.');
     else{
       if(!b.paid&&b.order!==value)phase(b,'wait');
       b.order=value;b.queue++;b.paused=false;
       say(goods[value]+' 주문 · 남은 재료를 자동으로 확인합니다.')
     }
   }else if(op==='supplydesk'&&b?.k==='forge'&&b.queue){
     const need=D.materials(b)[value]*b.queue-total(value);
     if(need>0)requisition(value,need)
   }
   else if(op==='clearwork'&&b?.k==='forge'){
     b.queue=0;if(!b.paid&&b.phase==='craft')phase(b,'wait');
     say('대기 주문만 취소했습니다.')
   }
   else if(op==='worksite'&&view==='growth')works.start(v,+value);
   else if(op==='viewwork'&&view==='growth'&&v.works){
     const p=v.works;mag=2.15;
     shiftCamera(-(p.x-p.y)*48*fit()*mag,-((p.x+p.y)*24-75)*fit()*mag);
     until=0
   }
   else if(op==='follow')follow();
   else if(op==='followinside'&&watch&&inn.content(biz.site(v,watch.target)||{})){
     stopFollow();selected=biz.site(v,watch.target);view='inn';heat=false
   }
   else if(op==='inside'&&b&&inn.content(b)){stopFollow();view='inn';watch=null;heat=false}
   else if(op==='outside'&&view==='inn'){view='build';watch=null;categoryIndex=tabOf(b.k)}
   else if(op==='table'&&view==='inn'){watch=v.trade.guests.find(g=>g.id===+value&&inn.inside(g,b))||null}
   else if(op==='rate'){ride=+value}
   else if(op==='hold'){
    const m=v.trade;m.hold=!m.hold;
    say(m.hold?(m.wave&&m.time<m.until?'이번 장까지 손님을 받고 다음 장은 기다립니다.':'준비 중입니다. 진열을 마친 뒤 개장하세요.'):m.time<m.until?'다음 장부터 손님을 받습니다.':'진열된 매대에서 손님을 받습니다.')
   }
   else if(op==='heat'){heat=!heat;until=0}
   else if(op==='face'&&view==='build')rotate(+value);
   else if(op==='tab'){chart=value;$('details').scrollTop=0;firstTip(value)}
   else if(op==='invite'&&b?.k==='board'&&b.phase==='done'){
    b.invite=+value;say(b.invite>=0?'다음 장부터 '+biz.roles[b.invite]+' 두 명을 더 초대합니다.':'다음 장부터 초청을 쉽니다.')
   }
   else if(op==='settle'){
     if(biz.accept(v,+value,b?.k==='home'?b:null)){
       labor.prepare(v.trade.residents.at(-1).kind);
       say('이주를 허락했습니다. 집에 도착하면 백성으로 합류합니다.')
     }
     else say('빈집이 필요합니다. 초가집을 짓거나 기와집으로 증축하세요.')
   }else if(op==='defer'){biz.dismiss(v,+value);say('단골이 다음 기회에 다시 오기로 했습니다.')}
   else if(op==='track'){
     const guest=v.trade.guests.find(g=>g.id===+value);
     if(guest){switchTab('people');watch=guest}
   }else if(op==='worker'){
     switchTab('build');subject=people.find(p=>p.id===+value);
     if(subject?.settled)v.firstSettlerSeen=true
   }else if(op==='manumit'){say(life.manumit(v,+value))
   }else if(op==='deliver'&&(b?.k==='field'||b?.k==='workshop'||life.herd[b?.k])){
     const outlet=biz.site(v,+value);
     if(value!=='0'&&!biz.shop(outlet))return true;
     b.routeTo=outlet?.id||0;
     say(outlet?jobName(outlet)+' '+outlet.id+'호만 받습니다. 남은 물량은 소지품에 보관합니다.':'빈 매대가 있는 가게를 자동으로 찾습니다.')
   }else if(op==='share'&&b?.k==='workshop'){
     b.share=+value;say(b.share?'목함을 시전으로 보냅니다.':'목함을 소지품에 보관합니다.')
   }else if(op==='share'&&(b?.k==='field'||life.herd[b?.k])){
     b.share=+value;say(['전량 소지품으로 받습니다.','가게로 두세 개씩 보냅니다.','한 개를 남기고 남은 수확물을 가게로 보냅니다.'][b.share])
   }else if(op==='rankup'&&biz.ranked(b)){
     if(biz.rankReady(b)){b.rank++;say(jobName(b)+' 숙련 '+b.rank+'단 · 보너스 점 +2');sound(1047)}
   }else if(op==='perk'&&biz.ranked(b)&&['craft','name','store'].includes(value)){
     const name={craft:'솜씨',name:'이름값',store:'곳간'}[value];
     if(value==='store'&&!biz.shop(b))say(jobName(b)+'에는 진열할 곳간이 없어 점을 줄 수 없습니다.');
     else if(biz.spare(b)<1)say('남은 보너스 점이 없습니다. 숙련을 올리면 2점이 생깁니다.');
     else if(b.perks[value]>=4)say(name+'에는 4점까지 줄 수 있습니다.');
     else{b.perks[value]++;say(name+' '+b.perks[value]+'점 · 남은 점 '+biz.spare(b))}
   }else if(biz.shop(b)){
     if(op==='price'){b.priceStep=+value;say('새로 주문하는 손님부터 적용합니다.')}
     else if(op==='intake'){
       b.manual=!b.manual;say(b.manual?'직접 출고한 물건만 받습니다.':'밭에서 다음에 거둘 작물도 받습니다.')
     }else if(op==='hands'&&b.lv===2){
       b.hands=b.hands===1?2:1;say('지금 주문을 마치면 점원 '+b.hands+'명으로 운영합니다.')
     }else if(op==='restock'&&!b.manual){
       b.restock=b.restock===false;
       say(b.restock?'품목마다 진열이 2개 밑으로 줄면 일꾼이 곳간에서 5개까지 날라 옵니다.':'곳간에서 채우지 않습니다. 출고로 직접 보내세요.')
     }else if(op==='supply'||op==='bulk'){
       const bin=has(v,'store').sort((p,q)=>dist(p,b)-dist(q,b))[0],want=op==='bulk'?5:1;
       const shelf=biz.count(b),road=biz.incoming(v,b),room=biz.space(v,b),stock=total(value);
       const n=biz.supply(v,b,value,want,bin?.id,true);
       // ×5 sends what fits. Fewer comes with its reason in the same line: the 곳간 ran short, or the shelf's places are
       // taken, counting what porters are already carrying there.
       const why=!n||n>=want?'':stock<=room?' · 곳간에 남은 '+goods[value]+' '+stock+'개뿐입니다':
         ' · 진열 칸이 모자랍니다('+biz.capacity(b)+'칸 중 '+[shelf?'진열 '+shelf:'',road?'운반 '+road:''].filter(Boolean).join('·')+')';
       say(n?goods[value]+' '+n+'개를 배달합니다'+why+'.':b.paused?'운영을 먼저 재개하세요.':stock?'진열 공간이 부족합니다.':'소지품에 '+goods[value]+'이(가) 없습니다.')
     }else if(op==='take'){
       const n=biz.withdraw(v,b,value);say(n?goods[value]+' '+n+'개 회수':'예약되지 않은 재고가 없습니다.')
     }else return false
   }else return false;
   return true
 }
 // 돌길, 물길 and trees share one tile tool. A tile holds only one of them.
 const layer=k=>k==='canal'?life.canals(v):life.groves[k]?life.trees(v):v.trade.roads;
 function roadProblem(s,k=s?.k||planning){
   const canal=k==='canal',tree=!!life.groves[k],laid=s&&!!layer(k)[keyAt(s.x,s.y)];
   if(!s||Math.max(Math.abs(s.x),Math.abs(s.y))>townReach(v.id))return tree?'고을 안에 나무를 심으세요.':canal?'고을 안에 물길을 내세요.':'고을 안에 길을 내세요.';
   const why=D.landIssue(v,s,.5);if(why&&!laid)return why;
   if(Math.min(Math.abs(s.x),Math.abs(s.y))<1)return tree?'큰길에는 나무를 심을 수 없습니다.':canal?'큰길은 물길로 막을 수 없습니다.':'이미 큰길이 있습니다.';
   if(!laid){
     const other=['road','canal','pine'].find(o=>layer(o)!==layer(k)&&layer(o)[keyAt(s.x,s.y)]);
     if(other)return ({road:'돌길을',canal:'물길을',pine:'나무를'})[other]+' 먼저 걷어내세요.'
   }
   if(v.sites.some(b=>insideSite(b,s,biz.radius(b)))||!laid&&!walkable(v,s.x,s.y))return '건물과 지형을 피하세요.';
   if(tree&&!laid){
     const at=q=>q&&Math.round(q.x)===s.x&&Math.round(q.y)===s.y;
     if(v.sites.some(b=>at(door(v,b))))return '건물 입구는 비워 두세요.';
     if(at(hero)||people.some(at)||v.trade.guests.some(at))return '사람이 서 있는 자리입니다.'
   }
   if(!laid&&!canPay(cost(k)))return cost(k)[0]+'전이 필요합니다.';
   return ''
 }
 function pave(s){
   if(!dragRoad)return;
   const key=keyAt(s.x,s.y),k=dragRoad.kind,map=layer(k);
   if(dragRoad.seen.has(key))return;dragRoad.seen.add(key);
   const error=roadProblem(s,k);if(error){say(error);return}
   if(dragRoad.erase){
     if(!map[key])return;
     if(life.groves[map[key]])state.money+=Math.floor(types[map[key]][2]/2);
     delete map[key]
   }else{
     if(map[key])return;
     if(life.groves[k]&&seals(s,k)){say('그 자리에 나무를 심으면 건물 입구로 가는 길이 막힙니다.');return}
     fee(cost(k));map[key]=life.groves[k]?k:1
   }
   dragRoad.changed=true;until=0
 }
 function endDraw(){
   if(panStart){panStart=null;world.style.cursor='pointer'}
   if(dragRoad?.changed){reroute();paint();save()}
   dragRoad=null
 }
 window.addEventListener('pointerup',endDraw);
 window.addEventListener('blur',endDraw);
 let compare=null,following=false,panStart=null,frontage=0,chased=null,aim=1,glide=0;
 // The one followed: a guest (watch), a worker (subject) or a villager such as the 사또 (chased).
 const lead=()=>watch||subject||chased;
 const canSurvey=()=>biz.shop(hover)&&planning&&!issue(hover);
 const surveyAt=b=>biz.survey(v,b,b===hover?relocate:null);
 function rotate(dir){
   if(!biz.shop(selected||{k:planning})||![0,1,2].includes(dir))return;
   if(selected){
     selected.face=dir;reroute();
     say(dir?'가게 입구와 손님이 줄 서는 방향을 바꿨습니다.':'돌길이 닿는 쪽으로 문을 냅니다.')
   }else{
     frontage=dir;if(hover)hover.face=dir;
     until=0
   }
 }
 function setFront(current){
   return '<div class="choice doorSide"><span>입구　R</span>'+
     ['자동','↙ 왼쪽','↘ 오른쪽'].map((s,i)=>btn('face:'+i,s,current===i?'picked':'')).join('')+'</div>'
 }
 function pinSite(){
   if(!canSurvey()){say('건물을 놓을 수 있는 곳에 마우스를 올리세요.');return}
   const score=surveyAt(hover);
   compare=compare?.x===hover.x&&compare?.y===hover.y&&compare?.face===hover.face?null:{...hover,...score};until=0;paint()
 }
 function stopFollow(){
   if(following){following=false;mag=1;panX=panY=0}
 }
 // 사람 따라가기 (건-26): the camera glides in to the person (camera()) and keeps them in the middle. Esc, a click
 // elsewhere, a tab, a window or the war room, or the person leaving lets go; from one person to the next it glides on.
 function track(from){
   if(from){mag=from.mag;panX=from.panX;panY=from.panY}
   following=true;aim=Math.max(mag,Math.min(2.55*span(),1.32/fit()));glide=t;hover=null;until=0
 }
 function follow(){
   if(view==='inn'||!lead())return;
   if(following){stopFollow();until=0}else track();
   paint()
 }
 const followBtn=()=>btn('follow',following?'따라가기 해제　F':'따라가기　F','wide'+(following?' picked':''));
 function showSurvey(b){
   const s=surveyAt(b);
   const amount=s.count+'명 / 8명',duration=s.average===null?'길 없음':'평균 '+s.average.toFixed(1)+'초 더 걸림';
   // V is offered on the line under the board (vmsg); here only the site it remembered.
   const line=!selected&&compare?'<div>기억한 터 <b>'+compare.count+'명</b>　'+(compare.average===null?'막힘':compare.average.toFixed(1)+'초')+'　<span>V로 변경</span></div>':'';
   // What the figures measure rides on them (a pointer over the box), so a long preview keeps its place.
   return '<div class="access" data-tip="기본 손님 여덟 명의 우회 시간만 비교합니다. 실제 구매는 재고·가격·줄 길이에 따라 다릅니다."><div>들를 수 있는 손님　<b>'+amount+'</b></div><div>'+duration+(s.via?' · 돌길 '+s.via+'명':'')+'</div>'+line+'</div>'
 }
 function trailLine(path,color,heavy=false){
   if(path.length<2)return;
   ctx.save();ctx.lineCap=ctx.lineJoin='round';ctx.beginPath();
   for(const p of path)ctx.lineTo(sx(p.x,p.y),sy(p.x,p.y)-3);
   ctx.strokeStyle='#0c262bd6';ctx.lineWidth=(heavy?5.7:3.5)/zoom;ctx.stroke();
   ctx.strokeStyle=color;ctx.lineWidth=(heavy?2.9:1.85)/zoom;
   ctx.setLineDash([6/zoom,7/zoom]);ctx.lineDashOffset=-(v.trade.time*17%13)/zoom;ctx.stroke();
   ctx.restore()
 }
 function originTags(){
   if(!canSurvey()||view==='inn')return;
   const s=surveyAt(hover);
   for(let k=0;k<4;k++){
     const group=s.paths.filter(p=>p.from.gate===k);
     if(!group.length)continue;
     const passed=group.filter(p=>p.good).length;
     const [a,b]=townLand.gate(v.id,k);
     const x=sx(a*.916,b*.916),y=sy(a*.916,b*.916)-33;
     const name=markets[v.id][k]+'　'+passed+'/'+group.length;
     ctx.save();ctx.font='bold 13px "Malgun Gothic"';
     const w=ctx.measureText(name).width+22;
     if(!painter.covered(x,y,w,24,zoom)){
       ctx.translate(x,y);ctx.scale(1/zoom,1/zoom);
       ctx.fillStyle=passed?'#153d40f2':'#542f26f0';ctx.strokeStyle=passed?'#b0fae0':'#ffd2a4';ctx.lineWidth=1.25;
       ctx.beginPath();ctx.roundRect(-w/2,-13,w,24,4);ctx.fill();ctx.stroke();text(ctx,name,0,3,'#fff3d9',13,'',0)
     }
     ctx.restore()
   }
 }
 function trail(){
   const m=v.trade;let traffic=m.history.length?m.traffic:m.period.walks;
   for(const key of Object.keys(m.roads)){
     const [a,b]=key.split(',').map(Number),x=sx(a,b),y=sy(a,b);
     if(art.road)sprite(art.road,x,y,101,.5);else{
       diamond(x,y,.51,'#65553d','#513d23');diamond(x,y-2,.475,'#ab9a72','#d8c9a9');
       for(const i of [-.25,.25])for(const j of [-.25,.25])diamond(x+48*(i-j),y+24*(i+j)-2,.228,'#d8c9ac','#b9a486',1)
     }
   }
   if(!editing)return;
   const focus=watch||subject;
   if(focus?.path?.length)trailLine([focus,...focus.path],'#fff6ad',true);
   if(heat){
     if(!Object.keys(traffic).length)traffic=biz.survey(v).traffic;
     const top=Math.max(1,...Object.values(traffic));
     for(const [tile,n] of Object.entries(traffic)){
       const [a,b]=tile.split(',').map(Number),x=sx(a,b),y=sy(a,b);
       diamond(x,y,.5,'rgba(255,'+Math.round(212-n/top*137)+',10,'+(.13+n/top*.6)+')','#ffbe5757',1)
     }
   }
   if(selected&&!planning){
     const target=biz.site(v,selected.routeTo);
     const box=has(v,'store').sort((p,q)=>dist(p,selected)-dist(q,selected))[0];
     if(target&&selected.share){
        const from=door(v,selected),bin=door(v,box),to=door(v,target);
        if(from&&bin&&to){
         trailLine([from,...(pathFor(v,from,bin)||[])],'#fff1a2',true);
         trailLine([bin,...(pathFor(v,bin,to)||[])],'#69f3e8',true);
         diamond(sx(to.x,to.y),sy(to.x,to.y),.43,'#45ffbe88','#faffd1',3)
        }
     }
   }
   if(compare){
     const x=sx(compare.x,compare.y),y=sy(compare.x,compare.y);
     diamond(x,y,1.954,'#22627831','#19404f',6);diamond(x,y,1.95,null,'#95f6ff',3)
   }
   if(canSurvey()||heat&&biz.shop(selected)){
     const chart=surveyAt(selected||hover);
     for(let k=0;k<4;k++){
       const line=chart.paths.find(q=>q.from.gate===k&&q.good);
       if(line)trailLine(line.points,'#8dfbeb')
     }
   }
   if(editing&&(selected||planning&&hover)){
     const b=selected||hover;
     if(biz.shop(b)){
       const doorPt=b===hover&&canSurvey()?surveyAt(b).front:door(v,b);
       if(doorPt)diamond(sx(doorPt.x,doorPt.y),sy(doorPt.x,doorPt.y),.48,'#ffc542cd','#fff6b9',3);
       if(selected)for(const other of v.sites){
         if(!biz.running(other)||!biz.affinity(v,b).includes(other.k)||dist(b,other)>6.1)continue;
         diamond(sx(other.x,other.y),sy(other.x,other.y),1.96,'#ffe2184a','#ffe184',4)
       }
     }
   }
 }
 // The shelf after 증축 comes from market.js capacity(), so 곳간 points show in the count.
 const upgradeLabel=b=>({home:'기와집 · 주민 +1',field:'수확량 +1',wood:'목재 +1',stall:'매대 '+biz.capacity({...b,lv:2})+'칸 · 점원 +1',inn:'좌석 증축 · 일손 +1',herbs:'약탕기와 일손 +1',workshop:'목함 +1',mine:'석탄 +1 · 철광석 추가',forge:'제작 시간 단축',salon:'빠른 상차림 · 풍류 +12',barracks:'훈련 비용 20% 절감',
  coop:'닭장 확장 · 달걀 +1',pigsty:'우리 확장 · 고기 +1',byre:'외양간 확장 · 고기 +1',fishmonger:'어창 증축 · 생선 +3',butcher:'매대 '+biz.capacity({...b,lv:2})+'칸 · 점원 +1',gaekju:'객방 증축 · 숙박 +1',school:'글방 증축 · 유생 +1'})[b.k];
 const progress=b=>b.max?Math.round(100*b.time/b.max):0;
 function status(b){
   if(b.paused&&!b.worker&&b.phase!=='grow')return '운영 중지';
   if(b.k==='forge'&&b.phase==='wait')return b.queue?'재료 대기':'주문 대기';
   if(b.k==='forge'&&b.phase==='craft')return '제작 '+progress(b)+'%';
   if(['barracks','council','shipyard'].includes(b.k)&&b.phase==='done')return '운영 중';
   if(b.phase==='wait')return '가죽 · 목재 대기';
   const civic=b.phase==='done'&&life.status(v,b);if(civic)return civic;
   if(b.phase==='done'&&biz.small(b))return b.k==='rest'?b.sittings?'이용 '+b.sittings+'회':'쉬는 자리':b.k==='board'?b.invite>=0?biz.roles[b.invite]+' 초대':'방 붙이기':'꽃이 핀 자리';
   if(b.phase==='done')return b.k==='home'?'주민 '+(1+b.lv)+'명':biz.shop(b)?'진열 '+biz.count(b)+' · '+b.sales+'전':'입고 가능';
   return phases[b.phase]+(b.max?' '+progress(b)+'%':'')
 }
 function swap(id,html){const el=$(id);if(el._old!==html){el.innerHTML=html;el._old=html}}
 // 시세 beside a good the shops sell: ▲ above its usual price, ▼ below. It moves what the town's shops charge; 대상전 trade
 // keeps its own prices.
 const sise=k=>{if(!(k in biz.catalog))return '';const pc=Math.round(100*almanac.quote(k)),tip=' title="시세 '+pc+'% · 가게 판매가 기준"';return pc>100?'<i class="sise up"'+tip+'>▲</i>':pc<100?'<i class="sise down"'+tip+'>▼</i>':''};
 function paint(){
   if(!editing)return;
   const lv=tier(v),next=milestones[lv+1],fill=next?Math.max(0,100*(v.score-milestones[lv])/(next-milestones[lv])):100;
   swap('vhead','<div><strong>'+places[zone][0]+'</strong><span>'+ranks[lv]+'</span><small>번영 '+v.score+(next&&v.score<next?' / '+next:'')+'</small></div><div class="vrow"><div class="vbar"><i style="width:'+Math.min(fill,100)+'%"></i></div>'+btn('towns','고을 장부')+'</div><p>백성 '+people.length+'명　·　작업 '+people.filter(p=>p.job||p.freight||p.civic).length+'명　·　매출 '+v.sold+'전</p>'+(D.ready(v)?btn('promote',ranks[lv+1]+' 승급 신청','picked'):''));
   swap('ledger','<b>마을 살림</b><strong>'+state.money.toLocaleString()+'전</strong><span class="insim" data-tip="'+insim.tip+'">인심 '+insim.count().toLocaleString()+'</span>'+['timber','rice','medicinal_herb','wild_berry','rabbit_pelt','coal','iron_ore',...['egg','meat','seafish'].filter(total)].map(k=>'<span>'+icon(k)+goods[k]+' <b>'+total(k)+'</b>'+sise(k)+'</span>').join(''));
   const m=v.trade,c=m.period;
   if(watch&&!m.guests.includes(watch)){
     const newcomer=watch.state==='moving'&&people.find(p=>p.settled===watch.uid);
     if(newcomer&&following){
       subject=newcomer;view='build';selected=null;chart='report';$('details').scrollTop=0;
     }else stopFollow();
     say(newcomer?watch.name+' 정착 · 새 일손이 합류했습니다.':'손님이 떠났습니다. 장부에서 거래 내역을 확인하세요.');watch=null
   }
   swap('vtabs',[['build','건설'],['book','장부'],['people','사람'+(m.requests.length?' '+m.requests.length:'')],['growth','성장'],['military','군영']].map(([k,n])=>btn('view:'+k,n,view===k||k==='growth'&&view==='study'||k==='book'&&view==='hintshop'?'picked':'')).join(''));
   swap('vclock',!D.held(v.id)?'<b>함락</b><span>일손과 장터가 멈췄습니다.</span>'+btn('cabinet:march','탈환전　J','picked'):'<b>'+(m.wave?m.wave+'차 장터':'장터 준비')+'</b>'+almanac.clock(v.id)+'<span>'+(v.sites.some(biz.running)?m.hold&&m.time>=m.until?'영업 준비 중':(m.hold?'마감까지 ':'다음 장 ')+Math.max(0,Math.ceil(m.until-m.time))+'초':m.hold?'개장 대기':'가게를 열어 보세요')+'</span>'+
     (m.wave?'<span>손님 '+c.arrivals+'명　구매 '+c.buyers+'명　<b>'+c.coins.toLocaleString()+'전</b></span>':'')+
     // 흥 fills with every purchase; a 난장 shows its days left on a festive band instead.
     (m.nanjang>0?'<span class="nanjang"><b>난장 '+m.nanjang+'장</b> 손님이 몰려듭니다</span>':'<span class="heung" title="흥이 100이 되면 다음 장에 난장이 섭니다">흥 <b>'+Math.floor(m.heung||0)+'</b><i><em style="width:'+(m.heung||0)+'%"></em></i></span>')+
     btn('hold',m.hold?(m.time>=m.until?'개장':'휴장 취소'):m.wave?'다음 장 휴장':'개장 미루기',m.hold?'picked':'')+
     (view==='inn'?'':btn('heat','발길',heat?'picked':''))+[0,1,2,4].map(n=>btn('rate:'+n,n?'×'+n:'Ⅱ',ride===n?'picked':'')).join(''));
   $('vclock').classList.toggle('nanjang',D.held(v.id)&&m.nanjang>0);
   // A shop here with a rank ready or bonus points left: a dot on the 건설 tab, where its card opens.
   const skilled=D.held(v.id)?v.sites.filter(b=>b.phase==='done'&&biz.ranked(b)&&(biz.rankReady(b)||biz.spare(b)>0)):[],skill=skilled.length>0,tab=$('vtabs').querySelector('[data-v="view:build"]');
   if(tab){tab.classList.toggle('mark',skill);tab.title=skill?'숙련을 올리거나 보너스 점을 쓸 가게가 있습니다':''}
   $('plots').hidden=view!=='build';$('petition').hidden=view!=='build'||(!!selected||!!subject||!!planning)&&state.charter.step<vows.length;
   $('petition').classList.toggle('compact',!!selected||!!subject||!!planning);
   // A plan under the cursor speaks first: the red cell's reason (or the prompt on a green one) over news, an old
   // refusal and the pause line. The player's own line on this cell (heldAt) stays while the cursor is on it.
   if(queuedLine&&t>=until){const n=queuedLine;queuedLine=null;if(n.a===v&&t-n.at<10)say(n.s,{later:true,banner:n.banner})}
   const aiming=planning&&(hover&&issue(hover)||'원하는 곳을 눌러 '+(gift?'정자':types[planning][0])+' 배치　·　우클릭 취소');
   const held=t<until&&heldAt&&hover&&heldAt===keyAt(hover.x,hover.y);
   $('vmsg').textContent=planning&&hover&&!held?aiming:t<until?msg:ride===0?'진행을 멈췄습니다. 상단에서 배속을 골라 재개하세요.':assign?'밭, 목재소, 공방, 탄광, 대장간, 축사 중 한 곳을 클릭하세요.':planning?aiming:heat?(m.history.length?'지난 장':Object.keys(c.walks).length?'이번 장':'길 예측')+'　·　주황색이 짙을수록 발길이 많습니다.':following?lead()?.name+' 따라가는 중　·　Esc 또는 F로 해제':mag>1?'방향키 또는 휠 드래그로 화면 이동　·　전체로 복귀':'손님·일꾼·건물 선택　·　휠로 확대　·　우클릭 취소';
   if(canSurvey()&&!held){
     const assess=surveyAt(hover);
     $('vmsg').textContent='거리 기준　'+assess.count+'/8명　·　'+(compare?'기억한 터 '+compare.count+'/8명':'V로 자리 기억')+'　·　R 입구 전환　·　클릭 배치'
   }
   coach();firstTip(view);
   // The 포폄 card stays until it is closed; it never takes the pointer.
   if(card&&!state.realm.reviews?.includes(card.r))card=null;
   $('vreview').hidden=!card;if(card)swap('vreview',almanac.card(card.r,btn));
   for(const el of $('vfoot').querySelectorAll('button'))el.hidden=view==='inn';
   if(view==='inn'){
    if(watch&&!inn.inside(watch,selected))watch=null;
    $('vmsg').textContent=(selected.k==='salon'?'기방 · 월향루':'주막 안')+'　·　손님을 누르면 주문을 살펴봅니다.　·　Esc로 마을로 돌아갑니다.';
    swap('details',inn.panel(v,selected,watch));return
   }
   if(view!=='build'){
     if(view==='growth'){swap('details',estate.growth(v,landAim,roomLine)+works.panel(v));return}
     if(view==='study'){swap('details',insim.panel(v,btn,types));return}
     if(view==='hintshop'){swap('details',peddler.panel(v,btn));return}
     if(view==='military'){swap('details',estate.military(v));return}
     swap('details',watch?desk.customer(v,watch)+followBtn()+(inn.content(biz.site(v,watch.target)||{})?btn('followinside',biz.site(v,watch.target).k==='salon'?'월향루 안에서 보기':'주막 안에서 보기','wide picked'):''):view==='book'?desk.report(v,chart):chart==='visitors'?desk.visitorsBook(v):life.census(v,btn)+desk.people(v));
     return
   }
   const config=categoryIndex+'|'+lv+'|'+D.need('office')+planning+gift+term.pavilion(v)+v.next+v.sites.length+selected?.id+Object.keys(types).map(k=>+canPay(cost(k))).join('');
   if(config!==signature){
    signature=config;
    const keys=Object.keys(types);
    const shown=keys.filter(k=>tabOf(k)===categoryIndex);
    // The 정자 carried from the last term stands first in the 평상 tab while the start town has none.
    const heir=term.pavilion(v)&&tabOf('rest')===categoryIndex?btn('plan:pavilion','<img src="'+(art.rest?.src||'art/rest.png')+'" alt=""><span><b>정자</b><small>무료 · 지난 판</small></span>',gift?'picked heir':'heir'):'';
    swap('plots','<div class="plotTabs">'+life.tabs.map(([n],i)=>btn('plots:'+i,n,categoryIndex===i?'picked':'')).join('')+'</div>'+heir+
      shown.map(k=>{
        const [name,im]=types[k],i=keys.indexOf(k),lock=D.lock(v,k);
        return btn('plan:'+k,'<img src="'+(art[im]?.src||'art/'+im+'.png')+'" alt=""><span><b>'+name+'</b><small>'+(lock?ranks[D.need(k)]:resources(cost(k)))+'</small></span>'+(i<9?'<i>'+(i+1)+'</i>':''),
          (!gift&&planning===k||selected?.k===k&&!selected.pavilion?'picked ':'')+(lock?'sealed':!canPay(cost(k))?'low':''))
      }).join(''))
    // NEW on a building this town just unlocked, until it is pressed once anywhere in the realm; a dot on its tab.
    const tips=courtBox().tips,fresh=k=>!!D.unlock[k]&&!tips['new:'+k]&&!D.lock(v,k);
    for(const el of $('plots').querySelectorAll('[data-v^="plan:"]'))el.classList.toggle('fresh',fresh(el.dataset.v.slice(5)));
    $('plots').querySelectorAll('.plotTabs button').forEach((el,i)=>el.classList.toggle('fresh',keys.some(k=>tabOf(k)===i&&fresh(k))))
   }
   const b=selected,k=b?.k||planning;
   let info='';
   if(k){
    const p=b&&people.find(p=>p.id===b.worker);
    info='<h3>'+(relocate?'터 옮기기':(b?jobName(b):gift?'정자':types[k][0])+(b?'　'+b.lv+'단계':''))+'<span id="vphase"></span></h3><p>'+(gift||b?.pavilion?'지난 임기의 치적으로 내려온 정자입니다. 시작 고을에 한 채를 값 없이, 초가마을부터 한 판에 한 번 짓습니다. 평상의 1.5배로 쉬어 갑니다: 붙은 가게에서 6초 더 기다리고(한 칸 떨어지면 70%), 장을 보고 쉬면 만족도가 8 오릅니다.':types[k][4])+'</p>';
    if(biz.small({k})){
     const marker=b||hover;
     if(marker&&k!=='board'&&(b||!issue(marker))){
       // Only the shops it really reaches (its own targets and reach, or a combo the shop gets), each with its share;
       // one that only loses by it (거름 냄새) says so.
       const close=nearby(marker,b||relocate).filter(q=>q.w>0).sort((p,q)=>v.sites.indexOf(p.site)-v.sites.indexOf(q.site));
       info+='<p class="marketHint">주변 가게　'+(close.length?close.map(({site:s,combos,w})=>jobName(s)+' '+s.id+'호 '+Math.round(100*w)+'%'+(combos.length&&combos.every(c=>c.points<0)&&!lifts[k]?' 감점':'')).join(' · '):'없음')+'</p>'
     }
     if(b?.phase==='done'&&k==='board')info+=desk.invitation(v,b);
     if(b?.phase==='done'&&k==='rest'){
       const g=m.guests.find(g=>g.bench===b.id);
       if(g)info+=btn('track:'+g.id,g.name+' · '+biz.states[g.state],'wide')
     }
    }
    if(k==='field'){
     const crop=b?(b.next??b.crop):grain;
     info+='<div class="choice">'+cropNames.map((n,i)=>btn('crop:'+i,n+(b?.next===i?' 예약':''),crop===i?'picked':'')).join('')+'</div>';
     if(b)info+=desk.delivery(v,b,crops[crop]);
     if(b&&b.phase!=='build')info+='<p class="marketHint">'+(life.irrigated(v,b)?(b.crop===0?'물 댄 논 · 벼가 20% 빨리 자라고 2개 더 거둡니다.':'물길 옆 밭 · 10% 빨리 자랍니다. 벼를 심으면 논이 됩니다.'):'마른 밭 · 우물'+(life.river(v.id)?'이나 '+life.river(v.id)+' 강가':'')+'에서 물길을 두 칸 안까지 끌어오면 논이 됩니다.')+'</p>'
    }
    if(b&&k==='workshop')info+=desk.delivery(v,b,'wooden_chest');
    if(b&&life.herd[k]&&b.phase!=='build')info+=desk.delivery(v,b,life.herd[k].good);
    if(b?.k==='forge'&&b.phase!=='build')info+=estate.smith(v,b);
    if(b&&['council','barracks','shipyard'].includes(k)&&b.phase==='done')info+=btn('cabinet:'+({council:'leaders',barracks:'army',shipyard:'fleet'})[k],({council:'장수 영입과 장비',barracks:'모집과 훈련',shipyard:'군선 건조와 무장'})[k]+'　〉','wide picked');
    if(b){
      if(b.phase==='done'&&biz.shop(b))info=info.split('<p>')[0]+desk.mastery(b)+desk.inventory(v,b);
      else if(b.phase==='done'&&biz.ranked(b))info+=desk.mastery(b);
      if(biz.shop(b)&&heat)info+=showSurvey(b);
      if(biz.shop(b))info+=setFront(b.face||0);
      if(cut.has(b.id))info+='<p class="cutHint">길 끊김 · 큰길에서 입구로 갈 수 없습니다. 입구 방향을 바꾸거나 막은 것을 치우세요.</p>';
      if(inn.content(b))info=info.split('</h3>')[0]+'</h3>'+btn('inside',k==='salon'?'월향루 공연 보기　〉':'주막 안으로　〉','wide picked')+info.split('</h3>').slice(1).join('</h3>');
      if(b.phase==='done'&&b.k==='home')info+=desk.housing(v,b);
      if(b.phase==='done'&&b.k==='school')info+=btn('view:study','서당 연구 · 장인 비법서　〉','wide picked');
      info+='<div class="choice actions">'+btn('move','이전')+btn('remove',confirmId===b.id?'철거 확인':'철거','danger');
      if(b.phase==='build'||['field','wood','workshop','mine','forge','coop','pigsty','byre'].includes(k))info+=btn('first',b.priority?'우선 해제':'우선 배정');
      if(['stall','field','wood','workshop','inn','herbs','mine','forge','salon','coop','pigsty','byre','fishmonger','butcher','fairground'].includes(k)&&b.phase!=='build')info+=btn('pause',b.paused?'재개':'중지');
      info+='</div>';
      if(b.phase!=='build'&&b.lv===1&&upgradeLabel(b))info+=btn('upgrade',b.k==='home'&&tier(v)<2?'기와마을부터 기와집 개방':upgradeLabel(b)+'　180전 · 목재 2','wide')
    }else{
      info+='<p class="marketHint landKey">노란 선 안이 지을 수 있는 땅입니다.</p>';
      if((biz.shop({k:planning})||k==='forge')&&hover&&!issue(hover))info+=streets.card(v,{...hover,lv:relocate?.lv||1},relocate);
      if(biz.shop({k:planning}))info+=setFront(frontage)+(canSurvey()?showSurvey(hover):'');
      info='<div class="planBody">'+info+'</div>'+btn('cancel','배치 취소　Esc','wide')
    }
    swap('details',info);
    $('vphase').textContent=b?(p?p.name+' · ':'')+status(b):relocate?'무료':resources(cost(k))
   }else if(subject){
    if(!people.includes(subject)){cancel();paint();return}
    if(subject.civic&&v.works){
       swap('details','<h3>'+subject.name+'<span>'+works.title(v)+'</span></h3><p>'+(subject.path.length?'이동 중':'공사 중')+'</p>'+btn('view:growth','공사 현황','wide')+followBtn());return
    }
    const pref=v.sites.find(b=>b.id===subject.prefer);
    const cargo=v.trade.freight.find(f=>f.id===subject.freight);
    const site=v.sites.find(b=>b.id===(cargo?.to||subject.job));
    swap('details','<h3>'+subject.name+'<span>'+(cargo?'배달 · '+biz.name(site,cargo.item)+' '+cargo.qty:site?jobName(site):'산책 중')+'</span></h3><p>'+(site?status(site)+'　'+(subject.path.length?'이동 중':'작업 중'):'새 일터가 생기면 스스로 찾아갑니다.')+'</p>'+'<p>우선 일터　'+(pref?jobName(pref):'자율 배정')+'</p><div class="choice">'+btn('assign',assign?'일터 선택 중':'일터 지정',assign?'picked':'')+btn('free','자율 배정')+(site?btn('site:'+site.id,'일터 보기'):'')+'</div>'+followBtn()+(subject.settled?desk.workerPast(v,subject):''))
   }else{
    swap('details','<h3>건설 안내 <span>건물 4×4 · 소품 2×2</span></h3>'+
     skilled.map(b=>btn('site:'+b.id,jobName(b)+' '+b.id+'호 · '+[biz.rankReady(b)?'숙련 올리기 ▲':'',biz.spare(b)?'보너스 점 '+biz.spare(b):''].filter(Boolean).join(' · '),'wide picked')).join('')+
     '<p>건물을 고르고 지을 터를 누르세요. 시전은 V로 두 자리를 비교할 수 있어요. 손님과 일꾼을 누르면 따라가고, Esc로 멈춥니다.</p><p class="income">'+(v.notes.length?v.notes.slice(0,3).join('<br>'):m.hold?'손님은 아직 들어오지 않습니다. 밭과 시전을 짓고 상품이 진열되면 개장하세요.':'첫 밭은 무료입니다. 개장을 미루고 밭과 시전을 먼저 지어 보세요. 상품이 진열되면 개장하세요.')+'</p>')
   }
   const q=task();swap('petition','<h3>백성의 청 <span>'+q.count+'</span></h3><b>'+q.title+' · '+q.who+'</b>'+(q.done?'':'<p>'+q.desc+'</p>'+(q.prize?'<small>보상　'+q.prize+'</small>':btn('provisions','군량 보내기','wide'))));
 }
 uiRoot.addEventListener('click',e=>{
  const a=e.target.closest('button')?.dataset.v;if(!a||!editing)return;
  let [op,value]=a.split(':');sfx.play('click');act();
  if(!D.held(v.id)&&!['cabinet','map','towns','exit','fit','out','in','review'].includes(op))return;
  if(op==='guide'){v.intro=v.intro===2?1:2;paint();save();return}
  if(op==='learn'){
    if(value!==lesson(v)[3].replace(':','/')){paint();return}
    [op,value]=value.split('/');
    if(op==='diary'){switchTab('people');chart='visitors';paint();return}
    if(op==='stay'){change('track',value);if(lead())track();paint();return}
    if(op==='worker')v.firstSettlerSeen=true
  }
  if(op==='exit'){exit();return}
  if(op==='market'||op==='map'){exit();ui(op==='market'?'shop':'atlas');return}
  // 고을 장부: the 팔도 전도 opened on its town list, where a row switches to that town.
  if(op==='towns'){exit();ui('atlas');$('townAtlas')?.click();return}
  if(change(op,value)){paint();save();return}
  if(op==='provisions')stockFort();
  else if(op==='plan'){plan(value)}
  else if(op==='assign'&&subject){assign=!assign;until=0}
  else if(op==='free'&&subject){assign=false;subject.prefer=0;say(subject.name+' · 자율 배정')}
  else if(op==='site'){switchTab('build');selected=v.sites.find(b=>b.id===+value)}
  else if(op==='crop')chooseCrop(+value);
  else if(op==='cancel')cancel();
  else if(op==='fit'||op==='in'||op==='out')magnify(op==='fit'?0:op==='in'?1:-1);
  else edit(op);
  paint();save()
 });
 // A 읍성 board is span() times larger: the fit shrinks and the pan and zoom limits grow with it.
 const span=()=>v?townReach(v.id)/10:1;
 function fit(s=span()){return Math.min((W-340)/(1970*s),(H-158)/(1010*s),.86)}
 function shiftCamera(x,y){
   const mx=1080*span()*fit()*(mag-1),my=584*span()*fit()*(mag-1);
   panX=clamp(x,-mx,mx);panY=clamp(y,-my,my);hover=null
 }
 function magnify(step,x=(W-303)/2,y=H*.526){
   following=false;
   const was=mag;mag=step===0?1:clamp(mag+step*.32,1,2.6*span());
   panX=clamp((x-(W-303)/2)*(1-mag/was)+panX*mag/was,-960*span()*fit()*(mag-1),960*span()*fit()*(mag-1));
   panY=clamp((y-H*.526)*(1-mag/was)+panY*mag/was,-480*span()*fit()*(mag-1),480*span()*fit()*(mag-1));hover=null
 }
 $('world').addEventListener('wheel',e=>{if(editing&&view!=='inn'){e.preventDefault();magnify(e.deltaY<0?1:-1,...pos(e))}},{passive:false});
 function camera(){
   if(!v)return;
   if(!remote){
    // Distant hills outside the playable valley, baked once per town.
    remote=sheet(1880,1130);
    const g=remote.getContext('2d'),r=seed(places[v.id][1]*11);
    const bg=g.createLinearGradient(0,0,0,1130);
    bg.addColorStop(0,'#325d63');bg.addColorStop(.6,'#3e633a');bg.addColorStop(1,'#23444a');
    g.fillStyle=bg;g.fillRect(0,0,1880,1130);
    for(let row=-2;row<29;row++){
     for(let col=-2;col<23;col++){
      const x=col*99+r()*53,y=row*43+r()*32;
      if(Math.abs(x-940)+Math.abs(y-565)*2<670)continue;
      const w=180+r()*104;
      const k=r()<.25?'Pine':r()<.35?'Tree':v.id==='ham'?'SnowB':'HillsB';
      g.drawImage(img[k+'0'],x-w*.5,y-w*.65,w,w)
     }
    }
    g.fillStyle='#1334388c';g.fillRect(0,0,1880,1130)
   }
   ctx.drawImage(remote,0,0,W,H);
   if(!editing)return;
   if(following&&(panel||chased&&!life.actors(v).includes(chased)))stopFollow();
   const p=lead();
   if(following&&p){
     const k=1-Math.exp(-7*Math.max(0,t-glide));
     mag+=(aim-mag)*k;zoom=fit()*mag;
     panX+=(-(p.x-p.y)*48*zoom-panX)*k;panY+=((-(p.x+p.y)*24+39)*zoom-panY)*k
   }else zoom=fit()*mag;
   glide=t;
   camX=Math.round((W-303)/2+panX);camY=Math.round(H*.526+panY);
   ctx.save();ctx.translate(camX,camY);ctx.scale(zoom,zoom);ctx.translate(-camX,-camY)
 }
 function point(x,y){
   if(panStart){shiftCamera(panStart.u+x-panStart.x,panStart.v+y-panStart.y);return}
   if(view==='inn'){world.style.cursor=inn.target(x,y)?'pointer':'default';return}
   const pt=unproj((x-camX)/zoom,(y-camY)/zoom);
   hover={k:planning,x:Math.round(pt.x),y:Math.round(pt.y),face:frontage};
   if(dragRoad&&tiles(planning)){
     act();const start=dragRoad.last;
     const steps=Math.max(Math.abs(hover.x-start.x),Math.abs(hover.y-start.y),1);
     for(let i=1;i<=steps;i++)pave({x:Math.round(start.x+(hover.x-start.x)*i/steps),y:Math.round(start.y+(hover.y-start.y)*i/steps)});
     dragRoad.last=hover
   }
   world.style.cursor=planning?issue(hover)?'not-allowed':'crosshair':'pointer'
 }
 function press(x,y,button){
   act();if(view==='inn'){if(button===2)change('outside');else watch=inn.target(x,y)||null;paint();return}
   if(button===1){if(mag>1){following=false;panStart={x,y,u:panX,v:panY};world.style.cursor='grabbing'}return}
   if(button===2){cancel();paint();return}
   point(x,y);
   if(tiles(planning)){
    dragRoad={kind:planning,last:hover,seen:new Set(),erase:!!layer(planning)[keyAt(hover.x,hover.y)],changed:false};pave(hover);paint();return
   }
   if(!D.held(v.id))return;
   if(planning){place(hover);return}
   if(view==='growth'){
     const p=unproj((x-camX)/zoom,(y-camY)/zoom),bit=D.outer(p,0,v.id),i=31-Math.clz32(bit);
     if(Math.max(Math.abs(p.x),Math.abs(p.y))<=townReach(v.id)+.5&&Math.min(Math.abs(p.x),Math.abs(p.y))>=.6&&bit&&!(D.deed(v.id).land&bit)){
       change('parcel',String(i));paint();return
     }
   }
   const px=camX+(x-camX)/zoom,py=camY+(y-camY)/zoom;
   const o=getHit(px,py),from=following&&{mag,panX,panY};
   if(assign&&subject){
    const b=o?.ty==='site'?o:v.sites.find(b=>insideSite(unproj(px-camX,py-camY),b));
    if(b&&['wood','workshop','field','mine','forge','coop','pigsty','byre'].includes(b.k)){
     subject.prefer=b.id;assign=false;say(subject.name+' · 다음 작업부터 '+jobName(b)+' 우선');save()
    }else say('밭, 목재소, 공방, 탄광, 대장간, 축사 중 하나를 고르세요.');
    paint();return
   }
   if(o?.ty==='civic'){switchTab('growth');paint();return}
   if(o?.ty==='local'){cancel();chased=o;track(from);say(life.describe(o));paint();return}
   if(o?.ty==='plant'){say(life.treeInfo(o.kind)+'　·　'+types[o.kind][0]+' 도구로 다시 누르면 반값에 캐냅니다.');paint();return}
   if(o?.ty==='visitor'){switchTab('people');watch=o;track(from);paint();return}
   if(o?.ty==='peddler'){switchTab('hintshop');paint();return}
   // A second click through the selected worker reaches the underlying plot.
   const ground=o&&subject===o&&v.sites.find(b=>insideSite(o,b));
   switchTab('build');
   if(ground)selected=ground;
   // A worker standing inside a building is only selected (F follows them) and the camera stays where it was, so a
   // second click on the same spot still reaches the building.
   else if(o?.ty==='person'){subject=o;if(!v.sites.some(b=>insideSite(o,b)))track(from);else if(from)({mag,panX,panY}=from)}
   else selected=o?.ty==='site'?o:v.sites.find(b=>insideSite(unproj(px-camX,py-camY),b))||null;
   if(selected)categoryIndex=tabOf(selected.k);
   paint()
 }
 function diamond(x,y,r,fill,stroke,lw=2){
  ctx.beginPath();ctx.moveTo(x,y-r*48);ctx.lineTo(x+r*96,y);ctx.lineTo(x,y+r*48);ctx.lineTo(x-r*96,y);ctx.closePath();
  if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.lineWidth=lw;ctx.strokeStyle=stroke;ctx.stroke()}
 }
 function sprite(im,x,y,w,anchor){ctx.drawImage(im,x-w*.5,y-w*anchor,w,w)}
 function model(b,x,y,ghost=false){
   const entry=biz.shop(b)&&(ghost&&canSurvey()?surveyAt(b).front:door(v,b));
   if(entry&&entry.x>b.x){ctx.save();ctx.translate(2*x,0);ctx.scale(-1,1)}
   painter.model(v,b,x,y,ghost);
   if(entry&&entry.x>b.x)ctx.restore()
 }
 function ground(){
   if(!v)return;
   painter.reset(sheets());
   trail();
   if(editing&&D.deed(v.id)){
    const survey=view==='growth',d=D.deed(v.id),e=townReach(v.id);
    // Each side has an inner parcel (ring 6..10) and, on a widened board, an outer one (ring 10..e).
    D.deeds.forEach(([i,j],q)=>{
      let n=6;
      for(const [bit,lo,hi] of e>10?[[q,6,10],[q+4,10,e]]:[[q,6,10]]){
       const owned=d.land&(1<<bit),focus=survey&&landAim===bit;
       if(owned&&n===lo)n=hi;
       if(!owned){
        ctx.save();
        ctx.beginPath();
        for(const [u,w] of [[1,lo],[lo,lo],[lo,1],[hi,1],[hi,hi],[1,hi]]){
          ctx.lineTo(sx(u*i,w*j),sy(u*i,w*j))
        }
        ctx.closePath();
        ctx.fillStyle=focus?'#ffcd365d':planning||survey?'#112f44a2':'#113c402e';ctx.fill();
        if(survey||planning){
          ctx.setLineDash([10,6]);ctx.strokeStyle=focus?'#ffdf58':'#ded0a7';ctx.lineWidth=focus?5:2;ctx.stroke()
        }
        ctx.restore()
       }
      }
      const x=sx((1+n)/2*i,(1+n)/2*j),y=sy((1+n)/2*i,(1+n)/2*j);
      diamond(x,y,(n-1)/2,planning?'#137d4029':'#ffefba0d',planning||survey?'#f8fac4db':'#fff0b549',3);
      if(planning){
        ctx.beginPath();
        for(let h=2;h<n;h++)for(const [u,w] of [[h,1],[1,h]]){
          ctx.moveTo(sx(i*u,j*w),sy(i*u,j*w));
          ctx.lineTo(sx(i*(u===1?n:u),j*(w===1?n:w)),sy(i*(u===1?n:u),j*(w===1?n:w)))
        }
        ctx.strokeStyle='#f8ffb986';ctx.lineWidth=1.6;ctx.stroke()
      }
    })
   }
   for(const s of v.sites){
    const x=sx(s.x,s.y),y=sy(s.x,s.y);
    const half=biz.small(s);
    if(s.phase==='build'||s.k==='field')sprite(s.k==='field'&&life.paddy(v,s)?art.paddy:art.tilled,x,y,half?208.74:417.48,.669);
    else{
     shadow(x,y,half?74:173,half?34:78);
     if(!half&&((s.x+s.y*3)%5)!==0)sprite(img.Bloom0,x+(s.x%2?-128:106),y+18,61,.68)
    }
    const ornament=planning?hover:selected;
    if(editing&&ornament&&ornament!==s&&dist(s,ornament)<=4.51&&
      (biz.shop(s)&&['rest','garden'].includes(ornament.k)||biz.shop(ornament)&&['rest','garden'].includes(s.k))){
       diamond(x,y,biz.radius(s)-.042,'#52eae43c','#d5ffff',4.5)
    }
    if(s===selected||s===relocate)diamond(x,y,biz.radius(s)-.03,'#ffde4328','#fff496',4)
   }
   // Channels run along field edges, so they are drawn over the tilled ground.
   life.drawCanals(v,t);
   const lv=tier(v);
   for(let i of [-1,1])for(let j of [-1,1]){
    if(lv>=1)townLand.stamp(sx(1.36*i,1.36*j),sy(1.36*i,1.36*j),'bank1',68);
    if(lv>=2){
      townLand.stamp(sx(1.17*i,6.74*j),sy(1.17*i,6.74*j),'bank'+(j>0?0:2),72);
      townLand.stamp(sx(7*i,1.11*j),sy(7*i,1.11*j),'bank'+(i>0?1:0),76)
    }
   }
   if(editing&&hover&&planning)diamond(sx(hover.x,hover.y),sy(hover.x,hover.y),tiles(planning)?.5:biz.radius(hover),issue(hover)?'#a2162da8':'#57eb8999',issue(hover)?'#ff716f':'#beff90',5)
 }
 function visible(){
   if(!v)return people;
   const list=[...people,...v.trade.guests,...life.actors(v),...(hawk?[hawk]:[]),...life.grove(v).map(g=>({ty:'plant',x:g.x,y:g.y,kind:g.kind}))],rank=tier(v);
   works.scene(v,list,editing&&view==='growth');
   const d=D.deed(v.id),e=townReach(v.id);
   // Outer parcels reuse the inner copse layout, carried from ring 6..10 out to ring 10..e.
   if(d)D.deedsOf(v.id).forEach(([i,j],q)=>{
     if(d.land&(1<<q))return;
     const out=(u,w)=>{if(q<4)return [u,w];const c=Math.max(u,w),f=(10+(c-6)*(e-10)/4)/c;return [u*f,w*f]};
     for(const [index,[u,w,r]] of [[7.5,3.9,104],[8.51,2.26,144],[9,5.53,123],[3.5,8.51,138],[5.5,7.29,104],[1.92,7.69,85],[9.24,8.65,107],[6.8,9.1,98]].entries()){
      const [a,b]=out(u,w);list.push({ty:'copse',x:i*a,y:j*b,kind:(index+q)%3,r})
     }
     // An outer survey post appears once the inner parcel on that side is bought.
     const [a,b]=out(7.46,7.37);if(q<4||d.land&(1<<(q-4)))list.push({ty:'survey',x:i*a,y:j*b,q})
   });
   for(let i=0;i<4;i++)if(v.trade.ribbons&(1<<i))list.push({ty:'honour',i,x:[-1.58,1.58,-2.79,2.79][i],y:-10.897-(e-10)});
   if(!has(v,'store').length)list.push({ty:'delivery',x:.12,y:-3.48});
   if(rank)for(const sign of [-1,1])for(const d of [-1,1]){
    list.push({ty:'lamp',x:sign*5.45,y:d*.89});
    if(rank>1)list.push({ty:'lamp',x:d*.89,y:sign*5.45});
    if(rank>2)list.push({ty:'banner',x:d*.89,y:sign*(e-1)})
   }
   for(const b of v.sites){
    if(b.k!=='field'||b.phase==='build'){list.push(b);continue}
    list.push({ty:'straw',x:b.x-1.22,y:b.y-.86,b});
    if(!['seed','grow','cut'].includes(b.phase))continue;
    for(let i=0;i<6;i++)for(let j=0;j<6;j++){
     const n=i*6+j,q=b.time/b.max;
     if(b.phase==='seed'&&n>36*q||b.phase==='cut'&&n<36*q||i===0&&j===1)continue;
     const h=b.phase==='grow'?Math.min(2,Math.floor(q*3.12+Math.cos(n*41)*.085)):b.phase==='cut'?2:0;
     list.push({ty:'crop',b,n,h:Math.max(0,h),x:b.x+(i-2.5)*.555,y:b.y+(j-2.5)*.569})
    }
   }
   return list
 }
 function draw(o,x,y){
   if(o.ty==='civic'){works.draw(v,o,x,y,editing&&view==='growth');return}
   if(o.ty==='copse'||o.ty==='survey'){
     ctx.save();
     if(o.ty==='copse'){
       if(editing&&(planning||view==='growth'))ctx.globalAlpha=.6;
       else if(Math.abs(x-W/2)<100&&Math.abs(y-H/2)<130||people.some(p=>dist(o,p)<1.32))ctx.globalAlpha=.45;
       shadow(x,y,o.r*.251,o.r*.11);sprite(img[['Pine0','Tree0',v.id==='ham'?'SnowB0':'HillsB0'][o.kind]],x,y,o.r,o.kind===2?.64:.77)
     }else{
       shadow(x,y,51,14);sprite(art.survey,x,y,178,.708);
       // The price sign keeps out from under the sheets as the last labels() found them.
       if(editing&&view==='growth'&&!painter.covered(x,y-72,98,26,zoom)){
        ctx.translate(x,y-72);ctx.scale(1/zoom,1/zoom);
        ctx.fillStyle=landAim===o.q?'#a5481b':'#21382e';ctx.strokeStyle='#fce2a5';ctx.lineWidth=1.4;
        ctx.beginPath();ctx.roundRect(-49,-15,98,26,4);ctx.fill();ctx.stroke();
        text(ctx,D.deedsOf(v.id)[o.q][2]+' '+D.cost(v)+'전',0,3,'#fff6d9',14,'',0)
       }
     }
     ctx.restore();return
   }
   if(o.ty==='honour'){
     shadow(x,y,17,8);sprite(art['light'+o.i],x,y,172,.768);painter.glow(x-23,y-62,v.trade.time+o.i,.684)
   }else if(['delivery','lamp','banner'].includes(o.ty)){
     const [w,anchor]=({delivery:[141,.656],lamp:[129,.854],banner:[165,.861]})[o.ty];
     ctx.save();
     if(!editing&&Math.abs(x-W/2)<47&&Math.abs(y-H/2)<132&&y>H/2)ctx.globalAlpha=.45;
     shadow(x,y,w*(o.ty==='delivery'?.31:.15),8);
     sprite(art[o.ty],x,y,w,anchor);
     if(o.ty==='lamp'){
      ctx.globalCompositeOperation='lighter';
      const glow=ctx.createRadialGradient(x,y-76,0,x,y-76,30);
      glow.addColorStop(0,'#ffa22658');glow.addColorStop(1,'#ff9b1100');ellipse(ctx,x,y-76,30,30,glow)
     }
     ctx.restore()
   }else if(o.ty==='visitor'){
    if(painter.indoors(v,o))return;
    if(townLand.aboveBridge(o.x,o.y))y-=20*(1-((o.x+14.56+(townReach(v.id)-10))/2.72)**2);
    const spot=painter.motion(v,o,x,y,watch)||{x,y};hit.push({o,...spot,w:65,top:o.state==='sitting'?84:101,bottom:7})
   }else if(o.ty==='peddler'){
    // 비결 장수: a 선비 figure (no art of his own) on a gold ring, his name above.
    ctx.save();ctx.translate(x,y);ctx.scale(1,.45);ctx.lineWidth=3;ctx.strokeStyle='#ffd76a';ctx.beginPath();ctx.arc(0,0,34,0,6.284);ctx.stroke();ctx.restore();
    painter.person(o,x,y);
    const z=editing?zoom:1;
    ctx.save();ctx.font='bold 13px "Malgun Gothic",Gulim';
    const w=ctx.measureText(o.name).width+16;
    if(!painter.covered(x,y-118,w,21,z)){
     ctx.translate(x,y-118);ctx.scale(1/z,1/z);
     ctx.fillStyle='#2a1606de';ctx.strokeStyle='#ffdf7a';ctx.lineWidth=1.2;ctx.beginPath();ctx.roundRect(-w/2,-11,w,21,10);ctx.fill();ctx.stroke();
     text(ctx,o.name,0,4,'#fff0a0',13,'',0)
    }
    ctx.restore();
    hit.push({o,x,y,w:62,top:104,bottom:8})
   }else if(o.ty==='plant'){
    const g=life.groves[o.kind];ctx.save();
    if(editing&&planning&&!life.groves[planning])ctx.globalAlpha=.6;
    else if([...people,...v.trade.guests].some(p=>p.y+p.x<o.x+o.y&&dist(o,p)<1.25))ctx.globalAlpha=.5;
    shadow(x,y,g.w*.2,g.w*.08);sprite(img[g.sprite],x,y,g.w,.76);ctx.restore();
    hit.push({o,x,y,w:58,top:g.w*.7,bottom:6})
   }else if(o.ty==='local'){
    painter.person({...o,kind:o.sprite,staff:true},x,y);hit.push({o,x,y,w:52,top:92,bottom:6})
   }else if(o.ty==='person'){
    if(o===subject)ellipse(ctx,x,y,38,18,'#ffeea5a1');
    if(o.look!==undefined&&(o.action==='idle'||o.action==='walk'))painter.person({...o,kind:o.look},x,y);
    else labor.draw(o,x,y);
    if(v)hit.push({o,x,y,w:56,top:96,bottom:6});
   }else if(o.ty==='crop'){
    const w=86+Math.sin(o.n*9)*8;
    // Part the tall plants directly in front of the farmhand. A whole
    // row changing opacity at once would hide the cutting direction.
    const worker=o.h===2&&o.b.worker&&people.find(p=>p.id===o.b.worker);
    const yGap=worker?y-sy(worker.x,worker.y):100;
    const alpha=ctx.globalAlpha;
    if(worker&&yGap>=-2&&yGap<52){
      const dx=Math.abs(x-sx(worker.x,worker.y));
      ctx.globalAlpha*=.065+.935*clamp(Math.max((dx-20)/36,(yGap-26)/26),0,1)
    }
    sprite(art['plant'+o.b.crop+o.h],x+Math.sin(t*2.4+o.n*.18)*(1+o.h)*.69,y-5,w,.741);
    ctx.globalAlpha=alpha
   }else if(o.ty==='straw'){
    shadow(x,y,21,9);sprite(img['Straw'+(Math.floor(t*3)%8)],x,y-5,175,.79);
    hit.push({o:o.b,x,y,w:79,top:120,bottom:6})
   }else{
    ctx.save();
    const focus=watch||subject;
    if(editing&&focus&&Math.abs(sx(focus.x,focus.y)-x)<(biz.small(o)?76:142)&&y>sy(focus.x,focus.y)&&y-sy(focus.x,focus.y)<181||!editing&&Math.abs(x-W/2)<122&&y>H*.5&&y<H*.5+(o.k==='store'?148:159)||o===relocate)ctx.globalAlpha=.42;
    model(o,x,y);ctx.restore();
    const small=biz.small(o);
    hit.push({o,x,y,w:small?136:243,top:small?(o.k==='garden'?67:112):144,bottom:small?28:46})
   }
 }
 function tag(b){
   const factor=editing?zoom:1;
   const x=sx(b.x,b.y),y=sy(b.x,b.y)+(biz.small(b)?43:b.k==='field'?88:71);
   if(!editing&&objects.some(o=>o.actor&&Math.abs(sx(o.x,o.y)-x)<122&&Math.abs(sy(o.x,o.y)-y-98)<34))return;
   const title=(b.k==='board'?'게시판':b.k==='field'?(b.crop===0?'논':cropNames[b.crop]+'밭'):b.k==='home'&&b.lv>1?'기와집':jobName(b));
   const main=b===selected||b===relocate;
   if(biz.small(b)&&!main&&b.phase==='done'&&(!editing||factor<.84||b.k==='garden'))return;
   // A filled 16-tile board seen whole: only the chosen site and building sites keep a name until the next zoom step.
   if(editing&&!main&&b.phase!=='build'&&span()>1&&factor<.42)return;
   const detail=main||editing&&factor>.79&&!biz.small(b)||b.phase==='build';
   const stock=biz.shop(b)&&b.phase==='done';
   const compact=stock?b.paused?'휴업':biz.count(b)?'진열 '+biz.count(b):biz.incoming(v,b)?'입고 중':'품절':
    b.paused?'중지':b.k==='field'?phases[b.phase]:'';
   const service=(b.k==='inn'||b.k==='salon')&&b.phase==='done'?biz.row(v,b).filter(q=>q.state==='serve').length:0;
   const note=service?(b.k==='salon'?'관람 ':'식사 ')+service+'명':detail?status(b):compact;
   const name=title+(note?'  ·  '+note:'');
   ctx.save();ctx.font='bold 13px "Malgun Gothic",Gulim';const width=Math.ceil(ctx.measureText(name).width)+23;
   const pos=painter.place(x,y,width,23,factor,[[0,1],[0,26],[0,-25],[-32,26],[32,26]]);
   if(!pos){ctx.restore();return}
   const [dx,dy]=pos;
   ctx.translate(x,y);ctx.scale(1/factor,1/factor);ctx.translate(dx,dy);
   const gold=main?'#ffeda0':'#cfa875';
   const ink=main?'#8a4618':'#183935';
   const g=ctx.createLinearGradient(0,-13,0,10);
   g.addColorStop(0,main?'#af6922':'#2b5349');g.addColorStop(1,ink);
   ctx.fillStyle=g;ctx.strokeStyle=gold;ctx.lineWidth=1.4;
   ctx.beginPath();ctx.roundRect(-width/2,-13,width,22,3);ctx.fill();ctx.stroke();
   for(const s of [-1,1]){
    ctx.fillStyle='#654627';ctx.fillRect(s*(width/2-2)-2,-14,4,24);
    ctx.fillStyle=gold;ctx.fillRect(s*(width/2-2)-.8,-12,1.6,20)
   }
   text(ctx,name,0,2.3,stock&&!biz.count(b)&&!biz.incoming(v,b)?'#ffd3b6':'#fff3d3',13,'',0);
   if(b.max){ctx.fillStyle='#293138';ctx.fillRect(-width/2+5,5,width-10,3);ctx.fillStyle='#acdd72';ctx.fillRect(-width/2+5,5,(width-10)*progress(b)/100,3)}
   ctx.restore();
   hit.push({o:b,x:x+dx/factor,y:y+dy/factor,w:width/factor,top:15/factor,bottom:11/factor})
 }
 // The 조보 and 결산 sheets over the map in label space (painter.place): no name shows through them.
 function sheets(){
   const up=[$('gazette'),$('tally')].filter(e=>e&&!e.hidden);if(!up.length)return [];
   const f=editing?zoom:1,s=$('stage').getBoundingClientRect();
   return up.map(e=>{const r=e.getBoundingClientRect(),w=r.width/scale,h=r.height/scale;
    return {u:((r.left+r.right)/2-s.left)/scale-camX*(1-f),v:((r.top+r.bottom)/2-s.top)/scale-camY*(1-f),w,h}})
 }
 function labels(){
   if(!v)return;
   painter.reset(sheets());
   works.signsOnTop(editing?zoom:1);
   life.riverSign(v,editing?zoom:1,painter.covered);
   if(selected)tag(selected);
   if(following&&lead())followTag(lead());
   painter.chatter(v,editing?zoom:1,watch||subject,editing);
   for(const b of v.sites)if(b!==selected&&(editing||b.phase==='build'||Math.abs(sx(b.x,b.y)-W/2)>118||Math.abs(sy(b.x,b.y)+61-H*.5)>123))tag(b)
   for(const b of v.sites)if(cut.has(b.id))cutTag(b)
 }
 // Over the person followed, above their own bubble (which takes the spot nearest the head).
 function followTag(p){
   const s='따라가는 중 · Esc',x=sx(p.x,p.y),y=sy(p.x,p.y)-95;
   ctx.save();ctx.font='bold 12px "Malgun Gothic",Gulim';const w=Math.ceil(ctx.measureText(s).width)+18;
   const [dx,dy]=painter.place(x,y,w,20,zoom,[[0,-44],[0,-71]])||[0,-44];
   ctx.translate(x,y);ctx.scale(1/zoom,1/zoom);ctx.translate(dx,dy);
   ctx.fillStyle='#173b40e6';ctx.strokeStyle='#bdf6e6';ctx.lineWidth=1.2;ctx.beginPath();ctx.roundRect(-w/2,-10,w,20,10);ctx.fill();ctx.stroke();
   text(ctx,s,0,4.3,'#effff7',12,'',0);ctx.restore()
 }
 // A red tag over a shop nobody can walk to (lookOver).
 function cutTag(b){
   const s='길 끊김',f=editing?zoom:1,y=sy(b.x,b.y)-(biz.small(b)?84:158);
   ctx.save();ctx.font='bold 13px "Malgun Gothic",Gulim';const w=Math.ceil(ctx.measureText(s).width)+22;
   if(painter.covered(sx(b.x,b.y),y,w,23,f)){ctx.restore();return}
   ctx.translate(sx(b.x,b.y),y);ctx.scale(1/f,1/f);
   ctx.fillStyle='#7c1f15ee';ctx.strokeStyle='#ffd3ad';ctx.lineWidth=1.4;ctx.beginPath();ctx.roundRect(-w/2,-12,w,23,4);ctx.fill();ctx.stroke();
   text(ctx,s,0,4.3,'#fff2e8',13,'',0);ctx.restore()
 }
 function finish(){
   if(planning&&hover){
    const x=sx(hover.x,hover.y),y=sy(hover.x,hover.y);
    if(!tiles(planning)){ctx.save();ctx.globalAlpha=.74;model(hover,x,y,true);ctx.restore()}
    else if(life.groves[planning]&&!issue(hover)){const g=life.groves[planning];ctx.save();ctx.globalAlpha=.62;sprite(img[g.sprite],x,y,g.w,.76);ctx.restore()}
    diamond(x,y,tiles(planning)?.5:biz.radius(hover),null,issue(hover)?'#ff776e':'#ddffa3',4);
    if(!tiles(planning)&&!issue(hover))sparks();
   }
   originTags();ctx.restore();if(view==='inn')inn.display(v,selected,watch);
   if(fanfare&&t-fanfare.at<2.8)banner()
 }
 // ✧ over buildings that would join a combo with the planned one. Hidden names stay hidden. Beside each, the share
 // it would get itself by distance (건-16: 100 · 70 · 40%; none when only its neighbour gains), also over the shops a
 // 화단 · 평상 · 빨래터 · 우물 would lift.
 const lifts={garden:[null,4.51],rest:[null,4.51],laundry:[['inn','butcher','fairground'],6.1],wellhead:[['inn','butcher','fishmonger'],4.51]};
 function nearby(b,old=relocate){
   const list=streets.preview(v,b,old),lift=lifts[b.k];
   if(lift)for(const s of v.sites){
     if(s===old||!biz.shop(s)||s.phase==='build'||lift[0]&&!lift[0].includes(s.k))continue;
     const w=streets.fade(b,s,lift[1]),q=list.find(q=>q.site===s);if(!w)continue;
     if(q)q.w=Math.max(q.w,w);else list.push({site:s,combos:[],w})
   }
   return list
 }
 let hints={key:'',list:[]};
 function sparks(){
   const key=[v.id,planning,hover.x,hover.y,relocate?.id||0,v.sites.length].join();
   if(hints.key!==key)hints={key,list:nearby(hover)};
   for(const {site,combos,w:share} of hints.list){
     ctx.save();ctx.translate(sx(site.x,site.y),sy(site.x,site.y)-(biz.small(site)?84:158));ctx.scale(1/zoom,1/zoom);
     let edge=0;
     if(combos.length){
       const names=combos.filter(streets.known).map(c=>c.name);
       const label=['✧',...names].join(' '),bad=combos.every(c=>c.points<0);
       ctx.font='bold 15px "Malgun Gothic",Gulim';const w=ctx.measureText(label).width+18;edge=w/2+4;
       ctx.fillStyle=bad?'#3d1414de':'#2a1606de';ctx.strokeStyle=bad?'#ff8f80':'#ffdf7a';ctx.lineWidth=1.3;
       ctx.beginPath();ctx.roundRect(-w/2,-17,w,24,12);ctx.fill();ctx.stroke();
       text(ctx,label,0,1,bad?'#ffa094':'#fff0a0',15,'',0);
       if(combos.some(c=>!streets.formed(c))){
         ctx.fillStyle='#0d3a40e6';ctx.beginPath();ctx.roundRect(-19,-37,38,18,9);ctx.fill();text(ctx,'처음',0,-23,'#9ff4ff',12,'',0)
       }
     }
     if(!share){ctx.restore();continue}
     const pct=Math.round(share*100),tone=pct>=100?['#123d1ce6','#9df29a','#c9ffc4']:pct>=70?['#3a300ce6','#ffdf7a','#fff0a0']:['#3d2410e6','#ffad6b','#ffd2a8'];
     ctx.font='bold 13px "Malgun Gothic",Gulim';const bw=ctx.measureText(pct+'%').width+14,bx=edge?edge+bw/2:0;
     ctx.fillStyle=tone[0];ctx.strokeStyle=tone[1];ctx.lineWidth=1.2;ctx.beginPath();ctx.roundRect(bx-bw/2,-15,bw,20,10);ctx.fill();ctx.stroke();
     text(ctx,pct+'%',bx,0,tone[2],13,'',0);
     ctx.restore()
   }
 }
 function banner(){
   const k=t-fanfare.at,x=(W-303)/2;let y=H*.3;
   ctx.save();ctx.globalAlpha=Math.min(1,k*6,(2.8-k)*2.5);ctx.font='bold 34px "Malgun Gothic",Gulim';
   const w=ctx.measureText(fanfare.text).width+72;
   // An open 포폄 card (DOM, over the map's right side) would hide the banner's end: the banner drops below it.
   const c=$('vreview');
   if(c&&!c.hidden){
     const r=c.getBoundingClientRect(),s=$('stage').getBoundingClientRect(),[l,top,right,bottom]=[r.left-s.left,r.top-s.top,r.right-s.left,r.bottom-s.top].map(n=>n/scale);
     if(x+w/2>l-8&&x-w/2<right+8&&y-38<bottom+8&&y+20>top-8)y=bottom+50
   }
   ctx.fillStyle=fanfare.good?'#3b2410e8':'#3d1414e8';ctx.strokeStyle=fanfare.good?'#ffdf7a':'#ff8f80';ctx.lineWidth=2;
   ctx.beginPath();ctx.roundRect(x-w/2,y-38,w,58,6);ctx.fill();ctx.stroke();
   text(ctx,fanfare.text,x,y+4,fanfare.good?'#fff2b0':'#ffc2b8',34,'#1c0d05',4);ctx.restore()
 }
 function mini(c){
   if(!v)return;
   for(const b of v.sites){
    const im=painter.objectName(b);spriteMini(b.phase==='build'?art.frame:art[im]||img[im],b);
   }
   function spriteMini(im,b){const x=136+(b.x-b.y)*3.59,y=98+(b.x+b.y)*1.81,w=biz.small(b)?19:30;c.drawImage(im,x-w/2,y-w*.638,w,w)}
   for(const g of v.trade.guests)ellipse(c,136+(g.x-g.y)*3.59,98+(g.x+g.y)*1.81,2.5,2.5,'#92fff1');
   for(const p of people)ellipse(c,136+(p.x-p.y)*3.59,98+(p.x+p.y)*1.81,2.3,2.3,'#ffe28a')
 }
 // Read-only. Looking over distant towns must never create workers or seed new waves.
 function overview(){
   return towns.map(id=>{
     const a=state.villages?.[id],m=a?.trade,sites=a?.sites||[],shops=sites.filter(biz.running);
     const left=shops.reduce((n,b)=>n+Math.max(0,biz.count(b)-biz.reserved(a,b)),0);
     const pending=m?.requests.length||0,sales=m?.total.coins||0,guests=m?.guests.length||0;
     const building=sites.some(b=>b.phase==='build'),active=sites.length>0;
     const alert=pending?'이주 요청 '+pending:!active?'첫 삽 대기':shops.length?(left?'진열 '+left+'개':'품절'):building?'공사 중':sites.some(biz.shop)?'휴업 중':'점포 없음';
     const image=shops.length?painter.objectName(shops[0]):building?'frame':active?painter.objectName(sites[0]):null;
     const held=D.held(id),fallen=!!D.deed(id)?.fallen,base=D.baseOf(id);
     return {id,held,fallen,base,name:places[id][0],active:held&&active,alert:fallen?'의병으로 탈환':!held?base?D.name(base)+'에서 출정':'접경 전선 확보':alert,attention:fallen||held&&(!!pending||!!shops.length&&!left),pending,sales,guests,left,
       rank:a?ranks[tier(a)]:ranks[0],stores:shops.length,pop:a?.workers.length||0,score:a?.score||0,
       ribbons:[1,2,4,8].filter(b=>m?.ribbons&b).length,image,sprite:art[image]||null}
   })
 }
 return {roleSum:a=>biz.roles.reduce((n,_,r)=>n+biz.roleLevel(a,r),0),rares:biz.rares,manage,promote,prepareMarch,entryPoint,overview,exit,load,scene,leave,blocked,door,reachable,visible,tick,tip,tasks,show,key,ground,camera,draw,labels,finish,press,point,mini,sold,say,room,get editing(){return editing},life,get rate(){return warRoom.on?0:editing?ride:1},get held(){return editing&&!!card&&!warRoom.on},get cut(){return [...cut]},stopFollow,get followed(){return following&&lead()||null},get following(){return following},get zoom(){return zoom},refresh(){if(editing){signature='';paint()}}}
})();
