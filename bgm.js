'use strict';
// 배경음악 (출-01): five 국악풍 songs synthesized on the one AudioContext (ac, ui.js); no sound files, no borrowed tune.
// Every melody is written here on a five-note scale (궁상각치우: 평조 from 궁, 계면조 from 우) over a 장단 cycle
// (굿거리 · 자진모리 · 중모리), and played by 가야금 (a plucked string), 대금 (a breathy flute), 피리 (a nasal reed) and
// 장구 · 북 · 꽹과리 made from oscillators, noise and filters.
// The music has its own bus (a GainNode), so it never counts against the cues' sum in sfx.room; its 음악 크기
// (0~100 %, kept on this machine, 60 % at first) and 음악 끄기 sit in the menu apart from the 효과음 ones.
// A scene change crossfades in 1.5 s; opening a window (장부, 소지품, 메뉴) changes nothing, and 전투 plays only while
// a fight is on (the war office desk keeps the place's song). Back to a song still fading out, it turns up again from
// where it is. A hidden tab fades out, and inside 월향루, while its own performance is heard (tavern.js calls
// bgm.hush), the song steps back to a fifth.
// The scheduler keeps 2 s of notes booked ahead, a quarter second of song at most each frame, so no frame carries a
// burst; nothing is booked before the clock. Each note stops itself, and bgm.live counts the nodes booked and not
// yet ended: a note is skipped once CAP are.
// Only a running context plays: before the first click (suspended) nothing is made and nothing throws; the click
// wakes it (making the noise and tone colours then) and the song fades in. Math.random is never touched (seed() for
// the small variations).
// What the game asks for is written down: bgm.log (song chosen, fades), bgm.counts (notes per song, skipped, faults
// caught in tick: errors), bgm.notes.
const bgm=(()=>{
 const KEY='kj.bgm',ON='kj.bgm.on',FADE=1.5,AHEAD=2,STEP=.25,HEUNG=75;
 // The most nodes booked at once (the check lowers it to see notes skipped).
 let CAP=360;
 // The bus at 100 %. PEAK is the loudest the songs ring through it (measured), used to keep room for the cues.
 const MASTER=.16,PEAK=.13;
 const P=[0,2,4,7,9],K=[0,3,5,7,10];
 // A song: seconds per 박 subdivision (sub), subs per 장단 (bar), bars, the 궁 (or 우) in Hz and the scale.
 // A melodic bar is 'degree:subs' tokens (r a rest; ~ 농현·떠는 소리, \ 꺾는 소리), a degree a step of the scale
 // (5 is the octave). A drum bar is one letter a sub: D 덩, K 쿵, d 덕, g 기덕, r 더러러러, B 북, C/c 꽹과리.
 // Shorter lists repeat. mix scales each part.
 const songs={
  // 마을: 굿거리, 평조 on G. 가야금 sings, 대금 answers, a low string keeps the ground.
  village:{sub:.26,bar:12,bars:16,tonic:196,scale:P,mix:{kayagum:1,daegeum:.9,low:.8,janggu:.55},parts:{
   kayagum:['5:3 6:2 7:1 8:3 7:3','6:3 5:3 3~:6','4:2 5:1 6:3 8:2 7:1 6:3','5~:9 r:3',
    '5:3 6:2 7:1 8:3 9:3','10:3 9:2 8:1 7~:6','8:2 7:1 6:3 5:2 4:1 3:3','4:3 3:3 5~:6',
    '8:3 8:2 9:1 10:3 9:3','8:2 7:1 8:3 6~:6','7:2 8:1 7:2 6:1 5:3 6:3','7:3 8:3 6~:6',
    '5:3 6:2 7:1 8:3 7:3','6:3 5:3 4:3 3:3','4:2 3:1 1:3 2:2 3:1 4:3','5~:12'],
   daegeum:['r:12','r:6 8:6','7~:6 6:6','5~:12','r:12','r:6 10:6','9~:6 8:3 7:3','6:6 5~:6',
    '10~:12','9:6 8~:6','7:6 8:3 9:3','8~:12','r:12','r:6 6:6','5:6 4:3 3:3','5~:12'],
   low:['0:6 0:6','3:6 3:6','1:6 1:6','0:12','0:6 0:6','3:6 3:6','4:6 1:6','0:12',
    '3:6 3:6','1:6 1:6','4:6 0:6','3:12','0:6 0:6','3:6 1:6','1:6 2:6','0:12'],
   janggu:['D.gK.rK.gK.r','D.gK.rK.gK.r','D.gK.rK.gK.r','D.gK.rK.gDdr']}},
  // 장날·난장: 자진모리, 평조 on A. 피리 leads, 가야금 runs, 장구 · 북 · 꽹과리 drive.
  market:{sub:.19,bar:12,bars:16,tonic:220,scale:P,mix:{piri:1,kayagum:.75,low:.7,janggu:.6,buk:.6,kkwae:.8},parts:{
   piri:['5:3 7:3 8:4 7:2','6:3 5:3 3\\:6','5:2 6:1 7:3 8:2 9:1 10:3','8~:6 r:6',
    '10:3 9:3 8:3 7:3','8:2 7:1 6:3 5~:6','6:3 7:3 8:2 7:1 6:3','5~:9 r:3',
    '8:3 8:3 10:6','9:2 8:1 7:3 8~:6','7:3 8:3 9:3 10:3','9\\:6 8:6',
    '5:3 7:3 8:4 7:2','6:3 5:3 3\\:6','3:2 5:1 6:3 7:2 6:1 5:3','5~:9 r:3'],
   kayagum:[...Array(2)].flatMap(()=>['0:1 2:1 3:1 5:2 3:1 4:1 3:1 2:1 3:2 2:1','3:1 5:1 6:1 5:2 3:1 2:1 3:1 5:1 3:2 2:1',
    '1:1 3:1 4:1 6:2 4:1 3:1 4:1 6:1 4:2 3:1','0:1 2:1 3:1 5:3 r:3 5:1 3:1 2:1']).concat(
    '3:1 5:1 6:1 8:2 6:1 5:1 6:1 8:1 6:2 5:1','4:1 6:1 7:1 6:2 4:1 3:1 4:1 6:1 4:2 3:1',
    '3:1 5:1 6:1 5:2 6:1 7:1 6:1 5:1 6:2 7:1','5:1 4:1 3:1 5:3 r:3 3:1 2:1 1:1',
    '0:1 2:1 3:1 5:2 3:1 4:1 3:1 2:1 3:2 2:1','3:1 5:1 6:1 5:2 3:1 2:1 3:1 5:1 3:2 2:1',
    '1:1 3:1 4:1 6:2 4:1 3:1 4:1 6:1 4:2 3:1','0:1 2:1 3:1 5:3 r:3 5:1 3:1 2:1'),
   low:['0:6 3:6','3:6 0:6','1:6 4:6','0:6 0:6','0:6 3:6','3:6 0:6','1:6 4:6','0:6 0:6',
    '3:6 3:6','4:6 1:6','3:6 4:6','0:6 0:6','0:6 3:6','3:6 0:6','1:6 4:6','0:6 0:6'],
   janggu:['D.dKd.K.dKd.','D.dKd.K.dKd.','D.dKd.K.dKd.','D.dKd.KddDrr'],
   buk:['B.....B.....','B.....B.....','B.....B.....','B..B..B..BB.'],
   kkwae:['C..c..C..c..','C..c..C..c..','C..c..C..c..','C.cC.cC.cCcC']}},
  // 전투: 빠른 자진모리, 계면조 on D. A low string gallops, 피리 cries over it, 북 pounds.
  battle:{sub:.165,bar:12,bars:16,tonic:146.83,scale:K,mix:{piri:1,low:1,janggu:.6,buk:.85},parts:{
   piri:['8:6 7:3 8:3','9:3 8:3 7:3 5:3','6:3 7:3 8~:6','8:3 7:3 6:3 5:3',
    '10:6 9:3 8:3','9:3 10:3 11~:6','10:3 9:3 8:3 7:3','8\\:12',
    '5:3 6:3 7:3 8:3','9:6 8~:6','7:3 8:3 9:3 10:3','11\\:6 10:6',
    '10:3 8:3 9:3 7:3','8:3 6:3 7:3 5:3','6:3 7:3 8:3 9:3','10~:9 r:3'],
   low:['5:2 5:1 8:2 5:1 7:2 5:1 6:2 5:1','5:2 5:1 8:2 5:1 7:2 5:1 6:2 5:1','6:2 6:1 9:2 6:1 8:2 6:1 7:2 6:1','5:2 5:1 8:2 5:1 7:2 5:1 6:2 5:1',
    '5:2 5:1 8:2 5:1 7:2 5:1 6:2 5:1','6:2 6:1 9:2 6:1 8:2 6:1 7:2 6:1','4:2 4:1 7:2 4:1 6:2 4:1 5:2 4:1','5:2 5:1 8:2 5:1 7:2 5:1 6:2 5:1',
    '5:2 5:1 8:2 5:1 7:2 5:1 6:2 5:1','7:2 7:1 10:2 7:1 9:2 7:1 8:2 7:1','6:2 6:1 9:2 6:1 8:2 6:1 7:2 6:1','4:2 4:1 7:2 4:1 6:2 4:1 5:2 4:1',
    '5:2 5:1 8:2 5:1 7:2 5:1 6:2 5:1','6:2 6:1 9:2 6:1 8:2 6:1 7:2 6:1','4:2 4:1 7:2 4:1 6:2 4:1 5:2 4:1','5:2 5:1 8:2 5:1 7:2 5:1 6:2 5:1'],
   janggu:['D.dKd.K.dKd.','D.dKd.K.dKd.','D.dKd.K.dKd.','DddKddK.dDrr'],
   buk:['B..B..B..B..','B.....B..B..','B..B..B..B..','B.BB.BB.BBBB']}},
  // 남한산성 습격: 중모리 (열두 박, a sub each half 박), 계면조 on E. A winter night: a low drone, a breathy 대금,
  // a 가야금 that trembles now and then, 북 like a heartbeat.
  raid:{sub:.31,bar:24,bars:8,tonic:164.81,scale:K,mix:{daegeum:.85,drone:.9,kayagum:.8,janggu:.45,buk:.6},parts:{
   daegeum:['5~:8 7:4 6:4 5~:8','8:8 9:4 8:4 7\\:8','10~:12 9:4 8:4 7:4','6:6 5:6 3~:12',
    'r:8 8~:8 10:8','9:6 8:6 7~:12','8:4 9:4 10\\:8 8:8','5~:24'],
   drone:['0:24','0:24','3:24','0:24','0:24','2:24','3:24','0:24'],
   kayagum:['0:4 r:8 0:2 1:2 0:8','0:4 r:8 3:4 r:8','5:1 5:1 5:1 5:1 6:1 6:1 6:1 6:1 7:4 r:12','0:4 r:8 0:2 1:2 0:8',
    '0:4 r:8 0:2 1:2 0:8','2:4 r:8 3:4 r:8','8:1 8:1 8:1 8:1 7:1 7:1 7:1 7:1 5:4 r:12','0:4 r:4 0:4 r:12'],
   janggu:['D.......K.d.....K...d.d.','D.......K.d.....K...d.d.','D.......K.d.....K...d.d.','D.......K.d.....K.d.rr..'],
   buk:['B.B.............B.B.....']}},
  // 들판 · 팔도 길 · 궁궐 · 첫 화면: 느린 중모리, 평조 on F. 대금 alone, a few soft strings, a quiet 장구.
  field:{sub:.36,bar:24,bars:8,tonic:174.61,scale:P,mix:{daegeum:.8,kayagum:.6,janggu:.3},parts:{
   daegeum:['8~:8 7:4 6:4 5~:8','6:4 7:4 8:8 9:4 8:4','10~:12 9:6 8:6','7:8 6:4 5~:12',
    'r:4 9:4 10~:8 9:4 8:4','7:6 8:6 6~:12','5:4 6:4 7:4 8:4 9~:8','8:6 7:6 5~:12'],
   kayagum:['0:8 3:8 5:8','1:8 4:8 6:8','3:8 5:8 7:8','0:8 2:8 5:8','4:8 6:8 8:8','1:8 3:8 6:8','0:8 3:8 4:8','0:8 2:8 5:8'],
   janggu:['D...........K.......d...']}}
 };
 const DRUMS=['janggu','buk','kkwae'];
 // Each song's parts laid out once as one list of events in subs, sorted, and its length (L subs).
 for(const s of Object.values(songs)){
  const ev=[];
  for(const [part,list] of Object.entries(s.parts))for(let b=0;b<s.bars;b++){
   const bar=list[b%list.length];let at=b*s.bar;
   if(DRUMS.includes(part)){for(let i=0;i<bar.length;i++)if(bar[i]!=='.')ev.push({at:at+i,part,stroke:bar[i]});continue}
   for(const tok of bar.split(' ')){const [,d,mark,len]=tok.match(/^(r|-?\d+)([~\\]?):(\d+)$/);if(d!=='r')ev.push({at,part,deg:+d,len:+len,mark});at+=+len}
  }
  s.events=ev.sort((a,b)=>a.at-b.at);s.L=s.bars*s.bar
 }
 const log=[],counts={},notes=[];
 let vol=60,on=true,track='',bus=null,kit=null,aim=-1,duck=1,ducked=-9,hushed=-9,voices=[],held=[],nodes=0,most=0;
 // A browser that refuses storage plays at 60 %.
 try{const kept=parseInt(localStorage.getItem(KEY),10);if(Number.isFinite(kept))vol=clamp(kept,0,100);on=localStorage.getItem(ON)!=='0'}catch{}
 const want=()=>on&&vol>0;
 const trim=()=>{if(log.length>40)log.shift()};
 // The song for where the player is. Only places and fights choose it, never a window: 전투 while a fight is on
 // (작전실 교전, 함락전, 연습 교전), not at the war office desk; the 함락전 연습 desk keeps the title song.
 function scene(){
  if(warRoom.on&&state?.realm?.battle)return 'battle';
  if(!state||!zone||state.academy)return 'field';
  if(zone==='fort')return 'raid';
  if(places[zone]?.[5]!=='고을')return 'field';
  const m=state.villages?.[zone]?.trade;
  return m&&(m.nanjang>0||m.heung>=HEUNG)?'market':'village'
 }
 // The three tone colours and the noise, made once for each context: by the click that wakes it (wake), so the first
 // tick has nothing heavy left to do. A context brought in another way (the film check's) gets them in out().
 function make(){
  if(kit?.ac===ac)return;
  const wave=a=>ac.createPeriodicWave(new Float32Array(a.length),Float32Array.from(a));
  const noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate),d=noise.getChannelData(0),r=seed(4711);for(let i=0;i<d.length;i++)d[i]=r()*2-1;
  kit={ac,string:wave([0,1,.55,.4,.26,.2,.13,.1,.06,.05,.03,.02]),flute:wave([0,1,.2,.09,.035,.015]),reed:wave([0,.7,1,.85,.62,.5,.36,.3,.2,.15,.1,.07]),noise}
 }
 // The bus, once for each context; a new one starts clean, with no hush or duck timed on the old one's clock.
 function out(){
  make();
  if(bus?.context!==ac.destination.context){bus=ac.createGain();bus.gain.value=0;bus.connect(ac.destination);aim=-1;ducked=-9;hushed=-9;voices=[];held=[];nodes=0}
  return bus
 }
 // n nodes booked until end; what has ended is dropped.
 function hold(end,n){held.push({end,n});nodes+=n;if(nodes>most)most=nodes}
 function prune(now){if(held.some(h=>h.end<=now)){held=held.filter(h=>h.end>now);nodes=held.reduce((s,h)=>s+h.n,0)}}
 // 농현 · 떠는 소리: the pitch swings round f, growing over the first .6 s, until end.
 function sway(p,f,at,end,depth,rate){
  p.setValueAtTime(f,at);for(let x=at+.5/rate,i=0;x<end;x+=.5/rate,i++)p.linearRampToValueAtTime(f*(1+(i%2?-.6:1)*depth*Math.min(1,(x-at)/.6)),x)
 }
 // 꺾는 소리: the end of the note falls about a half step.
 const bend=(p,f,from,to,drop)=>{p.setValueAtTime(f,from);p.exponentialRampToValueAtTime(f*drop,to)};
 // 가야금: a bright pluck that darkens as it rings (dark: the low strings).
 function pluck(at,f,len,amp,dest,mark,dark){
  const ring=clamp(len*1.4,.45,2.6),end=at+ring,o=ac.createOscillator(),lp=ac.createBiquadFilter(),g=ac.createGain(),fr=o.frequency,peak=.3*amp;
  o.setPeriodicWave(kit.string);fr.setValueAtTime(f*1.01,at);fr.exponentialRampToValueAtTime(f,at+.04);
  if(mark==='~')sway(fr,f,at+.22,end,.011,5);else if(mark==='\\'&&len>.3)bend(fr,f,at+len*.55,at+len*.85,.944);
  lp.type='lowpass';lp.Q.value=1.4;lp.frequency.setValueAtTime(Math.min(f*(dark?4:9),7000),at);lp.frequency.exponentialRampToValueAtTime(f*(dark?1.1:1.8),at+(dark?.25:.5));
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(peak,at+.004);g.gain.exponentialRampToValueAtTime(peak*.28,at+.2);g.gain.exponentialRampToValueAtTime(.0001,end);
  o.connect(lp).connect(g).connect(dest);o.start(at);o.stop(end+.02);hold(end+.02,3)
 }
 // 대금: a soft tone that slides up into the note, with breath in it.
 function blow(at,f,len,amp,dest,mark){
  const end=at+len,o=ac.createOscillator(),g=ac.createGain(),n=ac.createBufferSource(),bp=ac.createBiquadFilter(),ng=ac.createGain(),fr=o.frequency,peak=.24*amp;
  const rise=Math.min(.14,len*.3),fall=Math.min(.3,len*.35),sus=Math.min(end,Math.max(at+.31,end-fall));
  o.setPeriodicWave(kit.flute);fr.setValueAtTime(f*.975,at);fr.exponentialRampToValueAtTime(f,at+.1);
  if(mark==='~')sway(fr,f,at+Math.min(.5,len*.35),end,.008,5.2);else if(mark==='\\'&&len>.4)bend(fr,f,at+len*.6,end-.05,.944);
  g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(peak,at+rise);g.gain.linearRampToValueAtTime(peak*.82,sus);g.gain.exponentialRampToValueAtTime(.0001,end+.05);
  n.buffer=kit.noise;n.loop=true;bp.type='bandpass';bp.frequency.value=f*2.1;bp.Q.value=1.6;
  ng.gain.setValueAtTime(0,at);ng.gain.linearRampToValueAtTime(peak*.5,at+.04);ng.gain.exponentialRampToValueAtTime(peak*.12,at+.3);ng.gain.setValueAtTime(peak*.12,sus);ng.gain.exponentialRampToValueAtTime(.0001,end+.05);
  o.connect(g).connect(dest);n.connect(bp).connect(ng).connect(dest);o.start(at);o.stop(end+.07);n.start(at,(at*.37)%.5);n.stop(end+.07);hold(end+.07,5)
 }
 // 피리: a nasal reed pushed up into the note (soft: the low drone, slow to come and go).
 function reed(at,f,len,amp,dest,mark,soft){
  const end=at+len+(soft?0:.06),o=ac.createOscillator(),lp=ac.createBiquadFilter(),g=ac.createGain(),fr=o.frequency,peak=(soft?.08:.16)*amp;
  const rise=soft?Math.min(1.5,len*.3):.035,fall=soft?Math.min(1.8,len*.35):Math.min(.12,len*.3),sus=Math.max(at+rise+.01,end-fall);
  o.setPeriodicWave(kit.reed);if(soft)fr.setValueAtTime(f,at);else{fr.setValueAtTime(f*.955,at);fr.exponentialRampToValueAtTime(f,at+.08)}
  if(mark==='~')sway(fr,f,at+Math.min(.35,len*.3),end,.012,5.8);else if(mark==='\\'&&len>.3)bend(fr,f,at+len*.55,end,.92);
  lp.type='lowpass';lp.Q.value=.9;lp.frequency.value=soft?Math.min(f*3,900):Math.min(f*5,3000);
  g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(peak,at+rise);g.gain.linearRampToValueAtTime(peak*.85,sus);g.gain.exponentialRampToValueAtTime(.0001,end+.02);
  o.connect(lp).connect(g).connect(dest);o.start(at);o.stop(end+.04);hold(end+.04,3)
 }
 // 장구 궁편 (쿵): low and open.
 function kung(at,amp,dest){
  const o=ac.createOscillator(),g=ac.createGain();o.type='sine';
  o.frequency.setValueAtTime(108,at);o.frequency.exponentialRampToValueAtTime(60,at+.22);
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(.34*amp,at+.004);g.gain.exponentialRampToValueAtTime(.0001,at+.42);
  o.connect(g).connect(dest);o.start(at);o.stop(at+.44);hold(at+.44,2)
 }
 // 장구 채편 (덕): the stick on the tight side.
 function tak(at,amp,dest){
  const n=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();
  n.buffer=kit.noise;f.type='bandpass';f.frequency.value=2500;f.Q.value=1.1;
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(.22*amp,at+.002);g.gain.exponentialRampToValueAtTime(.0001,at+.08);
  n.connect(f).connect(g).connect(dest);n.start(at,(at*.73)%.8,.09);hold(at+.09,3)
 }
 // 북: big, low and round, with a thud.
 function buk(at,amp,dest){
  const o=ac.createOscillator(),g=ac.createGain(),n=ac.createBufferSource(),f=ac.createBiquadFilter(),ng=ac.createGain(),p=.42*amp;
  o.type='sine';o.frequency.setValueAtTime(86,at);o.frequency.exponentialRampToValueAtTime(46,at+.3);
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(p,at+.005);g.gain.exponentialRampToValueAtTime(.0001,at+.6);
  n.buffer=kit.noise;f.type='lowpass';f.frequency.value=380;ng.gain.setValueAtTime(.0001,at);ng.gain.exponentialRampToValueAtTime(p*.7,at+.003);ng.gain.exponentialRampToValueAtTime(.0001,at+.15);
  o.connect(g).connect(dest);n.connect(f).connect(ng).connect(dest);o.start(at);o.stop(at+.62);n.start(at,.3,.16);hold(at+.62,5)
 }
 // 꽹과리, kept small beside the 난장 cue: a narrow ring of noise.
 function kkwae(at,amp,dest){
  const n=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();
  n.buffer=kit.noise;f.type='bandpass';f.frequency.value=3200;f.Q.value=6;
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(.25*amp,at+.002);g.gain.exponentialRampToValueAtTime(.0001,at+.16);
  n.connect(f).connect(g).connect(dest);n.start(at,.5,.17);hold(at+.17,3)
 }
 // Strokes ahead of the beat (기덕's 기, a grace) are left out when that moment has already gone.
 function strike(c,at,sub,amp,dest){
  if(c==='D'){kung(at,amp,dest);tak(at,amp*.8,dest)}
  else if(c==='K')kung(at,amp*.9,dest);
  else if(c==='d')tak(at,amp,dest);
  else if(c==='g'){const pre=at-Math.min(.07,sub*.35);if(pre>=ac.currentTime)tak(pre,amp*.45,dest);tak(at,amp,dest)}
  else if(c==='r')for(let i=0;i<4;i++)tak(at+i*sub/4,amp*(.3+.12*i),dest);
  else if(c==='B')buk(at,amp,dest);
  else if(c==='C'||c==='c')kkwae(at,amp*(c==='C'?1:.5),dest)
 }
 const instruments={kayagum:(at,f,l,a,d,m)=>pluck(at,f,l,a,d,m,false),low:(at,f,l,a,d,m)=>pluck(at,f/2,l,a,d,m,true),daegeum:blow,
  piri:(at,f,l,a,d,m)=>reed(at,f,l,a,d,m,false),drone:(at,f,l,a,d,m)=>reed(at,f,l,a,d,m,true)};
 function note(v,e,at){
  if(nodes>=CAP){counts.skipped=(counts.skipped||0)+1;return}
  const s=v.s,amp=s.mix[e.part]??1;
  if(e.stroke)strike(e.stroke,at,s.sub,amp,v.g);
  else{
   const f=s.tonic*2**((12*Math.floor(e.deg/5)+s.scale[(e.deg%5+5)%5])/12),len=e.len*s.sub;
   // A plucked note now and then starts from a quick grace a step above (시김새), never the same way each round.
   if(e.part==='kayagum'&&!e.mark&&e.len>=3&&at-.07>=ac.currentTime&&v.rng()<.25)pluck(at-.07,s.tonic*2**((12*Math.floor((e.deg+1)/5)+s.scale[((e.deg+1)%5+5)%5])/12),.12,amp*.5,v.g,'',false);
   instruments[e.part](at,f,len,amp,v.g,e.mark);
   notes.push([v.k,e.part,Math.round(f*(e.part==='low'?50:100))/100]);if(notes.length>120)notes.shift()
  }
  counts[v.k]=(counts[v.k]||0)+1
 }
 // Book the notes of one song from where it got to (or from now, after a stall) towards AHEAD seconds on, at most
 // STEP seconds of it a tick, so the booking is spread over the frames instead of coming in bursts.
 function fill(v,now){
  const s=v.s,span=s.L*s.sub,until=Math.min(now+AHEAD,Math.max(v.fill,now)+STEP,v.end??Infinity);
  if(v.fill>=until)return;
  // After a long stall the song picks up at the next round rather than racing through what it missed.
  if(now-v.t0>span*2){v.t0+=Math.floor((now-v.t0)/span)*span;v.i=0}
  prune(now);
  for(;;){
   const e=s.events[v.i],at=v.t0+e.at*s.sub;
   if(at>=until)break;
   if(at>=now)note(v,e,at);
   if(++v.i===s.events.length){v.i=0;v.t0+=span;v.loop++}
  }
  v.fill=until
 }
 const gainAt=(v,now)=>now>=v.b?v.to:now<=v.a?v.from:v.from+(v.to-v.from)*(now-v.a)/(v.b-v.a);
 // A voice's gain goes to `to` over len from wherever it is now, held there so nothing jumps (also in a recording
 // made ahead, the film's); a fade to 0 ends the voice.
 function fade(v,now,len,to=0){
  const lv=gainAt(v,now),p=v.g.gain;p.cancelAndHoldAtTime(now);p.linearRampToValueAtTime(to,now+len);
  Object.assign(v,{a:now,b:now+len,from:lv,to,end:to?null:now+len})
 }
 // A new song fades in over FADE while whatever played fades out over the same. Back to a song still fading out (a
 // window shut as soon as it opened), it turns up again from where it is rather than starting over beside itself.
 // Past three voices the oldest is let go in 50 ms, never cut off while it sounds.
 function start(k,now){
  const from=voices.filter(v=>v.end==null).map(v=>v.k);
  for(const v of voices)if(v.end==null)fade(v,now,FADE);
  let v=voices.find(o=>o.k===k&&o.end>now);
  if(v){voices.splice(voices.indexOf(v),1);fade(v,now,FADE,1)}
  else{
   const g=ac.createGain();g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(1,now+FADE);g.connect(bus);
   v={k,s:songs[k],g,t0:now+.06,i:0,loop:0,fill:now,end:null,rng:seed(7919+131*Object.keys(songs).indexOf(k)),a:now,b:now+FADE,from:0,to:1}
  }
  voices.push(v);
  for(const o of voices.slice(0,-3))if(o.end>now+.05)fade(o,now,.05);
  log.push({k:'fade',to:k,from,at:now,len:FADE});trim()
 }
 // The bus follows 음악 크기, gives way a little when the cues ringing leave too little room (as loud as they are
 // heard, at 효과음 크기), steps back under the 월향루 performance (until half a second after its last call) and is 0
 // when off.
 function mix(now,play){
  if(play&&now-ducked>.1){ducked=now;duck=Math.round(clamp((1-sfx.loud*sfx.volume()/100)/(PEAK*vol/100),.25,1)*20)/20}
  const goal=play?MASTER*vol/100*duck*(now-hushed<.5?.2:1):0;
  if(Math.abs(goal-aim)>1e-4){aim=goal;bus.gain.setTargetAtTime(goal,now,play?.12:.08)}
 }
 function hush(){if(ac)hushed=ac.currentTime}
 // Called every frame (play.js loop); nothing in it may stop the loop. A fault is counted, and the first written.
 function tick(){
  try{
   const k=api.scene();
   if(k!==track){log.push({k:'song',to:k,from:track||null,at:t});trim();track=k}
   // Before the first click (or held suspended): silent, nothing made. Off or at 0 with nothing left ringing: the same.
   if(!ac||ac.state!=='running'||!want()&&!voices.length)return;
   out();const now=ac.currentTime,play=want()&&!document.hidden;
   if(play&&!voices.some(v=>v.k===track&&v.end==null))start(track,now);
   if(!play)for(const v of voices)if(v.end==null)fade(v,now,.3);
   for(const v of voices)fill(v,now);
   voices=voices.filter(v=>{if(v.end==null||now<v.end+.05)return true;try{v.g.disconnect()}catch{}return false});
   mix(now,play)
  }catch(e){counts.errors=(counts.errors||0)+1;if(counts.errors===1)console.warn('bgm.tick',e)}
 }
 // The first click (or key) makes or wakes the context, and the tone colours with it; the next frame's tick fades the
 // song in. The menu calls it too when the music is turned on, inside that same click.
 function wake(){
  if(!want())return;
  try{ac=ac||new AudioContext();if(ac.state==='suspended')ac.resume().catch(()=>{});make()}catch{}
 }
 addEventListener('pointerdown',wake,true);addEventListener('keydown',wake,true);
 // A hidden tab fades out at once (no frames come to tick); shown again, the song fades back in.
 document.addEventListener('visibilitychange',()=>{
  if(!document.hidden||!bus||!ac)return;
  try{const now=ac.currentTime;for(const v of voices)if(v.end==null)fade(v,now,.3);aim=0;bus.gain.setTargetAtTime(0,now,.08)}catch{}
 });
 function volume(n){
  if(n===undefined)return vol;
  vol=clamp(Math.round(+n)||0,0,100);
  try{localStorage.setItem(KEY,String(vol))}catch{}
  return vol
 }
 function toggle(v){
  on=v===undefined?!on:!!v;
  try{localStorage.setItem(ON,on?'1':'0')}catch{}
  return on
 }
 const api={scene,tick,volume,toggle,wake,hush,songs,log,counts,notes,
  get CAP(){return CAP},set CAP(n){CAP=n},get on(){return on},get track(){return track},get aim(){return aim},
  get live(){if(ac)prune(ac.currentTime);return nodes},get most(){return most},
  get mix(){return voices.map(v=>({k:v.k,from:v.from,to:v.to,a:v.a,b:v.b,end:v.end}))}};
 return api
})();
