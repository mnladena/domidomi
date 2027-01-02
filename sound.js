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
    const [offset,length]=synths[name]?[0,synths[name][0]]:soundClips[name],src=ctx.createBufferSource(),gain=ctx.createGain();
    src.buffer=synths[name]?synth(name):buffer;src.playbackRate.value=rate;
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
      return src;
    }
  }
  // A card slapped flat on a wooden table: a sharp crack, the thump of the board
  // and a short knock from the wood.
  let low=0,phase=0;
  const clamp01=v=>Math.max(0,Math.min(v,1));
  const synths={
    slam:[.42,(t,n,rate)=>{
      low+=(n-low)*.22;phase+=2*Math.PI*(82+120*Math.exp(-t*55))/rate;
      return Math.tanh(1.7*((n-low)*.75*Math.exp(-t*115)+low*1.5*Math.exp(-t*42)+Math.sin(phase)*.8*Math.exp(-t*20)+Math.sin(2*Math.PI*415*t)*.28*Math.exp(-t*48)))*Math.min(1,t*4000)*.85;
    }],
    // A cat fight: a wailing voice that opens and closes, and a spit of noise.
    yowl:[.95,(t,n,rate)=>{
      const open=Math.sin(Math.PI*t/.95);
      phase+=2*Math.PI*(430+390*open**2+26*Math.sin(t*46))/rate;
      return Math.tanh(1.6*(Math.sin(phase)+.6*open*Math.sin(2*phase)+.45*open*Math.sin(3*phase)+.1*n))*open**.6*.55;
    }],
    hiss:[.55,(t,n)=>{low+=(n-low)*.45;return (n-low)*Math.min(1,t*30)*Math.exp(-t*6)*.8}],
    // Breathing in, the palate flutters. Breathing out is a soft whistle.
    snore:[2.9,(t,n,rate)=>{
      const k=clamp01(t/1.3),out=clamp01((t-1.65)/1.15);
      low+=(n-low)*.16;phase+=2*Math.PI*(out?520-170*out:34+9*Math.sin(t*5))/rate;
      const flutter=Math.max(0,Math.sin(phase))**3;
      return k<1?Math.tanh(2.4*low*(.25+2.2*flutter)+.35*flutter*Math.sin(2*Math.PI*118*t))*Math.sin(Math.PI*k)**.7*.75:
        (low*.5+.1*Math.sin(phase))*Math.sin(Math.PI*out);
    }],
    // A loose contact: mains hum with crackling on top.
    zap:[.2,(t,n)=>Math.tanh(3*Math.sin(2*Math.PI*100*t)+1.6*n*(Math.sin(2*Math.PI*61*t)>.3))*Math.min(1,t*300)*Math.exp(-t*17)*.6],
    // A distant impact that keeps rumbling.
    boom:[3.2,(t,n,rate)=>{
      low+=(n-low)*.018;phase+=2*Math.PI*(34+46*Math.exp(-t*5))/rate;
      return Math.tanh(2.2*(low*5*Math.exp(-t*1.3)+Math.sin(phase)*Math.exp(-t*2.1)))*Math.min(1,t*60)*Math.min(1,(3.2-t)*3)*.8;
    }]
  };
  const made={};
  function synth(name){
    if(made[name])return made[name];
    const [seconds,sample]=synths[name],rate=ctx.sampleRate,wave=new Float32Array(Math.ceil(rate*seconds));
    low=phase=0;
    for(let i=0;i<wave.length;i++)wave[i]=sample(i/rate,Math.random()*2-1,rate);
    made[name]=ctx.createBuffer(1,wave.length,rate);made[name].copyToChannel(wave,0);
    return made[name];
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
