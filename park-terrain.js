// Coordinates follow the feet on the 1536 × 1024 island. Each habitat has
// a bank or plateau outline. Interior loops cut out rocks, roots and water.
// The two narrow necks in the meadow follow the wooden bridges.
const terrain={
  meadow:{
    loops:[
      [[566,154],[660,136],[791,133],[884,142],[1025,132],[1120,105],[1199,86],
       [1204,105],[1126,153],[1162,166],[1259,172],[1306,199],[1287,226],
       [1323,239],[1275,266],[1260,293],[1305,320],[1213,360],[1215,375],
       [1246,408],[1283,421],[1251,464],[1191,476],[1112,481],[1086,470],
       [1100,455],[1156,443],[1171,427],[1219,414],[1200,389],[1153,402],
       [1114,404],[1069,421],[1007,421],[1011,408],[991,393],[935,381],
       [876,378],[809,393],[768,413],[746,417],[719,400],[751,438],
       [772,443],[747,477],[675,481],[601,475],[548,480],[531,447],[588,431],
       [652,434],[725,437],[701,409],[666,415],[625,401],[611,372],[688,364],
       [714,320],[696,307],[734,285],[841,277],[823,247],[705,224],[626,192],[577,174]],
      [[772,195],[820,168],[898,171],[928,201],[883,222],[812,216]],
      [[889,334],[941,324],[1005,332],[1076,350],[1040,366],[976,359]],
      [[1128,263],[1178,238],[1217,271],[1160,273]],
      [[1083,372],[1168,342],[1185,357],[1150,383],[1081,393]]
    ],
    guides:[[687,177],[756,191],[807,153],[915,151],[945,206],[867,233],
      [851,266],[770,300],[713,373],[695,389],[711,406],[737,441],[812,373],
      [871,348],[918,313],[983,372],[1046,379],[1072,397],[1079,320],[1087,268],
      [1172,220],[1236,263],[1199,288],[1198,348],[1201,379],[1231,413],[1203,447]]
  },
  oasis:{
    loops:[
      [[836,711],[879,683],[896,634],[951,573],[1054,548],[1109,517],[1215,491],
       [1221,528],[1319,536],[1293,564],[1249,607],[1287,674],[1270,717],
       [1182,778],[1090,813],[1041,887],[1005,888],[969,837],[918,798],
       [921,773],[904,752],[845,742]],
      [[885,698],[923,646],[995,619],[1094,614],[1147,656],[1188,674],
       [1147,706],[1097,707],[1090,689],[1044,702],[952,705],[953,718],[900,713]]
    ],
    guides:[[871,696],[908,630],[963,589],[1077,597],[1149,600],[1206,659],
      [1210,691],[1157,723],[1080,714],[957,735],[895,725],[963,792],[1034,837]]
  },
  ridge:{
    loops:[
      [[188,717],[257,698],[280,672],[268,666],[294,644],[359,617],[475,596],
       [487,570],[548,573],[608,565],[579,606],[539,636],[517,652],[503,627],
       [450,666],[542,672],[600,684],[598,701],[633,706],[639,715],[668,718],
       [694,715],[741,722],[764,754],
       [789,777],[726,792],[592,852],[638,869],[564,910],[531,913],[512,950],
       [411,934],[394,915],[450,891],[370,871],[324,834],[422,812],[523,784],
       [489,755],[408,744],[342,685],[292,735],[250,735]],
      [[477,679],[551,686],[632,725],[716,741],[691,754],[594,732],[552,708]],
      [[360,646],[372,635],[401,631],[426,640],[417,656],[390,661],[365,658]],
      [[479,845],[489,834],[521,830],[551,840],[552,853],[528,862],[493,859]]
    ],
    guides:[[273,716],[314,672],[350,639],[360,664],[391,622],[425,632],[506,612],[549,589],
      [421,666],[468,674],[554,681],[590,691],[630,714],[648,722],[731,739],[719,771],
      [463,720],[519,712],[546,760],[532,796],[627,791],[476,837],[480,866],[558,854],[488,903]]
  },
  // Bank dwellers stay on their own small stretches of shoreline. Swimmers
  // use their separate water lanes, including when they swim to seaweed.
  pond:{
    loops:[
      [[521,146],[568,131],[588,164],[546,157]],
      [[85,300],[116,264],[152,264],[141,279],[105,298],[115,317],[88,315]],
      [[103,359],[140,354],[167,369],[222,385],[231,402],[165,382],[109,374]],
      [[319,440],[374,449],[367,465],[314,453]],
      [[422,449],[448,413],[477,415],[506,434],[583,429],[598,452],[500,461]]
    ],
    guides:[]
  }
};

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const point=([x,y])=>({x,y});
const side=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
for(const area of Object.values(terrain)){
  area.guides=area.guides.map(point);
  area.edges=area.loops.flatMap(loop=>loop.map((a,i)=>[point(a),point(loop[(i+1)%loop.length])]));
}

// Odd-even containment handles islands as well as obstacles inside a loop.
export function canStand(home,{x,y}){
  let inside=false;
  for(const [a,b] of terrain[home].edges){
    if((a.y>y)!==(b.y>y)&&x<a.x+(y-a.y)*(b.x-a.x)/(b.y-a.y))inside=!inside;
  }
  return inside;
}

// The endpoints are on land. Even a line through a corner must not take
// a shortcut over a cliff. Only round off turns with the same clearance.
export function clear(home,a,b){
  return !terrain[home].edges.some(([c,d])=>
    Math.max(a.x,b.x)>=Math.min(c.x,d.x)&&Math.min(a.x,b.x)<=Math.max(c.x,d.x)&&
    Math.max(a.y,b.y)>=Math.min(c.y,d.y)&&Math.min(a.y,b.y)<=Math.max(c.y,d.y)&&
    side(a,b,c)*side(a,b,d)<=0&&side(c,d,a)*side(c,d,b)<=0);
}

// Try the direct path first. Otherwise find the shortest safe detour
// through the guides. An isolated destination has no route, even instantly.
export function route(home,start,end){
  if(!canStand(home,start)||!canStand(home,end))return;
  if(clear(home,start,end))return [end];
  const remaining=new Set([...terrain[home].guides,end]);
  const costs=new Map([[start,0]]), previous=new Map();
  let current=start;
  while(current!==end){
    let next, shortest=Infinity;
    for(const node of remaining){
      const cost=costs.get(current)+distance(current,node);
      if(cost<(costs.get(node)??Infinity)&&clear(home,current,node)){
        costs.set(node,cost);
        previous.set(node,current);
      }
      if(costs.get(node)<shortest){next=node;shortest=costs.get(node);}
    }
    if(!next)return;
    remaining.delete(next);
    current=next;
  }
  const path=[end];
  for(let q=previous.get(end);q!==start;q=previous.get(q))path.unshift(q);
  return path;
}
