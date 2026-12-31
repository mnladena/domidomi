'use strict';
// Rare interruptions. A match plans one at most, or none, and it waits for a turn to
// begin. The turn is on hold while the cues, timed in seconds, play out.
const odds={event:.4,dream:.1};
let plan=null,happening=null,dreamt=false;
// Eased: how far Bang Jali turns away, how scared he is, how dark it gets, how close we look.
let lookAway=0,fear=0,gloom=0,focus=0;

function makeCat(fur,mark){
  const g=group(scene);
  ball(g,fur,0,.25,0,.25,.125,.115);ball(g,fur,.17,.27,0,.12,.13,.11);
  ball(g,fur,.31,.39,0,.115,.105,.11);ball(g,0xf3e3cc,.4,.36,0,.045,.036,.05);
  for(const d of [-1,1]){
    cyl(g,mark,.29,.5,d*.065,.004,.045,.09,4);
    ball(g,lit(0xe9f06a),.39,.415,d*.05,.02,.026,.02);
    for(const x of [-.16,.17])rod(g,x<0?mark:fur,[x,.2,d*.06],[x+.03,0,d*.07],.034,.026,6);
  }
  for(const x of [-.12,0,.12])ball(g,mark,x,.285,0,.028,.1,.118);
  rod(g,fur,[-.22,.28,0],[-.38,.44,0],.035,.03,6);rod(g,mark,[-.38,.44,0],[-.36,.62,0],.032,.018,6);
  batch(g);g.scale.setScalar(1.25);g.visible=false;return g;
}
const cats=[makeCat(0xd9772b,0x9c4517),makeCat(0x4b4a58,0x262431)];
const dustMap=radial('206,184,164',.85);
const dust=group(scene,0,TABLE_Y+.2,-.12);dust.visible=false;
for(let i=0;i<9;i++)glow(dust,0,0,0,.6,dustMap).material.blending=T.NormalBlending;
const skylights=scene.children.filter(o=>o.isLight&&!o.isPointLight).map(o=>[o,o.intensity]);

// Wrapped in a white shroud, tied at the head, neck, waist and feet.
const pocong=group(scene);pocong.visible=false;
{
  const cloth=0xe8e2d4,tie=0xa99f8a;
  cyl(pocong,cloth,0,.52,0,.29,.17,1.04,12);ball(pocong,cloth,0,1.03,0,.29,.17,.24);
  ball(pocong,cloth,0,1.33,0,.235,.27,.23);
  cyl(pocong,cloth,0,1.64,0,.13,.05,.13,9);cyl(pocong,tie,0,1.58,0,.062,.062,.035,9);
  cyl(pocong,tie,0,1.12,0,.215,.225,.04,12);cyl(pocong,tie,0,.6,0,.275,.268,.04,12);
  cyl(pocong,tie,0,.1,0,.19,.185,.04,12);cyl(pocong,cloth,0,.02,0,.15,.23,.08,12);
  ball(pocong,0x6d6558,0,1.33,.1,.165,.2,.145);
  for(const d of [-1,1]){
    ball(pocong,0x120c12,d*.066,1.37,.215,.046,.056,.03);
    ball(pocong,lit(0xfff6df),d*.066,1.37,.243,.011);
  }
  ball(pocong,0x120c12,0,1.235,.225,.036,.05,.022);
  batch(pocong);
}

const meteor=group(scene);meteor.visible=false;
// It streaks past in front of the trees and lands far behind them, at the same spot
// as seen from the seat. A narrow screen only shows it coming from the left.
const meteorFrom=new T.Vector3(),meteorTo=new T.Vector3(1.52,1.88,-4.2),fall=1.5;
const fireMap=radial('255,150,60',.9);
const flames=Array.from({length:9},(_,i)=>glow(meteor,0,0,0,1.3-.12*i,fireMap));
const rock=ball(meteor,lit(0xfff3cf),0,0,0,.075);
const blast=glow(meteor,2.25,1.35,-7.4,1,fireMap);
for(const part of [...flames,rock,blast])part.material.fog=false;

