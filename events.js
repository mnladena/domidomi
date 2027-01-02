'use strict';
// Rare interruptions. A match plans one at most, or none, and it waits for a turn to
// begin. The turn is on hold while the cues, timed in seconds, play out.
const odds={event:.4,dream:.1};
let plan=null,happening=null,dreamt=false;
// How scared he is, how dark it gets, how close we look and how much the sky burns.
// murk is the power cut: at 1 there is next to no light left at all.
let fear=0,gloom=0,focus=0,blaze=0,murk=0;
// Bang Jali's head, eyes and upper body follow with some spring.
const gaze=springy(8.5,.62),nodding=springy(9,.6),glancing=springy(17,.8),jolt=springy(13,.34);
const skylights=scene.children.filter(o=>o.isLight&&!o.isPointLight).map(o=>[o,o.intensity,o.color.clone()]);
const fireLight=new T.Color(0xff8a3c);
const startle=power=>{jolt.v+=power*13};
// Everything that hangs or stands around the table shakes too.
function rattle(power){
  for(const [name,push] of [['board',1],['drum',1.6],['bulb',2],['lantern',.9],['coffee',1.4]])toys[name].v+=push*power*(Math.random()<.5?-1:1);
}

// Cats: when they land, pounce, let go and run.
const landing=[.62,.84],pounceAt=2.3,clashAt=2.54,apartAt=4.5,fleeAt=5.15;
// The visitor crouches, flies and lands three times over. Only the flight covers ground.
const HOP=.6,hopLands=[0,1,2].map(i=>HOP*(i+.86)),leaveAt=8.6,fall=1.5;
// Power cut: when the bulb drops out (under three times a second), dies, and when he lights the lantern.
const dropouts=[[.3,.4],[.75,.82],[.95,1.2],[1.7,1.8],[2.05,2.35]],diesAt=2.7,matchAt=9;
const thud=()=>{
  sfx.play('knock',.5,.5,.5);rattle(.18);shake=Math.max(shake,.012);
  burst(new T.Vector3(pocong.position.x,TABLE_Y+.02,-1.5),7,[0xb9a68c,0x8f7c66],{speed:.7,up:.7,size:.013,life:.7});
};
const events={
  cats:{length:8.3,cues:[
    [0,()=>sfx.play('yowl',.4,1.15,-.6)],
    ...landing.map((at,i)=>[at,()=>{sfx.play('knock',.35,1.5,i?.4:-.4);startle(.35);rattle(.25);shake=.014}]),
    [1,()=>sfx.play('yowl',.5,.85,-.5)],[1.5,()=>sfx.play('hiss',.45,1,.5)],[1.8,()=>sfx.play('yowl',.5,1.05,.5)],
    [clashAt,()=>{
      scatter();shake=.06;startle(1);quip('cats',true);sfx.play('deal',.7,.9);sfx.play('crash',.4,1.3);sfx.play('hiss',.4);
      burst(new T.Vector3(0,TABLE_Y+.35,-.3),16,furs,tuft);
    }],
    [3.05,()=>{sfx.play('yowl',.6,1.25);sfx.play('swing',.4,1.6);burst(cats[0].position,9,furs,tuft)}],
    [3.75,()=>{sfx.play('yowl',.5,.9);sfx.play('hiss',.4,1.2);burst(cats[1].position,9,furs,tuft)}],
    [apartAt,()=>{sfx.play('hiss',.5,.9);burst(new T.Vector3(0,TABLE_Y+.3,-.3),10,furs,tuft)}],
    [fleeAt,()=>sfx.play('yowl',.5,1.3,-.5)],
    [6.3,()=>{quip('replay',true);rantAt=now}]
  ],end(){startRound(redeal);say('RONDE DIULANG',2.2)}},
  pocong:{length:12.6,cues:[
    [0,()=>{happening.gloom=.8;sfx.music(null)}],
    ...hopLands.map(at=>[at,thud]),
    // A look, then a proper look.
    [.95,()=>{happening.eyes=1}],[1.5,()=>{happening.yaw=.95;happening.fear=1;startle(.8)}],
    // He sits there for a while before anything happens.
    [4.8,strayCard],
    // The visitor turns to him, and he pretends to be busy with his cards.
    [7,()=>{happening.yaw=-.16;happening.nod=.1;happening.fear=1.25}],[8.5,()=>{happening.yaw=.8;happening.nod=0;happening.fear=.8}],
    ...hopLands.map(at=>[leaveAt+at,thud]),
    [10.4,()=>{happening.gloom=happening.yaw=happening.eyes=0}],[11,()=>quip('silence',true)],[11.9,()=>happening.fear=0]
  ],end(){sfx.music('slow');nextStep()}},
  protest:{length:6.6,cues:[
    [0,()=>happening.focus=1],[.35,()=>quip('protest',true)],
    [3.6,()=>{quip('protest2',true);rantAt=now;startle(-.5)}],[6,()=>happening.focus=0]
  ],end:()=>nextStep()},
  meteor:{length:9.4,cues:[
    [0,()=>sfx.play('swing',.3,.4,-.4)],
    [fall,()=>{
      impact('255,176,96',.4);slam={at:now,x:0,z:-.3};sfx.play('boom',.9);rattle(.85);startle(1.3);happening.fear=1;
      burst(blast.position,26,[0xfff1b0,0xffa040,0xff6a24],{speed:2.6,up:3.6,size:.045,life:1.9,gravity:3});
    }],
    // Both watch it burn in silence, then the game goes on.
    [2.1,()=>{happening.yaw=.85;happening.fear=.6}],
    [6,()=>happening.yaw=happening.fear=0],[7.1,()=>quip(s.turn?'mine':'yours',true)]
  ],end:()=>nextStep()},
  blackout:{length:13,cues:[
    [0,()=>{toys.bulb.on=toys.lantern.on=1}],
    ...dropouts.map(([at],i)=>[at,()=>sfx.play('zap',.35+.05*i,.9+.1*(i%3),.4)]),
    [.5,()=>{happening.eyes=.8}],[.95,()=>{happening.yaw=.42;happening.nod=-.16;happening.fear=.25}],
    [diesAt,()=>{
      toys.bulb.on=toys.lantern.on=0;toys.bulb.v+=1.5;
      sfx.music(null);sfx.play('zap',.8,.6,.4);sfx.play('knock',.45,.55,.3);startle(.9);
      burst(bulb.localToWorld(new T.Vector3(0,-.1,0)),14,[0xfff3b0,0xffc14a],{speed:1.1,up:.5,size:.016,life:1,gravity:4});
      Object.assign(happening,{eyes:0,yaw:0,nod:0,fear:.7});
    }],
    // Nothing but his eyes, looking about.
    [3.5,()=>happening.eyes=-1],[4.1,()=>happening.eyes=1],[4.6,()=>{happening.eyes=0;quip('blackout',true)}],
    [6.4,()=>happening.eyes=-1],[6.9,()=>{happening.eyes=0;happening.fear=1;quip('blackout2',true)}],
    [matchAt-.25,()=>sfx.play('hiss',.4,1.7,-.5)],
    [matchAt,()=>{toys.lantern.on=1;happening.yaw=-.4;happening.fear=.1}],
    // The bulb sputters once and comes back, all by itself.
    [10.1,()=>{toys.bulb.on=1;sfx.play('zap',.4,1,.4);happening.yaw=.42;happening.nod=-.16}],[10.2,()=>toys.bulb.on=0],
    [10.6,()=>{toys.bulb.on=1;sfx.play('zap',.5,1.2,.4)}],[10.9,()=>{happening.yaw=happening.nod=happening.fear=0;quip('relight',true)}]
  ],end(){sfx.music('slow');nextStep()}},
  dream:{cues:[[2.6,()=>document.body.classList.add('dreaming')],[3.9,wakeUp]]}
};

