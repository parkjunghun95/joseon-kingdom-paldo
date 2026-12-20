'use strict';
// Military offices share a single purse with the town and the field inventory.
function createWarOffice(){
 const A=armory,S=siege,D=dominion,host=A.stateOf;
 const tabs={march:'함락전',leaders:'비변사',bounty:'토벌',army:'병영',fleet:'조선소',record:'전황 기록'};
 const num=n=>n.toLocaleString('ko-KR'),cash=n=>num(n)+'전';
 const tile=(act,html,css='',tip='')=>'<button data-war="'+act+'" class="'+css+'"'+(tip?' title="'+tip+'"':'')+'>'+html+'</button>';
 const p=(s,c='')=>'<p class="'+c+'">'+s+'</p>';
 const h=(s,side='')=>'<h3>'+s+'<small>'+side+'</small></h3>';
 // The 5 × 2 static portrait sheet is independent of the player's roster order.
 const faces=['yi','kwon','cheok','kim','so','gyebaek','chun','kang','jang','jong'];
 function portrait(k){
   const i=faces.indexOf(k);
   if(i<0)return '';
   return '<i class="officerFace" role="img" aria-label="'+A.heroes[k][0]+'" style="--column:'+i%5*25+'%;--row:'+(i<5?0:100)+'%"></i>'
 }
 const pic=(k,guns=0)=>{
   const boat=A.ships.includes(k);
   return '<i class="troopArt '+(boat?'shipArt':'')+'" style="background-image:url('+(k==='pike'?'raid/watch0':k==='guard'?'raid/watch2':'siege/'+k)+'.webp);background-size:500% '+(boat?300:2400)+'%;background-position:25% '+(boat?guns*50:0)+'%"></i>'
 };
 const goodsLine=keys=>keys.map(k=>'<span>'+icon(k)+goods[k]+' <b>'+num(A.free(k))+'</b></span>').join('');
 const duo=(left,right,cls='')=>'<div class="warDesk '+cls+'"><div>'+left+'</div><aside>'+right+'</aside></div>';
 const hired=k=>host().leaders[k];
 const rank=k=>['대장','부장','부장'][host().active.indexOf(k)]||(hired(k)?.away?'토벌':hired(k)?.hurt?'부상':hired(k)?'대기':'');
 // Line art stays crisp next to the high-resolution cards, even on 125% Windows displays.
 const seals={
  academy:'<path d="m3 3 6 2 11 11-4 4L5 9zM13 19l6-6m-1 5 4 4M21 3l-6 2-3 3M5 15l4 4M7 17l-5 5m15-11 2-2 2-6M9 15l2-2" />',
  march:'<path d="M5 22V3m0 1c5-4 8 4 16 0l-2 5 2 5c-8 4-11-4-16 0M2 22h6M5 3l-1-1m8 5v5"/>',
  leaders:'<path d="M4 14Q3 6 10 5L12 2l2 3q7 1 6 9M2 15l6-3 4 2 4-2 6 3M4 15l-1 6 5-3v-5m12 2 1 6-5-3v-5m-4-8v6m-2 9 2 2 2-2"/>',
  fleet:'<path d="M12 2v13M12 3l-7 8h7m3-6 4 6h-4M2 15l2 4m16 0 2-4H2M1 22q3-4 7 0 4-4 8 0 4-4 7 0" />',
  army:'<path d="M12 2 3 6v5q0 6 9 11 9-5 9-11V6zM12 6v11M7 9l5 2 5-2" />',
  record:'<path d="M17 3H6a3 3 0 0 0-3 3v15h14a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v11H3M14 8h6M6 7h5m-5 4h5"/>',
  badge:'<circle cx="12" cy="12" r="10"/><path d="m12 5 2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/>',
  more:'<path d="M4 12h16m-7-7 7 7-7 7"/>',
  close:'<path d="M5 5l14 14M5 19 19 5"/>',
  add:'<path d="M4 12h16M12 4v16"/>',
  tick:'<path d="m4 12 5 5L20 6" stroke-width="3.4"/>',
  help:'<circle cx="12" cy="12" r="10"/><path d="M9 9a3 3 0 1 1 3 3v1m0 4v-.5" stroke-width="2.4"/>',
  time:'<circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2"/>',
  coin:'<circle cx="12" cy="12" r="10" stroke="#7d4e20" fill="#ebae43"/><circle cx="12" cy="12" r="8" stroke="#ffe399"/><path stroke="#754418" fill="#fff2cc" d="M9 9h6v6H9z"/>',
  sea:'<path d="M1 11q2-10 9-6t4 9c1-4-5-6-6-2 0 3 4 4 8 3q4-1 7-6M1 16q5-4 9 2 6 4 12-3M2 21q4-3 8 0"/>',
  bag:'<path d="M8 7 5 3q2-2 4 0l3-2 3 2q2-2 4 0l-3 4M7 8h10M9 8Q-4 22 12 22T15 8M9 15h6m-3-3v6"/>',
  store:'<path d="M4 3h16l2 6q-2 5-5 1-3 4-5 0-3 4-5 0-3 4-5-1zM4 12v9h16v-9M10 21v-6h4v6"/>',
  drum:'<ellipse cx="11" cy="14" rx="8.8" ry="3.8"/><path d="M2.2 14v4c1.2 4.7 16.5 4.7 17.6 0v-4M4 3l7 10m9-10-7 10M6 17.1v3.6m10-3.6v3.6" />',
  advance:'<path d="m4 5 7 7-7 7m8-14 7 7-7 7" stroke-width="2.5"/>',
  fallback:'<path d="m10 5-7 7 7 7M4 12h12q5 0 5-8" />',
  group:'<circle cx="12" cy="6" r="3.4"/><circle cx="4.5" cy="9" r="2.2"/><circle cx="19.5" cy="9" r="2.2"/><path d="M6 20v-3a6 6 0 1 1 12 0v3zM4 18H1v-2a3 3 0 0 1 4-3m15 5h3v-2a3 3 0 0 0-4-3"/>',
  formation:'<path d="m4 18 3-6 3 6zm5-9 3-6 3 6zm5 9 3-6 3 6z"/>',
  armyBase:'<path d="M2 21h20M5 18v-6m14 0v6M2 10Q10 8 12 3q2 5 10 7l-1 2H3zM9 21v-5h6v5M2 7l1 3m19-3-1 3"/>'
 };
 seals.bounty=seals.badge;
 const mark=k=>'<svg viewBox="0 0 24 24" class="emblem" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+seals[k]+'</svg>';
 const activeBadge='<span class="chosenSeal">'+mark('tick')+'</span>';
 const talent=s=>s.replace(/[+−]?\d+(?:%|초)?/g,v=>'<b>'+v+'</b>');
 const medallion=(id,label)=>'<div class="titleMark">'+mark(id)+'<strong>'+label+'</strong></div>';
 // The label is both the accessible name and the tooltip.
 const stateBtn=(act,html,isOn,extra='',label='')=>tile(act,html,(isOn?'chosen ':'')+extra,label)
    .replace('<button ','<button aria-pressed="'+(!!isOn)+'"'+(label?' aria-label="'+label+'"':'')+' ');
 const closeBtn=(name)=>tile('close',mark('close'),'backDesk',name+' (Esc)').replace('<button ','<button aria-label="'+name+'" ');
 const shortcut=(key,caption)=>'<span><kbd>'+key+'</kbd>'+caption+'</span>';
 function heading(label,other='',emblem=''){
   return '<h3 class="inscription">'+(emblem?mark(emblem):'')+'<span>'+label+'</span><i></i>'+(other?'<small>'+other+'</small>':'')+'</h3>'
 }
 function officerCard(id,pick,lesson=false){
   const [name,,title,,role]=A.heroes[id],flag=lesson?'':rank(id),fee=A.fee(id),named=!lesson&&!flag&&A.recommended(id);
   const line=lesson?A.commands[id][0]:flag||cash(fee),lv=!lesson&&hired(id)?.lv;
   return stateBtn((lesson?'trainer:':'leader:')+id,
     '<span class="portraitCut cut-'+id+'">'+portrait(id)+'</span>'+
     (flag?'<em>'+flag+'</em>':named?'<em class="recruitMark">천거</em>':'')+(id===pick?activeBadge:'')+(lv?'<u class="lvMark">Lv.'+lv+'</u>':'')+
     '<span class="namePlate"><b>'+name+'</b><span>'+(lesson?line:flag?title:mark('coin')+line)+'</span></span>',
     pick===id,'officer '+(flag?'hired':''),name+' · '+role+' · '+(flag?flag+' · '+title:line))
 }
 function portraitPanel(k,lesson=false){
   const [name,,title,desc,type]=A.heroes[k];
   const [order,detail]=A.commands[k];
   return '<div class="profile biography">'+
     '<div class="caption"><span class="heraldry">'+type+'</span><strong>'+(lesson?'훈련 대장':rank(k)||'미영입')+'</strong>'+
     '<h2>'+name+'</h2><span class="insignia">'+mark('badge')+title+'</span></div>'+
     '<div class="bust cut-'+k+'">'+portrait(k)+'</div></div>'+
     '<div class="technique"><div class="standing"><strong>특기</strong><p>'+talent(desc)+'</p></div>'+
     '<div class="tactic"><strong><kbd>R</kbd>'+order+'</strong><p>'+talent(detail)+'</p></div></div>'
 }
 const rosterBar=()=>'<div class="commanders">'+[0,1,2].map((i)=>{
   const k=host().active[i],role=i?'부장':'대장',g=k&&hired(k);
   return tile(k?'leader:'+k:'vacancy',(k?'<span class="miniCut cut-'+k+'">'+portrait(k)+'</span>':mark('add'))+
     '<span><small>'+role+(g?' · Lv.'+g.lv:'')+'</small><b>'+(k?A.heroes[k][0]:'공석')+'</b></span>',(k?'filled':'vacant')+(i?'':' chief'),k?'비변사에서 '+A.heroes[k][0]+' 보기':'빈 자리에 장수 배치')
 }).join('')+'</div>';
 // 능력치: level, experience and the four stats the player raises with bonus points.
 function growthSheet(k){
   const g=hired(k),s=A.sheet(k),need=A.need(g.lv),u=A.stats('guard',g,k),top=g.lv>=A.maxLevel;
   const pct=need?Math.min(100,Math.round(100*g.exp/need)):100;
   return '<div class="levelBar"><b>Lv.'+g.lv+'<small> / '+A.maxLevel+'</small></b><span class="expTrack"><i style="width:'+pct+'%"></i></span>'+
     '<small>'+(need?'경험치 '+num(g.exp)+' / '+num(need):'최고 레벨')+'</small></div>'+
     '<div class="traits">'+A.traits.map(t=>'<div class="trait"><b>'+A.traitName[t]+'</b>'+
       '<strong>'+s[t]+(g.add[t]?'<small>+'+g.add[t]+'</small>':'')+'</strong>'+
       tile('stat:'+t,mark('add'),g.pts?'raise':'unavailable',A.traitName[t]+' +1 · '+A.traitNote[t]).replace('<button ','<button aria-label="'+A.traitName[t]+' 올리기" ')+'</div>').join('')+'</div>'+
     stats({'보너스':g.pts,'체력':u.hp,'위력':u.hit,'필살':(u.crit||0)+'%','통솔':'+'+(Math.round((A.aura(k)-1)*1000)/10)+'%'})+
     '<div class="pair growthActions">'+tile('study:'+k,'수련　'+cash(A.studyCost(g.lv))+' <small>경험치 +'+num(A.studyGain(g.lv))+'</small>',top?'unavailable':'','돈을 들여 경험치를 얻습니다')+
       tile('respec:'+k,'능력치 초기화　'+cash(A.resetCost(g.lv)),'','나눈 보너스 점수를 돌려받습니다')+'</div>'
 }
 // 장비: the officer's own slots, shown like a character equipment window.
 function gearSheet(k){
   const g=hired(k);
   let html='<div class="escortSample">'+retinue(k)+'</div><div class="kitBag">';
   for(const [label,items] of [['무기',A.slots.arm],['방어구',[...A.slots.body,...A.slots.head]],['신발',A.slots.feet],['보물',A.slots.seal]]){
     html+='<div class="gearLine"><strong>'+label+'</strong>'+items.map(item=>{
        const slot=Object.keys(A.slots).find(s=>A.slots[s].includes(item));
        const have=A.free(item),on=g[slot]===item,missing=!on&&!have;
        const verb=on?'착용 해제':missing?'대상전 열기':'착용';
        const tag=goods[item]+' · '+verb+' · '+A.perks[item];
        return stateBtn((missing?'market:':'gear:')+item,
            icon(item)+'<span>'+goods[item]+'</span>'+(on?mark('tick'):missing?mark('add'):'<small>'+have+'</small>'),on,missing?'lacking':'',tag)
        .replace('<button ','<button data-kit="'+item+'" ')
     }).join('')+'</div>'
   }
   return html+'</div><div class="kitNote" id="kitNote" role="status">장비를 가리키면 착용 효과를 미리 볼 수 있습니다.</div>'
 }
 // 전략: what the officer and the branches assigned to him do in an automatic battle.
 function planSheet(k){
   const g=hired(k),chief=host().active[0]===k,on=host().active.includes(k);
   return '<div class="orders">'+Object.entries(A.orders).map(([id,[n,d]])=>stateBtn('order:'+id,n,g.plan.order===id,'',n+' · '+d)).join('')+'</div>'+
     p('<b>'+A.orders[g.plan.order][0]+'</b>　'+A.orders[g.plan.order][1],'planNote')+
     heading('대장 전술 시점',chief?A.commands[k][0]+' · R':'대장일 때 씁니다')+
     '<div class="cues">'+Object.entries(A.cues).map(([id,[n,d]])=>stateBtn('cue:'+id,n,g.plan.cue===id,A.cueFits(k,id)?'':'unavailable',n+' · '+(A.cueFits(k,id)?d:'공성 독려는 방어 시설이 서 있을 때만 씁니다.'))).join('')+'</div>'+
     heading('배속 병종',on?'눌러서 이 장수에게 배속':'출전해야 지휘합니다')+
     '<div class="corpsRow">'+A.troops.map(t=>{
        const who=A.corpsOf(t);
        return stateBtn('corps:'+t,pic(t)+'<span>'+A.spec[t][0]+'<small>'+(who?A.heroes[who][0]:'대장')+'</small></span>',who===k,'',A.spec[t][0]+' → '+A.heroes[k][0])
     }).join('')+'</div>'
 }
 function stats(entries){
   return '<div class="tally">'+Object.entries(entries).map(([k,n])=>'<span><small>'+k+'</small><b>'+n+'</b></span>').join('')+'</div>'
 }
 // Show the same health, attack and reach used in combat. A preview
 // changes the sprite and the figures, never the saved officer.
 function retinue(k,item=''){
   const g=hired(k),slot=Object.keys(A.slots).find(key=>A.slots[key].includes(item));
   const trial=slot&&g[slot]!==item?{...g,[slot]:item}:null;
   const now=A.stats('guard',g,k);
   const next=trial?A.stats('guard',trial,k,false,true,trial):now;
   const show=(key,digits)=>{
      const n=next[key].toFixed(digits),v=now[key].toFixed(digits);
      return n===v?n:'<span class="'+(+n>+v?'raise':'lower')+'">'+v+'<i>›</i>'+n+'</span>'
   };
   return pic(A.escortStyle(trial||g))+
     '<div><strong>친위대</strong><small>'+(trial?'미리보기':g.wins+'승')+'</small></div>'+
     stats({'체력':show('hp',0),'위력':show('hit',0),'사거리':show('reach',1)})
 }
 function leaders(o){
    const k=o.leader,m=host(),g=hired(k),name=A.heroes[k][0],cost=A.fee(k);
    const left=heading('팔도의 장수','방향키로 선택　·　영입 '+Object.keys(m.leaders).length+' / '+Object.keys(A.heroes).length,'leaders')+
      '<div class="heroList">'+Object.keys(A.heroes).map(id=>officerCard(id,k)).join('')+'</div>'+
      heading('출전 장수','대장 1명 · 부장 2명','march')+rosterBar();
    let right=portraitPanel(k);
    if(!g){
      const ready=A.built('council'),missing=cost-state.money;
      right+='<div class="recruitPanel">'+heading('영입 조건',ready?'비변사 완공':'비변사 필요')+
        stats({'영입 비용':cash(cost),'소지금':cash(state.money)})+
        (A.recommended(k)?p('<b>천거</b>　이웃 고을의 추천 · 영입비 40% 할인','fine'):'')+
        p(!ready?'기와마을에서 비변사를 완공하면 영입할 수 있습니다.':missing>0?'영입하려면 '+cash(missing)+'이 더 필요합니다.':
          m.active.length<3?'영입 즉시 빈 지휘 자리에 배치됩니다.':'출전 명단이 찼습니다. 영입 후 대기 상태가 됩니다.')+
        tile('hire:'+k,name+' 영입　'+cash(cost)+mark('more'),'mainAction'+(!ready||missing>0?' unavailable':''))+'</div>'
    }else{
      const lead=m.active[0]===k,sheet=o.sheet||'stats';
      right+='<div class="pair appointments">'+stateBtn('lead:'+k,mark(lead?'tick':'march')+(lead?'대장 임명됨':'대장 임명'),lead)+
         tile('toggle:'+k,m.active.includes(k)?'대기시키기':'출전시키기')+'</div>'+
        '<div class="sheetTabs" role="group" aria-label="장수 관리">'+[['stats','능력치'+(g.pts?' <b>'+g.pts+'</b>':'')],['gear','장비'],['plan','전략']].map(([id,n])=>stateBtn('sheet:'+id,n,sheet===id)).join('')+'</div>'+
        ({stats:growthSheet,gear:gearSheet,plan:planSheet})[sheet](k)
    }
    return duo(left,right,'generalDesk'+(g?' outfitted sheet-'+(o.sheet||'stats'):''))
 }
 function army(o){
   const m=host(),u=o.army,k=A.spec[u],level=m.level[u]||0;
   const corps=m.army.filter(q=>q.k===u);
   const troops=A.troops.map(id=>{
     const s=A.spec[id],lv=m.level[id]||0,list=m.army.filter(q=>q.k===id);
     return tile('branch:'+id,pic(id)+'<span><strong>'+s[0]+'</strong><small>훈련 '+lv+'단계</small></span><span><b>'+list.length+'부대</b><small>'+s[8]+'</small></span><span>'+cash(s[2])+'<small>'+goods[s[1]]+' 1'+(id==='horse'?' · 쌀 2':'')+'</small></span>',id===u?'chosen':'')
   }).join('');
   const left=h('훈련도감','승선 포함 '+m.army.length+' / '+A.limit()+'부대')+
     '<div class="armyList">'+troops+'</div>'+
     h('군수품 보유량','대장간 제작 · 대상전 구매')+'<div class="goodsRow">'+goodsLine(['cuirass','spear','bow','gun','cannon'])+'</div>'+
     p('생존 승리마다 체력·위력 +4% (최대 5승)　·　전투 불능 시 숙련 1단계 하락','fine');
   const s=A.stats(u),row=A.enlistCost(u);
   const right='<div class="profile">'+pic(u)+'<div><small>육군 · '+(A.built('barracks')?'병영 완공':'병영 필요')+'</small><h2>'+k[0]+'</h2><strong>출전 '+corps.filter(q=>!q.ship&&!q.reserve).length+' · 대기 '+corps.filter(q=>q.reserve).length+(u==='bow'?' · 승선 '+corps.filter(q=>q.ship).length:'')+'</strong></div></div>'+
     h('신병 능력','훈련과 장수 특기 포함')+
     stats({체력:s.hp,위력:s.hit,사거리:s.reach.toFixed(1),'공격 간격':s.delay.toFixed(1)+'초'})+
     tile('recruit:'+u,'1부대 모집　'+A.material(row),'mainAction')+
     (A.built('barracks')&&A.free(k[1])<1?tile('market:'+k[1],goods[k[1]]+' 1개 부족　·　대상전 〉','full'):'')+
     h('공동 훈련',level+' / 3단계')+
     p('한 단계마다 기본 체력과 위력이 약 11% 오릅니다.'+(A.trainingGrant()?' 증축 병영으로 훈련비 20% 절감.':''))+
     (level<3?tile('drill:'+u,'훈련　'+A.material(A.drillCost(u)),'full'):'<p class="ability">훈련 완료</p>')+
     h('출전과 숙련','눌러서 출전 또는 대기')+
     '<div class="vets">'+(corps.map(q=>q.ship?tile('ship:'+q.ship,q.id+'군　'+q.ship+'호 승선 · '+q.wins+'승','aboard','조선소에서 확인'):
       tile('reserve:'+q.id,q.id+'군　'+(q.reserve?'대기':'출전')+' · '+q.wins+'승',q.reserve?'':'chosen',q.reserve?'출전시키기':'대기시키기')).join('')||'아직 배치한 부대가 없습니다.')+'</div>'+
     (corps.some(q=>!q.ship)?tile('release:'+u,o.confirm==='release:'+u?'확인 · 해산하고 무기 회수':'숙련이 가장 낮은 육상 부대 해산','danger full'):'');
   return duo(left,right,'armyDesk'+(corps.length>6?' crowded':''))
 }
 // The same battalion can fight ashore or man a single deck. Individual
 // buttons let a veteran transfer without reshuffling every archer in the army.
 function crewCards(s,m){
   const bows=m.army.filter(u=>u.k==='bow');
   const title='<h3>궁병 승선 명부'+tile('archers','병영에서 모집 〉')+'</h3>';
   if(!bows.length)return title+p('궁병을 모집해 두면 부대별로 군선을 정할 수 있습니다.','fine');
   return title+'<div class="crewList">'+bows.map(u=>{
     const here=u.ship===s.id;
     const source=u.ship?u.ship+'호':'육상';
     const action=u.reserve?'대기 · 병영 보기':here?source+' 하선':source+' → '+s.id+'호';
     return tile(u.reserve?'archers':'berth:'+u.id,pic('bow')+'<span>'+u.id+'군 · '+u.wins+'승<small>'+action+'</small></span>',
       here?'chosen':u.reserve?'lacking':'',u.reserve?'대기 중인 부대는 병영에서 출전으로 바꾸세요.':
       here?'육군으로 복귀':s.id+'호 '+A.spec[s.k][0]+'에 배치')
   }).join('')+'</div>'
 }
 function fleet(o,a){
   const m=host(),list=m.fleet,s=list.find(q=>q.id===o.ship)||list[0];
   const left=h('군선 건조',A.built('shipyard')?'조선소 완공':a.sites.some(x=>x.k==='shipyard')?'조선소 공사 중':D.lock(a,'shipyard')?D.ranks[D.need('shipyard')]+'부터 조선소 건설':'조선소 필요')+
     '<div class="yard">'+A.ships.map(k=>'<section>'+pic(k,2)+'<div><strong>'+A.spec[k][0]+'</strong><small>'+A.spec[k][8]+'</small></div>'+tile('build:'+k,'건조　'+A.material(A.bill(k)),'full')+'</section>').join('')+'</div>'+
     h('수군 편제',list.length+' / 5척 · 보유 대포 '+A.free('cannon')+'문 · 승선 가능 궁병 '+A.company().filter(x=>x.k==='bow').length+'부대')+
     '<div class="fleetList">'+(list.length?list.map((s,i)=>{
       const officer=m.active[A.readyFleet().indexOf(s)];
       return tile('ship:'+s.id,pic(s.k,s.guns)+'<b>'+s.id+'호 '+A.spec[s.k][0]+'</b><span>'+(s.broken?'수리 대기':s.reserve?'대기':officer?A.heroes[officer][0]:'수군')+'</span><span>대포 '+s.guns+'/2</span><span>궁병 '+A.crew(s).length+'/'+(s.k==='turtle'?1:2)+'</span><span>'+s.wins+'승</span>',s.id===o.ship?'chosen':'')
     }).join(''):p('판옥선과 거북선을 건조하면 이곳에서 무장과 승선 부대를 관리할 수 있습니다.','emptyFleet'))+'</div>'+
     (s?crewCards(s,m):'<div class="goodsRow">'+goodsLine(['timber','iron_ore','coal','cannon'])+'</div>');
   let right;
   if(s){
     const crew=A.crew(s),idx=A.readyFleet().indexOf(s),officer=m.active[idx],u=A.stats(s.k,s,officer,true);
     right='<div class="profile">'+pic(s.k,s.guns)+'<div><small>'+s.id+'호 · '+(s.broken?'손상':s.reserve?'대기':idx===0?'기함':'전선')+'</small><h2>'+A.spec[s.k][0]+'</h2><strong>'+(officer?A.heroes[officer][0]+' 지휘':'수군 편제')+'</strong></div></div>'+
      stats({선체:u.hp,위력:u.hit,속력:u.speed.toFixed(1)})+
      h('함포　'+s.guns+' / 2문','사거리 '+u.gunReach.toFixed(1)+' · 포격 '+u.gunHit)+
      '<div class="pair">'+(!A.free('cannon')&&s.guns<2?tile('market:cannon','대포 구하기 〉'):tile('refit:gun','대포 장착'))+tile('refit:unmount','대포 회수')+'</div>'+
      h('갑판 궁병　'+crew.length+' / '+(s.k==='turtle'?1:2),'사거리 '+u.arrowReach.toFixed(1)+' · 연사 '+u.arrowHit)+
      '<div class="pair">'+tile('refit:board','궁병 승선')+tile('refit:land','궁병 하선')+'</div>'+
      p('명부에서 승선할 궁병을 직접 고릅니다. 승선 중에는 함포와 별도로 화살을 쏘며 육전에 나갈 수 없습니다.','fine')+
      (!s.broken?tile('reserve:'+s.id,s.reserve?'이 배와 승선 궁병 출전시키기':'이 배와 승선 궁병 대기시키기','full'):'')+
      (s.broken?tile('refit:repair','선체 수리　65전 · 목재 2','mainAction'):s.reserve?'':idx>0?tile('refit:flag','기함으로 지정','mainAction'):p('기함은 첫 번째 출전 장수가 지휘합니다.','ability'))+
      tile('refit:retire',o.confirm==='refit:retire'?'확인 · 해체하고 목재 2 회수':'함선 해체','danger full')
   }else{
     right='<div class="profile">'+portrait('yi')+'<div><small>수군 지휘</small><h2>해전 준비</h2></div></div>'+
       h('거북선')+p('적의 공격을 견디며 가까이 돌격합니다. 판옥선 앞에 세워 적의 포격을 받아내세요.')+
       h('판옥선')+p('함포가 멀리 닿고 궁병 두 부대를 태울 수 있습니다. 장거리 화력으로 거북선을 도우세요.')+
       h('일본 원정')+p('인천·부산·제주 중 하나를 읍성으로 키운 뒤 대마도 수군진을 함락하고 하카타 포구를 공략하세요.')+
       tile('target:seaTrial','빌린 함대로 해전 연습','mainAction')
   }
   return duo(left,right,'fleetDesk'+(s?' vessel':'')+(list.length>=4?' flotilla':'')+(m.army.filter(q=>q.k==='bow').length>4?' manyCrew':''))
 }
 const markers={pyong:[211,205],ham:[566,159],gangneung:[690,307],incheon:[193,332],farm:[460,281],market:[534,421],jeonju:[259,479],port:[689,499],jeju:[279,632],tsushima:[742,591],hakata:[691,665]};
 function plotMap(o,a){
   const map=$('warMap');if(!map)return;
   const {spots,ground}=openPaldoAtlas.frontier();
   const g=map.getContext('2d'),m=host(),D=dominion;
   const loc={...spots,tsushima:{x:617,y:583},hakata:{x:657,y:645}};
   g.save();g.scale(1.5,1.5);g.drawImage(ground,0,0,880,708);
   g.fillStyle='#052e2c22';g.fillRect(0,0,880,708);
   function path(a,b,color,width,dashes=[]){
      g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.strokeStyle=color;
      g.lineWidth=width;g.setLineDash(dashes);g.stroke();g.setLineDash([])
   }
   for(const [u,v] of [...D.routes,['port','tsushima'],['tsushima','hakata']]){
      const both=(D.held(u)||m.posts[u])&&(D.held(v)||m.posts[v]);
      const near=u===a.id||v===a.id;
      const selected=(near&&(u===o.target||v===o.target))||v===o.target&&!!A.posts[v];
      path(loc[u],loc[v],'#34241a93',selected?9:5);
      path(loc[u],loc[v],selected?'#ffed78':both?'#4fffdc':near?'#ffc674':'#f8eabcaa',selected?5:2.4,both?[]:[6,4])
   }
   for(const [k,[x,y]] of Object.entries(markers)){
      const u=loc[k],held=D.held(k)||m.posts[k],selected=k===o.target,home=k===a.id;
      path(u,{x,y},'#3a261aab',3.9);path(u,{x,y},selected?'#ffd369':'#ebdfa6',1.6);
      const r=home?12:8;
      ellipse(g,u.x,u.y,r,r,'#412423');ellipse(g,u.x,u.y,r-2,r-2,'#fadb9d');
      ellipse(g,u.x,u.y,r-4,r-4,selected?'#fb7021':held?'#217a6b':'#bb4437')
   }
   g.restore()
 }
 function mapHtml(o,a){
    const m=host(),valid=A.targets(a.id);
    return '<div class="campaignMap"><canvas width="1320" height="1062" id="warMap"></canvas>'+
      Object.entries(markers).map(([id,[x,y]])=>{
       const home=a.id===id,held=D.held(id)||m.posts[id],fallen=D.deed(id)?.fallen;
       const label=({tsushima:'대마도',hakata:'하카타'})[id]||A.label(id);
       const cls=fallen?'taken':home?'origin':held?'ours':valid.includes(id)?'adjacent':'distant';
       return '<button class="fortMark '+cls+(o.target===id?' chosen':'')+'" style="left:'+x/8.8+'%;top:'+y/7.08+'%" data-war="mark:'+id+'"><b>'+label+'</b><small>'+(fallen?'탈환':home?'출정지':held?'아군':valid.includes(id)?A.sea(a.id,id)?'해전':'육전':'미접경')+'</small></button>'
      }).join('')+'<div class="mapSeal">팔도 군영도<small>관할 '+D.owned().length+' / 9　바닷길 '+Object.keys(m.posts).length+' / 2</small></div></div>'
 }
 function march(o,a){
    const m=host(),to=o.target,d=D.deed(a.id),water=A.sea(a.id,to),practice=A.drill(to),relief=to===a.id;
    const [reason,action,cta]=A.checklist(a,to),enemies=A.foe(a.id,to),{temp,list,trainer}=S.roster(a,to,o.lend,o.trainer);
    const actual=A.rate(list),kind=practice?'모의전':relief?'탈환전':water?'해상 함락전':'육상 함락전';
    const dest=A.label(to),commander=m.active[0];
    const mismatch=commander&&!temp&&list.length?S.restriction(commander,water,list):'';
    let left=mapHtml(o,a);
    if(!relief)left+='<div class="testRoute"><span>모의 훈련　<small>무손실</small></span>'+tile('target:drill','육전 연습',to==='drill'?'chosen':'')+tile('target:seaTrial','해전 연습',to==='seaTrial'?'chosen':'')+'</div>';
    else left+=p('함락된 영지는 무료로 의병을 소집할 수 있습니다.','testRoute');
    const here=D.held(to)&&to!==a.id;
    let right='<div class="callout"><small>'+kind+'　·　'+D.name(a.id)+' '+(relief?'수복':'출발')+'</small><h2>'+dest+'</h2><b>'+(relief?'수비대 격파 후 깃발 확보':practice?'군량·세금·숙련 변화 없음':water?'방책 파괴 후 포구 점령':'성문 파괴 후 성 안 깃발 점령')+'</b></div>'+
      stats({'아군 전력':actual,'권장 전력':enemies,'점령 유지':(temp?trainer==='so':m.active.includes('so'))?'3초':'5초'});
    if(here||m.posts[to]){
      right+=h('아군 거점')+p(here?'다스리는 고을입니다. 이곳으로 이동해 다음 작전을 준비하세요.':'바닷길이 열려 항구마다 새 장날 손님이 찾아옵니다.')+
        (here?tile('switch:'+to,dest+' 경영으로 이동','mainAction'):'')
    }else{
      if(trainer)right+='<div class="trainer">'+tile('cycle:-1','‹','','이전 지휘관')+portrait(trainer)+'<div><small>훈련 대장 · '+A.heroes[trainer][4]+'</small><b>'+A.heroes[trainer][0]+'　'+A.commands[trainer][0]+'</b></div>'+tile('cycle:1','›','','다음 지휘관')+'</div>'+
        p('R　'+A.commands[trainer][1],'lessonPower');
      right+=h(temp?relief?'의병 편제':'훈련용 편제':'출전 부대',list.length+(water?'척':'부대'))+
      (temp?'':rosterBar())+
      (mismatch?p('<b>'+A.commands[commander][0]+' 사용 불가</b>　'+mismatch,'warningOrder'):'')+
      '<div class="formationList">'+(list.length?[...new Set(list.map(q=>q.k))].map(k=>'<span>'+pic(k==='guard'?A.escortStyle(list.find(q=>q.k==='guard')):k,list.find(q=>q.k===k)?.guns||0)+'<small>'+A.spec[k][0].replace('장수 ','')+' ×'+list.filter(q=>q.k===k).length+'</small></span>').join(''):p(water?'조선소에서 군선을 건조하세요.':'병영에서 무기를 지급하고 모집하세요.'))+'</div>';
      if(water&&list.length)right+=p('장착한 대포 '+list.reduce((n,u)=>n+u.guns,0)+'문 · 승선 궁병 '+list.reduce((n,u)=>n+u.crew,0)+'부대','fine');
      const ledger=state.realm.campaign;
      if(!practice&&ledger?.militia)right+=p('위로 의병 '+ledger.militia+'명이 '+(water?'다음 육전에':'이번 전투에')+' 합류합니다.','fine');
      if(!practice&&!relief&&ledger?.conquests)right+=p('얻은 고을·뱃길 '+ledger.conquests+'곳 · 남은 적 전력 +'+Math.round(100*A.harder())+'%','fine');
      const auto=m.auto!==false;
      const modes='<div class="battleMode" role="group" aria-label="전투 방식">'+stateBtn('mode:auto','자동',auto,'','자동 전투 · 장수마다 정한 전략대로 싸웁니다')+
        stateBtn('mode:manual','직접',!auto,'','직접 지휘 · 부대를 골라 명령합니다')+'</div>';
      if(practice||relief)right+=p(relief?'백성을 모아 영업과 공사를 재개하세요. 패해도 다시 봉기할 수 있습니다.':temp?'장수·부대·군량 두 개를 빌립니다. 실전과 별개로 지휘관을 바꿔 보세요.':'현재 편제 그대로 시험합니다. 병력과 장비에 손실이 없습니다.','ability')+
        (practice&&m.active.length&&(water?A.readyFleet().length:A.company().length)?tile('lend',temp?'내 부대로 전환':'훈련 병력으로 전환','full'):'');
      else right+=p((d.losses?'다음 패배 시 '+D.name(a.id)+' 함락':'패하면 보관 세금 '+cash(d.hold)+' 손실')+' · '+(A.posts[to]?'승리 시 항구 손님 +1명':'승리 시 '+dest+' 경영권 획득'),'risk');
      if(reason)right+=p(reason,'notice');
      if(!reason&&actual<enemies)right+=p('전력이 낮습니다. 지원군과 예비 군량을 준비하세요.','notice');
      right+='<div class="launch">'+modes+(action?tile(action,cta,'mainAction'):tile('start',practice?'훈련장 입장':relief?'의병으로 탈환하기':'출정　·　행군 '+campaign.span(a.id,to)+'초 · 군량 1',reason?'muted full':'mainAction'))+'</div>';
    }
    return duo(left,right,'mapDesk'+(water?' water':''))
 }
 // The history view is a reader for settled battles. Opening it never runs
 // the reward calculation again, even when the selected record is the newest.
 const journey=q=>D.name(q.from)+(q.rescue?' 탈환전':' → '+A.label(q.to));
 const verdict=q=>q.rescue?q.win?'수복':'실패':q.occupied?'함락':q.win?'승리':'패배';
 function reportView(q){
   const outcome=q.rescue?q.win?'영업과 건설 재개':'의병 재소집 가능':q.win?
     (A.posts[q.to]?'항로 개척':'경영권 획득')+' · 전리금 '+cash(q.award):
     (q.occupied?'고을 함락':'출정지 패배')+' · 세금 손실 '+cash(q.tax);
   const extra=[q.veterans?'숙련 상승 '+q.veterans+'부대':'',q.broken?'군선 손상 '+q.broken+'척':'',
     q.fame?'명성 +'+q.fame+(q.strong?' · 강적':''):'',q.joined?'의병 '+q.joined+'명 합류':'',q.solace?'위로 의병 +'+q.solace:''].filter(Boolean);
   return '<div class="campaignScene '+(q.water?'isSea':'')+'"><span>'+mark(q.water?'fleet':'march')+
      '제'+q.number+'전　·　'+(q.rescue?'의병 탈환전':q.water?'해상 함락전':'육상 함락전')+'</span>'+
      '<h2>'+journey(q)+'</h2><div><b class="'+(q.win?'won':'lost')+'">'+verdict(q)+'</b>'+esc(q.reason)+'</div></div>'+
      stats({'전투 시간':q.elapsed+'초','적 격파':q.kills,'생존':q.survivors,'전투 불능':q.fallen})+
      '<div class="spoils"><b>'+outcome+'</b><span>'+extra.join(' · ')+'</span></div>'
 }
 function readReport(o,n){
    const q=state.realm.chronicle.find(v=>v.number===n),detail=$('selectedBattle');
    if(!q||!detail)return;
    o.report=q.number;
    detail.innerHTML=reportView(q);
    for(const btn of document.querySelectorAll('#warOffice .logBattle[aria-pressed]')){
       btn.setAttribute('aria-pressed',String(btn.dataset.war==='report:'+n))
    }
 }
 // 토벌 일지: the last twelve bounties (armory keeps them) under the battles, in the same list; a row opens the board.
 const hunt=e=>tile('tab:bounty','<small>토벌</small><b class="'+(e.win?'won':'lost')+'">'+(e.win?'성공':'실패')+'</b>'+
    '<span>'+A.heroes[e.k][0]+' · '+A.bounties[e.job][0]+(e.loot?' · '+e.loot:'')+'</span><span>'+e.when+'</span>'+
    '<strong>'+(e.win?'+'+cash(e.award):e.hurt?'부상':'놓침')+'</strong>','logBattle logHunt');
 function record(o,a){
   const r=state.realm,m=host(),entries=r.chronicle,hunts=m.hunts||[];
   const hunted=hunts.length?heading('토벌 일지','최근 '+hunts.length+'번　·　'+hunts.filter(e=>e.win).length+'번 성공','badge')+hunts.map(hunt).join(''):'';
   const selected=entries.find(q=>q.number===o.report)||entries[0];
   const entry=q=>'<button data-war="report:'+q.number+'" class="logBattle" aria-pressed="'+(selected===q)+'">'+
      '<small>제'+q.number+'전</small><b class="'+(q.win?'won':'lost')+'">'+verdict(q)+'</b><span>'+journey(q)+'</span>'+
      '<span>'+q.elapsed+'초 · 격파 '+q.kills+'</span><strong>'+(q.rescue?'의병':q.win?'+'+cash(q.award):'−'+cash(q.tax))+'</strong></button>';
   const victories=entries.filter(q=>q.win).length;
   const left=selected?
       '<div id="selectedBattle" aria-live="polite">'+reportView(selected)+'</div>'+
       heading('출정 일지','최근 '+entries.length+'전　·　'+victories+'승 '+(entries.length-victories)+'패','record')+
       '<div class="logs" aria-label="지난 출정 목록">'+entries.map(entry).join('')+hunted+'</div>':
       '<div class="firstReport"><div class="campaignScene"><span>'+mark('record')+'출정 일지</span>'+
       '<h2>'+D.name(a.id)+'에서 첫 출정</h2></div>'+
       heading(hunts.length?'아직 함락전에 나가지 않았습니다.':'아직 출정하지 않았습니다.')+
       p('첫 전투를 마치면 여기에 전리금과 생존 부대 수를 기록합니다. 최근 24번의 실전 기록을 볼 수 있습니다. 훈련은 포함되지 않습니다.')+
       tile('tab:march','함락전 준비 '+mark('more'),'full mainAction')+'</div>'+(hunted?'<div class="logs" aria-label="토벌 일지">'+hunted+'</div>':'');
   const right=heading('다스리는 고을',D.owned().length+' / 9','armyBase')+
     '<div class="territories">'+D.towns.filter(D.deed).map(id=>{
       const d=D.deed(id);
       return tile('switch:'+id,'<b>'+D.name(id)+'</b><span>'+(d.fallen?'함락 · 의병 모집':D.ranks[d.rank]+' · '+cash(d.hold))+'</span><span>'+d.wins+'승 〉</span>','visitTown '+(d.fallen?'danger':''))
     }).join('')+'</div>'+heading('일본 해역','항로 '+Object.keys(m.posts).length+' / 2','fleet')+
     '<div class="routeStamps">'+Object.keys(A.posts).map(key=>'<span class="'+(m.posts[key]?'held':'')+'">'+
       '<b>'+A.label(key)+'</b><small>'+(m.posts[key]?'제'+m.posts[key]+'전 개척':'미개척')+'</small></span>').join('')+'</div>'+
     p('항로 하나를 열 때마다 인천·부산·제주의 장날에 손님이 한 명씩 더 옵니다.','fine')+
     heading('패배 규칙','','army')+p('패하면 출정지의 세수를 잃습니다. 같은 고을에서 두 번 연속 패하면 함락됩니다. 의병은 무료로 모을 수 있습니다.','fine');
   return duo(left,right,'records')
 }
 // 토벌 방 (건-24): the bounties, the 남한산성 봉화 and the weapons handed to the army (전쟁 점수, 영-15) on the left;
 // the chosen bounty, the officer to send and 이방's word on his odds on the right. Monster art is the field atlas.
 const beast=(art,big='')=>'<i class="beast'+big+'" style="background-image:url(creatures/'+art+'.webp)"></i>';
 const quips=['넉넉히 이길 만합니다.','해볼 만한 싸움입니다.','어려운 싸움입니다.','무모합니다. 더 단련한 뒤에 보내시지요.'];
 function bounty(o,a){
   const m=host(),job=A.bounties[o.job]?o.job:'hare',q=A.bounties[job],k=hired(o.hunter)?o.hunter:'';
   // Away time runs on the town clock, which stands while this 군영 is open and while the town is paused.
   const status=id=>{
     const who=A.onJob(id),b=A.bounties[id];
     return who?A.heroes[who][0]+' 토벌 중 · 마을 시계 '+Math.ceil(m.leaders[who].away.left)+'초':A.board()[id]>0?'다음 장에 다시 붙습니다':cash(b[5])+' · 경험치 '+b[6]
   };
   const cards=Object.entries(A.bounties).map(([id,b])=>{
     const d=k&&A.odds(k,id);
     return stateBtn('job:'+id,beast(b[2])+'<span><b>'+b[0]+'</b><small>'+b[1]+' · 힘 '+b[3]+'</small><small>'+status(id)+'</small></span>'+
       (d?'<em class="odds s'+d.step+'">'+d.label+'</em>':''),id===job,'bountyCard',b[0]+' · '+b[1]+(d?' · 승산 '+d.label:'')+' · '+status(id))
   }).join('');
   // The 봉화 box reads raid's one score (20 a column, the stage the same number) and says what raises it, so a full
   // beacon with no 토벌 yet reads why.
   const fire=raid.beacon();
   const beacon='<div class="beacon"><div class="smoke">'+[0,1,2,3,4].map(i=>'<i class="'+(i<fire.stage?'lit':'')+'"></i>').join('')+'</div>'+
     '<div><b>'+raid.smoke(fire.stage)+'</b>'+
     '<span class="gauge"><i style="width:'+fire.fill+'%"></i></span>'+
     '<small>'+(raid.lit?'남한산성 남문이 열렸습니다 · ':fire.fill+' / 100 · ')+'장마다 +5 · 토벌 +15 · 실전 승리 +40</small></div></div>';
   const score=A.score();
   const supplies='<div class="supplyRow">'+Object.entries(A.points).map(([item,n])=>tile('supply:'+item,
     icon(item)+'<span>'+goods[item]+'<small>'+num(A.free(item))+'개 · '+n+'점</small></span>',A.free(item)?'':'muted',goods[item]+' 1개 보급 · 전쟁 점수 +'+n)).join('')+'</div>'+
     '<div class="pips">'+A.prizes.map(([n,label])=>'<span class="'+(score>=n?'done':'')+'"><b>'+n+'점</b><small>'+label+'</small></span>').join('')+'</div>';
   const left=heading('토벌 방','장수를 사냥터로 보냅니다','badge')+'<div class="bountyBoard">'+cards+'</div>'+
     heading('남한산성 봉화','다섯 줄이면 남문이 열립니다','march')+beacon+
     heading('무기 보급','전쟁 점수 '+score+' · 군 전력 +'+Math.round(100*A.supplyBonus())+'%','army')+supplies+
     p('장창·각궁 1점, 조총 2점, 대포 3점. 20점마다 군 전력 +1% (최대 15%).','fine');
   // With nobody hired yet, all that the board needs, in order and each with its state (no step turns up only on
   // another tab): the 등급 that opens the 비변사, the 비변사 itself, an officer. The first one missing is the button.
   const rank2=D.ranks[D.need('council')],site=a.sites.some(s=>s.k==='council');
   const steps=[[A.built('council')||D.tier(a)>=D.need('council'),rank2+' 승급','prepare:growth','승급 조건 보기',rank2+'이 되어야 비변사를 지을 수 있습니다.'],
     [A.built('council'),'비변사 완공','prepare:council',site?'비변사 공사 보기':'비변사 지을 자리 고르기',site?'비변사 공사가 끝나면 장수를 영입할 수 있습니다.':'비변사를 지으면 장수를 영입할 수 있습니다.'],
     [false,'장수 영입','tab:leaders','비변사 탭에서 장수 영입','비변사 탭에서 장수를 영입하면 토벌에 보낼 수 있습니다.']];
   const go=Object.keys(m.leaders).length?null:steps.find(([ok])=>!ok),loot=A.spoils[job],away=k&&m.leaders[k].away;
   const d=k&&A.odds(k,job),why=k?A.refuse(k,job):go?go[4]:'보낼 장수를 고르세요.';
   const right='<div class="profile bountyHead">'+beast(q[2],' big')+'<div><small>'+q[1]+'</small><h2>'+q[0]+'</h2><strong>힘 '+q[3]+'</strong></div></div>'+
     stats({'보상':cash(q[5])+(loot?'<small> + '+goods[loot[0]]+' '+loot[1]+'</small>':''),'경험치':q[6],'다녀오는 시간':'마을 시계 '+q[4]+'초'})+
     (go?heading('토벌 준비',steps.filter(([ok])=>ok).length+' / '+steps.length,'leaders')+
       stats(Object.fromEntries(steps.map(([ok,label])=>[label,ok?'✓':'<span class="warn">✗</span>'])))+
       p(why,'fine notice')+tile(go[2],go[3]+mark('more'),'mainAction'):
     heading('보낼 장수','토벌 중에는 출전하지 못합니다','leaders')+
     '<div class="hunters">'+Object.keys(m.leaders).map(id=>stateBtn('hunter:'+id,'<span class="miniCut">'+portrait(id)+'</span>'+
       '<span><b>'+A.heroes[id][0]+'</b><small>'+rank(id)+' · 전력 '+A.might(id)+'</small></span>',id===k,'',A.heroes[id][0]+' · '+rank(id))).join('')+'</div>'+
     (d?'<div class="ibang"><b>이방</b><em class="odds s'+d.step+'">'+d.label+'</em><p>'+A.heroes[k][0]+' 장수라면 '+quips[d.step]+'</p>'+
       '<small>장수 전력 '+d.power+' · 토벌 '+d.need+'</small></div>':'')+
     p(away?A.heroes[k][0]+' 장수는 '+A.bounties[away.job][0]+' 토벌 중입니다. 마을 시계로 '+Math.ceil(away.left)+'초 뒤 돌아옵니다 · 군영을 닫고 멈춤을 풀면 시계가 갑니다.':
       why||'보낸 장수는 돌아올 때까지 출전하지 못합니다. '+(q[7]?'지면 한 장 동안 부상으로 쉽니다.':'놓쳐도 다치지는 않습니다.'),'fine'+(why?' notice':''))+
     tile('send',(k?A.heroes[k][0]+' 보내기':'보내기')+mark('more'),why?'muted full':'mainAction'));
   return duo(left,right,'bountyDesk')
 }
 // Exhibition battles use a fresh temporary realm. Its staging area shares
 // the real battle rules, officer selection and deployment screen.
 function academy(o,a){
    const {water,trainer,list}=S.roster(a,o.target,true,o.trainer);
    const choose=S.officers(water).map(k=>officerCard(k,trainer,true)).join('');
    const area=(id,kind,label,name,emblem)=>stateBtn('target:'+id,
      '<span class="regionType">'+mark(emblem)+kind+'<kbd>'+(id==='drill'?1:2)+'</kbd></span>'+
      '<span class="regionName"><strong>'+name+'</strong><small>'+label+'</small></span>'+
      (o.target===id?activeBadge:''),o.target===id,'arena '+id);
    const field='<div class="arenas">'+area('drill','육전','성문 돌파','화성 연무장','armyBase')+
      area('seaTrial','해전','항구 돌파','한산도 앞바다','fleet')+'</div>';
    const crew='<div class="schoolCorps'+(water?' schoolNavy':'')+'">'+list.map(q=>'<span>'+pic(q.k==='guard'?A.escortStyle(q):q.k,q.guns)+
       '<span><b>'+A.spec[q.k][0].replace('장수 ','')+'</b>'+(water?'<small>함포 '+q.guns+'문 · 궁병 '+q.crew+'부대</small>':'')+'</span></span>').join('')+'</div>';
    const left=heading('전장 선택','','march')+field+
       heading('훈련 대장','방향키로 선택　·　'+S.officers(water).length+'명','leaders')+'<div class="tutors">'+choose+'</div>';
    const right=portraitPanel(trainer,true)+
       '<div class="schoolUnits">'+heading('훈련 편제',list.length+(water?'척':'부대')+' · 군량 2')+crew+'</div>'+
       '<div class="testGoal"><div>'+mark('time')+'<strong>180초</strong></div>'+
       p((water?'항구 방책을 깨고 포구':'성문을 뚫고 성 안')+'의 깃발을 적 없이 <b>'+(trainer==='so'?3:5)+'초간</b> 지키세요.')+'</div>'+
       tile('start',(water?'해전':'육전')+' 훈련장 입장'+mark('more')+'<kbd>Enter</kbd>','mainAction');
    return '<section id="warOffice" class="academyDesk" aria-label="함락전 연습"><header>'+medallion('academy','함락전 연습')+
      '<div class="safeDrill" id="warTip" role="status">연습은 영지와 저장 기록에 영향을 주지 않습니다.</div>'+
      tile('guide',mark('help')+'조작법 <kbd>F1</kbd>','manual')+closeBtn('인물 선택으로')+'</header>'+
      duo(left,right,'schoolDesk')+
      '<footer class="drillKeys">'+shortcut('F','전군 진격')+shortcut('드래그','선택')+shortcut('우클릭','이동·공격')+
      shortcut('Q','지휘')+shortcut('R','대장 전술')+shortcut('E','회복')+shortcut('Space','일시 정지')+'</footer></section>'
 }
 function office(o,a){
   if(state.academy)return academy(o,a);
   const d=D.deed(a.id),r=host(),content=({leaders,bounty,army,fleet,march,record})[o.tab](o,a);
   const tips={
     leaders:'무기·갑옷·신발은 지휘대에, 투구·보물은 전군에 적용됩니다. 레벨이 오르면 보너스 3점을 나눠 주세요.',
     bounty:'토벌에서 이기면 돈과 경험치를 얻고 봉화가 오릅니다. 무기를 보급하면 전쟁 점수가 쌓입니다.',
     army:'같은 병종은 함께 훈련합니다. 대기 중인 부대는 전투에 참여하지 않습니다.',
     fleet:'첫 출전 군선이 기함입니다. 손상된 배는 수리 후 출전합니다.',
     march:'지도에서 이웃 고을을 선택하세요. 연습에는 병력과 군량이 들지 않습니다.',
     record:'출정 일지에서 전투를 다시 살펴보거나 오른쪽 고을을 눌러 이동하세요.'
   };
   return '<section id="warOffice" class="campaignDesk" aria-label="'+D.name(a.id)+' 군영"><header>'+
    '<div class="province">'+medallion('armyBase',D.name(a.id))+'<small>'+(d.fallen?'함락':D.ranks[d.rank])+'</small></div>'+
    '<nav aria-label="군영 시설">'+Object.entries(tabs).map(([id,name])=>!d.fallen||['record','march'].includes(id)?
      stateBtn('tab:'+id,mark(id)+name,o.tab===id):'').join('')+'</nav>'+
    closeBtn('마을로 돌아가기')+'</header>'+
    '<div class="warHold"><span class="purse">'+mark('coin')+'<b>'+cash(state.money)+'</b></span>'+goodsLine(['rice','timber','iron_ore','coal'])+
      '<span class="rations"'+(r.rations>8?' title="꾸리기는 여덟 꾸러미까지 · 넘는 '+(r.rations-8)+'꾸러미는 전쟁 점수 포상"':'')+'>'+mark('bag')+'군량 <b>'+Math.min(8,r.rations)+'/8'+(r.rations>8?' +'+(r.rations-8):'')+'</b></span>'+tile('pack','군량 꾸리기 <small>쌀 3</small>')+'</div>'+
    content+
    '<footer>'+mark('record')+'<div id="warTip" role="status">'+(d.fallen?'탈환전은 군량과 장수 없이도 시작할 수 있습니다.':tips[o.tab])+'</div>'+
     tile('guide',mark('help')+'조작법 <kbd>F1</kbd>','manual')+
     tile('market',mark('store')+'대상전 <kbd>T</kbd>','toStore')+'</footer></section>'
 }
 function panelTitle(id,title,detail){
   return '<header>'+mark(id)+'<h2 id="battleTitle">'+title+'</h2><small>'+detail+'</small></header>'
 }
 function guide(b){
   const row=(k,v)=>'<div><dt><kbd>'+k+'</kbd></dt><dd>'+v+'</dd></div>';
   const heal=b?b.command.includes('so')?'40%':'25%':'기본 25%';
   const goal=b?S.barrier(b)+' 파괴 후 깃발 주변에 적이 없는 상태로 <b>'+b.need+'초</b> 동안 지키세요.':
         '푸른 구역 안에서 부대를 배치하세요. <b>F</b>를 누르면 전군이 진격합니다.';
   return '<section class="battlePanel deskGuide" role="dialog" aria-modal="true" aria-labelledby="battleTitle">'+
     panelTitle('academy','전장 조작법',b?S.sceneName(b):'육군 · 수군 공통')+
     '<div class="panelBody">'+p(goal,'fieldGoal')+
     (state.academy?'':p('<b>자동 전투</b>　비변사에서 장수마다 정한 전략대로 부대가 싸웁니다. 아래 장수 단추를 누르면 전략이 바뀝니다. 위의 [직접 지휘]를 누르면 아래 조작으로 명령할 수 있습니다.','fine'))+
     '<dl>'+row('클릭 · 드래그','아군 선택 · Shift로 추가 · 두 번 클릭하면 같은 병종 선택')+
     row('우클릭','빈 곳으로 이동하거나 적을 지정해 공격')+
     row('F · A','전군 진격 · 전군 선택')+
     row('G · S','선택 부대 진격 · 제자리 사수')+
     row('Ctrl + 1~9','부대 지정 후 숫자 키로 선택 · 육군과 수군은 따로 기억')+
     row('Q','7초 동안 전군 위력 +35%, 이동 속도 +25%')+
     row('E','군량 1개로 생존 부대 체력 '+heal+' 회복')+
     row('R',b?.rescue?'의병은 대장 전술을 쓸 수 없습니다.':'대장 전술 발동 · 전투당 한 번')+
     row('Space','교전 시작 · 일시 정지 · 계속')+
     row('휠 · 방향키','휠로 확대와 축소 · 휠을 누르고 끌거나 방향키로 이동')+
     row('Tab · Home','목표 보기 · 전장 전체 보기')+
     '</dl>'+tile(b?'cancel':'guide',(b?'지휘 화면으로':'돌아가기')+' <kbd>Esc</kbd>','mainAction')+'</div></section>'
 }
 return {office,plotMap,mark,tile,pic,portrait,tabs,stats,guide,panelTitle,retinue,readReport}
}
