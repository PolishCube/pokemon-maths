import {profiles, species, isCaught, level, total, hearts} from './game.js';
import {paint} from './sprites.js';

export const homeNames = {meadow:'Meadow', pond:'Pond', ridge:'Ridge'};
const icons = {meadow:'park',pond:'water',ridge:'rock'};
const centre = {meadow:275,pond:768,ridge:1240};
const width = 1536, height=1024;
const $ = id=>document.getElementById(id);

// Walkable regions in the map artwork, in pixels. Each row is [y, left,
// right, number of spots]. Extra high perches are reserved for fliers.
const bounds = {
  meadow:[
    [226,253,433,4],[288,192,414,5],[350,132,410,6],[412,128,440,6],
    [474,120,400,6],[536,94,450,7],[598,110,448,7],[660,177,400,5],
    [722,224,396,4],[784,256,452,4]
  ],
  pond:[
    [248,646,881,4],[325,604,916,5],[402,601,912,5],[479,597,911,5],
    [556,625,918,5],[633,610,854,4],[710,603,883,5],[787,670,842,3]
  ],
  ridge:[
    [240,1300,1360,2],[304,1145,1300,3],[368,1131,1311,4],
    [432,1065,1375,6],[496,1130,1430,6],[560,1064,1360,6],
    [624,1079,1364,5],[688,1051,1307,5],[752,1123,1259,3]
  ]
};
// Keep small groups in the middle of each clearing, within one phone view.
// With larger populations fill the usable area out towards the banks.
const clearings = {
  meadow:[[268,472],[360,295],[180,613],[179,371],[374,561],[309,712],[303,220],[138,489],[380,410]],
  pond:[[766,480],[657,310],[852,639],[638,564],[889,374],[704,735],[825,268],[600,407],[897,515]],
  ridge:[[1248,486],[1156,648],[1298,299],[1378,510],[1111,443],[1269,701],[1162,337],[1322,585],[1148,545]]
};

const high = {
  meadow:[[162,170,470,6],[229,90,193,3],[298,82,133,2]],
  ridge:[[157,1066,1451,7],[217,1000,1232,5],[290,1400,1460,2],[365,1408,1468,2]]
};
function spots(rows,air=false) {
  return rows.flatMap(([y,x1,x2,n])=>Array.from({length:n},(_,i)=>({x:x1+(x2-x1)*i/(n-1),y,air})));
}
const distance = (p,q)=>Math.hypot(p.x-q.x,p.y-q.y);

// Spread the first few catches over the clearing. As it fills up, use
// smaller gaps, keeping a separate place for every member of the collection.
export function residents(state) {
  const result=[];
  for (const home of Object.keys(homeNames)) {
    const ids = Object.keys(state.score).map(Number)
      .filter(id=>isCaught(state,id)&&profiles[id].home===home)
      .sort((a,b)=>Number(profiles[a].flies)-Number(profiles[b].flies)||a-b);
    const open = ids.length<=clearings[home].length ?
      clearings[home].slice(0,ids.length).map(([x,y])=>({x,y})):
      [...spots(bounds[home]),...spots(high[home]||[],true)];
    const middle = {x:centre[home],y:480};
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
        <span>${homeNames[home]} <small>${pets.filter(p=>p.home===home).length}</small></span>
      </button>`).join('')}
    </div>`);
  const view=$('parkView'), terrain=$('terrain'), card=$('visitCard');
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
  const markers = {meadow:[.19,.5],pond:[.5,.5],ridge:[.81,.5]};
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
    const base = Math.max(view.clientWidth,view.clientHeight*1.5,740);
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
    const x=(view.scrollLeft+view.clientWidth/2)/terrain.clientWidth;
    highlight(x<.34?'meadow':x>.66?'ridge':'pond');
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
  const position = ()=>initial && (target || initial.size<60) ? [initial.x/width,initial.y/height] : markers[current];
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
