'use strict';
const {THREE:T, RoundedBoxGeometry, mergeGeometries} = Lib;
const canvas = document.querySelector('#c');
const renderer = new T.WebGLRenderer({canvas, antialias:true, powerPreference:'high-performance'});
const scene = new T.Scene(), camera = new T.PerspectiveCamera(53,1,.025,48);
scene.add(camera);
scene.background = new T.Color(0x143458);
scene.fog = new T.FogExp2(0x173354,.078);
const PI = Math.PI, clamp = (v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const smooth = x => (x=clamp(x),x*x*(3-2*x));
const mix = (a,b,x)=>a+(b-a)*x;
let seed = 3451;
function rand(){seed = (Math.imul(1664525,seed)+1013904223)>>>0; return seed/4294967296}
function add(parent,obj,x=0,y=0,z=0){
  parent.add(obj); obj.position.set(x,y,z); return obj;
}
function group(p,...pos){return add(p,new T.Group(),...pos)}
const colors = new Map();
function mat(c){
  if(c.isMaterial)return c;
  if(!colors.has(c))colors.set(c,new T.MeshLambertMaterial({color:c, flatShading:true}));
  return colors.get(c);
}
const lit = c=>new T.MeshBasicMaterial({color:c});
const cube = new T.BoxGeometry(), sphere = new T.SphereGeometry(1,16,11);
function mesh(p,geo,col,...pos){return add(p,new T.Mesh(geo,mat(col)),...pos)}
function box(p,c,x,y,z,w,h,d,r=0){
  const b=mesh(p,r?new RoundedBoxGeometry(w,h,d,1,r):cube,c,x,y,z);
  if(!r)b.scale.set(w,h,d);
  return b;
}
function ball(p,c,x,y,z,w,h=w,d=w){
  const b=mesh(p,sphere,c,x,y,z); b.scale.set(w,h,d); return b;
}
function cyl(p,c,x,y,z,rt,rb,h,n=14){return mesh(p,new T.CylinderGeometry(rt,rb,h,n),c,x,y,z)}
function rod(p,c,a,b,r,r2=r,n=9){
  const A=new T.Vector3(...a),B=new T.Vector3(...b),mid=A.clone().lerp(B,.5);
  const m=cyl(p,c,...mid.toArray(),r2,r,A.distanceTo(B),n);
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.sub(A).normalize());return m;
}
// Combine stationary, untextured parts into one draw call, retaining per-face colors.
const batched = new T.MeshLambertMaterial({vertexColors:true,flatShading:true});
function batch(root){
  root.updateWorldMatrix(true,true);
  const inverse=root.matrixWorld.clone().invert(), geos=[], old=[];
  root.traverse(m=>{
    if(!m.isMesh||!m.material.isMeshLambertMaterial||m.material.map||m.material.vertexColors)return;
    const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();
    g.deleteAttribute('uv');
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,m.matrixWorld));
    const arr=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<arr.length;i+=3)m.material.color.toArray(arr,i);
    g.setAttribute('color',new T.BufferAttribute(arr,3));geos.push(g);old.push(m);
  });
  old.forEach(o=>o.removeFromParent());
  if(geos.length)mesh(root,mergeGeometries(geos),batched);
}
function texture(w,h,fn){
  const c=document.createElement('canvas'); c.width=w;c.height=h;fn(c.getContext('2d'),w,h);
  const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
function plane(p,map,x,y,z,w,h,flat=false,unlit=false){
  const M=unlit?T.MeshBasicMaterial:T.MeshLambertMaterial;
  const m=mesh(p,new T.PlaneGeometry(w,h),new M({map,transparent:true}),x,y,z);
  if(flat)m.rotation.x=-PI/2;
  return m;
}
function radial(rgb,alpha){
  return texture(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,'rgba('+rgb+','+alpha+')');g.addColorStop(1,'rgba('+rgb+',0)');
    c.fillStyle=g;c.fillRect(0,0,128,128);
  });
}
const glowMap=radial('255,132,34',.48), shadowMap=radial('9,4,10',.84);
function glow(p,x,y,z,size,map=glowMap){
  const m=new T.SpriteMaterial({map,blending:T.AdditiveBlending,depthWrite:false});
  const o=add(p,new T.Sprite(m),x,y,z);o.scale.setScalar(size);return o;
}
function shadow(p,x,y,z,w,d){
  const s=plane(p,shadowMap,x,y,z,w,d,true,true);s.material.depthWrite=false;s.renderOrder=1;return s;
}
scene.add(new T.HemisphereLight(0xffedd9,0xb09bbd,1.38));
add(scene,new T.DirectionalLight(0xffdeaa,1.97),-3,6,3);
add(scene,new T.DirectionalLight(0x78eaff,2.9),2,3,-4);
const light=add(scene,new T.PointLight(0xff8537,5,5),-1.52,1.95,-.81);

