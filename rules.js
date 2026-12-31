'use strict';
// Gaple for two. Seven cards each, the other fourteen form the pile to draw from.
const NAMES = ['KAMU', 'BANG JALI'];
const JALI = 1;
const HAND_SIZE = 7;
// Leftover pips add up over the rounds. The match ends once someone gets here.
const LIMIT = 30;

function pips(hand) {
  return hand.reduce((sum, [a,b]) => sum+a+b, 0);
}

function newGame(rng = Math.random) {
  const s = { rng, round:0, winner:null, champion:null, p:NAMES.map(()=>({total:0})) };
  nextRound(s);
  return s;
}

function nextRound(s) {
  s.previous = s.winner;
  const deck = [];
  for (let a=0; a<=6; a++) for (let b=a; b<=6; b++) deck.push([a,b]);
  for (let i=deck.length-1; i>0; i--) {
    const j = Math.floor(s.rng()*(i+1));
    [deck[i],deck[j]] = [deck[j],deck[i]];
  }
  // lacks: numbers a seat has shown it does not hold, by drawing or passing on them.
  for (const p of s.p) Object.assign(p,{hand:deck.splice(0,HAND_SIZE),lacks:new Set(),left:0});
  s.reserve = deck;
  s.round++;
  // The last winner opens a new round with any double. In the first round, or when
  // the winner has none, the highest double dealt opens, else the heaviest card.
  const isDouble = ([a,b]) => a===b;
  if (s.winner!==null && s.p[s.winner].hand.some(isDouble)) {
    s.turn = s.winner;
    s.opener = null;
  } else {
    const rank = t => (isDouble(t)?1000:0)+pips([t])*10+Math.min(...t);
    s.opener = s.p.flatMap(p=>p.hand).sort((a,b)=>rank(b)-rank(a))[0];
    s.turn = s.p.findIndex(p=>p.hand.includes(s.opener));
  }
  s.chain = [];
  s.ends = null;
  s.passes = 0;
  s.phase = 'play';
  s.winner = null;
  s.message = NAMES[s.turn]+' BUKA';
}

// Deal the current round again. The scores and the right to open stay as they were.
function redeal(s) {
  s.winner = s.previous;
  s.round--;
  nextRound(s);
}

function legalMoves(s, side=s.turn) {
  const moves = [];
  if (s.phase!=='play') return moves;
  s.p[side].hand.forEach((tile,ti) => {
    if (!s.ends) {
      if (s.opener ? tile===s.opener : tile[0]===tile[1]) moves.push({ti,end:0});
    }
    else s.ends.forEach((value,end) => {
      if (tile.includes(value)) moves.push({ti,end});
    });
  });
  return moves;
}

// Join a card to one end, turned so the matching side touches.
function lay(s, tile, end) {
  const placed = tile.slice();
  if (s.ends && placed[1-end]!==s.ends[end]) placed.reverse();
  if (end===0) s.chain.unshift(placed);
  else s.chain.push(placed);
  s.ends = [s.chain[0][0],s.chain.at(-1)[1]];
  s.passes = 0;
}

// Someone else plays the first card of the pile that fits. The turn does not change.
function stray(s) {
  for (const [i,tile] of s.reserve.entries()) {
    const end = s.ends.findIndex(v=>tile.includes(v));
    if (end<0) continue;
    s.reserve.splice(i,1);
    lay(s,tile,end);
    return {tile,end};
  }
  return null;
}

function play(s, {ti,end}) {
  if (!legalMoves(s).some(m=>m.ti===ti && m.end===end)) return false;
  const hand = s.p[s.turn].hand;
  const [tile] = hand.splice(ti,1);
  lay(s,tile,end);
  s.message = NAMES[s.turn]+'  ['+tile.join(' | ')+']';
  if (hand.length===0) finishRound(s, s.turn, 'KARTU '+NAMES[s.turn]+' HABIS');
  else s.turn = 1-s.turn;
  return true;
}

// A stuck player draws one card at a time until one fits or the pile runs out.
function draw(s) {
  if (s.phase!=='play' || !s.reserve.length || legalMoves(s).length) return false;
  const p = s.p[s.turn];
  // The new card is unknown, so only what the current ends prove still holds.
  p.lacks = new Set(s.ends);
  p.hand.push(s.reserve.pop());
  s.message = NAMES[s.turn]+' AMBIL KARTU';
  return true;
}

function pass(s) {
  if (s.phase!=='play' || s.reserve.length || legalMoves(s).length) return false;
  s.message = NAMES[s.turn]+' PAS';
  s.ends.forEach(v=>s.p[s.turn].lacks.add(v));
  if (++s.passes===s.p.length) {
    // Blocked: fewest pips, then the lowest single card, then its lowest side.
    // No two cards share both values, so there is always one winner.
    const rank = ({hand}) => {
      const low = hand.map(([a,b])=>(a+b)*10+Math.min(a,b)).sort((a,b)=>a-b)[0];
      return pips(hand)*1000+low;
    };
    const ranks = s.p.map(rank);
    finishRound(s, ranks.indexOf(Math.min(...ranks)), 'GAPLE! SEMUA MENTOK');
  } else s.turn = 1-s.turn;
  return true;
}

function finishRound(s, winner, message) {
  s.phase = 'over';
  s.winner = winner;
  s.message = message;
  for (const p of s.p) p.total += p.left = pips(p.hand);
  if (s.p.some(p=>p.total>=LIMIT)) {
    const best = Math.min(...s.p.map(p=>p.total));
    s.champion = s.p[winner].total===best ? winner : s.p.findIndex(p=>p.total===best);
  }
}

// Get rid of heavy cards and doubles, keep ends that can be answered later,
// and leave the opponent numbers they have already passed on.
function aiMove(s) {
  const {hand} = s.p[s.turn];
  const value = ({ti,end}) => {
    const tile = hand[ti], rest = hand.filter((_,i)=>i!==ti);
    let open = tile;
    if (s.ends) {
      const other = tile[0]===s.ends[end] ? tile[1] : tile[0];
      open = [other, s.ends[1-end]];
    }
    let score = tile[0]+tile[1]+(tile[0]===tile[1]?5:0);
    for (const v of new Set(open)) {
      score += 2*rest.filter(t=>t.includes(v)).length;
      if (s.p[1-s.turn].lacks.has(v)) score += 4;
    }
    return score;
  };
  return legalMoves(s).sort((a,b)=>value(b)-value(a))[0];
}

if (typeof module!=='undefined') module.exports = {newGame,nextRound,redeal,legalMoves,stray,play,draw,pass,aiMove,pips,HAND_SIZE,LIMIT,NAMES};
