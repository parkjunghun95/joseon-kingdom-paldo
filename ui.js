'use strict';
const $=id=>document.getElementById(id),esc=v=>String(v).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let panel='',picked=0,cardPage=0,nickname='',mode='buy',choice='rice',filter='',category='전체',count=1,messages=[],channel='전체',nowtalk,ac,soundOn=true,tradeNote='',mapPoints=[];
const expCap=()=>50+state.lv*25,hpCap=()=>105+state.lv*15+(state.gear.armor?70:0),day=()=>1+Math.floor(state.seconds/600);
const button=(a,s,c='')=>'<button data-a="'+a+'" class="'+c+'">'+s+'</button>';
const icon=k=>({seafish:4,meat:5,egg:6})[k]?'<img class="icon '+k+'" src="village/produce'+({seafish:4,meat:5,egg:6})[k]+'.webp" alt="">':['coal','spear','cuirass','bow','gun','cannon'].includes(k)?'<img class="icon '+k+'" src="village/'+k+'.webp" alt="">':'<img class="icon '+k+'" src="art/G_'+(shoeBonus[k]?'boots0':k+(['armor','hat'].includes(k)?'0':''))+'.png" alt="">';
function readSave(){try{return JSON.parse(localStorage.getItem(dataKey))}catch{return null}}
// The title-screen academy never reads the campaign into play or writes it.
function save(){if(!state||!hero||state.academy)return;try{localStorage.setItem(dataKey,JSON.stringify({...state,pos:hero}))}catch{$('hint').textContent='저장 공간이 부족합니다.'}}
// A plain tone; it goes through the 효과음 크기 like every cue in sfx.js.
function sound(hz){
 if(!soundOn||!sfx.volume()||!sfx.live()||!sfx.room(.047,.36))return;
 try{const out=sfx.out();let a=ac.createOscillator(),g=ac.createGain();a.type='sine';a.frequency.value=hz;a.connect(g);g.connect(out);
 g.gain.setValueAtTime(.047,ac.currentTime);g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+.34);a.start();a.stop(ac.currentTime+.36)}catch{}
}
function log(s,ch='안내'){
 messages.push([s,ch]);if(messages.length>65)messages.shift();paintLog()
}
function paintLog(){
 $('channels').innerHTML=['전체','일반','안내','거래','사냥','임무'].map(s=>button('ch:'+s,s,s===channel?'on':'')).join('');
 $('log').innerHTML=messages.filter(m=>channel==='전체'||m[1]===channel).map(m=>'<div><b>['+m[1]+']</b> '+esc(m[0])+'</div>').join('');$('log').scrollTop=9999
}
$('say').onsubmit=e=>{e.preventDefault();let a=$('chatInput');if(a.value.trim()){channel='전체';log(state.name+'　'+a.value,'일반')}a.value='';a.blur()};
function notify(s,ch){queueNotice(s,ch==='임무'?'mission':ch==='전쟁'?'war':'etc');log(s,ch)}
// 관아 문서함: notices wait in a line instead of overwriting one another. The one on screen keeps its
// 2.66 s; the rest go 전쟁 > 임무 > 새 조합·새 차림 > 기타, six at most, and a repeated line merges.
// Only this file sets notice/notifyUntil; the rest of the game calls queueNotice, notify or clearNotices.
// Behind the town desk or the war room the field is hidden and the line waits. A 기타 line (a reply,
// an arrival) is dropped if it waits more than 5 s, so it never shows late or at the wrong place.
// A line with a key (queueNotice(s,kind,key)) is the latest word on one thing, such as the 봉화 stage: a newer line
// with that key takes the place of the one still waiting, and a full line drops another line rather than it.
const noticeRank={war:0,mission:1,new:2,etc:3};
let notices=[],noticeCount=1,noticeKind='etc',noticeShown='',noticeKey;
function lineUp(){notices.sort((a,b)=>noticeRank[a.kind]-noticeRank[b.kind]);while(notices.length>6)notices.splice(notices.findLastIndex(n=>!n.key),1)}
// The notice on screen leaves it; unless it is 기타, or a newer line with its key waits, it goes back to the head of
// the line to be shown in full later.
function holdNotice(){
 if(t<notifyUntil&&noticeKind!=='etc'&&!(noticeKey&&notices.some(n=>n.key===noticeKey)))notices.unshift({text:notice,kind:noticeKind,n:noticeCount,at:t,key:noticeKey});
 notifyUntil=0;lineUp()
}
function queueNotice(s,kind='etc',key){
 pumpNotices();if(!(kind in noticeRank))kind='etc';
 if(key)notices=notices.filter(n=>n.key!==key);
 if(t<notifyUntil&&notice===s){noticeCount++;if(noticeRank[kind]<noticeRank[noticeKind])noticeKind=kind;if(!notices.length)notifyUntil=t+2.66;return}
 const same=notices.find(n=>n.text===s);
 if(same){same.n++;same.at=t;if(noticeRank[kind]<noticeRank[same.kind])same.kind=kind}
 else notices.push({text:s,kind,n:1,at:t,key});
 lineUp();pumpNotices()
}
// 이방 explains a desk the first time it opens: a window name, a town view or a ledger tab
// (any ledger tab with a line here, e.g. 'guests' for the 손님 도감 tab).
const tipLines={
 book:'장부에는 장마다 찾아온 손님과 매출, 그냥 돌아간 까닭이 적힙니다.',
 combos:'조합 탭에는 찾은 조합이 쌓입니다. 어울리는 가게를 가까이 지으면 새 조합이 열립니다.',
 council:'비변사에서는 장수를 영입하고 대장과 부장을 정합니다. 장비는 장수를 고른 뒤 장비 탭에서 줍니다.',
 bounty:'토벌 방에서는 장수를 사냥터로 보냅니다. 보내기 전에 승산을 말씀드립니다.',
 atlas:'팔도 지도에서 지명을 누르면 그곳으로 바로 갑니다. 고을 장부로 고을 형편도 살펴보세요.',
 post:'역참에서 말을 갈아타면 팔도 어느 고을로든 바로 떠날 수 있습니다.',
 hunt:'사냥터에서는 짐승을 누르면 알아서 싸웁니다. 가죽과 석탄은 공방과 대장간에 쓰입니다.',
 siegeSpace:'성곽길에서는 Space를 누르면 가장 가까운 병사에게 다가가 알아서 싸웁니다.',
 guests:'손님 도감에는 한 번이라도 찾아온 손님과 단골이 적힙니다.',
 study:'서당 연구에서는 손님이 쌓아 준 인심으로 연구를 하고 장인 비법서를 삽니다.',
 annals:'고을 연대기에는 고을들이 처음 이룬 일이 날짜와 함께 적힙니다.',
 hintshop:'비결 장수는 정월 첫 장에만 옵니다. 찾지 못한 조합의 짝 건물을 팔고, 산 비결은 장부 조합 탭에 남습니다.'
};
let tipLine=[],tipUntil=0;
$('stage').insertAdjacentHTML('beforeend','<div id="ibang" hidden></div>');
function pumpNotices(){
 // A count belongs to its line: anything else on screen shows without one.
 if(notice!==noticeShown){noticeShown=notice;noticeCount=1;noticeKind='etc';noticeKey=undefined}
 notices=notices.filter(n=>n.kind!=='etc'||t-n.at<=5);
 if(tycoon.editing||warRoom.on)holdNotice();
 else if(t>=notifyUntil&&notices.length){const n=notices.shift();notice=noticeShown=n.text;noticeCount=n.n;noticeKind=n.kind;noticeKey=n.key;notifyUntil=t+2.66}
 const el=$('ibang'),bar=warRoom.on&&!$('deskManual')&&document.querySelector('#warOffice>footer #warTip'),card=tycoon.editing&&$('vreview');
 if(bar&&t<tipUntil&&el._bar!=null&&el._bar!==bar.textContent)tipUntil=t;
 if(t>=tipUntil&&tipLine.length){el.innerHTML='<b>이방</b><span>'+esc(tipLine.shift())+'</span>';tipUntil=t+6;el._bar=null}
 el.hidden=t>=tipUntil||(warRoom.on&&!bar);
 // In the war room 이방 speaks on the room's status line, off the cards, hiding the default footer tip beneath;
 // a new message there ends him. At the town desk he keeps beside an open 포폄 card (#vreview).
 if(el._barEl&&el._barEl!==(bar&&!el.hidden?bar:null)){el._barEl.style.visibility='';el._barEl=null}
 if(bar&&!el.hidden){
  el._bar??=bar.textContent;bar.style.visibility='hidden';el._barEl=bar;
  const r=bar.getBoundingClientRect(),s=$('stage').getBoundingClientRect();
  el.style.cssText='top:'+((r.top+r.bottom)/2-s.top)/scale+'px;left:'+(r.left-s.left)/scale+'px;transform:translateY(-50%);max-width:'+r.width/scale+'px'
 }else if(card&&!card.hidden&&!el.hidden){
  const edge=(card.getBoundingClientRect().left-$('stage').getBoundingClientRect().left)/scale-12;
  el.style.cssText='left:auto;right:'+(W-edge)+'px;transform:none;max-width:'+(edge-12)+'px';el._bar=null
 }else if(el._bar!==undefined){el.style.cssText='';el._bar=undefined}
}
// Clearing (entering the town desk or the fortress) drops 기타 only; 전쟁·임무·새 조합 wait and show later.
// clearNotices(true) drops everything, 이방 too: back to the title, or a clean screenshot.
function clearNotices(all){
 if(all)notices=[];else holdNotice();
 notices=notices.filter(n=>n.kind!=='etc');notifyUntil=0;
 if(all){tipLine=[];tipUntil=0;const el=$('ibang');el.hidden=true;if(el._barEl){el._barEl.style.visibility='';el._barEl=null}gazette.clear()}
}
// The court box ledgers. A save from before them is a game under way: its tips count as read and
// the buildings it has already unlocked are not new.
function courtBox(){
 const r=state?.realm;if(!r)return null;
 r.flags??={};
 if(!r.tips){
  r.tips={};
  if(state.quest||state.seconds>120||Object.values(state.villages||{}).some(a=>a.sites?.length)){
   for(const k in tipLines)r.tips[k]=1;
   const top=Math.max(0,...Object.values(r.lands||{}).filter(d=>!d.fallen).map(d=>d.rank||0));
   for(const [k,n] of Object.entries(dominion.unlock))if(n<=top)r.tips['new:'+k]=1
  }
 }
 return r
}
// One-off events: fn runs the first time key comes up in this game.
function once(key,fn){const r=courtBox();if(!r||r.flags[key])return false;r.flags[key]=1;fn?.();return true}
function firstTip(key){
 const r=courtBox();if(!r||!tipLines[key]||r.tips[key])return false;
 r.tips[key]=1;tipLine.push(tipLines[key]);pumpNotices();return true
}
// 이방 says a passing word of his own (a hint, not a tip of the desk); it waits in his line like the tips.
function whisper(s){tipLine.push(s);pumpNotices()}
function updateHUD(){
 if(!state)return;paintPace();
 $('money').textContent=state.money.toLocaleString()+'전';$('hudInsim').textContent='인심 '+insim.short(insim.count());$('hudInsim').dataset.tip=insim.tip;let minutes=Math.floor((state.seconds*2.4+360)%1440);$('date').textContent=day()+'일　'+Math.floor(minutes/60)+'시 '+(minutes%60)+'분';
 document.querySelectorAll('.bar').forEach((b,i)=>{const [n,m]=[[state.hp,hpCap()],[state.mp,80],[state.xp,expCap()]][i];b.querySelector('i').style.width=100*clamp(n/m,0,1)+'%';b.querySelector('span').textContent=i===2?Math.floor(n*100/m)+'%':n+' / '+m});
 $('level').textContent='Lv '+state.lv;$('pname').textContent=state.name;
 $('condition').innerHTML='<strong>　◈　생활 기술</strong>'+['농경','어획','사냥','교역'].map((s,i)=>'<div><b>'+s+'</b><span>'+state.skills[i]+' / 99</span></div>').join('');
 let weight=Object.values(state.bag).reduce((a,b)=>a+b,0);
 $('load').innerHTML='기력 게이지　'+state.mp+' / 80<br>소지품 무게　'+weight+'근';
 $('feed').innerHTML=tycoon.tip()|| (zone==='fort'?'[남한산성] '+raid.guide:state.quest<5?'[길잡이] '+mission():'[팔도기행] 방문한 지역　'+Object.keys(state.visit).length+' / '+Object.keys(places).length);
 const quick=['herbal_tonic','boyak','rice','carp','clock','medicinal_herb','wild_ginseng','armor','hat',shoeEquipped()||'boots','dokkaebi_bead','rabbit_pelt','iron_ore','timber','golden_carp','salt'];
 let html=quick.map(k=>'<button data-tip="'+(goods[k]||'팔도 지도')+'" data-a="'+(k==='clock'?'atlas':'item:'+k)+'">'+(k==='clock'?'<b class="clock">◷</b>':state.bag[k]?icon(k)+'<small>'+state.bag[k]+'</small>':'')+'</button>').join('');
 if($('belt').dataset.last!==html){$('belt').innerHTML=html;$('belt').dataset.last=html}
}
function setupHUD(){
 // A new or loaded game starts with no clicks heard and no bubble up.
 sayings.forget();
 loadStrides(state.id);
 $('hud').hidden=false;
 $('commands').innerHTML=[['status','상태정보','◉'],['bag','소지품','▣'],['shop','대상전','文'],['atlas','팔도지도','▤'],['build','건설 K','⌂'],['tasks','임무','✦'],['policy','국정','◈']].map(([k,s,i])=>button(k,'<em>'+i+'</em>'+s)).join('');paintLog();updateHUD()
}
function requisition(k='rice',n=1,all=false){
   if(!Object.hasOwn(goods,k)||!tycoon.editing||state.realm?.battle)return;
   $('overlay').classList.add('purchaseDesk');
   $('townUI').inert=true;$('warUI').inert=true;
   // Searched for the one good when asked for it (not a row below the first screen); the general 대상전 button and 새로고침 show all.
   mode='buy';filter=all?'':goods[k];category='전체';count=clamp(n,1,99);choice=k;tradeNote='';shop()
}
function closeUI(){
 const returning=$('overlay').classList.contains('purchaseDesk');
 if(returning){$('overlay').classList.remove('purchaseDesk');$('townUI').inert=false;$('warUI').inert=false}
 panel='';$('overlay').innerHTML='';$('tip').style.display='none';keys.clear();if(state){save();updateHUD();if(returning){if(warRoom.on)warRoom.refresh();else tycoon.refresh()}}}
