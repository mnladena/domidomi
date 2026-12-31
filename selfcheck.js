// Run with node selfcheck.js
const {newGame,nextRound,redeal,legalMoves,stray,play,draw,pass,aiMove,pips,LIMIT} = require('./rules');
const assert = require('node:assert/strict');

function table(hands,ends,turn=0,reserve=[]){
  const s=newGame();
  s.reserve=reserve;
  s.turn=turn;
  s.p.forEach((p,i)=>p.hand=hands[i]);s.ends=ends;s.chain=[ends];
  return s;
}

// Matching and orientation.
const s=table([[[0,5],[4,5],[2,3]],[[0,6],[3,3]]],[0,4]);
assert.equal(pass(s),false);
assert.equal(play(s,{ti:2,end:0}),false);
assert.deepEqual(legalMoves(s),[{ti:0,end:0},{ti:1,end:1}]);
assert.ok(play(s,{ti:0,end:0}));
assert.deepEqual(s.chain,[[5,0],[0,4]]);
assert.equal(s.turn,1);
assert.ok(pass(s));
assert.deepEqual([...s.p[1].lacks],[5,4]);
assert.ok(play(s,{ti:0,end:0}));
assert.deepEqual(s.ends,[4,4]);
assert.equal(s.passes,0);
const last=table([[[4,4]],[[1,1]]],[4,2]);
assert.ok(play(last,{ti:0,end:0}));
assert.equal(last.winner,0);
assert.equal(last.phase,'over');
assert.deepEqual(last.p.map(p=>p.left),[0,2]);
assert.equal(play(last,{ti:0,end:0}),false);

// A stuck player draws from the pile until a card fits, and passes only once it is empty.
const d=table([[[1,1]],[[3,3]]],[0,4],0,[[4,6],[2,2]]);
assert.equal(pass(d),false);
assert.ok(draw(d));
assert.equal(d.turn,0);
assert.deepEqual(legalMoves(d),[]);
assert.ok(draw(d));
assert.deepEqual(d.p[0].hand,[[1,1],[2,2],[4,6]]);
assert.deepEqual([...d.p[0].lacks],[0,4]);
assert.equal(draw(d),false);
assert.ok(play(d,{ti:2,end:1}));
assert.equal(draw(d),false);
assert.ok(pass(d));

// A visitor plays from the pile without using up a turn.
const v=table([[[1,1]],[[3,3]]],[0,4],1,[[2,2],[4,6]]);
assert.deepEqual(stray(v),{tile:[4,6],end:1});
assert.deepEqual([v.ends,v.chain,v.reserve,v.turn],[[0,6],[[0,4],[4,6]],[[2,2]],1]);
assert.equal(stray(v),null);

// A round dealt again keeps the scores, the round number and the right to open.
for(let k=0;k<50;k++){
  const g=newGame();
  g.winner=1;g.p[0].total=12;nextRound(g);
  g.p[0].hand.pop();redeal(g);
  assert.deepEqual([g.round,g.p[0].total,g.p[0].hand.length,g.reserve.length,g.chain.length],[2,12,7,14,0]);
  if(g.p[1].hand.some(([a,b])=>a===b))assert.equal(g.turn,1);
}

// Two passes in a row block the round. Ties go to the lowest single card.
const block=hands=>{const g=table(hands,[0,0]);for(let i=0;i<2;i++){assert.equal(g.phase,'play');assert.ok(pass(g))}return g};
assert.equal(block([[[6,6]],[[1,4]]]).winner,1);
assert.equal(block([[[3,3]],[[1,1],[1,3]]]).winner,1);
assert.equal(block([[[2,2],[3,3]],[[1,3],[2,4]]]).winner,1);

// The winner opens with a double, otherwise the highest double dealt.
const isDouble=([a,b])=>a===b;
for(let k=0;k<500;k++){
  const g=newGame();
  for(const winner of [null,k%2]){
    if(winner!==null){g.winner=winner;nextRound(g)}
    const opens=legalMoves(g).map(({ti})=>g.p[g.turn].hand[ti]),dealt=g.p.flatMap(p=>p.hand),doubles=dealt.filter(isDouble);
    if(winner!==null&&g.p[winner].hand.some(isDouble)){
      assert.equal(g.turn,winner);assert.ok(opens.every(isDouble));
    }else{
      assert.equal(opens.length,1);
      if(doubles.length)assert.equal(opens[0][0]+opens[0][1],Math.max(...doubles.map(t=>pips([t]))));
      else assert.equal(pips(opens),Math.max(...dealt.map(t=>pips([t]))));
    }
  }
}

let rounds=0,blocked=0,drawn=0;const champions=[0,0];
for(let k=0;k<500;k++){
  const game=newGame();
  for(;;){
    rounds++;
    assert.equal(new Set([...game.reserve,...game.p.flatMap(p=>p.hand)].map(String)).size,28);
    const before=game.p.map(p=>p.total);
    for(let i=0;game.phase==='play';i++){
      assert.ok(i<60);
      const move=aiMove(game);
      if(!move&&draw(game))drawn++;else assert.ok(move?play(game,move):pass(game));
      const c=game.chain;
      for(let j=1;j<c.length;j++)assert.equal(c[j-1][1],c[j][0]);
      assert.deepEqual(game.ends,[c[0][0],c.at(-1)[1]]);
      assert.equal(new Set([...c.map(t=>[Math.min(...t),Math.max(...t)]),...game.reserve,...game.p.flatMap(p=>p.hand)].map(String)).size,28);
      const other=1-game.turn;
      for(const v of game.p[other].lacks)assert.ok(!game.p[other].hand.some(t=>t.includes(v)));
    }
    const left=game.p.map(p=>pips(p.hand));
    assert.equal(left[game.winner],Math.min(...left));
    if(game.passes===2)blocked++;else assert.equal(left[game.winner],0);
    assert.deepEqual(game.p.map(p=>p.total),before.map((v,i)=>v+left[i]));
    const totals=game.p.map(p=>p.total);
    assert.equal(game.champion!==null,Math.max(...totals)>=LIMIT);
    if(game.champion!==null){
      assert.equal(totals[game.champion],Math.min(...totals));champions[game.champion]++;break;
    }
    nextRound(game);
  }
}
// The music loops stay in range and join end to start without a click.
const {composeTune,TUNE_RATE}=require('./music');
for(const [name,seconds] of [['title',36],['slow',55],['duel',25]]){
  const wave=composeTune(name,TUNE_RATE);
  assert.ok(wave.length/TUNE_RATE>seconds);
  assert.ok(wave.every(v=>Math.abs(v)<=.901));
  assert.ok(Math.abs(wave[0]-wave.at(-1))<.15);
}
console.log('selfcheck OK',{roundsPerMatch:rounds/500,blocked:blocked/rounds,drawsPerRound:drawn/rounds,champions});
