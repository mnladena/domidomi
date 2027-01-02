'use strict';
const $=id=>document.getElementById(id);
const guide=[
  ['CARA MAIN GAPLE','Kamu lawan Bang Jali. Masing-masing memegang tujuh kartu. Sisanya jadi tumpukan ambil di meja. Habiskan kartumu lebih dulu untuk menang ronde.'],
  ['KARTU PEMBUKA','Balak adalah kartu dengan dua sisi yang sama. Ronde pertama dibuka balak tertinggi. Ronde berikutnya dibuka pemenang ronde sebelumnya dengan salah satu balaknya. Kalau tak punya, balak tertinggi di meja yang membuka.'],
  ['SAMBUNG ANGKA','Cocokkan jumlah titik di salah satu sisi kartu dengan ujung rangkaian. Misalnya, sambung 3–5 ke ujung 3. Ujung itu sekarang menjadi 5. Sisi kosong bernilai 0.'],
  ['TARUH KARTU','Seret kartu terang ke penanda yang cocok. Lepaskan saat penanda hijau. Kamu juga bisa mengetuk kartu dan memilih ujung jika keduanya cocok. Lepas tepat di atas titik yang cocok untuk menumpuk.'],
  ['AMBIL, PAS, DAN GAPLE','Tidak punya kartu yang cocok? Tekan AMBIL KARTU. Kamu mengambil dari tumpukan sampai dapat yang bisa dimainkan. Kalau tumpukan habis, baru PAS. Kalau dua-duanya mentok, namanya gaple. Titik tersisa paling sedikit menang.'],
  ['HITUNG TITIK','Setiap ronde selesai, titik di kartu yang tersisa ditambahkan ke nilaimu. Begitu ada yang mencapai '+LIMIT+' titik, permainan berakhir. Nilai paling kecil juara.']
];
let s,mode,now=0,until=0,after=null,myTurn=false,sel=null,page=-1,noticeUntil=0;
let rageAt=0,fight,shake=0,flash=0,hitColor='',lookX=0,lookY=0,angleX=0,angleY=0;
let laughAt=-10,quipUntil=0;
// Bang Jali's temper: when he last lost it, and how cross he is or how hard he stares.
let rantAt=-9,idleAt=0,irk=0,stare=0,spokenUntil=0;
// After three complaints nobody answers he dozes off and snores until the player moves.
const BREATH=3.5;
let nags=0,asleep=false,drowsy=0,snoreAt=0,snore;
function doze(){
  asleep=true;snoreAt=now+2;quip('doze',true);
}
function wake(){
  asleep=false;snore?.stop();
  if(mode==='cards'){quip('woken',true);startle(1.1);sfx.play('knock',.5,.9,-.1)}
}
function busy(){idleAt=now;nags=0}
// Small talk before the first deal. One of these is picked each time; Bang Jali speaks first.
const chats=[
  ['Eh, ada lu! Belom tidur, Bang?','Belom. Kebagian jaga ronda malem ini.','Pas bener. Gaple, yuk! Kartunye udah gue kocok.','Boleh. Tapi jangan ngambek kalo kalah, ye.','Gue? Ngambek? Kagak pernah! Meja aje yang suka kebalik sendiri.'],
  ['Kopi ada, kartu ada. Lawannye yang kagak ada.','Nih, gue udah dateng.','Lu? Kemaren aje lu kalah ampe minta pulang!','Itu kemaren. Sekarang beda cerita.','Ya udah, duduk! Yang kalah beliin gorengan, ye.'],
  ['Sepi amat malem ini. Maling aje pada libur.','Mending kite main gaple, Bang Jali.','Nah, itu baru omongan! Tapi gue kagak maen pelan, ye.','Bagus. Gue juga kagak.','Belagu bener. Sini, gue bagi kartunye!']
];
let chat,line=0;
const jaliLines={
  ahead:['Dua lagi, nih. Siapin kopinye!', 'Nah, tinggal dua. Lu siap kalah?', 'Dua lagi, Bang! Jangan ngambek, ye.'],
  behind:['Lah, kartu lu tinggal dua?', 'Waduh, gue kudu puter otak nih.', 'Buset, cepet amat lu!'],
  last:['Tinggal atu! Jangan lu palang, ye!', 'Nih, atu lagi. Deg-degan, kagak?', 'Siapin kopinye, gue tinggal atu!'],
  cornered:['Lah, tinggal atu? Kagak boleh nih!', 'Aduh, jangan abis dulu, dong!', 'Gue palang nih. Awas lu!'],
  even:['Atu lawan atu. Siape duluan, nih?', 'Sama-sama atu. Jangan kedip, ye!'],
  winningFight:['Udah goyang lu, ye?', 'Nyerah aje, Bang!'],
  losingFight:['Buset, berat juga tangan lu!', 'Bentar, gue tarik napas dulu!'],
  out:['Gue udah abis, lu masih milih aje!', 'Lah, lu maen gaple apa koleksi kartu?', 'Kagak usah dikipasin, Bang. Kartunye udah adem!'],
  blocked:['Tuh, gue palang! Mau lewat mane lu?', 'Banyak amat titik lu. Jualan pulsa, ye?', 'Mentok, kan? Makanye, belajar ngitung!'],
  coffee:['Eh, kopi gue jangan disenggol!','Awas tumpah! Itu kopi terakhir, tau!','Masih panas tuh. Jangan dipegang-pegang!'],
  dark:['Woi, gelap! Nyalain lagi!','Lah, kok dimatiin? Lu mau ngintip kartu gue, ye?'],
  lit:['Nah, gitu dong. Terang!','Udah, jangan dimaenin terus. Nanti rusak!'],
  drum:['Jangan dipukul! Dikira ada maling!','Tuh, warga pada bangun, dah!'],
  board:['Papan RT itu, Bang! Jangan digoyang!','Miring dah papannye. Lu yang benerin, ye!'],
  stock:['Kartunye udah gue kocok. Jangan diintip!','Eh, tangannye! Belom waktunye ngambil!'],
  jali:['Apaan colek-colek?','Muke gue bukan tombol!','Ade apa di muke gue? Nasi?'],
  mad:['Woi! Tangan lu bisa diem kagak?!','Gue udah sabar dari tadi, ye!','Colek lagi, gue sita kopi lu!','Lu mau maen apa mau ngacak-ngacak?!'],
  cats:['Buset! Kucing siape nih?!','Woi! Husss! Husss!','Astaga, kucing Pak RT berantem!'],
  replay:['Kartunye bubar semua! Ulang ronde ini!','Kagak sah! Kocok ulang, dah!'],
  silence:['. . . . .'],
  blackout:['Lah! Mati lampu!','Buset, gelap! Token abis, ye?','Woi! Siape yang matiin?!'],
  blackout2:['Bang... lu masih di situ, kan?','Itu tangan siape yang megang gue?!','Jangan ngintip kartu gue, ye! Gue kagak liat!'],
  relight:['Lah, nyala sendiri. Bukan gue, ye!','Nah, idup lagi! Lampu ape setan, nih?','Alhamdulillah, terang! Kartu lu masih sama, kan?'],
  protest:['Bang, yang bikin game! Kartu gue jelek mulu!','Woi, yang bikin game! Kopi gue kagak bisa diminum, nih!','Bang, yang bikin game! Gue kapan pulangnye?'],
  protest2:['Iye, gue ngomong ame yang di luar layar!','Jangan pura-pura kagak denger!'],
  yours:['Giliran lu.'],
  mine:['Giliran gue, ye.'],
  final:['Sekali lagi lu colek, gue balik nih meja!','Awas! Sekali lagi, meja ini melayang!'],
  many:['Banyak banget tuh kartu!','Banyak banget tuh kartu. Mau buka warung?','Buset, banyak banget tuh kartu! Muat kagak tangan lu?'],
  doze:['Hoaaam... bangunin gue kalo udah jalan, ye.','Hoaaam... gue merem bentar, dah.'],
  woken:['Hah?! Siape?! Ade maling?!','Eh! Gue kagak tidur! Cuma merem!','Buset, kaget gue! Udah jalan lu?'],
  waiting:['Woi, jalan! Keburu subuh, nih!','Lu mikir apa tidur? Buruan!','Lama amat! Kopi gue ampe dingin!','Giliran lu, Bang! Jangan bengong aje!','Nungguin lu kayak nungguin kereta!'],
  grumble:['Hoki doang lu!','Baru atu ronde, jangan belagu!','Kartu gue jelek amat, sumpeh.'],
  ko:['Pukulan lu mah bikin geli aje!', 'Lah, baru mulai ronda udah molor!', 'Bangun, Bang! Belom waktunye sahur!']
};
const lastLine={};
function jaliLine(key){
  const lines=jaliLines[key];
  const choices=lines.filter(line=>line!==lastLine[key]);
  return lastLine[key]=choices[Math.floor(Math.random()*choices.length)]??lines[0];
}
function clearQuip(){
  quipUntil=0;
  $('banter').hidden=true;
}
function quip(key,force=false){
  if(!force&&now<quipUntil+.4&&quipUntil)return;
  $('banter').textContent='“'+jaliLine(key)+'”';
  $('banter').hidden=false;
  quipUntil=now+2.55;spokenUntil=now+1.5;
}
// Lose his temper: shout and slap the table twice, so the cards jump.
function rant(key){
  quip(key,true);rantAt=now;
  for(const at of slaps)sfx.play('slam',.6,.8,-.14,at);
  slam={at:now+slaps[1],x:-.5,z:-.9};
}
function cardQuip(){
  if(s.phase!=='play')return clearQuip();
  const [you,jali]=s.p.map(p=>p.hand.length);
  // React when a player first takes the lead with two cards or one left.
  if(you===1&&jali===1)return quip('even');
  if(s.turn===0&&jali<you){
    if(jali===2)quip('ahead');
    if(jali===1)quip('last');
  }else if(s.turn===JALI&&you<jali){
    if(you===2)quip('behind');
    if(you===1)quip('cornered');
  }
}
function taunt(){
  laughAt=now;
  sfx.laugh();
  return jaliLine(fight?'ko':s.p[JALI].hand.length?'blocked':'out');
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
    try{localStorage.setItem('gapleRondeTutorial','1')}catch{}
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
    const title=fight?value+' <small>/ 100</small>':p.total+' TITIK';
    const meter=fight?'<div class="meter"><div style="width:'+value+'%"></div></div>':
      '<div class="count">'+Array.from({length:Math.max(HAND_SIZE,value)},(_,j)=>'<i class="'+(j<value?'filled':'')+'"></i>').join('')+'</div>';
    $(i?'enemy':'player').innerHTML='<div class="name"><strong>'+NAMES[i]+'</strong><span>'+title+'</span></div>'+meter;
  });
  $('round').innerHTML=fight?'DUEL<b>VS</b>':'RONDE<b>'+String(s.round).padStart(2,'0')+'</b><small>TUMPUKAN '+s.reserve.length+'</small>';
}
function positionButtons(){
  Array.from($('hand').children).forEach((btn,i)=>{
    const {x,y,w,a}=handLayout(i,handModels.length);
    Object.assign(btn.style,{top:y-w*1.04+'px',left:x-w*.47+'px',width:w*.94+'px',height:w*2.08+'px',transform:'rotate('+a+'rad)'});
  });
  // With two rows the prompt moves aside, or up above them on a tall screen.
  const n=handModels.length,{y,w}=handLayout(n-1,n);
  document.body.classList.toggle('crowded',n>FAN);
  document.body.style.setProperty('--over',innerHeight-y+w*1.42+'px');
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
  arrangeBacks(s.p[JALI].hand.length);
  stock.forEach((card,i)=>card.visible=i<s.reserve.length);
  scoreboard();
  if(active&&!moves.length)action(s.reserve.length?'AMBIL KARTU':'PAS',stuckTurn);
}
function waitFor(seconds,fn){
  myTurn=false;sel=null;until=now+seconds;after=fn;renderCards();
}
function nextStep(){
  if(s.phase==='over')return endRound();
  if(interrupt())return;
  if(s.turn)return waitFor(.7,()=>{
    const mv=aiMove(s);if(mv)place(mv);else stuckTurn();
  });
  myTurn=true;busy();renderCards();
}
function stuckTurn(){
  if(!draw(s))return passTurn();
  const mine=s.turn===0;
  say(s.message);sfx.lift(mine?0:-.3);sfx.play('slide',.3,1.1,-.3,.2);
  // He remarks on it at 11 cards, and again after every four more.
  const extra=s.p[0].hand.length-FAN-1;
  if(mine&&extra>=0&&extra%4===0)quip('many',true);
  // Keep drawing without another tap until a card fits or the pile is empty.
  waitFor(0,()=>!legalMoves(s).length&&s.reserve.length?stuckTurn():nextStep());
  until=now+takeStock(mine);
}
function passTurn(){
  if(!pass(s))return;
  if(s.phase!=='play')clearQuip();
  sfx.pass();
  say(s.message);waitFor(s.phase==='over'?1.7:.62,nextStep);
}
function place(mv,swipe){
  const mine=s.turn===0;
  // His cards show only their backs, so he can always pull the free outer one.
  const source=mine?handModels[mv.ti]:backs.children[0];
  const left=mv.end===0,original=s.p[s.turn].hand[mv.ti];
  if(!play(s,mv))return;
  const placed=left?s.chain[0]:s.chain.at(-1);
  const duration=takeCard(placed,left,source,mine,swipe,placed[0]!==original[0]);
  if(!mine)sfx.lift(.14);
  sfx.play('slide',.34,mine?1.2:.97,0,duration*.35);
  waitFor(duration+.15,()=>{
    say(s.message);
    cardQuip();
    waitFor(s.phase==='over'?1.2:.28,nextStep);
  });
}
// The title sits over the live scene. Starting slides the view back to the seat.
let leaving=0;
function showTitle(){
  mode='title';after=null;myTurn=false;leaving=0;sfx.music('title');
  $('hand').replaceChildren();$('actions').replaceChildren();promptText();say('');
  $('title').classList.remove('leaving');$('title').hidden=false;$('help').hidden=true;document.body.classList.add('titled');
  $('start').focus({preventScroll:true});
}
function seated(){return mode==='title'||mode==='talk'}
function leaveTitle(next){
  if(leaving)return;
  leaving=now;$('title').classList.add('leaving');
  after=next;
}
function startTalk(lines){
  clearQuip();mode='talk';after=null;myTurn=false;
  $('hand').replaceChildren();$('actions').replaceChildren();promptText();say('');
  $('help').hidden=true;document.body.classList.add('titled');
 $('title').hidden=true;$('talk').hidden=false;
  chat=lines??chats[Math.floor(Math.random()*chats.length)];speak(0);
}
function speak(i){
  if(i>=chat.length)return endTalk();
  const mine=i%2;
  line=i;spokenUntil=mine?0:now+chat[i].length*.045;
  $('talk').classList.toggle('mine',!!mine);
  $('talk').querySelector('strong').textContent=NAMES[mine?0:JALI];
  const p=$('talk').querySelector('p');p.textContent=chat[i];
  p.style.animation='none';p.offsetWidth;p.style.animation='';
  $('reply').textContent=i===chat.length-1?'BAGI KARTU':'LANJUT  ›';
  $('reply').focus({preventScroll:true});sfx.play('tap',.22,mine?1.5:1.1);
}
function endTalk(){
  let seen=false;
  try{seen=!!localStorage.getItem('gapleRondeTutorial')}catch{}
  reset();if(!seen)tutorial(0);
}
$('talk').onclick=e=>e.target.id==='hush'?endTalk():speak(line+1);
let sureTimer;
$('home').onclick=()=>{
  clearTimeout(sureTimer);
  if($('home').classList.toggle('sure')){
    sureTimer=setTimeout(()=>$('home').classList.remove('sure'),2600);
    return sfx.play('tap',.4,1.3);
  }
  reset();showTitle();
};
$('learn').onclick=()=>leaveTitle(()=>{reset();tutorial(0)});
$('start').onclick=()=>leaveTitle(startTalk);
function reset(){
  clearQuip();laughAt=-10;fed=0;sfx.reset();
  s=newGame();mode='cards';after=null;sel=null;myTurn=false;fight=null;shake=flash=0;
  $('end').hidden=$('combat').hidden=$('title').hidden=$('talk').hidden=true;$('help').hidden=false;
  document.body.classList.remove('fighting','warning','titled');
  say('');resetTable();framePost();planEvent();nextStep();
}
function startRound(deal=nextRound){
  clearQuip();laughAt=-10;sfx.reset();sfx.play('deal',.56);
  deal(s);mode='cards';after=null;sel=null;
  $('end').hidden=true;$('help').hidden=false;
  resetTable();framePost();say(s.message);nextStep();
}
function rage(words='“CURANG KAMU!”'){
  stopDrag();clearTargets();sel=null;stopEvent();
  clearQuip();laughAt=-10;
  $('help').hidden=$('end').hidden=true;mode='rage';rageAt=now;myTurn=false;after=null;
  shake=.04;
  $('hand').replaceChildren();$('actions').replaceChildren();say('');
  promptText(words,'');sfx.sceneLevel(true);sfx.music(null);sfx.play('knock',.94,.64);
}
function startFight(){
  mode='fight';fight={hp:[100,100],attack:now+2.8,arm:1,punchAt:-10,blockAt:-10,dodgeAt:-10,
    side:1,lean:1,stun:0,recoil:-10,chain:0,guard:0,enemyHit:-10};
  sfx.music('duel');
  document.body.classList.add('fighting');$('combat').hidden=false;scoreboard();
  say('');
}
// Shared result screen. mock keeps the upper half clear so Bang Jali stays visible.
// dare holds back the quote, then the button, until he has finished laughing.
function showResult({mock,dare,quote,kicker,title,body,button,next}){
  clearQuip();
  mode='end';after=null;myTurn=false;promptText();say('');scoreboard();
  $('combat').hidden=$('help').hidden=true;$('hand').replaceChildren();$('actions').replaceChildren();
  document.body.classList.remove('warning');
  $('end').hidden=false;
  $('end').classList.toggle('mocking',mock);
  $('end').classList.toggle('dare',!!dare);
  $('end').innerHTML=(quote?'<blockquote>“'+quote+'”</blockquote>':'')+'<div>'+kicker+'</div><h1>'+title+'</h1>'+body+'<button id="again">'+button+'</button>';
  $('again').onclick=next;
}
function endRound(){
  const done=s.champion!==null,first=done?s.champion:s.winner;
  laughAt=-10;
  const dare=done&&first===JALI,dream=done&&first===0&&dreaming();
  let quote=first===JALI?taunt():first===0&&!done?jaliLine('grumble'):'';
  if(dare)quote='Masih mau nantang ngga lu?';
  const rows=s.p.map((p,i)=>'<div class="'+(i===first?'best':'')+'"><b>'+NAMES[i]+'</b><span>+'+p.left+'</span><strong>'+p.total+'</strong></div>').join('');
  showResult({mock:true,dare,quote,
    kicker:(s.passes===s.p.length?'GAPLE  •  ':'')+(done?'NILAI AKHIR':'RONDE '+s.round),
    title:first===0?(done?'KAMU JUARA!':'KAMU MENANG'):NAMES[first]+(done?' JUARA':' MENANG'),
    body:'<div class="scores">'+rows+'</div><p>'+(done?'Titik paling sedikit jadi juara.':'Berakhir saat ada yang mencapai '+LIMIT+' titik. Paling sedikit menang.')+'</p>',
    button:!done?'RONDE BERIKUTNYA':first===0?'LANJUT':'MAIN LAGI',
    next:!done?()=>startRound():dream?wakeUp:first===0?()=>rage():reset});
  if(dream)startEvent('dream');
}
// Result of the fist fight.
function finish(win){
  showResult({mock:!win,quote:win?'':taunt(),kicker:'DUEL TINJU',title:win?'KAMU MENANG!':'KAMU KALAH',
    body:'<p>'+(win?'Bang Jali tumbang. Pos ronda aman.':'Tangkis saat peringatan merah muncul.')+'</p>',
    button:'MAIN LAGI',next:reset});
}
function knockout(won){
  clearQuip();
  mode='knockout';fight.ko=now;fight.won=won;
  $('combat').hidden=$('help').hidden=true;
  document.body.classList.remove('warning');
  say('');promptText('K.O.');sfx.music(null);sfx.play('block',.68,.47,0,.24);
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
      if(f.hp[1]<=25&&f.hp[1]+damage>25&&f.hp[0]>f.hp[1])quip('losingFight');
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
      if(f.hp[0]===20&&f.hp[1]>20)quip('winningFight');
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
canvas.onpointerdown=e=>mode==='fight'?input(e.button===2?'block':'punch'):poke(e.clientX,e.clientY);
$('title').querySelector('img').onclick=e=>{
  sfx.drop(0,1,false);shake=.03;
  if(!matchMedia('(prefers-reduced-motion:reduce)').matches)
    e.target.animate([{transform:'translateY(-7%) rotate(-5deg) scale(1.06)'},{transform:'translateY(2%) rotate(1.5deg)',offset:.45},{transform:'none'}],420);
};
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
for(const type of ['pointerdown','keydown'])addEventListener(type,busy,true);
addEventListener('pointermove',e=>{
  if(drag)return;
  lookX=2*e.clientX/innerWidth-1;lookY=2*e.clientY/innerHeight-1;
  canvas.style.cursor=e.target===canvas&&toyAt(e.clientX,e.clientY)?'pointer':'';
});
addEventListener('resize',()=>{stopDrag();resize();framePost();positionButtons();if(tossTime<0&&!scattered)layoutTiles()});

function advance(){
  if(quipUntil&&now>=quipUntil)$('banter').hidden=true;
  if(now>=noticeUntil&&$('report').textContent)$('report').textContent='';
  if(happening)runCues();
  if(asleep&&(!myTurn||now-idleAt<1))wake();
  if(asleep&&now>=snoreAt){snore=sfx.play('snore',.55,.95+Math.random()*.1,-.05);snoreAt+=BREATH}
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
  if(mode==='title'&&leaving&&now-leaving>.62)after();
  if(mode!=='cards')return;
  if(after&&now>=until){const fn=after;after=null;fn()}
  if(mode!=='cards')return;
  if(happening)return promptText();
  // The turn passes in the rules as soon as a card leaves the hand. On the table
  // it still belongs to whoever is putting that card down.
  const acting=motion?(motion.mine?0:JALI):s.phase==='play'?s.turn:-1;
  if(drag)idleAt=now;
  // Twelve seconds without a move and he starts nagging, then again every nine.
  if(myTurn&&!asleep&&now-idleAt>12){
    if(++nags>3)doze();else rant('waiting');
    idleAt=now-3;
  }
  if(myTurn){
    const desc=drag?.moved?(drag.stack?'Lepas untuk menumpuk':drag.target?'Lepaskan kartu':'Seret ke penanda'):
      !legalMoves(s).length?'Tidak ada kartu cocok':sel!==null?'Pilih ujung':
      !s.ends?(s.opener?'Buka dengan  '+s.opener.join(' | '):'Buka dengan balak'):'Ujung  '+s.ends.join('  •  ');
    promptText('GILIRANMU',desc);
  }else promptText(s.phase==='over'?NAMES[s.winner]+' MENANG RONDE INI':acting>0?'GILIRAN '+NAMES[acting]:'');
}
function pose(dt){
  const elapsed=mode==='rage'?now-rageAt:fight?10:0;
  const mocking=mode==='end'&&laughAt>=0;
  const t=now-laughAt,daring=mode==='end'&&!fight&&s.champion===JALI&&t>2.6&&t<3.7;
  const ha=daring?.45*Math.abs(Math.sin(now*13)*Math.sin(now*5.3)):mocking?chuckle(t):0,smirk=mocking?smooth(t/.24):0;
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
  // He looks up from his cards at whoever he is talking to.
  const calm=mode==='cards'||seated(),ease=1-Math.exp(-11*dt);
  irk=mix(irk,calm&&now-rantAt<2.7?1:0,ease);
  stare=mix(stare,calm&&(mode==='talk'||happening?.focus||now<quipUntil||now-rantAt<2.7)?1:0,ease);
  const cross=Math.max(angry,irk);
  // As champion he keeps pulling faces once he has made his dare.
  const teasing=mocking&&!fight&&s.champion===JALI&&t>3.7;
  const lick=teasing?smooth(Math.sin((t-3.7)*2.3)*2.2+.9):0;
  angleX=mix(angleX,lookX,1-Math.exp(-6*dt));angleY=mix(angleY,lookY,1-Math.exp(-6*dt));
  camera.fov=56+portrait*10+stand*3-(f?0:10)*smirk-12*focus;
  const onTitle=mode!=='title'?0:leaving?1-smooth((now-leaving)/.6):1,tall=camera.aspect<1.1;
  if(mode==='title'){
    // Keep Bang Jali clear of the logo: beside it, or below it on a tall screen.
    camera.setViewOffset(innerWidth,innerHeight,tall?0:-.21*innerWidth*onTitle,tall?-.27*innerHeight*onTitle:0,innerWidth,innerHeight);
  }else if(camera.view)camera.clearViewOffset();
  camera.updateProjectionMatrix();
  const jitter=()=>shake*(Math.random()-.5);
  camera.position.set(angleX*.068+dodge*.59+jitter(),2.99-stand*.58+jitter()-collapse*1.79,2.51+.19*stand+Math.sin(flip*PI)*.41+jitter());
  camera.rotation.set(-.494-.012*angleY+.363*stand+jitter()+collapse*.32-topple*.29+(f?-.056:.098)*smirk+.085*focus,.021*angleX+.176*dodge,.09*dodge+jitter()+collapse*.83,'YXZ');
  const bounce=Math.sin(PI*clamp((elapsed-.44)/.61));
  const approach=smooth((elapsed-1.5)/.98);
  foe.position.set(f?.114*Math.sin(now*3.7)+winding*f.arm*.21:0,
    1.22+.03*ha+.022*breathe+.24*stand-.15*bounce+.03*strike-.13*stun-topple*.95,-1.73+approach*(2.14-portrait*.51)+strike*.29-.15*recoil-topple*.64);
  body.rotation.x=.048+.12*bounce-.094*recoil+.15*stun-topple*1.52;
  body.rotation.y=f?-.22*winding*f.arm:.063*Math.sin(now*1.36);
  if(calm){
    // The shoulders follow the head, and a fright knocks him back.
    body.rotation.y+=.2*gaze.a;body.rotation.x-=.11*jolt.a+.05*fear;foe.position.z-=.09*jolt.a+.04*fear;foe.position.y+=.03*jolt.a;
  }
  head.rotation.set(.048-.202*ha-.093*smirk+.047*cross+.027*breathe-.23*recoil+.37*stun+onTitle*(1-stare)*.14*angleY+(mode==='cards'?.05*(1-stare):0)-.19*stare,
    // On the title screen his face follows the pointer.
    (1-stare)*(-.07*angleX+onTitle*.5*(angleX-(tall?0:.42)))+.089*smirk,
    (-.06+.049*Math.sin(now*1.45))*(1-.7*stare)+.04*cross*Math.sin(now*33)+.174*stun+.197*smirk+.056*ha+.13*lick*Math.sin(now*9));
  eyes.forEach((eye,i)=>{
    const d=i?1:-1;
    laughEyes[i].visible=grinPose>.46||(!i&&smirk>.5);
    eye.visible=!laughEyes[i].visible;
    eye.scale.y=(now%4.2<.105&&now>.1&&!cross?.08:1)*(1-.49*recoil-.31*smirk+.32*irk);
    // Pupils drop to his cards while he plays and come up to meet the player.
    const glance=mode==='cards'?1-stare:0;
    eye.children[2].position.y=.007-.011*glance;eye.children[3].position.y=.02-.011*glance;
    brows[i].rotation.z=d*(.277+.14*angry+.24*irk-(i?.46:.22)*smirk+.025*breathe)-d*(i?.16:0)*lick;
    brows[i].position.y=.074+(i?.06:.027)*smirk+.013*ha;
    whiskers[i].rotation.z=d*(.54*smirk+.094*ha);
    whiskers[i].position.y=-.197+.014*smirk;
  });
  fury.visible=mode==='rage'?elapsed<1.8:irk>.05;
  fury.scale.setScalar(cross*(1.18+.22*Math.sin(now*21)));
  eyeLight.color.set(cross>.4?0xffdbb7:0xffedcf);
  mouth.visible=smirk<.18;grin.visible=!mouth.visible;
  const speaking=calm&&now<spokenUntil;
  mouth.scale.y=1+angry*.39+irk*.9+bounce*2+(speaking?(1.5+1.9*irk)*Math.abs(Math.sin(now*13)*Math.sin(now*5.3)):0);
  grin.scale.x=.62+.38*smirk;
  const gape=ha+.23*grinPose+.3*lick;
  tongueOut.visible=lick>.02;tongueOut.scale.set(.7+.3*lick,lick,1);
  tongueOut.rotation.z=.2*lick*Math.sin(now*9+1);
  for(const part of [laughMouth,tongue]){
    part.scale.y=1+gape*.5;part.position.y=-.033*gape;
  }
  jaw.position.y=-.039*smirk-.045*gape;
  backs.visible=mode==='cards'||seated()||mode==='end'&&!fight;
  backs.position.y=.177;
  body.updateWorldMatrix(true,false);
  if(tossTime<0)aboveWood(backs.position,.285);
  for(const arm of arms){
    const {d}=arm;
    const wind=f&&f.arm===d?winding:0;
    const reach=f?(now-f.enemyHit<.33?-f.arm:f.arm)===d?strike:0:0;
    const cover=f&&mode==='fight'&&f.guard>now?1:0;
    const heave=Math.sin(PI*clamp((elapsed-.65)/.88));
    const a=new T.Vector3(d*.42,.063,0),b=new T.Vector3(d*(.644+.25*wind),-.23+.37*heave,.297+.52*reach);
    const spacing=mix(.15+.032*s.p[JALI].hand.length,.378,angry);
    const c=new T.Vector3(d*(spacing+.402*bounce+.41*heave+.235*wind-.197*cover-.44*reach),
      -.115-.1*bounce+1.06*heave+stand*(.48+.12*breathe*d+.222*cover+.19*wind-.35*stun)+.44*reach,
      .608+.126*bounce+.144*stand+.72*reach-.34*wind);
    if(!f){
      // Draw both wrists out to the rear edge before the tabletop swings up.
      const pull=smooth((elapsed-.43)/.34)*(1-smooth((elapsed-1.3)/.37));
      c.z-=.65*pull;b.z-=.34*pull;
      if(tossTime<0){
        aboveWood(a,.19);aboveWood(b,.19);aboveWood(c,.253);
      }
    }
    const end=aimFist(arm,b,c,mix(.3,.62,Math.max(reach,.55*stand)));
    if(!f&&tossTime<0)aboveWood(end,.1);
    linkArm(arm,a,b,end);
  }
  gloves.forEach((g,i)=>{
    const d=i?1:-1,ext=f&&f.side===d?punch:0;
    const span=Math.min(.49,camera.aspect*.427);
    g.visible=stand>.53;
    g.position.set(d*(span*(1-.62*ext)-guard*span*.61),-.37+.027*breathe*d+ext*.417+guard*.323-.52*(1-stand)-fall*.43,-.9-ext*.77+guard*.09);
    g.rotation.z=d*(.17+.13*breathe)-ext*d*.77;
    g.scale.setScalar(1.1-.17*portrait);
  });
  rack.visible=elapsed<.68&&!f&&!seated();
  animateHand(dt,now,sel);
  poseDraw();
  if(targets.length)projectTargets();
  drawDrag();
  showHands();
  light.intensity=4.3+.27*Math.sin(now*13)+angry*1.4;
  animateToys(dt);
  animateEvents(dt);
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
resize();reset();showTitle();
requestAnimationFrame(frame);
