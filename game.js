import {profiles, hearts, total} from './roster.js';
export {profiles, species, total, hearts} from './roster.js';
export const areas = [
  { id: 'meadow', name: 'Sunny Meadow', route: [25, 1, 133, 37, 10, 43, 77, 58, 143, 12, 135, 26, 2, 3, 11, 13, 14, 15, 19, 20, 23, 24, 29, 30, 31, 32, 33, 34, 38, 44, 45, 46, 47, 48, 49, 56, 57, 59, 69, 70, 71, 78, 83, 113, 114, 115, 122, 123, 127, 128, 136] },
  { id: 'coast', name: 'Sunset Bay', route: [7, 54, 60, 116, 120, 79, 86, 129, 98, 72, 90, 118, 147, 131, 8, 55, 61, 117, 121, 80, 87, 130, 99, 73, 91, 119, 148, 134, 138, 140, 9, 62, 139, 141, 149, 144, 16, 21, 84, 17, 22, 85, 18, 102, 103, 52, 53, 39, 40, 132] },
  { id: 'peak', name: 'Crystal Peak', route: [4, 92, 35, 27, 41, 50, 74, 63, 66, 81, 95, 100, 104, 109, 111, 124, 125, 126, 137, 142, 5, 93, 36, 28, 42, 51, 75, 64, 67, 82, 101, 105, 110, 112, 88, 89, 96, 97, 106, 107, 108, 6, 94, 76, 65, 68, 145, 146, 150, 151] }
];
export const areaOf = id => areas.find(area => area.route.includes(id));
export const dexNumber = id => '#' + String(id).padStart(3, '0');

// Bands 1–4 match the roster tiers. Band 0 gives beginners a softer start.
const bands = [
  {floor:2, limit:5}, {floor:2, limit:10}, {floor:11, limit:20},
  {floor:21, limit:50}, {floor:51, limit:100}
];
export const limits = [0, ...bands.map(band=>band.limit)];
const pointsPerBand = 10;
// Leave a band of headroom at each end so a run of results near the
// easiest or hardest range still counts towards the long-run average.
const minSkill = -pointsPerBand;
const maxSkill = bands.length*pointsPerBand;
const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
export const operators = {add:'+',sub:'−',mul:'×',div:'÷'};
const ops = Object.values(operators);
// Relative chances of +, −, × and ÷ for each strength tier.
const tierWeights = [
  [55,30,10, 5],
  [35,35,20,10],
  [20,25,35,20],
  [10,15,40,35]
];
export const modes = ['auto', 'mix', ...Object.keys(operators)];
export const storageKey = 'polishcube.pokemon-maths.v1';
export const maxWrong = 2;
export const isRevealed = state => state.wrong.length >= maxWrong;
export const level = (state,id) => Math.floor((state.score[id]||0) / hearts(id));
export const partial = (state,id) => (state.score[id]||0) % hearts(id);
export const isCaught = (state,id) => level(state,id)>0;
export const caughtCount = (state, area) => (area ? area.route : Object.keys(state.score).map(Number))
  .filter(id => isCaught(state, id)).length;

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export function answer({a,b,op}) {
  switch(op) {
    case '+': return a+b;
    case '−': return a-b;
    case '×': return a*b;
    case '÷': return a/b;
  }
}

// For success rate p across the whole mix the average change is
// p - 4(1-p) = 5(p - 0.8). Count each problem once, including retries.
function recordResult(state,solved) {
  if (state.limit) return; // Fixed-range practice doesn't change Auto.
  const op = state.q.op;
  state.skill[op] = clamp(state.skill[op]+(solved ? 1 : -4),minSkill,maxSkill);
}

function weightedPick(items,weights) {
  let draw = Math.random()*weights.reduce((sum,w)=>sum+w,0);
  for (let i=0; i<items.length; i++) {
    draw-=weights[i];
    if (draw<0) return items[i];
  }
  return items.at(-1);
}

function operationWeights(state,id) {
  const base = tierWeights[profiles[id].tier-1];
  // Give a player struggling at the easiest range fewer new rounds of that
  // sign. An existing encounter keeps its sign, even if performance changes.
  return base.map((weight,i)=>state.skill[ops[i]]<0 ? weight/3 : weight);
}

export function practiceSign(state,id) {
  return state.mode==='auto' ? state.encounterOps[id] : operators[state.mode];
}

