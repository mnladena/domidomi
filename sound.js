'use strict';
// One context and one ambient loop for the lifetime of the page.
const sfx=(()=>{
  const button=document.getElementById('audioToggle');
  const Audio=window.AudioContext||window.webkitAudioContext;
  const active=new Set();
  let ctx,master,buffer,ambience,muted=false,busy=false,firstCue='deal';
  try{muted=localStorage.getItem('gapleMuted')==='1'}catch{}
  function sync(){
    button.setAttribute('aria-pressed',String(!muted));
    button.title=muted?'Aktifkan suara (M)':'Matikan suara (M)';
    if(master)master.gain.setTargetAtTime(muted||document.hidden?0:.86,ctx.currentTime,.012);
  }
  function silence(){
    for(const src of active)src.stop();
    active.clear();
  }
  function play(name,volume=1,rate=1,pan=0,delay=0){
    const loop=name==='night';
    if(!loop&&(muted||document.hidden))return;
    if(!buffer){
      if(ctx)firstCue=name;
      return;
    }
    const [offset,length]=soundClips[name],src=ctx.createBufferSource(),gain=ctx.createGain();
    src.buffer=buffer;src.playbackRate.value=rate;
    gain.gain.value=volume;
    src.connect(gain);
    if(pan&&ctx.createStereoPanner){
      const p=ctx.createStereoPanner();p.pan.value=Math.max(-1,Math.min(pan,1));
      gain.connect(p).connect(master);
    }else gain.connect(master);
    if(loop){
      ambience=gain;src.loop=true;src.loopStart=offset;src.loopEnd=offset+length;
      src.start(0,offset);
    }else{
      active.add(src);src.onended=()=>active.delete(src);
      src.start(ctx.currentTime+delay,offset,length+.035);
    }
  }
  function unlock(){
    if(!Audio||muted||document.hidden)return;
    try{
      if(!ctx){
        ctx=new Audio();master=ctx.createGain();master.connect(ctx.destination);sync();
        const bytes=Uint8Array.from(atob(soundData),ch=>ch.charCodeAt(0));
        ctx.decodeAudioData(bytes.buffer,data=>{
          buffer=data;
          play('night',0);sceneLevel(busy);
          if(!busy&&firstCue)play(firstCue,.51);
        },()=>button.hidden=true);
      }
      if(ctx.state!=='running')ctx.resume().catch(()=>{});
    }catch{button.hidden=true}
  }
  function sceneLevel(battle){
    busy=battle;
    if(ambience)ambience.gain.setTargetAtTime(battle?.078:.18,ctx.currentTime,.32);
  }
  function toggle(){
    muted=!muted;
    try{localStorage.setItem('gapleMuted',muted?'1':'0')}catch{}
    sync();
    if(muted){silence();firstCue=null}
    else{unlock();play('lift',.42)}
  }
  button.hidden=!Audio;
  button.onclick=toggle;
  sync();
  for(const type of ['pointerdown','touchend','keydown'])addEventListener(type,e=>{
    if(!button.contains(e.target)&&e.code!=='KeyM')unlock();
  },true);
  addEventListener('keydown',e=>{
    if(e.code==='KeyM'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.repeat)toggle();
  });
  document.addEventListener('visibilitychange',()=>{
    sync();
    if(!ctx)return;
    if(document.hidden)ctx.suspend().catch(()=>{});
    else unlock();
  });
  const vary=()=>.94+Math.random()*.12;
  return {
    play,sceneLevel,
    reset(){silence();sceneLevel(false);play('deal',.5,vary())},
    lift(pan){play('lift',.42,vary(),pan)},
    drop(x,strength,stack){
      const pan=x*.28;
      play('card',strength*(stack?.86:.68),vary()*(stack?.88:1),pan);
      play(stack?'tap':'knock',strength*(stack?.23:.42),vary()*(stack?1.22:1.05),pan);
    },
    pass(){play('tap',.54);play('knock',.59,1,0,.19)},
    flip(){play('block',.76,.68);play('deal',.55,1.24,.32,.06);play('swing',.41,.55,.38)},
    hit(side){play('punch',.92,vary(),side*.24)},
    swing(side){play('swing',.32,2.65,side*.33)},
    laugh(){silence();sceneLevel(false);play('laugh',.75)}
  };
})();
