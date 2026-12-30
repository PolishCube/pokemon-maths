// Hinges and outlines in percentages of the supplied cutouts. Each pair
// of wings moves independently of the face, body, legs and tail.
const poses={
  12:[
    [35,52,-.11,.28,.08,'M0 0H34L30 13 36 32 38 40 31 45 29 55 25 62 28 73 28 100H0Z'],
    [46,54,.11,.28,.08,'M73 0H100V100H50L49 75 51 66 48 60 52 55 49 43 43 39 57 19 69 11Z']
  ],
  15:[
    [28,30,-.11,.15,.25,'M0 0H42L40 18 35 23 28 15 24 15 21 24 20 30 6 29 0 32Z'],
    [57,32,.1,.15,.24,'M57 0H100V40L84 33 77 33 66 24 54 33 52 26 54 24Z']
  ],
  22:[
    [32,19,.12,.15,.21,'M0 0H29L37 5 35 16 38 27 31 30 22 42 14 71 0 71Z'],
    [68,34,.11,.08,.2,'M69 27L100 24V100H30V78L48 60 52 61 64 53 71 40Z']
  ],
  41:[
    [40,48,-.22,.17,.15,'M0 0H13L14 24 18 33 27 42 34 44 37 50 31 69 0 86Z'],
    [48,36,.22,.16,.18,'M47 0H100V47L54 42 51 33 48 29 53 14Z']
  ],
  42:[
    [32,63,-.24,.14,.31,'M0 0H37L37 32 29 47 28 71 0 84Z'],
    [50,62,.24,.14,.31,'M56 0H100V85L52 70 54 59 55 53Z']
  ],
  49:[
    [34,56,-.09,.28,.13,'M0 0H24L28 28 31 41 24 47 26 52 30 56 26 62 29 82 36 88 32 100H0Z'],
    [44,55,.09,.28,.13,'M62 0H100V100H51L48 83 49 66 45 54 48 48 46 42Z']
  ],
  142:[
    [21,37,-.28,.09,.34,'M0 0H24L22 26 24 37 20 39 15 34 0 31Z'],
    [40,53,.25,.17,.27,'M55 0H100V62L70 56 53 56 49 59 41 56 41 50 50 46 56 43 57 28 53 26Z']
  ],
  144:[
    [26,44,-.15,.22,.29,'M0 0H23L20 33 24 42 19 50 0 46Z'],
    [39,49,.23,.2,.28,'M52 0H100V60L57 56 42 54 41 46 45 41 51 36Z']
  ],
  145:[
    [36,37,-.18,.17,.21,'M0 0H29L37 25 31 24 36 32 22 28 34 40 25 39 31 47 0 39Z'],
    [58,36,.19,.17,.21,'M71 0H100V54L69 50 60 47 57 40 48 32 61 26 67 14Z']
  ],
  146:[
    [44,54,.22,.17,.29,'M46 0H100V46L72 57 53 54 48 54 40 45 43 24Z']
  ]
};

function layer(source){
  const copy=document.createElement('canvas');
  copy.width=source.width;
  copy.height=source.height;
  return copy.getContext('2d');
}

// Make the three layers once, in memory, only for a bird or insect that
// takes off. The original rest pose is restored on landing.
export function wings(canvas,id){
  const pose=poses[id];
  if(!pose)return;
  const ctx=canvas.getContext('2d'),body=layer(canvas),original=layer(canvas);
  const w=canvas.width/100,h=canvas.height/100;
  original.drawImage(canvas,0,0);
  body.drawImage(canvas,0,0);
  body.globalCompositeOperation='destination-out';
  body.scale(w,h);
  const parts=pose.map(([x,y,angle,fold,drop,outline])=>{
    const mask=new Path2D(outline);
    const wing=layer(canvas);
    wing.scale(w,h);
    wing.clip(mask);
    wing.drawImage(canvas,0,0,100,100);
    body.fill(mask);
    return {image:wing.canvas,x:x*w,y:y*h,angle,fold,drop};
  });
  return amount=>{
    ctx.clearRect(0,0,canvas.width,canvas.height);
    if(!amount){ctx.drawImage(original.canvas,0,0);return;}
    for(const part of parts){
      ctx.save();
      ctx.translate(part.x,part.y);
      ctx.rotate(amount*part.angle);
      ctx.scale(1-amount*part.fold,1-amount*part.drop);
      ctx.drawImage(part.image,-part.x,-part.y);
      ctx.restore();
    }
    ctx.drawImage(body.canvas,0,0);
  };
}