function operation(state,id,previous) {
  if (state.mode==='mix') return ops[(ops.indexOf(previous?.op)+1)%ops.length];
  return practiceSign(state,id);
}
// A uniform draw one band either side of the centre, rounded to a deck,
// gives 25% easier, 50% typical, 25% harder at a whole band. Each point
// moves 5% of the draws. At the edges keep at least 5% on the neighbour.
function autoBand(state,op,roll) {
  const last = bands.length-1;
  const centre = clamp(state.skill[op]/pointsPerBand,-0.4,last+0.4);
  return clamp(Math.round(centre+2*roll-1),0,last);
}

// The Pokédex and settings preview the median without drawing a question.
export function challenge(state,id = state.id,previous = state.q,roll = 0.5) {
  const op = operation(state,id,previous);
  if (!op) return null; // Unseen in By Pokémon mode.
  if (!state.limit) return {op,...bands[autoBand(state,op,roll)]};
  // Keep the existing practice decks when the player sets a number limit.
  const limit = state.limit;
  const floor = Math.min(bands[profiles[id].tier].floor,limit===5 ? 2 : Math.floor(limit/2)+1);
  return {op,limit,floor};
}

const decks = new Map();
function facts({limit,floor},op) {
  const key = [op,limit,floor].join(':');
  if (decks.has(key)) return decks.get(key);
  const deck = [];
  if (op==='×' || op==='÷') {
    // Generate inverse multiplication pairs, so division never gives a
    // remainder or has a zero divisor. Allow ones only on the tiny 0–5 deck.
    const maxFactor = limit<=10 ? 5 : limit<=20 ? 6 : limit<=50 ? 9 : 12;
    const minFactor = limit===5 ? 1 : floor>=51 ? 6 : floor>=21 ? 3 : 2;
    for (let i=minFactor; i<=maxFactor; i++) {
      for (let j=minFactor; j<=maxFactor; j++) {
        const product = i*j;
        if (product<floor || product>limit) continue;
        deck.push({a:op==='×' ? i : product,b:j,op});
      }
    }
  } else {
    const minPart = floor>=51 ? 12 : floor>=21 ? 5 : floor>=11 ? 2 : 1;
    for (let high=floor; high<=limit; high++) {
      for (let part=minPart; part<=high-minPart; part++) {
        const a = op==='+' ? high-part : high;
        // The toughest sums require carrying or borrowing across a ten.
        if (floor>=51 && (op==='+' ? a%10+part%10<10 : a%10>=part%10)) continue;
        deck.push({a,b:part,op});
      }
      if (op==='−' && floor<=2) deck.push({a:high,b:high,op});
    }
  }
  decks.set(key,deck);
  return deck;
}

export function question(state, previous = state.q) {
  // Only the first playable question draws a sign. Browsing, detours and
  // changes to practice settings must never reroll an unfinished encounter.
  if (state.mode==='auto' && !state.encounterOps[state.id]) {
    state.encounterOps[state.id]=weightedPick(ops,operationWeights(state,state.id));
  }
  const plan = challenge(state,state.id,previous,Math.random());
  const {op} = plan;
  const deck = facts(plan,op);
  const oldAnswer = previous && answer(previous);
  const available = deck.filter(q=>answer(q)!==oldAnswer);
  const q = available[Math.floor(Math.random()*available.length)];
  const right = answer(q);
  const choices = new Set([right]);
  const steps = shuffle([1,-1,2,-2,3,-3,...(plan.limit>10?[10,-10]:[]),...(op==='×'?[q.b,-q.b]:[])]);
  for (const step of steps) {
    const n = right+step;
    if (n>=0 && n<=plan.limit) choices.add(n);
    if (choices.size===4) break;
  }
  return {...q, limit:plan.limit, choices:shuffle([...choices])};
}

export function start() {
  return {
    version:2, id:25, score:{}, lastCaught:null, mode:'auto', limit:0, sound:true, motion:true,
    skill:Object.fromEntries(ops.map(op=>[op,pointsPerBand])), encounterOps:{25:'+'},
    q:{a:4,b:3,op:'+',limit:10,choices:[6,8,7,5]}, wrong:[], won:false
  };
}

function validQuestion(q,state) {
  // A retry keeps the range originally drawn. Older questions have no limit.
  const limit = state.limit || q?.limit || limits.at(-1);
  if (!limits.includes(limit)) return false;
  const op = state.mode==='mix' ? null : operation(state,state.id);
  const valid = n=>Number.isInteger(n) && n>=0 && n<=limit;
  return !!q && valid(q.a) && valid(q.b) && ops.includes(q.op) && (!op||op===q.op) &&
    (q.op!=='÷'||q.b>0) && valid(answer(q)) &&
    Array.isArray(q.choices) && q.choices.length===4 && q.choices.every(valid) &&
    new Set(q.choices).size===4 && q.choices.includes(answer(q));
}

