'use strict';
// The models behind the rare events. Bodies are lofts: rings of skin strung along a
// line that is redrawn every frame, so they bend instead of turning like blocks.
const soft=new T.MeshLambertMaterial({vertexColors:true});
const side3=new T.Vector3(),up3=new T.Vector3(),run3=new T.Vector3();
function loft(parent,rings,segs,paint){
  const g=new T.BufferGeometry(),n=rings*segs,color=new Float32Array(n*3),index=[],c=new T.Color();
  for(let i=0;i<rings;i++)for(let j=0;j<segs;j++){
    c.set(paint(i/(rings-1),j/segs*2*PI)).toArray(color,(i*segs+j)*3);
    if(!i)continue;
    const k=(j+1)%segs,a=(i-1)*segs;
    index.push(a+j,a+segs+j,a+k,a+k,a+segs+j,a+segs+k);
  }
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));
  g.setAttribute('color',new T.BufferAttribute(color,3));g.setIndex(index);
  const m=mesh(parent,g,soft);m.frustumCulled=false;
  return Object.assign(m,{rings,segs,line:Array.from({length:rings},()=>new T.Vector3())});
}
// girth(ring,angle,vertex) gives the radius across (along Z) and the one square to it.
function drawLoft(m,centre,girth){
  const {rings,segs,line}=m,p=m.geometry.attributes.position;
  line.forEach((v,i)=>centre(i/(rings-1),v));
  for(let i=0;i<rings;i++){
    run3.subVectors(line[Math.min(i+1,rings-1)],line[Math.max(i-1,0)]).normalize();
    side3.set(0,0,1).addScaledVector(run3,-run3.z).normalize();up3.crossVectors(side3,run3);
    for(let j=0;j<segs;j++){
      const a=j/segs*2*PI,[across,high]=girth(i,a,i*segs+j),x=Math.cos(a)*across,y=Math.sin(a)*high,o=line[i];
      p.setXYZ(i*segs+j,o.x+side3.x*x+up3.x*y,o.y+side3.y*x+up3.y*y,o.z+side3.z*x+up3.z*y);
    }
  }
  p.needsUpdate=true;m.geometry.computeVertexNormals();
}
// Smoothly read a list of [position, radius] rows.
function profile(rows,x){
  let i=1;while(i<rows.length-1&&x>rows[i][0])i++;
  const a=rows[i-1],b=rows[i];return mix(a[1],b[1],smooth((x-a[0])/(b[0]-a[0])));
}
const perRing=(rows,rings)=>Array.from({length:rings},(_,i)=>profile(rows,i/(rings-1)));
// Like batch, but round.
function batchSoft(root){batch(root);root.children.find(o=>o.material===batched).material=soft}
// A value that follows its goal with some bounce.
const springy=(rate,drag)=>({a:0,v:0,follow(goal,dt){
  for(let left=dt;left>0;left-=1/120){
    const h=Math.min(left,1/120);
    this.v+=(rate*rate*(goal-this.a)-2*drag*rate*this.v)*h;this.a+=this.v*h;
  }
  return this.a;
},reset(){this.a=this.v=0}});

