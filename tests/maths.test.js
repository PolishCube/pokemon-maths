import test from 'node:test';
import assert from 'node:assert/strict';
import {species, areas, areaOf, total, answer, question, start, choose, tryAnswer, restore, nextWild, nextIn,
  caughtCount, limits, modes, operators, profiles, partial, hearts, level, another, isRevealed, challenge, practiceSign} from '../game.js';

test('The routes include all 151 entries exactly once',()=>{
  const ids = areas.flatMap(a=>a.route).sort((a,b)=>a-b);
  assert.deepEqual(ids,Array.from({length:151},(_,i)=>i+1));
  assert.equal(total,151);
  assert.equal(new Set(species.slice(1)).size,151);
  assert.equal(species[25],'Pikachu');
  assert.equal(species[151],'Mew');
});

const ops=Object.values(operators);
const correct = state=>tryAnswer(state,answer(state.q));
const miss = state=>tryAnswer(state,state.q.choices.find(n=>n!==answer(state.q)&&!state.wrong.includes(n)));
const reload = state=>restore(JSON.stringify(state));
function check(q,max) {
  const expected={'+':q.a+q.b,'−':q.a-q.b,'×':q.a*q.b,'÷':q.a/q.b}[q.op];
  assert.equal(answer(q),expected);
  assert.equal(new Set(q.choices).size,4);
  assert.equal(q.choices.length,4);
  assert.ok(q.choices.includes(expected));
  assert.ok([q.a,q.b,...q.choices].every(n=>Number.isInteger(n)&&n>=0&&n<=max));
  if(q.op==='÷')assert.ok(q.b>0 && q.a%q.b===0);
}
function checkAuto(q,possible=[5,10,20,50,100]) {
  assert.ok(possible.includes(q.limit));
  check(q,q.limit);
  const floor={5:2,10:2,20:11,50:21,100:51}[q.limit];
  assert.ok(Math.max(q.a,answer(q))>=floor);
  if (q.limit===100 && q.op==='+') assert.ok(q.a%10+q.b%10>=10);
  if (q.limit===100 && q.op==='−') assert.ok(q.b%10>q.a%10);
}
test('All species start at the player’s range and keep the drawn sign on fixed practice decks',()=>{
  for(let id=1;id<=total;id++){
    const p=profiles[id],s=start();
    choose(s,id);
    assert.equal(p.name,species[id]);
    assert.ok(['meadow','pond','oasis','ridge'].includes(p.home));
    const op=practiceSign(s,id);
    assert.ok(ops.includes(op));
    assert.equal(p.hearts,p.tier>2?3:2);
    assert.equal(p.limit,[10,20,50,100][p.tier-1]);
    assert.equal(s.q.op,op);
    assert.equal(challenge(s).limit,10);
    checkAuto(s.q,[5,10,20]);
    s.limit=p.limit;
    for(let i=0;i<25;i++){
      another(s);
      check(s.q,p.limit);
      assert.equal(s.q.op,op);
      const high = Math.max(s.q.a,s.q.b,answer(s.q));
      assert.ok(high>[0,10,20,50][p.tier-1]);
      if(p.tier===4 && op==='+')assert.ok(s.q.a%10+s.q.b%10>=10);
      if(p.tier===4 && op==='−')assert.ok(s.q.b%10>s.q.a%10);
    }
  }
  for (const chain of [[1,2,3],[4,5,6],[7,8,9],[25,26],[129,130],[147,148,149]]) {
    assert.equal(hearts(chain[0]),2);
    assert.equal(hearts(chain.at(-1)),3);
    for(let i=1;i<chain.length;i++)assert.ok(profiles[chain[i]].tier>profiles[chain[i-1]].tier);
  }
});
for (const mode of modes) for(const limit of limits) {
  test(mode+' within '+(limit||'initial Auto range'),()=>{
    for(const id of [25,37,26,150]) {
      const s={...start(),mode,limit,id,q:null};
      for(let i=0;i<75;i++){
        const q=question(s);
        const expected = mode==='auto'?s.encounterOps[id]:mode==='mix'?ops[i%4]:operators[mode];
        assert.equal(q.op,expected);
        if (limit) check(q,limit);
        else checkAuto(q,[5,10,20]);
        if(s.q)assert.notEqual(answer(q),answer(s.q));
        s.q=q;
      }
    }
  });
}

