import test from 'node:test';
import assert from 'node:assert/strict';
import {species, areas, areaOf, total, answer, question, start, choose, tryAnswer, restore, nextWild, caughtCount, limits, modes} from '../game.js';

test('The routes include all 151 entries exactly once',()=>{
  const ids = areas.flatMap(a=>a.route).sort((a,b)=>a-b);
  assert.deepEqual(ids,Array.from({length:151},(_,i)=>i+1));
  assert.equal(total,151);
  assert.equal(new Set(species.slice(1)).size,151);
  assert.equal(species[25],'Pikachu');
  assert.equal(species[151],'Mew');
});
for (const mode of modes) for (const limit of limits) {
  test(mode+' within '+limit,()=>{
    const state = {...start(),mode,limit,q:null};
    for(let i=0;i<350;i++) {
      const q = question(state);
      const expected = mode==='sub'||mode==='mix'&&i%2 ? '−':'+';
      assert.equal(q.op,expected);
      assert.equal(new Set(q.choices).size,4);
      assert.equal(q.choices.length,4);
      assert.ok(q.choices.includes(answer(q)));
      assert.ok([q.a,q.b,...q.choices].every(n=>Number.isInteger(n)&&n>=0&&n<=limit));
      if(state.q) assert.notEqual(answer(state.q),answer(q));
      state.q=q;
    }
  });
}
test('A complete game, mistakes, saved hearts and training',()=>{
  let state = start();
  for(let i=0;i<151;i++) {
    assert.ok(areaOf(state.id));
    const miss = state.q.choices.find(n=>n!==answer(state.q));
    assert.equal(tryAnswer(state,miss),'retry');
    assert.equal(tryAnswer(state,miss),'ignore');
    assert.equal(tryAnswer(state,-1),'ignore');
    assert.equal(tryAnswer(state,answer(state.q)),'correct');
    state = restore(JSON.stringify(state));
    assert.equal(state.score[state.id],1);
    assert.equal(tryAnswer(state,answer(state.q)),'correct');
    assert.equal(tryAnswer(state,answer(state.q)),'caught');
    assert.equal(tryAnswer(state,answer(state.q)),'ignore');
    state = restore(JSON.stringify(state));
    assert.ok(state.won);
    assert.equal(caughtCount(state),i+1);
    choose(state,nextWild(state));
  }
  for(let i=0;i<3;i++)assert.equal(tryAnswer(state,answer(state.q)),i===2?'trained':'correct');
  assert.equal(caughtCount(state),151);
});
test('A mid-catch detour keeps both sets of hearts',()=>{
  const state = start();
  tryAnswer(state,7);
  choose(state,101);
  tryAnswer(state,answer(state.q));
  choose(state,25);
  assert.deepEqual(state.score,{25:1,101:1});
});
test('Damaged saves and invalid questions recover',()=>{
  assert.deepEqual(restore('!'),start());
  assert.deepEqual(restore('{"id":400}'),start());
  const saved = restore(JSON.stringify({id:5,limit:5,score:{4:4,5:-4,900:5},q:{a:300,b:0}}));
  assert.deepEqual(saved.score,{4:4});
  assert.ok(answer(saved.q)<=5);
});
