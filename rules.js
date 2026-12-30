'use strict';
// Two-player block dominoes. Side 0 is the player, side 1 is the computer.
const NAMES = ['KAMU', 'BANG JALI'];
const HAND_SIZE = 7;

function pips(hand) {
  return hand.reduce((sum, [a,b]) => sum+a+b, 0);
}

function newGame(rng = Math.random) {
  const s = { rng, round:0, p:[{},{}] };
  nextRound(s);
  return s;
}

function nextRound(s) {
  const deck = [];
  for (let a=0; a<=6; a++) for (let b=a; b<=6; b++) deck.push([a,b]);
  for (let i=deck.length-1; i>0; i--) {
    const j = Math.floor(s.rng()*(i+1));
    [deck[i],deck[j]] = [deck[j],deck[i]];
  }
  for (const p of s.p) p.hand = deck.splice(0,HAND_SIZE);
  s.reserve = deck;
  // House rule for two seats. Open with the highest double actually dealt.
  const rank=([a,b])=>a===b ? 100+a : (a+b)*7+b;
  s.opener=s.p.flatMap(p=>p.hand).sort((a,b)=>rank(b)-rank(a))[0];
  s.turn=s.p[1].hand.includes(s.opener)?1:0;
  s.round++;
  s.chain = [];
  s.ends = null;
  s.passes = 0;
  s.phase = 'play';
  s.winner = null;
  s.message = NAMES[s.turn]+' MAIN DULU';
}

function legalMoves(s, side=s.turn) {
  const moves = [];
  if (s.phase!=='play') return moves;
  s.p[side].hand.forEach((tile,ti) => {
    if (!s.ends) {
      if(tile===s.opener)moves.push({ti,end:0});
    }
    else s.ends.forEach((value,end) => {
      if (tile.includes(value)) moves.push({ti,end});
    });
  });
  return moves;
}

function play(s, {ti,end}) {
  if (!legalMoves(s).some(m=>m.ti===ti && m.end===end)) return false;
  const hand = s.p[s.turn].hand;
  const [tile] = hand.splice(ti,1);
  const placed = tile.slice();
  if (s.ends && placed[1-end]!==s.ends[end]) placed.reverse();
  if (end===0) s.chain.unshift(placed);
  else s.chain.push(placed);
  s.ends = [s.chain[0][0],s.chain.at(-1)[1]];
  s.passes = 0;
  s.message = NAMES[s.turn]+'  ['+tile.join(' | ')+']';
  if (hand.length===0) {
    s.winner = s.turn;
    s.phase = 'over';
    s.message = 'KARTU '+NAMES[s.turn]+' HABIS';
  } else s.turn = 1-s.turn;
  return true;
}

function pass(s) {
  if (s.phase!=='play' || legalMoves(s).length) return false;
  s.message = NAMES[s.turn]+' PAS';
  if (++s.passes===2) {
    const [a,b] = s.p.map(p=>pips(p.hand));
    s.message = 'GAPLE  ·  '+a+' − '+b+' TITIK';
    if (a===b) {
      s.phase = 'draw';
      s.message += '  ·  SERI';
    } else {
      s.phase = 'over';
      s.winner = a<b ? 0 : 1;
    }
  } else s.turn = 1-s.turn;
  return true;
}

// Shed high totals first to reduce the risk of a blocked hand.
function aiMove(s) {
  const hand = s.p[s.turn].hand;
  return legalMoves(s).sort((a,b)=>pips([hand[b.ti]])-pips([hand[a.ti]]))[0];
}

if (typeof module!=='undefined') module.exports = {newGame,nextRound,legalMoves,play,pass,aiMove,pips,HAND_SIZE};