// Cats look along +X with their paws at the origin.
const torso=[[0,.012],[.05,.062],[.2,.1],[.42,.092],[.62,.108],[.78,.09],[.9,.068],[1,.055]];
const shank=[[0,.062],[.3,.052],[.62,.031],[.82,.028],[.93,.036],[1,.004]];
const torsoAt=perRing(torso,34),shankAt=perRing(shank,12);
function makeCat(fur,mark,pale){
  const g=group(scene),head=group(g),ears=[],band=(k,n)=>Math.sin(k*n)>.45;
  g.rotation.order='YZX';
  const trunk=loft(g,34,16,(k,a)=>Math.sin(a)<-.62?pale:band(k,44)&&Math.sin(a)>-.25?mark:fur);
  const tail=loft(g,20,8,k=>k>.84||band(k,30)?mark:fur);
  const legs=[0,1,2,3].map(()=>loft(g,12,9,k=>k>.74?pale:band(k,26)?mark:fur));
  const skull=group(head);
  ball(skull,fur,0,0,0,.115,.1,.108);
  const lashes=[];
  for(const d of [-1,1]){
    ball(skull,fur,.04,-.03,d*.045,.065,.055,.06);ball(skull,pale,.096,-.036,d*.023,.036,.028,.031);
    rod(skull,mark,[.02,.095,d*.022],[.088,.062,d*.02],.012,.007,6);
    rod(skull,mark,[-.02,.02,d*.105],[.05,-.012,d*.1],.01,.006,6);
    for(const y of [-1,0,1])rod(skull,pale,[.1,-.036+y*.007,d*.045],[.075,-.04+y*.03,d*.185],.003,.001,4);
    const eye=group(head,.086,.02,d*.05);lashes.push(eye);
    ball(eye,lit(0xe6ee5c),0,0,0,.023,.029,.026);ball(eye,ink,.018,0,d*.004,.008,.022,.007);
    const ear=group(head,-.012,.07,d*.064);ears.push(ear);
    const outer=mesh(ear,new T.ConeGeometry(.05,.11,12),fur,0,.04,0),inner=mesh(ear,new T.ConeGeometry(.034,.082,12),0xd98a80,.012,.036,0);
    outer.scale.x=inner.scale.x=.5;batchSoft(ear);
  }
  ball(skull,pale,.085,-.064,0,.03,.018,.03);ball(skull,0xd9706c,.129,-.02,0,.011,.009,.015);
  batchSoft(skull);
  const mouth=group(head,.1,-.064,0);
  ball(mouth,0x4a1420,0,0,0,.028,.03,.032);
  for(const d of [-1,1])mesh(mouth,new T.ConeGeometry(.006,.026,6),lit(0xfff6e4),.022,.012,d*.016).rotation.x=PI;
  g.visible=false;
  return Object.assign(g,{cat:{head,ears,eyes:lashes,mouth,trunk,tail,legs}});
}
const cats=[makeCat(0xdd7d2f,0xa04a18,0xf6e4c8),makeCat(0x5b5a6b,0x2e2c3b,0xd9d6de)];
const spine=new T.CatmullRomCurve3(Array.from({length:6},()=>new T.Vector3())),leg=new T.CatmullRomCurve3(Array.from({length:5},()=>new T.Vector3()));
// arch: back raised. low: crouching. long: stretched. fly: legs trailing in a leap.
// gait and stride: running. brawl: kicking wildly. fluff: fur on end. flat: ears back.
function poseCat(g,{arch=0,low=0,long=0,fly=0,gait=0,stride=0,brawl=0,fluff=0,flat=0,yowl=0,swat=0,nod=0,turn=0,wag=1},t){
  const {head,ears,eyes,mouth,trunk,tail,legs}=g.cat;
  const hipX=-.19-.05*long+.05*arch,cheX=.17+.07*long-.04*arch,base=.285-.13*low,hipY=base+.015*Math.sin(gait+1),cheY=base+.02*swat+.015*Math.sin(gait+PI);
  const line=spine.points;
  line[0].set(hipX-.09,hipY-.02,0);line[1].set(hipX-.01,hipY,0);
  line[2].set((hipX+cheX)/2,(hipY+cheY)/2+.15*arch-.02*long,0);line[3].set(cheX,cheY,0);
  line[4].set(cheX+.1+.02*long,cheY+.07-.06*low-.05*arch,.02*turn);line[5].set(cheX+.17+.04*long,cheY+.125-.1*low-.1*arch,.05*turn);
  const puff=1+.16*fluff,ruff=.01*fluff;
  drawLoft(trunk,(k,v)=>spine.getPoint(k,v),(i,a)=>{
    const r=torsoAt[i]*puff+(i>3&&i<32?ruff*Math.sin(a*8+i*1.5):0);
    return [r*.92,r*(1+.1*Math.sin(a))];
  });
  head.position.copy(line[5]).add(up3.set(.035,.012,0));
  head.rotation.set(.12*Math.sin(t*3)*turn,-turn,nod);
  ears.forEach((ear,i)=>ear.rotation.set((i?1:-1)*(.16+1.05*flat),0,.12+.75*flat));
  eyes.forEach(eye=>eye.scale.y=yowl>.4?.62:1);
  mouth.scale.set(1,.25+1.15*yowl,1);mouth.position.y=-.062-.022*yowl;
  legs.forEach((m,i)=>{
    const front=i<2,d=i%2?1:-1,ph=gait+(front?0:PI*.9)+d*.38,hx=(front?cheX+.01:hipX+.02),hy=(front?cheY:hipY)-.02;
    let x=hx+(front?.015:-.015)-stride*Math.cos(ph)+(front?.21:-.2)*fly+(front?1:-1)*.05*low,y=Math.max(0,Math.sin(ph))*stride*.8+.13*fly;
    if(brawl){x+=brawl*(.05+.12*Math.sin(t*23+i*2.1));y+=brawl*(.05+.09*Math.sin(t*19+i*1.7))}
    if(i===1&&swat){x=mix(x,cheX+.3,swat);y=mix(y,cheY+.06,swat)}
    // Two equal bones: elbows point back and knees point forward.
    const z=d*(front?.058:.064),dx=x-hx,dy=y+.03-hy,gap=Math.min(.31,Math.hypot(dx,dy)||.01),pull=gap/(Math.hypot(dx,dy)||.01);
    const ax=hx+dx*pull,ay=hy+dy*pull,out=Math.sqrt(Math.max(0,.157**2-gap*gap/4))*(front?-1:1);
    const p=leg.points,fx=-dy/(gap/pull),fy=dx/(gap/pull);
    p[0].set(hx,hy+.03,z*.8);p[1].set((hx+ax)/2+fx*out,(hy+ay)/2+fy*out,z);
    p[2].set(ax-.004,ay+.02,z);p[3].set(ax+.012,ay-.006,z);p[4].set(ax+.062,ay-.008,z);
    drawLoft(m,(k,v)=>leg.getPoint(k,v),i=>{const r=shankAt[i]*(1+.1*fluff);return [r,r*(front?1:1.08)]});
  });
  // Each stretch of the tail turns a bit further and lags behind the one before.
  let x=line[0].x+.03,y=line[0].y+.02,z=0,was=0;
  drawLoft(tail,(k,v)=>{
    const step=(k-was)*.5,a=PI-1.05+.5*fly-.35*fluff-.9*k*(1-fluff*.4)+wag*.38*Math.sin(t*(3+7*fluff)-k*3.4);
    was=k;x+=Math.cos(a)*step;y+=Math.sin(a)*step;z+=wag*.35*Math.sin(t*(4+5*fluff)-k*3)*step;v.set(x,y,z);
  },(i,a)=>{const k=i/19,r=(.03-.006*k)*(k>.96?.35:1)*(1+1.15*fluff*Math.sin(PI*clamp(k*.9+.1))*(1+.1*Math.sin(a*6+k*70)));return [r,r]});
}

