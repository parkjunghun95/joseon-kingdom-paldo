'use strict';
// Optional trade layer. Use the same projected town centres as the travel atlas.
// Label callouts have independent anchors so the Seoul–Suwon cluster stays legible.
function tradeAtlas({canvas,g,list,region,spots,image,mark,paint}){
 const anchors={pyong:[184,204],ham:[565,173],incheon:[214,338],farm:[461,309],
  market:[507,418],gangneung:[693,310],jeonju:[290,487],port:[686,552],jeju:[460,645]};
 const money=n=>n.toLocaleString()+'전';
 const rows=tycoon.overview().map(b=>({...b,x:spots[b.id].x,y:spots[b.id].y,u:anchors[b.id][0],v:anchors[b.id][1]}));
 const active=rows.filter(b=>b.active),total=k=>rows.reduce((n,b)=>n+b[k],0);
 const root=canvas.parentElement.parentElement,tip=list.nextElementSibling;
 const normal=[list.innerHTML,tip.innerHTML],title=root.querySelector('.mapTitle small');
 const button=$('townAtlas');
 let on=false;
 const fallback=rows.find(b=>b.id===zone)?.id||rows.find(b=>b.attention)?.id||active[0]?.id||'farm';
 function select(id){
   const b=rows.find(o=>o.id===id)||rows.find(o=>o.id===fallback);
   for(const el of list.children)el.classList.toggle('selected',el.dataset.area===b.id);
   const portrait=b.sprite?'village/'+b.image+'.webp':'art/'+spots[b.id].icon+'0.png';
   const desc=b.fallen?'함락 · 의병을 모아 탈환하세요':!b.held?b.alert:b.active?'주민 '+b.pop+'명　·　가게 '+b.stores+'곳　·　손님 '+b.guests+'명':'들어가서 첫 밭을 놓으세요';
   region.innerHTML='<img src="'+portrait+'" alt=""><div><small>'+(b.held?b.rank+' · 등불 '+b.ribbons+'/4':b.fallen?'함락된 고을':'이웃 영지')+'</small><strong>'+b.name+'</strong></div><p>'+desc+'</p>';
   return b.id
 }
 function flip(){
   on=!on;root.classList.toggle('marketMode',on);button.setAttribute('aria-pressed',String(on));
   title.textContent=on?'고을별 장터':'조선 팔도';
   if(!on){list.innerHTML=normal[0];tip.innerHTML=normal[1];return}
   list.innerHTML=rows.map(b=>'<button data-area="'+b.id+'"><span><strong>'+b.name+'</strong> '+(b.fallen?'함락':b.held?b.rank:'이웃 영지')+'</span><b>'+(b.held?money(b.sales):b.fallen?'탈환':'공략')+'</b><small class="'+(b.attention?'urgent':'')+'">'+b.alert+'</small><small>'+(b.held?b.active?'주민 '+b.pop+' · 손님 '+b.guests:'터 잡기 ›':'전쟁 지도 ›')+'</small></button>').join('');
   tip.innerHTML='<strong>누적 매출　'+money(total('sales'))+'</strong><br>이주 요청 '+total('pending')+'건　·　눌러서 마을 경영'
 }
 function hit(x,y){
   const b=rows.find(b=>Math.abs(x-b.u)<=61&&Math.abs(y-b.v)<=25)||
      rows.filter(b=>Math.hypot(x-b.x,y-b.y+8)<18).sort((a,b)=>Math.hypot(x-a.x,y-a.y+8)-Math.hypot(x-b.x,y-b.y+8))[0];
   return b?spots[b.id]:null
 }
 function draw(focus,tm){
   g.save();
   for(const [a,b] of dominion.routes){
     const u=spots[a],v=spots[b],both=dominion.held(a)&&dominion.held(b);
     g.save();if(!both)g.setLineDash([5,6]);
     paint(g,'#2c1f14b9',3.6,[[u.x,u.y],[v.x,v.y]]);
     paint(g,both?'#74ffe8':dominion.held(a)||dominion.held(b)?'#ffbf66':'#decda5',2,[[u.x,u.y],[v.x,v.y]]);
     g.restore()
   }
   for(const b of rows){
     const {x,y,u,v}=b;
     paint(g,'#392413be',3.2,[[x,y],[u,v]]);
     paint(g,b.id===focus?'#fff79a':'#ffe1a8',1.4,[[x,y],[u,v]]);
   }
   for(const b of rows){
     const {x,y,u,v,id}=b,hot=id===focus;
     mark(g,x,y,12,4,'#17291399');
     if(b.sprite)g.drawImage(b.sprite,x-26,y-36,52,52);else image(g,spots[id].icon,x,y,32);
     mark(g,x,y,4,3.8,'#402507');mark(g,x,y,2.5,2.5,b.active?'#ffe775':'#fff');
     g.save();g.translate(u,v);g.fillStyle='#1b271f90';g.fillRect(-58,-20,118,46);
     g.fillStyle=hot?'#5b3016f8':b.fallen?'#72241df5':b.held?'#143929f5':'#183550ed';
     g.strokeStyle=hot?'#fff39a':b.active?'#efc276':'#bedbe7';g.lineWidth=hot?2:1;
     g.beginPath();g.roundRect(-58,-23,116,46,5);g.fill();g.stroke();
     g.textAlign='left';g.textBaseline='middle';g.font='bold 15px "Malgun Gothic"';
     g.fillStyle=hot?'#ffea94':'white';g.fillText(b.name,-48,-10);
     g.font='bold 12px "Malgun Gothic"';g.textAlign='right';g.fillStyle=b.active?'#ffe296':'#afc8de';
     g.fillText(b.fallen?'함락':b.held?money(b.sales):'이웃 영지',49,-9,62);
     g.font='bold 13px "Malgun Gothic"';g.fillStyle=b.attention?'#ffc384':b.active?'#a9f4ce':'#d1e5fa';
     g.textAlign='center';g.fillText(b.active?(b.pending?'이주 '+b.pending+'건':b.alert)+' · 손님 '+b.guests:b.held?'마을 세우기':b.alert,0,10,105);
     if(b.attention){mark(g,56,-20,6,6,'#6b3519');mark(g,56,-20,4.5+.8*Math.sin(5*tm),4.5+.8*Math.sin(5*tm),'#ffb547')}
     g.restore()
   }
   g.restore()
 }
 return {get on(){return on},select,flip,hit,draw}
}
