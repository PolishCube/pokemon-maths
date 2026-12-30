import test from 'node:test';
import assert from 'node:assert/strict';
import {advance,direct,residents,seaweed,shadeAt} from '../park-life.js';
import {canStand,clear,route} from '../park-terrain.js';
import {hearts, total} from '../game.js';

const stateFor=ids=>({score:Object.fromEntries(ids.map(id=>[id,hearts(id)]))});
const complete=stateFor(Array.from({length:total},(_,i)=>i+1));
const home=p=>({x:p.x,y:p.y});

test('Mountain peaks, water, lava and tree roots are off limits to walkers',()=>{
  for(const [area,x,y] of [
    ['meadow',802,425],['meadow',919,410],['meadow',858,193],['meadow',854,389],
    ['ridge',686,562],['ridge',731,597],['ridge',334,605],['ridge',178,602],
    ['ridge',392,646],['ridge',516,846],['ridge',664,704],
    ['pond',379,314],['pond',638,404],['oasis',1008,667],['oasis',904,769],['oasis',1356,520]
  ])assert.equal(canStand(area,{x,y}),false,area+' '+x+','+y);
  // No direct fallback, even if both endpoints are valid but on opposite banks.
  assert.equal(route('pond',{x:134,y:276},{x:519,y:441}),undefined);
  assert.equal(route('ridge',{x:431,y:686},{x:731,y:597}),undefined);
});

test('Walkers use the two bridges, including when sent back partway',()=>{
  for(const [id,left,right] of [[31,702,750],[44,1200,1248]]){
    const pets=residents(stateFor([id])), [p]=pets;
    direct(p,pets,'eat');
    for(let i=0;i<300&&p.at.y>410;i++)advance(pets,.05,p,true);
    assert.ok(p.at.y<=410&&p.at.x>=left&&p.at.x<=right);
    direct(p,pets,null);
    for(let i=0;i<300&&p.action==='move';i++){
      advance(pets,.05,p,true);
      assert.ok(canStand(p.home,p.at));
    }
    assert.deepEqual(p.at,home(p));
  }
});

test('Every walking route and return stays on land in sparse and full parks',()=>{
  const full=residents(complete);
  for(const resident of full.filter(p=>p.kind==='walk')){
    for(const pets of [full,residents(stateFor([resident.id]))]){
      const p=pets.find(q=>q.id===resident.id);
      assert.ok(canStand(p.home,p.at),'Home for '+p.id);
      for(const action of p.activities){
        for(const target of [action,null]){
          direct(p,pets,target);
          for(let i=0;i<400&&p.action==='move';i++){
            const before={...p.at};
            advance([p],.05,p,true);
            assert.ok(canStand(p.home,p.at)&&clear(p.home,before,p.at),'Route for '+p.id);
          }
          assert.equal(p.action,target||'idle','Arrival for '+p.id);
        }
        assert.deepEqual(p.at,home(p));
        direct(p,pets,action,true);
        assert.equal(p.action,action);
        assert.ok(canStand(p.home,p.at));
        direct(p,pets,null,true);
        assert.deepEqual(p.at,home(p));
      }
    }
  }
});

test('Residents independently take the outings available in their habitat and return',()=>{
  for(const {id,activities} of residents(complete)){
    const pets=residents(stateFor([id])), [p]=pets;
    const seen=new Set();
    for(let i=0;i<3000;i++){
      const previous=p.action;
      advance(pets,.1);
      if(activities.includes(p.action)){
        seen.add(p.action);
        if(p.action==='shade')assert.ok(shadeAt(p)>.6);
        else assert.equal(Math.sign(p.spot.fx-p.at.x),p.face);
      }
      if(previous==='move'&&p.action==='idle'&&seen.size===activities.length&&p.at.x===p.x)break;
    }
    assert.deepEqual(seen,new Set(activities),'Outings for '+id);
    assert.deepEqual(p.at,home(p),'Home visit for '+id);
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
    for(const name of ['meadow','oasis','ridge','pond'])assert.ok(bookings.filter(s=>s.home===name).length<=2);
    for(const p of changed){
      assert.ok(p.at.x>0&&p.at.x<1536&&p.at.y>0&&p.at.y<1024);
      if(p.kind==='walk')assert.ok(canStand(p.home,p.at));
      if(p.lane)assert.ok(canStand('water',p.at));
      if(p.home==='pond'&&p.action==='idle')assert.ok(Math.abs(p.at.x-p.x)<=p.travel+.01);
    }
  }
  assert.equal(seen.size,4);
  assert.deepEqual(pets.map(home),anchors);
  assert.deepEqual(complete,saved);
});

test('A 37-resident park takes turns, rests between outings and responds to directions immediately',()=>{
  const pets=residents(stateFor([1,4,6,7,8,9,10,12,16,19,21,23,25,26,27,29,32,35,37,39,41,43,46,50,52,54,56,60,63,66,74,77,86,104,118,129,131]));
  const seen=new Set();
  for(let i=0;i<3000;i++){
    const changed=advance(pets,.1);
    const moving=pets.filter(p=>p.action==='move');
    assert.ok(moving.length<=2);
    assert.equal(new Set(moving.map(p=>p.home)).size,moving.length);
    for(const p of changed){
      seen.add(p.id);
      if(p.action==='idle')assert.ok(p.wait>=16);
      if(p.spot&&p.action!=='move')assert.ok(p.wait>=8);
    }
  }
  assert.equal(seen.size,37);
  const p=pets.find(q=>q.id===4);
  direct(p,pets,null,true);
  direct(p,pets,'drink');
  assert.equal(p.action,'move');
  assert.equal(p.spot.action,'drink');
});