// Dust that keeps swelling out of the fight and thinning away.
// Denser in the middle than a glow, so a few of them make a cloud.
const cloud=rgb=>texture(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64);
  for(const [at,alpha] of [[0,.95],[.45,.8],[.75,.3],[1,0]])g.addColorStop(at,'rgba('+rgb+','+alpha+')');
  c.fillStyle=g;c.fillRect(0,0,128,128);
});
const dustMap=cloud('214,190,166');
const dust=group(scene);dust.visible=false;
for(let i=0;i<14;i++)glow(dust,0,0,0,.6,dustMap).material.blending=T.NormalBlending;

// Tufts of fur, chips and embers: one draw call for all of them.
const BITS=110,bits=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial(),BITS);
bits.frustumCulled=false;bits.visible=false;bits.material.fog=false;scene.add(bits);
const flying=Array.from({length:BITS},()=>({life:0,p:new T.Vector3(),v:new T.Vector3()})),bitPose=new T.Object3D();
flying.forEach((_,i)=>bits.setColorAt(i,new T.Color(0xffffff)));
let nextBit=0;
function burst(p,count,tints,{speed=1,up=1,size=.02,life=1,gravity=4,flutter=0}={}){
  for(let i=0;i<count;i++){
    const slot=nextBit++%BITS,b=flying[slot],a=Math.random()*2*PI,k=speed*(.35+.65*Math.random());
    b.p.copy(p);b.v.set(Math.cos(a)*k,up*(.4+.8*Math.random()),Math.sin(a)*k*.7);
    Object.assign(b,{size:size*(.6+.8*Math.random()),life:life*(.6+.6*Math.random()),gravity,flutter,spin:a});b.full=b.life;
    bits.setColorAt(slot,new T.Color(tints[i%tints.length]));
  }
  bits.instanceColor.needsUpdate=true;bits.visible=true;
}
function animateBits(dt){
  if(!bits.visible)return;
  let any=false;
  flying.forEach((b,i)=>{
    b.life-=dt;
    if(b.life>0){
      any=true;b.v.y-=b.gravity*dt;b.v.multiplyScalar(1-Math.min(.5,(b.flutter?2.6:.5)*dt));
      b.p.addScaledVector(b.v,dt);b.p.x+=b.flutter*Math.sin(now*5+b.spin*3)*dt;
    }
    const k=b.life>0?b.size*Math.min(1,2.4*b.life/b.full):0;
    bitPose.position.copy(b.p);bitPose.rotation.set(b.spin+now*3,b.spin*2,now*2);bitPose.scale.set(k,k*(b.flutter?.45:1),k);
    bitPose.updateMatrix();bits.setMatrixAt(i,bitPose.matrix);
  });
  bits.instanceMatrix.needsUpdate=true;bits.visible=any;
}