export function restore(raw) {
  const state=start();
  let saved;
  try {saved=JSON.parse(raw);} catch {return state;}
  if (!saved || !areaOf(saved.id)) return state;
  const legacy = saved.version!==2;
  state.encounterOps={};
  for (let id=1; id<=total; id++) {
    const op=saved.encounterOps?.[id];
    if (!legacy && ops.includes(op)) state.encounterOps[id]=op;
    const n=saved.score?.[id];
    if (!Number.isSafeInteger(n)||n<=0) continue;
    // Old saves spent three points per level. Keep every completed level
    // and unfinished progress without silently awarding new Pokémon.
    const goal = hearts(id);
    state.score[id] = legacy ? Math.floor(n/3)*goal + Math.min(n%3,goal-1) : n;
    if (!legacy && !saved.encounterOps && partial(state,id)) {
      state.encounterOps[id]=profiles[id].legacyOp;
    }
  }
  state.id=saved.id;
  state.lastCaught = areaOf(saved.lastCaught) && isCaught(state,saved.lastCaught) ? saved.lastCaught : null;
  state.motion=saved.motion!==false;
  state.sound=saved.sound!==false;
  if (!legacy && limits.includes(saved.limit)) state.limit=saved.limit;
  if (!legacy && modes.includes(saved.mode)) state.mode=saved.mode;
  if (!legacy) for (const op of ops) {
    const skill = saved.skill?.[op];
    if (Number.isInteger(skill) && skill>=minSkill && skill<=maxSkill) state.skill[op]=skill;
  }
  if (!legacy && validQuestion(saved.q,state)) {
    state.q=saved.q;
    if (state.mode==='auto') state.encounterOps[state.id]=state.q.op;
    const wrong = Array.isArray(saved.wrong) ? saved.wrong : [];
    state.wrong=[...new Set(wrong.filter(n=>n!==answer(state.q)&&state.q.choices.includes(n)))].slice(0,maxWrong);
  } else state.q=question(state,null);
  state.won=saved.won===true && isCaught(state,state.id) && !partial(state,state.id);
  if (state.won) {
    state.wrong=[];
    delete state.encounterOps[state.id];
  }
  return state;
}

export function another(state) {
  state.q=question(state);
  state.wrong=[];
}

export function tryAnswer(state,value) {
  if (state.won || isRevealed(state) || state.wrong.includes(value) || !state.q.choices.includes(value)) return 'ignore';
  if (value!==answer(state.q)) {
    state.wrong.push(value);
    if (!isRevealed(state)) return 'retry';
    recordResult(state,false);
    return 'missed';
  }
  recordResult(state,true);
  state.wrong=[];
  const score=(state.score[state.id]||0)+1;
  state.score[state.id]=score;
  state.won=partial(state,state.id)===0;
  if (!state.won) {
    another(state);
    return 'correct';
  }
  delete state.encounterOps[state.id];
  if (score===hearts(state.id)) {
    state.lastCaught=state.id;
    return 'caught';
  }
  return 'trained';
}

export function choose(state,id) {
  if (!areaOf(id) || (state.id===id&&!state.won)) return;
  state.id=id;
  state.won=false;
  another(state);
}

export function nextIn(state, area) {
  const wild = area.route.filter(id=>!isCaught(state,id));
  const candidates = wild.length ? wild : area.route;
  if (candidates.length===1) return candidates[0];
  const pool = candidates.filter(id=>id!==state.id);
  // Each tier closer to the player's level is four times as likely. Even
  // when no tier matches, questions still use the player's own mix.
  const weights = pool.map(id=>{
    if (state.limit) return 1;
    const op = operation(state,id,state.q);
    const match = sign=>{
      const tier = clamp(state.skill[sign]/pointsPerBand,1,bands.length-1);
      return 4 ** -Math.abs(profiles[id].tier-tier);
    };
    if (op) return match(op);
    // Average the possible signs without assigning one to every candidate.
    const odds = operationWeights(state,id);
    return ops.reduce((sum,sign,i)=>sum+odds[i]*match(sign),0)/odds.reduce((sum,w)=>sum+w,0);
  });
  return weightedPick(pool,weights);
}

export function nextWild(state) {
  let area = areaOf(state.id);
  if (caughtCount(state, area) === area.route.length) {
    area = areas.find(a => caughtCount(state,a) < a.route.length) || area;
  }
  return nextIn(state, area);
}
