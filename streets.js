'use strict';
// Commercial effects are recomputed from the live floor plan. A committed order
// retains the price and service promise that the visitor actually saw.
const streets=(()=>{
 const types={stall:'활기',inn:'손맛',herbs:'신용',salon:'풍류',fishmonger:'싱싱',butcher:'푸짐',fairground:'흥정'};
 const labels={stall:'시전',inn:'주막',herbs:'약방',salon:'기방',garden:'화단',rest:'평상',board:'게시판',
    workshop:'공방',store:'곳간',mine:'탄광',forge:'대장간',barracks:'병영',wood:'목재소',
    fishmonger:'생선가게',butcher:'푸줏간',fairground:'장터',gaekju:'객주',tradehall:'대상전',exchange:'전장',school:'서당',
    wellhead:'우물',laundry:'빨래터',byre:'외양간',pigsty:'돼지우리',coop:'양계장',office:'관청',wedding:'혼례장'};
 // members are building keys; an inner list means any one of them. The first five are open from
 // the start, the rest stay hidden until they first stand in some town. Negative points subtract.
 const combos=[
    ['gukbap',['stall','inn'],'장터 국밥거리',24,'장 보고 나면 뜨끈한 국물이 당긴다'],
    ['yakryeong',['stall','herbs'],'약령시',21,'약재도 장바닥에서 사고판다'],
    ['boyang',['inn','herbs'],'보양 골목',18,'밥 한 그릇에 약 한 첩이면 기운이 난다'],
    ['yakcho',['herbs','garden'],'약초 정원',16,'약방 앞마당엔 꽃 대신 약풀을 심는다'],
    ['swim',['inn','rest'],'쉼터',15,'배부른 손님은 앉을 자리를 찾는다'],
    ['pungryu',['salon','inn'],'풍류 골목',26,'가야금 소리가 끝나면 술국 생각이 난다'],
    ['jeoja',['salon','stall'],'저잣거리 잔치',19,'풍류객도 장 구경은 마다하지 않는다'],
    ['hyangcha',['salon','herbs'],'향차 다회',20,'다과상에는 향 좋은 차가 빠질 수 없다'],
    ['jangin',['stall','workshop'],'장인의 좌판',16,'손수 만든 물건은 바로 옆에서 팔아야 한다'],
    ['ssal',['inn','store'],'쌀 창고',12,'밥집은 쌀 곳간이 가까워야 든든하다'],
    ['kkot',['salon','garden'],'꽃마당',16,'꽃 핀 뜰을 내려다보며 노래한다'],
    ['somun',['stall','board'],'장터 소문',14,'방이 붙은 곳에 사람이 몰린다'],
    ['gwangsan',['forge','mine'],'광산 직송',20,'쇠는 캐는 곳 가까이에서 두드린다'],
    ['gungi',['forge','barracks'],'군기 제작소',20,'군졸은 무기 고치는 곳을 곁에 둔다'],
    ['ttaelgam',['forge','wood'],'땔감 공급',12,'풀무에는 나무가 끊임없이 들어간다'],
    ['eomulguk',['fishmonger','inn'],'어물 국밥',18,'갓 잡은 생선은 국솥으로 간다'],
    ['eomuljeon',['fishmonger','stall'],'어물전 거리',16,'비린내도 장거리에선 반가운 냄새다'],
    ['chanmul',['fishmonger','wellhead'],'찬물 손질',10,'생선은 찬물에 씻어야 싱싱하다'],
    ['gogitguk',['butcher','inn'],'고깃국 골목',20,'고기 넣은 국밥집 앞은 줄이 길다'],
    ['hanu',['butcher','byre'],'한우 직송',18,'소를 치는 곳 옆 고깃간은 고기가 마르지 않는다'],
    ['dwaeji',['butcher','pigsty'],'돼지 직송',14,'우리에서 바로 오는 고기가 제일 싱싱하다'],
    ['nanjeon',['fairground','stall'],'난전 골목',18,'장날엔 시전 앞까지 좌판이 깔린다'],
    ['jangbang',['fairground','board'],'장날 방',14,'장날을 알리는 방이 붙으면 장꾼이 모인다'],
    ['bobusang',['fairground','gaekju'],'보부상 거리',20,'등짐장수는 묵을 곳 가까운 장을 찾는다'],
    ['dalgyal',['fairground','coop'],'달걀 꾸러미',12,'장터 군것질은 삶은 달걀이 으뜸이다'],
    ['domae',['stall','tradehall'],'도매 거리',18,'큰 상단의 물건이 시전으로 흘러든다'],
    ['gaekbap',['inn','gaekju'],'객주 밥상',16,'묵어 가는 길손도 밥은 먹어야 한다'],
    ['umul',['inn','wellhead'],'우물 물맛',10,'국밥 맛의 절반은 물맛이다'],
    ['keunson',['salon','exchange'],'큰손 골목',14,'주머니가 두둑하면 풍류가 생각난다'],
    ['geulbang',['herbs','school'],'글방 약방',10,'글 읽다 지친 아이에게 약차 한 잔'],
    ['ibul',['inn','laundry'],'깨끗한 이부자리',10,'빨래터 가까운 주막은 이불이 뽀송하다'],
    ['yaksu',['herbs','wellhead'],'정갈한 약수',14,'약은 맑은 물로 달여야 한다'],
    ['hyeminseo',['herbs','office'],'혜민서',16,'관아가 돌보는 약방은 백성이 믿고 찾는다'],
    ['dongheon',['fairground','office'],'동헌 앞 장터',18,'관아 앞 장터에는 도둑이 얼씬 못 한다'],
    ['janchisang',['inn','wedding'],'잔칫상',22,'혼례 날엔 하객 밥상을 차릴 곳이 필요하다'],
    ['honsu',['stall','wedding'],'혼수 장만',16,'혼례를 앞두면 장에서 살 것이 많다'],
    ['dassae',['fairground','stall','inn','board'],'닷새 장 한마당',48,'장꾼은 밥집과 방(榜)을 같이 찾는다'],
    ['unjongga',['stall','tradehall','exchange'],'운종가',40,'큰 상단과 돈줄이 시전 곁에 모이면 한양 큰길이 된다'],
    ['eosijang',['fishmonger','fairground','gaekju'],'포구 어시장',38,'생선 장은 장꾼과 보부상이 함께 들어야 선다'],
    ['dochuk',['butcher','byre','pigsty'],'도축 직송',18,'소와 돼지를 함께 치면 고깃간이 쉬지 않는다'],
    ['mulgil',['inn','wellhead','laundry'],'물 긷는 길',14,'우물과 빨래터 사이 길목엔 아낙들이 오간다'],
    ['eoeum',['fairground','gaekju','exchange'],'어음 돌리기',30,'보부상은 돈 맡길 곳이 가까워야 멀리 다닌다'],
    ['geoleum',[['pigsty','coop','butcher','fishmonger'],['salon','school','wedding']],'거름 냄새',-10,'고깃간과 생선 가게는 고운 자리 곁에서 손님을 잃고, 기방은 우리 냄새도 싫어한다'],
    ['soeum',[['inn','salon'],'school'],'술자리 소음',-8,'서당 곁에서 술판을 벌이는 집은 훈장 눈총에 손님이 준다']
 ].map(([id,members,name,points,hint])=>({id,members,name,points,hint}));
 const props=['garden','rest','board','coop','pigsty','wellhead','laundry'];
 // 건-16: a nearby effect counts by the gap between the two footprints, not their centres, so a big building is as
 // close as it looks. n = cells from edge to edge (touching = 1; half-width 2 for a building, 1 for a small one, 0 for
 // a tree tile). One ladder for every effect: 100% at 1 cell, 70% at 2, 40% at 3, nothing beyond, and never past its
 // old reach r (centre to centre, round or square), so one that covered two cells ends at 70%.
 const half=q=>q.k==='tree'?0:props.includes(q.k)?1:2;
 function fade(p,q,r,square=false){
   const dx=Math.abs(p.x-q.x),dy=Math.abs(p.y-q.y);
   if((square?Math.max(dx,dy):Math.hypot(dx,dy))>r)return 0;
   const h=half(p)+half(q),n=Math.max(1,Math.ceil(Math.max(dx,dy)-h+1-1e-9)),last=Math.min(3,Math.floor(r+1e-9)-h+1);
   return n<=1?1:n>last?0:n===2?.7:.4
 }
 const reach=q=>props.includes(q.k)?4.51:6.1;
 const fits=(m,k)=>Array.isArray(m)?m.includes(k):m===k;
 const combo=id=>combos.find(c=>c.id===id);
 const formed=c=>!!state?.realm?.combos?.includes(c.id);
 // The book also opens what the last game carried over (term.js), which is never formed or scored here.
 const known=c=>combos.indexOf(c)<5||formed(c)||!!state?.realm?.heir?.combos?.includes(c.id);
 const parts=c=>c.members.map(m=>[].concat(m).map(k=>labels[k]).join('·')).join(' + ');
 function profile(a,b,old=null){
   const crafting=b.k==='forge';
   const theme=types[b.k]||(crafting?'숙련':'');
   const ties=[];
   if(!theme||b.paused)return {theme,score:0,ties,boost:0,margin:0,travel:0,happy:0,work:1,base:0};
   let score=b.lv===2?12:0;
   const base=score;
   // Within the old reach, nearest first: the strongest partner fills each place.
   const near=a.sites.filter(q=>q!==b&&q!==old&&q.phase!=='build'&&!q.paused&&Math.hypot(b.x-q.x,b.y-q.y)<=reach(q))
     .map(q=>({q,w:fade(b,q,reach(q))})).sort((x,y)=>y.w-x.w).map(o=>o.q);
   // A combo stands when every other member has its own site within reach of this one (yes or no). It pays as much
   // as its farthest member allows (w), rounded to whole points; a bad combo fades the same way.
   for(const c of combos){
    const i=c.members.findIndex(m=>fits(m,b.k));if(i<0)continue;
    const others=[];
    for(const [j,m] of c.members.entries()){
     if(j===i)continue;
     const q=near.find(q=>fits(m,q.k)&&!others.includes(q));if(!q)break;others.push(q)
    }
    if(others.length<c.members.length-1)continue;
    const w=Math.min(...others.map(q=>fade(b,q,reach(q)))),points=Math.round(c.points*w);
    ties.push({id:c.id,other:others[0],others,name:c.name,points,w});score+=points
   }
   ties.sort((x,y)=>a.sites.indexOf(x.other)-a.sites.indexOf(y.other));
   score=Math.max(0,Math.min(100,score));
   const boost=Math.min(3,Math.floor(score/20));
   // Only earned tiers change quoted prices. No bonus credits coin directly.
   return {theme,score,ties,base,boost,margin:!crafting&&boost>=2?(b.k==='salon'?6:3):0,
     happy:!crafting&&boost>=1?(b.k==='herbs'?7:4):0,travel:!crafting&&boost>=1?(b.k==='stall'?2.3:1.2):0,
     work:crafting?1-.12*boost:b.k==='inn'&&boost?.85:1}
 }
 // Every combo standing in town a. Ones never seen before are remembered realm-wide and returned once.
 function discover(a){
   const list=state.realm.combos??=[],fresh=[];
   for(const b of a.sites){
     if(b.phase==='build')continue;
     for(const t of profile(a,b).ties)if(!list.includes(t.id)){list.push(t.id);fresh.push({...combo(t.id),site:b})}
   }
   return fresh
 }
 // Existing sites that would join a combo with the planned building b, known or not.
 function preview(a,b,old=null){
   const test={...a,sites:[...a.sites.filter(q=>q!==old),b]},marks=new Map(),share=new Map();
   // A partner is never farther than 6.1, so only the plan and its neighbours can change.
   // w is the strongest share a marked site itself would get from a combo with the plan; a member whose
   // combo pays only its neighbour (or a small building, which never scores) is marked with w 0.
   for(const s of test.sites){
     if(s.phase==='build'||Math.hypot(s.x-b.x,s.y-b.y)>6.1)continue;
     for(const t of profile(test,s).ties){
       const team=[s,...t.others];if(!team.includes(b))continue;
       for(const q of team)if(q!==b){const m=marks.get(q)||[];if(!m.includes(t.id))m.push(t.id);marks.set(q,m);share.set(q,Math.max(share.get(q)||0,q===s?t.w:0))}
     }
   }
   return [...marks].map(([site,ids])=>({site,combos:ids.map(combo),w:share.get(site)}))
 }
 function card(a,b,old){
   const p=profile(a,b,old);if(!p.theme)return '';
   const effects=b.k==='forge'?(p.boost?['제작 시간 −'+Math.round(100*(1-p.work))+'%']:[]):
     [p.happy?'만족 +'+p.happy:'',p.travel?'우회 +'+p.travel+'초':'',p.margin?'단가 +'+p.margin+'전':'',p.work<1?'상차림 15% 단축':'',p.boost===3?'단골 초대 +1':''].filter(Boolean);
   const tie=t=>{const n=known(combo(t.id))?t.name:'???',far=t.w<1?' ('+Math.round(t.w*100)+'%)':'';return t.points<0?'<em class="bad">'+n+' −'+(-t.points)+far+'</em>':n+' +'+t.points+far};
   const suggest=combos.filter(c=>c.points>0&&known(c)&&c.members.includes(b.k)&&!p.ties.some(t=>t.id===c.id)).map(c=>c.members.filter(k=>k!==b.k).map(k=>labels[k]).join('+'));
   return '<section class="blend"><div><b>'+p.theme+'　'+p.score+'점</b><span>'+(b.paused?'휴업 중':p.boost?'조합 '+p.boost+'단계':'20점부터 효과')+'</span></div>'+
      '<div class="scoreLine"><i style="width:'+Math.min(100,p.score/60*100)+'%"></i></div>'+
      '<p>'+[p.base?'증축 +12':'',...p.ties.map(tie)].filter(Boolean).join(' · ')+'</p>'+
      (effects.length?'<strong>'+effects.join(' · ')+'</strong>':'')+
      (suggest.length&&!b.paused?'<small>추천　'+suggest.slice(0,3).join(' · ')+' 가까이 배치</small>':'')+'</section>'
 }
 return {types,labels,combos,known,formed,parts,fade,profile,discover,preview,card}
})();