// Wrapped in a white shroud, tied at the feet, waist, neck and above the head.
const shroud=[[0,.02],[.02,.15],[.05,.17],[.1,.135],[.2,.215],[.42,.262],[.58,.25],[.62,.232],[.7,.27],[.9,.3],[1.03,.292],[1.12,.21],[1.17,.158],[1.23,.195],
  [1.34,.24],[1.45,.222],[1.54,.13],[1.585,.05],[1.63,.075],[1.7,.118],[1.735,.105],[1.75,.01]];
const knots=[.1,.62,1.17,1.585],TALL=1.75;
const pocong=group(scene);pocong.visible=false;
const cloth=(()=>{
  const clean=new T.Color(0xf1ebdd),soil=new T.Color(0x8d7a60),fold=new T.Color(0xc2b7a4),c=new T.Color();
  return loft(pocong,64,26,(k,a)=>{
    const y=k*TALL;
    if(knots.some(at=>Math.abs(y-at)<.017))return c.set(0x7b6a4e);
    return c.copy(clean).lerp(fold,.8*clamp(-Math.cos(a*7+2*Math.sin(y*5)))).lerp(soil,.75*smooth((.5-y)/.5)*(.7+.3*Math.sin(a*3+y*9)));
  });
})();
// Cloth gathers into pleats at every tie and hangs in slanted wraps between them.
const drape=Array.from({length:cloth.rings*cloth.segs},(_,n)=>{
  const y=Math.floor(n/cloth.segs)/(cloth.rings-1)*TALL,a=n%cloth.segs/cloth.segs*2*PI,near=Math.min(...knots.map(at=>Math.abs(y-at)));
  const pleat=near<.017?0:.05*Math.exp(-near*13)*Math.cos(a*11)+.022*Math.cos(a*7+2*Math.sin(y*5))+.011*Math.sin(y*34+a*2);
  const r=profile(shroud,y)*(1+pleat);
  return [r*mix(.64,.98,smooth((y-1.02)/.18)),r];
});
const visage=group(pocong),maw=group(visage,0,-.112,.108);
{
  const skull=group(visage),bone=0x8b7f6c;
  // The edge of the hood frames a sunken face.
  const rim=mesh(skull,new T.TorusGeometry(.165,.034,10,30),0xe6dfcf,0,.005,.03);rim.scale.set(1,1.19,1);
  ball(skull,0x1d1514,0,0,.018,.163,.194,.05);ball(skull,bone,0,.01,.012,.135,.168,.1);
  ball(skull,0x9b8f7a,0,.075,.055,.105,.062,.062);
  for(const d of [-1,1]){
    ball(skull,0x9b8f7a,d*.07,-.035,.075,.036,.026,.03);
    ball(skull,0x0c0708,d*.055,.025,.09,.041,.045,.03);
    ball(skull,0xf7f3ea,d*.017,-.042,.119,.014,.013,.013);
    ball(visage,lit(0xfff1c9),d*.053,.024,.118,.0115);
    glow(visage,d*.053,.024,.13,.1,radial('255,226,160',.6));
  }
  ball(skull,bone,0,-.012,.105,.018,.034,.02);
  batchSoft(skull);
  ball(maw,0x0c0708,0,0,0,.036,.03,.02);
}
const aura=glow(pocong,0,1.05,-.35,2.5,radial('150,190,255',.5));
// lean: sideways, bow: towards the table, neck: the head trailing behind the rest.
function posePocong({squash=0,lean=0,bow=0,neck=0,turn=0,tilt=0,gape=0}){
  const wide=1-.55*squash,tall=1+squash;
  const centre=(k,v)=>{
    const y=k*TALL,up=clamp((y-1.12)/.6);
    return v.set((lean*k*k+neck*up*up+tilt*.3*up)*TALL*.6,y*tall-.3*(lean*lean+bow*bow)*k*k,bow*k*k*TALL*.6);
  };
  drawLoft(cloth,centre,(i,a,n)=>[drape[n][0]*wide,drape[n][1]*wide]);
  centre(1.345/TALL,visage.position);const above=centre(1.5/TALL,new T.Vector3()).sub(visage.position);
  visage.rotation.set(Math.atan2(above.z,above.y),turn,-Math.atan2(above.x,above.y)-tilt*.5,'YXZ');
  visage.position.add(new T.Vector3(0,0,.135).applyEuler(visage.rotation));
  maw.scale.set(1,.35+1.5*gape,1);
}

