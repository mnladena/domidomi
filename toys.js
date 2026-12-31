'use strict';
// Things around the table react to a tap: on the title screen, during the small
// talk and between card moves. Each keeps a damped swing in `a`, so taps add up.
// Hang a fixture from a point above it, so it swings instead of spinning in place.
function hang(fixture,length){
  const pivot=new T.Group();
  for(const part of [...fixture.children]){pivot.add(part);part.position.y-=length}
  add(fixture,pivot,0,length,0);
  return pivot;
}
const litGlass=new T.Color(0xffed9e),litLantern=new T.Color(0xffab24),litFlame=new T.Color(0xfff6af);
const boardSwing=hang(board,1.41),drumSwing=hang(drum,1.63),bulbSwing=hang(bulb,1.29);
// o and y: what to hit and its centre. w and h: half its size, in its own units.
const toys={
  coffee:{o:coffee,y:.18,w:.25,h:.22,rate:15,push:2.1,sound:p=>{sfx.play('tap',.5,2.3,p);sfx.play('tap',.3,2.6,p,.12)}},
  lantern:{o:lantern,y:.37,w:.25,h:.42,rate:13,push:1,on:1,level:1,sound:p=>sfx.play('tap',.5,1.7,p)},
  bulb:{o:bulb,y:-.02,w:.3,h:.2,rate:4.2,push:1.8,on:1,level:1,sound:p=>sfx.play('tap',.5,2.1,p)},
  drum:{o:drum,y:0,w:.24,h:.47,rate:5,push:1.8,sound:p=>{sfx.play('knock',.75,1.2,p);sfx.play('knock',.6,1.36,p,.17)}},
  board:{o:board,y:0,w:.82,h:.32,rate:4.4,push:1,sound:p=>sfx.play('knock',.45,.72,p)},
  stock:{o:stock[7],y:0,w:.5,h:.4,rate:16,push:0,sound:p=>sfx.play('deal',.42,1.15,p)},
  jali:{o:head,y:.03,w:.44,h:.5,rate:11,push:1.6,sound:p=>sfx.play('punch',.22,1.7,p)}
};
for(const toy of Object.values(toys))Object.assign(toy,{a:0,v:0,at:-9});
function toyAt(x,y){
  if(page>=0||happening||mode==='title'&&leaving||!(seated()||mode==='cards'))return null;
  let found=null,best=1;
  for(const [name,{o,y:up,w,h}] of Object.entries(toys)){
    if(!o.visible)continue;
    const p=o.localToWorld(new T.Vector3(0,up,0)),q=projectPoint(p.x,p.y,p.z);
    const depth=-p.applyMatrix4(camera.matrixWorldInverse).z;
    const scale=o.getWorldScale(new T.Vector3()).x*innerHeight/(2*Math.tan(camera.fov*PI/360)*depth);
    // Small things on a phone still get a finger-sized target.
    const off=Math.max(Math.abs(x-q.x)/Math.max(22,w*scale),Math.abs(y-q.y)/Math.max(22,h*scale));
    if(off<best){best=off;found=name}
  }
  return found;
}
let pokes=0,lastPoke=-9;
// Keep touching Bang Jali during a match and, after six to nine touches, he turns
// the table over. The touch before that earns a warning. Six quiet seconds calm him.
let fed=0,fedAt=-9,patience=6;
function provoke(){
  if(!fed||now-fedAt>6){fed=0;patience=6+Math.floor(Math.random()*4)}
  fedAt=now;
  if(fed===patience-1){
    // Leave time to read the warning, and let a card in the air land first.
    if(!motion&&now-rantAt>.8)rage('“GUE BILANG JANGAN COLEK!”');
    return true;
  }
  if(++fed<patience-1)return false;
  rant('final');return true;
}
function poke(x,y){
  const name=toyAt(x,y);
  if(!name)return;
  // Tapping the pile is the natural way to draw when no card fits.
  if(name==='stock'&&$('actions').firstChild)return $('actions').firstChild.click();
  const toy=toys[name],pan=x/innerWidth-.5;
  toy.at=now;toy.v+=toy.push*toy.rate*.12*(x<projectPoint(...toy.o.getWorldPosition(new T.Vector3()).toArray()).x?1:-1);
  toy.sound(pan);
  if('on' in toy)toy.on=1-toy.on;
  if(mode==='talk')return;
  if(name==='jali'&&mode==='cards'&&s.phase==='play'&&provoke())return;
  // Now and then he snaps, and always at the third poke in a row.
  pokes=now-lastPoke<4?pokes+1:1;lastPoke=now;
  if(now-rantAt>3&&(pokes>=3||Math.random()<.25)){pokes=0;rant('mad')}
  else quip(toy.on===0?'dark':toy.on?'lit':name);
}
function animateToys(dt){
  // Everything is back in place before the table can turn over.
  const still=mode==='rage'||tossTime>=0||scattered;
  for(const toy of Object.values(toys)){
    if(still){toy.a=toy.v=0;toy.at=-9;continue}
    // Short steps keep the stiffest swing stable on slow devices.
    for(let left=dt;left>0;left-=1/120){
      const h=Math.min(left,1/120);
      toy.v-=(toy.rate**2*toy.a+toy.rate*.22*toy.v)*h;toy.a+=toy.v*h;
    }
    toy.a=clamp(toy.a,-.5,.5);
    if('on' in toy)toy.level=mix(toy.level,toy.on,1-Math.exp(-16*dt));
  }
  const {coffee:c,lantern:l,bulb:b,stock:pile}=toys;
  boardSwing.rotation.z=toys.board.a+.007*Math.sin(now*1.1);
  drumSwing.rotation.z=toys.drum.a+.013*Math.sin(now*1.4+1);
  bulbSwing.rotation.z=b.a+.016*Math.sin(now*1.7+2);
  bulbLight.intensity=2.55*b.level;
  bulbGlow.material.opacity=b.level;
  bulbGlass.material.color.set(0x5d5548).lerp(litGlass,b.level);
  light.intensity*=l.level;
  lanternGlow.material.opacity=l.level;
  lanternGlass.material.color.set(0x4a2f25).lerp(litLantern,l.level);
  lanternFlame.material.color.set(0x5c4634).lerp(litFlame,l.level);
  if(!fight)head.rotation.z+=toys.jali.a;
  steam.visible=tossTime<0&&!scattered;
  const burst=Math.exp(-1.6*(now-c.at));
  steam.children.forEach((wisp,i)=>{
    wisp.material.map.offset.y=-(now*(.17+.06*i))%1;
    wisp.material.opacity=(i?.5:.75)*(1+.9*burst);
    wisp.scale.x=1+.35*burst+.08*Math.sin(now*1.3+i*2);
  });
  if(tossTime>=0||scattered)return;
  for(const [toy,prop] of [[c,coffee],[l,lantern]]){
    prop.rotation.z=toy.a;prop.position.y=.23*Math.abs(toy.a);
  }
  // The pile springs open like a squeeze box and drops shut.
  const hop=Math.sin(PI*clamp((now-pile.at)/.26));
  stock.forEach((card,i)=>card.position.y=.008+i*(.011+.012*hop));
}