export const species = ['—', ...`Bulbasaur Ivysaur Venusaur Charmander Charmeleon Charizard Squirtle Wartortle Blastoise Caterpie
Metapod Butterfree Weedle Kakuna Beedrill Pidgey Pidgeotto Pidgeot Rattata Raticate
Spearow Fearow Ekans Arbok Pikachu Raichu Sandshrew Sandslash Nidoran♀ Nidorina
Nidoqueen Nidoran♂ Nidorino Nidoking Clefairy Clefable Vulpix Ninetales Jigglypuff Wigglytuff
Zubat Golbat Oddish Gloom Vileplume Paras Parasect Venonat Venomoth Diglett
Dugtrio Meowth Persian Psyduck Golduck Mankey Primeape Growlithe Arcanine Poliwag
Poliwhirl Poliwrath Abra Kadabra Alakazam Machop Machoke Machamp Bellsprout Weepinbell
Victreebel Tentacool Tentacruel Geodude Graveler Golem Ponyta Rapidash Slowpoke Slowbro
Magnemite Magneton Farfetch’d Doduo Dodrio Seel Dewgong Grimer Muk Shellder
Cloyster Gastly Haunter Gengar Onix Drowzee Hypno Krabby Kingler Voltorb
Electrode Exeggcute Exeggutor Cubone Marowak Hitmonlee Hitmonchan Lickitung Koffing Weezing
Rhyhorn Rhydon Chansey Tangela Kangaskhan Horsea Seadra Goldeen Seaking Staryu
Starmie Mr. Mime Scyther Jynx Electabuzz Magmar Pinsir Tauros Magikarp Gyarados
Lapras Ditto Eevee Vaporeon Jolteon Flareon Porygon Omanyte Omastar Kabuto
Kabutops Aerodactyl Snorlax Articuno Zapdos Moltres Dratini Dragonair Dragonite Mewtwo
Mew`.split(/[ \n]+/)];
export const areas = [
  { id: 'meadow', name: 'Sunny Meadow', route: [25, 1, 133, 37, 10, 43, 77, 58, 143, 12, 135, 26, 2, 3, 11, 13, 14, 15, 19, 20, 23, 24, 29, 30, 31, 32, 33, 34, 38, 44, 45, 46, 47, 48, 49, 56, 57, 59, 69, 70, 71, 78, 83, 113, 114, 115, 122, 123, 127, 128, 136] },
  { id: 'coast', name: 'Sunset Bay', route: [7, 54, 60, 116, 120, 79, 86, 129, 98, 72, 90, 118, 147, 131, 8, 55, 61, 117, 121, 80, 87, 130, 99, 73, 91, 119, 148, 134, 138, 140, 9, 62, 139, 141, 149, 144, 16, 21, 84, 17, 22, 85, 18, 102, 103, 52, 53, 39, 40, 132] },
  { id: 'peak', name: 'Crystal Peak', route: [4, 92, 35, 27, 41, 50, 74, 63, 66, 81, 95, 100, 104, 109, 111, 124, 125, 126, 137, 142, 5, 93, 36, 28, 42, 51, 75, 64, 67, 82, 101, 105, 110, 112, 88, 89, 96, 97, 106, 107, 108, 6, 94, 76, 65, 68, 145, 146, 150, 151] }
];
export const areaOf = id => areas.find(area => area.route.includes(id));
export const dexNumber = id => '#' + String(id).padStart(3, '0');
export const limits = [5, 10, 20, 50, 100];
export const modes = ['mix', 'add', 'sub'];
export const total = species.length - 1;
export const storageKey = 'polishcube.pokemon-maths.v1';
export const hearts = 3;

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export const answer = q => q.op === '+' ? q.a + q.b : q.a - q.b;
export const isCaught = (state, id) => (state.score[id] || 0) >= hearts;
export const caughtCount = (state, area) => (area ? area.route : Object.keys(state.score))
  .filter(id => isCaught(state, id)).length;

