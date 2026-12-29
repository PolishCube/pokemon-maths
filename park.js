import {profiles, species, isCaught, level, total, hearts, practiceSign} from './game.js';
import {paint} from './sprites.js';

export const homeNames = {meadow:'Meadow', pond:'Pond', oasis:'Oasis', ridge:'Ridge'};
const icons = {meadow:'park',pond:'water',oasis:'palm',ridge:'volcano'};
const width=1536, height=1024;
const $ = id=>document.getElementById(id);
const landmarks = {
  meadow:[974,252], pond:[365,297], oasis:[1099,685], ridge:[432,694]
};

// One permanent spot per species in art/park.webp. Coordinates are measured
// at the feet or waterline. Keep families together along the natural contours.
const homes = {
  meadow:[
    [1,782,315],[2,844,291],[3,807,357],
    [10,745,181],[11,669,188],[12,825,151],
    [13,1148,106],[14,1078,145],[15,1166,163],
    [16,1268,125],[17,1324,172],[18,1392,189],
    [19,1039,301],[20,1107,328],
    [25,958,258],[26,1019,228],
    [29,615,459],[30,669,486],[31,558,477],
    [32,686,402],[33,746,377],[34,802,425],
    [37,1176,292],[38,1241,308],
    [39,704,128],[40,647,146],
    [43,1170,440],[44,1235,455],[45,1119,478],
    [46,935,374],[47,990,387],
    [48,1196,337],[49,1306,291],
    [58,1285,236],[59,1217,211],
    [69,863,381],[70,918,418],[71,1058,425],
    [77,1099,193],[78,1032,181],
    [83,656,314],[108,740,460],[113,1101,89],[114,689,354],
    [122,1207,100],[123,585,131],[127,713,233],
    [132,984,310],[133,896,276],[143,875,210],[151,989,116]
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
    [23,1199,628],[24,1255,685],
    [27,1100,734],[28,1182,710],
    [50,982,789],[51,1028,846],
    [52,1276,558],[53,1356,520],
    [56,1070,619],[57,1165,589],
    [84,1156,777],[85,1238,738],
    [96,845,727],[97,921,694],
    [102,980,725],[103,997,647],
    [104,1075,803],[105,961,908],
    [111,1032,758],[112,923,768],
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
const distance = (p,q)=>Math.hypot(p.x-q.x,p.y-q.y);

// Lightweight, non-interactive accents at landmarks in the new panorama.
function scenery(terrain) {
  const marks={
    leaf:[[819,88],[853,122],[947,87],[992,96],[1204,133],[717,279]],
    cascade:[[311,120],[325,129],[338,120],[348,130]],
    glint:[[351,237],[409,272],[222,291],[465,367],[1053,672],[1295,710],[1399,519],[1454,683],[875,924]],
    sand:[[1081,552],[1020,703],[968,768],[1178,585],[1120,741]],
    ember:[[105,584],[174,570],[220,592],[291,649],[102,688],[229,752],[148,856],[370,713]]
  };
  const layer=document.createElement('div');
  layer.className='scenery';
  layer.setAttribute('aria-hidden','true');
  for(const [kind,points] of Object.entries(marks)){
    points.forEach(([x,y],i)=>{
      const bit=document.createElement('i');
      bit.className=kind;
      bit.style.left=x/width*100+'%';
      bit.style.top=y/height*100+'%';
      bit.style.animationDelay=(-i*1.713-.16)+'s';
      layer.append(bit);
    });
  }
  terrain.append(layer);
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
    p.travel=Math.min(10, Math.floor((gap-p.size)*.37));
  }
  for(const p of pets)p.y-=Math.round(.41*p.size);
  return pets;
}

export function openPark({state,show,icon,go,effect,moving},target) {
  const pets=residents(state);
  const preferred = target || (isCaught(state,state.id) ? state.id : state.lastCaught);
  const initial = pets.find(p=>p.id===preferred) || pets[0];
  const locations=Object.keys(homeNames);
  show('park',icon('park')+'My Park <small>'+pets.length+'/'+total+'</small>',`
    <div id="parkView" role="region" aria-label="Park landscape" tabindex="0">
      <div id="terrain"></div>
      <div id="islandHelp">Tap the map to explore</div>
    </div>
    <div id="magnify">
      <button class="key square" id="closer" aria-label="Zoom in">+</button>
      <button class="key square" id="further" aria-label="Zoom out">−</button>
      <button class="key square" id="whole" aria-label="View whole island" title="Island map">${icon('map')}</button>
    </div>
    <div id="visitCard" class="panel" aria-live="polite" hidden></div>
    <div id="habitats" role="group" aria-label="Habitats">
      ${locations.map(home=>`<button class="key" data-home="${home}">${icon(icons[home])}
        <span>${homeNames[home]}</span><small>${pets.filter(p=>p.home===home).length}</small>
      </button>`).join('')}
    </div>`);
  const view=$('parkView'), terrain=$('terrain'), card=$('visitCard');
  if(moving())scenery(terrain);
  let current=initial?.home || 'meadow';
  const zooms=[1,1.48,2.15,3.1,4.4];
  const homeZoom=()=>(view.clientWidth<view.clientHeight||view.clientWidth<980) ? 1 : 0;
  let magnification=target && initial ? (initial.size<60 ? 2 : 1) : homeZoom();
  let selected=null,overview=false,previous=null,scale=0;
  const tabs = Array.from($('habitats').children);
  const hideCard = ()=>{
    if (selected) selected.classList.remove('selected');
    selected=null;
    card.hidden=true;
  };
  function visit(p,el) {
    hideCard();
    const {id} = p;
    selected=el;
    el.classList.add('selected');
    card.innerHTML=`<canvas></canvas>
      <div><strong>${species[id]}</strong><small>Level ${level(state,id)} · ${practiceSign(state,id) || (state.mode==='mix'?'Mixed':'?')} · ${hearts(id)} hearts</small></div>
      <button class="key go" id="train">Train</button>
      <button class="dismiss" aria-label="Dismiss details">${icon('close')}</button>`;
    card.hidden=false;
    paint(card.querySelector('canvas'),id);
    $('train').onclick=()=>go(id);
    card.querySelector('.dismiss').onclick=hideCard;
  }
  const nodes = new Map();
  for (const p of pets) {
    const el = document.createElement('button');
    el.className='resident '+p.kind;
    el.dataset.pet=p.id;
    el.setAttribute('aria-label',species[p.id]+', level '+level(state,p.id)+', '+homeNames[p.home]);
    el.style.left=p.x/width*100+'%';
    el.style.top=p.y/height*100+'%';
    el.style.width=p.size/width*100+'%';
    el.style.setProperty('--delay',(-p.id*1.37)+'s');
    el.style.setProperty('--pace',(5+p.id%7*.72)+'s');
    el.style.setProperty('--roam',p.travel/p.size*100+'%');
    el.innerHTML='<span><canvas></canvas></span>';
    paint(el.querySelector('canvas'),p.id);
    el.onclick=e=>{
      e.stopPropagation();
      if(overview){
        overview=false;
        magnification=p.size<60?2:1;
        resize([p.x,p.y]);
      }
      effect('bounce');
      if (selected===el) hideCard();
      else visit(p,el);
    };
    nodes.set(p.id,el);
    terrain.append(el);
  }
  const spans={};
  const markers=Object.fromEntries(locations.map(home=>{
    const group=pets.filter(p=>p.home===home);
    // When only a few residents have arrived, frame the group itself.
    if(!group.length||group.length>8)return [home,landmarks[home]];
    const left=Math.min(...group.map(p=>p.x-p.size/2));
    const right=Math.max(...group.map(p=>p.x+p.size/2));
    spans[home]=right-left;
    const y=group.reduce((sum,p)=>sum+p.y,0)/group.length;
    return [home,[(left+right)/2,y]];
  }));
  function highlight(home) {
    current=home;
    for(const t of tabs)t.setAttribute('aria-pressed',String(t.dataset.home===home));
  }
  const midpoint=()=>[(view.scrollLeft+view.clientWidth/2)/scale,(view.scrollTop+view.clientHeight/2)/scale];
  function offset([x,y]) {
    return [Math.max(0,Math.min(terrain.clientWidth-view.clientWidth,x*scale-view.clientWidth/2)),
      Math.max(0,Math.min(terrain.clientHeight-view.clientHeight,y*scale-view.clientHeight/2))];
  }
  function locate(point,animate=false) {
    const [left,top]=offset(point);
    view.scrollTo({left,top,behavior:animate&&moving()?'smooth':'instant'});
  }
  function resize(point,frameGroup=false,restoreScale=0) {
    const w=view.clientWidth,h=view.clientHeight;
    const base=Math.max(w/width,h/height,.57);
    const fit=Math.min((w-(h<550?154:28))/width,(h-(h<550?40:228))/height);
    const normal=base*zooms[magnification];
    const framed=frameGroup&&spans[current]&&magnification===1
      ? Math.max(base*1.08,Math.min(normal,(w-12)/spans[current])):normal;
    const next=overview?fit:restoreScale||framed;
    const animate=frameGroup&&scale===next;
    scale=next;
    terrain.style.width=Math.ceil(width*scale)+'px';
    terrain.style.height=Math.ceil(height*scale)+'px';
    view.classList.toggle('overview',overview);
    view.style.setProperty('--map-half',height*scale/2+'px');
    $('whole').setAttribute('aria-pressed',String(overview));
    $('whole').setAttribute('aria-label',overview?'Return to park':'View whole island');
    $('closer').disabled=magnification===zooms.length-1;
    $('further').disabled=magnification===0;
    if(overview)view.scrollTo({left:0,top:0,behavior:'instant'});
    else locate(point,animate);
  }
  function zoom(delta) {
    const point=midpoint();
    magnification=Math.max(0,Math.min(zooms.length-1,magnification+delta));
    resize(point);
  }
  $('closer').onclick=()=>zoom(1);
  $('further').onclick=()=>zoom(-1);
  $('whole').onclick=()=>{
    if(!overview) {
      if(pets.length)hideCard();
      previous={point:midpoint(),scale};
    }
    overview=!overview;
    resize(previous.point,false,previous.scale);
  };
  terrain.onclick=e=>{
    if(overview){
      const rect=terrain.getBoundingClientRect();
      const point=[(e.clientX-rect.left)/scale,(e.clientY-rect.top)/scale];
      overview=false;
      magnification=1;
      resize(point);
    }else if(e.target===terrain&&pets.length)hideCard();
  };
  for(const t of tabs)t.onclick=()=>{
    if(pets.length)hideCard();
    const home=t.dataset.home;
    highlight(home);
    magnification=1;
    overview=false;
    resize(markers[home],true);
    effect('tap');
  };
  // Compare actual scroll destinations, including the limits at the
  // island's edges. Panning north or south can change the habitat too.
  view.onscroll=()=>{
    if(overview)return;
    const distance=home=>{
      const [x,y]=offset(markers[home]);
      return Math.hypot(x-view.scrollLeft,y-view.scrollTop);
    };
    let nearest=current;
    for(const home of locations)if(distance(home)+3<distance(nearest))nearest=home;
    if(nearest!==current)highlight(nearest);
  };
  // iPhone pans with native touch scrolling. Also support mouse dragging.
  let drag;
  view.onpointerdown=e=>{
    if(!overview&&e.pointerType==='mouse'&&e.target===terrain) {
      drag={x:e.clientX+view.scrollLeft,y:e.clientY+view.scrollTop};
      view.setPointerCapture(e.pointerId);
    }
  };
  view.onpointermove=e=>{
    if(drag) view.scrollTo(drag.x-e.clientX,drag.y-e.clientY);
  };
  view.onlostpointercapture=()=>{drag=null;};
  highlight(current);
  if(initial && (target || (preferred && !spans[current])))resize([initial.x,initial.y]);
  else resize(markers[current],true);
  if (target && initial) visit(initial,nodes.get(initial.id));
  if (!pets.length) {
    card.innerHTML=`<div><strong>Your park is waiting!</strong><small>Catch a Pokémon to see it here.</small></div>
      <button class="key go" id="begin">Play</button>`;
    card.hidden=false;
    $('begin').onclick=()=>$('modal').close();
  }
  let lastSize=view.clientWidth+'x'+view.clientHeight;
  const observer = new ResizeObserver(()=>{
    const size=view.clientWidth+'x'+view.clientHeight;
    if (lastSize!==size) {
      lastSize=size;
      const p = selected && pets.find(p=>p.id===Number(selected.dataset.pet));
      if(overview)previous.scale=0;
      else if(!selected)magnification=homeZoom();
      resize(p ? [p.x,p.y] : markers[current],!p);
    }
  });
  observer.observe(view);
  return ()=>observer.disconnect();
}
