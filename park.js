import {profiles, species, isCaught, level, total, hearts} from './game.js';
import {paint} from './sprites.js';

export const homeNames = {meadow:'Meadow', pond:'Pond', oasis:'Oasis', ridge:'Ridge'};
const icons = {meadow:'park',pond:'water',oasis:'palm',ridge:'volcano'};
const centre = {meadow:210,pond:660,oasis:1100,ridge:1546};
const width = 1774, height = 887;
const $ = id=>document.getElementById(id);

// Coordinates follow the banks and ledges in art/park.webp.
// Each row is [y, left, right, number of spots]. Reserve the sky for fliers.
const bounds = {
  meadow:[
    [302,120,380,5],[362,58,348,6],[422,66,363,6],[482,45,365,6],
    [542,68,370,6],[602,48,351,6],[662,63,360,6],[723,128,310,4]
  ],
  pond:[
    [315,536,796,5],[380,505,777,5],[445,498,825,6],[510,528,797,5],
    [575,492,803,6],[640,546,810,5],[705,525,742,4]
  ],
  oasis:[
    [302,985,1231,4],[384,950,1273,5],[466,965,1290,5],
    [548,947,1268,5],[630,971,1284,5],[712,994,1154,3]
  ],
  ridge:[
    [311,1404,1664,4],[385,1374,1686,5],[459,1396,1712,5],
    [533,1372,1682,5],[607,1365,1679,5],[681,1390,1631,4]
  ]
};
const high = {
  meadow:[[166,73,311,5],[232,107,352,5]],
  pond:[[218,546,626,2]],
  oasis:[[221,983,1217,3]],
  ridge:[[156,1392,1640,5],[227,1373,1693,6]]
};
// Keep the first few residents close together in the wide part of each
// clearing so a portrait screen shows them without panning.
const clearing = [[0,0],[102,-131],[-97,134],[-119,-96],[114,88],
  [19,184],[-14,-164],[-128,13],[144,-23]];

function spots(rows,air=false) {
  return rows.flatMap(([y,x1,x2,n])=>Array.from({length:n},(_,i)=>({x:x1+(x2-x1)*i/(n-1),y,air})));
}
const distance = (p,q)=>Math.hypot(p.x-q.x,p.y-q.y);