const woodMap=texture(1024,128,(c,w,h)=>{
  c.fillStyle='#864631';c.fillRect(0,0,w,h);
  for(let i=0;i<440;i++){
    c.fillStyle=rand()<.5?'#ffbe6c20':'#1b071a30';
    c.fillRect(rand()*w-150,rand()*h,rand()*420,rand()*2+.3);
  }
});
const wood=new T.MeshLambertMaterial({map:woodMap});
const night=group(scene), timber=0x482633, dark=0x241929, brass=0xe0993d;
box(night,0x462c32,0,-.08,0,15,.16,13);
for(let i=-10;i<=10;i++)box(night,i%2?0x573136:0x4b2d33,0,0,i*.48,13,.03,.47);
const windows=lit(0xffae55), roof=0x172139;
for(let i=-6;i<=6;i++){
  const x=i*2.7,y=.5+rand()*1.7,z=-9-rand()*2;
  box(night,0x1c2740,x,y-1,z,2.8,2.4,2);
  cyl(night,roof,x,y+.68,z,0,2.38,1,4).rotation.y=PI/4;
  for(let j=-1;j<=1;j++)if(rand()>.3)box(night,windows,x+j*.37,y-.47,z+1.02,.3,.51,.04);
}
const moon=lit(0xffebac);moon.fog=false;
ball(night,moon,4.1,2.38,-13,.72);glow(night,4.1,2.38,-12.9,5,radial('255,218,122',.29));
const leaves=[0x0a2631,0x113843,0x0a2034,0x175052];
for(let i=0;i<27;i++){
  const x=rand()*24-12,z=-4-rand()*4;
  if(Math.abs(x)<1.9 || (x>2.7&&x<4.4))continue;
  const lean=rand()-.5;
  rod(night,0x1b202e,[x,0,z],[x+lean,5,z],.14,.07);
  for(let k=0;k<7;k++){
    const side=rand()-.5;
    const frond=mesh(night,new T.OctahedronGeometry(),leaves[k%4],x+lean*.6+side,rand()*4,z);
    frond.scale.set(.63,.09,.17);frond.rotation.z=side*1.6;
  }
}
for(const side of [-1,1]){
  for(const z of [-2.85,1.5]){
    const x=side*2.83;
    box(night,timber,x,2,z,.35,4,.38);
    box(night,0x88402a,x-side*.13,2,z+.19,.055,4,.03);
    for(let j=0;j<5;j++)box(night,0xa47549,x,1.84+j*.055,z,.385,.036,.404);
    rod(night,timber,[x,2.42,z],[x-side*1.05,3.42,z],.14,.14,4);
  }
  box(night,timber,side*2.87,.87,0,.21,.23,6);
  for(let j=0;j<9;j++)box(night,timber,side*2.87,.45,-2.75+j*.61,.13,.94,.12);
}
for(let j=-9;j<=9;j++)box(night,timber,j*.33,.54,-2.91,.13,1.08,.16);
for(const y of [1.09,3.35])box(night,timber,0,y,-2.91,6.2,.19,.32);
box(night,0xad5932,0,1.195,-2.91,6,.03,.33);
box(night,roof,0,3.63,0,8,.2,8);
// Timber notice board, a slit drum and a bamboo bench frame the open street.
const board=group(night,-1.77,1.99,-2.56);board.rotation.y=.17;
for(const x of [-.6,.6])cyl(board,0xb89051,x,.81,0,.012,.012,1.2,6);
box(board,wood,0,0,0,1.63,.62,.08,.026);
const sign=texture(768,288,(c,w,h)=>{
  c.fillStyle='#164243';c.fillRect(0,0,w,h);c.strokeStyle='#eac381';c.lineWidth=5;c.strokeRect(11,11,w-22,h-22);
  c.fillStyle='#fff2cb';c.textAlign='center';c.font='900 104px Arial';c.fillText('POS RONDA',384,143);
  c.fillStyle='#ffda89';c.font='bold 59px Arial';c.fillText('RT 04   •   RW 02',384,228);
  for(const x of [47,w-47])for(const y of [39,h-39]){c.beginPath();c.arc(x,y,8,0,PI*2);c.fill()}
});
plane(board,sign,0,0,.042,1.55,.545);
for(const x of [-2.66,-1.63,-.6,.6,1.63,2.66]){
  box(night,wood,x,.64,-2.38,.097,1.28,.101);
  box(night,wood,x,.31,-2.1,.122,.62,.13);
}
for(let i=0;i<4;i++)box(night,wood,0,.65,-2.5+i*.15,5.57,.087,.142);
box(night,wood,0,1.28,-2.43,5.53,.17,.071);
const drum=group(night,2.13,1.89,-2.24);drum.rotation.z=-.14;
cyl(drum,0xceb06c,0,.99,0,.014,.014,1.28,7);
cyl(drum,0xaa5423,0,0,0,.126,.146,.89,12);
for(const y of [-.37,-.32,.33,.381])cyl(drum,0xe4a94d,0,y,0,.155,.155,.029,12);
box(drum,0x321e1b,0,0,.138,.048,.51,.02,.009);
rod(drum,0xe6b168,[.26,-.35,.14],[.166,.18,.12],.023,.043);
cyl(drum,0xc19959,.199,.626,.11,.01,.01,1.04);
const bulb=group(night,1.45,2.39,-2.41);
cyl(bulb,dark,0,.66,0,.017,.017,1.26);
cyl(bulb,0x0d4749,0,.068,0,.068,.285,.177,16);
cyl(bulb,brass,0,-.021,0,.286,.286,.022,16);
const bulbGlass=ball(bulb,lit(0xffed9e),0,-.081,0,.083,.107,.083);
const bulbGlow=glow(bulb,0,-.1,.085,1.39);
const bulbLight=add(scene,new T.PointLight(0xffbd75,2.55,3),1.45,2.16,-2.25);

