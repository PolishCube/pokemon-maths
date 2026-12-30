import {start, restore, tryAnswer, question, another, choose, nextWild, nextIn, species, dexNumber,
  storageKey, isCaught, caughtCount, areas, areaOf, limits, hearts, answer, total, profiles,
  challenge, level, partial, isRevealed, operators, practiceSign} from './game.js';
import {groupHint} from './hints.js';
import {openPark, homeNames} from './park.js';
import {paint, ready} from './sprites.js';
import {watchUpdates} from './updates.js';

const $ = id => document.getElementById(id);
const icon = name => `<svg class="pixel" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const modal = $('modal'), content = $('content');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let state, saved = true, busy = false, offline = false, sound, speech;
try { state = restore(localStorage.getItem(storageKey)); }
catch { state = start(); saved = false; }
const name = () => species[state.id];
const goal = ()=>hearts(state.id);
const filled = () => state.won ? goal() : partial(state,state.id);
const countText = () => caughtCount(state) + '/' + total;
const moving = () => state.motion && !reduced.matches;
const words = {'+':'plus','−':'take away','×':'times','÷':'divided by'};
const operations = {'+':'Addition','−':'Subtraction','×':'Multiplication','÷':'Division'};
const spoken = q => `What is ${q.a} ${words[q.op]} ${q.b}?`;
const sayAnswer = q=>`${q.a} ${words[q.op]} ${q.b} equals ${answer(q)}.`;
const announce = s => { $('message').textContent = s; };
function save() {
  try { localStorage.setItem(storageKey, JSON.stringify(state)); saved = true; }
  catch { saved = false; }
}

// Short, non-musical effects. Create the context only on a user gesture.
function effect(type) {
  if (!state.sound || document.hidden) return;
  try {
    sound ??= new (window.AudioContext || window.webkitAudioContext)();
    if (sound.state === 'suspended') sound.resume().catch(()=>{});
    const [begin,end,duration] = {
      tap:[490,320,.06], bounce:[368,860,.15], success:[480,1270,.2],
      caught:[270,1850,.42], retry:[292,180,.15]
    }[type];
    const osc = sound.createOscillator(), amp = sound.createGain(), t = sound.currentTime;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(begin,t);
    osc.frequency.exponentialRampToValueAtTime(end,t+duration);
    amp.gain.setValueAtTime(.001,t);
    amp.gain.exponentialRampToValueAtTime(.095,t+.01);
    amp.gain.exponentialRampToValueAtTime(.0001,t+duration);
    osc.connect(amp).connect(sound.destination);
    osc.start(t);osc.stop(t+duration+.01);
  } catch { /* Audio is optional. */ }
}
function quiet() {
  if (speech) window.speechSynthesis?.cancel();
  speech = null;
}
function read(text) {
  quiet();
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) { help(); return; }
  speech = new SpeechSynthesisUtterance(text);
  speech.lang = 'en-AU';
  speech.rate = .87;
  speech.onerror = e=>{
    if (e.utterance === speech && !['canceled','interrupted'].includes(e.error) && !state.won)
      prompt('No voice available. Try Hint.','retry');
  };
  speechSynthesis.speak(speech);
}
document.addEventListener('visibilitychange',()=>{
  if (document.hidden) { quiet(); sound?.suspend().catch(()=>{}); }
});
function heartBar(n, animate=false) {
  return Array.from({length:goal()},(_,i)=>
    `<svg class="heart${i<n?' filled':''}${animate && i===n-1?' new':''}" aria-hidden="true"><use href="#i-heart"/></svg>`).join('');
}
function meter(animate) {
  $('meter').innerHTML = heartBar(filled(),animate);
  $('meter').setAttribute('aria-label',`${filled()} of ${goal()} hearts`);
  $('count').textContent = countText();
}
function hop(count=0) {
  if (!moving()) return;
  $('friend').classList.remove('hopping');
  void $('friend').offsetWidth;
  $('friend').classList.add('hopping');
  for (let i=0;i<count;i++) {
    const angle = (i / count) * Math.PI * 2, d = 75+Math.random()*(count>8?155:60);
    const star = document.createElementNS('http://www.w3.org/2000/svg','svg');
    star.innerHTML = '<use href="#i-spark"/>';
    star.style.setProperty('--x',Math.cos(angle)*d+'px');
    star.style.setProperty('--y',Math.sin(angle)*d+'px');
    star.style.setProperty('--turn',Math.floor(Math.random()*220)+'deg');
    star.style.animationDelay = Math.random()*.16+'s';
    $('burst').append(star);
    setTimeout(()=>star.remove(),1100);
  }
}
function catchBall() {
  if (!moving()) return;
  const ball = document.createElement('div');
  ball.className = 'catch-ball';
  ball.innerHTML = icon('ball');
  const stage = $('friend').parentElement;
  stage.append(ball);
  stage.classList.add('catching');
  setTimeout(()=>{
    stage.classList.remove('catching');
    ball.remove();
    hop(22);
  },1020);
}

function prompt(text,cls='') {
  $('prompt').className = cls;
  $('prompt').textContent = text;
}
function equation(q,solved=false) {
  $('sum').classList.toggle('long',q.a>9 || q.b>9);
  $('sum').innerHTML = `<span>${q.a}</span><span class="op">${q.op}</span><span>${q.b}</span><span>=</span>`+
    (solved ? `<span class="solved">${answer(q)}</span>` : '<span class="mark">?</span>');
  $('sum').setAttribute('aria-label',solved ? sayAnswer(q) : spoken(q));
}

function draw(focus=false) {
  const {id,q,wrong,won} = state;
  const seen = isRevealed(state);
  document.body.classList.toggle('still',!state.motion);
  $('world').dataset.area = areaOf(id).id;
  $('name').textContent = name();
  $('friend').setAttribute('aria-label','Greet '+name());
  paint($('sprite'),id);
  meter(false);
  $('quiz').hidden = won;
  $('result').hidden = !won;
  $('hint').lastElementChild.textContent = won ? 'Info' : 'Hint';
  if (won) {
    const first = level(state,id) === 1;
    const complete = caughtCount(state) === total;
    $('reward').innerHTML = heartBar(goal());
    $('congrats').textContent = first ? name()+' caught!' : name()+' reached level '+level(state,id)+'!';
    $('summary').textContent = first && complete ? 'You caught all 151 Pokémon!' :
      first ? 'Visit '+name()+' in your park!' : 'You earned '+goal()+' more hearts!';
    $('next').innerHTML = (complete ? 'Keep training' : 'Next Pokémon')+' '+icon('next');
    if (focus) $('next').focus({preventScroll:true});
    return;
  }
  const training = isCaught(state,id);
  const left = goal()-filled();
  if (seen) prompt('The answer is '+answer(q)+'. Keep going!');
  else if (wrong.length) {
    const tip = wrong[0]>answer(q) ? 'Try a smaller number.' : 'Try a bigger number.';
    prompt('One retry. '+tip,'retry');
  } else if (!filled()) prompt('Fill '+goal()+' hearts to '+(training?'level up!':'catch '+name()+'!'));
  else prompt(`${left} more heart${left===1?'':'s'} to ${training?'level up':'catch '+name()}!`);
  equation(q,seen);
  $('another').hidden = !seen;
  $('answers').hidden = seen;
  if (seen) {
    $('answers').replaceChildren();
    if (focus) $('another').focus({preventScroll:true});
    return;
  }
  $('answers').innerHTML = q.choices.map(n=>
    `<button class="key${n>=100?' large':''}${wrong.includes(n)?' wrong':''}" data-value="${n}" ${wrong.includes(n)?'disabled':''}>${n}</button>`).join('');
  if (focus) $('answers').querySelector('button:not(:disabled)').focus({preventScroll:true});
}
function submit(button) {
  if (busy || modal.open || !button || button.disabled) return;
  quiet();
  const focus = button.matches(':focus-visible');
  const q = state.q, value = Number(button.dataset.value), result = tryAnswer(state,value);
  if (result === 'ignore') return;
  save();
  if (result==='retry'||result==='missed') {
    effect('retry');
    draw(focus);
    if (result==='retry') {
      $('answers').querySelector('.wrong').classList.add('new');
      announce($('prompt').textContent+' '+spoken(q));
    } else {
      announce(sayAnswer(q)+' Choose Next question to keep going.');
    }
    return;
  }
  busy = true;
  meter(true);
  const won = state.won;
  prompt(won ? (goal()===2?'Two hearts!':'Three hearts!') : 'That’s right!','ok');
  announce('Correct! '+answer(q)+'. '+filled()+' of '+goal()+' hearts.');
  equation(q,true);
  for (const option of $('answers').children) {
    option.disabled = true;
    option.classList.add(option===button?'right':'faded');
  }
  effect(won?'caught':'success');
  if (result==='caught') catchBall();
  else hop(won?24:6);
  setTimeout(()=>{
    busy = false;
    draw(focus);
    announce(won ? $('congrats').textContent+' '+$('summary').textContent : spoken(state.q));
  }, result==='caught' && moving()?1060:760);
}
function go(id) {
  if (busy) return;
  quiet();
  choose(state,id);
  save();
  if (modal.open) modal.close();
  draw();
  announce(name()+'. '+spoken(state.q));
  effect('bounce');
  hop();
}

let stopPark;
function leavePark() {
  stopPark?.();
  stopPark = null;
  // Dialog content can hold up to 151 animated sprites.
  if (modal.dataset.page==='park') content.replaceChildren();
}
modal.addEventListener('close',leavePark);
function park(id) {
  if (busy) return;
  leavePark();
  stopPark = openPark({state,show,icon,go,effect,moving},id);
}
function show(page,title,html) {
  if (busy) return;
  quiet();
  if (modal.dataset.page==='park') leavePark();
  modal.dataset.page = page;
  $('title').innerHTML = title;
  content.innerHTML = html;
  content.scrollTop = 0;
  if (!modal.open) modal.showModal();
  $('close').focus({preventScroll:true});
}
function map() {
  show('map',icon('map')+'Choose a place',areas.map((a,i)=>
    `<button class="route" data-route="${i}" style="--pos:${i*50}%">
      ${a===areaOf(state.id)?'<span class="here">You are here</span>':''}
      <span class="row">${a.name}<small>${caughtCount(state,a)} / ${a.route.length}</small></span>
    </button>`).join(''));
  content.querySelectorAll('.route').forEach((el,i)=>{
    el.onclick = ()=>go(areas[i]===areaOf(state.id) && !state.won ? state.id : nextIn(state,areas[i]));
  });
}
function dex(filter='',scroll=0) {
  show('dex',icon('dex')+'Pokédex',`<div class="search"><input type="search" id="find" autocomplete="off" aria-label="Find a Pokémon" placeholder="Search" maxlength="36"><span>${countText()} caught</span></div><div class="grid" id="grid"></div>`);
  function list() {
    const query = $('find').value.trim().toLowerCase().replace(/^#/,'');
    const grid = $('grid');
    grid.replaceChildren();
    for (let id = 1; id <= total; id++) {
      if (!species[id].toLowerCase().includes(query) && !dexNumber(id).includes(query)) continue;
      const el = document.createElement('button');
      const caught = isCaught(state,id);
      el.className = 'tile'+(caught?' caught':'')+(state.id === id?' active':'');
      el.dataset.id = id;
      const suffix = caught?'Lv. '+level(state,id):partial(state,id)+'/'+hearts(id);
      const sign = practiceSign(state,id) || (state.mode==='mix'?'↻':'?');
      const task = operations[sign] || (state.mode==='mix'?'Mixed questions':'Sign revealed when you start');
      el.innerHTML = `<small><span class="operator-badge" data-op="${sign}">${sign}</span>${dexNumber(id)} · ${suffix}</small><canvas></canvas>${species[id]}`;
      el.setAttribute('aria-label',species[id]+', '+task+(caught?', caught, level '+level(state,id):', '+partial(state,id)+' of '+hearts(id)+' hearts'));
      paint(el.querySelector('canvas'),id);
      el.onclick = ()=>info(id,$('find').value,content.scrollTop);
      grid.append(el);
    }
    if (!grid.children.length) grid.innerHTML = '<p style="grid-column:1/-1">No matches. Try a different name or number.</p>';
  }
  $('find').value = filter;
  $('find').oninput = list;
  list();
  content.scrollTop = scroll;
}
function practiceText(id) {
  if (state.mode==='mix') return state.limit ? 'Mixed questions up to '+state.limit : 'Mixed questions';
  const plan = challenge(state,id);
  if (!plan) return 'Mystery sign'+(state.limit?' · Numbers up to '+state.limit:'');
  return plan.op+' '+operations[plan.op]+(state.limit?' up to ':' usually up to ')+plan.limit;
}
function info(id,filter='',scroll=0) {
  const caught = isCaught(state,id);
  const p = profiles[id];
  const mystery = state.mode==='auto' && !practiceSign(state,id);
  const tip = mystery ? 'Start to reveal the sign. This Pokémon keeps it for the whole game.' :
    state.limit ? '' : 'Auto mixes easier and harder questions.';
  show('info',species[id],`<div class="centre">
    <div class="portrait ${caught?'caught':''}"><canvas id="preview"></canvas><strong>${dexNumber(id)} · ${areaOf(id).name}</strong>
    <div>${caught?'Level '+level(state,id):'Wild'} · ${partial(state,id)}/${hearts(id)} hearts ${caught?'to level up':'to catch'}</div></div>
    <strong>${practiceText(id)}</strong><br>
    ${tip?'<div class="subtle">'+tip+'</div>':''}
    <button id="pick" class="key go">${caught?'Train':'Find'} ${species[id]}${icon('next')}</button><br>
    ${caught?'<button class="link" id="visit">Visit in the '+homeNames[p.home]+'</button><br>':''}
    <button class="link" id="return">Back to Pokédex</button></div>`);
  paint($('preview'),id);
  $('pick').onclick = ()=>go(id);
  if (caught) $('visit').onclick = ()=>park(id);
  $('return').onclick = ()=>dex(filter,scroll);
}
function hint() {
  const {a,b,op} = state.q;
  if (op==='×'||op==='÷') return groupHint(state.q,show,icon,effect,()=>modal.close());
  const add = op === '+', n = add?a+b:a, right = answer(state.q);
  const action = add ? `Start with ${a} blue. Add ${b} yellow. How many altogether?` :
    `Start with ${a}. Cross out ${b}. How many are left?`;
  const tip = n > 10 ? 'Each full row has 10 dots.' : '';
  show('hint',icon('hint')+'Count it out',`
    <p>${action}</p>
    <div class="counting ${n<=10?'small':n>20?'dense':''}" id="dots"></div>
    <p class="centre subtle">${tip} ${right?(add?'Tap every dot to count.':'Tap the blue dots to count.'): 'There are none left.'}</p>
    <div class="centre">
      <div class="readout" id="counted" aria-live="polite">Counted <strong>0</strong></div>
      <button id="back" class="key go">${isRevealed(state)?'Go back':'Try the sum'} ${icon('next')}</button>
    </div>`);
  let counted = 0;
  for(let i=0;i<n;i++) {
    const out = !add && i>=right;
    const dot = document.createElement('button');
    dot.className = 'dot'+(out?' out':add && i>=a?' extra':'');
    dot.disabled = out;
    dot.setAttribute('aria-label',out?'Taken away':'Count dot '+(i+1));
    dot.onclick = ()=>{
      dot.disabled = true;
      dot.textContent = ++counted;
      dot.classList.add('seen');
      $('counted').textContent = counted === right ? `${a} ${op} ${b} = ${right}` : 'Counted '+counted;
      effect('tap');
    };
    $('dots').append(dot);
  }
  if (!right) $('counted').textContent = a+' '+op+' '+b+' = 0';
  $('back').onclick = ()=>modal.close();
}

function updateStatus() {
  if ($('offline')) $('offline').textContent = (saved?'Progress saves on this device.':'Saving is unavailable. Keep this window open.')+
    (offline?' Ready to play offline.':('serviceWorker' in navigator?' Keep the game online until it’s ready for offline play.':' Offline installation is unavailable in this browser.'));
}
function settings() {
  show('settings','Settings',`
    <h3>Practise</h3>
    <div id="modes" class="options" role="group" aria-label="Practise">
      <button data-mode="auto">By Pokémon</button><button data-mode="mix">Mixed</button>
      ${Object.entries(operators).map(([mode,op])=>`<button data-mode="${mode}" aria-label="${operations[op]}" title="${operations[op]}">${op}</button>`).join('')}
    </div>
    <h3>Numbers up to</h3>
    <div id="limits" class="options" role="group" aria-label="Numbers up to">${limits.map(n=>`<button data-limit="${n}">${n||'Auto'}</button>`).join('')}</div>
    <p id="practice" class="subtle" aria-live="polite"></p>
    <div class="row"><span>Sound effects</span><button id="sound" class="toggle" aria-label="Sound effects"></button></div>
    <div class="row"><span>Animations</span><button id="motion" class="toggle" aria-label="Animations"></button></div>
    <div class="links"><button class="key" id="how">How to play</button><button class="key go" id="done">Done</button></div>
    <p id="offline" class="subtle"></p>
    <button id="refresh-game" class="link">Refresh game files</button>
    <button id="erase" class="link warn">Reset progress</button>`);
  $('refresh-game').onclick = event => updates.refresh(event.currentTarget);
  const sync = ()=>{
    for (const el of $('modes').children) el.setAttribute('aria-pressed',el.dataset.mode===state.mode);
    for (const el of $('limits').children) el.setAttribute('aria-pressed',+el.dataset.limit===state.limit);
    for(const prop of ['motion','sound']) {
      $(prop).textContent = state[prop]?'On':'Off';
      $(prop).setAttribute('aria-pressed',state[prop]);
    }
    $('practice').textContent=name()+' · '+practiceText(state.id)+' · '+goal()+' hearts'+
      (state.limit?'':'. Auto varies the difficulty so you can get about 4 out of 5 right over time.');
    updateStatus();
  };
  function update(prop,value) {
    if (state[prop]===value) return;
    state[prop]=value;
    if ((prop==='mode'||prop==='limit') && !state.won) {
      state.q=question(state,null);
      state.wrong=[];
    }
    save();draw();sync();effect('tap');
  }
  sync();
  for (const el of $('modes').children) el.onclick = ()=>update('mode',el.dataset.mode);
  for (const el of $('limits').children) el.onclick = ()=>update('limit',+el.dataset.limit);
  $('sound').onclick = ()=>update('sound',!state.sound);
  $('motion').onclick = ()=>update('motion',!state.motion);
  $('done').onclick = ()=>modal.close();
  $('how').onclick = help;
  $('erase').onclick = ()=>{
    show('reset','Start again?',`<p>This clears your Pokédex, saved maths signs, hearts, training levels and Auto difficulty on this device. Your settings will stay the same.</p>
      <div class="links"><button class="key" id="keep">Keep playing</button><button class="key warn" id="reset">Reset game</button></div>`);
    $('keep').onclick = ()=>modal.close();
    $('reset').onclick = ()=>{
      const {limit,mode,sound,motion} = state;
      state = {...start(),limit,mode,sound,motion};
      if (limit || mode!=='auto') state.q=question(state,null);
      save(); draw(); modal.close();
    };
  };
}
function help() {
  show('help','How to play',`<p>Tap the right answer to earn a heart. Each Pokémon needs two or three hearts.</p>
    <p>You get one retry. Miss again and you’ll see the answer. Tap <b>Next question</b> to keep playing. You keep your hearts.</p>
    <p>Use the speaker to hear the question or <b>Hint</b> to count, make groups or share dots.</p>
    <p>With <b>By Pokémon</b>, a <b>?</b> hides the sign until you first meet a Pokémon. It keeps that sign for every catch and training level until you reset the game. Stronger Pokémon are more likely to give you × or ÷.</p>
    <p>You can practise one sign or mix all four in <b>Settings</b>. Choose <b>By Pokémon</b> again to use each Pokémon’s saved sign.</p>
    <p><b>Auto</b> mixes easier and harder questions for each sign. The mix changes as you play to help you get about 4 out of 5 right overall. It works for wild Pokémon and ones you pick. You can set your own number limit in <b>Settings</b>.</p>
    <p>Explore the <b>Map</b> or find a Pokémon in the <b>Pokédex</b>. In the <b>Park</b>, tap a Pokémon to train it or give it something to <b>Eat</b>. Choose <b>Drink</b> in the Meadow, Oasis or Ridge. Choose <b>Shade</b> in the Meadow or Oasis.</p>
    <p><b>On iPhone</b>, open in Safari and use Share → Add to Home Screen. Turn on Open as Web App if shown. Open the app online until Settings says it’s ready offline.</p>
    <p class="subtle">Progress stays in this browser or installed app. PokéMaths is an unofficial fan-made maths game.</p>
    <button class="link" id="return">Back to settings</button>`);
  $('return').onclick = settings;
}

$('close').onclick = ()=>modal.close();
modal.addEventListener('click',e=>{
  if (e.target !== modal) return;
  const box = modal.getBoundingClientRect();
  if (e.clientX<box.left || e.clientX>box.right || e.clientY<box.top || e.clientY>box.bottom) modal.close();
});
$('voice').onclick = ()=>{
  if (!busy) read(state.won ? $('congrats').textContent : isRevealed(state)?sayAnswer(state.q):spoken(state.q));
};
$('friend').onclick = ()=>{ if (!busy) {effect('bounce');hop(5);} };
$('settings').onclick = ()=>{if(!busy)settings();};
$('hint').onclick = ()=>{if(!busy)state.won?info(state.id):hint();};
$('map').onclick = ()=>{if(!busy)map();};
$('dex').onclick = ()=>{if(!busy)dex();};
$('park').onclick = ()=>park();
$('another').onclick = ()=>{
  if (busy || !isRevealed(state)) return;
  quiet();another(state);save();draw($('another').matches(':focus-visible'));
  announce(spoken(state.q));
};
$('answers').onclick = e=>submit(e.target.closest('button'));
$('next').onclick = ()=>go(nextWild(state));
document.addEventListener('keydown',e=>{
  if (modal.open || busy || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
  if (!state.won && /^[1-4]$/.test(e.key)) submit($('answers').children[Number(e.key)-1]);
  if (e.key==='h') $('hint').click();
  if (e.key==='m') map();
  if (e.key==='d') dex();
  if (e.key==='p') park();
  if (e.key==='r') $('voice').click();
});
const updates = watchUpdates({
  blocked: () => saved ? '' : 'Saving is unavailable. Keep this game open.',
  busy: () => busy || !!window.speechSynthesis?.speaking
});
updates.ready.then(ready => { offline = ready; updateStatus(); });
try {
  await ready;
  draw();
  setInterval(()=>{
    if (state.id!==25 || !moving() || document.hidden || modal.open) return;
    paint($('sprite'),25,true);
    setTimeout(()=>{if(state.id===25)paint($('sprite'),25);},130);
  },4100);
} catch (error) {
  prompt('Couldn’t load the game. Reopen while online.','retry');
  console.error(error);
}
