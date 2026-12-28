import { drawStarter } from './starter.js';

// The supplied guide doubles as a sprite atlas. Each row starts with the
// first Pokédex ID and vertical limits, followed by the column boundaries.
const rows = [
  [1,30,80,46,98,151,216], [4,36,87,525,577,637,700],
  [7,99,147,523,579,641,698], [10,102,149,51,102,152,205],
  [13,165,218,52,103,151,207,256,311,373,423,471,520,585,635,682],
  [25,234,281,46,93,149,195,244,299,345,401,455,499,562,611,658,706],
  [38,304,352,43,104,156,214,272,329,374,424,480,531,589,637,705],
  [50,374,423,35,78,133,178,234,285,338,390,442,491,547,592,645,709],
  [63,438,490,26,81,124,188,232,289,341,397,446,507,550,608,656,704],
  [76,508,561,22,78,124,178,235,296,352,405,455,497,546,595,653,707],
  [89,580,632,30,96,141,189,245,303,356,415,454,498,549,612,658,706],
  [102,648,698,37,90,151,193,240,301,352,403,454,506,558,613,658,706],
  [115,718,767,38,90,142,189,238,286,330,382,430,485,535,591,645,704],
  [128,784,836,34,97,148,212,270,321,370,427,484,537,592,650,704],
  [140,849,907,37,90,147,213,271,327,386,451,491,548,601,652,705]
];
const atlas = new Image();
atlas.src = new URL('./art/kanto.jpg',import.meta.url).href;
export const ready = atlas.decode();
const frames = new Map();
function canvas(width, height) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  return c;
}

// A paper colour key for rendering against the scenery. Flood from the
// edges so enclosed white features like eyes and teeth stay opaque.
function frame(id) {
  const [start,top,bottom,...xs] = rows.find(([first,,, ...edges]) => id >= first && id < first+edges.length-1);
  const x = xs[id-start], w = xs[id-start+1]-x, h = bottom-top;
  const source = canvas(w,h).getContext('2d');
  source.drawImage(atlas,x,top,w,h,0,0,w,h);
  const data = source.getImageData(0,0,w,h).data;
  const paper = new Uint8Array(w*h), pending = [];
  const cutoff = [12,35,36,49,86,87,101,150].includes(id) ? 246 : 226;
  const visit = p => {
    if (paper[p] || Math.min(data[p*4],data[p*4+1],data[p*4+2]) < cutoff) return;
    paper[p] = 1;
    pending.push(p);
  };
  for (let i = 0; i < w; i++) { visit(i); visit(w*(h-1)+i); }
  for (let i = 0; i < h; i++) { visit(i*w); visit(i*w+w-1); }
  while (pending.length) {
    const p = pending.pop();
    if (p%w) visit(p-1);
    if (p%w < w-1) visit(p+1);
    if (p >= w) visit(p-w);
    if (p < w*(h-1)) visit(p+w);
  }
  // Retain detached parts such as hands. Ignore small flecks of type.
  const seen = paper.slice();
  let left = w, right = 0, high = h, low = 0;
  for (let i = 0; i < w*h; i++) {
    if (seen[i]) continue;
    const group = [i]; seen[i] = 1;
    for (const p of group) {
      for (const j of [p-1,p+1,p+w,p-w]) {
        if (seen[j] !== 0 || Math.abs(p%w-j%w)>1) continue;
        seen[j] = 1; group.push(j);
      }
    }
    if (group.length < (id === 145 ? 46 : 12)) { for (const p of group) paper[p] = 1; continue; }
    for (const p of group) {
      left = Math.min(left,p%w); right = Math.max(right,p%w);
      high = Math.min(high,Math.floor(p/w)); low = Math.max(low,Math.floor(p/w));
    }
  }
  const c = canvas(right-left+5,low-high+5), ctx = c.getContext('2d');
  for (let pass = 0; pass < 2; pass++) {
    for (let p = 0; p < paper.length; p++) {
      if (paper[p]) continue;
      const col = p%w-left+2, row = Math.floor(p/w)-high+2;
      if (!pass) {
        ctx.fillStyle = '#291e38';
        ctx.fillRect(col-1,row-1,3,3);
      } else {
        const [r,g,b] = data.subarray(4*p,4*p+3);
        const lum = .3*r + .58*g + .12*b;
        const colour = n => Math.round((lum*1.26 - 35 + (n-lum)*1.8)/12)*12;
        ctx.fillStyle = 'rgb('+colour(r)+','+colour(g)+','+colour(b)+')';
        ctx.fillRect(col,row,1,1);
      }
    }
  }
  return c;
}
export function sprite(id, blinking = false) {
  const key = id === 25 && blinking ? 'blink' : id;
  if (!frames.has(key)) {
    if (id === 25) {
      const c = canvas(70,63);
      drawStarter(c.getContext('2d'),blinking);
      frames.set(key,c);
    } else frames.set(key,frame(id));
  }
  return frames.get(key);
}
export function paint(target,id,blinking = false) {
  const s = sprite(id,blinking);
  target.width = s.width;
  target.height = s.height;
  target.getContext('2d').drawImage(s,0,0);
}
