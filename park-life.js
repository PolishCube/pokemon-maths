import {profiles, isCaught, hearts} from './game.js';

// One permanent spot per species in art/park.webp. Coordinates are measured
// at the feet or waterline. Keep families together along the natural contours.
const homes = {
  meadow:[
    [1,782,315],[2,844,291],[3,807,357],
    [10,745,181],[11,669,188],[12,825,151],
    [13,1148,106],[14,1078,145],[15,1166,163],
    [16,1218,164],[17,1268,192],[18,1344,246],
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
    // Swimmers have a second point in open water and a waterline as a
    // percentage of the illustration. Keep low heads and fins visible.
    [7,379,314,315,334,63],[8,250,273,320,256,61],[9,318,357,272,367,62],
    [54,201,286,263,267,63],[55,181,319],
    [60,395,370,329,349,72],[61,452,375,375,366,65],[62,345,386,293,368,61],
    [72,485,247,411,258,66],[73,546,246,482,263,68],
    [79,204,361],[80,149,261],
    [86,385,219,322,225,83],[87,437,215,382,235,76],
    [90,523,289,575,273,76],[91,592,276,531,289,78],
    [98,353,448],[99,489,420],
    [116,288,335,350,317,75],[117,262,374,327,358,76],
    [118,312,278,383,292,85],[119,344,239,362,298,74],
    [120,457,275,390,269,74],[121,417,332,360,345,73],
    [129,285,250,348,261,71],[130,490,195,422,218,77],
    [131,399,269,335,281,79],[134,548,324,489,306,77],
    [138,446,434],[139,483,331,420,349,71],[140,104,312],[141,638,404],
    [144,224,149],[147,337,309,284,333,79],[148,389,419,427,410,82],[149,572,200]
  ],
  oasis:[
    [21,1188,506],[22,1275,479],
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
    [4,431,686],[5,336,659],[6,334,605],
    [35,616,599],[36,686,562],
    [41,101,569],[42,190,509],
    [63,557,858],[64,472,884],[65,521,934],
    [66,466,734],[67,550,723],[68,508,796],
    [74,426,610],[75,522,596],[76,555,638],
    [81,642,672],[82,602,540],
    [88,236,729],[89,302,719],
    [92,116,650],[93,184,703],[94,273,678],
    [95,709,786],[100,364,841],[101,426,850],
    [106,638,813],[107,679,746],
    [109,236,838],[110,155,781],
    [124,610,762],[125,745,734],[126,377,715],[136,477,636],
    [137,731,597],[142,815,512],[146,198,577],[150,562,793]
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
    drink:[[879,371,855,386],[788,394,809,405],[1006,409,984,418],
      [1127,395,1151,406],[661,443,687,423],[1167,423,1144,404]]
  },
  oasis:{
    shade:[[1060,747],[1116,735],[1194,706],[1231,672]],
    eat:[[996,733,967,722],[926,737,947,724]],
    drink:[[1013,711,989,696],[1041,711,1018,695],[1068,709,1044,693]]
  },
  ridge:{
    eat:[[391,614,362,602],[480,778,454,763],[701,724,730,710]],
    drink:[[421,661,392,646],[544,857,516,846],[634,719,664,704]]
  }
};
const places=Object.entries(stops).flatMap(([home,group])=>
  Object.entries(group).flatMap(([action,points])=>points.map(([x,y,fx,fy])=>({home,action,x,y,fx,fy}))));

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
  },
  ridge:{
    edges:[[[242,555],[306,631],[281,658],[150,666],[205,704],[230,757]],
      [[299,739],[345,697],[396,748]],[[418,662],[485,646],[550,662]],
      [[496,686],[563,704],[618,734]],[[381,775],[492,747]]],
    guides:[[316,638],[354,678],[267,699],[291,722],[407,680],[412,753],
      [509,755],[491,695],[560,657],[589,679],[628,730],[650,768],[367,786]]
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

function walkTo(p,end,instant=false){
  p.velocity=0;
  p.elapsed=0;
  if(!instant&&distance(p.at,end)>1){
    p.action='move';
    if(p.lane){
      p.from=p.at;
      p.to={x:end.x,y:end.y};
      p.length=distance(p.from,p.to);
      p.face=Math.sign(end.x-p.at.x)||p.face;
      p.wake=0;
    }else p.path=route(p,{x:end.x,y:end.y});
  }else{
    p.at={x:end.x,y:end.y};
    settle(p);
  }
}

// Allow room for the food beside a large visitor's feet.
function beside(p,s){
  if(!s.fx||p.home==='pond')return s;
  const space=Math.max(Math.abs(s.x-s.fx),p.size*.51);
  return {x:s.fx+Math.sign(s.x-s.fx)*space,y:s.y};
}

// Float berries on a leaf in the resident's own stretch of water. Shore
// dwellers get a serving beside them without having to cross the lake.
function pondPicnic(p){
  if(!p.lane){
    const x=p.x+p.face*p.travel;
    return {action:'eat',x,y:p.y,fx:x+p.face*p.size*.44,fy:p.y-3};
  }
  const reach=Math.min(.55,p.size*.4/p.travel);
  const {x:fx,y:fy}=p.lane;
  return {action:'eat',fx,fy,x:fx+(p.x-fx)*reach,y:fy+(p.y-fy)*reach};
}

// Prefer nearby, vacant stops. A busy park can have several outings at
// once, but doesn't send the whole herd to a single patch of grass.
function findStop(p,pets,action,manual){
  let best, cost=Infinity;
  const others=pets.filter(q=>q!==p&&q.home===p.home);
  if(!manual&&others.filter(q=>q.spot).length>=2)return;
  if(p.home==='pond')return pondPicnic(p);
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
  if(action&&!p.activities.includes(action))return;
  p.spot=action?findStop(p,pets,action,true):null;
  walkTo(p,p.spot?beside(p,p.spot):p,instant);
}

// A slow push, glide and coast along a shallow arc. Bow the return swim
// the other way. The wake follows the tangent and dies away at a stop.
function swim(p,dt){
  p.elapsed+=dt;
  const t=Math.min(1,p.elapsed/(1.3+p.length/32));
  const along=t*t*(3-2*t);
  const bend=Math.sin(Math.PI*along)*p.length*.105*p.face;
  const x=p.from.x+(p.to.x-p.from.x)*along;
  const y=p.from.y+(p.to.y-p.from.y)*along+bend;
  p.angle=Math.atan2(y-p.at.y,Math.abs(x-p.at.x))*180/Math.PI;
  p.wake=4*t*(1-t);
  p.at={x,y};
  if(t===1){
    p.at={x:p.to.x,y:p.to.y};
    settle(p);
  }
}

function wander(p,pets){
  if(p.spot||p.lane&&p.at.x!==p.x){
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
