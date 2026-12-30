import {profiles, isCaught, hearts} from './game.js';
import {canStand,clear,route} from './park-terrain.js';

// One permanent spot per species in art/park.webp. Coordinates are measured
// at the feet or waterline. Keep families together along the natural contours.
const homes = {
  meadow:[
    [1,782,315],[2,844,291],[3,807,357],
    [10,757,180],[11,670,188],[12,825,126],
    [13,1142,123],[14,1060,182],[15,1165,158],
    [16,1204,177],[17,1256,194],[18,1305,241],
    [19,1039,301],[20,1107,328],
    [25,966,272],[26,1026,225],
    [29,613,459],[30,676,465],[31,555,469],
    [32,692,397],[33,755,377],[34,640,383],
    [37,1176,292],[38,1241,308],
    [39,709,158],[40,648,148],
    [43,1180,439],[44,1241,452],[45,1122,471],
    [46,914,370],[47,978,380],
    [48,1170,328],[49,1306,291],
    [58,1263,244],[59,1206,222],
    [69,857,360],[70,895,321],[71,1042,394],
    [77,1147,208],[78,954,179],
    [83,717,306],[108,740,460],[113,1104,156],[114,723,347],
    [122,1191,94],[123,602,158],[127,737,220],
    [132,992,322],[133,897,282],[143,857,237],[151,989,116]
  ],
  pond:[
    // Swimmers have a second point in open water and a waterline as a
    // percentage of the illustration. Keep low heads and fins visible.
    [7,379,314,315,334,63],[8,250,273,320,256,61],[9,318,357,272,367,62],
    [54,201,286,263,267,63],[55,100,369],
    [60,395,370,329,349,72],[61,452,375,375,366,65],[62,345,386,293,368,61],
    [72,485,247,411,258,66],[73,546,246,482,263,68],
    [79,207,389],[80,134,276],
    [86,385,219,336,233,83],[87,428,219,382,235,76],
    [90,534,279,583,259,76],[91,592,260,534,279,78],
    [98,319,448],[99,519,441],
    [116,288,335,350,317,75],[117,262,374,327,358,76],
    [118,312,278,383,292,85],[119,344,239,362,298,74],
    [120,443,270,390,269,74],[121,417,332,360,345,73],
    [129,285,250,348,261,71],[130,475,211,422,218,77],
    [131,399,269,335,281,79],[134,523,306,503,274,77],
    [138,463,424],[139,461,335,420,349,71],[140,90,308],[141,577,439],
    [144,224,149],[147,337,309,284,333,79],[148,389,419,427,410,82],[149,551,149]
  ],
  oasis:[
    [21,1188,506],[22,1275,479],
    [23,1206,646],[24,1260,672],
    [27,1107,779],[28,1148,718],
    [50,982,789],[51,1028,846],
    [52,1265,588],[53,1304,546],
    [56,1198,695],[57,1121,611],
    [84,1177,765],[85,1245,723],
    [96,869,727],[97,893,665],
    [102,969,755],[103,1041,597],
    [104,1065,818],[105,1024,878],
    [111,1030,777],[112,937,782],
    [115,1239,544],[128,1091,554],[135,1214,594],[145,1403,356]
  ],
  ridge:[
    [4,431,686],[5,336,659],[6,369,630],
    [35,558,607],[36,587,578],
    [41,101,569],[42,190,509],
    [63,557,858],[64,472,884],[65,505,929],
    [66,466,734],[67,550,723],[68,505,807],
    [74,426,618],[75,505,605],[76,537,579],
    [81,642,672],[82,602,540],
    [88,236,721],[89,297,722],
    [92,116,650],[93,184,703],[94,277,689],
    [95,709,786],[100,364,841],[101,426,850],
    [106,638,813],[107,663,766],
    [109,236,838],[110,155,781],
    [124,610,762],[125,737,750],[126,383,708],[136,477,636],
    [137,481,691],[142,815,512],[146,198,577],[150,562,793]
  ]
};
// The atlas pose determines how a resident gets about. Birds with folded
// wings perch and hop. Standing dragons keep their feet on the ground.
const grounded=new Set([6,16,17,18,21,83,94,123,137,149,150]);
const hoppers=new Set([16,17,18,19,21,25,29,32,35,39,52,56,83,104,133]);
const sliders=new Set([10,13,23,24,50,51,88,89,95,132]);
const distance = (p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
const activities=['shade','drink','eat'];
const menus={meadow:activities,oasis:activities,pond:['eat'],ridge:['drink','eat']};

// Each stop has space for one visitor. The last two numbers put the food
// or the ripple beside its face, on the painted fruit or water itself.
const stops={
  meadow:{
    shade:[[973,198],[1060,205],[694,178],[1255,218]],
    eat:[[940,253,913,243],[1080,222,1107,207],[1091,284,1118,278]],
    drink:[[879,371,855,386],[788,394,809,405],[1020,408,995,416],
      [1127,395,1151,406],[661,443,687,423],[1198,427,1173,405]]
  },
  oasis:{
    shade:[[1060,747],[1116,735],[1194,706],[1231,672]],
    eat:[[996,733,967,722],[926,737,947,724]],
    drink:[[1013,711,989,696],[1041,711,1018,695],[1068,709,1044,693]]
  },
  ridge:{
    eat:[[391,616,362,606],[486,750,456,739],[701,731,730,721]],
    drink:[[421,661,392,646],[549,861,516,846],[634,719,664,704]]
  }
};
const places=Object.entries(stops).flatMap(([home,group])=>
  Object.entries(group).flatMap(([action,points])=>points.map(([x,y,fx,fy])=>({home,action,x,y,fx,fy}))));

// The view and the route planner share these fixed kelp beds. Each pair of
// coordinates is a place to stop, facing the fronds from land or open water.
export const seaweed=[
  {name:'falls',x:474,y:170,fly:[[432,160]],walk:[[516,156]],swim:[[506,191]]},
  {name:'inlet',x:166,y:354,walk:[[136,332],[135,359]]},
  {name:'cove',x:391,y:441,walk:[[358,451],[425,441]],swim:[[364,426],[416,415]]},
  {name:'lilies',x:275,y:306,swim:[[244,293],[306,306]]},
  {name:'shallows',x:466,y:292,swim:[[435,287],[497,284]]}
];
for(const bed of seaweed){
  for(const access of ['walk','fly','swim']){
    for(const [x,y] of bed[access]||[]){
      places.push({home:'pond',action:'eat',x,y,fx:bed.x,fy:bed.y,bed,access});
    }
  }
}

// Dappled ground beneath the oak, grove and palms. Fade in at the edges.
const shadows={
  meadow:[[993,200,117,48],[703,179,86,29],[1275,216,74,25]],
  oasis:[[1062,750,102,34],[1175,711,78,30],[1230,676,64,24]]
};
export function shadeAt(p) {
  let cover=0;
  for(const [x,y,w,h] of shadows[p.home]||[]){
    const r=Math.hypot((p.at.x-x)/w,(p.at.y-y)/h);
    cover=Math.max(cover,Math.min(1,(1-r)*3));
  }
  return cover;
}

// Size each sprite to the space available around its home. A new catch
// never displaces a neighbour. Draw the foreground last for depth.
export function residents(state) {
  const pets=[];
  for(const [home,points] of Object.entries(homes)) {
    for(const [id,x,y,toX,toY,line] of points) {
      if(!isCaught(state,id))continue;
      const kind=profiles[id].flies&&!grounded.has(id)?'fly':line?'swim':'walk';
      const p={id,home,x,y,kind,activities:menus[home]};
      if(line)p.lane={x:toX,y:toY,line};
      pets.push(p);
    }
  }
  pets.sort((p,q)=>p.y-q.y);
  for (const p of pets) {
    const gap=Math.min(123,...pets.map(q=>p===q?Infinity:distance(p,q)));
    const size=gap*(hearts(p.id)===3 ? .86 : .76);
    p.size=Math.round(Math.min(size,p.kind==='swim'?75:104,p.y-35));
    if(p.lane){
      // Shorten a swim in a crowded pond so neighbours have room to float.
      const length=distance(p,p.lane);
      p.travel=Math.min(length,(gap-p.size*.64)*.82);
      p.lane.x=p.x+(p.lane.x-p.x)*p.travel/length;
      p.lane.y=p.y+(p.lane.y-p.y)*p.travel/length;
    }else{
      const range=p.kind==='fly'?28:p.home==='pond'?6:16;
      p.travel=Math.min(range,(gap-p.size*.78)*.42);
    }
    p.at={x:p.x,y:p.y};
    p.face=-1;
    p.action='idle';
    p.wait=3+Math.random()*Math.min(36,pets.length+5);
    p.quiet=0;
    p.turn=p.id%p.activities.length;
    p.speed=(p.kind==='fly'?76:48)+(p.id*17)%21;
    p.gait=p.kind!=='walk'?p.kind:hoppers.has(p.id)?'hop':sliders.has(p.id)?'slide':'walk';
    p.stride=.36+p.size*.003;
  }
  return pets;
}

function settle(p){
  p.wake=0;
  const spot=p.spot;
  p.action=spot?.action||'idle';
  if(spot?.fx)p.face=Math.sign(spot.fx-spot.x);
  p.wait=spot ? (p.action==='shade'?15:8)+Math.random()*7 : 16+Math.random()*16;
  p.quiet=1.6+Math.random()*2.4;
}

function pathTo(p,target){
  if(p.kind==='fly')return [target];
  return route(p.lane?'water':p.home,p.at,target);
}

function walkTo(p,end,instant=false){
  p.velocity=0;
  p.elapsed=0;
  const target={x:end.x,y:end.y};
  p.path=pathTo(p,target);
  if(!p.path){
    p.spot=null;
    settle(p);
    return;
  }
  if(!instant&&distance(p.at,end)>1){
    p.action='move';
    if(p.lane){
      p.course=swimCourse(p);
      p.face=p.course[0].face;
      p.wake=0;
    }
  }else{
    p.at=target;
    settle(p);
  }
}

// Allow room for the food beside a large visitor's feet.
function beside(p,s){
  if(!s.fx||s.bed&&(p.lane||s.fy>=s.y))return s;
  const space=Math.max(Math.abs(s.x-s.fx),p.size*.51);
  const at={x:s.fx+Math.sign(s.x-s.fx)*space,y:s.y};
  // A wide body on the near bank can hide the whole bed. Leave room for
  // the leaves while keeping a real walk and a clear stretch of bank.
  if(s.bed&&(distance(p,at)<28||!clear(p.home,s,at)))return s;
  return p.kind==='fly'||canStand(p.home,at)?at:s;
}

// Prefer nearby, vacant stops. A busy park can have several outings at
// once, but doesn't send the whole herd to a single patch of grass.
function findStop(p,pets,action,manual){
  let best, cost=Infinity;
  const others=pets.filter(q=>q!==p&&q.home===p.home);
  if(!manual&&others.filter(q=>q.spot).length>=2)return;
  for(const s of places){
    if(s.home!==p.home||s.action!==action)continue;
    if(s.access&&s.access!==p.kind)continue;
    const at=beside(p,s);
    let score=distance(p.at,at);
    if(s.bed){
      // An apparently close patch can be on the opposite side of an island.
      const path=pathTo(p,at);
      if(!path)continue;
      score=path.reduce((d,q,i)=>d+distance(i?path[i-1]:p.at,q),0);
      if(p.lane&&distance(p,at)<28)score+=55;
      if(others.some(q=>q.spot?.bed===s.bed))score+=250;
    }else if(p.kind!=='fly'){
      if(!canStand(p.home,at))continue;
      if(!clear(p.home,p.at,at))score+=80;
    }
    for(const q of others){
      const clearance=(p.size+q.size)*.37;
      const gap=Math.min(distance(q.at,at),distance(q.spot?beside(q,q.spot):q,at));
      if(gap<clearance)score+=(clearance-gap)*12;
      if(q.spot===s)score+=2000;
    }
    if(score<cost){best=s;cost=score;}
  }
  if(manual||cost<600)return best;
}

// A visitor can be directed while moving. Recalculate from the current
// position, leaving its home, progress and training question untouched.
export function direct(p,pets,action,instant=false){
  if(action&&!p.activities.includes(action))return;
  p.spot=action?findStop(p,pets,action,true):null;
  // If a bank has only one reachable approach, give a requested visitor
  // priority over a previous diner. Never stack two residents at that spot.
  const diner=p.spot?.bed&&pets.find(q=>q!==p&&q.spot===p.spot);
  if(diner){
    diner.spot=null;
    walkTo(diner,diner,instant);
  }
  walkTo(p,p.spot?beside(p,p.spot):p,instant);
  return diner;
}

// Use one push and coast for the entire outing, even around a rock.
// Straighten a leg if its curved path would touch the shore.
function swimCourse(p){
  let start=0;
  return p.path.map((to,i)=>{
    const from=i?p.path[i-1]:p.at;
    const length=distance(from,to);
    const face=Math.sign(to.x-from.x)||p.face;
    const bow=length*.21*face;
    const control={x:(from.x+to.x)/2,y:(from.y+to.y)/2+bow};
    const bend=clear('water',from,control)&&clear('water',control,to)?bow:0;
    const leg={from,to,start,length,bend,face};
    start+=length;
    return leg;
  });
}

function swim(p,dt){
  p.elapsed+=dt;
  const last=p.course.at(-1);
  const total=last.start+last.length;
  const t=Math.min(1,p.elapsed/(1.3+total/32));
  const travelled=t*t*(3-2*t)*total;
  const leg=p.course.find(l=>travelled<l.start+l.length)||last;
  const {from,to,start,length,bend,face}=leg;
  const along=(travelled-start)/length;
  const x=from.x+(to.x-from.x)*along;
  const y=from.y+(to.y-from.y)*along+2*along*(1-along)*bend;
  p.face=face;
  p.angle=Math.atan2(y-p.at.y,Math.abs(x-p.at.x))*180/Math.PI;
  p.wake=4*t*(1-t);
  p.at={x,y};
  if(t===1){
    p.at={x:to.x,y:to.y};
    settle(p);
  }
}

function wander(p,pets){
  if(p.spot||p.lane&&(p.at.x!==p.x||p.at.y!==p.y)){
    p.spot=null;
    walkTo(p,p);
    return;
  }
  const turn=p.turn++;
  if(p.home!=='pond'||turn%2===p.id%2){
    p.spot=findStop(p,pets,p.activities[turn%p.activities.length],false);
    if(p.spot){walkTo(p,beside(p,p.spot));return;}
  }
  if(p.lane){walkTo(p,p.lane);return;}
  const dx=(p.at.x>p.x?-1:1)*p.travel*(.5+.5*Math.random());
  const step={x:p.x+dx,y:p.y+p.travel*(Math.random()-.5)};
  // Local shuffles should never send a resident on a long detour.
  walkTo(p,p.kind==='fly'||canStand(p.home,step)&&clear(p.home,p.at,step)?step:p);
}

function move(p,dt){
  // Cut corners gently and ease into a stop instead of stopping at
  // every waypoint. All speeds are in map units per second.
  if(p.path.length>1&&distance(p.at,p.path[0])<16&&clear(p.home,p.at,p.path[1]))p.path.shift();
  const next=p.path[0], d=distance(p.at,next);
  const speed=p.path.length===1?Math.min(p.speed,Math.sqrt(300*d)):p.speed;
  p.velocity=Math.min(speed,p.velocity+dt*220);
  p.elapsed+=dt;
  const cycle=p.elapsed*2*Math.PI/p.stride;
  // Cover more ground mid-stride and almost none during the crouch and landing.
  const timing=p.gait==='hop'?1-.82*Math.cos(cycle+.45):p.gait==='walk'?1-.34*Math.cos(2*cycle):1;
  const step=p.velocity*dt*timing;
  if(d<=Math.max(.4,step)){
    p.at={x:next.x,y:next.y};
    p.path.shift();
    if(!p.path.length)settle(p);
    return;
  }
  const dx=next.x-p.at.x;
  if(Math.abs(dx)>4)p.face=Math.sign(dx);
  p.at.x+=dx*step/d;
  p.at.y+=(next.y-p.at.y)*step/d;
}

export function advance(pets,dt,selected,commanded,held) {
  const changed=[],busy=new Set();
  let travelling=0;
  for(const p of pets){
    if(p.action==='move'){
      busy.add(p.home);
      travelling++;
    }
    // Stay put for inspection, including while the player taps a moving sprite.
    if(p===held||p===selected&&(!commanded||p.action!=='move'))continue;
    if(p.action==='move'){
      if(p.lane)swim(p,dt);
      else move(p,dt);
      changed.push(p);
    }else{
      p.wait-=dt;
      if(p.quiet>0){
        busy.add(p.home);
        p.quiet-=dt;
      }
    }
  }
  // Automatic departures take turns. Honour direct commands immediately
  // and leave a quiet gap after each arrival in that habitat.
  if(travelling<2){
    let next;
    for(const p of pets){
      if(p===held||p===selected||p.wait>0||busy.has(p.home))continue;
      if(!next||p.wait<next.wait)next=p;
    }
    if(next){
      wander(next,pets);
      changed.push(next);
    }
  }
  return changed;
}