test('Each tier can draw all four signs, with increasing chances of multiplication and division',t=>{
  let roll;
  t.mock.method(Math,'random',()=>roll);
  const observed=[];
  for (const id of [1,2,26,150]) {
    const counts=[0,0,0,0];
    for(let i=0;i<100;i++) {
      roll=(i+0.5)/100;
      const s=start();
      choose(s,id);
      counts[ops.indexOf(s.q.op)]++;
    }
    observed.push(counts);
  }
  assert.deepEqual(observed,[[55,30,10,5],[35,35,20,10],[20,25,35,20],[10,15,40,35]]);
});
test('A Pokémon keeps its first sign across catches, training, detours and reloads for the whole save',t=>{
  let roll=0.99;
  t.mock.method(Math,'random',()=>roll);
  let s=start();
  assert.equal(challenge(s,150),null);
  nextWild(s);
  assert.deepEqual(s.encounterOps,{25:'+'});
  choose(s,150);
  assert.equal(s.q.op,'÷');
  roll=0;
  choose(s,1);
  assert.equal(s.q.op,'+');
  s=reload(s);
  choose(s,150);
  assert.equal(s.q.op,'÷');
  miss(s);
  s=reload(s);
  assert.equal(miss(s),'missed');
  another(s);
  assert.equal(s.q.op,'÷');
  assert.equal(correct(s),'correct');
  s.mode='sub';
  s.q=question(s,null);
  assert.equal(s.q.op,'−');
  s=reload(s);
  s.mode='auto';
  s.q=question(s,null);
  assert.equal(s.q.op,'÷');
  assert.equal(correct(s),'correct');
  assert.equal(correct(s),'caught');
  s=reload(s);
  assert.equal(challenge(s,150).op,'÷');
  choose(s,150);
  assert.equal(s.q.op,'÷');
  correct(s);
  correct(s);
  assert.equal(correct(s),'trained');
  choose(s,1);
  s=reload(s);
  assert.equal(practiceSign(s,150),'÷');
  choose(s,150);
  assert.equal(s.q.op,'÷');
  assert.equal(level(s,150),2);
  const fresh=start();
  assert.equal(challenge(fresh,150),null);
  choose(fresh,150);
  assert.equal(fresh.q.op,'+');
});
test('Fixed and Mixed practice never replace a saved sign, even when a level finishes',t=>{
  let roll=0.99;
  t.mock.method(Math,'random',()=>roll);
  let s=start();
  s.mode='add';
  choose(s,150);
  assert.equal(s.q.op,'+');
  assert.equal(s.encounterOps[150],'÷');
  roll=0;
  for (const mode of ['add','mix']) {
    s.mode=mode;
    if (s.won) choose(s,150);
    for (let i=0;i<hearts(150);i++) correct(s);
    assert.ok(s.won);
    s=reload(s);
    assert.equal(s.encounterOps[150],'÷');
  }
  s.mode='auto';
  choose(s,150);
  assert.equal(s.q.op,'÷');
});
test('Old saves recover known signs and fill a missing sign once on the next encounter',t=>{
  let roll=0;
  t.mock.method(Math,'random',()=>roll);
  const old={version:2,mode:'auto',id:150,won:true,score:{25:2,7:2,150:3}};
  const fixed=reload(old);
  assert.deepEqual(fixed.encounterOps,{25:'+',7:'−',150:'÷'});
  // The per-level release cleared completed entries but kept the last question.
  let s=reload({...old,encounterOps:{},q:{a:3,b:2,op:'×',choices:[5,6,7,8]}});
  assert.equal(s.won,true);
  assert.deepEqual(s.encounterOps,{25:'+',150:'×'});
  choose(s,7);
  assert.equal(s.q.op,'+');
  correct(s);
  assert.equal(correct(s),'trained');
  roll=0.99;
  s=reload(s);
  choose(s,7);
  assert.equal(s.q.op,'+');
});
test('Struggling with the easiest division reduces future draws without changing a locked sign',t=>{
  let roll=0.75;
  t.mock.method(Math,'random',()=>roll);
  const s=start();
  choose(s,150);
  assert.equal(s.q.op,'÷');
  for(let i=0;i<3;i++) play(s,false);
  assert.equal(s.q.op,'÷');
  choose(s,151);
  assert.equal(s.q.op,'×');
  roll=0.99;
  choose(s,3);
  assert.equal(s.q.op,'÷');
});