function planEvent(){
  stopEvent();
  const kinds=['cats','pocong','protest','meteor','blackout'];
  plan=Math.random()<odds.event?{kind:kinds[Math.floor(Math.random()*kinds.length)],turns:4+Math.floor(Math.random()*12)}:null;
}
function stopEvent(){
  if(happening?.kind==='blackout')toys.bulb.on=toys.lantern.on=1;
  happening=null;
  for(const thing of [...cats,dust,pocong,meteor,bits,sweat])thing.visible=false;
  for(const bit of flying)bit.life=0;
  document.body.classList.remove('dreaming');
}
function startEvent(kind){
  happening={kind,at:now,next:0,yaw:0,nod:0,eyes:0,fear:0,gloom:0,focus:0};
  for(const spring of Object.values(shroudSprings))spring.reset();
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
// Where he looks when nothing special goes on: at the card being played, otherwise
// around the table every few seconds.
function idleLook(){
  if(mode!=='cards')return [0,0];
  const calm=1-stare,o=motion&&!motion.draw&&motion.o.m.position;
  if(o)return [calm*clamp(o.x*.32,-.36,.36),calm*.09];
  const beat=Math.floor(now/2.7),pick=n=>(Math.abs(Math.sin(beat*127.1+n)*43758.5)%1-.5)*2;
  return [calm*.17*pick(1)*(pick(2)>-.3),calm*.05*pick(3)];
}
function animateEvents(dt){
  const h=happening,t=h?now-h.at:0,ease=1-Math.exp(-6*dt);
  fear=mix(fear,h?h.fear:0,ease);gloom=mix(gloom,h?h.gloom:0,ease);focus=mix(focus,h?h.focus:0,ease);
  let burn=0;
  if(h?.kind==='cats')animateCats(h,t);
  if(h?.kind==='pocong')animatePocong(t,dt);
  if(h?.kind==='meteor')burn=animateMeteor(h,t);
  blaze=mix(blaze,burn,1-Math.exp(-14*dt));
  const before=murk;
  murk=mix(murk,h?.kind==='blackout'?animateBlackout(t):0,1-Math.exp(-(t>matchAt||!h?4:30)*dt));
  if(murk<.002)murk=0;
  if(before||murk)fadeUnlit();
  animateBits(dt);
  if(h?.kind==='protest'){
    // He pleads with a nod for every other word, then shakes his head at us.
    const talk=now<spokenUntil?1:0,cross=t>3.6?1:0;
    h.yaw=talk*(cross?.17*Math.sin(t*9):.09*Math.sin(t*2.6));h.nod=talk*(cross?.03:.09*Math.sin(t*6.5));
  }
  // The eyes get there first and the head follows.
  const [idleYaw,idleNod]=h?[h.yaw,h.nod]:asleep?[0,0]:idleLook(),yaw=gaze.follow(idleYaw,dt);
  const glance=clamp(glancing.follow((h?.eyes||0)+(idleYaw-yaw)*2.2+idleYaw*.6,dt),-1,1),kick=jolt.follow(0,dt),calm=mode==='cards'||mode==='talk';
  if(calm){
    head.rotation.y+=yaw+.007*fear*Math.sin(now*47);
    head.rotation.x+=nodding.follow(idleNod,dt)-.16*kick;head.rotation.z-=.13*yaw;
  }
  animateSleep(dt);
  // Fright pulls his head in and away from whatever is on that side.
  head.position.set(calm?-.07*fear*clamp(yaw*2,0,1):0,.778-(calm?.035*fear:0),.06-(calm?.05*fear:0));
  eyes.forEach((eye,i)=>{
    const d=i?1:-1;
    eye.children[2].position.x=-.017*d+.042*glance;eye.children[3].position.x=-.017*d-.009+.042*glance;
    eye.scale.y*=1+.4*Math.min(fear,1.2);
    brows[i].rotation.z-=d*.42*fear;brows[i].position.y+=.035*fear;
  });
  if(fear>.02&&calm)mouth.scale.x=1-.38*Math.min(fear,1);else mouth.scale.x=1;
  const drop=(now*.45)%1;
  sweat.visible=fear>.55&&h?.kind==='pocong';
  sweat.position.set(.335+.03*drop,.2-.34*drop*drop,.36);sweat.scale.setScalar(Math.min(1,drop*6,(1-drop)*6));
  for(const [l,full,tint] of skylights){
    l.intensity=full*(1-.62*gloom)*(1-.96*murk)*(1+.75*blaze);l.color.copy(tint).lerp(fireLight,.72*Math.min(blaze,1));
  }
  if(gloom>.002){
    const dim=1-gloom*(.8+.2*Math.sin(now*37)*Math.sin(now*11));
    for(const l of [light,bulbLight])l.intensity*=dim;
    for(const g of [bulbGlow,lanternGlow])g.material.opacity*=dim;
  }
}

// Cards and sky are painted without light, so they have to fade by hand.
const skyColor=scene.background.clone(),hazeColor=scene.fog.color.clone();
function fadeUnlit(){
  const left=1-.93*murk;
  scene.background.copy(skyColor).multiplyScalar(left);scene.fog.color.copy(hazeColor).multiplyScalar(left);
  backMaterial.color.setScalar(left);
  for(const {m} of pile3D)m.userData.front.material.color.setScalar(left);
  for(const wisp of steam.children)wisp.material.opacity*=left;
  if(happening?.kind!=='blackout')return;
  for(const {userData:{front,base}} of handModels){
    front.material.color.set(0xb5aeb1).multiplyScalar(left);base.material.color.set(0x544852).multiplyScalar(left);
  }
}
// Returns how dark it should be.
function animateBlackout(t){
  if(t>diesAt)return t<matchAt?1:0;
  const off=dropouts.some(([a,b])=>t>=a&&t<b);
  toys.bulb.on=toys.bulb.level=off?.04:1;
  return off?.3:0;
}
// His head sinks to one side, then rises and falls with each snore.
function animateSleep(dt){
  drowsy=mix(drowsy,asleep?1:0,1-Math.exp(-(asleep?1.6:12)*dt));
  const on=drowsy>.01&&mode==='cards',k=on?drowsy:0,cycle=asleep?clamp((now-snoreAt+BREATH)/BREATH):0;
  // In for the first part of the cycle, out for the rest.
  const air=cycle<.4?smooth(cycle/.4):1-smooth((cycle-.47)/.38),out=clamp((cycle-.45)/.4);
  snot.visible=asleep&&drowsy>.8&&cycle>.45;
  snot.scale.setScalar(.012+.085*Math.sin(PI*out*.62)*(out<1?1:1-smooth((cycle-.85)/.15)));
  const at=head.localToWorld(new T.Vector3(.3,.42,.1));
  snores.forEach((z,i)=>{
    const u=((now*.36+i/3)%1+1)%1;
    z.visible=asleep&&drowsy>.7;
    z.position.set(at.x+.1+.34*u+.05*Math.sin(u*9+i),at.y+.5*u,at.z+.1);
    z.scale.setScalar(.09+.15*u);z.material.rotation=.25*Math.sin(u*7+i);
    z.material.opacity=smooth(u*6)*(1-smooth((u-.7)/.3));
  });
  if(!k)return;
  head.rotation.x+=k*(-.02-.1*air);head.rotation.z+=k*(.3+.03*air);head.rotation.y+=k*.1;
  body.rotation.x-=.035*k*air;foe.position.y+=k*(.022*air-.03);
  mouth.scale.y=mix(mouth.scale.y,1.3+2.4*air,k);
  eyes.forEach((eye,i)=>{eye.scale.y=mix(eye.scale.y,.1,smooth(k*1.6));brows[i].position.y+=.022*k;brows[i].rotation.z-=(i?1:-1)*.3*k});
}

const furs=[0xdd7d2f,0x5b5a6b,0xf6e4c8,0xa04a18],tuft={speed:1.1,up:1.7,size:.024,life:1.7,gravity:1.5,flutter:.35};
const during=(t,a,b,c,d)=>smooth((t-a)/(b-a))*(1-smooth((t-c)/(d-c)));
// Both cats at a time while they roll over each other, chest to chest.
function brawlSpot(i,t,size){
  const u=t-clashAt,a=.5+5.4*u+1.3*Math.sin(u*4.3)+i*PI,r=.19*size,hop=Math.abs(Math.sin(u*4.9));
  const phi=i?Math.atan2(-Math.cos(a-PI),-Math.sin(a-PI)):a-PI/2;
  const x=.24*Math.sin(u*2.3)+r*Math.cos(a),y=TABLE_Y+(.33+.1*Math.abs(Math.sin(a)))*size+.2*hop+r*Math.sin(a),lift=.27*size,s=i?-1:1;
  // Turn about the middle of the body, not about the paws.
  return {x:x+s*lift*Math.sin(phi),y:y-lift*Math.cos(phi),z:-.3+.06*Math.sin(u*3.1)+(i?.05:-.05),pitch:phi};
}
function animateCats(h,t){
  const size=mix(.92,1.25,clamp((camera.aspect-.45)/.6)),spot=mix(.47,.72,clamp((camera.aspect-.45)/.6));
  cats.forEach((cat,i)=>{
    const side=i?1:-1,home=i?PI+.34:-.34,at=landing[i],p={wag:1};
    let x=side*spot,y=TABLE_Y,z=-.32,yaw=home,pitch=0,roll=0,squash=0;
    cat.visible=true;
    if(t<at){
      // In from the dark in one long leap.
      const k=clamp((t-at+.6)/.6);cat.visible=k>0;
      x=side*mix(3.2,spot,k);y=mix(.6,TABLE_Y,k)+.95*Math.sin(PI*k)*(1-.25*k);
      pitch=.8*Math.cos(PI*k)*(k<.5?1:.7);p.fly=1-smooth((k-.72)/.28);p.long=p.fly;p.flat=.4;
    }else if(t<clashAt){
      const since=t-at,settle=Math.exp(-5.5*since)*Math.cos(since*15);
      const rise=smooth((since-.22)/.35),aim=smooth((t-1.95)/.2)*(1-smooth((t-pounceAt)/.05)),leap=clamp((t-pounceAt)/(clashAt-pounceAt));
      // Backs up, tails like brushes, edging closer sideways.
      const step=rise*(1-aim);
      p.low=clamp(.95*settle)+aim;p.arch=1.1*rise*(1-aim)*(1-leap)+.05*Math.sin(t*6+i*2)*step;p.fluff=rise;p.flat=rise;
      p.gait=t*5.5+i*2;p.stride=.035*step;p.turn=.25*Math.sin(t*2.2+i);
      p.yowl=rise*Math.max(0,Math.sin(t*4.1+(i?2.6:.2)))*(1-aim)+aim*.5;p.nod=.16*Math.sin(t*3.3+i*2)*step-.1*aim;
      p.swat=i?0:during(t,1.38,1.45,1.5,1.62)+during(t,1.66,1.72,1.77,1.9);
      squash=.16*settle;x=side*(spot-.09*rise-.05*Math.sin(t*1.7+i)*step);
      yaw=home+aim*.09*Math.sin(t*38);roll=.05*Math.sin(t*5+i*3)*step;
      if(leap>0){
        const to=brawlSpot(i,clashAt,size),k=leap;
        p.fly=Math.sin(PI*k*.8);p.long=.8*p.fly;p.yowl=1;p.low=0;
        x=mix(x,to.x,k);y=mix(y,to.y,k)+.26*Math.sin(PI*k);z=mix(z,to.z,k);
        yaw=mix(home,i?PI:0,k);pitch=mix(0,turnTo(0,to.pitch),k*k);
      }
    }else if(t<fleeAt+(i?.22:0)){
      const end=brawlSpot(i,Math.min(t,apartAt),size),k=smooth((t-apartAt)/.34),land=t-apartAt-.34,wild=1-k;
      // The tangle of paws comes apart and both land facing each other.
      ({x,y,z,pitch}=end);
      yaw=mix(i?PI:0,home,k);x=mix(x,side*spot*(i?.9:.95),k);y=mix(y,TABLE_Y,k)+.3*Math.sin(PI*k);z=mix(z,-.32,k);pitch=mix(turnTo(0,pitch),0,k);
      roll=.35*Math.sin(t*9+i*2)*wild;
      p.brawl=wild;p.arch=.75*wild+(land>0?.9*smooth(land/.15):0);p.fluff=1;p.flat=1;p.wag=1+wild;
      p.yowl=wild?Math.max(0,Math.sin(t*13+i*2.4)):.9;p.nod=.5*wild*Math.sin(t*11+i);p.turn=.7*wild*Math.sin(t*8+i*3);
      if(land>0){const settle=Math.exp(-8*land);squash=.18*settle;p.low=.8*settle}
    }else{
      // One runs for it and the other goes after him, over the left edge and down.
      const u=t-fleeAt-(i?.22:0),from=side*spot*(i?.9:.95),go=Math.max(0,u-.12),run=Math.min(1,go*3)*.7+.3;
      x=from-4.1*go*run;p.gait=u*17;p.stride=.17*Math.min(1,u*5);
      const beat=Math.sin(p.gait);
      p.long=.75*beat;p.arch=-.35*beat+.15;p.fluff=.8;p.flat=.9;p.wag=.4;p.nod=-.1*beat;
      yaw=i?PI:mix(home,PI,smooth(u/.16));pitch=.13*Math.cos(p.gait);y=TABLE_Y+.05*Math.max(0,beat);
      const over=Math.max(0,-2.25-x);
      if(over){y+=.35*over-.75*over*over;pitch=-.5*Math.min(1,over);p.fly=Math.min(1,over*3)}
      z=-.32+.1*Math.min(1,u);cat.visible=x>-3.9;
    }
    cat.position.set(x,y,z);cat.rotation.set(roll,yaw,pitch);
    cat.scale.set(size*(1+squash*.5),size*(1-squash),size*(1+squash*.5));
    if(cat.visible)poseCat(cat,p,t+i*1.7);
  });
  // He follows whichever is loudest, then the chase out of the door.
  const look=t<landing[0]?-.5:t<1.35?.45*Math.sin((t-.6)*4):t<clashAt?.4*Math.sin(t*3.4):t<fleeAt?cats[0].position.x*.5:t<6.2?-.75*smooth((t-fleeAt)/.5):0;
  h.yaw=look;h.nod=t<6.2?.1:0;h.fear=t<6.2?(t>clashAt?.75:.45):0;
  dust.visible=t>clashAt-.02&&t<apartAt+.7;
  dust.position.set((cats[0].position.x+cats[1].position.x)/2,TABLE_Y,-.26);
  dust.children.forEach((o,i)=>{
    const age=(t-clashAt)*1.7+i/14,k=age%1,born=t-k/1.7,a=i*2.4+Math.floor(age)*1.9;
    o.position.set(Math.cos(a)*(.16+.62*k**.6),.07+.36*k*(.4+.6*Math.abs(Math.sin(a*1.7))),.14*Math.sin(a)+.16);
    o.scale.setScalar(.3+.62*k**.7);o.material.rotation=a+k;
    o.material.opacity=born>=clashAt-.05&&born<apartAt?(1-k)**.8*smooth(k*9):0;
  });
}
// The nearest angle that points the same way as b.
function turnTo(a,b){return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))}