// Lightweight, non-interactive accents at landmarks in the new panorama.
function scenery(terrain) {
  const marks={
    leaf:[[56,136],[154,117],[239,89],[300,121],[83,242]],
    cascade:[[723,89],[738,80],[746,68],[768,83],[787,67],[799,77]],
    glint:[[540,438],[727,312],[695,369],[560,592],[745,490],[762,642],[593,180],[1022,225]],
    sand:[[984,377],[1050,289],[1136,590],[1192,456],[1093,657]],
    ember:[[1450,229],[1522,231],[1633,193],[1699,278],[1758,301],[1593,809],[1491,855],[1686,765]]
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

// Spread the first few catches over the clearing. As it fills up, use
// smaller gaps, keeping a separate place for every member of the collection.
export function residents(state) {
  const result=[];
  for (const home of Object.keys(homeNames)) {
    const ids = Object.keys(state.score).map(Number)
      .filter(id=>isCaught(state,id)&&profiles[id].home===home)
      .sort((a,b)=>Number(profiles[a].flies)-Number(profiles[b].flies)||a-b);
    const middle = {x:centre[home],y:475};
    const open = ids.length<=clearing.length ?
      clearing.slice(0,ids.length).map(([dx,dy])=>({x:middle.x+dx,y:middle.y+dy})):
      [...spots(bounds[home]),...spots(high[home],true)];
    for (const p of open) p.clearance=250;
    for(const id of ids) {
      const flies=profiles[id].flies;
      let best, value = -Infinity;
      for(const candidate of open) {
        if(candidate.air && !flies) continue;
        const priority = candidate.clearance - distance(candidate,middle)*.24 - (candidate.air ? 35 : 0);
        if (priority>value) { best=candidate; value=priority; }
      }
      open.splice(open.indexOf(best),1);
      result.push({id,home,x:best.x,y:best.y,kind:flies?'fly':home==='pond'?'swim':'walk'});
      for(const other of open) other.clearance=Math.min(other.clearance,distance(best,other));
    }
  }
  for (const p of result) {
    const nearest = Math.min(182,...result.map(q=>p===q ? Infinity : distance(p,q)));
    p.size=Math.round(nearest*(hearts(p.id)===3 ? .84 : .76));
    p.travel=Math.max(1,Math.min(42,Math.round((nearest-p.size)*.45)));
  }
  return result;
}

export function openPark({state,show,icon,go,effect,moving},target) {
  const pets=residents(state);
  const preferred = target || (isCaught(state,state.id) ? state.id : state.lastCaught);
  const initial = pets.find(p=>p.id===preferred) || pets[0];
  const locations=Object.keys(homeNames);
  show('park',icon('park')+'My Park <small>'+pets.length+'/'+total+'</small>',`
    <div id="parkView" role="region" aria-label="Park landscape" tabindex="0">
      <div id="terrain"></div>
    </div>
    <div id="magnify">
      <button class="key square" id="closer" aria-label="Zoom in">+</button>
      <button class="key square" id="further" aria-label="Zoom out">−</button>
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
  let magnification=target && initial ? (initial.size<60 ? 2 : 1) : 0, selected=null;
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
      <div><strong>${species[id]}</strong><small>Level ${level(state,id)} · ${profiles[id].op} · ${hearts(id)} hearts</small></div>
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
    el.onclick=()=>{
      effect('bounce');
      if (selected===el) hideCard();
      else visit(p,el);
    };
    nodes.set(p.id,el);
    terrain.append(el);
  }
  terrain.onclick=e=>{if(e.target===terrain&&pets.length)hideCard();};
  const markers = Object.fromEntries(locations.map(home=>[home,[centre[home]/width,.52]]));
  function locate(x,y,animate) {
    view.scrollTo({left:x*terrain.clientWidth-view.clientWidth/2,top:y*terrain.clientHeight-view.clientHeight/2,
      behavior:animate&&moving()?'smooth':'instant'});
  }
  function highlight(home) {
    current=home;
    for(const t of tabs)t.setAttribute('aria-pressed',String(t.dataset.home===home));
  }
  function resize(point) {
    const zoom = [1,1.55,2.25,3.25][magnification];
    const base = Math.max(view.clientWidth,view.clientHeight*width/height,740);
    terrain.style.width=Math.ceil(base*zoom)+'px';
    terrain.style.height=Math.ceil(base*zoom*height/width)+'px';
    $('closer').disabled=magnification===3;
    $('further').disabled=magnification===0;
    locate(...point,false);
  }
  function zoom(delta) {
    const point=[(view.scrollLeft+view.clientWidth/2)/terrain.clientWidth,(view.scrollTop+view.clientHeight/2)/terrain.clientHeight];
    magnification=Math.min(3,Math.max(0,magnification+delta));
    resize(point);
  }
  $('closer').onclick=()=>zoom(1);
  $('further').onclick=()=>zoom(-1);
  for (const t of tabs) t.onclick=()=>{
    if (pets.length) hideCard();
    const home=t.dataset.home;
    highlight(home);
    if (view.clientWidth>=terrain.clientWidth*.68) {
      magnification=Math.max(magnification,1);
      resize(markers[home]);
    } else locate(...markers[home],true);
    effect('tap');
  };
  view.onscroll=()=>{
    if (terrain.clientWidth<=view.clientWidth*1.15) return;
    // At the ends of a wide screen the camera hits an edge before
    // the first or last habitat can be exactly centred.
    const extent=terrain.clientWidth-view.clientWidth;
    const offset=home=>Math.max(0,Math.min(extent,
      markers[home][0]*terrain.clientWidth-view.clientWidth/2));
    const distance=home=>Math.abs(offset(home)-view.scrollLeft);
    const nearest=locations.reduce((a,b)=>distance(a)<=distance(b)?a:b);
    if (nearest!==current) highlight(nearest);
  };
  // iPhone pans with native touch scrolling. Also support mouse dragging.
  let drag;
  view.onpointerdown=e=>{
    if(e.pointerType==='mouse'&&e.target===terrain) {
      drag={x:e.clientX+view.scrollLeft,y:e.clientY+view.scrollTop};
      view.setPointerCapture(e.pointerId);
    }
  };
  view.onpointermove=e=>{
    if(drag) view.scrollTo(drag.x-e.clientX,drag.y-e.clientY);
  };
  view.onlostpointercapture=()=>{drag=null;};
  highlight(current);
  const position = ()=>initial && target ? [initial.x/width,initial.y/height] : markers[current];
  resize(position());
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
      resize(p ? [p.x/width,p.y/height] : markers[current]);
    }
  });
  observer.observe(view);
  return ()=>observer.disconnect();
}
