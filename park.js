import {species, isCaught, level, total, hearts, practiceSign} from './game.js';
import {paint} from './sprites.js';
import {wings} from './park-wings.js';
import {depth,frontLimit,plantTrees} from './park-trees.js';
import {residents, direct, advance, shadeAt, seaweed} from './park-life.js';

export const homeNames = {meadow:'Meadow', pond:'Pond', oasis:'Oasis', ridge:'Ridge'};
const icons = {meadow:'park',pond:'water',oasis:'palm',ridge:'volcano'};
const width=1536, height=1024;
const $ = id=>document.getElementById(id);
const center = p=>[p.at.x,p.at.y-(p.lane?p.lane.line/100-.48:.42)*p.display];
const landmarks = {
  meadow:[974,252], pond:[365,297], oasis:[1099,685], ridge:[432,694]
};

// Lightweight, non-interactive accents at landmarks in the new panorama.
function scenery(terrain) {
  const marks={
    leaf:[[727,108],[806,114],[954,95],[1034,113],[1256,147],[1290,167]],
    cascade:[[318,120],[331,129],[340,120],[346,130]],
    glint:[[351,237],[409,272],[222,291],[465,367],[1053,672],[1295,710],[1399,519],[1454,683],[875,924]],
    sand:[[1081,812],[1020,721],[968,768],[1248,585],[1120,741]],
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

function flap(p,el,amount){
  if(p.beat===undefined)p.beat=wings(el.querySelector('canvas'),p.id)||null;
  p.beat?.(amount);
}

// CSS moves the body. Only touch the canvas for a short blink or wing
// adjustment. Passing zero restores the open-eyed, resting illustration.
function idleDetail(p,el,dt){
  if(p.action!=='idle'||p.beat===null)return;
  p.phase=(p.phase+dt)%p.cycle;
  if(p.id===25){
    const blink=dt>0&&p.phase<.14;
    if(blink!==p.blink){
      paint(el.querySelector('canvas'),p.id,blink);
      p.blink=blink;
    }
    return;
  }
  const t=(p.phase-p.cycle*.1)/.78;
  if(dt&&t>=0&&t<1){
    const beats=[12,15,49].includes(p.id)?2:1;
    flap(p,el,.34*Math.sin(t*beats*Math.PI)**2);
    p.flutter=true;
  }else if(p.flutter){
    p.beat?.(0);
    p.flutter=false;
  }
}

function pose(p,el){
  // Moving the button itself keeps the hit target under the sprite at every zoom.
  const dx=(p.at.x-p.x)/p.display*100,dy=(p.at.y-p.y)/p.display*100;
  el.style.translate=dx+'% '+dy+'%';
  el.style.zIndex=depth(p);
  el.style.setProperty('--front',frontLimit(p));
  el.firstChild.style.transform='scaleX('+(-p.face)+')';
  if(p.kind==='fly'){
    if(p.action==='move'){
      const rate=[12,15,49].includes(p.id)?3.8:[41,42].includes(p.id)?2.6:1.65;
      flap(p,el,(1-Math.cos(p.elapsed*rate*2*Math.PI))*.5*Math.min(1,p.velocity/40));
    }else if(el.dataset.action==='move'||p.flutter)p.beat?.(0);
    p.flutter=false;
  }
  if(p.lane){
    el.style.setProperty('--turn',-p.face);
    el.style.setProperty('--heading',-(p.angle||0)+'deg');
    el.style.setProperty('--wake',(p.wake||0).toFixed(2));
  }else{
    el.style.setProperty('--light',(1-.19*shadeAt(p)).toFixed(2));
  }
  if(el.dataset.action!==p.action){
    if(p.id===25&&(p.blink||p.action==='shade'||el.dataset.action==='shade')){
      paint(el.querySelector('canvas'),25,p.action==='shade');
      p.blink=false;
    }
    el.dataset.action=p.action;
  }
  if(p.home==='pond'&&el.dataset.feeding!==p.spot?.bed?.name){
    if(p.spot)el.dataset.feeding=p.spot.bed.name;
    else delete el.dataset.feeding;
  }
  if(p.spot?.fx){
    el.style.setProperty('--item-x',50+(p.spot.fx-p.at.x)*100/p.display+'%');
    el.style.setProperty('--item-y',(p.lane?.line||94)+(p.spot.fy-p.at.y)*100/p.display+'%');
  }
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
  let current=initial?.home || 'meadow';
  const zooms=[1,1.48,2.15,3.1,4.4];
  const homeZoom=()=>(view.clientWidth<view.clientHeight||view.clientWidth<980) ? 1 : 0;
  let magnification=target && initial ? (initial.size<60 ? 2 : 1) : homeZoom();
  let selected=null,overview=false,previous=null,scale=0;
  let commanded=false,following=false,held=null;
  const tabs = Array.from($('habitats').children);
  const nodes = new Map();
  const refreshTrees=plantTrees(terrain,pets,width,height);
  // These beds belong to the landscape, even if the pond is empty.
  for(const {name,x,y} of seaweed){
    terrain.insertAdjacentHTML('beforeend',`<svg class="seaweed" data-bed="${name}" aria-hidden="true"
      style="left:${x/width*100}%;top:${y/height*100}%;z-index:${y}">
      <use href="#seaweed-bed"/></svg>`);
  }
  const hideCard = ()=>{
    if (selected){
      const el=nodes.get(selected.id);
      el.classList.remove('selected','inspecting');
      if(commanded&&!moving()){
        direct(selected,pets,null,true);
        pose(selected,el);
      }
    }
    selected=null;
    refreshTrees(null);
    commanded=following=false;
    card.hidden=true;
  };
  function focusPoint(p) {
    const [x,y]=center(p);
    const item=p.spot?.fx;
    const dx=item?Math.sign(item-p.spot.x)*p.display*.11:0;
    // Leave room above the card for the resident and its destination.
    return [x+dx,y+Math.max(0,view.clientHeight-card.offsetTop-70)/(2*scale)];
  }
  function visit(p,el) {
    hideCard();
    const {id} = p;
    selected=p;
    refreshTrees(p);
    el.classList.add('selected');
    if(p.action==='move')el.classList.add('inspecting');
    const options={shade:[icons[p.home],'Shade'],drink:['water','Drink'],eat:[p.home==='pond'?'seaweed':'apple','Eat']};
    const outings='<section class="outings" aria-label="Park activities">'+p.activities.map(action=>{
        const [symbol,name]=options[action];
        return `<button data-outing="${action}" aria-pressed="false">${icon(symbol)}${name}</button>`;
      }).join('')+'</section>';
    card.innerHTML=`<canvas></canvas>
      <div><strong>${species[id]}</strong><small>Level ${level(state,id)} · ${practiceSign(state,id) || (state.mode==='mix'?'Mixed':'?')} · ${hearts(id)} hearts</small></div>
      <button class="key go" id="train">Train</button>
      <button class="dismiss" aria-label="Dismiss details">${icon('close')}</button>${outings}`;
    card.hidden=false;
    paint(card.querySelector('canvas'),id);
    $('train').onclick=()=>go(id);
    card.querySelector('.dismiss').onclick=hideCard;
    const commands=card.querySelectorAll('[data-outing]');
    for(const button of commands)button.onclick=()=>{
      const action=button.getAttribute('aria-pressed')==='true'?null:button.dataset.outing;
      for(const item of commands)item.setAttribute('aria-pressed',String(action===item.dataset.outing));
      el.classList.remove('inspecting');
      commanded=following=true;
      effect('tap');
      const leaving=direct(p,pets,action,!moving());
      if(leaving)pose(leaving,nodes.get(leaving.id));
      pose(p,el);
      refreshTrees(selected);
      locate(focusPoint(p));
    };
  }
  for (const p of pets) {
    const el = document.createElement('button');
    el.className='resident '+p.kind;
    if(p.gait==='hop'||p.gait==='slide')el.classList.add(p.gait);
    el.dataset.pet=p.id;
    el.setAttribute('aria-label',species[p.id]+', level '+level(state,p.id)+', '+homeNames[p.home]);
    el.style.left=p.x/width*100+'%';
    el.style.top=p.y/height*100+'%';
    // Spread neighbouring species across the cycle so a whole family
    // doesn't turn or breathe in unison. Each cycle has two gestures.
    p.cycle=6.2+(p.id*19%23)*.1;
    p.phase=p.cycle*(p.id*67%total)/total;
    el.style.setProperty('--cycle',p.cycle+'s');
    el.style.setProperty('--delay',-p.phase+'s');
    el.style.setProperty('--lean',p.id%2?'1.9deg':'-1.9deg');
    el.style.setProperty('--stride',p.stride+'s');
    el.innerHTML='<span><canvas></canvas></span>';
    if(p.lane){
      el.style.setProperty('--line',p.lane.line+'%');
      el.insertAdjacentHTML('beforeend',`
        <svg class="wake" aria-hidden="true"><use href="#pond-wake"/></svg>
        <svg class="surface" aria-hidden="true"><use href="#pond-surface"/></svg>`);
    }
    el.insertAdjacentHTML('beforeend','<i aria-hidden="true"></i>');
    paint(el.querySelector('canvas'),p.id);
    p.display=p.size;
    el.onpointerdown=()=>{held=p;};
    el.onpointerup=el.onpointercancel=el.onpointerleave=()=>{held=null;};
    el.onclick=e=>{
      e.stopPropagation();
      if(overview){
        overview=false;
        magnification=p.size<60?2:1;
        resize(center(p));
        schedule();
      }
      effect('bounce');
      if (selected===p) hideCard();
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
    const y=group.reduce((sum,p)=>sum+center(p)[1],0)/group.length;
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
    // The highest zoom should still fit the visitor and a snack on a phone.
    const limit=Math.min(w*.73,h*.43)/scale;
    for(const p of pets){
      p.display=Math.min(p.size,limit);
      const el=nodes.get(p.id);
      el.style.width=p.display/width*100+'%';
      pose(p,el);
    }
    refreshTrees(selected);
    view.classList.toggle('overview',overview);
    view.style.setProperty('--map-half',height*scale/2+'px');
    $('whole').setAttribute('aria-pressed',String(overview));
    $('whole').setAttribute('aria-label',overview?'Return to park':'View whole island');
    $('closer').disabled=magnification===zooms.length-1;
    $('further').disabled=magnification===0;
    if(overview)view.scrollTo({left:0,top:0,behavior:'instant'});
    else locate(following?focusPoint(selected):point,animate);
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
    schedule();
  };
  terrain.onclick=e=>{
    if(overview){
      const rect=terrain.getBoundingClientRect();
      const point=[(e.clientX-rect.left)/scale,(e.clientY-rect.top)/scale];
      overview=false;
      magnification=1;
      resize(point);
      schedule();
    }else if(e.target===terrain&&pets.length)hideCard();
  };
  for(const t of tabs)t.onclick=()=>{
    if(pets.length)hideCard();
    const home=t.dataset.home;
    highlight(home);
    magnification=1;
    overview=false;
    resize(markers[home],true);
    schedule();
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
  view.onwheel=view.onkeydown=()=>{following=false;};
  view.onpointerdown=e=>{
    following=false;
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
  if(initial && (target || (preferred && !spans[current])))resize(center(initial));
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
      if(overview)previous.scale=0;
      else if(!selected)magnification=homeZoom();
      resize(selected?center(selected):markers[current],!selected);
    }
  });
  observer.observe(view);
  const details=pets.filter(p=>p.id===25||p.kind==='fly');
  const reduction=matchMedia('(prefers-reduced-motion: reduce)');
  let frame, last=0;
  function animate(now) {
    if(now-last>=1000/32){
      const dt=Math.min(.1,(now-last)/1000);
      const changed=advance(pets,dt,selected,commanded,held);
      last=now;
      if(following&&changed.includes(selected))locate(focusPoint(selected));
      for(const p of changed)pose(p,nodes.get(p.id));
      if(changed.length)refreshTrees(selected,changed);
      for(const p of details)idleDetail(p,nodes.get(p.id),dt);
    }
    frame=requestAnimationFrame(animate);
  }
  function schedule(){
    cancelAnimationFrame(frame);
    terrain.classList.toggle('paused',overview||!moving()||document.hidden);
    if(moving()&&!terrain.querySelector('.scenery'))scenery(terrain);
    if(!overview&&moving()&&!document.hidden&&pets.length){
      last=performance.now();
      frame=requestAnimationFrame(animate);
    }else for(const p of details)idleDetail(p,nodes.get(p.id),0);
  }
  document.addEventListener('visibilitychange',schedule);
  reduction.addEventListener('change',schedule);
  schedule();
  return ()=>{
    observer.disconnect();
    cancelAnimationFrame(frame);
    document.removeEventListener('visibilitychange',schedule);
    reduction.removeEventListener('change',schedule);
  };
}
