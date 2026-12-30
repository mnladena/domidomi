'use strict';
// One context and one ambient loop for the lifetime of the page.
const sfx=(()=>{
  const button=document.getElementById('audioToggle');
  const Audio=window.AudioContext||window.webkitAudioContext;
  const active=new Set();
  let ctx,master,buffer,ambience,tune,wanted,muted=false,busy=false,firstCue='deal';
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
    const [offset,length]=soundClips[name]??[0,.4],src=ctx.createBufferSource(),gain=ctx.createGain();
    src.buffer=name==='slam'?slamBuffer():buffer;src.playbackRate.value=rate;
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
  // A card slapped flat on a wooden table: a sharp crack, the thump of the board
  // and a short knock from the wood.
  let slammed;
  function slamBuffer(){
    if(slammed)return slammed;
    const rate=ctx.sampleRate,wave=new Float32Array(Math.ceil(rate*.42));
    let low=0,phase=0;
    for(let i=0;i<wave.length;i++){
      const t=i/rate,n=Math.random()*2-1;
      low+=(n-low)*.22;phase+=2*Math.PI*(82+120*Math.exp(-t*55))/rate;
      wave[i]=Math.tanh(1.7*((n-low)*.75*Math.exp(-t*115)+low*1.5*Math.exp(-t*42)+Math.sin(phase)*.8*Math.exp(-t*20)+Math.sin(2*Math.PI*415*t)*.28*Math.exp(-t*48)))*Math.min(1,t*4000)*.85;
    }
    slammed=ctx.createBuffer(1,wave.length,rate);slammed.copyToChannel(wave,0);
    return slammed;
  }
  function unlock(){
    if(!Audio||muted||document.hidden)return;
    try{
      if(!ctx){
        ctx=new Audio();master=ctx.createGain();master.connect(ctx.destination);sync();
        const bytes=Uint8Array.from(atob(soundData),ch=>ch.charCodeAt(0));
        ctx.decodeAudioData(bytes.buffer,data=>{
          buffer=data;
          play('night',0);sceneLevel(busy);music(wanted);
          // Have the later tunes ready before they are needed.
          compose('title').then(()=>compose('slow')).then(()=>compose('duel'));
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
  // One tune at a time: null, 'title', 'slow' or 'duel'. Each is composed once and then looped.
  const composed={};
  const compose=name=>composed[name]??=renderTune(name).then(data=>{
    const b=ctx.createBuffer(1,data.length,TUNE_RATE);b.copyToChannel(data,0);return b;
  });
  function music(name){
    wanted=name;
    if(!ctx||tune?.name===name)return;
    if(tune){
      tune.gain.gain.setTargetAtTime(0,ctx.currentTime,.28);
      tune.src.stop(ctx.currentTime+1.8);tune=null;
    }
    if(!name)return;
    compose(name).then(b=>{
      if(wanted!==name||tune)return;
      const src=ctx.createBufferSource(),gain=ctx.createGain();
      src.buffer=b;src.loop=true;gain.gain.value=0;
      gain.gain.setTargetAtTime(name==='slow'?.3:.42,ctx.currentTime,name==='slow'?.9:.05);
      src.connect(gain).connect(master);src.start();
      tune={name,src,gain};
    });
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
  // Browsers that allow sound straight away play the title tune at once. Others
  // keep the context waiting for the first tap or key.
  unlock();
  const vary=()=>.94+Math.random()*.12;
  return {
    play,sceneLevel,music,
    reset(){silence();sceneLevel(false);music('slow');play('deal',.5,vary())},
    lift(pan){play('lift',.42,vary(),pan)},
    drop(x,strength,stack){
      const pan=x*.28;
      play('slam',strength*(stack?.62:.8),vary()*(stack?1.14:1),pan);
      play('card',strength*.5,vary()*(stack?.88:1),pan);
    },
    pass(){play('tap',.54);play('knock',.59,1,0,.19)},
    flip(){play('block',.76,.68);play('deal',.55,1.24,.32,.06);play('swing',.41,.55,.38)},
    hit(side){play('punch',.92,vary(),side*.24)},
    swing(side){play('swing',.32,2.65,side*.33)},
    laugh(){silence();sceneLevel(false);music(null);play('laugh',.75)}
  };
})();
