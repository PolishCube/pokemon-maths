import {answer} from './game.js';

// One tap counts one complete group or deals one more dot to every group.
export function groupHint(q,show,icon,effect,close) {
  const {a,b,op} = q;
  const multiply = op==='×';
  const groups = multiply ? a : b;
  const size = multiply ? b : answer(q);
  const total = groups*size;
  const description = multiply ?
    `There ${groups===1?'is':'are'} ${groups} group${groups===1?'':'s'} of ${size}. Tap each group to count how many dots there are altogether.` :
    `Share ${a} dots equally between ${b} basket${b===1?'':'s'}. How many go in each basket?`;
  show('hint',icon('hint')+(multiply?'Count in groups':'Share equally'),`
    <p>${description}</p>
    <div class="equal-groups" id="groups" style="--across:${groups<3?groups:groups===4?2:3}"></div>
    <div class="centre">
      <div class="readout" id="counted" aria-live="polite"></div>
      ${multiply?'':'<button id="deal" class="key">Give one to each</button>'}
      <button id="back" class="key go">Go back ${icon('next')}</button>
    </div>`);
  const grid = document.getElementById('groups');
  const output = document.getElementById('counted');
  const back = document.getElementById('back');
  const deal = document.getElementById('deal');
  const solution = `${a} ${op} ${b} = ${answer(q)}`;
  let steps = 0;
  back.onclick = close;
  for (let i=0;i<groups;i++) {
    const basket = document.createElement(multiply?'button':'div');
    basket.className = 'basket';
    basket.style.setProperty('--dots',Math.min(4,size));
    for (let j=0;j<size;j++) {
      const dot = document.createElement('span');
      dot.className = 'bead'+(multiply?' there':'');
      basket.append(dot);
    }
    if (multiply) {
      basket.setAttribute('aria-label',`Count group ${i+1} of ${size}`);
      basket.onclick = ()=>{
        effect('tap');
        basket.disabled = true;
        steps++;
        output.textContent = steps===groups ? solution : `${steps} × ${size} = ${steps*size}`;
      };
    }
    grid.append(basket);
  }
  output.textContent = multiply ? 'Counted 0' : `${total} dots left to share`;
  if (deal) deal.onclick = ()=>{
    effect('tap');
    for (const basket of grid.children) basket.children[steps].classList.add('there');
    steps++;
    const left = total - groups*steps;
    output.textContent = left ? `${steps} in each · ${left} left` : solution;
    if (!left) {
      deal.hidden=true;
      back.focus({preventScroll:true});
    }
  };
}
