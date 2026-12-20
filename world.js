'use strict';
const places={
 palace:['경복궁',265,318,245,297,'궁궐'],hall:['근정전',265,315,193,291,'궁궐'],town:['한양',266,323,293,302,'고을'],river:['한강',255,330,183,348,'강'],farm:['수원',265,343,220,363,'고을'],market:['천안',270,364,263,373,'고을'],fort:['남한산성',280,330,320,326,'사냥터'],practice:['초보자 사냥터',249,314,130,308,'사냥터'],
 jail:['옥사',286,342,306,348,'고을'],charyeong:['차령산맥',259,386,201,384,'산'],geum:['금강',247,410,208,415,'강'],sobaek:['소백산맥',328,383,323,372,'산'],taebaek:['태백산맥',371,345,403,340,'산'],seorak:['설악산',348,282,378,277,'산'],jiri:['지리산',295,477,292,491,'산'],daedong:['대동강',151,234,126,246,'강'],nakdong:['낙동강',356,463,360,475,'강'],hahoe:['하회마을',355,407,370,401,'사냥터'],masks:['탈놀이 마당',360,413,430,417,'사냥터'],stars:['경주 첨성대',402,452,466,444,'명소'],pond:['포석정',396,464,450,466,'명소'],tomb:['경주 고분군',390,448,368,434,'명소'],ham:['함흥',282,183,316,183,'고을'],jeju:['제주',214,593,214,593,'고을'],port:['부산',390,501,418,512,'고을'],snow:['백두산',342,79,343,60,'산'],jeonju:['전주',257,437,241,448,'고을'],pyong:['평양',171,219,184,207,'고을'],incheon:['인천',236,331,178,329,'고을'],songni:['속리산',303,403,294,410,'산'],pass:['이화령',321,390,349,386,'산'],juwang:['주왕산',401,400,440,391,'산'],lake:['영천호',379,443,318,450,'강'],gangneung:['강릉',375,312,408,308,'고을']
};
const roads=[['town','incheon','river'],['seorak','gangneung','taebaek','juwang','lake','stars'],['charyeong','songni','pass','sobaek'],['snow','ham','seorak','taebaek','hahoe','stars','pond','port','jeju'],['ham','pyong','daedong','practice','town','river','farm','market','charyeong','geum','jeonju','jiri','nakdong','port'],['town','palace','hall'],['farm','fort','jail','sobaek','hahoe','nakdong'],['tomb','stars'],['tomb','pond'],['hahoe','masks'],['taebaek','sobaek','jiri'],['fort','town'],['town','seorak']];
// Town exits are north, west, east, south in map axes. The directed
// destinations also name the four entry streams in the market survey.
const townRoutes={
 farm:['river','fort','market','town'],market:['farm','town','charyeong','geum'],
 jeonju:['geum','incheon','nakdong','jiri'],incheon:['town','pyong','farm','river'],
 pyong:['ham','incheon','town','daedong'],ham:['snow','pyong','gangneung','seorak'],
 port:['pond','jeju','stars','nakdong'],jeju:['town','port','pond','incheon'],
 gangneung:['seorak','town','lake','taebaek']
};
const goods={rice:'쌀',carp:'잉어',timber:'목재',dokkaebi_bead:'도깨비 구슬',rabbit_pelt:'토끼 가죽',deer_hide:'사슴 가죽',medicinal_herb:'약초',wooden_chest:'목함',iron_ore:'철광석',salt:'소금',boyak:'보약',wild_ginseng:'산삼',gwangju_baekja:'백자',herbal_tonic:'쌍화탕',wild_berry:'산딸기',straw:'짚',waegwan_goods:'비단',golden_carp:'황금 잉어',jujube:'대추',armor:'금빛 두정갑',hat:'청옥 투구',boots:'가죽신',silkBoots:'비단신',cloudBoots:'구름신',coal:'석탄',spear:'장창',cuirass:'철갑',bow:'각궁',gun:'조총',cannon:'대포',egg:'달걀',meat:'고기',seafish:'생선'};
const prices=[20,42,36,155,55,65,30,88,75,18,100,300,270,48,16,10,95,320,12,620,480,260,440,690,38,142,125,138,197,348,8,30,24];
const actors=['이현','서월','유겸','다홍','지운','연휘'],heroIds=['ihyeon','seowol','yugyeom','dahong','jiun','yeonhwi'];
const dataKey='Joseon2D.paldo.01';
let state=null,hero,zone,objects=[],barriers=[],lawns=[],paths=[],groundType,portals=[],beds=[],mobs=[],fish=[],loot=[],route=[],target=null,facing=0,going=false,t=0,lastStrike=0,notice='',notifyUntil=0,flashes=[],gates=[],timer=0;
const heroAt=(x,y)=>({x,y}),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function seed(s){return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
function rectangle(x,y,w,h){return{x,y,w,h}}
function add(key,x,y,w,anchor=.65,extra={}){const item={key,x,y,w,anchor,...extra};objects.push(item);return item}
function block(x,y,w,h){barriers.push(rectangle(x,y,w,h))}
function structure(key,x,y,w,h,size,anchor,label,act){
 block(x,y,w,h);return add(key,x,y,size,anchor,{label,act,depth:(w+h)*.16});
}
function npc(k,x,y,name,act,mark=''){return add(k,x,y,105,.873,{label:name,act,mark,actor:true})}
function gate(x,y,to,word){let p=add('portal',x,y,134,.5,{to,act:'travel',label:word||places[to][0],depth:-1.5});portals.push(p);return p}
function tree(x,y,pink=false,size=315){block(x,y,.8,.8);return add(pink?'Plum':(places[zone][5]==='산'||Math.cos(x*13+y*1.34)>.43)?'Pine':'Tree',x,y,size,.75,{trunk:true})}
function water(x,y){fish.push(add('Carp',x,y,126,.615,{act:'fish',phase:x*.42,frames:12,depth:-1}))}
function rowWall(y,left,right,gap=2.9){
 for(let i=left;i<=right;i+=3.45)if(Math.abs(i)>gap)structure('Wall',i,y,3.36,.45,332,.622);
}
function flower(x,y,w=75){add('Bloom',x,y,w,.67,{depth:-.35})}
function mob(x,y,type,name,lvl){
 let m=add(type,x,y,Math.min(117,74+4*lvl),.8,{act:'hunt',actor:true,origin:heroAt(x,y),lvl,hp:20+12*lvl,max:20+12*lvl,name,phase:x+y});mobs.push(m);return m
}
function inside(x,y,r,b=0){return Math.abs(x-r.x)<r.w/2+b&&Math.abs(y-r.y)<r.h/2+b}
function openAt(x,y){
 if(zone==='fort')return raid.open(x,y);
 if(tycoon.blocked(x,y)||townLand.blocks(x,y))return false;
 if(Math.max(Math.abs(x),Math.abs(y))>7.65+townReach(zone))return false;
 if(zone==='river'&&(x< -14.68||x>11.63||y< -14.62||y>11.62||Math.abs(y+4)<3.76&&Math.abs(x+3)>1.345))return false;
 if(zone==='palace'&&(Math.abs(x)>15.45||y>13.77||(y>-9.58&&y< -6.04&&Math.abs(x)>2.071&&Math.abs(x)<2.85)))return false;
 if(zone==='hall'&&(Math.abs(x)>6.91||Math.abs(y)>9.37))return false;
 if(zone==='masks'&&(Math.abs(x)>8.89||Math.abs(y)>8.89))return false;
 if(zone==='town'&&(y< -12.91||Math.abs(x)>13.97))return false;
 if(groundType==='river'&&Math.abs(y+4)<3.44&&Math.abs(x+3)>1.6)return false;
 return !barriers.some(r=>inside(x,y,r,.13))
}
function mapSetup(id){
 tycoon.leave();zone=id;const reach=townReach(id);objects=[];lawns=[];paths=[];barriers=[];portals=[];mobs=[];fish=[];beds=[];route=[];target=null;loot=[];flashes=[];gates=[];going=false;facing=0;resetStride();
 const rnd=seed(5362+Object.keys(places).indexOf(id)*721);
 const grass=(x,y,w,h)=>lawns.push(rectangle(x,y,w,h)),road=(x,y,w,h)=>paths.push(rectangle(x,y,w,h));
 const type=places[id][5];groundType='country';
 if(id==='palace'){
  groundType='court';
  add('Royal',0,-14.6,747,.655,{label:'근정전',act:'travel',to:'hall'});block(0,-14.6,7.6,4.2);
  gate(0,-10.3,'hall','근정전 입장');
  structure('Gate',0,15,5.8,2.5,642,.656,'광화문','travel').to='town';
  gate(1.33,10,'town','한양으로');
  structure('Drum',5.896,1.845,2.91,2.75,326,.663,'신문고','drum');
  npc('Guide',-2.62,1.49,'길잡이 소담','guide','?');
  npc('Officer',-1.7,-2.3,'대전 승지','main','!');
  npc('Guard',-.75,-4.11,'내금위장','training','?');
  npc('Merchant',1.55,3.66,'보부상 조만복','shop');
  npc('Guide',-4.11,-1.98,'수라간 나인','heal');
  npc('Guard',4.95,-3.95,'수문장 강무영','atlas');npc('Officer',-6.327,-1.06,'승정원 도승지','policy');
 }else if(id==='hall'){
  groundType='hall';gate(0,8,'palace','경복궁 앞마당');
  structure('Throne',0,-6.54,4.9,4.3,457,.68,'어좌','policy');
  for(let i=0;i<6;i++){
   const k=i<3?-1:1,y=(i%3-1)*3.9;
   structure('Desk',k*3.73,y,1.72,.95,175,.60);npc('Officer',k*4.69,y-.326,['이조판서','호조판서','예조판서','병조판서','형조판서','공조판서'][i],'policy')
  }
 }else if(type==='고을'&&id!=='jail'){
  groundType='street';road(0,0,5,36);road(0,0,36,5);
  for(let i of [-1,1])for(let j of [-1,1])grass(i*9,j*9,12,12);
  const [north,west,east,south]=townRoutes[id]||['palace','practice','fort','river'];
  if(id==='town'){
   structure('Market',-5,.21,2.38,3.5,314,.68,'대상전','shop');
   npc('Merchant',-2.68,-.67,'시전 행수','shop','?');
   structure('Shop',4.93,-.54,3.25,2.35,312,.68,'약방','heal');npc('Guide',1.44,-.82,'의녀 연화','heal');
   structure('Hall',6.73,-7.5,5.35,3.68,510,.63,'관청','policy');npc('Officer',4.45,-4.8,'사또','policy');
   structure('Hall',-6.39,-7.1,4.93,3.43,458,.636,'전장','bank');
   structure('Inn',-5.9,7.04,5,3.11,446,.636,'역참','atlas');
   structure('Hall',6.42,8.7,5.4,3.19,455,.63,'객주','shop');
  }else{
   lawns=[];for(let i of [-1,1])for(let j of [-1,1])grass(i*7.25,j*7.25,12.5,12.5);
   npc('Merchant',-3.33,-.18,'농부 만석','build','?');
  }
  // A 읍성 board (townReach 16) pushes gates, wall, scenery and the sea front outward by d tiles.
  const d=reach-10;
  structure('Gate',0,-13.7-d,6,2.6,580,.66,places[north][0],'travel').to=north;
  for(let side of [-1,1])for(let x of [4.64,8.1,11.56,15.02,18.48,21.94,25.4].slice(0,4+Math.ceil(d/2)))structure('Wall',side*x,-13.65-d,3.4,.65,332,.62);
  gate(id==='town'?-1.41:0,-10.83-d,north);gate(0,11.63+d,south);
  gate(id==='town'?-13.56:-11-d,id==='town'?-1.69:0,west);gate(11+d,0,east);
  if(id!=='town')townLand.scenery(id,rnd);
  if(['jeju','port','incheon','gangneung'].includes(id)){
    block(15.75+d,0,4.5,36+2*d);add('Boat',15.28+d,-3.68,295,.78,{act:'travel',label:'나루터',to:id==='jeju'?'port':'jeju'});
    add('Boat',15.67+d,-8.05,247,.78);water(14.86+d,-9.6);water(15.26+d,4);
  }
 }else if(id==='river')hanLanding();
 else if(type==='강'){
  groundType='river';add('Bridge',-3,-4,584,.564,{depth:-6});add('Rail',-3,-4,584,.564,{depth:6});road(-3,0,4,38);road(0,2.83,36,3);
  for(let i=-15;i<=16;i+=4.25)if(Math.abs(i+3)>2)water(i,-4+rnd()*3-1.5);
  add('sign',3.62,-2,104,.56,{label:places[id][0],act:'fish'});npc('Merchant',-1,1.95,'어부','fish','?');
  gate(-3,-11,id==='lake'?'juwang':id==='nakdong'?'hahoe':id==='daedong'?'pyong':'town');
  gate(-3,8,id==='lake'?'stars':id==='nakdong'?'stars':id==='geum'?'jeonju':'farm');
 }else if(id==='fort'){
  groundType='fort';
  // Local destinations share one province marker. See raid.setup.
 }else if(id==='masks'||id==='practice'){
  groundType=id==='masks'?'wood':'hall';
  if(id==='practice'){
    for(let i of [-1,0,1])structure('Start',i*3.8,-7.5,3,.65,237,.69);
    for(let k of [-1,1])for(let i=-8;i<=8;i+=3.3)structure('Wall',8*k,i,.48,3.36,328,.62).flip=true;
  }
  if(id==='masks'){
   for(let s of [-1,1])for(let u of [-1,1])block(8.16*s,8.147*u,1.47,1.47)
  }
  for(let i=0;i<12;i++){let a=2*Math.PI*i/12,r=i%2?6.31:3.83;
    mob(Math.cos(a)*r,Math.sin(a)*r,id==='practice'?'Bunny':(i%2?'Jade':'Totem'),id==='practice'?'산토끼':'탈 도깨비',id==='practice'?1:4);
    let enemy=mobs[mobs.length-1];if(id==='masks'){enemy.frames=8;enemy.w=i%2?127:119}
  }
  gate(id==='masks'?1.46:0,id==='masks'?8.05:7.65,id==='masks'?'hahoe':'town','밖으로 이동');
 }else{
  road(0,0,36,4);road(1,0,3,36);
  if(id==='stars'){structure('Pagoda',1.94,-5.19,3.23,3.1,346,.797);structure('Tower',-3.53,-.5,2.22,2.28,392,.729,'첨성대','stars').frames=12;npc('Officer',-1,-2,'관상감 관원','stars','?')}
  if(id==='pond'){structure('Pagoda',2.77,-4,3.1,3,328,.797);tree(-6,2.3);add('Spring',-3.5,-1.86,478,.551,{label:'포석정',act:'heal',frames:16})}
  if(id==='tomb')for(let i of [-1,1]){add('Mound',i*5,-1,466,.614);block(i*5,-1,4,4);add('Lion',i*3,1,149,.73)}
  if(id==='hahoe'){structure('MaskGate',-3.7,-.23,3.52,3.44,421,.655,'하회마을 탈문','travel').to='masks';gate(-2.46,2.2,'masks','탈놀이 마당');structure('Manor',4.7,-4,5,3,467,.636);
    structure('Talisman',2.88,-1.83,2.35,.56,265,.68);
    structure('MaskStage',-5.52,5.12,4.53,3.16,451,.636);
    npc('Merchant',2.12,-.27,'탈 장인','maskQuest','!')}
  if(id==='jail')structure('Jail',-3,-2,3.22,3.27,410,.64,'옥사','jail');
  if(type==='산'){
   if(id==='songni'||id==='juwang')structure('Pagoda',-3,1,2,2,282,.797);
   if(id==='pass')structure('Gate',0,-7,4,1.62,460,.66,'이화령 고개','travel').to='sobaek';
   const mountain=id==='snow'?'Snow':['taebaek','juwang','seorak'].includes(id)?'Ridge':'Hills';
   for(let i=-13;i<=13;i+=3.91)for(let j of [-1,1]){
     const u=Math.sin(i*1.91+j*15+id.length*3.2);
     const peak=structure(mountain+(u>.03?'B':''),j*(7.98+.51*u),i,4.31,3.64,435+u*58,.65);
     peak.flip=u<-.4||u>.68
   }
   mob(-2.61,-4,'Dokkaebi','산도깨비',3);mobs.at(-1).w=127;mob(3,2,'Bunny','산토끼',1);npc('Guide',1.22,-3.76,'약초꾼','herb','?')
  }
 }
 const links=roads.flatMap(line=>{let i=line.indexOf(id);return i<0?[]:[line[i-1],line[i+1]].filter(Boolean)});
 if(groundType==='country'){
  const points=type==='산'?[[0,-10],[0,10],[1.24,5.7],[-2.7,6.38]]:[[0,-10],[0,10],[10,0],[-10,0]];
  [...new Set(links)].filter(p=>p!=='masks').slice(0,4).forEach((p,i)=>gate(...points[i],p));
  if(!['stars','hahoe','jail','pond'].includes(id))add('sign',2.5,-1.6,128,.4,{label:places[id][0],act:'atlas'});
 }
 if(groundType==='country'||groundType==='river'&&id!=='river'){
  for(let i=0;i<92;i++){
   let x=rnd()*33-16.5,y=rnd()*33-16.5;
   if(paths.some(r=>inside(x,y,r,.9))||!openAt(x,y)||objects.some(it=>Math.hypot(it.x-x,it.y-y)<1.55)||groundType==='river'&&Math.abs(y+4)<4.5)continue;
   if(rnd()<.38)tree(x,y,rnd()<.17,214+rnd()*121);else flower(x,y,55+rnd()*51)
  }
 }
 for(const [from,to,x,y] of [['town','incheon',-1.62,8.32],['town','seorak',-2,-7.66],['farm','jail',.14,7.76],['seorak','ham',2.5,-6],['ham','pyong',-1.52,7.8],['port','stars',-1.02,6.5],['stars','lake',-2,7],['sobaek','hahoe',1.18,-6.1],['jiri','nakdong',-1,-6],['charyeong','songni',1,-6],['taebaek','juwang',-1.86,-6],['taebaek','gangneung',2,4.7],['hahoe','stars',7,1.2]]){
   if(from===id&&!portals.some(q=>q.to===to))gate(x,y,to)
 }
 for(let o of objects)if(o.key==='Wall'){o.flip=!o.flip;o.w=397}
 if(id==='lake'){
   add('Boat',5,-4.63,243,.78);tree(-6.5,2.55,true,293);
   add('Pagoda',5,2.22,276,.797);block(5,2.22,2.3,2.33)
 }
 if(id==='nakdong'){add('MaskGate',-7.8,-8.79,334,.655,{label:'하회 나루',act:'travel',to:'hahoe'});block(-7.8,-8.79,3,2)}
 if(id==='geum'){tree(-6.2,.93,true);structure('Inn',4.12,-9.46,3.49,2.84,367,.63,'나루 주막','heal')}
 if(id==='daedong')structure('Hall',5.68,-9.56,4.3,2.78,452,.64,'대동강 객주','shop');
 if(type==='산'){
   for(let j of [-1,1])for(let i=-12;i<13;i+=1.12){
     let a=j*(4.52+rnd()*.49);
     if(rnd()<.26)tree(a,i,false,145+rnd()*70);else flower(a,i,60+rnd()*63)
   }
 }
 if(['port','gangneung','jeju','incheon'].includes(id)){
   gate(12.41+reach-10,-2.46,id==='jeju'?'port':'jeju','나루터');
 }
 regionalDetails(id);raid.setup(id);boundaries(id);tycoon.scene(id);
 // Loading may widen a 읍성 saved before the wide board (tycoon.scene). Lay it out again on the wider board.
 if(townReach(id)!==reach){mapSetup(id);return}
 if(!plates[id]){clearFloor();landscapeShadows()}miniDirty=true;
}
// The town in view reached 읍성: lay the scene out again on the wide board, as on re-entering.
// The hero stays where he stands; the old board lies wholly inside the new one.
function widenTown(){
 mapSetup(zone);if(!openAt(hero.x,hero.y))hero=heroAt(0,0)
}
function travel(id,arrive){
 if(!places[id])return;
 // The footer's target belongs to the place left behind: cleared until the pointer finds one here.
 const from=zone;mapSetup(id);mouse=null;$('hint').textContent='';
 hero=id==='fort'?raid.arrival(arrive):arrive&&openAt(arrive.x,arrive.y)?arrive:id==='river'?heroAt(-3,from==='farm'?1.64:-7.89):heroAt(0,0);
 if(state){courtBox();state.place=id;state.visit[id]=true;save()}
 if(id==='fort'){clearNotices();facing=5;log(raid.lit?'남한산성 남문에 도착했다. 성문을 눌러 성 안으로 들어가자.':'남한산성 남문에 도착했다. 봉화가 다섯 줄 올라야 성문이 열린다.','사냥')}else notify(places[id][0]+'에 도착했습니다.');if(id!=='fort'&&places[id][5]==='사냥터')firstTip('hunt');sound(536);closeUI()
}