const shroudSprings={squash:springy(20,.34),lean:springy(9.5,.24),bow:springy(6.5,.5),neck:springy(8,.2),turn:springy(3.6,.75),tilt:springy(4.2,.6)};
function animatePocong(t,dt){
  // Hops in from the right, sits still, and hops away again.
  const narrow=clamp((.94-camera.aspect)*2.18),seat=mix(1.02,.84,narrow),away=seat+2.4,z=-1.78;
  const leaving=t>leaveAt,u=leaving?t-leaveAt:t,n=Math.floor(u/HOP),part=u/HOP-n,moving=n<3;
  const flight=clamp((part-.3)/.56),air=moving&&part>.3&&part<.86,way=leaving?1:-1;
  const k=moving?(n+smooth(flight)*.35+flight*.65)/3:1;
  const q=shroudSprings,follow=(name,goal)=>q[name].follow(goal,dt);
  const lean=follow('lean',air?-way*.18:moving&&part<.3?way*.1:0);
  // Leaning in to put the card down, then a long look at him.
  const dealing=during(t,4.1,4.75,5.5,6.1),stare=during(t,2.9,3.1,4,4.2),aside=during(t,6.7,6.9,8.1,8.3);
  pocong.visible=t<leaveAt+HOP*3.2;
  pocong.position.set(leaving?mix(seat,away,k):mix(away,seat,k),.63+(air?.34*Math.sin(PI*flight):0),z);
  pocong.scale.setScalar(1-.14*narrow);
  pocong.rotation.set(0,-.3+(t>8.3?1.05*smooth((t-8.3)/.45):0),0);
  posePocong({squash:follow('squash',moving?(air?.09:-.1):0),lean:lean+.018*Math.sin(t*1.1),bow:follow('bow',.62*dealing)+.02*Math.sin(t*.8),
    neck:follow('neck',-lean*.9+.12*aside),turn:follow('turn',.34*stare-1.02*aside),tilt:follow('tilt',.2*stare-.28*aside),
    gape:.18+.6*during(t,3.3,3.8,3.9,4.2)+.8*during(t,7.2,7.6,7.8,8.1)});
  aura.material.opacity=.55*gloom;
}
function animateMeteor(h,t){
  meteor.visible=true;
  const k=clamp(t/fall),q=k**1.15,since=t-fall,after=clamp(since/5.6);
  meteorFrom.set(camera.aspect<1?-2.6:4.3,3.05,-4.2);
  comet.visible=since<0;
  if(since<0){
    comet.position.lerpVectors(meteorFrom,meteorTo,q);
    const flick=1+.09*Math.sin(now*53)+.06*Math.sin(now*31);
    tails.forEach((m,i)=>{
      m.rotation.z=Math.atan2(meteorTo.y-meteorFrom.y,meteorTo.x-meteorFrom.x);
      m.scale.set((i?1.7:2.9)*(.35+.65*Math.min(1,k*3)),(i?.3:.62)*flick,1);
    });
    halo.scale.setScalar(1.55*flick);heat.scale.setScalar(.62*flick);
    rock.rotation.set(now*7,now*9,0);shake=Math.max(shake,.012*q);
    burst(comet.position,1,[0xffd27a,0xff8a3c,0xffb050],{speed:.35,up:.25,size:.02,life:.8,gravity:1});
    // He hears it before he sees it.
    h.eyes=k>.35?(camera.aspect<1?-1:1)*(1-q)+.5*q:0;h.yaw=k>.5?.35:0;h.fear=.5*q;
    blast.visible=core.visible=false;
    return .7*q*flick;
  }
  if(t<2.1){h.eyes=0;h.yaw=0}
  const swell=1-Math.exp(-since*7),flare=.07*Math.sin(now*19)+.05*Math.sin(now*31);
  blast.visible=core.visible=after<1;
  blast.scale.setScalar((2.4+5.6*swell)*(1+flare));blast.material.opacity=(1-after)**1.4;
  core.scale.setScalar((1.2+2.6*Math.exp(-since*1.6))*(1+flare));core.material.opacity=(1-after)**2;
  if(since<4.5&&Math.random()<.16)burst(blast.position,1,[0xffc060,0xff7a30],{speed:.5,up:1.9,size:.03,life:1.8,gravity:.4,flutter:.3});
  return (1-after)**1.6*(1.15*Math.exp(-since*2.5)+.55*(1+flare*2));
}
