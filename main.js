'use strict';
const $=id=>document.getElementById(id);
const guide=[
  ['CARA MAIN GAPLE','Setiap pemain memegang tujuh kartu. Sisa kartu disisihkan tertutup dan tidak diambil lagi. Habiskan kartumu lebih dulu untuk menang.'],
  ['KARTU PEMBUKA','Balak adalah kartu dengan dua sisi yang sama. Di meja ini, pemegang balak tertinggi membukanya melintang. Kalau tak ada balak, mulai dengan jumlah titik terbesar.'],
  ['SAMBUNG ANGKA','Cocokkan jumlah titik di salah satu sisi kartu dengan ujung rangkaian. Misalnya, sambung 3–5 ke ujung 3. Ujung itu sekarang menjadi 5. Sisi kosong bernilai 0.'],
  ['TARUH KARTU','Seret kartu terang ke penanda yang cocok. Lepaskan saat penanda hijau. Kamu juga bisa mengetuk kartu dan memilih ujung jika keduanya cocok.'],
  ['TUMPUK KARTU','Seret langsung ke titik yang cocok di ujung rangkaian. Saat muncul tulisan “Lepas untuk menumpuk”, lepas kartu untuk menutupi sebagian sambungan. Angka di ujung baru tetap terbuka.'],
  ['PAS DAN GAPLE','Tekan PAS jika tidak bisa menyambung. Dua kali pas berturut-turut berarti gaple. Hitung semua titik pada kartu yang tersisa. Jumlah terkecil menang. Kalau seri, kartu dibagi ulang.']
];
let s,mode,now=0,until=0,after=null,myTurn=false,sel=null,page=-1,noticeUntil=0;
let rageAt=0,fight,shake=0,flash=0,hitColor='',lookX=0,lookY=0,angleX=0,angleY=0;
let laughAt=-10,lastTaunt=-1;
function taunt(){
  const lines=fight?['Pukulan lu pelan amat. Nyamuk aja lebih berasa!', 'Udah rebahan? Ronda baru mulai!']:
    s.p[1].hand.length?['Banyak amat titik lu. Mau buka lapak?', 'Mentok, kan? Makanya belajar ngitung!']:
    ['Kartu lu masih banyak? Sini, gue bungkusin!', 'Gue udah habis, lu masih milih kartu?'];
  lastTaunt=lastTaunt<0?Math.floor(Math.random()*lines.length):(lastTaunt+1)%lines.length;
  laughAt=now;
  sfx.laugh();
  return lines[lastTaunt];
}
// Approximate the mouth openings in the laugh sample, in seconds.
function chuckle(t){
  if(t<0||t>2.52)return 0;
  let open=0;
  for(const [peak,width] of [[.235,.24],[.76,.12],[1.06,.12],[1.37,.12],[1.74,.22],[2.25,.15]]){
    open=Math.max(open,1-((t-peak)/width)**2);
  }
  return open;
}
function say(message,seconds=1.45){
  $('report').textContent=message;noticeUntil=now+seconds;
}
let lastTitle,lastDetail;
function promptText(title='',detail=''){
  if(title===lastTitle&&detail===lastDetail)return;
  lastTitle=title;lastDetail=detail;
  $('prompt').innerHTML=title?'<div class="label">'+title+'</div><small>'+detail+'</small>':'';
}
function action(label,cb){
  const b=document.createElement('button');b.textContent=label;
  b.onclick=()=>{if(page<0&&mode==='cards'&&!after)cb()};$('actions').append(b);
}
function tutorial(i){
  stopDrag();
  page=i;$('guide').hidden=i<0;document.body.classList.toggle('reading',i>=0);
  if(i<0){
    try{localStorage.setItem('gapleClassicTutorial','1')}catch{}
    return;
  }
  const last=i===guide.length-1;
  $('guide').innerHTML='<aside>'+(i+1)+' / '+guide.length+'</aside><h2>'+guide[i][0]+'</h2><p>'+guide[i][1]+'</p><footer><button id="skip">'+(last?'ULANGI':'LEWATI')+'</button><button class="primary" id="next">'+(last?'MAIN':'LANJUT  ›')+'</button></footer>';
  $('skip').onclick=()=>tutorial(last?0:-1);$('next').onclick=()=>tutorial(last?-1:i+1);
}
$('help').onclick=()=>tutorial(0);
function scoreboard(){
  s.p.forEach((p,i)=>{
    const value=fight?fight.hp[i]:p.hand.length;
    const title=fight?value+' <small>/ 100</small>':value+' KARTU';
    const meter=fight?'<div class="meter"><div style="width:'+value+'%"></div></div>':
      '<div class="count">'+Array.from({length:HAND_SIZE},(_,j)=>'<i class="'+(j<value?'filled':'')+'"></i>').join('')+'</div>';
    $(i?'enemy':'player').innerHTML='<div class="name"><strong>'+NAMES[i]+'</strong><span>'+title+'</span></div>'+meter;
  });
  $('round').innerHTML=fight?'DUEL<b>VS</b>':'RONDE<b>'+String(s.round).padStart(2,'0')+'</b>';
}
function positionButtons(){
  Array.from($('hand').children).forEach((btn,i)=>{
    const {x,y,w,k}=handLayout(i,handModels.length);
    Object.assign(btn.style,{top:y-w*1.04+'px',left:x-w*.47+'px',width:w*.94+'px',height:w*2.08+'px',transform:'rotate('+k*.102+'rad)'});
  });
}
function renderCards(){
  stopDrag();clearTargets();
  const active=mode==='cards'&&!after&&s.turn===0&&s.phase==='play';
  const moves=active?legalMoves(s):null;
  const cards=s.p[0].hand;
  picked=-1;$('hand').replaceChildren();$('actions').replaceChildren();
  displayHand(cards,moves,sel);
  cards.forEach((t,i)=>{
    const options=moves?.filter(m=>m.ti===i);
    const btn=document.createElement('button');
    btn.setAttribute('aria-label','Kartu '+t.join(' '));
    btn.disabled=!options?.length;
    btn.onpointerenter=()=>{if(!btn.disabled)picked=i};
    btn.onpointerleave=()=>picked=-1;
    if(!btn.disabled)wireTile(btn,i,options);
    $('hand').append(btn);
  });
  positionButtons();
  arrangeBacks(s.p[1].hand.length);
  scoreboard();
  if(active&&!moves.length)action('PAS',passTurn);
}
function waitFor(seconds,fn){
  myTurn=false;sel=null;until=now+seconds;after=fn;renderCards();
}
function nextStep(){
  if(s.phase==='over')return s.winner===0?rage():finish(false);
  if(s.phase==='draw')return waitFor(1.1,()=>{
    clearTable();sfx.play('deal',.56);nextRound(s);say(s.message);nextStep();
  });
  if(s.turn)return waitFor(.84,()=>{
    const mv=aiMove(s);if(mv)place(mv);else passTurn();
  });
  myTurn=true;renderCards();
}
function passTurn(){
  if(!pass(s))return;
  sfx.pass();
  say(s.message);waitFor(s.phase==='over'?1.62:.95,nextStep);
}
function place(mv,swipe){
  const mine=s.turn===0;
  const source=mine?handModels[mv.ti]:backs.children[mv.ti];
  const left=mv.end===0,original=s.p[s.turn].hand[mv.ti];
  if(!play(s,mv))return;
  const placed=left?s.chain[0]:s.chain.at(-1);
  const duration=takeCard(placed,left,source,mine,swipe,placed[0]!==original[0]);
  if(!mine)sfx.lift(.14);
  sfx.play('slide',.34,mine?1.2:.97,0,duration*.35);
  waitFor(duration+.15,()=>{
    say(s.message);
    waitFor(s.phase==='over'?1:.53,nextStep);
  });
}
function reset(){
  laughAt=-10;sfx.reset();
  s=newGame();mode='cards';after=null;sel=null;myTurn=false;fight=null;shake=flash=0;
  $('end').hidden=$('combat').hidden=true;$('help').hidden=false;
  document.body.classList.remove('fighting','warning');
  say('');resetTable();framePost();nextStep();
}
function rage(){
  $('help').hidden=true;mode='rage';rageAt=now;myTurn=false;after=null;
  shake=.04;
  $('hand').replaceChildren();$('actions').replaceChildren();say('');
  promptText('“CURANG KAMU!”','');sfx.sceneLevel(true);sfx.play('knock',.94,.64);
}
function startFight(){
  mode='fight';fight={hp:[100,100],attack:now+2.8,arm:1,punchAt:-10,blockAt:-10,dodgeAt:-10,
    side:1,lean:1,stun:0,recoil:-10,chain:0,guard:0,enemyHit:-10};
  document.body.classList.add('fighting');$('combat').hidden=false;scoreboard();
  say('');
}
function finish(win){
  mode='end';after=null;myTurn=false;promptText();say('');
  $('combat').hidden=$('help').hidden=true;$('hand').replaceChildren();$('actions').replaceChildren();
  document.body.classList.remove('warning');
  $('end').hidden=false;
  $('end').classList.toggle('mocking',!win);
  const quote=win?'':'<blockquote>“'+taunt()+'”</blockquote>';
  $('end').innerHTML=quote+'<div>'+(fight?'DUEL TINJU':'GAPLE')+'  •  RONDE '+s.round+'</div><h1>'+(win?'KAMU MENANG!':'KAMU KALAH')+'</h1><p>'+(win?'Bang Jali tumbang. Pos ronda aman.':fight?'Tangkis saat peringatan merah muncul.':(s.p[1].hand.length?s.message:'Bang Jali menghabiskan kartunya lebih dulu.'))+'</p><button id="again">MAIN LAGI</button>';
  $('again').onclick=reset;
}
function knockout(won){
  mode='knockout';fight.ko=now;fight.won=won;
  $('combat').hidden=$('help').hidden=true;
  document.body.classList.remove('warning');
  say('');promptText('K.O.');sfx.play('block',.68,.47,0,.24);
}
function impact(color,power){
  hitColor=color;flash=power;shake=.06;
}
function input(key){
  if(page>=0||mode!=='fight')return;
  const f=fight;
  if(now-f.punchAt<.33||now-f.dodgeAt<.46||now-f.blockAt<.44)return;
  if(key==='block'){
    if(now-f.blockAt<.78)return;
    f.blockAt=now;sfx.play('swing',.22,2.35);
  }else if(key==='left'||key==='right'){
    if(now-f.dodgeAt<.72)return;
    f.dodgeAt=now;f.lean=key==='left'?-1:1;sfx.play('swing',.32,1.44,f.lean*.56);
  }else{
    if(now-f.punchAt<.43)return;
    f.punchAt=now;f.side*=-1;f.pending=true;sfx.swing(f.side);
  }
}
function combat(){
  const f=fight,delta=f.attack-now;
  if(f.pending&&now-f.punchAt>=.135){
    f.pending=false;
    if(f.guard>now&&f.stun<=now){
      say('DITANGKIS',.42);sfx.play('block',.78,1.17);
    }else{
      const damage=now<f.stun?16:9;
      f.hp[1]=Math.max(0,f.hp[1]-damage);f.recoil=now;
      impact('255,211,92',.13);sfx.hit(f.side);scoreboard();say((damage===16?'BALASAN ':'PUKULAN ')+'−'+damage,.36);
      if(now>=f.stun&&++f.chain>=2){f.guard=f.attack;f.chain=0}
      if(!f.hp[1])return knockout(true);
    }
  }
  if(delta<=0){
    const blocked=now-f.blockAt<.56,dodged=now-f.dodgeAt<.51;
    f.enemyHit=now;
    if(blocked||dodged){
      f.stun=now+(blocked?.92:1.15);say(blocked?'TANGKISAN BERHASIL':'LOLOS!',.52);
      if(blocked)sfx.play('block',.86,.9);
    }else{
      f.hp[0]=Math.max(0,f.hp[0]-20);impact('248,28,11',.56);sfx.hit(f.arm);scoreboard();say('TERKENA −20',.65);
      if(!f.hp[0])return knockout(false);
    }
    f.attack=now+1.63+Math.random()*.57;f.arm*=-1;f.chain=0;f.guard=0;
  }
  const warn=delta<=.54&&delta>0,stunned=now<f.stun;
  if(warn&&!f.warned)sfx.play('swing',.28,1.75,f.arm*.35);
  f.warned=warn;
  if(delta>0&&delta<=.15&&!f.swinging)sfx.swing(f.arm);
  f.swinging=delta>0&&delta<=.15;
  document.body.classList.toggle('warning',warn);
  if(warn)promptText('TANGKIS!','atau elak ke samping');
  else if(stunned)promptText('BALAS SEKARANG');
  else if(f.guard>now)promptText('BANG JALI BERTAHAN','Siap menangkis');
  else promptText('PUKUL!');
}
for(const id of ['punch','block','left','right'])$(id).onpointerdown=e=>{e.preventDefault();input(id)};
canvas.onpointerdown=e=>input(e.button===2?'block':'punch');
canvas.oncontextmenu=e=>e.preventDefault();
addEventListener('keydown',e=>{
  if(e.repeat)return;
  if(e.code==='Escape'&&(drag||sel!==null)){stopDrag();sel=null;clearTargets();return}
  if(e.code==='Escape'&&!$('help').hidden)return tutorial(page<0?0:-1);
  if(page>=0)return;
  const key={KeyJ:'punch',Space:'block',KeyA:'left',KeyD:'right',ArrowLeft:'left',ArrowRight:'right'}[e.code];
  if(key&&mode==='fight'){e.preventDefault();input(key)}
  if(mode==='cards'&&!drag&&e.code.startsWith('Digit'))$('hand').children[Number(e.key)-1]?.click();
});
addEventListener('pointermove',e=>{
  if(drag)return;
  lookX=2*e.clientX/innerWidth-1;lookY=2*e.clientY/innerHeight-1;
});
addEventListener('resize',()=>{stopDrag();resize();framePost();positionButtons();if(tossTime<0)layoutTiles()});