test('Every pond resident travels to shared seaweed and back, alone and in a full park',()=>{
  const full=residents(complete);
  const pond=full.filter(p=>p.home==='pond');
  const original=structuredClone(seaweed);
  const visited=new Set();
  assert.equal(pond.length,36);
  for(const resident of pond){
    for(const pets of [full,residents(stateFor([resident.id]))]){
      const p=pets.find(q=>q.id===resident.id);
      for(const action of ['eat',null]){
        direct(p,pets,action);
        assert.equal(p.action,'move','Trip for '+p.id);
        for(let i=0;i<300&&p.action==='move';i++){
          const previous={...p.at};
          advance([p],.05,p,true);
          if(p.kind==='fly')continue;
          const area=p.lane?'water':'pond';
          assert.ok(canStand(area,p.at)&&clear(area,previous,p.at),'Path for '+p.id);
        }
        assert.equal(p.action,action||'idle','Arrival for '+p.id);
        if(!action)continue;
        const {bed,fx,fy,access}=p.spot;
        assert.ok(seaweed.includes(bed));
        assert.deepEqual([fx,fy],[bed.x,bed.y]);
        assert.equal(access,p.kind);
        assert.equal(Math.sign(fx-p.at.x),p.face);
        assert.ok(Math.hypot(p.at.x-p.x,p.at.y-p.y)>20,'Walk or swim for '+p.id);
        assert.ok(Math.hypot(p.at.x-fx,p.at.y-fy)<55);
        visited.add(bed);
      }
      assert.deepEqual(p.at,home(p));
      direct(p,pets,'eat',true);
      assert.equal(p.action,'eat');
      direct(p,pets,null,true);
      assert.deepEqual(p.at,home(p));
    }
  }
  assert.equal(visited.size,seaweed.length);
  assert.deepEqual(seaweed,original);
});

test('Articuno and Dragonite can share the falls while Slowpoke walks along the bank',()=>{
  const pets=residents(stateFor([79,144,149]));
  const [bird,dragon,slowpoke]=[144,149,79].map(id=>pets.find(p=>p.id===id));
  for(const p of pets)direct(p,pets,'eat');
  for(let i=0;i<100&&pets.some(p=>p.action==='move');i++)advance(pets,.05);
  assert.ok(pets.every(p=>p.action==='eat'));
  assert.deepEqual([bird.kind,dragon.kind,slowpoke.kind],['fly','walk','walk']);
  assert.equal(bird.spot.bed.name,'falls');
  assert.equal(bird.spot.bed,dragon.spot.bed);
  assert.ok(bird.at.x<bird.spot.fx&&dragon.at.x>dragon.spot.fx);
  assert.equal(slowpoke.spot.bed.name,'inlet');
  assert.ok(slowpoke.at.x+slowpoke.size*.5<=slowpoke.spot.fx);
});

test('Two shore residents take turns at the same approach',()=>{
  const pets=residents(stateFor([99,141]));
  const [first,second]=pets;
  direct(first,pets,'eat',true);
  const seat=first.spot;
  direct(second,pets,'eat');
  assert.equal(first.spot,null);
  assert.equal(first.action,'move');
  assert.equal(second.spot,seat);
  for(let i=0;i<100&&pets.some(p=>p.action==='move');i++)advance(pets,.05);
  assert.deepEqual(first.at,home(first));
  assert.equal(second.action,'eat');
});

test('Paddlers leave their open-water lanes for a fixed bed when fed mid-swim',()=>{
  for(const {id} of residents(complete).filter(p=>p.lane)){
    const pets=residents(stateFor([id])), [p]=pets;
    p.wait=0;
    p.turn=id%2+1;
    advance(pets,.1);
    for(let i=0;i<8;i++)advance(pets,.1);
    assert.ok(p.wake>0&&p.wake<=1);
    assert.notDeepEqual(p.at,home(p));
    const at={...p.at};
    direct(p,pets,'eat');
    assert.deepEqual(p.at,at);
    for(let i=0;i<100&&p.action==='move';i++){
      advance(pets,.1,p,true);
      assert.ok(canStand('water',p.at));
    }
    assert.equal(p.action,'eat');
    assert.equal(p.wake,0);
    assert.ok(seaweed.includes(p.spot.bed));
    assert.notDeepEqual([p.spot.fx,p.spot.fy],[p.lane.x,p.lane.y]);
    direct(p,pets,null,true);
    assert.deepEqual(p.at,home(p));
  }
});

test('Resting poses stay grounded and all 151 residents can eat',()=>{
  const pets=residents(complete);
  for(const p of pets){
    if([4,5,6,16,17,18,21,83,149].includes(p.id))assert.equal(p.kind,'walk');
    if([16,17,18].includes(p.id))assert.equal(p.gait,'hop');
    assert.ok(p.activities.includes('eat'));
    assert.equal(p.activities.includes('drink'),p.home!=='pond');
    assert.equal(p.activities.includes('shade'),['oasis','meadow'].includes(p.home));
    for(const activity of p.activities){
      direct(p,pets,activity);
      for(let i=0;i<300&&p.action==='move';i++)advance([p],.1,p,true);
      assert.equal(p.action,activity,'Resident '+p.id);
      direct(p,pets,null,true);
      assert.deepEqual(p.at,home(p));
    }
  }
});
