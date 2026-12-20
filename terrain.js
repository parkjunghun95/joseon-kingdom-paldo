'use strict';
const px=48,py=24,proj=(x,y)=>[(x-y)*px,(x+y)*py],unproj=(x,y)=>heroAt((x/px+y/py)/2,(y/py-x/px)/2);
const sheet=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const floor=sheet(3584,1872),fo=floor.getContext('2d'),textures={};let miniDirty=true;
function noiseTile(id,base,grain,leaf){
 const cv=sheet(512,512),g=cv.getContext('2d'),im=g.createImageData(512,512),rand=seed(id.length*307);
 let k=0,oct=[4,8,16,32,64,128,256].map(n=>{let a=Array.from({length:n*n},()=>rand()-.5);return(x,y)=>{x*=n/512;y*=n/512;let i=x|0,j=y|0,d=x-i,e=y-j,u=(i+1)%n,v=(j+1)%n;return (a[i+j*n]*(1-d)+a[u+j*n]*d)*(1-e)+(a[i+v*n]*(1-d)+a[u+v*n]*d)*e}});
 for(let y=0;y<512;y++)for(let x=0;x<512;x++){
  let q=(rand()-.5)*.83;for(let fn of oct)q+=fn(x,y)*.69;
  for(let c=0;c<3;c++)im.data[k++]=base[c]+grain*q*(c===2?.72:1);
  im.data[k++]=255
 }
 g.putImageData(im,0,0);
 if(leaf)for(let i=0;i<11400;i++){
  let x=rand()*512,y=rand()*512,s=rand()*4+.6;
  g.fillStyle=rand()<.44?'rgba(51,92,13,.22)':'rgba(222,245,92,.19)';g.beginPath();g.ellipse(x,y,s,s*.48,rand()*Math.PI,0,6.29);g.fill()
 }
 let p=fo.createPattern(cv,'repeat');p.setTransform(new DOMMatrix().scale(1/64));textures[id]=p;
}
function initGround(){
 for(const a of [['grass',[126,171,47],32,1],['leaf',[100,161,36],26,1],['sand',[222,174,104],16],['road',[225,188,132],15],['grey',[197,184,157],18],['white',[220,214,194],14],['dark',[134,118,102],25],['plank',[147,84,38],19],['woven',[211,146,61],24],['rug',[68,146,172],14],['pond',[22,189,194],14]])noiseTile(...a)
}
function fill(x,y,w,h,col){fo.fillStyle=textures[col]||col;fo.fillRect(x,y,w,h)}
function box(x,y,w,h,col,line=.024){fo.lineWidth=line;fo.strokeStyle=col;fo.strokeRect(x,y,w,h)}
function path(a,col,line=.025,close=false){
 fo.beginPath();a.forEach(([x,y],i)=>i?fo.lineTo(x,y):fo.moveTo(x,y));if(close)fo.closePath();fo.strokeStyle=col;fo.lineWidth=line;fo.stroke()
}
function slab(x,y,w,h,col,r,bevel=.045){
 fill(x,y,w+.01,h+.01,'#79533759');fill(x+.012,y+.012,w-.024,h-.024,col);
 fill(x+.013,y+.01,w-.025,h-.024,'rgba(100,59,21,'+(r()*.14)+')');
 fill(x+.02,y+.02,w-.04,bevel,'#fff6de80');fill(x+.02,y+.02,bevel,h-.04,'#fffdec47');
 fill(x+w-bevel-.013,y+.03,bevel,h-.04,'#4b2d2049');fill(x+.03,y+h-bevel-.016,w-.045,bevel,'#78442d38')
}
function rosette(x,y,r,col,n=10){
 fo.save();fo.translate(x,y);fo.strokeStyle=col;fo.lineWidth=.024;
 for(let i=0;i<n;i++){fo.rotate(Math.PI*2/n);fo.beginPath();fo.ellipse(r*.52,0,r*.42,r*.133,0,0,6.29);fo.stroke()}
 for(let k of [1,.89,.23]){fo.beginPath();fo.arc(0,0,r*k,0,6.29);fo.stroke()}fo.restore()
}
function leaves(x,y,r,rand){
 let a=rand()*3.14;
 for(let i=0;i<5;i++){
  const dx=x+Math.sin(a)*r*.45,dy=y+Math.cos(a)*r*.45;
  fo.beginPath();fo.ellipse(dx+.018,dy+.04,r*.57,r*.33,1.57-a,0,6.29);fo.fillStyle='#28420e61';fo.fill();
  fo.beginPath();fo.ellipse(dx,dy,r*.54,r*.318,1.57-a,0,6.29);fo.fillStyle=['#659829','#75b02d','#a1c637','#448727','#91bf27'][Math.floor(rand()*5)];fo.fill();
  path([[dx,dy],[x,y]],'#e4f57e6b',.015);a+=1.2566;
 }
}
function lawn(r,rand,wood){
 let x=r.x-r.w/2,y=r.y-r.h/2;
 fill(x-.1,y-.1,r.w+.2,r.h+.2,'#53371992');fill(x,y,r.w,r.h,'grass');
 for(let j=0;j<4;j++){
  let w=j%2?r.h:r.w;
  fo.save();fo.translate(x+(j==1||j==2?r.w:0),y+(j>=2?r.h:0));fo.rotate(j*Math.PI/2);
  fill(0,0,w,.36,'#292a1085');
  for(let i=0;i<w;i+=wood?2:1){
   slab(i,-.145,Math.min(w-i,wood?2:1),.328,wood?'#c9924b':'white',rand,.046);
   if(wood){fill(i+.18,-.13,.05,.29,'#553c2d');fill(i+.25,-.13,.04,.29,'#69432a')}
  }
  slab(-.352,-.352,.704,.704,wood?'plank':'white',rand,.046);
  for(let d of [.273,.185,.102])box(-d,-d,d*2,d*2,wood?'#ffd274':'#5c5449',.03);fo.restore()
 }
 for(let i=0;i<r.w*r.h*1.72;i++){
  let a=x+.49+rand()*(r.w-.98),b=y+.49+rand()*(r.h-.98);
  if(rand()<.2)leaves(a,b,.077+rand()*.083,rand);else rosette(a,b,.057,'#e5ffaca1',5)
 }
}
function carpet(x,y,w,h){
 fill(x-.1,y,w+.2,h,'#eee5cc');fill(x,y,w,h,'rug');
 for(let i=.15;i<w;i+=.35)for(let j=.13;j<h;j+=.35){
  box(x+i,y+j,.142,.14,'#d5ffff50',.023);path([[x+i-.07,y+j+.08],[x+i+.21,y+j+.08]],'#0e526a5a',.04)
 }
 for(let side of [x,x+w-.28]){
  fill(side,y,.28,h,'#8cdae5');
  for(let j=0;j<h-.2;j+=.23)path([[side+.04,y+j],[side+.04,y+j+.16],[side+.20,y+j+.16],[side+.20,y+j+.07],[side+.13,y+j+.07]],'#36748b',.034)
 }
 for(let j=1.45;j<h-1;j+=2.83)rosette(x+w*.5,y+j,.87,'#acedf5a1',12)
}
function clearFloor(){
 const r=seed(40+zone.length),kind=groundType;
 // A 읍성 board (townReach 16) needs a larger ground sheet; every other scene keeps 3584×1872. The board itself
 // only needs 96 px more height per tile, but at the fit zoom the screen reaches as far above and below it as
 // on the 10-tile sheet (camera at 52.6% of the height), so the height grows by 192 per tile like the width:
 // with 96 the sheet's top edge shows as a dark band above the town on a 1440×900 window.
 const d=townReach(zone)-10;if(floor.width!==3584+192*d){floor.width=3584+192*d;floor.height=1872+192*d}
 fo.resetTransform();fo.clearRect(0,0,floor.width,floor.height);fo.setTransform(px,py,-px,py,floor.width/2,floor.height/2);
 if(kind==='street'&&townLand.active()){
  fo.save();townLand.meadow(seed(412+places[zone][1]*997+places[zone][2]));fo.restore();fo.resetTransform();return
 }
 fo.save();fo.beginPath();fo.rect(-18,-18,36,36);fo.clip();
 if(['street','court','hall','wood','fort'].includes(kind)){
  let planks=kind==='wood'||kind==='hall',co=kind==='court'?'road':kind==='street'?'sand':planks?'plank':'dark';
  fill(-18,-18,36,36,co);
  if(kind!=='street')for(let j=0;j<(planks?72:36);j++)for(let i=-1;i<(planks?9:36);i++){
    let x=-18+(planks?4:1)*i+(j%2?(planks?2:.5):0),y=-18+(planks?.5:1)*j;
    slab(x,y,planks?4:1,planks?.5:1,co,r,.022);
    if(planks)for(let n=0;n<16;n++)fill(x+r()*2,y+r()*.5,1+r(),.009,r()<.5?'#391b0b45':'#ffe0b831')
  }
  if(kind==='court'){
   fill(-18,-18,36,9.53,'white');
   for(let i=-18;i<18;i++)for(let j=-18;j<-9;j++)slab(i,j,1,1,'grey',r);
   for(let i=-18;i<18;i++)slab(i,-8.96,1,.6,'white',r);
   carpet(-1.45,-18,2.9,9.9);
   for(let j=0;j<12;j++){
     let y=-10.12+j*.277;
     slab(-2.49,y,4.98,.288,'white',r);fill(-2.47,y+.201,4.94,.076,'#5744368c');
     fill(-1.33,y,2.66,.277,'rug');fill(-1.32,y+.166,2.64,.111,'#0c315a94');
     for(let s of [-1,1])fill(s*1.233-.072,y,.146,.27,'#a9f9fdc9')
   }
   for(let k of [-2.49,2.13])slab(k,-10.38,.355,3.81,'white',r);
   for(let i=-2;i<2;i++)for(let j=-7;j<-4;j++)slab(i,j,1,1,'white',r);
   for(let i=-1;i<2;i+=2)rosette(i,-5.58,.943,'#827661',16);
   for(let x of [-13,-9,0,10,14])for(let y of [-6,7.5])if(y>0||x)rosette(x,y,.81,'#a87f51');
  }
  if(kind==='hall'){
    for(let x=-7;x<7;x++)for(let y=-8;y<8;y++)slab(x,y,1,1,'white',r,.018);
    carpet(-1.42,-8,2.84,16)
  }
  if(kind==='wood'){
    for(let i=-2;i<=2;i++){
      fill(i*5-1.69,-8,3.44,16,'woven');
      for(let j=-8;j<8;j+=.061)fill(i*5-1.69,j,3.44,.018,'#591d045e');
      for(let j=-1.69;j<1.74;j+=.061)fill(i*5+j,-8,.021,16,'#ffda786b')
    }
  }
  if(kind==='street'){
   for(let i=-18;i<18;i++)for(let j=-18;j<18;j++)if(Math.abs(i+.5)<2.6||Math.abs(j+.5)<2.6){
    if(Math.abs(i+.5)===2.5||Math.abs(j+.5)===2.5){slab(i,j,1,1,'road',r);rosette(i+.5,j+.5,.36,'#ae8345',6)}
    else if(Math.abs(i+.5)<1||Math.abs(j+.5)<1)slab(i,j,1,1,'grey',r,.023)
   }
  }
  for(let l of lawns)lawn(l,r,kind==='street')
 }else{
  fill(-18,-18,36,36,'leaf');
  for(let i=0;i<6250;i++)leaves(r()*36-18,r()*36-18,.073+r()*.16,r);
  for(let l of paths){
   fo.save();fo.translate(l.x,l.y);if(l.w<l.h)fo.rotate(Math.PI*.5);
   let h=Math.min(l.w,l.h)*.5;
   fill(-19,-h,38,h*2,'sand');
   for(let s of [-1,1])for(let x=-18;x<18;x+=.083){
     let y=s*(h+.33*Math.sin(x*1.13)+.17*Math.sin(3*x)+r()*.2);
     fill(x,s>0?h-1:y,.095,s>0?y-h+1:-h+1-y,'sand');
     if(Math.abs(x)>2.7)leaves(x,y,r()*.28+.092,r)
   }
   fo.restore()
  }
  if(kind==='river'){
   for(let i=0;i<600;i++){
     let x=i*.06-18;
     const wave=(d)=>Math.sin(x*1.4+d)*.24+Math.sin(x*4.3+d)*.083+r()*.06;
     let a=-7.48+wave(0),b=-.52+wave(4);
     fill(x,a-1.22,.074,b-a+2.44,'sand');fill(x,a,.074,b-a,'pond');
     for(let j=0;j<12;j++){
        let col='rgba(52,197,194,'+(.95-j/13)+')';
        fill(x,a-j*.061,.074,.073,col);fill(x,b+j*.061,.074,.073,col)
     }
   }
   for(let i=0;i<1450;i++){
    let a=r()*36-18,b=r()*6.6-7.38;
    path([[a,b],[a+.26,b-.03],[a+.45,b-.2],[a+.63,b-.21]],'#c4ffff40',.018)
   }
  }
 }
 if(zone==='snow'){
   fill(-18,-18,36,36,'#c7e9ffab');for(let i=0;i<5600;i++)fill(r()*36-18,r()*36-18,.1,.074,'#fff9');
 }
 if(['jeju','incheon','gangneung','port'].includes(zone)){
   fill(13.48,-18,4.6,36,'pond');
   for(let i=0;i<500;i++)fill(13.52+r()*4.2,r()*36-18,r()*.28+.12,.034,'#aeffff62');
   for(let i=0;i<40;i++)fill(13.5-.023*i,-18,.03,36,'rgba(32,184,195,'+(1-i/41)+')');
 }
 fo.restore();fo.resetTransform()
}
