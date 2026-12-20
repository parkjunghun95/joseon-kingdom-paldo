'use strict';
// UI helpers use read-only projections of the same town simulation as the field.
function createTownDesk(biz,btn){
 const money=n=>n.toLocaleString()+'전';
 const label=(s,t)=>'<p class="amount"><span>'+s+'</span><strong>'+t+'</strong></p>';
 const choice=content=>'<div class="choice">'+content+'</div>';
 const pill=s=>'<span class="vb">'+s+'</span>';
 const small=(k,n,s)=>btn(k,n,s?'picked':'');
 const hint=s=>'<p class="marketHint">'+s+'</p>';
 const head=(name,status='')=>'<h3>'+name+'<span>'+status+'</span></h3>';
 const badge=k=>'<span class="avatar" style="background-image:url(village/packed/face'+(k>=6?k+2:k)+'.webp)"></span>';
 const phase=(a,g)=>g.reason&&g.state==='pass'?biz.reasons[g.reason]:biz.states[g.state];
 // 기대치: what this guest expects and the 만족 it costs (half a point a point).
 const tenth=n=>Math.round(n*10)/10;
 const expectation=(a,g)=>{const n=tenth(biz.hope?.(a,g)||0);return n>0?'↑ +'+n+' · 만족 −'+tenth(n/2):'보통'};
 function history(q){
  const pages=q.diary||[];
  if(!pages.length)return '';
  return '<div class="personalLog">'+head('단골 수첩',q.visits+'회 방문 · '+money(q.spent))+
   (q.invitedBy||q.introduced?hint([q.invitedBy?q.invitedBy+'의 소개':'',q.introduced?'지인 '+q.introduced+'명 초대':''].filter(Boolean).join('　')):'')+
   pages.map(e=>'<div><span><b>'+e.wave+'차 장날</b>'+(e.points==null?'구매 안 함':'만족 '+e.points+' · '+money(e.amount))+'</span>'+
    '<small>'+(e.purchases.map(o=>biz.short[o.store]+' '+o.shop+'호 '+biz.name({k:o.store},o.item)).join(' → ')||biz.reasons[e.reason]||'방문')+(e.sat?' · 평상 휴식':'')+'</small></div>').join('')+'</div>'
 }
 function workerPast(a,p){
   const r=a.trade.residents.find(q=>q.uid===p.settled);
   return r?'<div class="guestHead neighbor">'+badge(r.kind)+'<div>첫 방문　'+biz.roles[r.role]+'<br>'+(r.wave||1)+'차 장터 이주 신청</div></div>'+history(r):''
 }
 function visitorsBook(a){
   const m=a.trade;
   const pages=[...m.requests,...m.regulars,...m.residents].filter(g=>g.diary?.length);
   const count=pages.length;
   return head('단골 수첩',count+'명')+btn('view:people','사람 목록으로','wide')+
     (count?hint('한 사람당 최근 네 번의 방문을 기록합니다.'):hint('마음에 든 손님이 다음 방문을 약속하면 이곳에 기록이 남습니다.'))+
     pages.map(q=>{
       const g=m.guests.find(g=>g.uid===q.uid),p=a.workers.find(p=>p.settled===q.uid);
       const role=p?'정착 · 일손':q.house?'이사 중':m.requests.includes(q)?'이주 신청':q.due>m.wave+1?q.due+'차 이후 재방문':'재방문 예정';
       const target=p?'worker:'+p.id:g?'track:'+g.id:'';
       const header=badge(q.kind)+q.name+'<span>'+role+'</span>';
       return '<article class="friendLog">'+(target?btn(target,header,'visitorLine'):'<div class="guestHead">'+header+'</div>')+history(q)+'</article>'
     }).join('')
 }
 function customer(a,g){
  if(g.state==='moving'){
    const r=a.trade.residents.find(q=>q.uid===g.uid);
    return '<div class="guestHead">'+badge(g.kind)+'<strong>'+g.name+'</strong>　'+biz.roles[g.role]+'</div>'+
      label('현재 행동','새집으로 이동')+label('보금자리',(biz.site(a,g.home)?.lv===2?'기와집':'초가집')+' '+g.home+'호')+
      hint('도착하면 일손으로 합류합니다. F로 따라가면 정착한 뒤 바로 일터를 지정할 수 있습니다.')+
      btn('cancel','목록으로','wide')+history(r||g)
  }
  const b=biz.site(a,g.target),last=biz.site(a,g.last);
  return '<div class="guestHead">'+badge(g.kind)+'<div><strong>'+g.name+'</strong>　'+biz.roles[g.role]+'<br>'+g.from+'에서 온 '+g.visits+'번째 방문</div></div>'+
   (g.friend||g.party?hint(g.friend?g.friend+'의 추천으로 왔습니다.':g.party+' 일행입니다.'):'')+
   label('현재 행동',phase(a,g))+label('목적지',b?biz.short[b.k]:g.bench?'평상':g.state==='leave'?biz.exitName(a,g):g.state==='moving'?'보금자리':last?biz.short[last.k]:'장터')+
   label('찾는 상품',biz.catalog[g.wish]?.food||'이사')+
   (b?label('고른 상품',biz.name(b,g.item)+' · '+g.price+'전'):'')+
   label('남은 돈',money(g.purse))+label('기다린 시간',Math.floor(g.wait)+'초 / '+Math.round(g.maxWait||g.patience||0)+'초')+
   label('이번 장 지출',money(g.spentToday))+label('누적 거래',money(g.spent))+label('기대',expectation(a,g))+
   // 건-16: a 화단 farther off gave part of its +5 (an old save keeps garden:true, the whole of it).
   (g.garden||g.rested?hint([g.garden?'화단 +'+Math.round(5*g.garden)+(g.garden<1?' ('+Math.round(100*g.garden)+'%)':''):'',g.rested?'평상에서 쉬어 +5':''].filter(Boolean).join(' · ')):'')+
   (g.orders?label('만족도',g.satisfaction+' / 100'):'')+
   choice((b?btn('site:'+b.id,'가게 찾기'):'')+btn('cancel','목록으로'))+(g.diary?.length?history(g):'')
 }
 function inventory(a,b){
  // 건-16: a partner or 화단 farther off gives part of its effect; the share shows after it.
  const n=biz.count(b),q=biz.incoming(a,b),bonus=biz.partners(a,b),seen=biz.appeal(a,b),far=w=>w<1?' ('+Math.round(w*100)+'%)':'';
  // An inn lists rice and only the dishes it can serve now: on the shelf, on the way or in the bag.
  const menu=biz.types[b.k].filter(k=>b.k!=='inn'||k==='rice'||b.shelf[k]||biz.inbound(a,b,k)||state.bag[k]);
  const keep=biz.types[b.k].filter(k=>biz.kept[k]).map(k=>goods[k]+' '+biz.kept[k]);
  return '<div class="displaySummary"><span>진열 <b>'+n+'/'+biz.capacity(b)+'</b></span><span>운반 <b>'+q+'</b></span><span>예약 <b>'+biz.reserved(a,b)+'</b></span></div>'+
   '<div class="shelves">'+menu.map(k=>{
     const avail=biz.free(a,b,k),possible=!!state.bag[k]&&!b.paused&&biz.space(a,b)>0;
     return '<div>'+icon(k)+'<span>'+biz.name(b,k)+' <b>'+(b.shelf[k]||0)+'</b> <small>'+biz.price(b,k,a)+'전</small></span>'+
      btn('supply:'+k,'출고',possible?'':'low')+btn('bulk:'+k,'×5',possible?'':'low')+btn('take:'+k,'회수',avail?'':'low')+'</div>'
   }).join('')+'</div>'+
   '<div class="priceCtrl"><span>가격</span>'+[-1,0,1].map((n,i)=>small('price:'+n,['저렴','보통','고급'][i],n===b.priceStep)).join('')+'</div>'+
   // 곳간에서 채우기: on unless switched off (an old save reads on); a 수동 출고 shop takes only what is sent by hand.
   (b.manual?'<button data-v="restock" class="wide low" disabled>곳간에서 채우기 · 수동 출고 중</button>':btn('restock','곳간에서 채우기 · '+(b.restock===false?'끔':'켬'),'wide'+(b.restock===false?'':' picked')))+
   choice(btn('intake',b.manual?'수동 출고':'수확분 받기',b.manual?'':'picked')+(b.lv===2?btn('hands','점원 '+biz.clerks(b)+'명'):'')+btn('view:book','장부'))+
   streets.card(a,b)+hint((biz.restocks(b)?'품목마다 진열이 2개 밑이면 일꾼이 곳간에서 5개까지 채웁니다'+(keep.length?'(곳간에 군량 몫 '+keep.join('·')+'개는 남김)':'')+'. ':'')+'출고는 1개, ×5는 최대 5개를 배달합니다. 회수는 예약 전 물량만 가능합니다.'+(b.lv===2||b.k==='salon'?' 둘째 점원은 건당 3전입니다.':''))+
   (bonus.length?hint('함께 찾는 곳　'+bonus.map(p=>biz.short[p.k]+far(p.w)).join(' · ')):'')+
   hint([seen.garden?'화단 · 만족 +'+Math.round(5*seen.garden)+far(seen.garden):'',seen.rest?(seen.pavilion?'정자':'평상')+' · 대기 +'+ +seen.rest.toFixed(1)+'초':''].filter(Boolean).join('　'))
 }
 // 숙련: the next mark in uses, the free rank-up once it is reached, and the points on 솜씨 · 이름값 · 곳간.
 // A 객주 has no shelf: its 곳간 shows shut, and 솜씨 · 이름값 read as 1전 more a lodger.
 function mastery(b){
  const next=biz.rankSteps[b.rank-1],p=b.perks,spare=biz.spare(b),lodge=!biz.shop(b);
  const stage=b.rank>=5?'최고 숙련':biz.rankReady(b)?'숙련 올리기 ▲':'다음까지 '+(next-b.uses)+'회';
  return '<h4>숙련 '+b.rank+'단 · '+stage+'</h4>'+(biz.rankReady(b)?btn('rankup','숙련 올리기 ▲　무료 · 보너스 점 +2','wide picked'):'')+
   // The row says what one point buys (pointer over it); the line under it, the points left and what they give now.
   '<div class="choice" data-tip="'+(lodge?'솜씨 · 이름값 1점마다 숙박비 1명당 +1전 · 곳간 없음':'솜씨 1점: 만족 +2 · 이름값 1점: 고를 때 +3 · 곳간 1점: 진열 +1')+' · 칸마다 4점까지">'+
    [['craft','솜씨'],['name','이름값'],['store','곳간']].map(([k,n])=>lodge&&k==='store'?'<button data-v="perk:store" class="low" disabled>곳간 · 없음</button>':btn('perk:'+k,n+' '+p[k]+'/4',spare&&p[k]<4?'':'low')).join('')+'</div>'+
   hint('남은 보너스 점 '+spare+'　·　지금 효과 '+(lodge?'숙박비 1명당 +'+(p.craft+p.name)+'전':'만족 +'+2*p.craft+' · 고를 때 +'+3*p.name+' · 진열 +'+p.store))
 }
 function delivery(a,b,key){
  const shop=biz.site(a,b.routeTo),crop=b.k!=='workshop';
  const choices=a.sites.filter(o=>biz.shop(o)&&biz.types[o.k].includes(key));
  const isReady=o=>biz.running(o)&&!o.manual;
  // An inn takes two of each new ingredient unasked: show that room rather than its whole shelf.
  const held=o=>(o.shelf[key]||0)+biz.inbound(a,o,key),cap=o=>held(o)+biz.par(a,o,key);
  const reason=o=>o.phase==='build'?'공사 중':o.paused?'휴업':o.manual?'수동':!biz.space(a,o)?'가득 참':isFinite(cap(o))?goods[key]+' '+held(o)+'/'+cap(o):'여유 '+biz.space(a,o);
  const title=o=>biz.short[o.k]+' '+o.id+'호';
  const info=shop?title(shop)+' · '+(!choices.includes(shop)?'품목 다름':reason(shop)):'빈 매대 우선';
  return '<div class="supplyRoute"><div class="priceCtrl"><span>판매분</span>'+
    (crop?['없음','보통','최대']:['보관','','전량']).map((s,i)=>s?small('share:'+i,s,b.share===i):'').join('')+'</div>'+
   (b.share?label(goods[key]+' 납품',info)+
    '<div class="supplyOpts">'+small('deliver:0','자동',!shop)+choices.map(o=>small('deliver:'+o.id,title(o),o===shop)).join('')+'</div>'+
    hint(shop?(!choices.includes(shop)||!isReady(shop)?'납품을 받지 못해 소지품에 보관합니다.':'지정한 가게에만 보냅니다. 남은 물량은 보관합니다.'):choices.length?'가게를 지정하면 그곳에만 보냅니다.':'받아 줄 가게가 없어 소지품에 보관합니다.'):hint('생산한 물건을 모두 소지품에 보관합니다.'))+'</div>'
 }
 function housing(a,b){
  const r=a.trade.residents.filter(q=>q.house===b.id);
  return label('이주 자리',biz.houseRoom(a,b)+'자리 남음')+(r.length?hint(r.map(q=>q.name+(q.arrived?'':' (오는 중)')).join(' · ')):'')+
   (a.trade.requests.length&&biz.houseRoom(a,b)>0?btn('settle:'+a.trade.requests[0].uid,a.trade.requests[0].name+' 맞이하기','wide picked'):btn('view:people','이주 신청 보기','wide'))
 }
 function invitation(a,b){
   return '<h4>다음 장에 보낼 초청장</h4><div class="invite">'+biz.roles.map((name,i)=>small('invite:'+i,name+'<br><small>'+biz.catalog[biz.preferences({role:i})[0]].food+'</small>',b.invite===i)).join('')+'</div>'+
     btn('invite:-1','초청 중지','wide'+(b.invite<0?' picked':''))+hint('초청한 손님도 물건과 가격, 기다릴 시간을 따져 보고 구매합니다.')
 }
 function festival(a){
   const f=biz.forecast(a),m=a.trade;
   const who=biz.catalog[biz.preferences({role:f.party.role})[0]].food;
   const item=biz.preferences({role:f.party.role})[0];
   const outlets=a.sites.filter(s=>biz.running(s)&&biz.types[s.k].includes(item));
   const available=outlets.reduce((n,b)=>n+biz.free(a,b,item),0);
   const shipping=m.freight.filter(t=>t.item===item&&outlets.some(b=>b.id===t.to)).reduce((n,f)=>n+f.qty,0);
   const store=outlets.find(b=>biz.space(a,b)>0);
   return head('특별 장날',m.event?m.wave+'차 진행 중':f.festival+'차 예정')+
    label('찾아올 일행',f.party.title+' 3명')+label('선호 상품',who+' · 3인분')+
    label('예약 전 재고',available+'개 · 운반 중 '+shipping+'개')+
    (store?btn('site:'+store.id,biz.short[store.k]+' '+store.id+'호 · '+goods[item]+' 준비','wide'):outlets.length?'':hint('시전을 지으면 이 상품을 내놓을 수 있어요.'))+
    hint(m.event?'개장 17초 뒤부터 도착합니다. 다른 손님들이 먼저 살 수도 있습니다.':f.ready?'다음 특별 장날까지 평판 8 이상을 유지하세요.':'평판 8 이상이면 세 장마다 일행이 찾아옵니다. 만족한 손님 한 명당 평판이 3씩 오릅니다.')+
    (m.event?label('이번 '+m.event,(m.period.special||0)+' / 3명 구매'):'')+
    head('게시판 초청',f.next+'차 장터')+
    (f.board?label('초청 손님',biz.roles[f.board.invite]+' 2명')+btn('site:'+f.board.id,'초청 변경','wide'):hint('게시판을 지어 손님을 초대할 수 있습니다.'))+
    (m.promotion?label('이번 '+m.promotion+' 초청',(m.period.invited||0)+' / 2명 구매'):'')+
    head('성문에 걸린 등',biz.ribbons.filter((_,i)=>m.ribbons&(1<<i)).length+' / 4')+
    biz.ribbons.map(([name,token,desc],i)=>'<div class="ribbon '+(m.ribbons&(1<<i)?'won':'')+'"><img src="village/light'+i+'.webp"><span><b>'+name+'　·　'+token+'</b><br>'+(m.ribbons&(1<<i)?'성문 앞에 밝힌 등입니다.':desc)+'</span></div>').join('')
 }
 function compare(a,chart){
  const m=a.trade;
  if(!m.wave)return hint('개장하면 진열 수량, 가게 위치, 일하는 점원 수를 기록합니다. 장날별 구매 인원과 매출을 비교해 보세요.');
  const rows=[{...m.period,wave:m.wave,theme:m.event},...m.history];
  const top=Math.max(1,...rows.map(h=>h.coins));
  const focus=rows.find(h=>h.wave===+chart.slice(7))||rows[0];
  const cards=rows.map(h=>{
    const loss=Object.entries(h.missed).sort((a,b)=>b[1]-a[1])[0];
    const open=h.wave===m.wave&&m.time<m.until;
    const pending=m.guests.some(g=>g.originWave===h.wave&&!['rest','leave','moving','pass'].includes(g.state));
    const note=loss?.[1]?biz.reasons[loss[0]]+' '+loss[1]+'명':open||pending?'집계 중':'이탈 없음';
    return btn('tab:compare'+h.wave,
     '<span><b>'+h.wave+'차'+(open?' 진행 중':'')+'</b>구매 '+h.buyers+'/'+h.arrivals+'명<strong>'+money(h.coins)+'</strong></span>'+
     '<i><em style="width:'+100*h.coins/top+'%"></em></i>'+
     '<span>만족 '+h.likes+'명　재방문 '+h.regulars+'명<small>'+note+'</small></span>',
     'periodRow'+(h===focus?' current':''))
  }).join('');
  const opening=focus.opening;
  const info=opening?.length?opening.map(b=>{
   const price=['저렴','보통','고급'][b.price+1];
   return '<div class="opening">'+label(biz.short[b.k]+' '+b.id+'호 ('+b.x+', '+b.y+')'+(b.face===2?' ↘':b.face===1?' ↙':''),money(focus.byShop[b.id]||0))+
    '<small>진열 '+b.stock+'개　점원 '+b.clerks+'명　'+price+'</small></div>'
  }).join(''):hint('이 장에는 개장 당시의 기록이 없습니다.');
  return '<h4>장날별 실적</h4>'+cards+'<h4>'+focus.wave+'차 개장 당시'+(focus.theme?' · '+focus.theme:'')+'</h4>'+info+
    hint('한 줄을 누르면 개장 때의 가게와 각 가게의 매출을 봅니다. 늦은 결제도 손님이 들어온 장에 더합니다.')
 }
 // The realm's combo book. Hidden combos show only their hint line, and what the 비결 장수 told of them (peddler.js).
 function combos(a){
  const all=streets.combos,n=all.filter(streets.known).length;
  return head('찾은 조합 '+n+' / '+all.length)+peddler.entry(a,btn)+all.map(c=>{
   const bad=c.points<0?' bad':'',told=peddler.clue(c);
   return streets.known(c)?'<div class="combo'+bad+'"><span><b>'+c.name+'</b><small>'+streets.parts(c)+'</small></span><strong>'+(bad?'−'+(-c.points):'+'+c.points)+'</strong></div>':
    '<div class="combo hidden'+bad+'"><span><b>???</b><small>'+c.hint+'</small>'+(told?'<em class="clue">✧ '+told+'</em>':'')+'</span></div>'
  }).join('')+hint('반경 안에 구성 건물이 모두 모이면 조합이 섭니다. 처음 세운 조합은 모든 고을에 공개되고 평판 +5를 받습니다. 냄새와 소음은 점수를 깎습니다.')
 }
 // Seven role bars: level, progress to the next step and the purse bonus.
 function roleBars(a){
  const xp=a.trade.roleXp;
  return '<h4>손님 역할 · 추가 손님 +'+biz.extraGuests(a)+'</h4>'+biz.roles.map((name,r)=>{
   const lv=biz.levelOf(xp[r]),from=biz.steps[lv-2]||0,to=biz.steps[lv-1];
   return '<div class="lost roleBar"><span>'+name+'</span><div><i style="width:'+(to?100*(xp[r]-from)/(to-from):100)+'%"></i></div><b>'+lv+'단계 +'+8*(lv-1)+'%</b></div>'
  }).join('')
 }
 // The guest book: rare guests met anywhere in the realm (the rest ？？？) and this town's named regulars,
 // also while one is at the market: a returning guest leaves the regulars list for the length of the visit.
 function guestbook(a){
  const m=a.trade,seen=state.realm.guestbook?.rare||{},met=biz.rares.filter(r=>seen[r.id]).length;
  const named=[...m.bonds,...m.requests,...m.regulars,...m.guests.filter(g=>g.visits>1),...m.residents].filter((q,i,all)=>all.findIndex(o=>o.uid===q.uid)===i);
  return head('손님 도감','귀한 손님 '+met+' / '+biz.rares.length)+biz.rares.map(r=>{
    const s=seen[r.id];
    return s?'<div class="combo"><span><b>'+r.name+'</b><small>'+biz.roles[r.role]+' · '+(s.carried?'지난 판에서 만남':(places[s.town]?.[0]||s.town)+' '+s.wave+'차 첫 방문')+' · '+s.visits+'회</small></span><strong>지갑 ×3</strong></div>':
     '<div class="combo hidden"><span><b>？？？</b><small>'+biz.roles[r.role]+' 손님 4단계 · 평판 40</small></span></div>'
   }).join('')+
   '<h4>이름 단골 '+named.length+'명 · 단골 맺음 '+m.bonds.length+'명</h4>'+
   (named.length?named.map(q=>{
     // A bonded regular is listed from the bond; the expectation lives on the guest or the regulars list.
     const bond=m.bonds.find(o=>o.uid===q.uid),like=bond||biz.liking(q),hope=[...m.guests,...m.regulars,...m.requests,...m.residents].find(o=>o.uid===q.uid&&o.expect>0)?.expect;
     return '<div class="combo'+(bond?'':' hidden')+'"><span><b>'+q.name+'</b><small>'+biz.roles[q.role]+' · 좋아하는 곳 '+biz.short[like.shop]+' 숙련 '+like.rank+'단'+(hope?' · 기대 +'+hope+' ↑':'')+'</small></span><strong>'+(bond?'단골 맺음':'')+'</strong></div>'
   }).join(''):hint('마음에 든 손님이 다음 방문을 약속하면 이름 단골이 됩니다.'))+
   hint('귀한 손님은 그 역할 손님이 4단계 이상이고 평판이 40 이상이면 장마다 가끔 찾아옵니다. 이름 단골이 좋아하는 가게를 요구 숙련 이상에서 이용하면 단골을 맺고 선물을 한 번 줍니다. 만족한 손님은 다음에 더 기대합니다(기대 1마다 만족 −0.5).')
 }
 function report(a,chart){
  const m=a.trade,c=m.period,u=m.total;
  const tabs=('<div class="choice ledgerTabs">'+[['report','장세'],['history','매출'],['compare','비교'],['festival','장날'],['events','소식'],['combos','조합'],['guests','도감'],['annals','연대기']].map(([k,n])=>small('tab:'+k,n,chart.startsWith(k))).join('')+'</div>');
  const noSale=Object.values(c.missed).reduce((a,b)=>a+b,0);
  const when=m.wave?m.wave+'차 장터':'장터 준비';
  const sales=a.sites.filter(b=>biz.shop(b)&&b.phase==='done');
  const result=head(when,'평판 '+m.fame+' / 100')+
   '<div class="turnover"><span>이번 장 매출</span><b>'+money(c.coins)+'</b></div>'+
   '<div class="meters">'+[['방문',c.arrivals],['구매',c.buyers],['만족',c.likes],['이탈',noSale]].map(([key,n])=>'<div>'+key+'<b>'+n+'</b></div>').join('')+'</div>'+tabs;
  if(chart.startsWith('compare'))return result+compare(a,chart);
  if(chart==='festival')return result+festival(a);
  if(chart==='combos')return result+combos(a);
  if(chart==='guests')return result+guestbook(a);
  if(chart==='annals')return result+gazette.annals();
  if(chart==='events')return result+'<div class="journal">'+(m.book.map(q=>'<p><b>'+q.tag+'</b>'+q.msg+'</p>').join('')||hint('첫 가게가 열리면 이곳에 입고, 결제, 이탈과 재방문이 기록됩니다.'))+'</div>';
  if(chart==='history')return result+
   label('이번 장 품삯',money(c.fees))+label('이번 장 세금',money(c.tax||0))+label('이번 장 수령액',money(c.coins-c.fees-(c.tax||0)))+
   label('누적 매출',money(a.sold))+label('누적 품삯',money(u.fees))+label('누적 세금',money(u.tax||0))+
   (m.priorGross?label('누적 중 이전 매출',money(m.priorGross)):'')+
   label(m.priorGross?'새 장부 판매 수량':'누적 판매 수량',(u.units??u.orders)+'개')+'<div class="businessList">'+sales.map(b=>btn('site:'+b.id,biz.short[b.k]+' '+b.id+'호 <span>'+money(b.sales)+'</span>')).join('')+'</div>'+
   (m.records?.top?label('흑자 연속',m.records.streak+'장 · 최장 '+m.records.best+'장')+label('최고 매출',money(m.records.top.coins))+hint('최고 매출 장 · '+m.records.top.wave+'차 · '+m.records.top.when):'')+
   head('지난 장 비교')+(m.history.length?m.history.map(h=>label(h.wave+'차 · '+h.arrivals+'명 방문',h.buyers+'명 구매 · '+money(h.coins))).join(''):hint('장이 끝나면 최근 네 차례의 기록을 봅니다.'))+
   hint('수령액은 매출에서 품삯과 세금을 뺀 금액입니다. 고을 금고와 징수는 성장 탭에서 확인하세요.');
  const most=Object.entries(c.missed).sort((a,b)=>b[1]-a[1])[0];
  const advice={far:'손님이 지나는 길 쪽으로 가게를 옮기거나 입구에 돌길을 내세요.',queue:'가게를 증축하고 둘째 점원을 두세요.',empty:'수확분을 더 보내거나 소지품에서 출고하세요.',price:'판매 가격을 한 단계 낮춰 보세요.',closed:'손님이 도착하기 전에 가게를 다시 여세요.',rain:'비 오는 달엔 나들이객이 덜 옵니다. 날이 개면 다시 늘어납니다.',road:'가게 입구와 큰길 사이를 비워 주세요.'};
  // 시세 of the goods the shops sell, only those away from their usual price.
  const rates=Object.keys(biz.catalog).map(k=>[k,Math.round(100*almanac.quote(k))]).filter(([,n])=>n!==100);
  return result+
   label('흥',m.nanjang>0?'난장 '+m.nanjang+'장 남음':Math.floor(m.heung||0)+' / 100')+
   label('시세',rates.length?rates.map(([k,n])=>goods[k]+(n>100?' ▲':' ▼')+Math.abs(n-100)+'%').join(' · '):'모두 보통')+
   label('재방문 · 소개',c.regulars+'명 · '+c.companions+'명')+
   label('다음 장을 기약한 손님',m.regulars.length+'명')+
   (m.event?hint('오늘의 손님 · '+m.event+'　'+(c.special||0)+'명 구매'):biz.forecast(a).festival===m.wave+1?hint('다음 장에 '+biz.forecast(a).party.title+' 세 명이 찾아옵니다. 평판 8 이상이 필요합니다.'):'')+
   '<h4>그냥 지나친 이유</h4>'+Object.entries(biz.reasons).map(([key,title])=>'<div class="lost"><span>'+title+'</span><div><i style="width:'+100*c.missed[key]/Math.max(1,noSale)+'%"></i></div><b>'+c.missed[key]+'명</b></div>').join('')+
   hint(!sales.length?'시전, 약방, 주막, 기방 중 한 곳을 지어야 장이 열립니다.':most[1]?advice[most[0]]:'마음에 든 손님은 다음 장에 지인을 데려옵니다.')+
   (Object.keys(c.requests).length?label('놓친 주문',Object.entries(c.requests).map(([k,n])=>biz.catalog[k].food+' '+n).join(' · ')):'')+
   roleBars(a)+
   '<h4>찾아오는 손님</h4>'+m.guests.slice(-4).map(g=>btn('track:'+g.id,g.name+' · '+biz.roles[g.role]+'<span>'+phase(a,g)+'</span>','visitorLine')).join('')+
   (m.guests.length>4?btn('view:people','모두 보기','wide'):'')
 }
 function people(a){
  const m=a.trade,rooms=a.sites.reduce((n,b)=>n+biz.houseRoom(a,b),0);
  const guests=m.guests.filter(g=>g.state!=='moving');
  return head('이주 신청 '+m.requests.length+'명','빈자리 '+rooms)+
   (m.requests.length?m.requests.map(r=>'<div class="petitionCard">'+badge(r.kind)+'<span>'+r.name+' · '+r.visits+'회 방문<br>'+money(r.spent)+' 소비</span>'+btn('settle:'+r.uid,'허락',rooms?'picked':'low')+btn('defer:'+r.uid,'보류')+'</div>').join(''):'')+
   hint(m.requests.length&&!rooms?'초가집을 짓거나 기와집으로 증축해 자리를 내주세요.':'만족도 70 이상이 두 번이면 정착을 청합니다. 집마다 한 자리, 증축 후 두 자리입니다.')+
   m.guests.filter(g=>g.state==='moving').map(g=>btn('track:'+g.id,badge(g.kind)+g.name+'<span>새집으로 이동　〉</span>','visitorLine')).join('')+
   btn('tab:visitors','단골 수첩　·　방문 기록','wide')+
   '<h4>손님 '+guests.length+'명</h4>'+guests.map(g=>btn('track:'+g.id,badge(g.kind)+g.name+' · '+biz.roles[g.role]+'<span>'+phase(a,g)+'</span>','visitorLine')).join('')+
   (guests.length?'':hint('가게를 열면 성문과 큰길에서 손님이 옵니다.'))+
   '<h4>일손 '+a.workers.length+'명</h4>'+a.workers.map(p=>btn('worker:'+p.id,(p.settled?badge(p.look):'')+p.name+(p.settled?' · 정착':p.rank?' · '+p.rank:'')+'<span>'+(p.freight?'가게로 배달':p.civic?'마을 공사':p.job?'일하는 중':'산책 중')+'</span>','visitorLine')).join('')
 }
 return {customer,workerPast,visitorsBook,inventory,mastery,delivery,housing,invitation,report,people}
}
