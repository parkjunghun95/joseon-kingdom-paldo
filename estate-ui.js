'use strict';
// Desks read the same deed, order book and roster as the simulation.
function createEstateDesk(btn){
 const D=dominion,A=armory;
 const line=(title,amt)=>'<h3>'+title+'<span>'+amt+'</span></h3>';
 const note=s=>'<p class="marketHint">'+s+'</p>';
 const stats=s=>'<p class="income">'+s+'</p>';
 const button=(act,title,selected=false)=>btn(act,title,'wide'+(selected?' picked':''));
 const next=['주막 · 약방 · 탄광과 공방을 열어요.','집을 기와집으로 고치고 기방과 군영을 지어 보세요.','성벽 밖 땅이 열리고 이웃 영지로 출정할 수 있어요.'];
 // room(aim): what the aimed parcel really opens, counted on the board as it stands (tycoon.js).
 function growth(a,aim,room){
   const d=D.deed(a.id),c=D.count(d),r=d.rank,lots=D.deedsOf(a.id);
   // 임기 first: the 어사's 평가 기준 is in view from the first year without scrolling.
   let h=term.panel(btn)+line('고을 확장',c+'/'+lots.length+'필지')+
    '<div class="parcels">'+lots.map(([, ,label],i)=>btn('parcel:'+i,label+(d.land&(1<<i)?' ✓':''),i===aim?'picked':d.land&(1<<i)?'purchased':'')).join('')+'</div>';
   if(c===lots.length)h+=stats('마을 경계까지 모두 샀습니다. '+(r<3?'읍성으로 키우면 성벽 밖 땅이 열리고 이웃 고을을 공략할 수 있습니다.':A.targets(a.id).length?'군영에서 이웃 거점에 출정할 수 있습니다.':'접경지 확보 완료 · 전황 기록에서 다른 영지로 이동할 수 있습니다.'));
   else if(aim!==-1){
     const why=D.expandReason(a,aim);
     h+=note(lots[aim][2]+' · 지도 위 금빛 구역<br>'+(why||room(aim)))+
       button('buyland:'+aim,lots[aim][2]+' 매입　'+D.cost(a)+'전',!why)
   }else h+=note('지도에서 경계 말뚝이 있는 땅을 고르세요. 다음 땅값은 '+D.cost(a)+'전입니다.');
   // 승급 신청: conditions once met stay met; the step waits for the player's click.
   if(r<3){
     const need=D.needs(a);
     h+=line(D.ranks[r+1]+' 승급',need.filter(([ok])=>ok).length+'/'+need.length)+'<div class="deedList">'+need.map(([ok,title])=>'<span class="'+(ok?'done':'')+'">'+(ok?'✓':'◇')+'　'+title+'</span>').join('')+'</div>'+note(next[r])+
      (D.ready(a)?button('promote',D.ranks[r+1]+' 승급 신청',true):'')
   }
   else h+=button('cabinet:march','군영에서 원정 준비　J',true);
   return h+line('고을 금고',d.hold+'전')+stats('장터 세율 '+state.tax+'% · 누적 세수 '+d.levy+'전<br>회수 '+d.taken+'전 · 빼앗긴 세금 '+d.stolen+'전')+
     (D.spendable(d)>0?button('levy','여유 세금 '+D.spendable(d)+'전 받기'):note('최대 40전은 수비용으로 남겨 둡니다. 전투에 지면 금고의 세금을 빼앗깁니다.'))+
     almanac.panel(a,btn)+insim.entry(btn)
 }
 function military(a){
   const m=A.stateOf(),d=D.deed(a.id),fallen=d.fallen;
   let h=line(fallen?'성문이 닫혔습니다':'군영',D.name(a.id)+' · '+D.ranks[d.rank]);
   if(fallen)return h+note('공사와 영업이 멈췄습니다. 의병만으로도 탈환에 나설 수 있습니다. 건물과 주민은 그대로 남습니다.')+button('cabinet:march','의병 소집 · 탈환전',true);
   h+='<div class="estRoster">'+[['council','leaders','비변사','장수 '+Object.keys(m.leaders).length+'명 · 출전 '+m.active.length+'/3'],['barracks','army','병영','출전 '+A.company().length+'부대 · 군량 '+m.rations],['shipyard','fleet','조선소','가동 '+A.readyFleet().length+'척 · 승선 '+m.army.filter(u=>u.ship).length+'부대']].map(([k,s,n,body])=>btn('cabinet:'+s,'<img src="village/'+k+'.webp" alt=""><span><b>'+n+'</b><small>'+(A.built(k)?body:a.sites.some(x=>x.k===k)?'공사 중':D.lock(a,k)?D.ranks[D.need(k)]+'부터 건설':'지을 수 있음')+'</small></span>')).join('')+'</div>';
   const strength=water=>A.rate(A.column(water));
   h+=stats('육전 전력 '+strength(false)+'　·　해전 전력 '+strength(true)+'<br>다스리는 고을 '+D.owned().length+'곳 · 바닷길 '+Object.keys(m.posts).length+'곳');
   h+=button('cabinet:march','함락전 · 모의 훈련　J',true);
   // 토벌 on the town desk, where its clock runs: who is out and for how long, or what to do first.
   const out=Object.keys(m.leaders).find(k=>m.leaders[k].away);
   h+=button('cabinet:bounty',out?'토벌 중 · '+A.heroes[out][0]+' · '+A.bounties[m.leaders[out].away.job][0]+' · 마을 시계 '+Math.ceil(m.leaders[out].away.left)+'초':
     '토벌 · '+(Object.keys(m.leaders).length?'장수를 보내 돈과 경험치 얻기':'비변사에서 장수를 영입하세요'));
   if(d.rank<3)h+=note('모의 훈련은 군량이 들지 않습니다. 실제 출정은 읍성부터 열립니다.')+button('view:growth','승급 조건 보기');
   return h+line('보급 기록','고을 생산')+stats('석탄 '+d.mined+'개 · 군수품 '+d.made+'개<br>사냥으로 얻은 석탄 '+(state.realm.fieldCoal||0)+'개')+
     note('대장간에서 무기를 만들거나 대상전에서 구하세요. 병영은 같은 병종의 훈련을 공유하고, 살아 돌아온 부대는 따로 숙련을 쌓습니다.')+
     line('전쟁 위험',d.losses?'한 번 더 지면 함락':'금고 '+d.hold+'전')+note('패하면 이 고을의 세금을 잃습니다. 두 번 연달아 지면 함락됩니다. 의병을 모아 되찾을 수 있습니다.')
 }
 // A new settler can become the first craftsman. Link the economic
 // decisions to the same prerequisites used for a march.
 function founding(a){
   const d=D.deed(a.id),tier=d.rank,lots=D.count(d);
   const growth=(name,text)=>[name,text,'성장 보기','view:growth'];
   const site=k=>a.sites.find(s=>s.k===k);
   if(D.ready(a))return [D.ranks[tier+1]+' 승급 신청','조건을 모두 채웠습니다. 신청하면 '+D.ranks[tier+1]+'이 됩니다.','승급 신청','promote'];
   // Past the four inner parcels the next deed lies beyond the old wall (읍성 board, 8 parcels).
   const mayBuy=lots<D.deedsOf(a.id).length&&tier>=[0,1,2,2,3,3,3,3][lots],full=a.sites.length>=4+3*Math.min(lots,4)+5*Math.max(0,lots-4);
   const expand=()=>lots<4?growth('터 넓히기','방향을 정해 땅을 사세요. 다음 땅값은 '+D.cost(a)+'전입니다.'):
     growth('성 밖 넓히기','안쪽 땅을 산 쪽부터 성벽 밖 바깥 땅을 살 수 있어요. 다음 땅값은 '+D.cost(a)+'전입니다.');
   const pending=(k,name,text)=>{
     const s=site(k);
     if(s)return s.phase==='build'?[name+' 공사','공사 중인 건물을 눌러 일손을 먼저 배정할 수 있어요.','공사 보기','site:'+s.id]:null;
     if(mayBuy&&full)return expand();
     return [name+' 짓기',text,name+' 고르기','plan:'+k]
   };
   if(!tier)return growth('장터마을로',D.required(a)+' 조건을 채워 다음 건물을 열어 보세요.');
   if(!lots)return expand();
   if(!site('wood')&&(state.bag.timber||0)<3)
     return pending('wood','목재소','일손이 통나무를 다듬어 건설용 목재를 나릅니다.');
   if(tier===1){
     return pending('stall','시전','주막과 가까운 곳에 시전을 두면 두 가게 모두 조합 점수가 올라요.')||
       pending('inn','주막','시전 근처에 주막을 놓고 두 가게의 조합 점수를 확인해 보세요.')||
       growth('기와마을로',D.required(a)+' 조건을 채워 기방과 군영 건설을 여세요.')
   }
   if(tier===2){
     if(lots<2)return expand();
     const plant=pending('barracks','병영','무기를 지급해 보병·창병·기병·궁병·조총병을 모집해 보세요.');
     if(plant)return plant;
     if(!A.built('council'))return pending('council','비변사','장수를 영입해서 대장으로 삼고 무기와 갑옷을 골라 주세요.')||growth('읍성으로','비변사를 운영할 수 있게 준비해 주세요.');
     if(lots<4)return expand();
     return growth('읍성으로',D.required(a)+' 조건을 채우면 성벽 밖 땅이 열리고 이웃 영지로 출정할 수 있어요.')
   }
   if(mayBuy&&full)return expand();
   const target=A.targets(a.id)[0];
   if(!target)return ['접경지 확보','전황 기록에서 다른 고을을 골라 새 길을 여세요.','영지 보기','cabinet:record'];
   const [why,where]=A.checklist(a,target);
   if(where?.startsWith('tab:'))return ['첫 출정 준비',why,'군영 보기','cabinet:'+where.slice(4)];
   if(why)return ['출정 준비',why,'준비 상황','cabinet:march'];
   const water=A.sea(a.id,target),strength=A.rate(A.column(water));
   return [water?'함대 출항':'육군 출정',A.label(target)+' 방면 · 아군 전력 '+strength+' / 권장 전력 '+A.foe(a.id,target)+' · 세금 '+d.hold+'전이 걸려 있어요.','군영도 보기','cabinet:march']
 }
 function smith(a,b){
   const waiting=b.queue>0,job=b.paid?goods[b.output]+' 제작·운반 중':'';
   const missing=waiting?A.shortage(Object.fromEntries(Object.entries(D.materials(b)).map(([k,n])=>[k,n*b.queue]))):[];
   const buy=missing.map(([k,n])=>button('supplydesk:'+k,goods[k]+' '+(n-A.free(k))+'개 부족　·　대상전 〉',true)).join('');
   return streets.card(a,b)+line('제작 주문',(job||'')+(waiting?'　'+goods[b.order]+' × '+b.queue:''))+
     buy+'<div class="smithList">'+Object.entries(D.recipes).map(([k,r])=>btn('forge:'+k,icon(k)+'<span><b>'+goods[k]+'　'+(state.bag[k]||0)+'</b><small>'+A.material(r)+'</small></span>',waiting&&k===b.order?'picked':'')).join('')+'</div>'+
     (waiting?button('clearwork','대기 주문 취소'):'')+note('한 번 누를 때마다 한 개를 주문합니다. 재료는 작업을 시작할 때 쓰며 완성품은 배달 뒤 소지품에 들어옵니다.')
 }
 return {growth,military,smith,founding}
}