function play(s,solved,wild=false) {
  if (solved) {
    correct(s);
    if (s.won) choose(s,wild?nextWild(s):s.id);
  } else {
    assert.equal(miss(s),'retry');
    assert.equal(miss(s),'missed');
    another(s);
  }
}
test('At fixed ability, both wild and chosen Pokémon draw a range of difficulties',t=>{
  let roll=0.5;
  t.mock.method(Math,'random',()=>roll);
  // Sample the midpoint of each 5% interval without changing the ability.
  function counts(s) {
    const tally={};
    for (let i=0;i<20;i++) {
      roll=(i+0.5)/20;
      const q=question(s);
      checkAuto(q);
      tally[q.limit]=(tally[q.limit]||0)+1;
    }
    roll=0.5;
    return tally;
  }
  for (const id of [nextWild(start()),150]) {
    const s=start();
    choose(s,id);
    assert.deepEqual(counts(s),{5:5,10:10,20:5});
    assert.equal(challenge(s).limit,10); // A preview never rolls.
    play(s,true);
    assert.deepEqual(counts(s),{5:4,10:10,20:6});
    for (let i=0;i<45;i++) play(s,true);
    assert.deepEqual(counts(s),{50:1,100:19});
    for (let i=0;i<16;i++) play(s,false);
    assert.deepEqual(counts(s),{5:19,10:1});
    assert.deepEqual(reload(s),s);
  }
});
test('The whole mix averages close to 80% for a player who solves numbers through 20',()=>{
  for (const wild of [true,false]) {
    const s=start();
    if (!wild) choose(s,150);
    let wins=0;
    for (let i=0;i<1000;i++) {
      const solved=Math.max(s.q.a,answer(s.q))<=20;
      if (solved) wins++;
      play(s,solved,wild);
    }
    assert.ok(wins>=780 && wins<=820,`${wins} out of 1000`);
  }
});
test('Four wins and one loss balance, sustained wins and misses move each sign up and down',()=>{
  for (const mode of Object.keys(operators)) {
    const s=start();
    s.mode=mode;
    s.q=question(s,null);
    for (let i=0;i<5;i++) {
      for (const solved of [true,true,true,true,false]) play(s,solved);
      assert.deepEqual(s.skill,start().skill);
    }
    const seen=new Set();
    for (let i=0;i<40;i++) {
      seen.add(challenge(s).limit);
      checkAuto(s.q);
      play(s,true);
    }
    assert.deepEqual([...seen],[10,20,50,100]);
    for (let i=0;i<12;i++) play(s,false);
    assert.equal(challenge(s).limit,5);
    checkAuto(s.q,[5,10]);
    assert.deepEqual(reload(s),s);
  }
});
test('Wild encounters favour matching tiers, stay random and adapt even the last uncaught species',t=>{
  const s=start();
  const area={route:[1,10,143]}; // Two tier 1 Pokémon and one tier 4 Pokémon.
  let draw=0;
  t.mock.method(Math,'random',()=>draw);
  assert.equal(nextIn(s,area),1);
  draw=0.6;
  assert.equal(nextIn(s,area),10);
  for (const op of ops) s.skill[op]=40;
  assert.equal(nextIn(s,area),143);
  const beginner=start();
  beginner.score={1:2,10:2};
  choose(beginner,nextIn(beginner,area));
  assert.equal(beginner.id,143);
  checkAuto(beginner.q,[5,10,20]);
  beginner.score[143]=3;
  assert.notEqual(nextIn(beginner,area),143);
});
test('Picking a Pokémon shares progress with other species and Mixed uses the sign actually asked',t=>{
  let roll=0;
  t.mock.method(Math,'random',()=>roll);
  let s=start();
  for (let i=0;i<6;i++) play(s,true);
  s=reload(s);
  choose(s,1);
  assert.equal(challenge(s).limit,20);
  checkAuto(s.q,[10,20,50]);
  roll=0.99;
  choose(s,150);
  assert.equal(challenge(s).limit,10);
  play(s,false);
  play(s,false);
  assert.equal(challenge(s).limit,5);
  s.mode='mix';
  s.q=question(s,null);
  for (const [op,ranges] of [['+',[10,20,50]],['−',[5,10,20]],['×',[5,10,20]],['÷',[5,10]]]) {
    assert.equal(s.q.op,op);
    checkAuto(s.q,ranges);
    const before={...s.skill};
    play(s,true);
    assert.deepEqual(s.skill,{...before,[op]:before[op]+1});
  }
  s.mode='add';
  s.limit=5;
  s.q=question(s,null);
  const before={...s.skill};
  for (const solved of [false,true,true]) play(s,solved);
  assert.deepEqual(s.skill,before);
  check(s.q,5);
  s.limit=0;
  assert.equal(challenge(s).limit,20);
});
test('One retry persists across reloads. A second failure is locked and keeps previous hearts',()=>{
  let s=start();
  assert.equal(correct(s),'correct');
  const before=s.skill['+'];
  const q=s.q;
  assert.equal(miss(s),'retry');
  assert.equal(tryAnswer(s,s.wrong[0]),'ignore');
  assert.equal(tryAnswer(s,-1),'ignore');
  s=reload(s);
  assert.equal(s.skill['+'],before);
  assert.equal(miss(s),'missed');
  assert.ok(isRevealed(s));
  s=reload(s);
  assert.ok(isRevealed(s));
  assert.deepEqual(s.q,q);
  assert.equal(correct(s),'ignore');
  assert.equal(miss(s),'ignore');
  assert.equal(partial(s,25),1);
  assert.equal(s.skill['+'],before-4);
  another(s);
  assert.equal(s.wrong.length,0);
  assert.notEqual(answer(s.q),answer(q));
  assert.equal(miss(s),'retry');
  assert.equal(correct(s),'caught');
  assert.equal(s.skill['+'],before-4+1);
});
test('An older save keeps its current retry, then starts learning from the next result',()=>{
  const q={a:72,b:9,op:'÷',choices:[7,8,9,10]};
  const s=reload({version:2,id:150,limit:0,mode:'auto',score:{150:1},q,wrong:[7]});
  assert.deepEqual(s.skill,start().skill);
  assert.deepEqual(s.q,q);
  assert.deepEqual(s.wrong,[7]);
  assert.equal(correct(s),'correct');
  assert.equal(s.score[150],2);
  checkAuto(s.q,[5,10,20]);
  s.skill={'+':-11,'−':1.5,'×':500,'÷':s.skill['÷']};
  assert.deepEqual(reload(s).skill,{...start().skill,'÷':s.skill['÷']});
});
test('Dropping a band preserves the revealed question on reload until Next question',t=>{
  t.mock.method(Math,'random',()=>0.5);
  const s=start();
  for (let i=0;i<5;i++) play(s,true);
  assert.ok(answer(s.q)>10);
  miss(s);
  assert.equal(miss(s),'missed');
  const saved=reload(s);
  assert.deepEqual(saved,s);
  assert.equal(challenge(saved).limit,10);
  another(saved);
  check(saved.q,10);
});
test('Complete all 151 catches, mistakes, saved hearts and training',()=>{
  let state=start();
  const signs={};
  for(let i=0;i<total;i++) {
    const id=state.id;
    signs[id]=state.q.op;
    assert.ok(areaOf(id));
    assert.equal(tryAnswer(state,-1),'ignore');
    for(let j=1;j<=hearts(id);j++){
      assert.equal(miss(state),'retry');
      assert.equal(correct(state),j===hearts(id)?'caught':'correct');
      state=reload(state);
      assert.equal(state.score[id],j);
    }
    assert.ok(state.won);
    assert.equal(state.lastCaught,id);
    assert.equal(correct(state),'ignore');
    assert.equal(caughtCount(state),i+1);
    choose(state,nextWild(state));
  }
  assert.deepEqual(state.encounterOps,signs);
  assert.equal(state.q.op,signs[state.id]);
  for(let i=1;i<=hearts(state.id);i++)assert.equal(correct(state),i===hearts(state.id)?'trained':'correct');
  assert.deepEqual(reload(state).encounterOps,signs);
  assert.equal(caughtCount(state),151);
});
test('A mid-catch detour keeps both sets of hearts',()=>{
  const state=start();
  correct(state);
  choose(state,101);
  correct(state);
  choose(state,25);
  assert.deepEqual(state.score,{25:1,101:1});
});
test('All legacy levels and incomplete catches survive migration exactly once',()=>{
  for(let points=0;points<20;points++){
    const state=restore(JSON.stringify({id:25,score:{25:points,150:points},won:points>0&&points%3===0,sound:false}));
    assert.equal(level(state,25),Math.floor(points/3));
    assert.equal(partial(state,25),Math.min(1,points%3));
    assert.equal(level(state,150),Math.floor(points/3));
    assert.equal(partial(state,150),points%3);
    assert.equal(state.won,points>0&&points%3===0);
    assert.deepEqual(reload(state),state);
    assert.equal(state.sound,false);
  }
});
test('Damaged saves, illegal fractions and zero divisors recover',()=>{
  assert.deepEqual(restore('!'),start());
  assert.deepEqual(restore('{"id":400}'),start());
  for (const b of [0,3]) {
    const saved=restore(JSON.stringify({version:2,mode:'div',id:5,limit:5,score:{4:4,5:-4,900:5},
      q:{a:5,b,op:'÷',choices:[0,1,2,3]}}));
    assert.deepEqual(saved.score,{4:4});
    check(saved.q,challenge(saved).limit);
  }
});