// The meteor streaks past in front of the trees and lands far behind them, at the same
// spot as seen from the seat. A narrow screen only shows it coming from the left.
const meteor=group(scene);meteor.visible=false;
const meteorFrom=new T.Vector3(),meteorTo=new T.Vector3(1.52,1.88,-4.2);
const fireMap=radial('255,150,60',.9),heatMap=radial('255,240,200',1);
const streak=(inner,outer)=>texture(256,64,(c,w,h)=>{
  const along=c.createLinearGradient(0,0,w,0);
  along.addColorStop(0,'rgba('+outer+',0)');along.addColorStop(.6,'rgba('+outer+',.45)');along.addColorStop(1,'rgba('+inner+',1)');
  c.fillStyle=along;c.beginPath();c.moveTo(0,h/2);c.quadraticCurveTo(w*.7,h*.28,w,h*.08);c.lineTo(w,h*.92);c.quadraticCurveTo(w*.7,h*.72,0,h/2);c.filter='blur(3px)';c.fill();
});
const comet=group(meteor),tails=[[3.1,.62,streak('255,150,50','255,60,20')],[1.9,.3,streak('255,246,210','255,170,70')]].map(([w,h,map],i)=>{
  const m=mesh(comet,new T.PlaneGeometry(1,1).translate(-.5,0,0),new T.MeshBasicMaterial({map,transparent:true,blending:T.AdditiveBlending,depthWrite:false}),0,0,i*.01);
  m.scale.set(w,h,1);return m;
});
const halo=glow(comet,0,0,.02,1.5,fireMap),heat=glow(comet,0,0,.03,.55,heatMap);
const rock=mesh(comet,new T.IcosahedronGeometry(.085,0),lit(0xfff3cf),0,0,.04);
const blast=glow(meteor,2.25,1.35,-7.4,1,fireMap),core=glow(meteor,2.25,1.2,-7.35,1,heatMap);
meteor.traverse(o=>{if(o.material)o.material.fog=false});

// Cold sweat on Bang Jali's temple.
const sweat=group(head,.335,.2,.36);sweat.visible=false;
ball(sweat,lit(0x9fd8f5),0,0,0,.022,.03,.016);mesh(sweat,new T.ConeGeometry(.018,.045,10),lit(0x9fd8f5),0,.034,0);
// Asleep: a bubble at his nose and letters drifting up from his head.
const snot=group(head,.062,-.15,.46);snot.visible=false;
const film=new T.MeshBasicMaterial({color:0xbfe9ff,transparent:true,opacity:.5,depthWrite:false});
mesh(snot,new T.SphereGeometry(1,18,14),film,.5,-.75,.5);
ball(snot,lit(0xffffff),.1,-.3,1.32,.16,.16,.08);
const snores=(()=>{
  const c=document.createElement('canvas');c.width=c.height=64;
  const x=c.getContext('2d');x.font='900 58px sans-serif';x.textAlign='center';x.textBaseline='middle';
  x.lineWidth=9;x.lineJoin='round';x.strokeStyle='#2a1a2b';x.fillStyle='#fff2ce';x.strokeText('Z',32,35);x.fillText('Z',32,35);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  return Array.from({length:3},()=>{
    const z=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}));
    z.visible=false;scene.add(z);return z;
  });
})();
