'use strict';
// Three local rigs and twelve returning visitor rigs. Each atlas has five views from front to back;
// the other three are mirrored. X/Y movement is in world metres.
const labor=(()=>{
 const tiles=[],residents=[],loading=[],poses=new WeakMap();
 // Defer residents' action pages until a family starts moving in. They
 // reuse the original visitor walk and idle frames everywhere else.
 function prepare(i){
   if(!Number.isInteger(i)||i<0||i>11||loading[i])return;
   loading[i]=artLoad('village/packed/resident'+i+'.webp').then(async im=>{
     if(im.width!==1440||im.height!==3168)throw Error('일꾼 동작 크기 오류');
     if(im.decode)await im.decode();
     const page=sheet(im.width,im.height);
     page.getContext('2d').drawImage(im,0,0);
     residents[i]=page
   }).catch(error=>console.warn('정착민 '+i+' 동작 파일을 불러오지 못했습니다.',error))
 }
 const cell=152,rows=51,anchor=.782;
 // First row, frame count and duration. Moving rows follow ground distance.
 const clips={idle:[0,6,2.14],walk:[6,10,0],farm:[16,9,1.52],
   harvest:[25,8,1.86],build:[33,8,1.04],carry:[41,10,0]};
 async function load(){
   await Promise.all([0,1,2].map(async i=>{
     try{
       const img=await artLoad('labor/labor'+i+'.webp');
       if(img.naturalWidth!==cell*5||img.naturalHeight!==cell*rows)throw Error('일꾼 동작 크기 오류');
       tiles[i]=img
     }catch(error){console.warn('일꾼 '+i+' 동작 파일을 불러오지 못했습니다.',error)}
   }));
 }
 function chips(job,d,u,v,h){
   // Flecks of soil, rice husks and sawdust at the point of contact.
   if(!(job==='build'||job==='farm'||job==='harvest'))return;
   const delay=job==='harvest'?.68:.51;
   if(d<delay)return;
   const q=(d-delay)/(1-delay),wood=job==='build',crop=job==='harvest';
   const r=(wood?.32:crop?.28:.425)*h, x=r*u, y=r*.5*v-(wood?.146:crop?.205:.033)*h;
   ctx.save();ctx.globalAlpha*=Math.sin(q*Math.PI)*.93;
   for(let j=0;j<(crop?8:5);j++){
      const a=(j+1)*2.4,dx=Math.cos(a)*h*.135*q,dy=Math.sin(a)*h*.07*q;
      const rise=(.079+.02*(j%4))*h*Math.sin(Math.PI*q);
      ctx.fillStyle=crop?(j%2?'#ffde73':'#fff4c5'):wood?(j%2?'#edaf59':'#ffe5a3'):(j%2?'#ae6b34':'#764522');
      ctx.beginPath();ctx.ellipse(x+dx,y+dy-rise,h*.015,h*.007,a+q*4.3,0,Math.PI*2);ctx.fill()
   }
   ctx.restore()
 }
 function draw(person,x,y){
   const kind=Math.abs(person.kind|0)%3, sheet=tiles[kind]||tiles.find(Boolean);
   if(!sheet)return;
   const act=Object.hasOwn(clips,person.action)?person.action:'idle';
   const age=person.age||0,scale=person.scale||1;
   const own=act!=='idle'&&act!=='walk'&&residents[person.look];
   const h=(own?171:159)*scale;
   let f=poses.get(person);
   if(!f){f={u:0,v:1};poses.set(person,f)}
   const dx=person.dx||0,dy=person.dy||0,mag=Math.hypot(dx,dy)*Math.SQRT2;
   if(mag>.0001){f.u=(dx-dy)/mag;f.v=(dx+dy)/mag}
   const col=Math.round(Math.atan2(Math.abs(f.u),f.v)*4/Math.PI);
   const [first,count,period]=clips[act];
   const stride=(own?1.235/3.2:1.195/3.12)*h/(48*Math.SQRT2);
   const phase=period?(age/period+kind*.218)%1:Math.abs(person.distance||0)/stride%1;
   const row=first+Math.floor(phase*count);
   shadow(x,y,27*scale,9.5*scale);
   ctx.save();ctx.translate(x,y);
   if(f.u<0)ctx.scale(-1,1);
   if(own){
     const i=(row-16)*5+col;
     ctx.drawImage(own,(i%10)*144,Math.floor(i/10)*176,144,176,-44*h/208,-134.5*h/208,144*h/208,176*h/208)
   }else ctx.drawImage(sheet,col*cell,row*cell,cell,cell,-h/2,-h*anchor,h,h);
   chips(act,phase,Math.abs(f.u),f.v,h);
   ctx.restore()
 }
 return {load,draw,prepare};
})();
