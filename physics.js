'use strict';
const C=Lib.CANNON, physics=new C.World({gravity:new C.Vec3(0,-12,0)});
const TABLE_Y=1.05;
physics.defaultContactMaterial.friction=.27;
physics.defaultContactMaterial.restitution=.16;
physics.solver.iterations=12;
const slab=new C.Body({type:C.Body.KINEMATIC,shape:new C.Box(new C.Vec3(2.4,.095,1.35))});
physics.addBody(slab);
const ground=new C.Body({shape:new C.Plane()});
ground.quaternion.setFromEuler(-PI/2,0,0);physics.addBody(ground);
const pile3D=[];
let tossTime=-1, scattered=false, physicsDebt=0, looseProps=[];
let motion=null;
// Where and when a card last slammed down; the others jump with the table.
let slam={at:-9,x:0,z:0};
function clearTable(){
  motion=null;
  pile3D.splice(0).forEach(o=>{
    physics.removeBody(o.b);freeTile(o.m);o.sh.removeFromParent();o.sh.material.dispose();
  });
}
function resetTable(){
  clearTable();tossTime=-1;scattered=false;physicsDebt=0;
  looseProps.forEach(({b,m,pos,quat})=>{
    physics.removeBody(b);m.position.copy(pos);m.quaternion.copy(quat);
    m.children[0].visible=true;
  });
  looseProps=[];stock.forEach(card=>card.userData.front.visible=false);
  slab.position.set(0,.955,0);slab.quaternion.set(0,0,0,1);slab.velocity.setZero();slab.angularVelocity.setZero();
  slab.aabbNeedsUpdate=true;table.position.set(0,1.05,0);table.rotation.set(0,0,0);
}
// Rest the matched half on its neighbour, with the far edge sloping back
// down towards the wood. Keep corner pieces level to bridge the two rows.
function restOn(o,previous,dir){
  const half=o.b.shapes[0].halfExtents.y;
  const span=o.size*(o.vertical?.5:1);
  const base=TABLE_Y+.0015;
  let rise=0;
  if(previous){
    const inner=o.x-dir*span/2;
    const overlap=o.overlap*o.size;
    for(const distance of [0,overlap]){
      const x=inner+dir*distance;
      const height=previous.restY+previous.b.shapes[0].halfExtents.y+
        previous.slope*(x-previous.x)+.0009;
      rise=Math.max(rise,(height-base)/(1-distance/span));
    }
  }
  const tilt=o.corner?0:Math.min(rise/span,.12);
  o.slope=-dir*tilt;
  o.restY=base+half+rise-tilt*span/2;
  o.restQ=new C.Quaternion();
  o.restQ.setFromEuler(0,o.yaw,Math.atan(o.slope),'ZXY');
}
// Grow outwards from the opening double. Each turn card bridges two lanes.
function layoutTiles(){
  if(!pile3D.length)return;
  const pivot=pile3D.findIndex(o=>o.first), center=pile3D[pivot];
  const limit=camera.aspect<.9?1.68:2.58;
  Object.assign(center,{u:0,v:0,vertical:center.double,corner:false,direction:1});
  for(const side of [-1,1]){
    let edge=side*(center.double?.25:.5),lane=0,dir=side;
    for(let i=pivot+side;pile3D[i];i+=side){
      const o=pile3D[i];
      const previous=pile3D[i-side];
      o.overlap=o.deep?.435:.125;
      if(o.double||previous.vertical)o.overlap=o.deep?.19:.095;
      o.corner=!o.double&&dir*edge+1-o.overlap>limit;
      if(o.corner)o.overlap=Math.min(.12,o.overlap);
      o.vertical=o.double||o.corner;
      const span=o.vertical?.5:1;
      o.u=edge+dir*(span/2-o.overlap);
      o.v=lane+(o.corner?side*.515:0);
      if(o.corner){lane+=side*1.03;dir*=-1}
      else edge+=dir*(span-o.overlap);
      o.direction=side*dir;
    }
  }
  const bounds=axis=>pile3D.map(o=>o[axis]);
  const L=Math.min(...bounds('u')),R=Math.max(...bounds('u'));
  const F=Math.min(...bounds('v')),B=Math.max(...bounds('v'));
  const size=Math.min(.54,2.56/(R-L+1),3.14*camera.aspect/(R-L+1.24),1.51/(B-F+1));
  for(const o of pile3D){
    o.x=(o.u-(L+R)/2)*size;o.z=(o.v-(F+B)/2)*size-.365;
    o.yaw=(o.vertical?-PI/2:o.direction===1?0:PI)+o.skew;
    o.size=size;
    if(!o.held)o.m.scale.setScalar(size);
    const shape=o.b.shapes[0];
    shape.halfExtents.set(size*.5,Math.max(.005,size*cardThickness/2),size*.25);
    shape.updateConvexPolyhedronRepresentation();shape.updateBoundingSphereRadius();
    o.b.updateBoundingRadius();o.b.updateMassProperties();o.b.aabbNeedsUpdate=true;
  }
  restOn(center,null,1);
  for(const side of [-1,1]){
    for(let i=pivot+side;pile3D[i];i+=side){
      const o=pile3D[i];
      restOn(o,pile3D[i-side],side*o.direction*(o.corner?-1:1));
    }
  }
}
function takeCard(t,left,source,mine,swipe,reversed){
  const b=new C.Body({mass:.012,linearDamping:.12,angularDamping:.83,
    shape:new C.Box(new C.Vec3(.24,.006,.12))});
  const m=domino(t);scene.add(m);
  const o={m,b,held:true,first:pile3D.length===0,double:t[0]===t[1],skew:(rand()-.5)*.063,
    deep:swipe?.stack??(!mine&&pile3D.length>=3),
    age:0,sh:shadow(scene,0,1.053,0,1,1)};
  if(left)pile3D.unshift(o);else pile3D.push(o);
  layoutTiles();
  source.updateWorldMatrix(true,false);
  const start=source.getWorldPosition(new T.Vector3());
  const q=source.getWorldQuaternion(new T.Quaternion());
  if(reversed)q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),PI));
  const hold=swipe?.32:mine?.68:.78;
  motion={o,mine,swipe,start,q,initial:source.scale.x,hold,back:.5,age:0};
  carry(0);
  return hold;
}
// Bring the top card of the pile into a hand. Bang Jali tucks it in on the side
// of his free hand; the order of his face-down cards never shows.
function takeStock(mine){
  const m=mine?handModels.at(-1):backs.children[0],top=stock[s.reserve.length];
  const {pos:start,quat:q}=cardInWorld(top);
  const slot={pos:m.position.clone(),quat:m.quaternion.clone(),size:m.scale.x};
  motion={o:{m,held:true},draw:true,mine,start,q,slot,initial:top.scale.x,hold:mine?.46:.56,back:.34,age:0};
  return motion.hold+motion.back;
}
// Runs after the fans are laid out, because the card heads for its place in one.
function poseDraw(){
  if(!motion?.draw||!motion.o.m.parent)return;
  const {o:{m},mine,start,q,slot,initial,hold,age}=motion;
  if(!mine){m.position.copy(slot.pos);m.quaternion.copy(slot.quat);m.scale.setScalar(slot.size)}
  const {pos,quat,size}=cardInWorld(m),t=smooth((age-pluck(motion))/(hold-pluck(motion)));
  pos.lerpVectors(start,pos,t).y+=Math.sin(PI*t)*.12;
  quat.copy(q.clone().slerp(quat,t));
  motion.release=pos;motion.releaseQ=quat;
  m.position.copy(m.parent.worldToLocal(pos.clone()));
  m.quaternion.copy(m.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(quat));
  m.scale.setScalar(mix(initial,size,t));
}
// Time for the free hand to reach the fan before the card leaves it.
function pluck(move){return move.swipe?0:move.draw?.2:move.mine?.24:.34}
function carry(dt){
  const move=motion;move.age+=dt;
  const {o,start,q,hold,age,mine,swipe}=move;
  if(!o.held){
    if(age>hold+move.back)motion=null;
    return;
  }
  if(move.draw){
    o.held=age<hold;
    return;
  }
  const t=smooth((age-pluck(move))/(hold-pluck(move)));
  const side=mine?1:-1;
  const vx=swipe?swipe.vx*.54:0;
  const vz=-side*.56+(swipe?swipe.vy*.43:0);
  const release=new T.Vector3(o.x-vx*.14,o.restY+.23,o.z-vz*.14);
  const tilt=new T.Quaternion().setFromEuler(new T.Euler(side*.054,o.yaw-vx*.1,.024,'YXZ'));
  const m=o.m;
  m.position.lerpVectors(start,release,t);
  m.position.y+=Math.sin(PI*t)*(swipe?.066:mine?.11:.2);
  m.quaternion.slerpQuaternions(q,tilt,t);
  m.scale.setScalar(mix(move.initial,o.size,t));
  if(age<hold)return;
  o.held=false;
  const b=o.b;
  b.position.copy(release);b.quaternion.copy(tilt);
  b.velocity.set(vx,-3.1,vz);b.angularVelocity.set(-side*.38,vx*.63,-.13);
  physics.addBody(b);
  move.release=release;
  move.releaseQ=tilt;
  b.addEventListener('collide',({body,contact})=>{
    if(tossTime>=0)return;
    if(o.contact){
      // Coming down again after the hop.
      if(!o.settled&&o.age>.14){o.settled=true;sfx.play('tap',.2,1.5+rand()*.2,b.position.x*.28)}
      return;
    }
    o.contact=o.hop=true;
    slam={at:now,x:b.position.x,z:b.position.z};
    const strength=clamp(Math.abs(contact.getImpactVelocityAlongNormal())/2,.3,1);
    sfx.drop(b.position.x,strength,o.deep||body!==slab);
    shake=.015*strength;
  });
}
function overturn(){
  tossTime=0;breakLoose(1);
}
// Everything on the table and in both hands goes flying while the table stays put.
function scatter(){
  scattered=true;
  const spill=(hand,y,z)=>hand.forEach((t,i)=>{
    const size=.42,m=domino(t);m.scale.setScalar(size);scene.add(m);
    const b=new C.Body({mass:.012,linearDamping:.12,angularDamping:.4,shape:new C.Box(new C.Vec3(size*.5,.006,size*.25))});
    b.position.set((i-(hand.length-1)/2)*.22,y+i*.02,z);physics.addBody(b);
    pile3D.push({m,b,size,sh:shadow(scene,0,1.053,0,1,1)});
  });
  spill(s.p[0].hand,1.4,.75);spill(s.p[JALI].hand,1.45,-1.05);
  handModels.splice(0).forEach(freeTile);$('hand').replaceChildren();arrangeBacks(0);
  breakLoose(.62);
}
function breakLoose(power){
  // Loose cards of the pile turn over, so give them their faces.
  stock.forEach((card,i)=>{
    const {front}=card.userData;
    if(front.visible=i<s.reserve.length)front.material.map=faceMap(s.reserve[i]);
  });
  pile3D.forEach(({b,sh})=>{
    b.type=C.Body.DYNAMIC;b.updateMassProperties();
    sh.visible=false;b.wakeUp();
    b.velocity.set((Math.random()*5-2.5)*power,(3+Math.random()*3)*power,(Math.random()*4-1)*power);
    b.angularVelocity.set(4+Math.random()*13,Math.random()*10-5,Math.random()*12-6);
  });
  for(const m of props.children){
    if(!m.isGroup||!m.visible)continue;
    const r=m.userData.reserve?.012:.18;
    if(!m.userData.reserve)m.children[0].visible=false;
    const b=new C.Body({mass:r*2,shape:new C.Box(m.userData.reserve?new C.Vec3(.22,.006,.11):new C.Vec3(r,r,r))});
    b.position.copy(m.getWorldPosition(new T.Vector3()));b.position.y+=r;b.quaternion.copy(m.quaternion);
    b.velocity.set((Math.sign(b.position.x)*2+rand())*power,(3+rand()*2)*power,rand()*2*power);
    b.angularVelocity.set(4,2,5);physics.addBody(b);
    looseProps.push({b,m,r,pos:m.position.clone(),quat:m.quaternion.clone()});
  }
}
// Drive the slab via its velocity so contacts transfer momentum to dynamic bodies.
function stepTable(dt){
  if(tossTime>=0){
    if(tossTime<1.03&&tossTime+dt>=1.03)sfx.play('crash',.98,1,.53);
    tossTime+=dt;
    const a=clamp(tossTime/1.12),angle=PI*smooth(a*1.24);
    const x=4.86*smooth(a),y=.955+1.52*Math.sin(PI*a)-.84*a,z=.86*Math.sin(PI*a);
    slab.velocity.set((x-slab.position.x)/dt,(y-slab.position.y)/dt,(z-slab.position.z)/dt);
    slab.angularVelocity.set((angle-2*Math.atan2(slab.quaternion.x,slab.quaternion.w))/dt,0,0);
  }
  if(motion)carry(dt);
  // Keep gravity, contact, friction and the initial slide free. A damped horizontal
  // spring aligns played cards with the chain once the table absorbs the landing.
  if(tossTime<0&&!scattered)for(const o of pile3D){
    if(o.held)continue;
    o.age+=dt;
    if(o.hop){
      // Spring back off the wood with a slight twist. The slam can carry the card
      // under the edge of its neighbour within one step, so lift it clear first.
      o.hop=false;
      o.b.position.y=Math.max(o.b.position.y,o.restY+.004);
      o.b.velocity.y=.98;o.b.angularVelocity.set((rand()-.5)*3,(rand()-.5)*2,(rand()-.5)*4);
    }
    if(o.age<.27)continue;
    const b=o.b,dx=o.x-b.position.x,dz=o.z-b.position.z;
    const corrective=(dist,v)=>clamp(290*dist-30*v,-38,38)*dt;
    b.velocity.x+=corrective(dx,b.velocity.x);
    b.velocity.z+=corrective(dz,b.velocity.z);
    b.quaternion.slerp(o.restQ,1-Math.exp(-18*dt),b.quaternion);
    b.angularVelocity.scale(.82,b.angularVelocity);
    // Once landed, the card supports the next throw. Keep its height and
    // angle relative to the piece underneath, including after a resize.
    if(o.age>.42){
      if(b.type!==C.Body.KINEMATIC){
        b.type=C.Body.KINEMATIC;b.updateMassProperties();
      }
      const k=1-Math.exp(-20*dt);
      b.position.x+=dx*k;b.position.z+=dz*k;
      b.position.y=mix(b.position.y,o.restY,k);
      b.velocity.setZero();b.angularVelocity.setZero();
    }
    b.aabbNeedsUpdate=true;
  }
  physics.step(dt);
}
function tickPhysics(dt){
  if(tossTime>3)return;
  physicsDebt+=dt;
  while(physicsDebt>=1/120){stepTable(1/120);physicsDebt-=1/120}
  table.quaternion.copy(slab.quaternion);
  table.position.set(0,.095,0).applyQuaternion(table.quaternion).add(slab.position);
  for(const o of pile3D){
    if(!o.held){o.m.position.copy(o.b.position);o.m.quaternion.copy(o.b.quaternion)}
    if(o.b.type===C.Body.KINEMATIC&&tossTime<0){
      const far=Math.hypot(o.x-slam.x,o.z-slam.z);
      o.m.position.y+=.034*Math.sin(PI*clamp((now-slam.at-far*.03)/.15))/(1+2.5*far);
    }
    o.sh.position.set(o.m.position.x+.014,1.052,o.m.position.z+.021);
    o.sh.scale.set(o.size*(o.vertical?.85:1.42),o.size*(o.vertical?1.42:.85),1);
    o.sh.material.opacity=clamp(1.2-(o.m.position.y-1.05));
  }
  for(const {m,b,r} of looseProps){
    m.position.copy(b.position).sub(props.position);m.position.y-=r;m.quaternion.copy(b.quaternion);
  }
}
