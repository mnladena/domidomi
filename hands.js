'use strict';
// Local origin is the pinch point. +Z points along the wrist towards the owner.
function makeGrip(own,watch=false){
  const root=group(scene),palm=group(root),thumb=group(root),fingers=group(root),digits=[];
  const skin=own?0xbf7147:skinTone, nail=own?0xf7b283:0xfcc095;
  ball(palm,skin,.119,-.013,.334,.234,.123,.285);
  ball(palm,skin,.041,.012,.354,.154,.122,.214);
  rod(palm,skin,[.109,-.025,.389],[.173,-.036,.665],.187,.15);
  // Four curled fingers under the stock, thumb above it.
  for(let i=0;i<4;i++){
    const k=i/3,x=.004+i*.088,h=-.061-.038*k,z=[-.011,.012,.056,.122][i];
    const r=.052-k*.012;
    const tip=[x,h,z],joint=[x+.014,h-.018,z+.105],knuckle=[x+.014,-.021,.316+k*.052];
    const finger=group(fingers);
    digits.push(finger);
    rod(finger,skin,tip,joint,r*.95,r);
    ball(finger,skin,...tip,r*.95,r*.94,r*1.08);
    ball(finger,nail,x,h-r*.84,z+.019,r*.64,.009,r*.81);
    ball(finger,skin,...joint,r*1.01);
    rod(finger,skin,joint,knuckle,r,r+.007);
    ball(finger,skin,...knuckle,r+.007);
    batch(finger);
    finger.position.set(...knuckle);
    finger.children[0].position.sub(finger.position);
  }
  ball(thumb,skin,.006,.074,.008,.064,.061,.093).rotation.y=.26;
  rod(thumb,skin,[.006,.074,.007],[.047,.092,.146],.064,.073);
  ball(thumb,skin,.047,.092,.146,.074);
  rod(thumb,skin,[.047,.092,.146],[.032,.037,.327],.073,.094);
  ball(thumb,nail,.002,.129,-.014,.044,.012,.061).rotation.y=.26;
  if(own){
    for(const [z,len,col] of [[.534,.125,0x2a2331],[.599,.021,brass],[.713,.23,0x853821]]){
      rod(palm,col,[.15,-.036,z-len/2],[.18,-.036,z+len/2],.162,.174,14);
    }
    if(watch){
      cyl(palm,brass,.144,.134,.54,.09,.09,.026);
      cyl(palm,0x152532,.144,.15,.54,.074,.074,.012);
      rod(palm,0xf9e8cd,[.146,.16,.54],[.115,.16,.498],.006);
      rod(palm,0xf9e8cd,[.146,.16,.54],[.17,.16,.534],.006);
    }
  }
  [palm,thumb].forEach(batch);
  root.visible=false;
  return {root,thumb,digits};
}
const grip=makeGrip(true,true),rivalGrip=makeGrip(false),support=makeGrip(true),rivalLeft=makeGrip(false);
const sleeve=cyl(scene,0x8b402d,0,0,0,.112,.137,1);
const leftSleeve=cyl(scene,0x8b402d,0,0,0,.112,.137,1);
const handShadow=shadow(scene,0,1.054,0,1,1);
function wrist(g){return g.root.localToWorld(new T.Vector3(.16,-.04,.586))}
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
  g.root.updateWorldMatrix(true,true);
  gripBounds.setFromObject(g.root,true);
  const lift=TABLE_Y+.018-gripBounds.min.y;
  if(lift>0){
    g.root.position.y+=lift;
    // A held card stays in the pinch, but a released card falls independently.
    if(card)card.position.y+=lift;
  }
}
// Build the wrist frame from the actual face and edge of the card.
function pinch(g,p,n,tangent,size,mirror,yaw,open){
  const z=tangent.clone().projectOnPlane(n).normalize();
  const x=new T.Vector3().crossVectors(n,z);
  g.root.visible=true;g.root.position.copy(p);
  g.root.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,n,z));
  g.root.rotateY(yaw);
  g.root.scale.set(mirror*size,size,size);
  g.thumb.rotation.x=.23*open;
  g.thumb.position.y=.078*open-.003;
  g.thumb.rotation.z=-.13*open;
  g.digits.forEach((digit,i)=>{
    const flex=smooth(open*(1.35-i*.105));
    digit.rotation.x=-flex*(.32+.055*i);
    digit.rotation.y=(1.5-i)*flex*.13;
    digit.rotation.z=.09*flex;
  });
}
function cardInWorld(model){
  model.updateWorldMatrix(true,false);
  return {pos:model.getWorldPosition(new T.Vector3()),size:model.scale.x,quat:model.getWorldQuaternion(new T.Quaternion())};
}
function holdFan(g,card,d,mine){
  const {pos,size,quat}=cardInWorld(card);
  const side=mine?d:-d;
  const shift=.01*Math.sin(now*2.4+d);
  const offset=new T.Vector3(mine?.205+shift:.103,-.001,-side*(mine?.221:.094));
  pos.add(offset.multiplyScalar(size).applyQuaternion(quat));
  const n=new T.Vector3(0,1,0).applyQuaternion(quat);
  const down=new T.Vector3(1,0,0).applyQuaternion(quat);
  const yaw=mine?.91:1.32+Math.abs(card.rotation.z+PI/2);
  pinch(g,pos,n,down,size*(mine?1.46:1.81),side,side*(yaw+shift),0);
  if(!mine)clearGrip(g);
}
function playerArm(g,limb,d){
  limb.visible=true;
  const start=wrist(g);
  const elbow=camera.localToWorld(new T.Vector3(.44*d,-.55,-.46));
  linkLimb(limb,start,elbow);
  limb.scale.x=limb.scale.z=g.root.scale.y*1.57;
}
function rivalArm(g,arm){
  const endpoint=body.worldToLocal(wrist(g)),d=arm.d;
  const elbow=new T.Vector3(d*.56+endpoint.x*.18,-.13+.16*(endpoint.y+.12),Math.max(.24,endpoint.z*.51));
  const shoulder=new T.Vector3(d*.445,.082,0);
  aboveWood(shoulder,.184);aboveWood(elbow,.185);aboveWood(endpoint,.156);
  arm.hand.visible=false;
  linkLimb(arm.upper,shoulder,elbow);
  linkLimb(arm.lower,elbow,endpoint);
}
function showHands(){
  grip.root.visible=rivalGrip.root.visible=rivalLeft.root.visible=support.root.visible=false;
  sleeve.visible=leftSleeve.visible=handShadow.visible=false;
  arms.forEach(a=>a.hand.visible=true);
  if(mode!=='cards'&&!(mode==='end'&&!fight))return;
  camera.updateMatrixWorld();body.updateWorldMatrix(true,true);
  const moving=!!drag||!!motion;
  const mine=!!drag||!!motion?.mine;
  const cards=handModels.filter((_,i)=>!drag?.moved||i!==drag.ti);
  const rivals=backs.children.filter(m=>m.visible);
  if(cards.length){
    holdFan(support,cards[0],-1,true);playerArm(support,leftSleeve,-1);
    if(cards.length>1&&!(moving&&mine)){
      holdFan(grip,cards.at(-1),1,true);playerArm(grip,sleeve,1);
    }
  }
  if(rivals.length){
    holdFan(rivalLeft,rivals.at(-1),1,false);rivalArm(rivalLeft,arms[1]);
    if(!moving||mine){
      holdFan(rivalGrip,rivals[0],-1,false);rivalArm(rivalGrip,arms[0]);
    }
  }
  if(!moving)return;
  const hand=mine?grip:rivalGrip,side=mine?1:-1;
  const active=drag?handModels[drag.ti]:motion.o.m;
  const {pos,size,quat}=cardInWorld(active);
  const retreat=!drag&&!motion.o.held;
  const back=retreat?smooth((motion.age-motion.hold)/.38):0;
  const reach=drag?smooth((now-drag.began)/.105):motion.swipe?1:smooth(motion.age/.16);
  const open=Math.max(1-reach,retreat?smooth((motion.age-motion.hold)/.11):0);
  if(retreat){pos.copy(motion.release);quat.copy(motion.releaseQ)}
  const n=new T.Vector3(0,1,0).applyQuaternion(quat);
  // Project toward the owner so the pinch follows the closest edge as the card turns.
  const tangent=new T.Vector3(0,-Math.max(0,n.z*side),side*Math.max(.1,n.y)).projectOnPlane(n).normalize();
  const local=tangent.clone().applyQuaternion(quat.clone().invert());
  const edge=Math.min(.5/Math.max(.01,Math.abs(local.x)),.25/Math.max(.01,Math.abs(local.z)));
  const p=pos.addScaledVector(tangent,size*(edge-.052));
  p.y+=Math.sin(PI*back)*.19;
  const scale=mine?size*1.32:Math.max(.67,size*1.29);
  const sweep=drag?clamp(drag.vx,-1,1):Math.sin(PI*clamp(motion.age/motion.hold));
  const yaw=.34+.06*Math.sin(now*2.3)+.24*sweep+.26*open;
  pinch(hand,p,n,tangent,scale,1,yaw,open);
  const blend=1-reach*(1-back);
  if(blend){
    const fan=mine?cards:rivals;
    if(fan.length){
      const target=hand.root.quaternion.clone();
      holdFan(hand,mine?fan.at(-1):fan[0],side,mine);
      hand.root.position.lerp(p,1-blend);
      hand.root.quaternion.slerp(target,1-blend);
      hand.root.scale.setScalar(mix(scale,hand.root.scale.y,blend));
      hand.digits.forEach((digit,i)=>digit.rotation.x=-open*(1-blend)*(.42+.054*i));
      hand.thumb.position.y+=.095*open*(1-blend);
    }else{
      const rest=mine?camera.localToWorld(new T.Vector3(.35,-.49,-.6)):arms[0].hand.getWorldPosition(new T.Vector3());
      hand.root.position.lerp(rest,blend);
    }
  }
  clearGrip(hand,!drag&&motion.o.held&&reach===1?active:null);
  if(mine)playerArm(hand,sleeve,1);
  else rivalArm(hand,arms[0]);
  const w=wrist(hand);
  handShadow.visible=w.z<1.1&&Math.abs(w.x)<1.9;
  handShadow.position.set(w.x,1.054,w.z);
  handShadow.scale.set(scale*1.7,scale*1.8,1);
  handShadow.material.opacity=clamp(.76-(w.y-1.05),0,.6);
}
