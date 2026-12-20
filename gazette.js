'use strict';
// 장말 결산 (건-20) and 조보 · 고을 연대기 (건-22).
// When a 장 runs out in the town in view, a card slides in beside the map and counts that 장 up row by row:
// 수입 판매 · 숙박 · 이자 · 도매, 지출 품삯 · 재료 · 건설 · 땅, then the 순이익 (what the purse gained) and, apart from it,
// the 세금 that went to the town treasury (금고). It never takes the focus or
// the keys and never slows the town; it goes by itself after a few seconds or on a click, and '다음부터 접기'
// (undone from the menu) keeps it folded on this machine. Every town keeps its records whether it is in view or not
// (a.trade.records: 흑자 연속 장 수, the longest, and the 최고 매출 장 with its almanac date).
// The first time something happens in the realm: one parchment sheet (조보), a court-box line and a dated entry in
// state.realm.annals, the 고을 연대기 tab of the 장부. A save from before them takes nothing it has done as news.
// The academy records nothing.
const gazette=(()=>{
 $('stage').insertAdjacentHTML('beforeend','<div id="tally" hidden></div><div id="gazette" hidden></div>');
 const tally=$('tally'),sheet=$('gazette'),KEY='kj.tally';
 // A row starts counting LEAD + STEP·i seconds in and takes STEP; the card stays LIFE seconds, a sheet READ.
 const LEAD=.25,STEP=.3,LIFE=8,READ=8;
 let last=null,open=false,papers=[],paper=null,tick=null;
 const live=()=>!!state&&!state.academy;
 const place=a=>a?places[a.id||a]?.[0]||'':'';
 const won=n=>n.toLocaleString()+'전';
 const folded=()=>localStorage.getItem(KEY)==='off';
 function fold(off){if(off){localStorage.setItem(KEY,'off');hide()}else localStorage.removeItem(KEY)}
 // The money of a 장 (its period or history record), flat. 건설 is net of what a pulled-down building gave back.
 const money=c=>{const s=c.spent||{};return {coins:c.coins||0,tax:c.tax||0,fees:c.fees||0,lodge:c.lodge||0,interest:c.interest||0,bulk:c.bulk||0,gift:c.gift||0,
   stuff:s.stuff||0,build:s.build||0,land:s.land||0,army:s.army||0,hint:s.hint||0}};
 // A closed 장 by category. 판매 is what the purse kept of the sales; the tax went to the town treasury, so it is no
 // 수입 and stays out of the 순이익: it comes back as vault, its own line under it.
 function reading(c){
   const m='stuff' in c?c:money(c);
   const rows=[['in','판매',m.coins-m.tax],['in','숙박',m.lodge],['in','이자',m.interest],['in','도매',m.bulk],['in','선물',m.gift],
    ['out','품삯',m.fees],['out','재료',m.stuff],['out','건설',m.build],['out','땅',m.land],['out','군비',m.army],['out','비결',m.hint]].filter(([,k,n])=>n||k==='판매');
   return {rows,net:rows.reduce((n,[kind,,x])=>n+(kind==='in'?x:-x),0),vault:m.tax}
 }
 // A held market closes its 장 on time but opens the next only on the player's word; what comes in or goes out in
 // between is rolled into the closed 장's history record (market.wave), so it is counted with the next 장 here.
 function close(a,c,here){
   if(!live()||!a?.trade)return;
   const m=a.trade,now=money(c),prev=m.cut&&m.history?.find(h=>h.wave===m.cut.wave),sum={...now};
   if(prev){const h=money(prev);for(const k in sum)sum[k]+=h[k]-(m.cut[k]||0)}
   m.cut={wave:c.wave,...now};
   const {rows,net,vault}=reading(sum),r=m.records??={streak:0,best:0,top:null},when=almanac.dated();
   r.streak=net>0?r.streak+1:0;r.best=Math.max(r.best,r.streak);
   // The first 장 that sells sets the record quietly; a later one above it is a new record.
   const record=!!r.top&&sum.coins>r.top.coins;
   if(sum.coins>0&&(!r.top||record))r.top={coins:sum.coins,wave:c.wave,when};
   if(!here||folded())return;
   last={id:a.id,wave:c.wave,when,rows,net,vault,streak:r.streak,record,at:t};open=true;
   tally.innerHTML='<div class="th"><b>'+c.wave+'차 장 결산</b><span>'+place(a)+' · '+when+'</span></div>'+
    [...rows,['net','순이익'],...(vault?[['vault','금고(세금)']]:[])].map(([k,label])=>'<div class="tl '+k+'"><span>'+label+'</span><strong></strong></div>').join('')+
    '<div class="tf">'+(record?'<em>최고 매출!</em>':'')+(r.streak?'<span>흑자 '+r.streak+'장 연속</span>':'')+'<button data-g="fold">✕ 다음부터 접기</button></div>';
   tally.classList.remove('on');tally.hidden=true;paint()
 }
 // Money a town spends in its 장: 건설 (fee; a refund is negative), 땅 (buyland), 재료 (bought at its 대상전), 군비 (armory),
 // 비결 (the 비결 장수, peddler.js).
 function spend(a,k,n){if(!live()||!a?.trade||!n)return;const s=a.trade.period.spent??={};s[k]=(s[k]||0)+n}
 // A trade at the 대상전 of a town: a purchase is 재료, a sale 도매.
 function deal(id,buy,n){
   const a=state?.villages?.[id];if(!live()||!a?.trade||!(n>0))return;
   if(buy)spend(a,'stuff',n);else a.trade.period.bulk=(a.trade.period.bulk||0)+n
 }
 // [head, two lines] for each first. Place names go before nouns, so no particle hangs on them.
 function write(key,a,x){
   const at=place(a);
   if(key.startsWith('score'))return ['전쟁 점수 '+x.n+'점',['보급한 무기로 군 전력이 +'+x.bonus+'% 올랐습니다.','포상 · '+x.label]];
   if(key.startsWith('rank')){
     const n=+key.slice(4);
     return [at+' '+dominion.ranks[n]+' 승격',[
      ['주막과 약방, 공방과 탄광을 지을 수 있습니다.','기와집과 기방, 대장간과 병영을 지을 수 있습니다.','성벽 밖 땅이 열렸습니다.'][n-1],
      n<3?'다음 목표는 '+dominion.ranks[n+1]+'입니다.':'이웃 고을로 출정할 수 있습니다.']]
   }
   switch(key){
    case 'combo':return ['첫 조합 · '+x,[at+' 골목에 어울리는 가게들이 모였습니다.','가까운 가게끼리 손님이 이어집니다.']];
    case 'bond':return ['첫 단골 맺음 · '+x.name,[at+' '+x.shop+' 단골이 되었습니다.','단골은 선물을 한 번 남깁니다.']];
    case 'settle':return ['첫 정착 · '+x,['장터 손님이 '+at+' 주민이 되었습니다.','일손이 한 명 늘었습니다.']];
    case 'dish':return ['첫 새 차림 · '+String(x).split(' · ').pop(),[at+' 주막에서 새 상이 처음 팔렸습니다.','주막 손님이 새 차림을 찾습니다.']];
    case 'rare':return ['귀한 손님 첫 방문 · '+x,[at+' 장터에 귀한 손님이 들었습니다.','귀한 손님은 주머니가 두둑합니다.']];
    case 'review':return [x.year+' '+x.half+' 첫 포폄',[x.towns.map(q=>q.name+' '+'下中上'[q.grade]).join(' · ')||'다스리는 고을이 없습니다.',
      x.office[1]>x.office[0]?almanac.offices[x.office[1]]+'(으)로 승진했습니다.':'다음 포폄은 반년 뒤입니다.']];
    case 'win':return ['첫 승전 · '+place(x.to),[at+' 군사가 '+(armory.posts[x.to]?.[1]||dominion.pass[x.to]||(x.water?'바다':'들판'))+'에서 이겼습니다.',x.award?'상금 '+won(x.award)+'을 받았습니다.':'살아 돌아온 부대가 숙련을 쌓습니다.']];
    case 'fall':return ['첫 함락 · '+at,['두 번 연달아 져 성문이 닫혔습니다.','의병을 모아 되찾을 수 있습니다.']];
    case 'retake':return ['첫 탈환 · '+at,['닫혔던 성문이 다시 열렸습니다.','공사와 장사가 다시 시작됩니다.']]
   }
 }
 // The first time key comes up in this game (once): a dated entry, a sheet, and a court-box line.
 function first(key,a,x){
   if(!live()||!state.realm)return false;
   const r=state.realm;r.annals??=[];
   return once('annal:'+key,()=>{
     const [head,lines]=write(key,a,x),e={key,when:almanac.dated(),town:a?.id||a||'',head,lines};
     r.annals.push(e);papers.push(e);queueNotice('조보 · '+head,'new')
   })
 }
 // A save from before the annals: whatever it has already done is old news, so it is never published.
 // A rare guest carried from the last game (kj.legacy) is not this game's.
 function prepare(){
   const r=state?.realm;if(!r||state.academy||r.annals)return;
   r.annals=[];
   const towns=Object.values(state.villages||{}),top=Math.max(0,...Object.values(r.lands||{}).map(d=>d.rank||0));
   const done=[[1,2,3].filter(n=>n<=top).map(n=>'rank'+n),
    r.combos?.some(id=>streets.combos.find(c=>c.id===id)?.points>0)&&'combo',towns.some(a=>a.trade?.bonds?.length)&&'bond',towns.some(a=>a.trade?.residents?.some(q=>q.arrived))&&'settle',
    r.dishes?.length&&'dish',Object.values(r.guestbook?.rare||{}).some(q=>!q.carried)&&'rare',r.reviews?.length&&'review',
    r.chronicle?.some(q=>q.win&&!q.practice&&!q.rescue)&&'win',r.chronicle?.some(q=>q.occupied)&&'fall',
    r.chronicle?.some(q=>q.win&&q.rescue)&&'retake'].flat().filter(Boolean);
   for(const k of done)once('annal:'+k)
 }
 function hide(){open=false;paint()}
 function clear(){papers=[];paper=null;hide()}
 // Called every frame from render(). Both stay out of the war room and from under an open window, and their time
 // stands still meanwhile; a sheet's time starts once it is seen.
 function paint(){
   const room=!state||warRoom.on||!!document.querySelector('#overlay .panel'),dt=tick===null?0:Math.max(0,t-tick);tick=t;
   if(room){if(open)last.at+=dt;if(paper?.since!=null)paper.since+=dt}
   if(open&&t-last.at>=LIFE)open=false;
   const on=open&&!room;
   if(on){
     if(tally.hidden){tally.hidden=false;tally.classList.add('on')}
     const e=t-last.at,el=tally.querySelectorAll('.tl');
     [...last.rows,['net','순이익',last.net],...(last.vault?[['vault','금고(세금)',last.vault]]:[])].forEach(([k,,n],i)=>{
       const s=e-LEAD-STEP*i,x=Math.round(Math.abs(n)*Math.min(1,Math.max(0,s/STEP)));
       el[i].classList.toggle('lit',s>=0);
       el[i].lastChild.textContent=((k!=='out')===(n<0)?'−':'+')+won(x)
     })
   }else if(!tally.hidden){tally.hidden=true;tally.classList.remove('on')}
   if(!state){papers=[];paper=null}
   while(true){
     if(!paper&&papers.length)paper={e:papers.shift(),since:null};
     if(!paper||room)break;
     paper.since??=t;
     if(t-paper.since<READ)break;
     paper=null
   }
   const show=!!paper&&!room;
   if(show&&sheet._e!==paper.e){
     const e=paper.e;sheet._e=e;sfx.play('paper');
     sheet.innerHTML='<div class="gh"><b>조보</b><span>'+e.when+'</span></div><h4>'+esc(e.head)+'</h4>'+e.lines.map(l=>'<p>'+esc(l)+'</p>').join('')
   }
   if(sheet.hidden===show){sheet.hidden=!show;sheet.classList.toggle('on',show)}
 }
 // A click on the card closes it and goes nowhere else; pressing does not move the focus. The sheet never takes the
 // pointer (pointer-events: none): the map under it stays as it was.
 tally.addEventListener('mousedown',e=>e.preventDefault());
 tally.addEventListener('pointerdown',e=>e.stopPropagation());
 tally.addEventListener('click',e=>{e.stopPropagation();if(e.target.closest('[data-g=fold]'))fold(true);hide()});
 // The 고을 연대기 tab of the 장부, newest first.
 function annals(){
   const list=(state.realm.annals||[]).slice().reverse();
   return '<h3>고을 연대기<span>'+list.length+'건</span></h3>'+(list.length?'<div class="annals">'+list.map(e=>
     '<div class="annal"><small>'+e.when+(places[e.town]?' · '+places[e.town][0]:'')+'</small><b>'+esc(e.head)+'</b><p>'+e.lines.map(esc).join('<br>')+'</p></div>').join('')+'</div>':
     '<p class="marketHint">고을이 처음 이룬 일이 날짜와 함께 이곳에 적힙니다.</p>')
 }
 return {close,spend,deal,first,prepare,clear,paint,fold,folded,annals,reading,get last(){return last}}
})();