for(let i=0;i<27;i++){
  const a=rand()*PI*2;
  const x=Math.cos(a)*(3.4+rand()*3.5),z=-2.2-rand()*2.6;
  ball(night,leaves[i%4],x,rand()*.85+.99,z,.39,.085,.13).rotation.z=rand()*2-1;
}
// Keep independently positioned fixtures out of the static scenery batch.
batch(board);batch(bulb);batch(drum);batch(night);
const sparks=Array.from({length:25},()=>ball(scene,lit(0xffda64),rand()*10-5,rand()*3,-rand()*4-1.5,.009));
const table=group(scene,0,1.05,0);
const tabletop=texture(1536,864,(c,w,h)=>{
  const g=c.createRadialGradient(768,400,40,768,400,910);
  g.addColorStop(0,'#945436');g.addColorStop(.72,'#65331f');g.addColorStop(1,'#371d1b');
  c.fillStyle=g;c.fillRect(0,0,w,h);
  for(let i=0;i<15500;i++){
    c.fillStyle=rand()<.5?'#250b1012':'#ffb55c10';
    c.fillRect(rand()*w-90,rand()*h,rand()*220,rand()*2);
  }
  for(let i=1;i<6;i++){
    c.fillStyle='#271412cd';c.fillRect(0,h*i/6,w,3);
    c.fillStyle='#ffb67955';c.fillRect(0,h*i/6+3,w,2);
  }
});
box(table,wood,0,-.1,0,4.8,.19,2.7,.045);
plane(table,tabletop,0,.001,0,4.72,2.62,true);
for(const s of [-1,1]){
  box(table,brass,0,-.06,s*1.35,4.7,.013,.01);
  box(table,brass,s*2.4,-.06,0,.01,.013,2.6);
  for(const d of [-1,1]){
    box(table,timber,s*2,-.603,d*1.04,.21,.86,.21,.014);
    box(table,brass,s*2,-.88,d*1.04,.22,.065,.22);
    cyl(table,brass,s*2.298,0,d*1.25,.034,.034,.021);
  }
}
batch(table);
const props=group(scene,0,1.05,0);
function cup(x,z){
  const p=group(props,x,0,z);
  shadow(p,.04,.008,0,.68,.61);
  cyl(p,0x2b1821,0,.025,0,.231,.19,.045);
  cyl(p,0xd3b078,0,.18,0,.143,.109,.29);
  cyl(p,0x67312a,0,.293,0,.145,.144,.036);
  cyl(p,0x21131e,0,.326,0,.13,.13,.005);
  mesh(p,new T.TorusGeometry(.081,.021,6,12),0xe5c383,.146,.185,0);
  return p;
}
const coffee=cup(1.61,-.83);
const lantern=group(props,-1.69,0,-.86);
shadow(lantern,.05,.01,.02,.88,.75);
cyl(lantern,timber,0,.09,0,.17,.22,.18);
const lanternGlass=cyl(lantern,lit(0xffab24),0,.36,0,.135,.166,.38);
const lanternFlame=ball(lantern,lit(0xfff6af),0,.349,0,.169,.14,.169);
for(const x of [-.186,.186])cyl(lantern,dark,x,.37,0,.02,.026,.47);
cyl(lantern,timber,0,.59,0,.106,.23,.129);cyl(lantern,brass,0,.68,0,.085,.096,.06);
mesh(lantern,new T.TorusGeometry(.128,.012,5,12),dark,0,.718,0);
const lanternGlow=glow(lantern,0,.39,.19,1.68);
props.children.forEach(batch);
// Steam over the coffee: a tiling strip of wisps scrolls up behind a soft mask.
const steam=group(coffee,0,.33,0);
const steamMask=texture(64,128,(c,w,h)=>{
  c.fillStyle='#000';c.fillRect(0,0,w,h);
  for(let y=0;y<h;y++){
    const k=y/h,g=c.createLinearGradient(0,0,w,0),v=Math.round(255*smooth(k/.75)*smooth((1-k)/.12));
    g.addColorStop(0,'#000');g.addColorStop(.5,'rgb('+v+','+v+','+v+')');g.addColorStop(1,'#000');
    c.fillStyle=g;c.fillRect(0,y,w,1);
  }
});
for(let i=0;i<2;i++){
  const wisps=texture(128,256,(c,w,h)=>{
    for(let j=0;j<2;j++)for(let y=0;y<h;y+=2){
      const a=2*PI*y/h+i*2+j*2.6,x=w*(.36+.28*j)+13*Math.sin(a)+7*Math.sin(2*a+i),r=9+5*Math.sin(a+j*2);
      for(const wrap of [-h,0,h]){
        const g=c.createRadialGradient(x,y+wrap,0,x,y+wrap,r);
        g.addColorStop(0,'rgba(238,232,226,.13)');g.addColorStop(1,'rgba(238,232,226,0)');
        c.fillStyle=g;c.fillRect(x-r,y+wrap-r,2*r,2*r);
      }
    }
  });
  wisps.wrapT=T.RepeatWrapping;
  const m=plane(steam,wisps,0,.34,.02*i,.42,.73,false,true);
  Object.assign(m.material,{alphaMap:steamMask,blending:T.AdditiveBlending,depthWrite:false});
}

