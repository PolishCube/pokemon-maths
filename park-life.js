import {profiles, isCaught, hearts} from './game.js';

// One permanent spot per species in art/park.webp. Coordinates are measured
// at the feet or waterline. Keep families together along the natural contours.
const homes = {
  meadow:[
    [1,782,315],[2,844,291],[3,807,357],
    [10,745,181],[11,669,188],[12,825,151],
    [13,1148,106],[14,1078,145],[15,1166,163],
    [16,1268,125],[17,1324,172],[18,1392,189],
    [19,1039,301],[20,1107,328],
    [25,966,272],[26,1026,225],
    [29,615,459],[30,669,486],[31,558,477],
    [32,686,402],[33,746,377],[34,802,425],
    [37,1176,292],[38,1241,308],
    [39,704,128],[40,647,146],
    [43,1170,440],[44,1235,455],[45,1119,478],
    [46,912,354],[47,974,377],
    [48,1196,337],[49,1306,291],
    [58,1285,236],[59,1217,211],
    [69,857,360],[70,919,410],[71,1058,425],
    [77,1147,208],[78,1006,165],
    [83,656,314],[108,740,460],[113,1101,89],[114,689,354],
    [122,1207,100],[123,585,131],[127,713,233],
    [132,983,323],[133,897,282],[143,863,211],[151,989,116]
  ],
  pond:[
    [7,372,326],[8,253,305],[9,323,357],
    [54,207,269],[55,171,306],
    [60,400,364],[61,458,387],[62,339,401],
    [72,489,245],[73,551,261],
    [79,196,360],[80,151,260],
    [86,393,212],[87,440,239],
    [90,522,301],[91,597,285],
    [98,363,450],[99,490,420],
    [116,268,349],[117,247,393],
    [118,310,296],[119,353,244],
    [120,456,286],[121,418,318],
    [129,281,259],[130,470,201],[131,399,268],[134,588,340],
    [138,436,438],[139,483,340],[140,103,311],[141,640,406],
    [144,224,149],[147,268,218],[148,540,393],[149,552,168]
  ],
  oasis:[
    [21,1144,535],[22,1275,479],
    [23,1197,640],[24,1264,664],
    [27,1107,779],[28,1155,701],
    [50,982,789],[51,1028,846],
    [52,1276,558],[53,1356,520],
    [56,1055,614],[57,1132,609],
    [84,1177,765],[85,1245,723],
    [96,845,727],[97,904,695],
    [102,969,755],[103,999,650],
    [104,1075,825],[105,961,908],
    [111,1030,777],[112,908,768],
    [115,1210,555],[128,1105,566],[135,1241,601],[145,1403,356]
  ],
  ridge:[
    [4,418,677],[5,336,659],[6,290,495],
    [35,616,599],[36,686,562],
    [41,101,569],[42,190,509],
    [63,557,858],[64,472,884],[65,521,934],
    [66,466,734],[67,550,723],[68,508,796],
    [74,426,610],[75,522,596],[76,555,638],
    [81,642,672],[82,602,540],
    [88,236,729],[89,302,719],
    [92,116,650],[93,184,703],[94,268,604],
    [95,709,786],[100,364,841],[101,426,850],
    [106,638,813],[107,679,746],
    [109,236,838],[110,155,781],
    [124,610,762],[125,745,734],[126,377,715],[136,477,636],
    [137,731,597],[142,815,512],[146,198,577],[150,562,793]
  ]
};
const onBank = new Set([54,55,79,80,98,99,138,140,141]);
const hoppers=new Set([19,25,29,32,35,39,52,56,104,133]);
const sliders=new Set([10,13,23,24,50,51,88,89,95,132]);
const distance = (p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
export const facesRight = new Set([9,36,45,70,111,127,137,146]);
export const activities=['shade','drink','eat'];

// Each stop has space for one visitor. The last two numbers put the food
// or the ripple beside its face, on the painted fruit or water itself.
const stops={
  meadow:{
    shade:[[973,198],[1060,205],[694,178],[1255,218]],
    eat:[[940,253,913,243],[1080,222,1107,207],[1091,284,1118,278]],
    drink:[[879,371,855,386],[788,394,809,405],[1006,409,984,418],
      [1127,395,1151,406],[661,443,687,423],[1167,423,1144,404]]
  },
  oasis:{
    shade:[[1060,747],[1116,735],[1194,706],[1231,672]],
    eat:[[996,733,967,722],[926,737,947,724]],
    drink:[[1013,711,989,696],[1041,711,1018,695],[1068,709,1044,693]]
  }
};
const places=Object.entries(stops).flatMap(([home,group])=>
  activities.flatMap(action=>group[action].map(([x,y,fx,fy])=>({home,action,x,y,fx,fy}))));
export const canVisit=p=>!!stops[p.home];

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

// Sight lines on the painting. The gaps in the river are the two bridges.
// Guide points let a walker go around the pool, tree roots and flower beds.
const terrain={
  meadow:{
    edges:[
      [[579,350],[617,398],[680,424],[711,420]],
      [[749,426],[778,419],[806,399],[870,384],[930,386],[977,397],[994,433],
        [1055,443],[1103,427],[1145,403],[1201,382]],
      [[1237,390],[1292,402]],
      [[787,177],[858,210],[918,197]],
      [[899,335],[1012,351],[1101,372],[1156,353]],
      [[740,246],[827,263]],[[1137,265],[1214,269]]
    ],
    guides:[[725,402],[741,439],[754,402],[805,361],[876,316],[870,362],
      [936,218],[766,195],[710,268],[853,268],[1105,286],[1227,285],
      [1180,353],[1210,373],[1237,416],[1104,399],[990,379]]
  },
  oasis:{
    edges:[[[925,678],[998,652],[1086,650],[1110,672],[1057,698],[964,703],[925,678]]],
    guides:[[916,679],[962,637],[1094,634],[1130,674],[1099,707],[1037,719],[943,716]]
  }
};
const point=([x,y])=>({x,y});
const side=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
for(const area of Object.values(terrain)){
  area.guides=area.guides.map(point);
  area.edges=area.edges.flatMap(line=>line.slice(1).map((b,i)=>[point(line[i]),point(b)]));
}
function clear(area,a,b) {
  return !area.edges.some(([c,d])=>side(a,b,c)*side(a,b,d)<0&&side(c,d,a)*side(c,d,b)<0);
}

// Only look for a detour when something actually blocks the direct path.
// Dijkstra's algorithm runs over at most 19 points, once per outing.
function route(p,end) {
  const area=terrain[p.home];
  if(!area||p.kind==='fly'||clear(area,p.at,end))return [end];
  const remaining=new Set([...area.guides,end]);
  const costs=new Map([[p.at,0]]), previous=new Map();
  let current=p.at;
  while(current&&current!==end){
    let next, shortest=Infinity;
    for(const node of remaining){
      const cost=costs.get(current)+distance(current,node);
      if(cost<(costs.get(node)??Infinity)&&clear(area,current,node)){
        costs.set(node,cost);
        previous.set(node,current);
      }
      if(costs.get(node)<shortest){next=node;shortest=costs.get(node);}
    }
    remaining.delete(next);
    current=next;
  }
  const path=[end];
  for(let q=previous.get(end);q&&q!==p.at;q=previous.get(q))path.unshift(q);
  return path;
}

// Size each sprite to the space available around its home. A new catch
// never displaces a neighbour. Draw the foreground last for depth.
export function residents(state) {
  const pets=[];
  for(const [home,points] of Object.entries(homes)) {
    for(const [id,x,y] of points) {
      if(!isCaught(state,id))continue;
      const kind=profiles[id].flies?'fly':home==='pond'&&!onBank.has(id)?'swim':'walk';
      pets.push({id,home,x,y,kind});
    }
  }
  pets.sort((p,q)=>p.y-q.y);
  for (const p of pets) {
    const gap=Math.min(123,...pets.map(q=>p===q?Infinity:distance(p,q)));
    const size=gap*(hearts(p.id)===3 ? .86 : .76);
    p.size=Math.round(Math.min(size,p.kind==='swim'?75:104,p.y-35));
    p.travel=Math.min(p.kind==='walk'?16:28, (gap-p.size*.78)*.42);
    p.at={x:p.x,y:p.y};
    p.face=facesRight.has(p.id)?1:-1;
    p.action='idle';
    p.wait=.6+(p.id*1.41)%3;
    p.turn=p.id%activities.length;
    p.speed=(p.kind==='fly'?76:48)+(p.id*17)%21;
    p.gait=p.kind!=='walk'?p.kind:hoppers.has(p.id)?'hop':sliders.has(p.id)?'slide':'walk';
    p.stride=.36+p.size*.003;
  }
  return pets;
}

function settle(p){
  const spot=p.spot;
  p.action=spot?.action||'idle';
  if(spot?.fx)p.face=Math.sign(spot.fx-spot.x);
  p.wait=spot ? (p.action==='shade'?5:3.4)+Math.random()*2 : 1.2+Math.random()*3;
}

function walkTo(p,end,instant=false){
  p.path=instant?[]:route(p,{x:end.x,y:end.y});
  p.velocity=0;
  p.elapsed=0;
  if(!instant&&distance(p.at,end)>1){
    p.action='move';
  }else{
    p.at={x:end.x,y:end.y};
    settle(p);
  }
}

// Allow room for the food beside a large visitor's feet.
function beside(p,s){
  if(!s.fx)return s;
  const space=Math.max(Math.abs(s.x-s.fx),p.size*.51);
  return {x:s.fx+Math.sign(s.x-s.fx)*space,y:s.y};
}

// Prefer nearby, vacant stops. A busy park can have several outings at
// once, but doesn't send the whole herd to a single patch of grass.
function findStop(p,pets,action,manual){
  let best, cost=Infinity;
  const others=pets.filter(q=>q!==p&&q.home===p.home);
  if(!manual&&others.filter(q=>q.spot).length>=4)return;
  for(const s of places){
    if(s.home!==p.home||s.action!==action)continue;
    const at=beside(p,s);
    let score=distance(p.at,at);
    if(p.kind!=='fly'&&!clear(terrain[p.home],p.at,at))score+=80;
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
  p.spot=action?findStop(p,pets,action,true):null;
  walkTo(p,p.spot?beside(p,p.spot):p,instant);
}

function wander(p,pets){
  if(p.spot){
    p.spot=null;
    walkTo(p,p);
    return;
  }
  if(stops[p.home]){
    p.spot=findStop(p,pets,activities[p.turn++%activities.length],false);
    if(p.spot){walkTo(p,beside(p,p.spot));return;}
  }
  const dx=(p.at.x>p.x?-1:1)*p.travel*(.5+.5*Math.random());
  walkTo(p,{x:p.x+dx,y:p.y+p.travel*(Math.random()-.5)});
}

function move(p,dt){
  // Cut corners gently and ease into a stop instead of stopping at
  // every waypoint. All speeds are in map units per second.
  if(p.path.length>1&&distance(p.at,p.path[0])<16&&clear(terrain[p.home],p.at,p.path[1]))p.path.shift();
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
  const changed=[];
  for(const p of pets){
    // Stay put for inspection, including while the player taps a moving sprite.
    if(p===held||p===selected&&(!commanded||p.action!=='move'))continue;
    if(p.action==='move')move(p,dt);
    else if((p.wait-=dt)<=0)wander(p,pets);
    else continue;
    changed.push(p);
  }
  return changed;
}
