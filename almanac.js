'use strict';
// 달력·사계절·명절 장·반기 포폄. One market wave (60 s) is one 5일장 cycle,
// a month is two waves and a year 24. The clock is state.calendar.t, seconds
// since 정묘년 1월; it moves only with the town clock (tycoon.tick). Reviews,
// 품계 and per-town baselines live in state.realm.court and state.realm.reviews.
const almanac=(()=>{
 const D=dominion,wave=60,half=720;
 const stems='갑을병정무기경신임계',branches='자축인묘진사오미신유술해';
 const seasons=['봄','여름','가을','겨울'],pace=[1,.95,.9,1.35];
 const chores=['봄 파종 · 씨 뿌리고 모내는 철입니다.','여름 장마 · 비가 잦아 작물이 조금 빨리 자랍니다.','가을 추수 · 곡식이 빨리 여뭅니다.','겨울 농한기 · 작물이 더디 자랍니다.'];
 // [window, holiday, party label]: window = 60 s slot of the year (1월 first market 0, second 1, … 8월 second 15).
 const feasts=[[0,'설','설 장꾼'],[1,'정월대보름','대보름 장꾼'],[8,'단오','단오 장꾼'],[15,'추석','추석 장꾼']];
 const seven=['농상성','호구증','학교흥','군정수','부역균','사송간','간활식'],stamp=['下','中','上'];
 const offices=['현감','현령','군수','부사','목사','관찰사'],need=[0,5,12,21,32,45];
 const rivals=['솔뫼골','매화나루','달내','버들목','갈뫼','은행정','노루목','하늘재','소금내','배나무골','별뫼','모래내'];
 const seed=[60,52,46,41,36,31,27,23,19,15,11,7];
 const yields=['field','coop','pigsty','byre'];
 // What lifts each 下, read off grades() below: [the way, the building whose 등급 it waits for].
 const lift=[['밭·양계장·돼지우리·외양간',''],['초가집·이주 허락',''],['서당','school'],['곳간·병영','store'],['세율 12% 이하',''],['관청','office'],['함락·약탈 막기','']];
 // A new game, and a save from before the calendar, opens in 2월: no holiday on the first market.
 const cal=()=>{const c=state.calendar??={t:2*wave,done:0};c.done??=Math.floor(c.t/half);return c};
 function at(t=cal().t){
   const w=Math.floor(t/wave),year=Math.floor(w/24),month=Math.floor(w%24/2)+1,h=w%2,si=Math.floor((month-1)/3);
   return {t,w,year,month,half:h,si,season:seasons[si],name:stems[(3+year)%10]+branches[(3+year)%12]+'년',feast:feasts.find(f=>f[0]===w%24)?.[1]||''}
 }
 const now=()=>at();
 // A date for the records: the year, the month and which of its two markets (장), e.g. '정묘년 3월 둘째 장'.
 const dated=(t=cal().t)=>{const n=at(t);return n.name+' '+n.month+'월 '+(n.half?'둘째':'첫째')+' 장'};
 const growth=t=>pace[at(t).si];
 // 날씨와 시세. Each month the realm gets one sky: 맑음 3 · 비 1, in 겨울 맑음 3 · 눈 1.5 · 비 0.5. Last month's 비 or 눈
 // counts a quarter, so wet months seldom run on (outside 겨울 about one month in five rains); clear ones may.
 // Each 장 every good's 시세 moves 30% back toward 1 with up to ±0.08 of noise, kept within 0.8~1.25. A save from
 // before starts clear with every 시세 at 1 and rolls nothing until the next month or 장.
 const skies=['맑음','비','눈'],goods=['rice','medicinal_herb','wild_berry','wooden_chest','seafish','meat','egg'];
 const sky=()=>{const c=cal();return c.sky??={m:Math.floor(at(c.t).w/2),k:0}};
 function prices(){const c=cal(),s=c.sise??={w:at(c.t).w,x:{}};for(const k of goods)s.x[k]??=1;return s}
 const quote=k=>prices().x[k]??1;
 function weather(){
   const n=at(),s=sky(),p=prices();
   if(s.m!==Math.floor(n.w/2)){
     const w=n.si===3?[3,.5,1.5]:[3,1,0];if(s.k)w[s.k]*=.25;
     let r=Math.random()*(w[0]+w[1]+w[2]),k=0;
     for(;k<2&&r>=w[k];k++)r-=w[k];
     s.m=Math.floor(n.w/2);s.k=k
   }
   if(p.w!==n.w){
     p.w=n.w;
     for(const k of goods)p.x[k]=Math.round(100*Math.min(1.25,Math.max(.8,p.x[k]+.3*(1-p.x[k])+(Math.random()*2-1)*.08)))/100
   }
 }
 const days=id=>{const i=Math.max(0,D.towns.indexOf(id))%5;return (i+1)+'·'+(i+6)};
 // The town clock stacks the date over the market day so the bar stays narrow.
 const clock=id=>{const n=at(),k=sky().k;return '<span class="almanac"><b>'+n.name+' '+n.month+'월 · '+n.season+'</b><small>'+(n.feast?n.feast+' 장 · ':'')+D.name(id)+' '+days(id)+'일장 · <em class="sky k'+k+'">'+skies[k]+'</em></small></span>'};
 function court(){const r=state.realm;r.reviews??=[];return r.court??={grade:0,up:0,n:0,base:{}}}
 // Facts the game already keeps. A review compares them with the start of the half-year.
 function facts(id){
   const a=state.villages?.[id],d=D.deed(id),m=a?.trade;
   return {t:cal().t,harvest:a?a.sites.reduce((n,b)=>n+(yields.includes(b.k)?b.cycles||0:0),0):0,
     folk:a?a.workers.length+(a.life?.children?.length||0):0,arrivals:m?.total.arrivals||0,buyers:m?.total.buyers||0,
     freed:a?.life?.freed||0,stolen:d?.stolen||0,wins:d?.wins||0,turn:state.realm?.turns||0}
 }
 function grades(id,b){
   const a=state.villages?.[id],f=facts(id),d=D.deed(id),host=armory.stateOf();
   const k=Math.max(.25,Math.min(1,(f.t-b.t)/half));
   const built=key=>a?a.sites.filter(s=>s.k===key&&s.phase==='done'&&!s.paused):[];
   const pines=s=>Object.entries(a.trade.trees||{}).filter(([key,kind])=>{const [x,y]=key.split(',').map(Number);return kind==='pine'&&Math.hypot(x-s.x,y-s.y)<=4.6}).length;
   const crop=f.harvest-b.harvest,grow=f.folk-b.folk,arrive=f.arrivals-b.arrivals,buy=f.buyers-b.buyers;
   const scholars=built('school').reduce((n,s)=>n+(s.lv>1?2:1)+(pines(s)>=3?1:0),0);
   const camp=built('barracks').length,office=built('office').length;
   return [
    crop>=30*k?2:crop>=10*k?1:0,
    grow>=2?2:grow>=1||grow>=0&&f.folk>=10?1:0,
    Math.min(2,scholars),
    camp&&host.army.length>=2&&host.rations>=2?2:camp||built('store').length||host.army.length||host.rations?1:0,
    Math.min(2,(state.tax<=8?2:state.tax<=12?1:0)+(f.freed>b.freed?1:0)),
    office?2:arrive&&buy/arrive>=.6?1:0,
    d.fallen||f.stolen>b.stolen?0:f.wins>b.wins||office?2:1
   ]
 }
 // 팔도 순위: rivals start apart and gain 4~9 a review; a town scores its review points plus 6 per tier.
 // The towns in skip (sitting a 포폄 out) are left off.
 const gain=(i,n)=>{let s=0;for(let j=1;j<=n;j++)s+=4+(i*5+j*3)%6;return s};
 function table(n=court().n,skip=[]){
   const c=court();
   const list=[...rivals.map((name,i)=>({name,score:seed[i]+gain(i,n)})),
     ...D.owned().filter(id=>!skip.includes(id)).map(id=>({id,name:D.name(id),score:(c.base[id]?.acc||0)+6*(D.deed(id).rank||0)}))];
   return list.sort((p,q)=>q.score-p.score||!!p.id-!!q.id)
 }
 const rankOf=(list,id)=>list.findIndex(r=>r.id===id)+1;
 // The 팔도 순위 a town holds: the latest 포폄 that ranked it ({r: review, t: its row}), or null before its first.
 // It stands until the next 포폄, whatever 승급 happens meanwhile; a town lost at a 포폄 keeps the one before.
 function placed(id){const list=state.realm.reviews||[];for(let i=list.length-1;i>=0;i--){const t=list[i].towns.find(x=>x.id===id);if(t)return {r:list[i],t}}return null}
 // What lifts each 下 of a town, e.g. '서당 → 학교 · 관청(기와마을부터) → 사송'.
 const lifts=(id,g)=>g.map((x,i)=>x?'':lift[i][0]+(lift[i][1]&&D.tier({id})<D.need(lift[i][1])?'('+D.ranks[D.need(lift[i][1])]+'부터)':'')+' → '+seven[i].slice(0,2)).filter(Boolean).join(' · ');
 function review(){
   // The half-year that just closed: tick() has already counted it in calendar.done.
   const c=court(),done=cal().done,when=at(Math.max(1,done*half)-1),ids=D.owned();
   // A town lost at review time restarts its 下 count and is measured afresh once it is retaken.
   for(const [id,b] of Object.entries(c.base))if(!ids.includes(id)){b.low=0;b.stale=true}
   // A town taken during the half-year that closed sits this 포폄 out (재-04): no grades, no rank, no 환수. Its
   // first full half-year starts now and it is graded at the end of it.
   const rest=ids.filter(id=>(c.base[id]??=facts(id)).join>=done-1);
   const towns=ids.filter(id=>!rest.includes(id)).map(id=>{
     const g=grades(id,c.base[id]),points=g.reduce((s,x)=>s+x,0);
     return {id,name:D.name(id),g,points,grade:points>=10?2:points>=5?1:0}
   });
   c.n++;
   for(const r of towns){
     const b=c.base[r.id];
     b.acc=(b.acc||0)+r.points;b.low=r.grade?0:(b.low||0)+1;
     // Two 下 in a row: the court takes back a tenth of that town's own treasury, then the count restarts.
     if(b.low>=2){const d=D.deed(r.id);r.reclaim=Math.floor(d.hold/10);d.hold-=r.reclaim;b.low=0}
   }
   // 팔도 순위 runs on: the rank before is the one the last 포폄 gave this town (none at its first).
   const after=table(c.n,rest);
   for(const r of towns){r.before=placed(r.id)?.t.after??null;r.after=rankOf(after,r.id);delete c.base[r.id].join;delete c.base[r.id].retaken;Object.assign(c.base[r.id],facts(r.id))}
   for(const id of rest)Object.assign(c.base[id],facts(id));
   const ups=towns.reduce((n,r)=>n+r.g.filter(x=>x===2).length,0),from=c.grade;
   c.up+=ups;
   while(c.grade<5&&c.up>=need[c.grade+1])c.grade++;
   // Each step up: 평판 for every held town, and land gets 5% cheaper per 품계 (dominion.cost).
   let fame=0;for(let g=from+1;g<=c.grade;g++)fame+=2+g;
   if(fame)for(const id of ids){const m=state.villages?.[id]?.trade;if(m)m.fame=Math.min(100,m.fame+fame)}
   const r={n:c.n,year:when.name,half:when.month<=6?'상반기':'하반기',t:Math.floor(cal().t),towns,
     rest:rest.map(id=>({id,name:D.name(id),...(c.base[id].retaken?{retaken:1}:{})})),
     ups,up:c.up,office:[from,c.grade],fame,discount:5*c.grade};
   state.realm.reviews.push(r);if(state.realm.reviews.length>12)state.realm.reviews.shift();
   return r
 }
 // Called from tycoon.tick with the town-clock step. Returns the reviews that closed.
 // A town that joins or re-joins a court already keeping others (taken or retaken in war) gets join = the half-year
 // it came in, and a line saying when its next 포폄 is; the towns a new game or an old save starts with are graded
 // from the first. In the town desk 이방 says the line and only the log keeps it (no late mission line on leaving).
 function tick(dt){
   if(!state?.realm?.lands)return [];
   const c=cal(),k=court(),out=[],ids=D.owned(),setup=!Object.keys(k.base).length;
   for(const [id,b] of Object.entries(k.base))if(!ids.includes(id)){b.low=0;b.stale=true}
   for(const id of ids){
     const b=k.base[id],again=b&&(b.stale||(state.realm.chronicle||[]).some(q=>q.win&&q.rescue&&q.from===id&&q.number>(b.turn||0)));
     if(b&&!again)continue;
     if(again){b.low=0;delete b.stale;Object.assign(b,facts(id));b.retaken=1}
     else{k.base[id]=facts(id);if(setup)continue}
     k.base[id].join=c.done;
     const n=at((c.done+2)*half-1),s=D.name(id)+' · '+(again?'되찾은':'새')+' 고을은 첫 반기를 쉬고 '+n.name+' '+n.month+'월 말 포폄부터 평가받습니다';
     if(!state.academy){log(s,'임무');if(tycoon.editing)whisper(s);else queueNotice(s,'mission')}
   }
   c.t+=dt;weather();
   while(Math.floor(c.t/half)>c.done){c.done++;out.push(review())}
   return out
 }
 // The market hook: a holiday market adds a labelled crowd of about half the guests;
 // the first market of each month carries the season line.
 // A market runs [t, t+60) and may drift from the calendar slots, so it keeps the holiday of the
 // slot it opens in or of the next slot if it covers most of it. m.holiday = {n: year*4+i, wave}
 // makes each holiday fire once per town and year, and tells the caller which wave had it.
 function market(a,add,m,notes){
   const n=at(),slots=n.t-n.w*wave>=wave/2?[n.w,n.w+1]:[n.w],lines=[];
   const hit=slots.map(w=>{const i=feasts.findIndex(f=>f[0]===w%24);return i<0?null:{n:Math.floor(w/24)*4+i,f:feasts[i],year:at(w*wave).name}})
     .find(h=>h&&h.n>(m.holiday?.n??-1));
   if(hit){
     m.holiday={n:hit.n,wave:m.wave};
     const k=Math.min(12,Math.ceil(m.party.length/2));
     for(let i=0;i<k;i++)add(1.9+i*44/k,{role:[0,1,4,1,6,3][i%6],gate:i%4,party:hit.f[2]});
     lines.push(hit.year+' '+hit.f[1]+' 장 · '+hit.f[2]+' '+k+'명이 몰려옵니다.')
   }
   return [...lines,...notes,...(n.half?[]:[n.month+'월 · '+chores[n.si]])]
 }
 const seal=(x,big)=>'<i class="seal s'+x+(big?' big':'')+'">'+stamp[x]+'</i>';
 const ranked=t=>(t.before?t.before+'위 → ':'첫 순위 ')+t.after+'위';
 // The result card. It stays until 닫기 and the town clock waits under it (tycoon.held), as under the 평가 window.
 // A record from before kept no rest towns and no running 上 count (r.up); those lines are left out.
 function card(r,btn){
   const up=r.office[1]>r.office[0],g=r.office[1];
   return '<div class="rvHead"><b>'+r.year+' '+r.half+' 포폄</b><span>관찰사 순력 · 수령칠사</span>'+btn('review:close','닫기')+'</div>'+
    '<div class="rvBody"><div class="rv cols"><b></b><i>총평</i>'+seven.map(s=>'<i>'+s.slice(0,2)+'</i>').join('')+'<small>팔도 순위</small></div>'+
    r.towns.map(t=>'<div class="rv"><b>'+t.name+'</b>'+seal(t.grade,true)+t.g.map(x=>seal(x)).join('')+'<small>'+ranked(t)+'</small></div>'+
      (t.reclaim?'<p>'+t.name+' · 하등이 두 번 이어져 '+t.name+' 금고에서 '+t.reclaim+'전을 환수했습니다.</p>':'')).join('')+
    (r.rest||[]).map(t=>'<div class="rv rest"><b>'+t.name+'</b><span>'+(t.retaken?'되찾은':'새')+' 고을 · 다음 포폄부터</span></div>').join('')+
    r.towns.map(t=>{const s=lifts(t.id,t.g);return s?'<p class="lift">'+t.name+' 下 올리기 · '+s+'</p>':''}).join('')+'</div>'+
    '<p class="promo">'+(up?'승진 · '+offices[r.office[0]]+' → '+offices[g]+' · 평판 +'+r.fame+' · 땅값 '+r.discount+'% 할인':'품계 '+offices[g]+' · 이번 上 '+r.ups+'개')+'</p>'+
    '<p class="lift">上이 쌓이면 승진 · 임기 말 평가에서 품계 단계당 200점'+(r.up!=null&&g<5?' · '+offices[g+1]+'까지 上 '+Math.max(0,need[g+1]-r.up)+'개':'')+'</p>'+
    '<p class="lift">읽는 동안 진행이 멈춥니다 · 닫으면 이어집니다.</p>'
 }
 // 고과 section of the growth panel. The head carries the rank of the last 포폄, so it agrees with the result
 // under it and with the next 포폄's rank before; a town not yet ranked says so, a new town when it starts.
 function panel(a,btn){
   const c=court(),cl=cal(),b=c.base[a.id],seen=placed(a.id),row=seen?.t,last=state.realm.reviews.at(-1);
   const end=(cl.done+1)*half,next=at(end-1),left=Math.ceil((end-cl.t)/wave);
   const first=b?.join!=null&&at(Math.max(b.join+2,cl.done+1)*half-1),kind=b?.retaken?'되찾은 고을':'새 고을',hint=row&&lifts(a.id,row.g);
   return '<h3>고과<span>'+offices[c.grade]+' · '+(first?kind:row?'팔도 '+row.after+'위 / '+(rivals.length+seen.r.towns.length)+'곳':'팔도 순위 매기기 전')+'</span></h3>'+
    (row?'<div class="sevens">'+row.g.map((x,i)=>'<span>'+seal(x)+seven[i].slice(0,2)+'</span>').join('')+'</div>':'')+
    '<p class="income">'+(first?D.name(a.id)+' · '+kind+'은 첫 반기를 쉬고 '+first.name+' '+first.month+'월 말 포폄부터 평가받습니다.':
     row?'지난 포폄 '+seen.r.year+' '+seen.r.half+' · '+stamp[row.grade]+'등 '+row.points+'점<br>팔도 '+ranked(row):
     '아직 포폄 전입니다. 관찰사가 6월과 12월 말에 수령칠사를 매기고, 팔도 순위도 그때 처음 정합니다.')+
    '<br>다음 포폄 '+next.name+' '+next.month+'월 말 · '+left+'장 남음<br>품계 '+offices[c.grade]+
    (c.grade<5?' · '+offices[c.grade+1]+'까지 上 '+(need[c.grade+1]-c.up)+'개':' · 최고 품계')+(c.grade?' · 땅값 '+5*c.grade+'% 할인':'')+'</p>'+
    (hint?'<p class="marketHint">下 올리기 · '+hint+'</p>':'')+
    (last?btn('review:open','포폄 결과 보기','wide'):'')
 }
 return {now,at,dated,growth,days,clock,court,table,tick,market,card,panel,offices,wave,skies,sky,prices,quote}
})();
