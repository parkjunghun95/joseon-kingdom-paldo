'use strict';
// Second village expansion: livestock, irrigation, civic buildings, the
// five-day market, weddings and social ranks. Persistent facts live in
// a.life and a.trade.canals. Walkers (사또, 아이) are never written to the save.
const villageArtFallback={
 gaekju:'inn',gaekjuUp:'innUp',tradehall:'bazaar',exchange:'herbs',office:'council',school:'home',schoolUp:'homeUp',
 fishmonger:'bazaar',fishmongerUp:'bazaarUp',butcher:'bazaar',butcherUp:'bazaarUp',byre:'mill',byreUp:'mill',
 wedding:'salon',fairground:'bazaar',coop:'garden',pigsty:'rest',wellhead:'board',laundry:'rest',
 produce4:'produce0',produce5:'produce3',produce6:'produce0',paddy:'tilled',guest14:'guest3',guest15:'guest1',guest16:'guest1'
};
const villageArtKeys=['gaekju','gaekjuUp','tradehall','exchange','office','school','schoolUp','fishmonger','fishmongerUp','butcher','butcherUp',
 'byre','byreUp','wedding','fairground','coop','pigsty','wellhead','laundry','produce4','produce5','produce6','paddy'];
function createVillageLife(api){
 const rivers={farm:'한강',market:'금강',jeonju:'만경강',pyong:'대동강',ham:'성천강',port:'낙동강'};
 const tabs=[['살림 · 장터'],['공업 · 기방 · 군영'],['농사 · 축산',['coop','pigsty','byre','wellhead','canal','laundry']],
   ['장사 · 관아',['fishmonger','butcher','fairground','gaekju','tradehall','exchange','office','school','wedding']],
   ['나무 · 조경',['pine','zelkova','plum','maple','ginkgo']]];
 // Trees are bought and planted one tile at a time, like roads. Each one cheers nearby shops.
 const groves={pine:{name:'소나무',sprite:'Pine0',charm:2,w:150},zelkova:{name:'느티나무',sprite:'Tree0',charm:2,w:162},
   plum:{name:'매화나무',sprite:'Plum0',charm:3,w:146},maple:{name:'단풍나무',sprite:'Maple0',charm:3,w:150},ginkgo:{name:'은행나무',sprite:'Ginkgo0',charm:4,w:166}};
 const trees=a=>a.trade.trees??={};
 const grove=a=>Object.entries(trees(a)).map(([k,kind])=>{const [x,y]=k.split(',').map(Number);return {k,x,y,kind}});
 const near=(a,b,kinds,r)=>grove(a).filter(t=>kinds.includes(t.kind)&&dist(t,b)<=r).length;
 // A tree beside a shop gives its whole charm, one tile further 70% (건-16: it reached three tiles from the centre).
 const shade=(a,b)=>Math.min(8,grove(a).reduce((n,t)=>n+(groves[t.kind]?.charm||0)*streets.fade({k:'tree',x:t.x,y:t.y},b,3,true),0));
 const treeInfo=k=>groves[k].name+' · 붙은 가게 손님 만족 +'+groves[k].charm+', 한 칸 떨어지면 70% (나무 합계 최대 +8)';
 const unique={office:'관청이',wedding:'혼례장이',fairground:'장터가',tradehall:'대상전이'};
 const herd={coop:{good:'egg',n:3,tend:4.2,rest:9},pigsty:{good:'meat',n:2,tend:5,rest:13},byre:{good:'meat',n:1,tend:5.4,rest:12}};
 const servantNames=['돌쇠','삼월','억쇠','언년','막동','복실'];
 const childNames=['순돌','꽃분','차돌','옥분','복남','봉순','갑돌','점순','달수','금순'];
 const shopsWithCounter=['stall','fishmonger','butcher','fairground'];
 const tabOf=(k,keys)=>{for(let i=2;i<tabs.length;i++)if(tabs[i][1].includes(k))return i;return keys.indexOf(k)>=12?1:0};
 const done=(a,k)=>a.sites.filter(s=>s.k===k&&s.phase==='done'&&!s.paused);
 const cheb=(p,q)=>Math.max(Math.abs(p.x-q.x),Math.abs(p.y-q.y));
 const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
 const river=id=>rivers[id]||'';
 function stateOf(a){
   const l=a.life??={};
   l.children??=[];l.married??=[];l.next??=1;l.born??=0;l.wed??=0;l.due??=0;
   return l
 }
 // ---- Water: river bank or well → connected channels → paddies.
 const canals=a=>a.trade.canals??={};
 const tiles=a=>Object.keys(canals(a)).map(k=>{const [x,y]=k.split(',').map(Number);return {k,x,y}});
 const wells=a=>a.sites.filter(s=>s.k==='wellhead'&&s.phase!=='build');
 // The river bank moves out with the board: a channel at x ≤ 1-reach or a 빨래터 at x ≤ 4-reach draws on it.
 // What drew on the 10-tile bank when the town reached 읍성 keeps that bank (keepBank): a channel tile holds
 // 'oldBank' instead of 1, a 빨래터 has oldBank. Re-laying a tile or moving the 빨래터 drops it.
 const shore=(a,x,old,line)=>!!river(a.id)&&x<=line-(old?10:townReach(a.id));
 function keepBank(a){
   if(!river(a.id))return;
   const c=canals(a);
   for(const t of tiles(a))if(shore(a,t.x,true,1))c[t.k]='oldBank';
   for(const b of a.sites)if(b.k==='laundry'&&shore(a,b.x,true,4))b.oldBank=true
 }
 function source(a,x,y){
   if(shore(a,x,canals(a)[x+','+y]==='oldBank',1))return true;
   return wells(a).some(s=>cheb({x,y},s)<=2)
 }
 const memo=new WeakMap();
 function water(a){
   const c=canals(a);
   const sig=townReach(a.id)+'|'+Object.entries(c).join(';')+'|'+wells(a).map(s=>s.x+','+s.y).join(';');
   const hit=memo.get(a.trade);if(hit?.sig===sig)return hit.wet;
   const wet=new Set(),stack=[];
   for(const t of tiles(a))if(source(a,t.x,t.y)){wet.add(t.k);stack.push(t)}
   while(stack.length){
     const {x,y}=stack.pop();
     for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
       const k=(x+i)+','+(y+j);
       if(c[k]&&!wet.has(k)){wet.add(k);stack.push({x:x+i,y:y+j})}
     }
   }
   memo.set(a.trade,{sig,wet,at:[...wet].map(k=>k.split(',').map(Number))});return wet
 }
 function wetNear(a,p,r){
   water(a);
   for(const [x,y] of memo.get(a.trade).at)if(Math.max(Math.abs(x-p.x),Math.abs(y-p.y))<=r)return true;
   return false
 }
 const irrigated=(a,b)=>b?.k==='field'&&b.phase!=='build'&&wetNear(a,b,2);
 const paddy=(a,b)=>irrigated(a,b)&&b.crop===0;
 function growth(a,b){
   let f=1;
   if(irrigated(a,b))f*=b.crop===0?.8:.9;
   f*=1-.15*Math.max(0,...done(a,'byre').map(s=>streets.fade(s,b,6.1)));
   return f
 }
 const harvestBonus=(a,b)=>paddy(a,b)?2:0;
 const hasWater=(a,p)=>wells(a).some(s=>dist(s,p)<=4.51)||wetNear(a,p,2.5)||shore(a,p.x,p.oldBank,4);
 // 우물 · 빨래터 · 외양간 fade with distance like every nearby effect (streets.fade): the nearest one counts.
 const service=(a,b)=>['inn','butcher','fishmonger'].includes(b.k)?1-.1*Math.max(0,...done(a,'wellhead').map(s=>streets.fade(s,b,4.51))):1;
 const comfort=(a,b)=>(['inn','butcher','fairground'].includes(b.k)?4*Math.max(0,...done(a,'laundry').filter(s=>hasWater(a,s)).map(s=>streets.fade(s,b,6.1))):0)+shade(a,b);
 const purse=a=>done(a,'exchange').length?1.15:1;
 function issue(a,s,moving){
   if(unique[s.k]&&a.sites.some(b=>b!==moving&&b.k===s.k))return '이 고을에는 '+unique[s.k]+' 이미 있습니다.';
   if(s.k==='fishmonger'&&!townLand.coastal(a.id))return '생선가게는 바닷가 고을(인천·부산·제주·강릉)에만 지을 수 있습니다.';
   if(s.k==='laundry'&&!hasWater(a,s))return '빨래터는 우물이나 물이 든 물길, 강가 옆에 지으세요.';
   return ''
 }
 // ---- Ranks: 사또 · 양반 · 양인 · 노비 · 아이.
 function rankOf(a,p){
   if(p.servant)return '노비';
   if(p.freed)return '양인 · 속량';
   if(p.grown)return '양인 · 마을 토박이';
   const r=p.settled&&a.trade.residents.find(q=>q.uid===p.settled);
   return r&&(r.role===3||r.role===6)?'양반':'양인'
 }
 function couple(a,l){
   const free=a.workers.filter(p=>(p.settled||p.freed||p.grown)&&!p.servant&&!l.married.includes(keyOf(p)));
   return free.length>=2?free.slice(0,2):null
 }
 const keyOf=p=>p.settled||'w'+p.id;
 function born(a,l,wave){
   const kind=l.born%2,c={id:l.next++,name:childNames[l.born%childNames.length],kind,born:wave};
   l.born++;l.children.push(c);return c
 }
 function season(a,add,m){
   const l=stateOf(a),notes=[];
   for(const b of done(a,'gaekju')){
     // 숙련 at the 객주: each lodger is one use. 솜씨 adds 1전 a lodger per point, and so does 이름값, since the
     // lodgers are a fixed 2 (3 after 증축) with no draw to raise. It has no shelf, so no point can go to 곳간.
     const n=b.lv>1?3:2,fee=(12+(b.perks?.craft||0)+(b.perks?.name||0))*n;
     for(let i=0;i<n;i++)add(7.3+i*9.1,{role:i%2?4:0,gate:(i+1)%4,party:'객주 보부상'});
     state.money+=fee;b.sales=(b.sales||0)+fee;b.lodgers=(b.lodgers||0)+n;b.uses=(b.uses||0)+n;m.period.lodge=(m.period.lodge||0)+fee;
     notes.push('객주 숙박 '+n+'명 · +'+fee+'전')
   }
   if(done(a,'tradehall').length)add(13.6,{role:0,gate:2,party:'대상 행렬'});
   if(done(a,'office').length)add(21.4,{role:6,gate:0,party:'향청 양반'});
   for(const b of done(a,'school'))for(let i=0;i<(b.lv>1?2:1);i++)add(15.2+i*11,{role:3,gate:1,party:'서당 유생'});
   if(done(a,'exchange').length){
     const r=Math.min(60,Math.floor(state.money*.01));
     if(r>0){state.money+=r;l.interest=(l.interest||0)+r;m.period.interest=(m.period.interest||0)+r;notes.push('전장 이자 +'+r+'전')}
   }
   for(const b of done(a,'fishmonger')){
     const landed=4+(b.lv>1?3:0)+(a.works?.k==='quay'&&a.works.phase==='done'?2:0);
     // Each inn that takes deliveries is topped up to two fish: a porter carries them from the fish shop.
     let haul=landed;
     for(const inn of done(a,'inn'))if(!inn.manual)haul-=api.supply(a,inn,'seafish',haul,b.id);
     const n=Math.min(api.space(a,b),haul);
     if(n>0){b.shelf.seafish=(b.shelf.seafish||0)+n;m.supply+=n;notes.push('고깃배 입항 · 생선 +'+n)}
     if(haul<landed)notes.push('주막으로 생선 '+(landed-haul)+'마리')
   }
   const fair=done(a,'fairground');
   if(fair.length&&m.wave%5===0){
     m.fair=m.wave;
     for(let i=0;i<10;i++)add(2.4+i*4.3,{role:[0,1,4,1,0][i%5],gate:i%4,party:'5일장 장꾼'});
     for(const b of fair)for(const [k,n] of [['egg',6],['wild_berry',4]]){
       const q=Math.min(n,api.space(a,b));
       if(q>0){b.shelf[k]=(b.shelf[k]||0)+q;m.supply+=q}
     }
     m.fame=Math.min(100,m.fame+2);notes.push('5일장이 섰습니다 · 장꾼 10명')
   }
   if(l.due&&m.wave>=l.due){
     const c=born(a,l,m.wave);l.due=0;notes.push(c.name+' 탄생 · 마을에 아이가 태어났습니다')
   }
   for(const c of l.children.filter(c=>m.wave-c.born>=6)){
     l.children.splice(l.children.indexOf(c),1);
     api.addWorker(a,{name:c.name,grown:true,rank:'양인'});
     notes.push(c.name+'이(가) 자라 일손이 되었습니다')
   }
   const hall=done(a,'wedding')[0];
   if(hall&&!l.due&&m.wave>=l.wed){
     const pair=couple(a,l);
     if(pair){
       l.married.push(...pair.map(keyOf));l.wed=m.wave+6;l.due=m.wave+1;l.weddings=(l.weddings||0)+1;
       l.last={wave:m.wave,names:pair.map(p=>p.name)};
       for(let i=0;i<6;i++)add(1.6+i*2.9,{role:[1,6,1,3,1,6][i],gate:i%4,party:'혼례 하객',rich:true});
       m.fame=Math.min(100,m.fame+5);api.merit(a,4);
       notes.push('혼례 · '+pair[0].name+' · '+pair[1].name+' · 하객 6명')
     }
   }
   for(const b of done(a,'school'))if(near(a,b,['pine'],4.6)>=3){add(19.4,{role:3,gate:2,party:'송림 서당 유생'});notes.push('송림 서당 · 유생 +1')}
   const pavilion=a.sites.find(s=>s.k==='rest'&&s.phase==='done'&&near(a,s,['maple','ginkgo'],4.6)>=2);
   if(pavilion){add(23.7,{role:1,gate:3,party:'단풍 구경꾼'});notes.push('단풍 정자 · 구경꾼 +1')}
   const n=grove(a).length;
   if(n>=6){const up=n>=12?2:1;m.fame=Math.min(100,m.fame+up);notes.push('조경 '+n+'그루 · 평판 +'+up)}
   if(done(a,'office').length&&(m.history[0]?.likes||0)>=3){
     m.fame=Math.min(100,m.fame+2);notes.push('사또의 칭찬 · 평판 +2')
   }
   return notes
 }
 function completed(a,b){
   if(b.k==='office'){
     const at=api.door(a,b),l=stateOf(a);
     const give=Math.max(0,2-a.workers.filter(p=>p.servant).length-(l.freed||0));
     for(let i=0;i<give;i++)api.addWorker(a,{name:servantNames[(a.workers.length+i)%servantNames.length],servant:true,rank:'노비',x:at?.x,y:at?.y})
   }
 }
 function removed(a,b){
   if(b.k==='office')for(const p of a.workers.filter(p=>p.servant))api.dropWorker(a,p)
 }
 function manumit(a,id){
   const p=a.workers.find(q=>q.id===id&&q.servant);
   if(!p)return '속량할 사람이 없습니다.';
   if(state.money<120)return '속량에 120전이 필요합니다.';
   state.money-=120;p.servant=false;p.freed=true;p.rank='양인';stateOf(a).freed=(stateOf(a).freed||0)+1;
   a.trade.fame=Math.min(100,a.trade.fame+3);api.merit(a,3);
   return p.name+' 속량 · 양인이 되어 마을에 남습니다. 평판 +3'
 }
 function status(a,b){
   const l=stateOf(a);
   switch(b.k){
    case 'office':return '사또 집무 · 관노 '+a.workers.filter(p=>p.servant).length+'명';
    case 'school':return '훈장 · 아이 '+l.children.length+'명';
    case 'wedding':return l.due?'다음 장날 아기 탄생':couple(a,l)?(a.trade.wave+1>=l.wed?'다음 장날 혼례':'혼례 '+(l.wed-a.trade.wave)+'장 뒤'):'정착 주민 둘이 필요';
    case 'gaekju':return '보부상 숙박 '+(b.lodgers||0)+'명';
    case 'exchange':return '이자 누적 '+(l.interest||0)+'전';
    case 'tradehall':return '도매 · T 판매 0.9배';
    case 'wellhead':return '물머리 · 물길 '+water(a).size+'칸';
    case 'laundry':return hasWater(a,b)?'빨래하는 날':'물이 필요';
   }
   return ''
 }
 // ---- Walkers. Recreated from the save every visit.
 const walkers=new WeakMap();
 function actors(a){
   const l=stateOf(a);
   let w=walkers.get(a);if(!w){w=new Map();walkers.set(a,w)}
   const want=[],office=done(a,'office')[0],school=done(a,'school')[0];
   if(office)want.push({key:'sato',name:'사또',sprite:14,rank:'사또',home:office});
   for(const c of l.children)want.push({key:'c'+c.id,name:c.name,sprite:15+c.kind,rank:'아이',home:school||null,scale:.97});
   for(const k of [...w.keys()])if(!want.some(q=>q.key===k))w.delete(k);
   for(const q of want){
     const old=w.get(q.key);
     if(old){old.home=q.home;continue}
     const at=api.door(a,q.home)||{x:0,y:-2.5};
     // kind sets the walking pace; the sprite comes from q.sprite.
     w.set(q.key,{ty:'local',...q,kind:q.key==='sato'?0:1,x:at.x,y:at.y,dx:0,dy:1,distance:0,age:q.key.length*1.7,action:'idle',path:[],delay:1.2,scale:q.scale||1})
   }
   return [...w.values()]
 }
 function tick(a,dt){
   for(const p of actors(a)){
     p.age+=dt;p.delay-=dt;
     if(p.path.length){p.action='walk';api.advance(a,p,dt);if(!p.path.length){p.action='idle';p.delay=1.4+(p.age*7.13%1)*3}continue}
     if(p.delay>0)continue;
     const spots=a.sites.filter(s=>s.phase==='done'&&s.k!=='field');
     let goal=null;
     if(p.key==='sato'||!p.home||p.age*3.7%1<.5){
       const s=spots[Math.floor(p.age*13.7)%Math.max(1,spots.length)];
       goal=s?api.door(a,s):null
     }else goal=api.door(a,p.home);
     if(!goal||!api.pathTo(a,p,goal))p.delay=1.5
   }
 }
 const describe=p=>p.key==='sato'?'사또 · 관청에서 고을을 다스리며 장터를 순시합니다.':p.name+' · 아이 · '+(p.home?'서당에 다닙니다.':'마을에서 뛰어놉니다.')+' 여섯 장날이 지나면 자라서 일손이 됩니다.';
 function census(a,btn){
   const m=a.trade,l=stateOf(a);
   let yangban=0,yangin=0;
   for(const p of a.workers){if(p.servant)continue;if(rankOf(a,p)==='양반')yangban++;else yangin++}
   for(const g of m.guests){if(g.role===3||g.role===6)yangban++;else yangin++}
   const servants=a.workers.filter(p=>p.servant),office=done(a,'office').length;
   const rows=[['사또',office,'관청'],['양반',yangban,'선비·양반'],['양인',yangin,'일꾼·주민·<wbr>행상'],['노비',servants.length,'관청 관노'],['아이',l.children.length,'혼례로 태어남']];
   return '<h4>호적　'+rows.reduce((n,r)=>n+r[1],0)+'명</h4><div class="census">'+rows.map(([k,n,s])=>'<span><b>'+n+'</b>'+k+'<small>'+s+'</small></span>').join('')+'</div>'+
     servants.map(p=>btn('manumit:'+p.id,p.name+' · 노비<span>속량 120전　〉</span>','visitorLine')).join('')+
     l.children.map(c=>'<div class="visitorLine">'+c.name+' · 아이<span>'+Math.max(0,6-(m.wave-c.born))+'장 뒤 일손</span></div>').join('')+
     (l.last?'<p class="marketHint">혼례　'+l.last.names.join(' · ')+'　('+l.last.wave+'차 장)</p>':'')
 }
 // ---- Drawing. Channels are narrow ditches people step over. Each tile joins its
 // neighbours, the well or river that feeds it, and the fields it waters.
 function drawCanals(a,t){
   const c=canals(a),wet=water(a),list=tiles(a).sort((p,q)=>p.x+p.y-q.x-q.y);
   if(!list.length)return;
   const fields=a.sites.filter(b=>b.k==='field'&&b.phase!=='build');
   const arms=q=>{
     const out=[];
     for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)if((i||j)&&c[(q.x+i)+','+(q.y+j)])out.push([q.x+i/2,q.y+j/2]);
     for(const w of wells(a))if(cheb(q,w)<=2){const d=Math.hypot(w.x-q.x,w.y-q.y)||1,l=Math.min(1,d-.9);if(l>0)out.push([q.x+(w.x-q.x)/d*l,q.y+(w.y-q.y)/d*l])}
     if(shore(a,q.x,c[q.k]==='oldBank',1))out.push([q.x-.9,q.y]);
     if(wet.has(q.k))for(const f of fields)if(cheb(q,f)<=2){const d=Math.hypot(f.x-q.x,f.y-q.y)||1;out.push([q.x+(f.x-q.x)/d*.75,q.y+(f.y-q.y)/d*.75])}
     if(!out.length)out.push([q.x+.38,q.y],[q.x-.38,q.y]);
     return out
   };
   const plan=list.map(q=>({q,x:sx(q.x,q.y),y:sy(q.x,q.y),on:wet.has(q.k),arms:arms(q).map(([u,w])=>[sx(u,w),sy(u,w)])}));
   ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
   const stroke=(o,width,color)=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();for(const [u,w] of o.arms){ctx.moveTo(o.x,o.y);ctx.lineTo(u,w)}ctx.stroke()};
   const pool=(o,r,color)=>ellipse(ctx,o.x,o.y,r,r*.5,color);
   for(const o of plan){pool(o,27,'#6b5130');stroke(o,26,'#6b5130')}
   for(const o of plan){pool(o,22,'#4a3520');stroke(o,19,'#4a3520')}
   for(const o of plan){const col=o.on?'#2c84ad':'#806645';pool(o,17,col);stroke(o,13,col)}
   for(const o of plan){
     if(!o.on){stroke(o,3,'#9d8460');continue}
     stroke(o,4,'#8fdcf0');
     for(const [u,w] of o.arms){
       const f=(t*.8+o.q.x*.37+o.q.y*.21)%1;
       ellipse(ctx,o.x+(u-o.x)*f,o.y+(w-o.y)*f-1,3.4,1.5,'rgba(240,255,255,'+(.75*Math.sin(Math.PI*f))+')')
     }
   }
   ctx.restore()
 }
 // covered(x,y,w,h,factor): the sign is under a sheet over the map (painter.covered) and stays off.
 function riverSign(a,factor,covered){
   const name=river(a.id);if(!name)return;
   const e=-14.56-(townReach(a.id)-10),x=sx(e,-3.2),y=sy(e,-3.2);
   ctx.save();ctx.font='bold 14px "Malgun Gothic"';const w=ctx.measureText(name).width+26;
   if(covered?.(x,y,w,24,factor)){ctx.restore();return}
   ctx.translate(x,y);ctx.scale(1/factor,1/factor);
   const g=ctx.createLinearGradient(0,-13,0,11);g.addColorStop(0,'#1f6f8c');g.addColorStop(1,'#123f55');
   ctx.fillStyle=g;ctx.strokeStyle='#bfeeff';ctx.lineWidth=1.4;
   ctx.beginPath();ctx.roundRect(-w/2,-13,w,24,11);ctx.fill();ctx.stroke();
   text(ctx,name,0,3,'#f2fdff',14,'',0);ctx.restore()
 }
 return {groves,trees,grove,shade,treeInfo,rivers,river,tabs,tabOf,unique,herd,shopsWithCounter,stateOf,canals,keepBank,water,irrigated,paddy,growth,harvestBonus,hasWater,service,comfort,purse,
   issue,rankOf,season,completed,removed,manumit,status,actors,tick,describe,census,drawCanals,riverSign}
}