function advance(){
  if(now>=noticeUntil&&$('report').textContent)$('report').textContent='';
  if(mode==='fight')return combat();
  if(mode==='knockout'){
    if(now-fight.ko>1.05)finish(fight.won);
    return;
  }
  if(mode==='rage'){
    const elapsed=now-rageAt;
    if(elapsed>=.8&&tossTime<0){
      overturn();impact('255,118,47',.29);sfx.flip();promptText('MEJA TERBALIK!');
    }
    if(elapsed>=1.95)promptText('DUEL TINJU','Bersiap!');
    if(elapsed>2.65)startFight();
    return;
  }
  if(mode!=='cards')return;
  if(after&&now>=until){const fn=after;after=null;fn()}
  if(mode!=='cards')return;
  if(myTurn){
    const desc=drag?.moved?(drag.stack?'Lepas untuk menumpuk':drag.target?'Lepaskan kartu':'Seret ke penanda'):
      !legalMoves(s).length?'Tidak ada kartu cocok':sel!==null?'Pilih ujung':
      !s.ends?'Buka dengan  '+s.opener.join(' | '):'Ujung  '+s.ends.join('  •  ');
    promptText('GILIRANMU',desc);
  }else promptText(s.phase==='draw'?'SERI':s.phase==='over'?(s.winner===0?'KAMU MENANG GAPLE':'BANG JALI MENANG'):s.turn?'GILIRAN BANG JALI':'');
}
function pose(dt){
  const elapsed=mode==='rage'?now-rageAt:fight?10:0;
  const mocking=mode==='end'&&laughAt>=0;
  const t=now-laughAt,ha=mocking?chuckle(t):0,smirk=mocking?smooth(t/.24):0;
  const grinPose=smirk*(1-smooth((t-2.18)/.35));
  const angry=clamp(elapsed*2.9)*(1-smirk),flip=smooth((elapsed-.64)/.53),stand=smooth((elapsed-.56)/1.42);
  const f=fight,breathe=Math.sin(now*2.95),punch=f?Math.sin(PI*clamp((now-f.punchAt)/.32)):0;
  const guard=f?smooth((now-f.blockAt)/.08)*(1-smooth((now-f.blockAt-.42)/.16)):0;
  const dodge=f?Math.sin(PI*clamp((now-f.dodgeAt)/.55))*f.lean:0;
  const recoil=f?Math.sin(PI*clamp((now-f.recoil)/.33)):0;
  const fall=f?.ko!==undefined?smooth((now-f.ko)/.73):0;
  const topple=f?.won?fall:0,collapse=(fall-topple)*(1-smirk);
  const winding=f&&!fall?smooth((now-f.attack+.63)/.35):0;
  const strike=f&&mode==='fight'?Math.max(winding*smooth((now-f.attack+.15)/.15),1-smooth((now-f.enemyHit)/.31)):0;
  const stun=f&&mode==='fight'?clamp((f.stun-now)*3):0;
  const portrait=clamp((.97-camera.aspect)*1.55);
  angleX=mix(angleX,lookX,1-Math.exp(-6*dt));angleY=mix(angleY,lookY,1-Math.exp(-6*dt));
  camera.fov=56+portrait*10+stand*3-(f?0:10)*smirk;
  camera.updateProjectionMatrix();
  const jitter=()=>shake*(Math.random()-.5);
  camera.position.set(angleX*.068+dodge*.59+jitter(),2.99-stand*.58+jitter()-collapse*1.79,2.51+.19*stand+Math.sin(flip*PI)*.41+jitter());
  camera.rotation.set(-.494-.012*angleY+.363*stand+jitter()+collapse*.32-topple*.29+(f?-.056:.098)*smirk,.021*angleX+.176*dodge,.09*dodge+jitter()+collapse*.83,'YXZ');
  const bounce=Math.sin(PI*clamp((elapsed-.44)/.61));
  const approach=smooth((elapsed-1.5)/.98);
  foe.position.set(f?.114*Math.sin(now*3.7)+winding*f.arm*.21:0,
    1.22+.03*ha+.022*breathe+.24*stand-.15*bounce+.03*strike-.13*stun-topple*.95,-1.73+approach*(2.14-portrait*.51)+strike*.29-.15*recoil-topple*.64);
  body.rotation.x=.048+.12*bounce-.094*recoil+.15*stun-topple*1.52;
  body.rotation.y=f?-.22*winding*f.arm:.063*Math.sin(now*1.36);
  head.rotation.set(.048-.202*ha-.093*smirk+.047*angry+.027*breathe-.23*recoil+.37*stun,-.07*angleX+.089*smirk,
    -.06+.049*Math.sin(now*1.45)+.04*angry*Math.sin(now*33)+.174*stun+.197*smirk+.056*ha);
  eyes.forEach((eye,i)=>{
    const d=i?1:-1;
    laughEyes[i].visible=grinPose>.46||(!i&&smirk>.5);
    eye.visible=!laughEyes[i].visible;
    eye.scale.y=(now%4.2<.105&&now>.1&&!angry?.08:1)*(1-.49*recoil-.31*smirk);
    brows[i].rotation.z=d*(.277+.14*angry-(i?.46:.22)*smirk+.025*breathe);
    brows[i].position.y=.074+(i?.06:.027)*smirk+.013*ha;
    whiskers[i].rotation.z=d*(.54*smirk+.094*ha);
    whiskers[i].position.y=-.197+.014*smirk;
  });
  fury.visible=mode==='rage'&&elapsed<1.8;
  fury.scale.setScalar(angry*(1.18+.22*Math.sin(now*21)));
  eyeLight.color.set(angry>.4?0xffdbb7:0xffedcf);
  mouth.visible=smirk<.18;grin.visible=!mouth.visible;
  mouth.scale.y=1+angry*.39+bounce*2;
  grin.scale.x=.62+.38*smirk;
  const gape=ha+.23*grinPose;
  for(const part of [laughMouth,tongue]){
    part.scale.y=1+gape*.5;part.position.y=-.033*gape;
  }
  jaw.position.y=-.039*smirk-.045*gape;
  backs.visible=elapsed<.63;
  backs.position.y=.177;
  body.updateWorldMatrix(true,false);
  if(tossTime<0)aboveWood(backs.position,.285);
  for(const {d,hand,upper,lower} of arms){
    const wind=f&&f.arm===d?winding:0;
    const reach=f?(now-f.enemyHit<.33?-f.arm:f.arm)===d?strike:0:0;
    const cover=f&&mode==='fight'&&f.guard>now?1:0;
    const heave=Math.sin(PI*clamp((elapsed-.65)/.88));
    const a=new T.Vector3(d*.42,.063,0),b=new T.Vector3(d*(.644+.25*wind),-.23+.37*heave,.297+.52*reach);
    const spacing=mix(.15+.032*s.p[1].hand.length,.378,angry);
    const c=new T.Vector3(d*(spacing+.402*bounce+.41*heave+.235*wind-.197*cover-.24*reach),
      -.115-.1*bounce+1.06*heave+stand*(.48+.12*breathe*d+.222*cover+.19*wind-.35*stun)+.34*reach,
      .608+.126*bounce+.144*stand+.72*reach-.34*wind);
    if(!f){
      // Draw both wrists out to the rear edge before the tabletop swings up.
      const pull=smooth((elapsed-.43)/.34)*(1-smooth((elapsed-1.3)/.37));
      c.z-=.65*pull;b.z-=.34*pull;
      if(tossTime<0){
        aboveWood(a,.19);aboveWood(b,.19);aboveWood(c,.253);
      }
    }
    hand.position.copy(c);hand.rotation.z=d*(.34-.47*stand);hand.rotation.x=.074-.79*reach;
    linkLimb(upper,a,b);linkLimb(lower,b,c);
  }
  gloves.forEach((g,i)=>{
    const d=i?1:-1,ext=f&&f.side===d?punch:0;
    const span=Math.min(.49,camera.aspect*.427);
    g.visible=stand>.53;
    g.position.set(d*(span*(1-.62*ext)-guard*span*.61),-.37+.027*breathe*d+ext*.417+guard*.323-.52*(1-stand)-fall*.43,-.9-ext*.77+guard*.09);
    g.rotation.z=d*(.17+.13*breathe)-ext*d*.77;
    g.scale.setScalar(1.1-.17*portrait);
  });
  rack.visible=elapsed<.68&&!f;
  animateHand(dt,now,sel);
  if(targets.length)projectTargets();
  drawDrag();
  showHands();
  light.intensity=4.3+.27*Math.sin(now*13)+angry*1.4;
  sparks.forEach((s,i)=>{s.position.y+=dt*.05*Math.cos(i+now);s.scale.setScalar(.006+.005*Math.sin(i+now*1.6))});
  shake*=Math.exp(-9*dt);flash*=Math.exp(-7*dt);
  $('flash').style.background=flash>.004?'rgba('+hitColor+','+flash+')':'none';
}
let previous=performance.now();
function frame(t){
  const dt=clamp((t-previous)*.001,0,.1);previous=t;
  if(page<0&&!document.hidden){
    now+=dt;advance();tickPhysics(dt);
  }
  pose(page<0?dt:0);renderer.render(scene,camera);requestAnimationFrame(frame);
}
resize();reset();
try{if(!localStorage.getItem('gapleClassicTutorial'))tutorial(0)}catch{tutorial(0)}
requestAnimationFrame(frame);