// Bang Jali, the regular at the night watch post.
const skinTone=0xc47a50,skinWarm=0xa65336,ink=0x221722,shirt=0x292732;
const foe=group(scene),body=group(foe),head=group(body,0,.778,.06), face=group(head);
box(face,skinTone,0,.004,0,.829,.896,.738,.258);
box(face,skinTone,0,-.208,.03,.787,.574,.69,.167);
ball(face,skinTone,0,-.375,.215,.245,.129,.167);
const mouth=group(head,0,-.288,.383);
ball(mouth,0x572120,0,0,0,.143,.032,.016);
ball(mouth,0xffdfb7,0,.009,.006,.124,.017,.014);
const eyes=[], brows=[], arms=[], eyeLight=lit(0xffedcf), glare=lit(0xfffde3);
const whiskers=[],laughEyes=[],jaw=group(head);
const grin=group(head,0,-.295,.416);
// Curved strips follow the jaw. Only the opening and tongue stretch with the laugh.
function smileStrip(color,z,top,bottom,from=-1,to=1){
  const v=[],idx=[];
  for(let i=0;i<=24;i++){
    const u=mix(from,to,i/24),j=2*i;
    for(const y of [bottom(u),top(u)])v.push(u*.249,y,z-.038*u*u);
    if(i)idx.push(j-2,j,j+1,j-2,j+1,j-1);
  }
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(v,3));geom.setIndex(idx);
  return mesh(grin,geom,lit(color));
}
const smileTop=u=>.033+.045*u*u+.012*u;
const smileBottom=u=>-.068+.146*u*u+.012*u;
const laughMouth=smileStrip(0x30111b,0,smileTop,smileBottom);
const tongue=smileStrip(0xe35a58,.004,u=>-.036-.048*u*u,u=>smileBottom(u)+.009,-.34,.34);
for(let i=-3;i<=3;i++){
  const u=i*.246;
  smileStrip(i===2?0xffbe39:0xfff2d0,.009,x=>smileTop(x)-.009,
    x=>-.015+.094*x*x+.01*x+.004*((x-u)/.12)**2,u-.121,u+.121);
}
grin.visible=false;
// Stuck out at the player when he is champion.
const tongueOut=group(head,0,-.318,.421);tongueOut.visible=false;
ball(tongueOut,lit(0xe35a58),0,-.072,.012,.066,.1,.026);
ball(tongueOut,lit(0xb83f49),0,-.058,.034,.007,.068,.008);
const fury=group(head,.429,.34,.34);
const hot=lit(0xff3922);
for(let i=0;i<4;i++){
  const vein=group(fury);
  vein.rotation.z=i*PI/2;
  rod(vein,hot,[.018,.106,0],[.04,.045,0],.013,.021);
  rod(vein,hot,[.04,.045,0],[.105,.021,0],.021,.011);
}
for(const d of [-1,1]){
  ball(face,skinTone,d*.412,-.042,0,.084,.14,.074);
  ball(face,skinWarm,d*.441,-.043,.051,.041,.083,.024);
  box(face,ink,d*.383,.136,.121,.069,.321,.187,.03).rotation.x=.14;
  const eye=group(head,d*.169,.003,.371);
  eye.rotation.y=.18*d;eye.rotation.z=.19*d;
  ball(eye,0x4a2018,0,0,0,.13,.054,.036);
  ball(eye,eyeLight,0,.002,.012,.107,.037,.032);
  ball(eye,ink,-.017*d,.007,.043,.039,.037,.017);
  ball(eye,glare,-.017*d-.009,.02,.058,.008);
  eyes.push(eye);
  const squint=group(head,d*.17,.002,.39);
  squint.rotation.y=d*.22;
  rod(squint,ink,[-.11,0,0],[-.016,.032,.016],.012,.022);
  rod(squint,ink,[-.016,.032,.016],[.108,0,0],.022,.011);
  rod(squint,skinWarm,[.088*d,-.024,0],[.143*d,-.045,-.012],.009,.004);
  squint.visible=false;laughEyes.push(squint);
  const brow=group(head,.167*d,.074,.389);brow.rotation.y=.22*d;
  rod(brow,ink,[-.121*d,0,0],[.114*d,.014,0],.048,.038,7);
  rod(brow,ink,[.103*d,.014,0],[.177*d,-.035,-.021],.041,.009,7);
  brows.push(brow);
  ball(face,skinWarm,.054*d,-.132,.405,.056,.04,.048);
  ball(face,ink,.049*d,-.152,.441,.021,.011,.011);
  // Swept moustache and a narrow beard along the jaw.
  const tuft=group(head,0,-.197,.39);whiskers.push(tuft);
  ball(tuft,ink,d*.099,-.022,0,.121,.055,.045).rotation.z=-d*.26;
  rod(tuft,ink,[d*.181,-.036,-.012],[d*.238,-.111,-.046],.035,.006);
  ball(jaw,0x442627,d*.08,-.455,.291,.123,.05,.065).rotation.z=d*.23;
}
ball(face,skinTone,0,-.047,.372,.068,.136,.073);
ball(face,0xd58654,0,-.114,.408,.084,.061,.064);
// Swept-back hair with clipped sides, grey temples and a split eyebrow.
const blackHair=0x17141d,ash=0x655767,beard=0x291d23;
box(face,blackHair,0,.294,-.07,.838,.336,.669,.156);
for(let i=-3;i<=3;i++){
  const k=Math.abs(i)/3;
  const lock=ball(face,i%2?0x231e29:blackHair,i*.101,.395-.059*k,.008,.129,.16-.034*k,.411-.055*k);
  lock.rotation.set(-.225,-.21,-.16);
  rod(face,0x342936,[i*.099+.015,.392-k*.062,.338-k*.05],[i*.102-.046,.558-k*.108,.055],.014,.023);
}
for(const d of [-1,1]){
  box(face,blackHair,d*.363,.254,.155,.101,.225,.294,.049);
  for(let i=0;i<3;i++){
    rod(face,ash,[d*(.337+i*.022),.194-i*.03,.29-i*.012],[d*.409,.268-i*.028,.143],.013,.007);
  }
  // Under-eye creases and jawline.
  rod(face,0x864126,[d*.1,-.062,.381],[d*.264,-.067,.353],.008,.012);
  rod(face,0x854027,[d*.273,-.044,.349],[d*.336,-.021,.306],.01,.004);
  rod(face,0x914d31,[d*.041,.117,.375],[d*.066,.213,.343],.009,.004);
  rod(face,beard,[d*.371,.077,.228],[d*.347,-.263,.269],.038,.062);
  rod(face,beard,[d*.347,-.258,.267],[d*.232,-.394,.304],.065,.081);
  rod(jaw,beard,[d*.239,-.395,.306],[d*.078,-.453,.315],.08,.077);
  ball(jaw,beard,d*.062,-.449,.327,.131,.086,.064);
  rod(jaw,0x4f4049,[d*.14,-.408,.372],[d*.1,-.5,.363],.015,.005);
}
ball(jaw,beard,0,-.376,.369,.073,.05,.022);
batch(jaw);
for(const [x1,y1,x2,y2,z] of [[.173,.224,.216,.12,.376],[.26,-.043,.316,-.165,.354]]){
  rod(face,0x71312b,[x1,y1,z],[x2,y2,z-.013],.014,.009);
  rod(face,0xf6ab7c,[x1+.009,y1,z+.002],[x2+.009,y2,z-.011],.008,.005);
}
rod(brows[1],skinTone,[.032,-.042,.046],[.047,.062,.046],.012,.008);
mesh(face,new T.TorusGeometry(.05,.012,8,14),brass,-.444,-.176,.05);
batch(face);
const vest=group(body);
cyl(vest,skinWarm,0,.237,0,.194,.226,.371);
box(vest,shirt,0,-.099,0,1.22,.72,.618,.169);
box(vest,0x902723,0,.064,.304,.23,.319,.029,.014);
for(const d of [-1,1]){
  ball(vest,shirt,d*.574,.054,-.002,.24,.232,.252);
  box(vest,0x792124,d*.177,.14,.315,.152,.314,.052,.019).rotation.z=-d*.49;
  rod(vest,0xaa3428,[d*.288,.202,.293],[d*.574,.17,.178],.024);
  rod(vest,0x655d63,[d*.294,.182,.292],[d*.57,.15,.184],.009);
  rod(vest,brass,[.003*d,-.081,.346],[.176*d,.194,.333],.009);
  ball(vest,0x2a2432,d*.245,-.887,0,.198,.51,.198);
  ball(vest,0x281b20,d*.247,-1.305,.091,.214,.159,.303);
}
ball(vest,ink,0,-.551,0,.479,.321,.334);
box(vest,0x593125,0,-.457,0,.977,.129,.648,.046);
box(vest,brass,0,-.457,.331,.172,.107,.021,.01);
ball(vest,brass,0,-.082,.351,.066,.069,.014);
batch(vest);
const backs=group(body,0,.177,.55);
function arrangeBacks(count){
  // Past seven cards the stack is squeezed, or it would not fit between his fingers.
  const thin=Math.min(1,7/count);
  backs.children.forEach((o,i)=>{
    const k=(i-(count-1)*.5)*Math.min(1,6/(count-1||1));
    o.visible=i<count;
    // Flat in one plane and stacked by their own thickness, so no card cuts another.
    o.position.set(k*.079,-.009*k*k,(i-(count-1)*.5)*.0098*thin);
    o.scale.y=.396*thin;
    o.rotation.set(-PI/2,0,-PI/2-k*.19,'ZXY');
  });
}
// One skinned hand is shared by every grip and fist. Joints follow WebXR:
// -Z runs to the fingertip, +Y is the back of the hand, +X points to the little finger.
const handBind=[];
const handGeo=(()=>{
  const read=(key,Type)=>new Type(Uint8Array.from(atob(handAsset[key]),c=>c.charCodeAt(0)).buffer);
  const m=read('bones',Float32Array);
  for(let i=0;i<25;i++)handBind.push(new T.Matrix4().fromArray(m,i*16));
  const pos=Array.from(read('position',Int16Array),v=>v*1e-5),index=Array.from(read('index',Uint16Array));
  const joint=Array.from(read('joint',Uint8Array)),weight=Array.from(read('weight',Uint8Array),v=>v/255);
  const color=pos.map(()=>1);
  // Nails move with the last joint of each digit.
  for(const [bone,w,l,y,z] of [[4,.0063,.0083,.0057,.001],[9,.0048,.0066,.0055,.001],[14,.005,.0068,.0056,.001],[19,.0047,.0064,.0054,.001],[24,.004,.0054,.0047,.001]]){
    const nail=new T.SphereGeometry(1,9,6),start=pos.length/3;
    nail.scale(w,.0021,l).translate(0,y,z).applyMatrix4(handBind[bone].clone().invert());
    pos.push(...nail.attributes.position.array);
    for(const i of nail.index.array)index.push(i+start);
    for(let i=0;i<nail.attributes.position.count;i++){
      joint.push(bone,0,0,0);weight.push(1,0,0,0);color.push(1.28,1.5,1.7);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(color,3));
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joint,4));
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weight,4));
  g.setIndex(index);g.computeVertexNormals();return g;
})();
// Thumb: base x, y, z, middle bend, tip bend. Fingers: three bends, then spread.
const fistPose=[[.6,.5,.3,.8,.9],[1.35,1.85,1.25,0],[1.4,1.85,1.25,0],[1.4,1.85,1.25,0],[1.4,1.8,1.25,0]];
// Smooth skin, so wrists and forearms blend into the hand.
function softSkin(c){return new T.MeshLambertMaterial({color:c})}
function makeHand(parent,skin,pose){
  const root=group(parent),bones=handBind.map(()=>new T.Bone());
  bones.forEach((bone,i)=>{
    const up=i?(i===1||i%5===0?0:i-1):-1;
    const local=handBind[i].clone().invert();
    if(up>=0){local.premultiply(handBind[up]);bones[up].add(bone)}else root.add(bone);
    local.decompose(bone.position,bone.quaternion,bone.scale);
    bone.userData.rest=bone.quaternion.clone();
  });
  const m=new T.SkinnedMesh(handGeo,new T.MeshLambertMaterial({color:skin,vertexColors:true}));
  m.frustumCulled=false;root.add(m);m.bind(new T.Skeleton(bones,handBind),new T.Matrix4());
  ball(bones[0],softSkin(skin),0,0,.019,.0275,.0215,.024);
  const hand={root,bones,mesh:m};setHandPose(hand,pose);return hand;
}
const jointTurn=new T.Quaternion(),jointAngles=new T.Euler();
function bend(bone,x,y=0,z=0){
  bone.quaternion.copy(bone.userData.rest).multiply(jointTurn.setFromEuler(jointAngles.set(-x,y,z)));
}
function setHandPose({bones},pose,to=pose,k=0){
  pose.forEach((a,i)=>{
    const v=a.map((x,j)=>mix(x,to[i][j],k));
    if(!i){bend(bones[1],v[0],v[1],v[2]);bend(bones[2],v[3]);bend(bones[3],v[4])}
    else{bend(bones[i*5+1],v[0],v[3]);bend(bones[i*5+2],v[1]);bend(bones[i*5+3],v[2])}
  });
}
// Knuckles at +Y, wrist at -Y, palm at +Z. The player's fists are preset for the
// camera, while Bang Jali's follow his forearms through aimFist.
function fist(parent,d,own){
  const hand=group(parent),turn=group(hand),h=makeHand(turn,own?0xc77a4f:skinTone,fistPose);
  const size=own?2.75:4,face=own?-1:1;
  h.root.rotation.set(PI,face*PI/2,0,'YXZ');
  h.root.position.set(-.01*face*size,.02*size,-.033*face*size);h.root.scale.setScalar(size);
  turn.scale.x=own?d:-d;if(own)turn.rotation.set(-.22,d*.6,0);
  hand.userData.wrist=h.bones[0];
  return hand;
}
for(const d of [-1,1]){
  const hand=fist(body,d,false);
  const upper=cyl(body,shirt,0,0,0,.165,.177,1),lower=cyl(body,softSkin(skinTone),0,0,0,.094,.14,1,20);
  const elbow=ball(body,softSkin(skinTone),0,0,0,.143);
  arms.push({hand,upper,lower,elbow,d});
}
function linkLimb(limb,a,b){
  limb.position.copy(a).lerp(b,.5);limb.scale.y=a.distanceTo(b);
  limb.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize());
}
// Bend the arm at b and end the forearm at the wrist bone. All in torso space.
function linkArm(arm,shoulder,b,wristPoint){
  linkLimb(arm.upper,shoulder,b);linkLimb(arm.lower,b,wristPoint);arm.elbow.position.copy(b);
}
// Point the knuckles along the forearm, turned partly towards the player,
// with the back of the hand up and out.
function aimFist({hand,d},b,c,forward){
  const y=c.clone().sub(b).normalize().lerp(new T.Vector3(0,0,1),forward).normalize();
  const z=new T.Vector3(-d*.75,-.65,0).projectOnPlane(y).normalize();
  hand.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3().crossVectors(y,z),y,z));
  hand.position.copy(c);hand.updateMatrixWorld(true);
  return body.worldToLocal(hand.userData.wrist.localToWorld(new T.Vector3(0,0,.02)));
}
const gloves=[-1,1].map(d=>{
  const g=group(camera),palm=fist(g,d,true),sleeve=group(g);
  g.updateWorldMatrix(true,true);
  const from=g.worldToLocal(palm.userData.wrist.localToWorld(new T.Vector3(0,0,.018)));
  const to=from.clone().add(new T.Vector3(d*.2,-.62,.16));
  const at=k=>from.clone().lerp(to,k).toArray();
  rod(sleeve,0xc77a4f,at(0),at(1),.074,.15,14);
  // Cloth wrap around the wrist, then the shirt cuff.
  for(let j=0;j<3;j++)rod(sleeve,j===2?0xb02721:0xe9c78e,at(.05+j*.075),at(.11+j*.075),.086+j*.006,.09+j*.006,14);
  rod(sleeve,0x9c492e,at(.42),at(1),.127,.185,14);
  batch(sleeve);return g;
});

