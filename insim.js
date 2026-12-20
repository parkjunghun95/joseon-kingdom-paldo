'use strict';
// 인심: one count for the whole realm (state.realm.insim), never money. A paid order the guest is pleased with
// (that order's 만족 80+) adds 1, or 2 for a bound 단골 or a 귀한 손님. It pays for 서당 연구 and 장인 비법서
// (state.realm.study). 서당 연구 needs a finished 서당 in a held town and runs one topic at a time on the
// calendar; waiting is free, 웃돈 (40전 a 장 still to go) ends it now. It succeeds at 60% + 15% per earlier
// failure (at most 100%); a failure gives half the 인심 back. 비법서: per 업종, +6·5·4·3·2·1% on that kind of
// shop in every town, 20 인심 then ×1.5 each. Old saves start at 0; the academy reads 0 and writes nothing.
const insim=(()=>{
 const topics=[
  {id:'iang',name:'이앙법',cost:15,days:2,line:'벼가 10% 빨리 자랍니다'},
  {id:'coin',name:'상평통보 유통',cost:25,days:3,line:'시전·장터 값 +5%'},
  {id:'medic',name:'의서 강독',cost:25,days:3,line:'약방 값 +5%'},
  {id:'cook',name:'조리서 강독',cost:30,days:3,line:'주막 값 +5%'},
  {id:'drill',name:'병서 강독',cost:35,days:4,line:'장날마다 군졸 손님 +1'},
  {id:'rite',name:'향음주례',cost:40,days:4,line:'장날마다 양반 손님 +1'},
  {id:'hyang',name:'향약',cost:50,days:5,line:'관청을 장터마을부터 짓습니다'}
 ];
 const trades=[['stall','시전'],['inn','주막'],['herbs','약방'],['salon','기방'],['butcher','푸줏간'],['fishmonger','생선가게'],['fairground','장터']];
 const gains=[6,5,4,3,2,1];
 const raise={coin:['stall','fairground'],medic:['herbs'],cook:['inn']};
 const tip='흡족한 손님 1, 단골·귀한 손님 2씩 쌓입니다. 서당 연구와 장인 비법서에 씁니다. 돈으로 바꿀 수 없습니다.';
 // 흡족: the order's own 만족 at 80 or more. The 장 is the calendar's (almanac.wave).
 const bar=80,odds=f=>Math.min(100,60+15*f),bookPrice=n=>Math.round(20*1.5**n);
 const short=n=>n>=1e4?Math.floor(n/1e3)/10+'만':n.toLocaleString();
 const live=()=>!!state?.realm&&!state.academy;
 const plain=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
 const topic=id=>topics.find(q=>q.id===id);
 const blank=()=>({done:{},fails:{},tries:{},books:{},now:null});
 // Cheap reads for prices and growth, which ask often: no repair, nothing written.
 const finished=id=>{const d=live()&&state.realm.study?.done;return plain(d)&&d[id]===1};
 const owned=k=>{const b=live()&&state.realm.study?.books;return plain(b)&&Number.isSafeInteger(b[k])?Math.max(0,Math.min(gains.length,b[k])):0};
 function count(){
  if(!live())return 0;
  const r=state.realm;r.insim=Number.isFinite(r.insim)&&r.insim>0?Math.floor(r.insim):0;
  return r.insim
 }
 // The study record, repaired in place (key order kept) so a broken save never throws.
 function record(){
  if(!live())return blank();
  const r=state.realm;if(!plain(r.study))r.study=blank();
  const s=r.study,ids=topics.map(q=>q.id);
  for(const [k,keys] of [['done',ids],['fails',ids],['tries',ids],['books',trades.map(x=>x[0])]]){
   if(!plain(s[k])){s[k]={};continue}
   for(const id of Object.keys(s[k]))if(!keys.includes(id)||!Number.isSafeInteger(s[k][id])||s[k][id]<1)delete s[k][id]
  }
  for(const id in s.done)s.done[id]=1;
  for(const id in s.books)s.books[id]=Math.min(gains.length,s.books[id]);
  const n=s.now;
  if(n!==null&&!(plain(n)&&topic(n.id)&&!s.done[n.id]&&Number.isFinite(n.due)))s.now=null;
  // The topic sets the cost, and the end is never further off than the topic's own length.
  else if(n){const q=topic(n.id);n.cost=q.cost;n.due=Math.min(n.due,almanac.now().t+q.days*almanac.wave)}
  return s
 }
 // Called with each paid order; the bond is read before this order binds anyone.
 function earn(a,g,happy){
  if(!live()||!(happy>=bar))return 0;
  const n=g?.rare||a?.trade?.bonds?.some(q=>q.uid===g?.uid)?2:1;
  state.realm.insim=count()+n;return n
 }
 const bonus=k=>gains.slice(0,owned(k)).reduce((n,x)=>n+x,0);
 // Percent added to every price of that kind of shop: its books and the research for it.
 function lift(k){
  let p=bonus(k);
  for(const id in raise)if(raise[id].includes(k)&&finished(id))p+=5;
  return p
 }
 const grow=crop=>crop===0&&finished('iang')?.9:1;
 const early=k=>k==='office'&&finished('hyang')?1:0;
 function season(a,add){
  if(finished('drill'))add(11.3,{role:5,gate:0,party:'병서 강독 군졸'});
  if(finished('rite'))add(36.6,{role:6,gate:2,party:'향음주례 양반'})
 }
 const school=()=>Object.values(state.villages||{}).some(a=>dominion.held(a.id)&&a.sites?.some(b=>b.k==='school'&&b.phase==='done'));
 // due−now is a whole number of 장 at the start, but float error can push the quotient a hair over it.
 const left=s=>Math.max(1,Math.ceil((s.now.due-almanac.now().t)/almanac.wave-1e-9));
 const fee=s=>40*left(s);
 function start(id){
  if(state?.academy)return '연습 판에서는 연구하지 않습니다.';
  const q=topic(id);if(!live()||!q)return '';
  const s=record();
  if(s.done[id])return q.name+' 연구는 이미 마쳤습니다.';
  if(s.now)return '연구는 한 번에 한 가지씩 합니다.';
  if(!school())return '서당을 먼저 지으세요.';
  if(count()<q.cost)return '인심이 모자랍니다 · '+q.name+' 인심 '+q.cost;
  state.realm.insim-=q.cost;
  s.now={id,cost:q.cost,due:almanac.now().t+q.days*almanac.wave};
  return q.name+' 연구를 시작합니다 · '+q.days+'장 뒤 끝납니다.'
 }
 function finish(s){
  const {id,cost}=s.now,q=topic(id),f=s.fails[id]||0;s.now=null;
  s.tries[id]=(s.tries[id]||0)+1;
  if(Math.random()*100<odds(f)){s.done[id]=1;return {id,name:q.name,ok:true,line:q.line}}
  const back=Math.floor(cost/2);s.fails[id]=f+1;state.realm.insim=count()+back;
  return {id,name:q.name,ok:false,back,fails:f+1,chance:odds(f+1)}
 }
 // A result object, or a line saying why not.
 function rush(){
  if(!live())return '';
  const s=record();if(!s.now)return '진행 중인 연구가 없습니다.';
  const f=fee(s);if(state.money<f)return '웃돈 '+f+'전이 필요합니다.';
  state.money-=f;return finish(s)
 }
 // Called from tycoon.tick after the calendar step: the research that came due, if any.
 function tick(){
  if(!live()||!state.realm.study?.now)return [];
  const s=record();
  return s.now&&almanac.now().t>=s.now.due?[finish(s)]:[]
 }
 function buy(k){
  const tr=trades.find(x=>x[0]===k);if(!live()||!tr)return '';
  const s=record(),n=s.books[k]||0,name=tr[1]+' 비법서';
  if(n>=gains.length)return name+'를 모두 모았습니다.';
  const p=bookPrice(n);if(count()<p)return '인심이 모자랍니다 · '+name+' 인심 '+p;
  state.realm.insim-=p;s.books[k]=n+1;
  return name+' '+(n+1)+'권 · '+tr[1]+' 값 +'+bonus(k)+'%'
 }
 // The 성장 tab's line and the way in.
 function entry(btn){
  const s=record(),n=topics.filter(q=>s.done[q.id]).length;
  return '<h3>서당<span>인심 '+count().toLocaleString()+'</span></h3><p class="marketHint">서당 연구 '+n+' / '+topics.length+(s.now?' · '+topic(s.now.id).name+' 연구 중':'')+'</p>'+
   btn('view:study','서당 연구 · 장인 비법서　〉','wide')
 }
 // The 서당 연구 view: the research under way, the topics, the books and the 해금표 of this town.
 function panel(a,btn,types){
  const s=record(),D=dominion;
  let h='<h3>서당 연구<span>인심 '+count().toLocaleString()+'</span></h3>';
  if(!school())h+='<p class="marketHint">서당을 지으면 연구를 시작합니다.</p>';
  if(s.now){
   const q=topic(s.now.id);
   h+='<p class="studyNow">'+q.name+' 연구 중 · '+left(s)+'장 남음 · 성공률 '+odds(s.fails[q.id]||0)+'%</p>'+btn('rush','웃돈 '+fee(s)+'전 · 지금 끝내기','wide')
  }else h+='<p class="marketHint">한 번에 한 가지씩. 기다리면 그냥 끝나고, 웃돈을 내면 바로 끝납니다. 실패하면 인심 절반을 돌려받고 다음 성공률이 15% 오릅니다.</p>';
  h+='<div class="studyList">'+topics.map(q=>{
   const done=!!s.done[q.id];
   return '<div class="study'+(done?' done':'')+'"><b>'+q.name+'</b><span>'+q.line+(done?'':' · 인심 '+q.cost+' · '+q.days+'장 · 성공 '+odds(s.fails[q.id]||0)+'%')+'</span>'+
    (done?'<small>완료</small>':s.now?.id===q.id?'<small>연구 중</small>':btn('study:'+q.id,'연구'))+'</div>'
  }).join('')+'</div>';
  h+='<h3>장인 비법서<span>업종마다 6권</span></h3><div class="studyList">'+trades.map(([k,n])=>{
   const c=s.books[k]||0,full=c>=gains.length;
   return '<div class="study"><b>'+n+' 비법서 '+c+'권</b><span>지금 +'+bonus(k)+'%'+(full?'':' · 다음 +'+gains[c]+'% · 인심 '+bookPrice(c))+'</span>'+(full?'<small>모두 모음</small>':btn('book:'+k,'사기'))+'</div>'
  }).join('')+'</div>';
  const r=D.tier(a);
  h+='<h3>해금표<span>'+D.ranks[r]+'</span></h3>'+D.ranks.map((name,i)=>{
   const opens=Object.keys(types).filter(k=>D.need(k)===i).map(k=>types[k][0]+(early(k)?'(향약)':''));
   if(i===3)opens.push('성 밖 땅','이웃 고을 출정');
   return '<p class="unlock'+(i<=r?' done':i===r+1?' next':'')+'"><b>'+name+(i<=r?' ✓':i===r+1?' · 다음':'')+'</b> '+opens.join(' · ')+'</p>'
  }).join('');
  return h
 }
 return {topics,trades,gains,bar,bookPrice,tip,short,count,record,earn,bonus,lift,grow,early,season,school,start,rush,tick,buy,entry,panel}
})();