const hopTimes=[.42,.84,1.26],leaveAt=8.6;
const events={
  cats:{length:5.8,cues:[
    [0,()=>sfx.play('yowl',.5,1,-.6)],[.3,()=>sfx.play('yowl',.5,.8,.6)],
    [.85,()=>{scatter();shake=.06;quip('cats',true);sfx.play('deal',.7,.9);sfx.play('crash',.4,1.3);sfx.play('hiss',.4)}],
    [1.4,()=>{sfx.play('yowl',.6,1.25);sfx.play('swing',.4,1.6)}],[2.1,()=>{sfx.play('yowl',.5,.9);sfx.play('hiss',.4,1.2)}],
    [3.7,()=>{quip('replay',true);rantAt=now}]
  ],end(){startRound(redeal);say('RONDE DIULANG',2.2)}},
  pocong:{length:12.2,cues:[
    [0,()=>{happening.gloom=.8;sfx.music(null)}],
    ...hopTimes.map(at=>[at,()=>sfx.play('knock',.5,.5,.5)]),
    [1.7,()=>{happening.yaw=.95;happening.fear=1}],
    // He sits there for a while before anything happens.
    [4.8,strayCard],
    ...hopTimes.map(at=>[leaveAt+at,()=>sfx.play('knock',.4,.5,.6)]),
    [10,()=>{happening.gloom=happening.yaw=0}],[10.6,()=>quip('silence',true)],[11.4,()=>happening.fear=0]
  ],end(){sfx.music('slow');nextStep()}},
  protest:{length:6.6,cues:[
    [0,()=>happening.focus=1],[.35,()=>quip('protest',true)],
    [3.6,()=>{quip('protest2',true);rantAt=now}],[6,()=>happening.focus=0]
  ],end:()=>nextStep()},
  meteor:{length:9.4,cues:[
    [0,()=>sfx.play('swing',.3,.4,-.4)],
    [fall,()=>{impact('255,176,96',.4);slam={at:now,x:0,z:-.3};sfx.play('boom',.9)}],
    // Both watch it burn in silence, then the game goes on.
    [2.1,()=>{happening.yaw=.85;happening.fear=.6}],
    [6,()=>happening.yaw=happening.fear=0],[7.1,()=>quip(s.turn?'mine':'yours',true)]
  ],end:()=>nextStep()},
  dream:{cues:[[2.6,()=>document.body.classList.add('dreaming')],[3.9,wakeUp]]}
};

