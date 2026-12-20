'use strict';
// Camera and hit tests use a single orthographic transform. World x runs toward
// the defender, world y runs parallel to the ramparts, both in Blender metres.
const fieldView=(()=>{
 const S=siege,art={},pages={},shadows=new WeakMap();
 const landscape=b=>b.water?b.to==='tsushima'?'strait':b.to==='hakata'?'dusk':'sea':['pyong','ham'].includes(b.to)?'snow':['gangneung','jeonju','port'].includes(b.to)?'ridge':'vale';
 const guardKey=u=>u.k==='guard'&&u.leader?armory.escortStyle(u):u.k;
 // A shadow is compressed along the ground plane. A half-size mask uses 1/4
 // the pixels of a full 24-row sheet while retaining the sprite's silhouette.
 function prepareShadow(im){
   const canvas=sheet(im.width/2,im.height/2),g=canvas.getContext('2d');
   g.drawImage(im,0,0,canvas.width,canvas.height);
   g.globalCompositeOperation='source-in';g.fillStyle='#251716';g.fillRect(0,0,canvas.width,canvas.height);
   shadows.set(im,canvas)
 }
 function castMask(page,x,y,w,base,col,row,size,flip){
   const m=shadows.get(page),step=size/2;
   ctx.save();ctx.globalAlpha*=.234;ctx.translate(x,y+1);
   ctx.transform(.76,.362,-.579,-.076,0,0);
   if(flip)ctx.scale(-1,1);
   ctx.drawImage(m,step*col,step*row,step,step,-w/2,-w*base,w,w);ctx.restore()
 }
 // Keep compressed WebP pages out of the per-frame canvas decode path.
 async function surface(im){
   if(typeof createImageBitmap==='function'){
     try{return await createImageBitmap(im)}catch{}
   }
   if(im.decode)await im.decode();
   return im
 }
 // Resident canvases avoid repeated transfers when a new animation row
 // first enters view. Fold the 5x24 frames into 10x12 to stay under 4096px.
 const mobile=k=>['pike','shield','horse','bow','guard','gun'].includes(k)||k.startsWith('guard_');
 function animationSheet(image){
   const h=image.height/2,w=image.width,cv=sheet(w*2,h),g=cv.getContext('2d');
   g.drawImage(image,0,0,w,h,0,0,w,h);
   g.drawImage(image,0,h,w,h,w,0,w,h);
   return cv
 }
 async function load(b){
   // Include reserves who may join after the breach, and the bow deck crew.
   const fixed=b.water?['boom','harbour','reef','pierEnemy','pierAllied','atake','bow']:
      ['gate','wall','ruin','campEnemy','campAllied','guard','bow','shield'];
   const needed=new Set(fixed);
   for(const u of b.units)if(!u.building)needed.add(guardKey(u));
   for(const k in art)if(!needed.has(k)){art[k].close?.();delete art[k]}
   await Promise.all([...needed].map(async k=>{
      if(art[k])return;
      const im=await artLoad(k==='guard'?'raid/watch2.webp':k==='pike'?'raid/watch0.webp':'siege/'+k+'.webp');
      if(mobile(k)){
        if(im.decode)await im.decode();
        art[k]=animationSheet(im)
      }else art[k]=await surface(im)
   }));
   if(!b.water)for(const k of needed){
     const im=art[k];
     if(!shadows.has(im)&&mobile(k))prepareShadow(im)
   }
 }
 async function background(b){
   const k=landscape(b);
   if(!pages[k]){
     const picture=await artLoad('siege/'+k+'.webp');
     for(const prev of Object.keys(pages)){pages[prev].close?.();delete pages[prev]}
     pages[k]=await surface(picture)
   }
 }
 const dark='#18242a',honey='#ffe3a2',tint='#62edfd',red='#ff8b68';
 let zoom=1,offX=0,offY=0,meter,ox,oy,K;
 let manual=false,breachTime;
 let spots=[],hover=0,drag=null,cursor=null,labels=1;
 const maxZoom=2.45;
 function camera(){
   K=Math.min((W-67)/37.6,(H-227)/18.308)*zoom;
   meter=K*Math.SQRT2;
   const maxX=Math.max(0,Math.min(meter*20-W*.5,meter*14.5-W*.45));
   const maxY=Math.max(0,Math.min(meter*12-H*.5,meter*7.267-H*.347));
   offX=clamp(offX,-maxX,maxX);offY=clamp(offY,-maxY,maxY);
   ox=W*.5+offX;oy=H*.484+offY
 }
 const to=(x,y,z=0)=>[ox+(x+y-11.65)*K,oy+(11.65-x+y)*K*.5-z*meter*.8660254];
 const point=u=>to(u.x,u.y);
 const back=(x,y)=>({x:11.65+((x-ox)*.5-y+oy)/K,y:((x-ox)*.5+y-oy)/K});
 function fit(){manual=true;offX=offY=0;zoom=1;camera()}
 function reset(){spots=[];hover=0;drag=null;cursor=null;labels=1;fit();manual=false;breachTime=null}
 function shift(dx,dy){manual=true;offX+=dx;offY+=dy;camera()}
 function magnify(s,x=W*.5,y=H*.484){
   const pivot=back(x,y);
   zoom=clamp(zoom+s*.235,1,maxZoom);
   if(zoom<=1.001){fit();return}
   camera();const pos=point(pivot);shift(x-pos[0],y-pos[1])
 }
 function center(u){
   camera();const [x,y]=point(u);shift(W*.5-x,H*.484-y)
 }
 function objective(b){
   const p=S.ready(b)?S.flag:S.door(b);
   zoom=Math.max(1.46,zoom);center(p)
 }
 // Let the charge come into view after a breach, unless the ruler has taken
 // camera control. No camera motion while time is paused or selecting a group.
 function followBreach(b){
   if(!S.ready(b)||manual||drag)return;
   breachTime??=b.elapsed;
   const f=clamp((b.elapsed-breachTime)/2.15,0,1);
   const blend=f*f*(3-2*f);
   zoom=1+.136*blend;camera();
   offX=-K*5.57*blend;offY=K*2.93*blend;
 }
 function clear(){drag=null;cursor=null;hover=0}
 function over(x,y){
   return spots.filter(o=>Math.abs(x-o.x)<=o.w&&y>=o.y-o.h&&y<=o.y+o.b)
      .sort((a,b)=>Math.hypot(x-a.x,y-a.y+.32*a.h)-Math.hypot(x-b.x,y-b.y+.32*b.h))[0]?.id||0
 }
 function pointer(x,y){hover=over(x,y);cursor={x,y};return hover}
 const drawLabel=(s,x,y,color='#f9f3d8',size=14,sw=3)=>text(ctx,s,x,y,color,size,'#11202bda',sw);
 function line(a,b,col,w=1.4){
   ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke()
 }
 function band(x,y,rad,c,w=2,fill='',p=1){
   ctx.beginPath();ctx.ellipse(x,y,rad,rad*.5,0,-Math.PI/2,Math.PI*(p*2-.5));
   if(fill){ctx.fillStyle=fill;ctx.fill()}
   ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke()
 }
 function stamp(k,x,y,l,base=.7,alpha=1,cast=false){
   const page=art[k],size=l*meter;
   ctx.save();ctx.globalAlpha=alpha;
   if(cast)projectedShadow(ctx,page,x,y,size,base,.26);
   ctx.drawImage(page,x-size/2,y-size*base,size,size);
   ctx.restore()
 }
 // Blue banners and gold rings on friendly troops stay visible against snow.
 function rings(b,u,x,y){
   const pick=b.selected.includes(u.id),hot=hover===u.id,glow=u.hp>0&&S.awake(b,u);
   const radius=(u.radius+(b.water?.51:.112))*meter;
   // An awakened unit wears a pulsing gold halo for its six seconds.
   if(glow){
     const pulse=.5+.5*Math.sin(b.elapsed*9+u.id);
     band(x,y,radius+5+pulse*4,'#ffd34d',2.6,'#ffe27a2e');band(x,y,radius+12+pulse*3,'#fff2b8a0',1.2)
   }
   if(u.hp<=0||u.building||!(pick||hot||b.boost>b.elapsed&&!u.side))return;
   const defense=b.commandUntil>b.elapsed&&['kim','gyebaek','jang'].includes(b.command[0]);
   const hue=hot?(u.side?'#ffe0a6':'#fff9bf'):b.boost>b.elapsed?'#ffda63':tint;
   if(defense&&!u.side){
     band(x,y,radius+6,b.command[0]==='gyebaek'?'#ff6e33':'#afffc6',2,'#a4ffff21');
     band(x,y,radius+9,'#fcfffa98',1)
   }
   band(x,y,radius,'#16383ba5',4);band(x,y,radius,hue,1.942,hue+'29');
   if(hot){
     ctx.save();ctx.setLineDash([7,6]);band(x,y,S.shotRange(u)*meter,hue+'a8',1.472);ctx.restore()
   }
 }
 function flash(x,y,r,c){
   const g=ctx.createRadialGradient(x,y,0,x,y,r);
   g.addColorStop(0,c+'dd');g.addColorStop(.294,c+'99');g.addColorStop(1,c+'00');ellipse(ctx,x,y,r,r,g)
 }
 function banner(b){
   const [x,y]=point(S.flag),win=b.result?.win,goal=S.ready(b);
   const r=S.range(b)*meter;
   if(goal){
      band(x,y,r+1,'#16212496',5);
      band(x,y,r,b.rivals?red:'#ffe3a6',2.4,b.rivals?'#e9502934':'#ffce4139');
      if(b.capture>0)band(x,y,r,tint,5,'',b.capture/b.need)
   }
   const alpha=S.living(b).some(u=>{let [x1,y1]=point(u);return Math.abs(x-x1)<meter*.9&&y1<y&&y-y1<meter*3.67})?.46:1;
   stamp((b.water?'pier':'camp')+(win?'Allied':'Enemy'),x,y,5.978,.732,alpha,!b.water)
 }
 const rangeBox=(id,x,y,w,h,b)=>spots.push({id,x,y,w,h,b});
 function obstruction(b,o){
   const [x,y]=point(o);
   if(o.kind==='flag'){banner(b);return}
   if(o.kind==='rubble'){if(!b.water)stamp('ruin',x,y,6.303,.57);return}
   const gate=o.k==='gate',port=o.k==='tower';
   let alpha=1;
   if(!b.water&&o.kind==='wall'&&S.ready(b)&&S.living(b).some(p=>p.x>S.gate-1&&p.y<o.y&&Math.abs(p.x+p.y-o.x-o.y)<2.845))alpha=.43;
   if(!b.water||o.k==='gate')shadow(x,y,meter*(gate?1.826:1.326),meter*.622);
   if(port)stamp('harbour',x,y,6.68,.708,1,false);
   else if(gate)stamp(b.water?'boom':'gate',x,y,b.water?7.817:9.285,b.water?.62:.735,hover===o.id?.904:1,!b.water);
   else if(b.water)stamp('reef',x,y,5.639,.62);
   else stamp('wall',x,y,5.593,.702,alpha,true);
   if(o.building&&o.hp){
      const h=gate?(b.water?2.665:4.639):2.463;
      rangeBox(o.id,x,y,meter*(gate?1.936:1.611),meter*h,meter*.72);
      if(o.hp<o.max*.53){
        for(const d of [-1,1]){
          const age=b.elapsed*3+d;
          for(let i=0;i<6;i++){
            const p=(age+i*.167)%1;
            if(p<=0)continue;
            const px=x+d*meter*.634+Math.sin(age*1.634+i)*meter*.119,py=y-meter*(p*1.384+.86);
            ctx.save();ctx.globalAlpha=(1-p)*.71;
            if(p>.5)ellipse(ctx,px,py,p*meter*.32,p*meter*.315,'#2b282893');
            else flash(px,py,meter*.43,p>.231?'#ff5d0c':'#ffbc40');
            ctx.restore()
          }
        }
      }
   }
 }
 function form(b,o){
   const col=Math.round(Math.atan2(Math.abs(o.dx+o.dy),o.dy-o.dx)*4/Math.PI);
   const water=b.water,horse=o.k==='horse',watch=o.k==='guard'&&!o.leader||o.k==='pike';
   const size=water?432:horse?228:192;
   const base=water?.713:horse?.779:watch?.811:.801;
   const span=water?5.885:horse?3.325:watch?2.337:2.759;
   const now=b.elapsed,age=now-o.swing;
   const action=age<.51?18+Math.min(5,Math.floor(age*11.76)):o.move?8+Math.floor((o.stride%1)*10):Math.floor(((b.phase==='plan'?t:now)*5+o.id*2.17)%8);
   return {col:!water&&action>=12?col+5:col,size,base,span,flip:o.dx+o.dy<0,row:water?o.k==='atake'?0:o.guns:action%12}
 }
 function wake(b,o,x,y){
    const dir=Math.atan2(o.dy-o.dx,o.dx+o.dy);
    ctx.save();ctx.translate(x,y);ctx.scale(1,.5);ctx.rotate(dir);
    const age=b.elapsed*1.76+o.id;
    for(let i=0;i<8;i++){
      const p=(age*.84+i*.125)%1;
      for(const side of [-1,1]){
        const cx=meter*(.966-p*(o.move?3.736:2.43)),cy=meter*(.635+p*(o.move?.764:.162))*side;
        ctx.globalAlpha=.63*(1-p*.845);ctx.strokeStyle='#e0ffff';ctx.lineWidth=1.374;
        ctx.beginPath();ctx.arc(cx,cy,meter*.225,side>0?.624:-2.126,side>0?2.126:-.624);ctx.stroke()
      }
    }
    ctx.restore()
 }
 // Archers stand on the open foredeck of a panokseon. The turtle ship fires
 // from within its armoured hull. Positions include the tilt of the mast for each view.
 const bowStations=[[[91,139],[111,139]],[[115,136],[138,128]],[[127,130],[148,125]],[[139,114],[151,103]],[[81,98],[121,98]]];
 function marksmen(b,u,w,col){
   const q=w/205;
   const time=b.elapsed-(u.loose-1.427);
   if(u.k==='turtle'){
     if(time>=0&&time<.196){
       const port=[[86,147],[123,145],[145,137],[161,110],[129,119]][col];
       flash((port[0]-102.5)*q,(port[1]-146)*q,q*6.6,'#fff0ae')
     }
     return
   }
   for(let i=u.crew-1;i>=0;i--){
     const where=bowStations[col][i],ix=q*(where[0]-102.5),iy=q*(where[1]-146);
     const action=time-i*.076;
     const frame=action>=-.189&&action<.312?18+Math.floor((action+.189)*11.83):Math.floor((u.id+i+(b.elapsed||0)*3.562)%8);
     const length=46.84*q;
     ellipse(ctx,ix,iy,q*6.8,q*2.296,'#2a1914af');
     ctx.drawImage(art.bow,(frame>=12?col+5:col)*192,frame%12*192,192,192,ix-length*.5,iy-length*.801,length,length)
   }
 }
 function troop(b,u){
   const [x,y]=point(u),water=b.water;
   if(x< -meter*3||x>W+meter*3||y< -meter||y>H+meter*3.54)return;
   const {row,col,size,base,span,flip}=form(b,u),w=span*meter;
   const page=art[guardKey(u)],dead=u.hp<=0,after=b.elapsed-u.sunk;
   ctx.save();
   if(water)wake(b,u,x,y);
   if(dead)ctx.globalAlpha=Math.max(0,.84-after);
   shadow(x,y,(water?1.358:u.radius*.916)*meter,(water?.532:.183)*meter);
   const hoverUnit=hover===u.id;
   if(u.stun>b.elapsed){
     const a=b.elapsed*4.42;
     for(let i=0;i<3;i++)ellipse(ctx,x+Math.sin(a+i*2.094)*.364*meter,y-(water?1.876:1.432)*meter+.074*meter*Math.cos(a+i*2.094),3.6,2.4,'#ffbf49')
   }
   if(!water)castMask(page,x,y,w,base,col,row,size,flip);
   let rock=water?.024*Math.sin(b.elapsed*2.782+u.id):0;
   ctx.translate(x,y+(water?Math.sin(b.elapsed*3.217+u.id)*meter*.041:0));
   if(flip)ctx.scale(-1,1);
   if(dead){
     if(water)ctx.translate(0,after*meter);
     rock=after*(water?.673:2.79)
   }
   ctx.rotate(rock);
   ctx.drawImage(page,col*size,row*size,size,size,-w*.5,-w*base,w,w);
   // Blend a second pass over the visible cell only. Applying a CSS filter
   // to a frame can cause the entire formation sheet to be uploaded again.
   if(u.hitAt>b.elapsed-.119||hoverUnit){
     ctx.save();ctx.globalCompositeOperation='lighter';
     ctx.globalAlpha*=u.hitAt>b.elapsed-.119?.53:.2;
     ctx.drawImage(page,col*size,row*size,size,size,-w*.5,-w*base,w,w);ctx.restore()
   }
   if(water&&u.crew)marksmen(b,u,w,col);
   ctx.restore();
   if(dead)return;
   rangeBox(u.id,x,y,(water?1.619:u.k==='horse'?.821:.527)*meter,meter*(water?2.016:u.k==='horse'?1.98:1.481),meter*(water?.713:.287))
 }
 // In a melee the projected positions of opposing ranks can coincide. Reserve
 // a screen-space strip for each bar. Keep the ties to the unit's own anchor.
 const bars=[];
 function placeBar(x,ideal,w,caption,body){
    let l=Math.floor(x-w/2),y=Math.max(legendTop(x)+caption,Math.round(ideal)),best=null;
    const span=Math.max(w/2+3,body),left=Math.round(x-span-9),right=Math.round(x+span+3);
    const above=caption+5;
    for(let i=0;i<=8;i++){
      const yy=y+(i%2===0?11*i/2:-15*(i+1)/2);
      if(yy<legendTop(x)+caption||yy>H-125||yy>ideal+24&&i>0)continue;
      const box={left,right,top:yy-above,bottom:yy+12};
      if(bars.some(r=>box.left<r.right&&box.right>r.left&&box.top<r.bottom&&box.bottom>r.top))continue;
      best=box;y=yy;break
    }
    if(!best){
      for(let i=0;i<8;i++){
        const box={left,right,top:y-above,bottom:y+12};
        const hits=bars.filter(r=>box.left<r.right&&box.right>r.left&&box.top<r.bottom&&box.bottom>r.top);
        if(!hits.length){best=box;break}
        y=Math.max(...hits.map(r=>r.bottom))+above;
        if(y>H-125||y>ideal+67)break
      }
    }
    if(!best)return;
    bars.push(best);
    if(Math.abs(y-ideal)>8&&ideal>83){
       ctx.save();ctx.strokeStyle='#19262ac9';ctx.lineWidth=2.6;
       ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,ideal+7);ctx.stroke();
       ctx.strokeStyle='#ffedc696';ctx.lineWidth=1;ctx.stroke();ctx.restore()
    }
    return [l,y]
 }
 const legendTop=x=>x>W-414||x<356?148:92;
 function hp(b,u){
   const [x,y]=point(u);
   const water=b.water,gate=u.k==='gate',port=u.k==='tower',pick=b.selected.includes(u.id),hot=u.id===hover;
   if(!u.hp||x< -106||x>W+106||y<0||y>H+232)return;
   const height=(port?2.485:gate?water?2.845:4.973:water?2.137:u.k==='horse'?2.028:u.k==='pike'?1.659:1.587)*meter;
   const w=gate?109:water?76:u.leader?57:39;
   const bottom=y-height;
   const show=labels===2||labels&&u.building||hot||u.leader;
   const name=show?(u.leader?armory.heroes[u.leader][0]:port?'포대':S.title(u))+(gate||hot?' '+u.hp:''):'';
   if(bottom< -20||bottom>H-114||x<0||x>W)return;
   const color=(u.side?'#f66140':'#45e4b5'),back=u.side?'#570f09':'#073239';
   // Units carry a troop figure to the right of the bar, so reserve that space too.
   const coords=placeBar(x,bottom-4,w,show?19:0,Math.max(name.length*6.7,u.building?0:w/2+30));
   if(!coords)return;
   const [x0,y0]=coords;
   ctx.save();
   const tall=u.building?0:3;
   ctx.fillStyle='#121921df';ctx.fillRect(x0-2,y0-2,w+4,9+tall);
   ctx.fillStyle=back;ctx.fillRect(x0,y0,w,5);
   ctx.fillStyle=color;ctx.fillRect(x0,y0,w*u.hp/u.max,5);
   ctx.fillStyle='#fff8';ctx.fillRect(x0,y0,w*u.hp/u.max,1);
   if(hot||pick||u.leader){ctx.strokeStyle=u.leader?'#ffd97f':hot?'#ffeb9a':'#78dded';ctx.lineWidth=1;ctx.strokeRect(x0-1.5,y0-1.5,w+3,8+tall)}
   if(!u.building){
     // 버팀: a thin yellow bar under health; a broken rank flashes red until it re-forms.
     const broken=u.brokeUntil>b.elapsed;
     ctx.fillStyle=broken?(Math.floor(b.elapsed*8)%2?'#ff5a3c':'#5b1a12'):'#ffd23f';
     ctx.fillRect(x0,y0+6,broken?w:w*(u.poise??100)/100,2);
     const n=S.headcount(u),s=String(n);
     drawLabel(s,x0+w+5+s.length*3.6,y0+8,u.side?'#ffd9c9':'#e6fff6',12,2.6);
     const span=u.k==='horse'?7:6;
     ctx.beginPath();ctx.moveTo(x0-5,y0-3);ctx.lineTo(x0-5-span*1.5,y0+2);ctx.lineTo(x0-5,y0+7);ctx.closePath();
     ctx.fillStyle=u.side?'#c62d13':u.leader?'#f5b529':'#1878b9';ctx.fill();ctx.strokeStyle=u.side?'#ffdeab':'#fbf4e4';ctx.stroke()
   }
   if(show){
     drawLabel(name,x,y0-6,u.side?'#ffe0bc':u.leader?honey:'#effdff',gate||u.leader?15:13)
   }
   ctx.restore()
 }
 function shot(b,s){
   const p=clamp((b.elapsed-s.t)/(s.at-s.t),0,1),heavy=s.kind==='shell';
   const dst=S.unit(b,s.dst);
   const x1=heavy||dst.building?s.x1:dst.x,y1=heavy||dst.building?s.y1:dst.y;
   const ox=s.x+(s.prowX||0),oy=s.y+(s.prowY||0);
   const curve=p=>to(ox+(x1-ox)*p,oy+(y1-oy)*p,s.high*(1-p)+p*(dst.building?.918:.773)+(heavy?5.65:s.kind==='arrow'?6.6:.035)*p*(1-p));
   const pt=curve(p),tail=curve(p-.105),age=p*.66;
   if(s.kind==='arrow'){
     line(tail,pt,'#4b2610',3.1);line(tail,pt,'#fcdb84',1.1);
     const [dx,dy]=[pt[0]-tail[0],pt[1]-tail[1]],a=Math.atan2(dy,dx);
     ctx.save();ctx.translate(...pt);ctx.rotate(a);
     ctx.fillStyle='#f2f5e6';ctx.strokeStyle='#4c5052';ctx.beginPath();ctx.moveTo(2,0);ctx.lineTo(-6,-2.7);ctx.lineTo(-6,2.7);ctx.closePath();ctx.fill();ctx.lineWidth=1;ctx.stroke();ctx.restore();
     if(s.twin){
       const q=curve(p-.123),r=curve(p-.239);
       line([r[0]+5,r[1]-4],[q[0]+5,q[1]-4],'#4d2c1a',3.3);
       line([r[0]+5,r[1]-4],[q[0]+5,q[1]-4],'#ffe9af',1.532)
     }
   }else if(heavy){
     const [x,y]=to(x1,y1);
     if(uIsEnemy(b,s.src)){
       band(x,y,1.967*meter,'#f95732c1',2,'#96251230');
       band(x,y,(1-p)*1.967*meter,'#ffb664cc',1.5)
     }
     for(let i=0;i<5;i++){
       const [u,v]=curve(p-i*.031);ellipse(ctx,u,v,6-i*.8,6-i*.8,'#ffd67a99')
     }
     ellipse(ctx,...pt,5.4,5.4,'#e5a055');ellipse(ctx,...pt,4.128,4.128,'#2c2220')
   }else{
     line(tail,pt,'#ffeaac',2.18);flash(pt[0],pt[1],6.77,'#ffcf54')
   }
 }
 const uIsEnemy=(b,id)=>S.unit(b,id)?.side;
 function particles(b,f){
   const [x,y]=to(f.x,f.y),p=clamp((b.elapsed-f.start)/(f.end-f.start),0,1),m=meter;
   ctx.save();ctx.globalAlpha=clamp((1-p)*1.73,0,1);
   switch(f.kind){
    case 'harm':case 'heal':
      drawLabel((f.crit?'필살 ':'')+(f.kind==='heal'?'+':'−')+f.value,x+((f.off??1)-1)*18,y-((f.upper||1.46)+.52*p)*m,
       f.kind==='heal'?'#96ffac':f.crit?'#ffb43c':f.side?'#ffefa5':'#ff957e',(f.crit?19:15)+3*Math.sin(Math.PI*p));break;
    case 'slash':
      ctx.lineCap='round';ctx.lineWidth=4.63*(1-p)+1;ctx.strokeStyle='#fff3d1';
      ctx.beginPath();ctx.ellipse(x,y-.74*m,.51*m,.281*m,(f.dx>0?-1:1)*.414,-1.55+p*2.33,2.536);ctx.stroke();
      flash(x,y-.713*m,(1-p)*m*.522,'#ffc24f');break;
    case 'rout':
      // 대열 붕괴: a broken rank, a widening ring and the lost men.
      band(x,y,(.5+p*1.15)*m,f.side?'#ffd24a':'#ff6a4a',2.4);
      drawLabel('대열 붕괴'+(f.value?' −'+f.value:''),x,y-(3.02+.42*p)*m,f.side?'#ffe39a':'#ffab8e',15);break;
    case 'wake':
      flash(x,y-.8*m,(1-p)*m*1.45,'#ffe27a');band(x,y,(.4+p*1.7)*m,'#fff1a8',3);break;
    case 'press':
      // 압박 판단: a ringed or badly hurt unit turns to shooting, falls back or holds where it is.
      drawLabel(['물러섬','사격 전환','제자리 사수'][f.value]||'물러섬',x,y-(2.05+.35*p)*m,'#cfe6ff',14);break;
    case 'surge':{
      // Momentum banner in screen space: gold for the army, red for the defenders.
      ctx.globalAlpha=clamp(Math.min(p*6,(1-p)*3),0,1);
      const mine=!f.side,cx=W*.5,cy=H*.3+(mine?0:88),c=mine?'#c98a1f':'#a3301c',sub=f.value&&mine,low=sub?44:18;
      const g=ctx.createLinearGradient(cx-260,0,cx+260,0);
      g.addColorStop(0,c+'00');g.addColorStop(.25,c+'e0');g.addColorStop(.75,c+'e0');g.addColorStop(1,c+'00');
      ctx.fillStyle=g;ctx.fillRect(cx-260,cy-36,520,36+low);
      line([cx-200,cy-36],[cx+200,cy-36],'#ffeeb0aa',1.5);line([cx-200,cy+low],[cx+200,cy+low],'#ffeeb0aa',1.5);
      drawLabel((mine?'':'적 ')+(f.value?'기세 '+f.value:'기세 꺾임'),cx,cy+4,mine?'#fff4c8':'#ffe1d4',34+4*Math.sin(Math.PI*Math.min(1,p*4)),5);
      if(sub)drawLabel('피해 +'+6*f.value+'%'+(f.value>=2?' · 원거리 감점 해제':''),cx,cy+33,'#fff0cf',15);
      break
    }
    case 'charge':case 'cheer':
      band(x,y,(.433+p*.88)*m,'#ffe286',3);
      for(let i=0;i<5;i++){
        const ux=x+Math.cos(i*1.254)*m*.482,uy=y+Math.sin(i*1.254)*m*.25;
        line([ux,uy],[ux,uy-p*m*2.458],'#ffeac5',2.831*(1-p))
      }break;
    case 'blast':case 'smoke':case 'collapse':case 'fall':case 'foam':{
      const smoke=f.kind==='smoke',fire=f.kind==='blast'||f.kind==='collapse';
      const scale=smoke?.58:f.kind==='collapse'?1.726:f.kind==='fall'?.447:1;
      const top=y-m*(smoke?.948:.24);
      if(fire||smoke)flash(x,top,(1-p)*m*1.31*scale,'#ffba5a');
      if(b.water&&!smoke)band(x,y,(.419+1.415*p)*m*scale,'#ffffffaa',2);
      for(let i=0;i<(smoke?8:23);i++){
        let r=(.416+(i*3.714)%1)*m*scale,rx=Math.cos(i*2.4),ry=Math.sin(i*2.4);
        const u=x+rx*r*p,v=top+ry*r*p*.5-r*p*(smoke?1.318:2.85*(1-p));
        let d=(.022+(i*.43)%.189)*(1-p*.568)*m*scale;
        const c=smoke?'#e0dbd0a9':fire&&i%3?'#ef9d2fc7':b.water?'#c3f6ffce':'#baa58cbd';
        if(f.kind==='collapse'&&i%3===0){ctx.fillStyle='#69594d';ctx.fillRect(u,v,d,d)}
        else ellipse(ctx,u,v,d,d,c)
      }break
    }
   }
   ctx.restore()
 }
 function weather(b){
   const biome=landscape(b),clock=b.phase==='plan'?t:b.elapsed;
   ctx.save();
   if(b.water){
      const r=seed(86);
      for(let i=0;i<133;i++){
        let x=r()*22.312,y=r()*14.94-7.47,k=(i*.745+clock*.589)%1;
        const [u,v]=to(x+k*.247,y-k*.251);
        ctx.globalAlpha=Math.sin(k*Math.PI)*.567;
        line([u,v],[u+K*.267,v-.95],biome==='dusk'?'#ffda9c':'#d2ffff',1.242);
        if(i%8===0)line([u+K*.132,v-3],[u+K*.132,v+3],'#defff6',1.183)
      }
   }else{
     const r=seed(484),snow=biome==='snow';
     for(let i=0;i<(snow?193:41);i++){
       const p=(r()+clock*(.021+.052*r()))%1;
       const [x,y]=to(r()*28-1+Math.cos(p*7.256+i)*.675,r()*20-10+p*1.72,5-5*p);
       ctx.globalAlpha=Math.sin(p*Math.PI)*.74;
       ctx.save();ctx.translate(x,y);ctx.rotate(i+p*6.29);
       ellipse(ctx,0,0,snow?2.124:3.331,snow?1.831:1.69,snow?'#ffffff':biome==='ridge'?'#ffac27':'#ffdfec');ctx.restore()
     }
   }
   ctx.restore()
 }
 function draw(b){
   followBreach(b);camera();spots=[];
   const page=pages[landscape(b)];
   ctx.save();ctx.fillStyle=b.water?'#164760':'#29432b';ctx.fillRect(0,0,W,H);
   if(page){
     const w=meter*40,h=w*.6;
     ctx.drawImage(page,ox-w/2,oy-h/2,w,h)
   }
   const shade=ctx.createRadialGradient(W*.5,H*.47,H*.25,W*.5,H*.47,Math.max(W*.59,H*.74));
   shade.addColorStop(0,'#01090c00');shade.addColorStop(.646,'#0a0b1810');shade.addColorStop(1,'#09161ebd');
   ctx.fillStyle=shade;ctx.fillRect(0,0,W,H);
   weather(b);
   if(landscape(b)==='dusk'){
     const flicker=b.phase==='plan'?t:b.elapsed;
     for(const s of [-1,1])for(let i=0;i<6;i++){
       const [xx,yy]=to(s<0?5.194+i*1.59:14.664+i*1.59,9.091*s,2.06);
       ctx.save();ctx.globalAlpha=.36+.061*Math.sin(flicker*4.294+i*1.852);
       flash(xx,yy,meter*.57,'#ff8a2b');ctx.restore()
     }
   }
   if(b.phase==='plan'){
     ctx.beginPath();for(const [x,y] of [[.248,-7.32],[6.63,-7.32],[6.63,7.32],[.248,7.32]])ctx.lineTo(...to(x,y));
     ctx.closePath();ctx.fillStyle='#32f3f715';ctx.fill();ctx.save();ctx.lineWidth=2.431;ctx.strokeStyle='#a6faffbb';
     ctx.setLineDash([7,6]);ctx.stroke();ctx.restore()
   }
   for(const u of b.units)rings(b,u,...point(u));
   if(b.rally&&b.elapsed-b.rally.at<1.6){
     const [x,y]=point(b.rally),a=(b.elapsed-b.rally.at)/1.61;
     ctx.save();ctx.globalAlpha=1-a;band(x,y,meter*(.274+((a*3)%1)),'#fffbd9',2.5);
     for(const u of S.selected(b))if(u.mode==='move'&&u.goal){
       ctx.setLineDash([6,7]);line(point(u),point(u.goal),'#ffeda4ab',1.72)
     }
     ctx.restore()
   }
   const assets=[{kind:'flag',...S.flag}];
   if(S.ready(b))assets.push({kind:'rubble',x:S.gate,y:0});
   for(const side of [-1,1]){
     if(b.water){
       for(let i=0;i<2;i++)assets.push({kind:'rock',x:S.gate-i*.416,y:(7.33+1.91*i)*side})
     }else{
       for(let i=0;i<2;i++)assets.push({kind:'wall',x:S.gate,y:(4.474+3.582*i)*side})
     }
   }
   for(const u of b.units)if(u.hp||!u.building&&b.elapsed-u.sunk<.832)assets.push(u);
   assets.sort((u,v)=>u.y-u.x-v.y+v.x);
   for(const a of assets){
     if(a.building||a.kind)obstruction(b,a);else troop(b,a)
   }
   bars.length=0;
   const [x,y]=point(S.flag);
   if(S.ready(b)||labels===2){
     const s=b.result?.win?'점령 완료':b.rivals?'적군 경합':b.capture>0?'점령 '+Math.floor(b.capture*10)/10+' / '+b.need+'초':'점령지';
     const top=Math.max(legendTop(x)+15,y-3.824*meter);
     bars.push({left:x-72,right:x+72,top:top-21,bottom:top+5});
     drawLabel(s,x,top,b.rivals?'#ffdacc':'#fff1a5',16)
   }
   const order=u=>u.id===hover?-3:u.leader?-2:u.building?-1:0;
   for(const u of [...b.units].sort((a,c)=>order(a)-order(c)))hp(b,u);
   for(const s of b.shots)shot(b,s);
   for(const f of b.fx)particles(b,f);
   if(drag){
      const w=cursor.x-drag.x,h=cursor.y-drag.y;
      ctx.fillStyle='#70d9e734';ctx.strokeStyle='#cefcf5';ctx.lineWidth=1.42;
      ctx.fillRect(drag.x,drag.y,w,h);ctx.strokeRect(drag.x,drag.y,w,h)
   }
   ctx.restore()
 }
 function marquee(p){drag=p}
 function names(){labels=(labels+1)%3;return labels}
 function inRect(b,start,end){
   return S.living(b).filter(u=>{
     const [x,y]=point(u),h=(b.water?1.337:.911)*meter;
     return x>=Math.min(start.x,end.x)&&x<=Math.max(start.x,end.x)&&y>=Math.min(start.y,end.y)&&y-h<=Math.max(start.y,end.y)
   }).map(u=>u.id)
 }
 const hitTest=(x,y)=>{const u=back(x,y);return u.x>=-.48&&u.x<=23.85&&Math.abs(u.y)<8?u:null};
 return {load,background,draw,center,objective,clear,shift,magnify,fit,reset,marquee,over,back,point,pointer,hitTest,inRect,names,
   get zoom(){return zoom},get hover(){return hover},get labels(){return labels},landscape}
})();
