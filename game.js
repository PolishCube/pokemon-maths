import {profiles, hearts, total} from './roster.js';
export {profiles, species, total, hearts} from './roster.js';
export const areas = [
  { id: 'meadow', name: 'Sunny Meadow', route: [25, 1, 133, 37, 10, 43, 77, 58, 143, 12, 135, 26, 2, 3, 11, 13, 14, 15, 19, 20, 23, 24, 29, 30, 31, 32, 33, 34, 38, 44, 45, 46, 47, 48, 49, 56, 57, 59, 69, 70, 71, 78, 83, 113, 114, 115, 122, 123, 127, 128, 136] },
  { id: 'coast', name: 'Sunset Bay', route: [7, 54, 60, 116, 120, 79, 86, 129, 98, 72, 90, 118, 147, 131, 8, 55, 61, 117, 121, 80, 87, 130, 99, 73, 91, 119, 148, 134, 138, 140, 9, 62, 139, 141, 149, 144, 16, 21, 84, 17, 22, 85, 18, 102, 103, 52, 53, 39, 40, 132] },
  { id: 'peak', name: 'Crystal Peak', route: [4, 92, 35, 27, 41, 50, 74, 63, 66, 81, 95, 100, 104, 109, 111, 124, 125, 126, 137, 142, 5, 93, 36, 28, 42, 51, 75, 64, 67, 82, 101, 105, 110, 112, 88, 89, 96, 97, 106, 107, 108, 6, 94, 76, 65, 68, 145, 146, 150, 151] }
];
export const areaOf = id => areas.find(area => area.route.includes(id));
export const dexNumber = id => '#' + String(id).padStart(3, '0');

export const limits = [0, 5, 10, 20, 50, 100];
export const operators = {add:'+',sub:'−',mul:'×',div:'÷'};
const ops = Object.values(operators);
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

// Each tier starts above the previous tier's ceiling. In practice mode a
// manually chosen ceiling can bring a tough encounter into an easier range.
export function challenge(state,id = state.id) {
  const p = profiles[id];
  const limit = state.limit || p.limit;
  const floor = Math.min([2,11,21,51][p.tier-1],limit===5 ? 2 : Math.floor(limit/2)+1);
  return {limit, floor, op: state.mode==='mix' ? null : (operators[state.mode] || p.op)};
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
  const plan = challenge(state);
  const op = plan.op || ops[(ops.indexOf(previous?.op)+1)%ops.length];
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
  return {...q, choices:shuffle([...choices])};
}

export function start() {
  return {
    version:2, id:25, score:{}, lastCaught:null, mode:'auto', limit:0, sound:true, motion:true,
    q:{a:4,b:3,op:'+',choices:[6,8,7,5]}, wrong:[], won:false
  };
}

function validQuestion(q,state) {
  const {op,limit} = challenge(state);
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
  for (let id=1; id<=total; id++) {
    const n=saved.score?.[id];
    if (!Number.isSafeInteger(n)||n<=0) continue;
    // Old saves spent three points per level. Keep every completed level
    // and unfinished progress without silently awarding new Pokémon.
    const goal = hearts(id);
    state.score[id] = legacy ? Math.floor(n/3)*goal + Math.min(n%3,goal-1) : n;
  }
  state.id=saved.id;
  state.lastCaught = areaOf(saved.lastCaught) && isCaught(state,saved.lastCaught) ? saved.lastCaught : null;
  state.motion=saved.motion!==false;
  state.sound=saved.sound!==false;
  if (!legacy && limits.includes(saved.limit)) state.limit=saved.limit;
  if (!legacy && modes.includes(saved.mode)) state.mode=saved.mode;
  if (!legacy && validQuestion(saved.q,state)) {
    state.q=saved.q;
    const wrong = Array.isArray(saved.wrong) ? saved.wrong : [];
    state.wrong=[...new Set(wrong.filter(n=>n!==answer(state.q)&&state.q.choices.includes(n)))].slice(0,maxWrong);
  } else state.q=question(state,null);
  state.won=saved.won===true && isCaught(state,state.id) && !partial(state,state.id);
  if (state.won) state.wrong=[];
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
    return isRevealed(state) ? 'missed' : 'retry';
  }
  state.wrong=[];
  const score=(state.score[state.id]||0)+1;
  state.score[state.id]=score;
  state.won=partial(state,state.id)===0;
  if (!state.won) {
    another(state);
    return 'correct';
  }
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
  const start = area.route.indexOf(state.id) + 1;
  const order = area.route.slice(start).concat(area.route.slice(0,start));
  return order.find(id => !isCaught(state,id)) ?? order[0];
}

export function nextWild(state) {
  let area = areaOf(state.id);
  if (caughtCount(state, area) === area.route.length) {
    area = areas.find(a => caughtCount(state,a) < a.route.length) || area;
  }
  return nextIn(state, area);
}