function planEvent(){
  stopEvent();
  const kinds=['cats','pocong','protest','meteor'];
  plan=Math.random()<odds.event?{kind:kinds[Math.floor(Math.random()*kinds.length)],turns:4+Math.floor(Math.random()*12)}:null;
}
function stopEvent(){
  happening=null;
  for(const thing of [...cats,dust,pocong,meteor])thing.visible=false;
  document.body.classList.remove('dreaming');
}
function startEvent(kind){
  happening={kind,at:now,next:0,yaw:0,fear:0,gloom:0,focus:0};
  const {length,end}=events[kind];
  if(length)waitFor(length,()=>{stopEvent();end()});
}
// Called as a turn begins. True when something else comes first.
function interrupt(){
  if(!plan||!s.ends||--plan.turns>0)return false;
  const {kind}=plan;
  if(kind==='pocong'&&!s.reserve.some(t=>s.ends.some(v=>t.includes(v))))return false;
  plan=null;startEvent(kind);return true;
}
function runCues(){
  const {cues}=events[happening.kind],mine=happening;
  while(happening===mine&&mine.next<cues.length&&now-mine.at>=cues[mine.next][0])cues[mine.next++][1]();
}
// The visitor plays a card that fits. It comes off the pile, so none is added.
function strayCard(){
  const {tile,end}=stray(s),placed=end?s.chain.at(-1):s.chain[0],from=group(scene);
  from.position.copy(pocong.position).add(new T.Vector3(-.3,.75,.45));from.scale.setScalar(.4);
  takeCard(placed,end===0,from,false,undefined,placed[0]!==tile[0]);
  motion.ghost=true;motion.hold=1.6;from.removeFromParent();
  renderCards();say('???  ['+tile.join(' | ')+']',2.6);
}
// The title was only a daydream: nothing has been dealt yet.
function dreaming(){
  dreamt=!dreamt&&Math.random()<odds.dream;
  return dreamt;
}
function wakeUp(){
  reset();impact('255,255,255',.85);
  startTalk(['Woi! Bengong aje lu. Kartunye aja belom gue bagi!','Lah... tadi kan gue juara, Bang.','Juara dari Hongkong! Mimpi aje lu. Sini, gue bagi kartunye!']);
  arrangeBacks(0);rantAt=now;sfx.play('knock',.9,.7);
}
function animateEvents(dt){
  const h=happening,t=h?now-h.at:0,ease=1-Math.exp(-6*dt);
  lookAway=mix(lookAway,h?h.yaw:0,ease);fear=mix(fear,h?h.fear:0,ease);
  gloom=mix(gloom,h?h.gloom:0,ease);focus=mix(focus,h?h.focus:0,ease);
  head.rotation.y+=lookAway;
  eyes.forEach((eye,i)=>{
    const d=i?1:-1;
    eye.scale.y*=1+.4*fear;
    brows[i].rotation.z-=d*.42*fear;brows[i].position.y+=.035*fear;
  });
  for(const [l,full] of skylights)l.intensity=full*(1-.62*gloom);
  if(gloom>.002){
    const dim=1-gloom*(.8+.2*Math.sin(now*37)*Math.sin(now*11));
    for(const l of [light,bulbLight])l.intensity*=dim;
    for(const g of [bulbGlow,lanternGlow])g.material.opacity*=dim;
  }
  if(!h)return;
  if(h.kind==='cats')animateCats(t);
  if(h.kind==='pocong'){
    // Hops in from the right, sits still, and hops away again.
    const narrow=clamp((.94-camera.aspect)*2.18),seat=mix(1.02,.84,narrow),away=seat+2.1;
    const k=clamp(t/1.26)-clamp((t-leaveAt)/1.26),hop=Math.abs(Math.sin(k*PI*3));
    pocong.visible=t<leaveAt+1.4;
    pocong.position.set(mix(away,seat,k),.63+.22*hop,-1.78);
    pocong.scale.setScalar(1-.14*narrow);
    pocong.rotation.set(.04*Math.sin(now*.9),-.3,.05*Math.sin(now*.7));
  }
  if(h.kind==='meteor'){
    meteor.visible=true;
    const k=t/fall,after=clamp((t-fall)/5.6);
    meteorFrom.set(camera.aspect<1?-2.6:5.4,3.05,-4.2);
    rock.visible=k<1;rock.position.lerpVectors(meteorFrom,meteorTo,k);
    flames.forEach((flame,i)=>{
      flame.visible=k<1;
      flame.position.lerpVectors(meteorFrom,meteorTo,Math.max(0,k-.028*i));
      flame.material.opacity=1-i*.09;
    });
    blast.visible=k>=1&&after<1;
    blast.scale.setScalar(3+5*smooth((t-fall)/.35)+.25*Math.sin(now*19));
    blast.material.opacity=(1-after)**1.4;
  }
}
function animateCats(t){
  cats.forEach((cat,i)=>{
    const side=i?1:-1;
    cat.visible=true;
    if(t<.85){
      const k=t/.85;
      cat.position.set(side*mix(3.3,.25,k),mix(.75,TABLE_Y,k)+.75*Math.sin(PI*k),-.35);
      cat.rotation.set(0,i?PI:0,.6*Math.cos(PI*k));
    }else if(t<2.8){
      const a=t*15+i*PI;
      cat.position.set(.34*Math.cos(a),TABLE_Y+.05+.24*Math.abs(Math.sin(a*.7)),-.35+.14*Math.sin(a));
      cat.rotation.set(0,-a,1.1*Math.sin(t*23+i*2));
    }else{
      // One chases the other off the left side of the table.
      const k=clamp((t-2.8-i*.24)/.95),x=-3.7*k;
      cat.visible=k<1;
      cat.position.set(x,(x<-2.3?mix(TABLE_Y,.2,(-x-2.3)/1.4):TABLE_Y)+.3*Math.abs(Math.sin(k*PI*3)),-.35+.2*k);
      cat.rotation.set(0,PI,.3*Math.cos(k*PI*6));
    }
  });
  const puff=smooth((t-.75)/.15)*(1-smooth((t-2.6)/.7));
  dust.visible=puff>.01;
  dust.children.forEach((o,i)=>{
    const a=i*2.4+t*(5+i%3);
    o.position.set(.55*Math.cos(a),.17*Math.sin(a*1.7),.12*Math.sin(a));
    o.scale.setScalar(.62+.2*Math.sin(t*17+i*2));o.material.opacity=.8*puff;
  });
}