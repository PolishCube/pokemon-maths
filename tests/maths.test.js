import test from 'node:test';
import assert from 'node:assert/strict';
import {species, areas, areaOf, total, answer, question, start, choose, tryAnswer, restore, nextWild,
  caughtCount, limits, modes, operators, profiles, partial, hearts, level, another, isRevealed, challenge} from '../game.js';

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
test('Stable challenges and increasing number ranges across the entire Pokédex',()=>{
  const all = new Set();
  for(let id=1;id<=total;id++){
    const p=profiles[id],s=start();
    choose(s,id);
    assert.equal(p.name,species[id]);
    assert.ok(['meadow','pond','oasis','ridge'].includes(p.home));
    assert.ok(ops.includes(p.op));
    assert.equal(p.hearts,p.tier>2?3:2);
    assert.equal(p.limit,[10,20,50,100][p.tier-1]);
    all.add(p.op);
    for(let i=0;i<25;i++){
      check(s.q,p.limit);
      assert.equal(s.q.op,p.op);
      const high = Math.max(s.q.a,s.q.b,answer(s.q));
      assert.ok(high>[0,10,20,50][p.tier-1]);
      if(p.tier===4 && p.op==='+')assert.ok(s.q.a%10+s.q.b%10>=10);
      if(p.tier===4 && p.op==='−')assert.ok(s.q.b%10>s.q.a%10);
      another(s);
    }
  }
  assert.deepEqual(all,new Set(ops));
  for (const chain of [[1,2,3],[4,5,6],[7,8,9],[25,26],[129,130],[147,148,149]]) {
    assert.equal(hearts(chain[0]),2);
    assert.equal(hearts(chain.at(-1)),3);
    for(let i=1;i<chain.length;i++)assert.ok(profiles[chain[i]].tier>profiles[chain[i-1]].tier);
  }
});
for (const mode of modes) for(const limit of limits) {
  test(mode+' within '+(limit||'species range'),()=>{
    for(const id of [25,37,26,150]) {
      const s={...start(),mode,limit,id,q:null};
      for(let i=0;i<75;i++){
        const q=question(s);
        const expected = mode==='auto'?profiles[id].op:mode==='mix'?ops[i%4]:operators[mode];
        assert.equal(q.op,expected);
        check(q,limit||profiles[id].limit);
        if(s.q)assert.notEqual(answer(q),answer(s.q));
        s.q=q;
      }
    }
  });
}
test('One retry persists across reloads. A second failure is locked and keeps previous hearts',()=>{
  let s=start();
  assert.equal(correct(s),'correct');
  const q=s.q;
  assert.equal(miss(s),'retry');
  assert.equal(tryAnswer(s,s.wrong[0]),'ignore');
  assert.equal(tryAnswer(s,-1),'ignore');
  s=reload(s);
  assert.equal(miss(s),'missed');
  assert.ok(isRevealed(s));
  s=reload(s);
  assert.ok(isRevealed(s));
  assert.deepEqual(s.q,q);
  assert.equal(correct(s),'ignore');
  assert.equal(miss(s),'ignore');
  assert.equal(partial(s,25),1);
  another(s);
  assert.equal(s.wrong.length,0);
  assert.notEqual(answer(s.q),answer(q));
  assert.equal(miss(s),'retry');
  assert.equal(correct(s),'caught');
});
test('Complete all 151 catches, mistakes, saved hearts and training',()=>{
  let state=start();
  for(let i=0;i<total;i++) {
    const id=state.id;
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
  for(let i=1;i<=hearts(state.id);i++)assert.equal(correct(state),i===hearts(state.id)?'trained':'correct');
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