// Thin, two-sided printed card stock. Top face is local +Y, long edge is X.
const cardThickness=.024;
const dominoFaces=new Map();
const cardOutline=new T.Shape();
const corner=.032;
cardOutline.moveTo(-.5+corner,-.25);
for(const [x,y,a] of [[.5,-.25,-PI/2],[.5,.25,0],[-.5,.25,PI/2],[-.5,-.25,PI]]){
  cardOutline.absarc(x-Math.sign(x)*corner,y-Math.sign(y)*corner,corner,a,a+PI/2,false);
}
cardOutline.closePath();
const tileGeo=new T.ExtrudeGeometry(cardOutline,{depth:cardThickness,bevelEnabled:false,curveSegments:4});
tileGeo.translate(0,0,-cardThickness/2);tileGeo.rotateX(-PI/2);
const topGeo=new T.ShapeGeometry(cardOutline,4);
const uv=topGeo.getAttribute('uv');
for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)+.5,uv.getY(i)*2+.5);

function paper(c){
  const wash=c.createLinearGradient(0,0,360,256);
  wash.addColorStop(0,'#fffdf0');wash.addColorStop(1,'#f6eacb');
  c.fillStyle=wash;c.fillRect(0,0,512,256);
  c.fillStyle='#7140100c';
  for(let i=0;i<4300;i++)c.fillRect(rand()*512,rand()*256,rand()*2+1,1);
}
const backPrint=texture(512,256,c=>{
  paper(c);
  c.fillStyle='#123982';c.fillRect(14,14,484,228);
  c.strokeStyle='#f2ebd1';c.lineWidth=2;c.strokeRect(20,20,472,216);
  c.beginPath();c.rect(25,25,462,206);c.clip();
  for(let y=12;y<=248;y+=32)for(let x=16;x<=512;x+=32){
    c.save();c.translate(x,y);c.rotate(PI/4);
    c.strokeStyle='#a0c8df';c.strokeRect(-11,-11,22,22);
    c.fillStyle='#faebc1';c.fillRect(-4,-4,8,8);
    c.restore();
  }
  for(const x of [132,380]){
    c.save();c.translate(x,128);c.rotate(PI/4);
    c.fillStyle='#153571';c.fillRect(-54,-54,108,108);
    c.strokeStyle='#fff5ce';c.strokeRect(-50,-50,100,100);
    for(let i=0;i<8;i++){
      c.rotate(PI/4);c.beginPath();c.ellipse(0,21,8,21,0,0,2*PI);c.stroke();
    }
    c.restore();
  }
});
const backMaterial=new T.MeshBasicMaterial({map:backPrint});
function faceMap(t){
  const key=t.join('');
  if(!dominoFaces.has(key))dominoFaces.set(key,texture(512,256,c=>{
    paper(c);
    c.fillStyle='#211c1a';c.fillRect(252,8,8,240);
    const dots=[[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,1,2,6,7,8]];
    t.forEach((v,i)=>dots[v].forEach(j=>{
      const x=56+256*i+j%3*72,y=56+Math.floor(j/3)*72;
      c.beginPath();c.arc(x,y,v===1?73:32,0,PI*2);c.fillStyle='#d51d22';c.fill();
    }));
  }));
  return dominoFaces.get(key);
}
// A dark rim under each held card keeps overlapping cards apart.
const rimMaterial=new T.MeshBasicMaterial({color:0x2a1208,transparent:true,opacity:.42,depthWrite:false});
function domino(t,hand=false){
  const m=new T.Group();
  const base=mesh(m,tileGeo,hand?new T.MeshBasicMaterial({color:0xe4d0a4}):0xd0b483);
  const front=mesh(m,topGeo,new T.MeshBasicMaterial({map:faceMap(t)}),0,cardThickness/2+.0006,0);
  const back=mesh(m,topGeo,backMaterial,0,-cardThickness/2-.0006,0);
  front.rotation.x=-PI/2;back.rotation.x=PI/2;
  if(hand){
    const rim=mesh(m,topGeo,rimMaterial,0,-cardThickness/2-.0012,0);
    rim.rotation.x=-PI/2;rim.scale.set(1.025,1.05,1);
  }
  m.userData={base,front};return m;
}
function freeTile(tile){
  tile.removeFromParent();tile.userData.front.material.dispose();
  if(tile.userData.base.material.isMeshBasicMaterial)tile.userData.base.material.dispose();
}
// Drawing can fill a hand far beyond the seven cards dealt.
for(let i=0;i<28-HAND_SIZE;i++){
  const card=domino([0,0]);card.scale.setScalar(.396);card.userData.front.visible=false;backs.add(card);
}
arrangeBacks(HAND_SIZE);
// The pile to draw from, face down between Bang Jali's free hand and the lantern.
const stock=[];
for(let i=0;i<28-2*HAND_SIZE;i++){
  const card=domino([0,0]);props.add(card);
  card.position.y=.008+i*.011;
  card.userData.shift=rand()*.018;
  card.rotation.x=PI;
  card.userData.reserve=true;stock.push(card);
}
const rack=group(camera);
const handModels=[];
const fanTilt=.15,fanY=.835,faceOut=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),PI/2);
let picked=-1;
function displayHand(cards,moves,choosing){
  handModels.splice(0).forEach(freeTile);
  cards.forEach((t,i)=>{
    const m=domino(t,true);rack.add(m);handModels.push(m);m.userData.tile=t;
    const enabled=moves===null||moves.some(mv=>mv.ti===i);
    m.userData.ready=moves!==null&&enabled;
    m.userData.front.material.color.set(enabled?0xffffff:0xb5aeb1);
    m.userData.base.material.color.set(choosing===i?0xffcb39:enabled?0xdbaa6d:0x544852);
  });
}
// More cards than this no longer read well in one fan, so the newest ones form a
// second fan behind and above it. The cards shrink so that both fans stay clear of
// the cards on the table.
const FAN=10;
// Height of the (front) fan. On a phone two rows also stay above the corner buttons.
function fanHeight(n){return n<=FAN?fanY:camera.aspect<.6?.865:camera.aspect<1?.9:.918}
function handLayout(i,n){
  const two=n>FAN,back=two&&i>=FAN;
  const w=two?Math.min(innerWidth*.105,innerHeight*(camera.aspect<1?.055:.066)):Math.min(innerWidth*.125,innerHeight*.103);
  const row=two?Math.max(FAN,n-FAN):n,order=two?i-(back?FAN:0)-((back?n-FAN:FAN)-1)*.5:i-(n-1)*.5;
  // As held in one hand: cards overlap by about a third, spread at the top and
  // close up towards the palm. The left and middle pips of each stay readable.
  // In two rows there is room to show nearly the whole card.
  const step=Math.min(w*(two?.96:.64),(innerWidth*(camera.aspect<1?.94:.62)-w*1.4)/(row-1||1));
  // A long fan turns less per card, so its outer cards do not sink off the screen.
  const turn=Math.min(.15,(two?1.6:3.6)*w/(step*(row-1||1)**2)),a=order*turn;
  return {x:innerWidth*.5+step/turn*Math.sin(a),y:innerHeight*fanHeight(n)-(back?w*2.09:0)+step/turn*(1-Math.cos(a)),w,a,order:order-(back?FAN*1.5:0)};
}
// Where each card is on the screen. Cards glide to their new place when the hand changes.
const seats=new WeakMap();
function animateHand(dt,time,sel){
  const span=2*Math.tan(camera.fov*PI/360),n=handModels.length,ease=1-Math.exp(-13*dt);
  handModels.forEach((m,i)=>{
    // The gap of a dragged card closes, except when that would move cards between rows.
    const removed=drag?.moved&&i!==drag.ti&&n<=FAN;
    const goal=removed?handLayout(i-(i>drag.ti?1:0),n-1):handLayout(i,n),{tile}=m.userData;
    const seat=seats.get(tile)??{...goal};seats.set(tile,seat);
    for(const k in seat)seat[k]=mix(seat[k],goal[k],ease);
    const {x,y,w,a,order}=seat;
    const up=sel===i||picked===i?1:m.userData.ready?.4:0;
    m.userData.lift=mix(m.userData.lift||0,up,1-Math.exp(-18*dt));
    // All cards share one tilted plane and stack along it, the right one on top.
    const top=innerHeight/2-y+w*.27*m.userData.lift;
    const near=span*.72/innerHeight,z=.72+(top+innerHeight*(fanY-.5))*near*Math.tan(fanTilt)-order*w*2*near*cardThickness*1.2;
    const size=span*z/innerHeight;
    m.position.set((x-innerWidth/2)*size,top*size+.002*Math.sin(time*2),-z);
    m.quaternion.setFromEuler(new T.Euler(-fanTilt,0,-PI/2-a)).multiply(faceOut);
    m.scale.setScalar(w*2*size);
  });
  // The hand holds the front fan at its middle.
  const held=rack.userData.held=mix(rack.userData.held??fanY,fanHeight(n),ease);
  rack.userData.center=new T.Vector3(0,(.5-held)*span*.72,-.72);
}
function framePost(){
  const portrait=clamp((.94-camera.aspect)*2.18);
  board.position.x=mix(-1.77,-.99,portrait);
  board.scale.setScalar(1-.56*portrait);
  drum.position.x=mix(2.13,1.2,portrait);
  drum.scale.setScalar(1-.26*portrait);
  bulb.position.x=mix(1.45,.84,portrait);
  bulb.scale.setScalar(1-.24*portrait);
  if(tossTime>=0||scattered)return;
  lantern.position.x=mix(-1.96,-.95,portrait);
  coffee.position.x=mix(1.61,.94,portrait);
  for(const card of stock){
    const {shift}=card.userData;
    // A narrow screen only has room for the pile lengthwise.
    card.position.x=mix(-1.56,-.78,portrait)+shift;
    card.position.z=mix(-.42,-.15,portrait)+shift;
    card.rotation.y=mix(.2,PI/2,portrait)+shift*4;
    card.scale.setScalar(mix(.44,.32,portrait));
  }
  for(const prop of [lantern,coffee])prop.scale.setScalar(1-.39*portrait);
}
function resize(){
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65,Math.sqrt(2400000/(innerWidth*innerHeight))));
  renderer.setSize(innerWidth,innerHeight,false);
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
}
