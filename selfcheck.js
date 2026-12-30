// Run with node selfcheck.js
const {newGame,nextRound,legalMoves,play,pass,aiMove,pips,HAND_SIZE} = require('./rules');
const assert = require('node:assert/strict');

function table(a,b,ends){
  const s=newGame();
  s.turn=0;
  s.p[0].hand=a;s.p[1].hand=b;s.ends=ends;s.chain=[ends];
  return s;
}

const s=table([[0,5],[4,5],[2,3]],[[0,6],[3,3]],[0,4]);
assert.equal(pass(s),false);
assert.equal(play(s,{ti:2,end:0}),false);
assert.deepEqual(legalMoves(s),[{ti:0,end:0},{ti:1,end:1}]);
assert.ok(play(s,{ti:0,end:0}));
assert.deepEqual(s.chain,[[5,0],[0,4]]);
assert.ok(pass(s));
assert.deepEqual(legalMoves(s),[{ti:0,end:0},{ti:0,end:1}]);
assert.ok(play(s,{ti:0,end:1}));
assert.deepEqual(s.ends,[5,5]);
assert.equal(s.passes,0);
assert.ok(pass(s));
assert.ok(pass(s));
assert.equal(s.winner,0);
assert.equal(s.phase,'over');
assert.equal(pass(s),false);

const draw=table([[0,6]],[[3,3]],[1,2]);
pass(draw);pass(draw);
assert.equal(draw.phase,'draw');
nextRound(draw);
assert.ok(draw.p[draw.turn].hand.includes(draw.opener));
assert.deepEqual(draw.chain,[]);
assert.equal(draw.passes,0);

const last=table([[4,4]],[[1,1]],[4,2]);
assert.ok(play(last,{ti:0,end:0}));
assert.equal(last.winner,0);
assert.equal(last.phase,'over');
assert.equal(play(last,{ti:0,end:0}),false);

for(let k=0;k<500;k++){
  const game=newGame();
  const dealt=game.p.flatMap(p=>p.hand);
  assert.equal(dealt.length,14);
  assert.equal(new Set([...dealt,...game.reserve].map(String)).size,28);
  assert.equal(legalMoves(game).length,1);
  const doubles=dealt.filter(([a,b])=>a===b);
  if(doubles.length)assert.deepEqual(game.opener,doubles.sort((a,b)=>b[0]-a[0])[0]);
  else assert.equal(pips([game.opener]),Math.max(...dealt.map(t=>pips([t]))));
  assert.equal(new Set(dealt.map(String)).size,2*HAND_SIZE);
  for(let i=0;game.phase==='play';i++){
    assert.ok(i<4*HAND_SIZE);
    const move=aiMove(game);
    assert.ok(move?play(game,move):pass(game));
    const c=game.chain;
    for(let j=1;j<c.length;j++)assert.equal(c[j-1][1],c[j][0]);
    assert.deepEqual(game.ends,[c[0][0],c.at(-1)[1]]);
    assert.equal(c.length+game.p[0].hand.length+game.p[1].hand.length,2*HAND_SIZE);
  }
  const [a,b]=game.p.map(p=>pips(p.hand));
  if(game.passes===2)assert.equal(game.winner,a===b?null:a<b?0:1);
  else assert.equal(game.p[game.winner].hand.length,0);
}
console.log('selfcheck OK');
