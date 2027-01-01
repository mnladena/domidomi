'use strict';
// Solved so the thumb and finger pads touch opposite faces of a card.
// One hand cradles the whole fan: fingers spread behind it, thumb in front.
const fanPose=[[0.727,-0.044,0.942,0.046,-0.192],[.6,.3,.1,.05],[.74,.4,.2,0],[.8,.45,.2,-.08],[1.05,.7,.3,-.15]];
// The player sees the palm side: only the thumb shows, pressed over the lower edge.
const ownFanPose=[[.727,.45,.6,0,-.05],[.38,.34,.12,.05],[.45,.4,.2,0],[.55,.45,.2,-.08],[.8,.6,.3,-.15]];
const restPose=[[.3,.05,.2,.2,.2],[.3,.4,.2,.07],[.32,.45,.22,0],[.36,.5,.24,-.06],[.42,.55,.26,-.13]];
const playPose=[[.596,.338,.724,.064,-.1],[.966,.693,.237,.082],[1.005,.753,.353,.25],[1.165,.7,.257,.135],[1.235,.708,.26,.138]];
const openPose=[[.25,.1,.45,.05,-.1],[.55,.35,.15,.1],[.6,.38,.15,.03],[.7,.42,.15,-.04],[.8,.45,.18,-.12]];
const handScale=5.2;
// When Bang Jali's palm hits the table, in seconds after he loses his temper.
const slaps=[.26,.6];
// Express a posed hand in the frame used to place it: y leaves the card on the
// thumb side (or the back of a resting hand), z runs along the wrist to the owner.
function gripFrame(hand,pose,kind){
  hand.root.position.set(0,0,0);hand.root.quaternion.identity();hand.root.scale.setScalar(1);
  setHandPose(hand,pose);
  hand.root.parent.updateMatrixWorld(true);
  const at=(bone,depth=0)=>hand.bones[bone].localToWorld(new T.Vector3(0,-depth,0));
  const thumb=at(4,.0097),index=at(9,.0065),middle=at(14,.0069),y=new T.Vector3();
  let origin;
  if(kind==='play'){
    const mid=index.lerp(middle,.4);
    y.copy(thumb).sub(mid).normalize();origin=mid.lerp(thumb,.5);
  }else if(kind==='fan'){
    // The stack lies on the finger pads; its front face meets the thumb.
    y.crossVectors(at(19,.0069).sub(index),at(12,.0085).sub(middle)).normalize();
    if(y.dot(thumb.clone().sub(middle))<0)y.negate();
    origin=thumb.addScaledVector(y,-.003);
  }else{
    y.set(0,1,0).transformDirection(hand.bones[0].matrixWorld);origin=at(11);
  }
  const z=at(0).sub(origin).projectOnPlane(y).normalize();
  const x=new T.Vector3().crossVectors(y,z);
  const quat=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z)).invert();
  return {pose,quat,pos:origin.applyQuaternion(quat).multiplyScalar(-handScale)};
}
function makeGrip(skin,watch=false,hold=fanPose){
  const root=new T.Group(),hand=makeHand(root,skin,hold);
  const fan=gripFrame(hand,hold,'fan'),play=gripFrame(hand,playPose,'play'),rest=gripFrame(hand,restPose,'rest');
  hand.root.scale.setScalar(handScale);
  if(watch){
    const strap=group(hand.bones[0],0,0,.012);
    cyl(strap,0x2a2331,0,0,0,.0315,.0315,.013,20).rotation.x=PI/2;
    strap.children[0].scale.z=.78;
    cyl(strap,brass,0,.0245,0,.0135,.0135,.005,18);
    cyl(strap,0x152532,0,.0275,0,.0112,.0112,.002,18);
    rod(strap,0xf9e8cd,[0,.029,0],[0,.029,-.0075],.0009);
    rod(strap,0xf9e8cd,[0,.029,0],[.005,.029,.002],.0009);
    batch(strap);
  }
  scene.add(root);root.visible=false;
  return {root,hand,fan,play,rest};
}
// Blend between two of the frames above. open: how far a pinch has let go.
function shapeGrip(g,a,b=a,k=0,open=0){
  g.hand.root.position.copy(a.pos).lerp(b.pos,k);
  g.hand.root.quaternion.copy(a.quat).slerp(b.quat,k);
  const pose=a.pose.map((v,i)=>v.map((x,j)=>mix(x,b.pose[i][j],k)));
  setHandPose(g.hand,pose,openPose,open);
}
const ownSkin=0xc77a4f;
const grip=makeGrip(ownSkin,true),rivalGrip=makeGrip(skinTone),support=makeGrip(ownSkin,false,ownFanPose),rivalLeft=makeGrip(skinTone);
const sleeve=cyl(scene,0x8b402d,0,0,0,.112,.137,1);
const leftSleeve=cyl(scene,0x8b402d,0,0,0,.112,.137,1);
const handShadow=shadow(scene,0,1.054,0,1,1);
function wrist(g){
  g.root.updateMatrixWorld(true);
  return g.hand.bones[0].localToWorld(new T.Vector3(0,0,.022));
}
// The arm joints are in torso space. Clearance is measured in world space
// so breathing, turning and leaning cannot lower a wrist through the wood.
const jointWorld=new T.Vector3(),gripBounds=new T.Box3();
function aboveWood(joint,radius){
  const e=body.matrixWorld.elements;
  jointWorld.copy(joint).applyMatrix4(body.matrixWorld);
  const lift=TABLE_Y+radius-jointWorld.y;
  if(lift>0)joint.y+=lift/e[5];
}
function clearGrip(g,card){
  g.root.updateMatrixWorld(true);
  gripBounds.setFromObject(g.root,true);
  const lift=TABLE_Y+.018-gripBounds.min.y;
  if(lift>0){
    g.root.position.y+=lift;
    // A held card stays in the pinch, but a released card falls independently.
    if(card)card.position.y+=lift;
  }
}
// Build the wrist frame from the actual face and edge of the card.
function placeGrip(g,p,n,tangent,size,mirror,yaw){
  const z=tangent.clone().projectOnPlane(n).normalize();
  const x=new T.Vector3().crossVectors(n,z);
  g.root.visible=true;g.root.position.copy(p);
  g.root.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,n,z));
  g.root.rotateY(yaw);
  g.root.scale.set(mirror*size,size,size);
}
function cardInWorld(model){
  model.updateWorldMatrix(true,false);
  return {pos:model.getWorldPosition(new T.Vector3()),size:model.scale.x,quat:model.getWorldQuaternion(new T.Quaternion())};
}
// The left hand carries the fan at its middle, near the bottom edge.
function holdFan(g,cards,mine){
  if(mine)cards=cards.slice(0,FAN);
  const a=cardInWorld(cards[(cards.length-1)>>1]),b=cardInWorld(cards[cards.length>>1]);
  const size=a.size,quat=a.quat.slerp(b.quat,.5),pos=a.pos.lerp(b.pos,.5);
  // A card raised by the pointer must not drag the hand up with it.
  if(mine)pos.copy(camera.localToWorld(rack.userData.center.clone()));
  const n=new T.Vector3(0,1,0).applyQuaternion(quat);
  const down=new T.Vector3(1,0,0).applyQuaternion(quat);
  if(mine){
    pos.addScaledVector(down,size*.3).addScaledVector(n,size*.05);
    placeGrip(g,pos,n,down,size*2.4,-1,-.3);
    return shapeGrip(g,g.fan);
  }
  // Bang Jali grips the side of the fan, so no card runs through his palm. The
  // wider and thicker the fan, the further out his hand and the wider his thumb.
  const few=Math.max(0,7-cards.length),side=new T.Vector3(1,0,0).transformDirection(body.matrixWorld);
  pos.addScaledVector(down,size*(cards.length>4?.34:.2)).addScaledVector(side,size*(1.09-.103*few)).addScaledVector(n,size*(.018+.014*few));
  placeGrip(g,pos,n,down,size*1.9,-1,-.95);
  const [[flex,...thumb],...fingers]=g.fan.pose;
  shapeGrip(g,{...g.fan,pose:[[flex+.073*few,...thumb],...fingers]});
  clearGrip(g);
}
// The free right hand waits on the wood beside the cards.
function restHand(g,mine){
  const up=new T.Vector3(0,1,0),sway=.012*Math.sin(now*1.7);
  if(mine){
    const p=aboveTable(innerWidth*restSpot().x,innerHeight*restSpot().y,TABLE_Y+.1);
    placeGrip(g,p,up,new T.Vector3(-.12,0,1),restSpot().size,1,sway);
  }else{
    // Draw the hand back when the chain reaches the table in front of it.
    const row=Math.min(...pile3D.filter(o=>Math.abs(o.x+.56)<.33+o.size/2).map(o=>o.z-o.size*(o.vertical?.5:.25)));
    g.restZ=mix(g.restZ??-.95,Math.min(-.95,row-.25),.12);
    placeGrip(g,new T.Vector3(-.5,TABLE_Y+.1,g.restZ),up,new T.Vector3(-1,0,-.75),.72,1,sway);
  }
  shapeGrip(g,g.rest);clearGrip(g);
  if(mine)return;
  // Raised and brought down once for every slap on the table, clear of his cards.
  const raise=Math.max(...slaps.map(at=>Math.sin(PI*clamp((now-rantAt-at+.24)/.25))));
  g.root.position.y+=.24*raise;g.root.position.x-=.17*raise;
}
function restSpot(){
  return camera.aspect<1?{x:.84,y:.73,size:.46}:{x:.84,y:.76,size:.74};
}
function playerArm(g,limb,d){
  limb.visible=true;
  const start=wrist(g);
  const elbow=camera.localToWorld(new T.Vector3(.44*d,-.55,-.46));
  linkLimb(limb,start,elbow);
  limb.scale.x=limb.scale.z=g.root.scale.y*1.33;
}
function rivalArm(g,arm){
  const end=wrist(g),d=arm.d;
  // Run the forearm on from the hand, then ease it towards the shoulder.
  const along=end.clone().sub(g.hand.bones[0].getWorldPosition(new T.Vector3())).normalize();
  const endpoint=body.worldToLocal(end.clone());
  along.transformDirection(body.matrixWorld.clone().invert());
  const shoulder=new T.Vector3(d*.445,.082,0);
  aboveWood(shoulder,.184);
  const back=shoulder.clone().add(new T.Vector3(d*.2,-.12,.06)).sub(endpoint);
  const length=clamp(back.length()*.72,.24,.42);
  const elbow=endpoint.clone().addScaledVector(along.multiplyScalar(.45).add(back.normalize()).normalize(),length);
  elbow.x=d*Math.max(d*elbow.x,.36);elbow.z=Math.max(elbow.z,.1);
  aboveWood(elbow,.15);aboveWood(endpoint,.1);
  arm.hand.visible=false;
  linkArm(arm,shoulder,elbow,endpoint);
}
function showHands(){
  grip.root.visible=rivalGrip.root.visible=rivalLeft.root.visible=support.root.visible=false;
  sleeve.visible=leftSleeve.visible=handShadow.visible=false;
  arms.forEach(a=>a.hand.visible=true);
  const flipping=mode==='rage'&&rack.visible;
  if(mode!=='cards'&&!seated()&&!flipping&&!(mode==='end'&&!fight))return;
  camera.updateMatrixWorld();body.updateWorldMatrix(true,true);
  if(flipping){
    // The match can break off with cards still in the player's hand.
    if(handModels.length){holdFan(support,handModels,true);playerArm(support,leftSleeve,-1)}
    return;
  }
  const moving=!!drag||!!motion&&!motion.ghost;
  const mine=!!drag||!!motion?.mine;
  const joining=motion?.draw&&motion.o.held?motion.o.m:null;
  const cards=handModels.filter((m,i)=>m!==joining&&(!drag?.moved||i!==drag.ti));
  const rivals=backs.children.filter(m=>m.visible&&m!==joining);
  if(cards.length&&!seated()){holdFan(support,cards,true);playerArm(support,leftSleeve,-1)}
  if(rivals.length){holdFan(rivalLeft,rivals,false);rivalArm(rivalLeft,arms[1])}
  if(mode==='cards'){restHand(grip,true);playerArm(grip,sleeve,1)}
  if(rivals.length){restHand(rivalGrip,false);rivalArm(rivalGrip,arms[0])}
  if(!moving)return;
  const hand=mine?grip:rivalGrip,side=mine?1:-1;
  if(!mine&&!rivals.length)restHand(hand,false);
  const from={p:hand.root.position.clone(),q:hand.root.quaternion.clone(),size:hand.root.scale.y};
  const active=drag?handModels[drag.ti]:motion.o.m;
  const {pos,size,quat}=cardInWorld(active);
  const retreat=!drag&&!motion.o.held;
  const back=retreat?smooth((motion.age-motion.hold-.05)/(motion.back-.05)):0;
  const reach=drag?smooth((now-drag.began)/.13):motion.swipe?1:smooth(motion.age/pluck(motion));
  const open=Math.max(1-reach,retreat?smooth((motion.age-motion.hold)/.11):0);
  if(retreat){pos.copy(motion.release);quat.copy(motion.releaseQ)}
  // A drawn card starts face down, so its back takes the place of its face.
  const n=new T.Vector3(0,!drag&&motion.draw?-1:1,0).applyQuaternion(quat);
  // Pull an upright card out by its side, then carry it by the edge nearest the owner.
  const tangent=new T.Vector3(side*Math.abs(n.z),0,side*Math.max(.1,n.y)).projectOnPlane(n).normalize();
  const local=tangent.clone().applyQuaternion(quat.clone().invert());
  const edge=Math.min(.5/Math.max(.01,Math.abs(local.x)),.25/Math.max(.01,Math.abs(local.z)));
  const p=pos.addScaledVector(tangent,size*(edge-.052));
  p.y+=Math.sin(PI*back)*.19;
  const scale=mine?size*1.62:Math.max(.74,size*1.45);
  const sweep=drag?clamp(drag.vx,-1,1):Math.sin(PI*clamp(motion.age/motion.hold));
  const yaw=(mine?.52:.34)*Math.max(0,n.y)+.04*Math.sin(now*2.3)+.16*sweep+.12*open;
  // Reach over the card: fingers on top, thumb under the near edge.
  placeGrip(hand,p,n.negate(),tangent,scale,1,-yaw);
  const k=reach*(1-back),{play,rest}=hand;
  // Restate the resting hand in the pinch frame, so one short turn joins the two.
  const q=from.q.clone().multiply(rest.quat).multiply(play.quat.clone().invert());
  from.p.addScaledVector(rest.pos.clone().applyQuaternion(from.q),from.size)
    .addScaledVector(play.pos.clone().applyQuaternion(q),-from.size);
  shapeGrip(hand,{...play,pose:rest.pose},play,k,open*k);
  hand.root.position.lerpVectors(from.p,p,k);
  hand.root.quaternion.slerpQuaternions(q,hand.root.quaternion.clone(),k);
  hand.root.scale.setScalar(mix(from.size,scale,k));
  clearGrip(hand,!drag&&motion.o.held&&reach===1?active:null);
  if(mine)playerArm(hand,sleeve,1);
  else rivalArm(hand,arms[0]);
  const w=wrist(hand);
  handShadow.visible=w.z<1.1&&Math.abs(w.x)<1.9;
  handShadow.position.set(w.x,1.054,w.z);
  handShadow.scale.set(scale*1.7,scale*1.8,1);
  handShadow.material.opacity=clamp(.76-(w.y-1.05),0,.6);
}
