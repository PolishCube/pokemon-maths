import {frames} from './frames.js';

const atlas = new Image();
atlas.src = new URL('./art/kanto-red-green.webp', import.meta.url).href;
export const ready = atlas.decode();

// The two small eyelids follow the lean of the new Pikachu pose.
// Draw them only on the encounter canvas, leaving the sheet untouched.
function blink(ctx) {
  const wash = ctx.createLinearGradient(0,57,0,79);
  wash.addColorStop(0,'#fff478');
  wash.addColorStop(.58,'#fff686');
  wash.addColorStop(1,'#fffee3');
  ctx.fillStyle = wash;
  ctx.strokeStyle = '#25202c';
  ctx.lineWidth = 3.3;
  ctx.lineCap = 'round';
  for(const [x,y,rx,ry,tilt] of [[20,68,6.8,11.7,.51],[75,68,11.5,10.7,-.12]]) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(tilt);
    ctx.beginPath();
    ctx.ellipse(0,0,rx,ry,0,0,Math.PI*2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(1-rx,-1);
    ctx.quadraticCurveTo(0,5,rx-1,-1);
    ctx.stroke();
    ctx.restore();
  }
}

export function paint(target,id,blinking=false) {
  const [x,y,w,h] = frames[id];
  target.width = w;
  target.height = h;
  const ctx = target.getContext('2d');
  ctx.drawImage(atlas,x,y,w,h,0,0,w,h);
  if (id===25 && blinking) blink(ctx);
}