// A complete set of facts within the chosen range. Favour non-trivial
// questions but include zero and taking away the whole amount.
export function problems(limit, op, previous) {
  const results = [];
  const easy = Math.random() < .09;
  for (let high = 1; high <= limit; high++) {
    for (let low = 0; low <= high; low++) {
      if (!easy && (low === 0 || (op === '+' && low === high))) continue;
      const q = {a:op === '+' ? high - low : high, b:low, op};
      if (previous && (q.a === previous.a && q.b === previous.b || answer(q) === answer(previous))) continue;
      results.push(q);
    }
  }
  return results;
}

export function question(state, previous = state.q) {
  const op = state.mode === 'add' ? '+' : state.mode === 'sub' ? '−' :
    (previous?.op === '+' ? '−' : '+');
  const facts = problems(state.limit, op, previous);
  const q = facts[Math.floor(Math.random() * facts.length)];
  const right = answer(q);
  // Include common off-by-one and tens mistakes. All four choices are distinct.
  const options = new Set([right]);
  const near = shuffle([1,-1,2,-2,3,-3,...(state.limit > 10 ? [10,-10] : [])]);
  for (const offset of near) {
    const value = right + offset;
    if (value >= 0 && value <= state.limit) options.add(value);
    if (options.size === 4) break;
  }
  return {...q, choices:shuffle([...options])};
}

export function start() {
  return {
    id:25, score:{}, mode:'mix', limit:10, sound:true, motion:true,
    q:{a:4,b:3,op:'+',choices:[6,8,7,5]}, wrong:[], won:false
  };
}

export function restore(raw) {
  const state = start();
  let saved;
  try { saved = JSON.parse(raw); } catch { return state; }
  if (!saved || !areaOf(saved.id)) return state;
  for (let id = 1; id <= total; id++) {
    const n = saved.score?.[id];
    if (Number.isSafeInteger(n) && n > 0) state.score[id] = n;
  }
  state.id = saved.id;
  if (limits.includes(saved.limit)) state.limit = saved.limit;
  if (modes.includes(saved.mode)) state.mode = saved.mode;
  state.motion = saved.motion !== false;
  state.sound = saved.sound !== false;
  const q = saved.q;
  const valid = n => Number.isInteger(n) && n >= 0 && n <= state.limit;
  if (q && valid(q.a) && valid(q.b) && ['+','−'].includes(q.op) &&
      (state.mode === 'mix' || (state.mode === 'add') === (q.op === '+')) &&
      Array.isArray(q.choices) && q.choices.length === 4 && q.choices.every(valid) &&
      new Set(q.choices).size === 4 && q.choices.includes(answer(q))) {
    state.q = q;
    state.wrong = q.choices.filter(n => n !== answer(q) && Array.isArray(saved.wrong) && saved.wrong.includes(n));

  } else state.q = question(state, null);
  // The result survives a change of number range after the catch.
  state.won = saved.won === true && isCaught(state, state.id) && state.score[state.id] % hearts === 0;
  return state;
}

// Each Pokémon keeps partial hearts even if the player switches areas.
// Every later set of three builds another training level.
export function tryAnswer(state, value) {
  if (state.won || state.wrong.includes(value) || !state.q.choices.includes(value)) return 'ignore';
  if (value !== answer(state.q)) {
    state.wrong.push(value);
    return 'retry';
  }
  state.wrong = [];
  const score = (state.score[state.id] || 0) + 1;
  state.score[state.id] = score;
  state.won = score % hearts === 0;
  if (state.won) return score === hearts ? 'caught' : 'trained';
  state.q = question(state);
  return 'correct';
}

export function choose(state, id) {
  if (!areaOf(id)) return;
  if (state.id === id && !state.won) return;
  state.id = id;
  state.won = false;
  state.wrong = [];
  state.q = question(state);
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