function newGame(destination="palace",academy=false){
 channel='전체';lastStrike=0;
 state={id:picked,name:nickname.trim()||actors[picked],money:1500,hp:120,mp:80,lv:1,xp:0,bag:{rice:5,herbal_tonic:6,iron_ore:2,timber:4,salt:3},gear:{},stock:{},visit:{},skills:[0,0,0,0],bank:0,tax:10,kills:0,masks:0,seconds:0,quest:0,beacon:{fill:0,stage:0}};
 if(academy)state.academy=true;else state.heir=true;
 messages=[];setupHUD();travel(destination)
}
function home(){
 loadStrides(picked);
 save();state=null;hero=null;sayings.forget();panel='home';clearNotices(true);$('hud').hidden=true;let prior=readSave(),start=cardPage*3;
 const management=tycoon.entryPoint(prior);
 const launch='<div class="beginJourney">'+button('start','새 여정 시작','start')+
   (prior?button('resume',esc(prior.name)+' 이어하기','start'):'')+
   button('openTown','<img src="village/bazaarUp.webp" alt=""><span>'+places[management][0]+' 장터 경영<small>'+(prior?esc(prior.name)+'의 마을로 이동':'밭부터 짓고 첫 장을 열어요')+'</small></span>','start openTown')+
   button('academy','<i aria-hidden="true"></i><span>함락전 연습<small>육전 · 해전　저장과 별개</small></span>','start openTown academy')+'</div>';
 const profiles=['백성들의 목소리를 듣는 왕세손','별을 읽고 길을 찾는 관상감의 서생','저잣길을 누비는 젊은 보부상','팔도 이야기를 모으는 소리꾼','책 속에서 세상을 배우는 선비','약초와 산길에 밝은 의녀'];
 $('overlay').innerHTML='<section class="home"><h1>조선킹덤　·　인물 선택</h1><div class="row">'+button('prev','◀')+'<div class="cards">'+[start,start+1,start+2].map(i=>button('pick:'+i,'<img src="art/Standing_d46_hero_'+heroIds[i]+'.png"><strong>'+actors[i]+'<small>'+profiles[i]+'</small></strong>',picked===i?'on':'')).join('')+'</div>'+button('next','▶')+'<span class="pageNo">'+(cardPage+1)+' / 2</span></div><div class="row">인물 이름　<input id="nickname" maxlength="8" placeholder="'+actors[picked]+'" value="'+esc(nickname||actors[picked])+'"></div>'+launch+'</section>';
 $('nickname').oninput=e=>nickname=e.target.value
}
function win(name,title,html,cls=''){
 panel=name;keys.clear();route=[];target=null;going=false;firstTip(name);
 $('overlay').innerHTML='<section class="panel '+cls+'"><header><b>'+title+'</b>'+button('close','×')+'</header><div class="pad">'+html+'</div></section>';
 let head=document.querySelector('.panel header'),el=head.parentElement;
 head.onpointerdown=e=>{if(e.target.closest('button'))return;let [x,y]=pos(e),l=el.offsetLeft,u=el.offsetTop;head.setPointerCapture(e.pointerId);head.onpointermove=ev=>{let[a,b]=pos(ev);Object.assign(el.style,{left:clamp(l+a-x,0,W-el.offsetWidth)+'px',top:clamp(u+b-y,0,H-el.offsetHeight)+'px',bottom:'auto',right:'auto'})};head.onlostpointercapture=()=>head.onpointermove=null}
}
function talk(o,words,action='close',label='확인'){
 nowtalk=o;win('talk',o.label||'길잡이',words+'<br><br><div class="row">'+button(action,label,'ok')+'</div>','talk');
 const src={Guide:'guide',Merchant:'haengsu',Officer:'official',Guard:'officer_kang'}[o.key];
 if(src)$('overlay').insertAdjacentHTML('afterbegin','<img id="speaker" src="art/Standing_npc_'+src+'.png">')
}
// Where the 팔도 순행 sends the hero now (the 임무 수첩 button, the mark on the 팔도 전도); nothing once it is done.
function questGoal(){return state.academy?'':['palace','town','farm','hahoe','palace'][state.quest]||''}
function mission(){return ['대전 승지를 클릭해 첫 임무를 받으세요.','한양 대상전에서 물품을 구입하세요.','수원에서 K로 밭을 짓고 첫 쌀 배달을 받으세요.','하회마을 탈문 안에서 탈 도깨비 3마리를 잡으세요. ('+Math.min(3,state.masks)+'/3)','대전 승지에게 돌아가 보상을 받으세요.','팔도 순행을 마쳤습니다.'][state.quest]}
function give(id,n){state.bag[id]=(state.bag[id]||0)+n}
function earn(n){
 state.xp+=n;
 while(state.xp>=expCap()){state.xp-=expCap();state.lv++;state.hp=hpCap();state.mp=80;sound(850);flash(hero,'레벨 상승!','#ffec55');notify(state.lv+'레벨이 되었습니다.','임무')}
}
function skill(i){state.skills[i]=Math.min(99,state.skills[i]+1)}
// How the court addresses the hero: the 왕세손 is 저하, everyone else is called by name.
const honorific=()=>state.id===0?'저하':esc(state.name)+'님';
function interact(o){
 sound(580);
 // A catch still cooling down takes the click silently: no line, as nothing happens.
 const said=o.act==='fish'&&state.seconds<(state.lastCatch||0)?null:sayings.hear(o),before=document.querySelector('#overlay .panel');
 switch(o.act){
  case 'raid':raid.enter(o);break;
  case 'travel':travel(o.to);break;
  case 'main':
   if(!state.quest){state.quest=1;talk(o,state.id===0?'저하, 어명이옵니다. 팔도 순행에 앞서 한양 장터의 물가부터 직접 살펴 주시옵소서.<br>남쪽 광화문을 지나 대상전에서 물건을 하나 사 오시면 되옵니다.':honorific()+', 어명을 받들어 팔도 순행을 맡아 주셔야겠습니다. 먼저 한양 장터의 물가부터 직접 살펴 주십시오.<br>남쪽 광화문을 지나 대상전에서 물건을 하나 사 오시면 됩니다.','atlas','지도로 보기')}
   else if(state.quest===4){state.quest++;state.money+=700;give('armor',1);earn(250);talk(o,state.id===0?'저하, 어명을 받든 팔도 순행을 무사히 마치셨사옵니다. 백성들이 고마운 마음을 담아 두정갑과 700전을 바쳤사옵니다.':honorific()+', 어명을 받든 팔도 순행을 무사히 마치셨군요. 백성들이 고마운 마음을 담아 두정갑과 700전을 보내왔습니다.','bag','보상 보기')}
   else talk(o,mission());break;
  // Before 저하 the 승지 is not raised (압존법).
  case 'guide':talk(o,state.id===0?'저하, 기다리고 있었사옵니다.<br>대전 승지가 어명을 받들고 기다리고 있사옵니다. 머리 위에 느낌표가 떠 있는 이를 찾아가시옵소서. 땅을 클릭하시면 그곳으로 걸어가실 수 있사옵니다.':honorific()+', 경복궁에 잘 오셨어요.<br>대전 승지께서 어명을 받아 두고 기다리고 계세요. 머리 위에 느낌표가 떠 있는 분을 찾아가 보세요. 땅을 클릭하면 그곳으로 걸어갈 수 있어요.','tasks','임무 보기');break;
  case 'maskQuest':talk(o,'탈문 앞의 빛을 밟으면 탈놀이 마당으로 갈 수 있소. 탈 도깨비를 클릭하면 자동으로 싸우지.','go:masks','사냥터 입장');break;
  case 'training':talk(o,'초보자 사냥터에서 먼저 솜씨를 시험해 보시겠습니까?','go:practice','입장하기');break;
  case 'heal':state.hp=hpCap();state.mp=80;talk(o,'잠시 앉아 쉬었다 가세요. 체력과 기력을 모두 회복했어요.');break;
  case 'build':tycoon.show();break;
  case 'atlas':if(o.label==='역참')firstTip('post');ui('atlas');break;
  case 'fish':
   if(state.mp<4){notify('기력이 부족합니다. 약방을 방문하세요.');break}
   if(state.seconds<(state.lastCatch||0))return;state.lastCatch=state.seconds+2;state.mp-=4;let k=Math.random()<.15?'golden_carp':'carp';give(k,1);skill(1);earn(18);notify(goods[k]+' 한 마리를 낚았습니다.');flash(hero,goods[k]+' +1');break;
  case 'herb':if(state.mp>=6){give('medicinal_herb',1);state.mp-=6;notify('약초를 캤습니다.')}else notify('약방에서 기력을 회복하세요.');break;
  case 'drum':sound(97);talk(o,'둥, 둥, 둥! 신문고가 울립니다.<br>백성들이 올린 청을 살피고 세율을 정해 주세요.','policy','국정 보기');break;
  case 'pickFruit':
   if(state.citrus===day()){notify('내일 다시 오면 귤이 익어 있을 거예요.');break}
   state.citrus=day();state.hp=Math.min(hpCap(),state.hp+28);state.mp=Math.min(80,state.mp+15);skill(0);
   flash(hero,'제주 감귤　+28','#ffda4b');notify('감귤을 따 먹었습니다. 체력 +28 · 기력 +15');save();updateHUD();break;
  case 'stars':talk(o,'태엽이 돌아가며 별의 위치를 짚습니다.<br>오늘의 관측을 마쳤습니다.');if(state.stars!==day()){state.stars=day();earn(30)}break;
  case 'jail':talk(o,state.id===0?'저하, 저잣길에서 잃어버린 목함 하나만 찾아 주시옵소서.':honorific()+', 저잣길에서 잃어버린 목함 하나만 찾아 주시오.','rescue','목함 건네기');break;
  default:ui(o.act)
 }
 sayings.pin(said,before);
 save();updateHUD()
}
function attack(m){
 if(m.raid)return raid.attack(m);
 if(m.dead){target=null;return}lastStrike=t;fx=.21;m.damage=.17;
 let aim=proj(m.x-hero.x,m.y-hero.y);facing=(Math.round(Math.atan2(-aim[0],aim[1]*2)*4/Math.PI)+8)%8;
 let damage=14+state.lv*4+(state.gear.hat?10:0);
 m.hp-=damage;sound(141);flash(m,'−'+damage,'#ffdf67');
 if(m.hp<=0){
   // Coins are level + 2 (3 a hare, 6 a 탈 도깨비). The material and its coal come with the first kill of a kind and
   // then every 75 hares, 60 탈 도깨비 or 10 산도깨비 (state.hunted counts them, from 0 in an older save), so a minute
   // of hunting, coins and materials sold at a 대상전, stays within about 1.5 장 of the market of that stage.
   m.dead=t+12;target=null;let drop=m.key==='Bunny'?'rabbit_pelt':m.key==='Dokkaebi'?'dokkaebi_bead':'iron_ore',coin=m.lvl+2;
   const hunted=state.hunted??={};hunted[drop]=(hunted[drop]||0)+1;
   const found=hunted[drop]%{rabbit_pelt:75,iron_ore:60,dokkaebi_bead:10}[drop]===1;
   state.money+=coin;if(found)give(drop,1);skill(2);state.kills++;if(zone==='masks'){state.masks++;if(state.quest===3&&state.masks>=3)state.quest=4}
   const bonus=found&&(zone==='masks'||m.lvl>1||state.kills%3===0);
   if(bonus)give('coal',1);
   if(state.realm){state.realm.hunts=(state.realm.hunts||0)+1;if(bonus)state.realm.fieldCoal=(state.realm.fieldCoal||0)+1}
   earn(24*m.lvl);log(m.name+' 처치　'+(found?goods[drop]+' +1　':'')+(bonus?'석탄 +1　':'')+coin+'전','사냥');save()
 }else creatures.retaliate(m);
}
function useItem(k){
 if(!state.bag[k])return ui('bag');
 if(shoeBonus[k])equipFeet(k);
 else if(['armor','hat'].includes(k)){
  state.gear[k]=!state.gear[k];state.hp=Math.min(state.hp,hpCap());notify(goods[k]+(state.gear[k]?' 착용':' 해제'));
 }else if(['herbal_tonic','boyak','rice','carp','wild_ginseng','jujube','medicinal_herb'].includes(k)){
   give(k,-1);state.hp=Math.min(hpCap(),state.hp+(k==='boyak'?100:36));state.mp=Math.min(80,state.mp+14);notify(goods[k]+' 사용')
 }else{choice=k;mode='sell';category='전체';filter='';count=1;tradeNote='';return shop()}
 if(panel==='bag')ui('bag');save();updateHUD()
}
function unit(k){
 const base=prices[Object.keys(goods).indexOf(k)],adj=1+(Object.keys(places).indexOf(zone)%4)*.035+(state.tax-10)/100;
 return Math.max(1,Math.floor(base*adj*(mode==='buy'?1:wholesale()?.9:.72)))
}
// A finished 대상전 in the current town buys at wholesale.
function wholesale(){return dominion.held(zone)&&!!state.villages?.[zone]?.sites?.some(s=>s.k==='tradehall'&&s.phase==='done')}
function stock(k){return state.stock[zone+k]??(prices[Object.keys(goods).indexOf(k)]>300?3:45)}
const groupOf=k=>{
 if(shoeBonus[k]||['armor','hat'].includes(k))return '장비';
 if(['golden_carp','carp','seafish'].includes(k))return '수산물';
 if(['medicinal_herb','herbal_tonic','boyak','wild_ginseng'].includes(k))return '약';
 if(['rice','wild_berry','jujube','salt','egg','meat'].includes(k))return '음식';
 if(k==='iron_ore'||k==='coal')return '광물';
 if(['spear','cuirass','bow','gun','cannon'].includes(k))return '군수품';
 return '기타'
};
function net(k){let total=unit(k)*count;return mode==='sell'?total-Math.floor(total*.012):total}
function shop(){
 const back=$('overlay').classList.contains('purchaseDesk')?button('close',warRoom.on?'군영으로 돌아가기':'건설로 돌아가기','ok'):'';
 let options=Object.keys(goods).filter(k=>(mode==='buy'||state.bag[k])&&goods[k].includes(filter)&&(category==='전체'||category===groupOf(k)));
 if(!options.includes(choice))choice=options[0];
 let k=choice;
 win('shop','대상전　-　['+places[zone][0]+']','<div class="card"><img style="width:55px;height:46px;object-fit:cover;object-position:50% 5%;border:1px solid #987f60" src="art/Standing_npc_haengsu.png">팔 때 수수료 1.2%(살 때는 없음)　·　지역별 시세 적용'+(wholesale()?'　·　<b>대상전 도매가 0.9배</b>':'')+'\n세율 '+state.tax+'%는 마을 가게 매출에'+(state.tax===10?'만 붙습니다':' 붙고 대상전 값은 '+(state.tax>10?'+':'−')+Math.abs(state.tax-10)+'%')+'　　소지금 '+state.money.toLocaleString()+'전</div><div class="row">'+button('sell','아이템 판매',mode==='sell'?'on':'')+button('buy','아이템 구매',mode==='buy'?'on':'')+'</div><div class="row"><input id="filter" placeholder="아이템 검색" value="'+esc(filter)+'">'+button('find','검색')+button('reset','새로고침')+'</div><div class="row">유형별 검색<select id="sort">'+['전체','장비','음식','수산물','약','광물','군수품','기타'].map(c=>'<option '+(category===c?'selected':'')+'>'+c+'</option>').join('')+'</select>수량<input type="number" id="count" min="1" max="99" value="'+count+'" style="width:68px">'+button('deal',mode==='buy'?'구입':'판매','ok')+'</div><div style="height:228px;overflow:auto"><table class="list"><tr><th>물품명</th><th>가격</th><th>수량</th></tr>'+options.map(id=>'<tr data-a="select:'+id+'" class="'+(id===choice?'selected':'')+'"><td>'+icon(id)+'　'+goods[id]+'</td><td>'+unit(id).toLocaleString()+'전</td><td>'+(mode==='buy'?stock(id):state.bag[id])+'</td></tr>').join('')+'</table></div><div class="card">'+(k?'▼ 선택 아이템 정보　['+goods[k]+']　보유 '+(state.bag[k]||0)+'개<br>'+(mode==='sell'?'수수료 차감 후':'합계')+' <b id="total">'+net(k)+'</b>전　'+({armor:'체력 +70, 방어 +9',hat:'공격 +10',boots:'달리기 105%',silkBoots:'달리기 112%',cloudBoots:'달리기 120% (최고)',coal:'대장간과 조선소에 필요',cuirass:'보병 모집 · 장수 방어구',spear:'창병·기병 모집 · 장수 무기',bow:'궁병 모집 · 장수 무기',gun:'조총병 모집 · 장수 무기',cannon:'군선에 최대 두 문 장착'}[k]||''):'조건에 맞는 물품이 없습니다.')+'</div><b style="color:#a73825">'+tradeNote+'</b>'+back);
 document.querySelector('.list .selected')?.scrollIntoView({block:'nearest'});
 $('sort').onchange=e=>{category=e.target.value;shop()};$('filter').onkeydown=e=>{if(e.key==='Enter'){filter=e.target.value.trim();shop()}};$('count').oninput=e=>{count=clamp(Math.floor(+e.target.value)||1,1,99);if($('total'))$('total').textContent=net(k)};
 document.querySelector('.list tr.selected')?.scrollIntoView({block:'nearest'})
}
function deal(){
 let k=choice;if(!k)return;let sum=net(k),buy=mode==='buy';
 if(buy&&(sum>state.money||count>stock(k))){tradeNote='소지금 또는 재고가 부족합니다.';sfx.play('fail')}
 else if(!buy&&(state.bag[k]||0)-(state.gear[k]?1:0)<count){tradeNote='장착 중인 물품이나 보유 수량을 확인하세요.';sfx.play('fail')}
 else{
  let d=buy?count:-count;state.stock[zone+k]=stock(k)-d;give(k,d);state.money+=buy?-sum:sum;gazette.deal(zone,buy,sum);if(!buy)tycoon.sold(k,count);skill(3);tradeNote=goods[k]+' '+count+'개 '+(buy?'구매':'판매')+' 완료';log(tradeNote,'거래');if(buy&&zone==='town'&&state.quest===1){state.quest=2;earn(35)}sound(777)
  // Bought from a desk (병영's '철갑 부족 · 대상전'), the desk behind shows it at once, not only after closing.
  if($('overlay').classList.contains('purchaseDesk')){if(warRoom.on)warRoom.refresh();else tycoon.refresh()}
 }
 shop();updateHUD();save()
}
function atlas(){openPaldoAtlas()}
function ui(a){
 let [op,v]=a.split(':');sfx.play('click');$('tip').style.display='none';
 switch(op){
 case 'build':tycoon.show();break;
 case 'mount':togglePony();save();updateHUD();break;
 case 'againKing':raid.again();break; case 'raidStart':raid.restart();break; case 'backToPass':raid.back();break;
 // ◀ ▶ turn the page and keep the choice. The name field shows the pick's own name until one is typed; a typed
 // name stays through pages and picks (one that is a character's name counts as not typed).
 case 'pick':if(actors.includes(nickname.trim()))nickname='';picked=+v;home();break;
 case 'prev':case 'next':cardPage=1-cardPage;home();break;
 case 'start':if(readSave()&&!confirm('새 여정으로 현재 저장한 진행 상황을 교체할까요?'))return;newGame();break;
 case 'academy':{
   newGame('farm',true);tycoon.show({ty:'military',to:'drill'});break
 }
 case 'openTown':{
   const prior=readSave(),id=tycoon.entryPoint(prior);
   if(prior){state=prior;setupHUD();travel(id,state.place===id?state.pos:undefined)}
   else newGame(id);
   tycoon.show({ty:'opening'});save();break
 }
 case 'resume':state=readSave();if(state){setupHUD();travel(state.place,state.pos);if(state.realm?.battle)tycoon.show()}break;
 case 'home':home();break;
 case 'mini':$('minibox').classList.toggle('closed');break;
 case 'close':closeUI();break;
 case 'ch':channel=v;paintLog();break;
 case 'farmQuest':travel('farm');tycoon.show();break;
 case 'go':travel(v);break;
 case 'manageTown':tycoon.manage(v);break;
 case 'shop':mode='buy';filter='';category='전체';count=1;choice='rice';tradeNote='';shop();break;
 case 'buy':case 'sell':mode=op;count=1;tradeNote='';filter='';category='전체';shop();break;
 case 'reset':filter='';count=1;tradeNote='';shop();break;
 case 'find':filter=$('filter').value.trim();shop();break;
 case 'select':choice=v;tradeNote='';shop();break;
 case 'deal':deal();break;
 case 'atlas':atlas();break;
 case 'potion':useItem('herbal_tonic');break;
 case 'item':useItem(v);break;
 case 'bag':win('bag','소지품　-　'+esc(state.name),'<div class="row">소지금　'+state.money+'전　'+button('shop','대상전')+button('status','상태정보')+'</div><div class="grid">'+Object.keys(goods).filter(k=>state.bag[k]).map(k=>'<button data-a="item:'+k+'" data-tip="'+goods[k]+'　'+(state.gear[k]?'착용 중':'보유 '+state.bag[k])+'" class="'+(state.gear[k]?'on':'')+'">'+icon(k)+'<small>'+goods[k]+' '+(shoeBonus[k]?(100+shoeBonus[k])+'%':state.bag[k])+'</small></button>').join('')+'</div><div class="card">달리기 '+footRate()+'%　·　신발은 한 켤레만 착용할 수 있습니다.<br>음식·약은 클릭하면 사용합니다. 장비는 클릭해서 착용하거나 벗을 수 있습니다. 그 외 물품을 선택하면 판매창이 열립니다.</div>');break;
 case 'status':win('status','상태 정보　-　'+esc(state.name),'<div class="card">이름　'+esc(state.name)+'　　　Lv.'+state.lv+'\n경험치　'+state.xp+' / '+expCap()+'\n체력　'+state.hp+' / '+hpCap()+'　　　기력　'+state.mp+' / 80\n공격력　'+(14+state.lv*4+(state.gear.hat?10:0))+'　　　방어력　'+(state.gear.armor?9:0)+'\n달리기　'+footRate()+'%　　　승마　145%　'+button('mount',mounted()?'말 내리기':'말 타기')+'\n사냥 기록　'+state.kills+'마리\n착용　'+(Object.keys(state.gear).filter(k=>state.gear[k]).map(k=>goods[k]).join(' · ')||'없음')+'</div>'+button('bag','소지품')+button('bank','전장'));break;
 case 'tasks':win('tasks','임무 수첩','<div class="card">팔도 순행　'+state.quest+' / 5\n\n'+mission()+'\n\n보상　경험치 250 · 700전 · 금빛 두정갑</div>'+(state.quest===2?button('farmQuest','수원에서 농사 시작'):questGoal()?button('go:'+questGoal(),'목적지로 이동'):'')+button('atlas','팔도 지도')+tycoon.tasks());break;
 case 'rescue':if(state.bag.wooden_chest&&!state.rescue){give('wooden_chest',-1);state.rescue=true;earn(130);state.money+=190;talk(nowtalk,state.id===0?'황공하옵니다. 이 은혜는 잊지 않겠사옵니다! 190전을 받았습니다.':'고맙소. 이 은혜는 잊지 않겠소! 190전을 받았습니다.')}else talk(nowtalk,state.id===0?(state.rescue?'덕분에 목함을 되찾았사옵니다.':'대상전에서 목함을 하나 구해 주시옵소서.'):state.rescue?'덕분에 목함을 되찾았소.':'대상전에서 목함을 하나 구해 주시오.','shop','대상전');break;
 case 'daily':if(state.daily!==day()){state.daily=day();state.money+=110;give('herbal_tonic',2);notify('출석 보상　110전 · 쌍화탕 2개')}else notify('오늘의 보상은 이미 받았습니다.');break;
 case 'bank':win('bank','전장　-　입출금','<div class="card">통장 잔액　'+state.bank+'전\n현재 소지금　'+state.money+'전</div><div class="row">금액<input id="amount" type="number" min="1" value="100">'+button('deposit','입금')+button('withdraw','출금')+'</div><div class="row">'+button('allIn','소지금 모두 입금')+button('allOut','전액 출금')+'</div>');break;
 case 'allIn':case 'allOut':$('amount').value=op==='allIn'?state.money:state.bank;ui(op==='allIn'?'deposit':'withdraw');break;
 case 'deposit':case 'withdraw':{let n=Math.floor(+$('amount').value);if(n>=1&&n<=(op==='deposit'?state.money:state.bank)){let q=op==='deposit'?n:-n;state.bank+=q;state.money-=q;ui('bank')}else notify('금액을 확인하세요.');break}
 case 'policy':win('policy','육조　-　국정','<div class="card">시전 세율　'+state.tax+'%\n매매 가격에 세율이 적용됩니다. 가게가 번 돈에서 품삯을 뺀 뒤 이 비율만큼 고을 금고에 보관합니다.\n방문 지역　'+Object.keys(state.visit).length+'곳</div>'+button('tax:-1','− 1%')+button('tax:1','＋ 1%')+button('go:hall','근정전으로'));break;
 case 'tax':state.tax=clamp(state.tax+(+v),0,25);ui('policy');break;
 case 'help':win('help','조작 안내','<div class="card">땅을 클릭하거나 방향키와 WASD로 이동합니다.\n인물과 건물, 물고기를 클릭하면 다가가서 상호작용합니다.\n빛나는 원을 클릭하면 다음 지역으로 이동합니다.\n\nH　제주 조랑말 타기 / 내리기　·　승마 145%\n대상전에서 신발을 구입한 뒤 소지품에서 착용하세요. 달리기는 최대 120%입니다.\nG　가까운 대상과 상호작용\nSpace　가까운 사냥감 자동 공격\n1　쌍화탕 사용　　M　팔도 지도　　B　소지품\nK　마을 건설 / 돌아가기　·　M 지도에서 고을 장부 열기\n경영 중　V 후보지 기억　R 입구 전환　F 따라가기　L 장부　Space 정지\n밭을 놓고 시전을 지어 보세요. 손님이 진열된 물건을 사면 매출이 오릅니다.\nJ　군영 · 장수 영입, 육전과 해전 연습, 읍성에서 함락전 출정\n전투 중　드래그 선택 · 우클릭 이동과 공격 · F 전군 진격 · Esc 도움말\nC　상태 정보　　Q　임무　　T　대상전\nEsc　창 닫기 / 메뉴\n\n걷기 화면의 날짜는 게임 시간 10분마다 아침 6시에 바뀝니다. 마을 달력도 같은 시간으로 흘러 1분이 장 하나, 2분이 한 달이므로 걷기 하루는 달력 다섯 달입니다. 진행 상황은 이 기기에 자동 저장됩니다. 대화 기록은 혼자 보는 메모입니다.</div>'+button('tasks','나의 임무'));break;
 case 'menu':win('menu','조선킹덤　·　메뉴','<div class="row">'+button('close','게임으로 돌아가기')+button('help','조작 안내')+button('tally','장말 결산 '+(gazette.folded()?'켜기':'끄기'))+'</div><div class="row volume"><label for="sfxLevel">효과음 크기</label><input id="sfxLevel" type="range" min="0" max="100" step="5" value="'+sfx.volume()+'"><output id="sfxShow">'+sfx.volume()+'%</output>'+button('sound','효과음 '+(soundOn?'끄기':'켜기'))+'</div><div class="row volume"><label for="bgmLevel">음악 크기</label><input id="bgmLevel" type="range" min="0" max="100" step="5" value="'+bgm.volume()+'"><output id="bgmShow">'+bgm.volume()+'%</output>'+button('music','음악 '+(bgm.on?'끄기':'켜기'))+'</div><div class="row">'+button('save','저장')+button('home','인물 선택')+button('exit','종료')+'</div>');
   $('sfxLevel').oninput=e=>{$('sfxShow').textContent=sfx.volume(e.target.value)+'%'};$('sfxLevel').onchange=()=>sfx.play('click');
   $('bgmLevel').oninput=e=>{$('bgmShow').textContent=bgm.volume(e.target.value)+'%';bgm.wake()};break;
 // Redrawn, the menu keeps the focus on the button pressed (Enter by keyboard), and music turned on starts in this click.
 case 'sound':sfx.enable(!soundOn);ui('menu');$('overlay').querySelector('[data-a=sound]').focus();break;
 case 'music':bgm.toggle();bgm.wake();ui('menu');$('overlay').querySelector('[data-a=music]').focus();break;
 case 'tally':gazette.fold(!gazette.folded());ui('menu');break;
 case 'save':closeUI();notify('현재 위치와 여정을 저장했습니다.');break;
 case 'exit':save();if(window.chrome?.webview)chrome.webview.postMessage('exit');else home();break;
 }
 // 토벌 in the help: a card of its own under the controls.
 if(op==='help')$('overlay').querySelector('.card')?.insertAdjacentHTML('afterend','<div class="card">토벌　J 군영의 토벌 탭 · 장수를 사냥터로 보냅니다. 마을 시계로 다녀오고(군영을 연 동안과 멈춤에는 서 있습니다) 결과는 알림과 전황 기록에 남습니다.</div>');
 if(state&&panel!=='home'){updateHUD();save()}
}
document.addEventListener('click',e=>{let el=e.target.closest('[data-a]');if(el)ui(el.dataset.a)});
document.addEventListener('pointermove',e=>{let el=e.target.closest('[data-tip]'),tip=$('tip');if(!el){tip.style.display='none';return}let [x,y]=pos(e);tip.style.cssText='display:block;left:'+Math.min(x+13,W-216)+'px;top:'+Math.min(y-60,H-105)+'px';tip.textContent=el.dataset.tip});
