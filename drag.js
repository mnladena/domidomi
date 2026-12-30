'use strict';
// Project open ends from the 3D chain, including turns where the row direction reverses.
let drag=null, targets=[];
function projectPoint(x,y,z){
  const p=new T.Vector3(x,y,z).project(camera);
  return {x:(1+p.x)*innerWidth/2,y:(1-p.y)*innerHeight/2};
}
function endPosition(end){
  const o=end?pile3D.at(-1):pile3D[0];
  const dir=(end?1:-1)*(o?.direction??1);
  const pos=o?projectPoint(o.x+dir*o.size*(o.vertical?.13:.25),o.restY+.007,o.z+(o.corner?(end?1:-1)*o.size*.25:0)):projectPoint(0,1.06,-.365);
  return {dir,pos};
}
function projectTargets(){
  camera.updateMatrixWorld();
  for(const target of targets){
    const {dir,pos}=endPosition(target.move.end);
    target.pos=pos;
    target.x=clamp(pos.x+(s.ends?dir*38:0),26,innerWidth-26);
    target.y=pos.y;
  }
  if(targets.length===2){
    const [a,b]=targets;
    if(Math.abs(a.x-b.x)<48 && Math.abs(a.y-b.y)<54){
      const mid=(a.y+b.y)/2;
      a.y=mid-28;b.y=mid+28;
    }
  }
  for(const t of targets){
    t.btn.style.left=t.x+'px';t.btn.style.top=t.y+'px';
  }
}
function clearTargets(){
  targets=[];$('targets').replaceChildren();
}
function showTargets(options){
  clearTargets();
  targets=options.map(move=>{
    const btn=document.createElement('button');
    btn.textContent=s.ends?s.ends[move.end]:'＋';
    btn.setAttribute('aria-label',s.ends?'Sambung ujung '+s.ends[move.end]:'Taruh di meja');
    btn.onclick=()=>{if(!drag&&page<0&&myTurn)place(move)};
    $('targets').append(btn);
    return {btn,move};
  });
  projectTargets();
}
function aboveTable(x,y,height){
  const picker=new T.Raycaster();
  picker.setFromCamera({x:2*x/innerWidth-1,y:1-2*y/innerHeight},camera);
  return picker.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-height),new T.Vector3());
}
function findDrop(x,y){
  if(!s.ends){
    const p=aboveTable(x,y,1.05);
    return p&&Math.abs(p.x)<=2.22&&Math.abs(p.z)<=1.18?targets[0]:null;
  }
  let chosen=null, best=clamp(innerHeight*.085,44,83);
  for(const t of targets){
    const distance=Math.min(Math.hypot(x-t.x,y-t.y),Math.hypot(x-t.pos.x,y-t.pos.y));
    if(distance<best){chosen=t;best=distance}
  }
  if(chosen && targets.length===1){
    const other=endPosition(1-chosen.move.end).pos;
    if(Math.hypot(x-other.x,y-other.y)<best)return null;
  }
  return chosen;
}
// Directly over the open half = a deep overlap. The outside number marker
// still gives the player the usual end-to-end placement.
function overCard(target,x,y){
  if(!target||!s.ends)return false;
  const end=target.move.end,o=end?pile3D.at(-1):pile3D[0];
  const p=aboveTable(x,y,o.restY+.007);
  if(!p)return false;
  const dx=(p.x-o.x)/o.size,dz=(p.z-o.z)/o.size;
  const along=(dx*Math.cos(o.yaw)-dz*Math.sin(o.yaw))*(end?1:-1);
  const across=dx*Math.sin(o.yaw)+dz*Math.cos(o.yaw);
  return Math.abs(across)<.29&&Math.abs(along)<.54&&(o.double||along>=-.025);
}
function moveDrag(e){
  if(!drag||e.pointerId!==drag.id)return;
  const elapsed=Math.max(10,e.timeStamp-drag.time);
  if(e.clientX!==drag.x||e.clientY!==drag.y){
    drag.vx=clamp((e.clientX-drag.x)/elapsed,-1.5,1.5);
    drag.vy=clamp((e.clientY-drag.y)/elapsed,-1.5,1.5);
    drag.time=e.timeStamp;
  }
  drag.x=e.clientX;drag.y=e.clientY;
  if(!drag.moved){
    if(Math.hypot(drag.x-drag.startX,drag.y-drag.startY)<7)return;
    drag.moved=true;sel=null;showTargets(drag.options);
    document.body.classList.add('dragging');
  }
  drag.target=findDrop(drag.x,drag.y);
  drag.stack=overCard(drag.target,drag.x,drag.y);
  document.body.classList.toggle('stacking',drag.stack);
  targets.forEach(t=>t.btn.classList.toggle('ready',drag.target===t));
}
function drawDrag(){
  if(!drag?.moved)return;
  const model=handModels[drag.ti],depth=.55;
  const scale=2*Math.tan(camera.fov*PI/360)*depth/innerHeight;
  const width=handLayout(drag.ti,handModels.length).w*1.87;
  const lift=drag.touch?width*.56:width*.34;
  const pickup=smooth((now-drag.began)/.145);
  const dest=new T.Vector3((drag.x-innerWidth/2)*scale,(innerHeight/2-drag.y+lift)*scale,-depth);
  model.position.lerp(dest,pickup);
  const end=drag.target?.move.end;
  const flip=s.ends&&end!==undefined&&s.p[0].hand[drag.ti][1-end]!==s.ends[end];
  const orientation=new T.Quaternion().setFromEuler(new T.Euler(PI/2-.28,0,flip?PI:0,'ZXY'));
  model.quaternion.slerp(orientation,pickup);
  model.scale.setScalar(mix(model.scale.x,width*scale,pickup));
  model.userData.base.material.color.set(drag.target?0x52efc9:0xe1b767);
}
function stopDrag(){
  if(!drag)return;
  const {btn,id,ti}=drag;drag=null;
  if(btn.hasPointerCapture(id))btn.releasePointerCapture(id);
  if(handModels[ti])handModels[ti].userData.base.material.color.set(0xdbaa6d);
  document.body.classList.remove('dragging','stacking');
  picked=-1;sel=null;clearTargets();
}
function wireTile(btn,ti,options){
  const tap=()=>{
    if(page>=0||!myTurn||drag||btn.disabled)return;
    if(options.length===1)return place(options[0]);
    sel=sel===ti?null:ti;
    if(sel===null)clearTargets();else showTargets(options);
  };
  btn.onpointerdown=e=>{
    if(btn.disabled||!e.isPrimary||e.button!==0||drag||page>=0||!myTurn)return;
    e.preventDefault();btn.setPointerCapture(e.pointerId);
    sfx.lift(e.clientX/innerWidth-.5);
    drag={began:now,time:e.timeStamp,x:e.clientX,y:e.clientY,vx:0,vy:0,id:e.pointerId,btn,ti,options,startX:e.clientX,startY:e.clientY,touch:e.pointerType==='touch'};
  };
  btn.onpointermove=moveDrag;
  btn.onpointerup=e=>{
    if(!drag||e.pointerId!==drag.id)return;
    moveDrag(e);
    const {moved,target,vx,vy,time,stack}=drag,oldSel=sel;
    const speed=clamp(1-(e.timeStamp-time)/110);
    stopDrag();
    if(!moved){sel=oldSel;tap();return}
    if(target)place(target.move,{vx:vx*speed,vy:vy*speed,stack});
    else {sfx.play('slide',.48,.91);say('Kartu kembali ke tangan',.9)}
  };
  btn.onlostpointercapture=btn.onpointercancel=e=>{if(e.pointerId===drag?.id)stopDrag()};
  btn.onclick=e=>{if(e.detail===0){sfx.lift();tap()}};
}
addEventListener('blur',stopDrag);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopDrag()});
