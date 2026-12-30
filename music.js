'use strict';
// Three original loops, synthesised once each: a bright gambang tune for the title,
// a slow keroncong for the card table, and pencak silat drums with a reed pipe for
// the duel. Notes are [beat, MIDI note, beats].
const TUNE_RATE=22050;
// Self-contained, because its source also runs inside a worker.
function composeTune(name,rate){
  const tunes={
    slow:{bpm:69,bars:16,play({pluck,bass,flute,shaker}){
      const C=[48,60,64,67],A7=[45,61,64,67],Dm=[50,62,65,69],G7=[43,59,62,65],F=[41,60,65,69],Fm=[41,60,65,68],D7=[50,60,66,69];
      const chords=[C,A7,Dm,G7,C,F,G7,C,F,Fm,C,A7,D7,G7,[C,F],[C,G7]];
      chords.forEach((bar,i)=>{
        for(let half=0;half<2;half++){
          const [root,...notes]=Array.isArray(bar[0])?bar[half]:bar,at=i*4+half*2;
          bass(at,half&&!Array.isArray(bar[0])?root+(root>45?-5:7):root,1.7,.5);
          // Rolling guitar, with the small keroncong lute answering off the beat.
          [0,1,2,1].forEach((n,k)=>pluck(at+k*.5,notes[n],.2,.9955));
          for(const off of [.5,1.5])notes.forEach((n,k)=>pluck(at+off+k*.02,n+12,.075,.975));
          shaker(at+1,.035);
        }
      });
      const tune=[[[0,76,1.5],[1.5,74,.5],[2,72,2]],[[0,73,1],[1,76,1],[2,69,2]],[[0,77,1.5],[1.5,76,.5],[2,74,2]],[[0,71,1],[1,74,1],[2,67,1.5]],
        [[.5,67,.5],[1,72,1],[2,76,1.5],[3.5,79,.5]],[[0,81,1.5],[1.5,79,.5],[2,77,2]],[[0,74,1],[1,77,.5],[1.5,76,.5],[2,74,1],[3,71,1]],[[0,72,3]],
        [[0,69,1],[1,72,1],[2,77,2]],[[0,80,1],[1,77,1],[2,72,2]],[[0,79,1.5],[1.5,76,.5],[2,72,2]],[[0,73,1],[1,76,1],[2,79,2]],
        [[0,78,1.5],[1.5,76,.5],[2,74,1],[3,72,1]],[[0,71,1],[1,74,1],[2,77,2]],[[0,76,1],[1,72,1],[2,69,1],[3,72,1]],[[0,72,2.5]]];
      // The flute sings the first half, a guitar takes over the second.
      tune.forEach((bar,i)=>bar.forEach(([b,n,len])=>i<8?flute(i*4+b,n,len,.2):pluck(i*4+b,n,.34,.9965)));
    }},
    title:{bpm:104,bars:16,play({wood,bass,flute,drum,slap,shaker}){
      const roots=[48,48,53,55,48,45,53,55,53,55,48,45,53,55,48,48],scale=[60,62,64,67,69,72,74,76];
      const runs=[[0,2,4,2,5,4,2,3],[3,5,4,2,4,3,2,1]];
      const lead=[[[0,72,.5],[.5,74,.5],[1,76,1],[2,79,1],[3,76,1]],[[0,81,1],[1,79,.5],[1.5,76,.5],[2,79,1.8]],
        [[0,81,.5],[.5,84,.5],[1,81,1],[2,79,.5],[2.5,76,.5],[3,72,1]],[[0,74,1],[1,76,.5],[1.5,74,.5],[2,74,1.8]],
        [[0,72,.5],[.5,74,.5],[1,76,1],[2,79,1],[3,81,1]],[[0,84,1],[1,81,.5],[1.5,79,.5],[2,76,1.8]],
        [[0,81,.5],[.5,79,.5],[1,76,1],[2,74,.5],[2.5,76,.5],[3,74,1]],[[0,74,.5],[.5,76,.5],[1,79,1],[2,74,1.8]],
        [[0,81,1.5],[1.5,84,.5],[2,81,1],[3,79,1]],[[0,79,1.5],[1.5,81,.5],[2,79,1],[3,74,1]],[[0,76,1],[1,79,1],[2,84,1.8]],
        [[0,81,.5],[.5,79,.5],[1,76,.5],[1.5,74,.5],[2,76,1.8]],[[0,81,1],[1,79,1],[2,81,1],[3,84,1]],
        [[0,86,1],[1,84,.5],[1.5,81,.5],[2,79,1.8]],[[0,76,.5],[.5,79,.5],[1,76,.5],[1.5,74,.5],[2,72,1.8]],[]];
      for(let i=0;i<16;i++){
        const at=i*4;
        bass(at,roots[i],.9,.42);bass(at+1.5,roots[i],.4,.28);bass(at+2,roots[i]+7,.9,.36);
        runs[i%2].forEach((n,k)=>wood(at+k*.5,scale[n],k%2?.13:.19));
        lead[i].forEach(([b,n,len])=>flute(at+b,n,len,.2));
        for(const b of [0,2,2.5])drum(at+b,.42);
        for(const b of i%4===3?[1,2.5,3,3.25,3.5]:[1,3])slap(at+b,.22);
        for(let b=0;b<4;b+=.5)shaker(at+b,b%1?.06:.03);
      }
    }},
    duel:{bpm:150,bars:16,play({bass,reed,drum,slap,shaker,gong}){
      const theme=[[[0,74,.5],[.5,75,.5],[1,78,.5],[1.5,75,.5],[2,74,1],[3,69,.5],[3.5,72,.5]],[[0,74,.5],[.5,74,.5],[1,75,.25],[1.25,74,.25],[1.5,72,.5],[2,74,1.8]],
        [[0,81,.5],[.5,79,.5],[1,78,.5],[1.5,79,.5],[2,78,.5],[2.5,75,.5],[3,74,1]],[[0,75,.5],[.5,78,.5],[1,75,.5],[1.5,72,.5],[2,74,1.8]]];
      for(let i=0;i<16;i++){
        const at=i*4,pause=i>=8&&i<12;
        if(i%4===0)gong(at,.5);
        for(const [b,n] of [[0,38],[.5,38],[1,50],[1.5,38],[2,39],[2.5,38],[3,45],[3.5,48]])bass(at+b,n,.42,i%4===3&&b>=2?.34:.44);
        for(const b of pause?[0,.5,1.5,2,2.25,2.75,3.25,3.5]:[0,.75,1.5,2,2.75])drum(at+b,.8);
        for(const b of i%4===3?[1,2.5,3,3.25,3.5,3.75]:[1,1.75,2.5,3,3.5])slap(at+b,.42);
        for(let b=0;b<4;b+=.5)shaker(at+b,b%1?.1:.05);
        if(pause){for(const b of [0,1.5])reed(at+b,i%2?75:74,.4,.2)}
        else theme[i%4].forEach(([b,n,len])=>reed(at+b,n,len,.24));
      }
    }}
  };
  const {bpm,bars,play}=tunes[name],beat=60/bpm,size=Math.round(bars*4*beat*rate),out=new Float32Array(size);
  let seed=11;
  const noise=()=>(seed=seed*16807%2147483647)/1073741824-1;
  const hertz=n=>440*2**((n-69)/12);
  // Tails wrap round to the start, so the loop has no seam.
  const add=(at,seconds,sample)=>{
    const start=Math.round(at*beat*rate),n=Math.floor(seconds*rate);
    for(let i=0;i<n;i++)out[(start+i)%size]+=sample(i/rate,i)*Math.min(1,(n-i)/200);
  };
  const tone=(f,t)=>Math.sin(2*Math.PI*f*t);
  play({
    // Karplus-Strong string: a burst of noise circling a damped delay line.
    pluck(at,note,level,damping){
      const period=rate/hertz(note)-.5,whole=Math.floor(period),part=period-whole;
      const line=Float32Array.from({length:whole+3},noise),len=line.length;
      add(at,damping>.99?2.6:.5,(t,i)=>{
        const a=line[(i+2)%len],b=line[(i+1)%len],c=line[i%len];
        const v=damping*.5*((1-part)*(a+b)+part*(b+c));
        line[(i+whole+2)%len]=v;
        return v*level*Math.min(1,t*500);
      });
    },
    bass(at,note,beats,level){
      const f=hertz(note),len=beats*beat;
      add(at,len+.12,t=>level*Math.min(1,t*160)*Math.exp(-2.1*t/len)*Math.min(1,Math.max(0,(len+.12-t)*12))*(tone(f,t)+.42*tone(2*f,t)+.16*tone(3*f,t)));
    },
    // Struck wooden bar, as on a gambang.
    wood(at,note,level){
      const f=hertz(note);
      add(at,.6,t=>level*Math.min(1,t*900)*(Math.exp(-t*9)*tone(f,t)+.4*Math.exp(-t*26)*tone(3.9*f,t)));
    },
    flute(at,note,beats,level){
      const f=hertz(note),len=beats*beat*.96;
      let phase=0,air=0;
      add(at,len+.16,t=>{
        phase+=2*Math.PI*f*(1+.0055*Math.sin(33*t)*Math.min(1,t*1.8))/rate;
        air+=(noise()-air)*.3;
        return level*Math.min(1,t*14)*Math.min(1,Math.max(0,(len+.16-t)*7))*(Math.sin(phase)+.2*Math.sin(2*phase)+.05*Math.sin(3*phase)+.07*air);
      });
    },
    reed(at,note,beats,level){
      const f=hertz(note),len=beats*beat*.92;
      let phase=0,low=0;
      add(at,len+.05,t=>{
        // Slide up into each note, then a wide vibrato on the long ones.
        phase=(phase+f*(1-.035*Math.exp(-t*45)+.009*Math.sin(41*t)*Math.min(1,t*2.5))/rate)%1;
        low+=((phase<.32?1:-.47)-low)*.42;
        return level*Math.min(1,t*90)*Math.min(1,Math.max(0,(len+.05-t)*24))*low;
      });
    },
    drum(at,level){
      let phase=0;
      add(at,.32,t=>{phase+=2*Math.PI*(68+110*Math.exp(-t*38))/rate;return level*Math.exp(-t*11)*Math.sin(phase)+level*.25*Math.exp(-t*190)*noise()});
    },
    slap(at,level){
      let low=0;
      add(at,.13,t=>{const n=noise();low+=(n-low)*.35;return level*Math.exp(-t*42)*(.75*(n-low)+tone(415,t)*.6)});
    },
    shaker(at,level){
      let low=0;
      add(at,.07,t=>{const n=noise();low+=(n-low)*.6;return level*Math.min(1,t*300)*Math.exp(-t*60)*(n-low)});
    },
    gong(at,level){
      add(at,3.2,t=>level*Math.min(1,t*200)*Math.exp(-t*1.5)*(tone(73.4,t)+.5*tone(110.8,t)*Math.exp(-t)+.3*tone(174,t)*Math.exp(-t*2.2)));
    }
  });
  const peak=out.reduce((m,v)=>Math.max(m,Math.abs(v)),0);
  return out.map(v=>v*.9/peak);
}
// Composing takes a moment, so it happens off the main thread. A blob worker also
// starts from a page opened as a plain file.
function renderTune(name){
  return new Promise(done=>{
    const direct=()=>done(composeTune(name,TUNE_RATE));
    try{
      const url=URL.createObjectURL(new Blob([composeTune+';onmessage=e=>{const x=composeTune(...e.data);postMessage(x,[x.buffer])}']));
      const worker=new Worker(url);
      worker.onmessage=e=>{done(e.data);worker.terminate();URL.revokeObjectURL(url)};
      worker.onerror=direct;
      worker.postMessage([name,TUNE_RATE]);
    }catch{direct()}
  });
}
if(typeof module!=='undefined')module.exports={composeTune,TUNE_RATE};
