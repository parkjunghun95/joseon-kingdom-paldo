'use strict';
// 행군 (건-18): an expedition launched with the 비변사 출정 button marches before its battle opens. The
// march runs on the town clock (tycoon.tick), so the towns keep trading, it speeds up and pauses with
// them, and a bar shows how far the army has come. It is saved with the realm and resumes after a load.
// siege.open stays instant: practice, relief risings, the academy and direct calls never march.
// arrive() lands a march at once through the same land() as one that runs out; with no army on the
// road it does nothing.
const campaign=(()=>{
 const A=armory,D=dominion,S=siege;
 // The two Japanese posts are not places on the 팔도 map; these points sit on the same scale.
 const posts={tsushima:[420,540],hakata:[455,620]};
 const at=id=>posts[id]||places[id].slice(1,3);
 // 6 to 20 town-clock seconds by map distance: 수원→천안 8, 수원→강릉 14, 부산→제주 20.
 function span(from,to){const [x,y]=at(from),[u,v]=at(to);return Math.max(6,Math.min(20,Math.round(6+Math.hypot(u-x,v-y)/14)))}
 const road=()=>state?.realm?.campaign?.march||null;
 const marches=(a,to)=>!state.academy&&!A.drill(to)&&to!==a.id;
 $('stage').insertAdjacentHTML('beforeend','<div id="marchBar" role="status" aria-live="off" hidden></div>');
 function paint(){
   const el=$('marchBar'),m=road();
   el.hidden=!m;if(!m)return;
   const html='<b>행군</b><span>'+D.name(m.from)+' → '+A.label(m.to)+'</span><i><u style="width:'+Math.round(100*(1-m.left/m.need))+'%"></u></i><small>'+Math.ceil(m.left)+'초</small>';
   if(el._html!==html){el._html=html;el.innerHTML=html}
 }
 function depart(a,to){
   const why=A.ready(a,to);if(why)return why;
   const need=span(a.id,to);
   A.ledger().march={from:a.id,to,need,left:need};
   queueNotice('행군 출발 · '+A.label(to)+' 방면 '+need+'초','war');
   once('march',()=>queueNotice('행군하는 동안에도 마을은 돌아갑니다.','etc'));
   paint();return ''
 }
 function land(){
   const c=A.ledger(),m=c.march,a=state.villages[m.from];
   c.march=null;paint();
   if(warRoom.on)warRoom.close();
   const why=a?S.open(a,m.to):'출정지를 찾을 수 없습니다.';
   if(why){queueNotice('행군을 멈췄습니다 · '+why,'war');return false}
   state.realm.battle.alerts.unshift({msg:'행군 '+m.need+'초 · '+A.label(m.to)+' 도착',at:0});
   // The war room takes the screen: a camera following someone in the town lets go.
   tycoon.stopFollow();warRoom.open(a,'march',m.to);return true
 }
 function tick(dt){
   const m=road();
   if(!m){if(!$('marchBar').hidden)paint();return}
   m.left=Math.max(0,m.left-dt);
   if(!m.warned&&m.left<=3){m.warned=true;queueNotice(A.label(m.to)+' 곧 도착 · 전투가 열립니다','war')}
   // The army waits at the border while the player is inside the fortress raid.
   if(m.left<=0&&zone!=='fort'){land();return}
   paint()
 }
 const arrive=()=>road()?land():false;
 return {span,marches,depart,tick,arrive,paint,road}
})();
