import test from 'node:test';
import assert from 'node:assert/strict';
import {activities,advance,canVisit,direct,residents,shadeAt} from '../park-life.js';
import {hearts, total} from '../game.js';

const stateFor=ids=>({score:Object.fromEntries(ids.map(id=>[id,hearts(id)]))});
const complete=stateFor(Array.from({length:total},(_,i)=>i+1));
const home=p=>({x:p.x,y:p.y});

test('Meadow and Oasis visitors independently find food, water and shade and leave again',()=>{
  const visitors=residents(complete).filter(canVisit);
  assert.equal(visitors.length,77);
  for(const {id} of visitors){
    const pets=residents(stateFor([id])), [p]=pets;
    const seen=new Set();
    let returns=0;
    for(let i=0;i<1800&&returns<3;i++){
      const previous=p.action;
      advance(pets,.1);
      if(activities.includes(p.action)){
        seen.add(p.action);
        if(p.action==='shade')assert.ok(shadeAt(p)>.6);
        else assert.equal(Math.sign(p.spot.fx-p.at.x),p.face);
      }
      if(previous==='move'&&p.action==='idle'){
        assert.deepEqual(p.at,home(p));
        returns++;
      }
    }
    assert.equal(returns,3,'Home visits for '+id);
    assert.deepEqual(seen,new Set(activities),'Outings for '+id);
  }
});

test('A walker detours around the pool, can change plans and is still during inspection',()=>{
  const pets=residents(stateFor([103])), [p]=pets;
  direct(p,pets,'shade');
  assert.ok(p.path.length>1);
  for(let i=0;i<200&&p.action==='move';i++){
    advance(pets,.05,p,true);
    const {x,y}=p.at;
    assert.ok(!(x>965&&x<1060&&y>660&&y<692),'should stay on the bank');
  }
  assert.equal(p.action,'shade');
  assert.ok(shadeAt(p)>.6);
  direct(p,pets,'eat');
  advance(pets,.1,p,true);
  const midway={...p.at};
  advance(pets,.1,p,false);
  assert.deepEqual(p.at,midway);
  direct(p,pets,'drink');
  assert.deepEqual(p.at,midway);
  for(let i=0;i<200&&p.action==='move';i++)advance(pets,.05,p,true);
  assert.equal(p.action,'drink');
  direct(p,pets,null,true);
  assert.equal(p.action,'idle');
  assert.deepEqual(p.at,home(p));
});

test('A full park shares stops, keeps stable homes and leaves the save alone',()=>{
  const saved=structuredClone(complete);
  const pets=residents(complete);
  const anchors=pets.map(home);
  const seen=new Set();
  for(let i=0;i<900;i++){
    const changed=advance(pets,.1);
    for(const p of changed)seen.add(p.home);
    const bookings=pets.filter(p=>p.spot).map(p=>p.spot);
    assert.equal(bookings.length,new Set(bookings).size);
    for(const name of ['meadow','oasis'])assert.ok(bookings.filter(s=>s.home===name).length<=4);
    for(const p of changed){
      assert.ok(p.at.x>0&&p.at.x<1536&&p.at.y>0&&p.at.y<1024);
      if(!canVisit(p))assert.ok(Math.abs(p.at.x-p.x)<=p.travel+.01);
    }
  }
  assert.equal(seen.size,4);
  assert.deepEqual(pets.map(home),anchors);
  assert.deepEqual(complete,saved);
});
