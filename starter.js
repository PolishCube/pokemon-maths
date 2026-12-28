// My opening encounter animation, drawn as palette indices.
// Each row contains 70 pixels. A period is a transparent pixel.
const palette = {"A":"261c36","B":"47405a","C":"ffe332","D":"fff479","E":"ee8a23","F":"ffbe16","G":"fffed8","H":"ffffff","I":"9e572c","J":"bb323c","K":"ff6642","L":"ff4933","M":"ffac68","N":"98293b","O":"ff7786","P":"934426"};
const pixels = [
  '......................................................................',
  '.AA...................................................................',
  '.AAAAA................................................................',
  '.AAAAAAA.........................................AAAAAAA..............',
  '..ABAAAAA......................................AAAAAAAA...............',
  '..AABBAAAAA.................................AAAAAAABAAA...............',
  '..AABBBBAAAA..............................AAAAAAABBAAAA...............',
  '..AAABBBBAAAA............................AAAAABBBBAAAA................',
  '..AAABBBAAAAAA..........................AAAAAAAAAAAAAA................',
  '...AAABAAACDAAA........................AAAAAAAAAAAAAA.................',
  '...AAAAAAEDDDAAA......................AAADCAAAAAAAAA..................',
  '....AAAAECCDDDAAA....................AAADDDCAAAAAAAA..................',
  '....AAAEFCCCDDDAAA..................AAADDDCFFAAAAAA...................',
  '.....AAAFFCCCDDDAAA..AAAAAAAAAAA...AAADDDCFFFEAAAAA..............AAAA.',
  '.....AAAEFFCCCDDDAAAAAAAAAAAAAAAAAAAADDDCFFFEEAAAA.............AAAAAA.',
  '......AAAEFFCCCDDDAACDDDDDDDDDDDDAAADDDCFFFEEAAAA............AAAAAAAA.',
  '.......AAAEFFCCCDCCDDDDDDDDDDDDDDDDDDDCFFFEEAAAA...........AAAAAAADAA.',
  '........AAAEFFCCCCDDDDDCCCCCCCDDDDDDDCFFFEEAAAA..........AAAAAAADDDAA.',
  '.........AAAEFFCCDGGGCCCCCCCCCCCCCCCCFFFEEAAAA.........AAAAAADDDDDDAA.',
  '..........AAAEFFDDCCCCCCCCCCCCCCCCCCCFFEEAAA.........AAAAAADDDDDGGCAA.',
  '...........AAAEDCCCCCCCCCCCCCCCCCCCCCFEEAAA........AAAAAADDDDDDCGGCAA.',
  '............AAECCCCCCCCCCCCCCCCCCCCCCFEAAA.......AAAAAADDDDDCCCCCCCAA.',
  '...........AAECCCCCCCCCCCCCCCCCCCCCCCFEAA......AAAAAADDDDDCCCCCCCCCAA.',
  '..........AAEDDCCCCCCCCCCCCCCCCCCCCCCFEAA....AAAAADDDDDCCCCCCCCCCCCAA.',
  '..........AAEDAAAACCCCCCCCCCCCCAAAACCFFEAA..AAAADDDDCCCCCCCCCCCCCCCAA.',
  '..........AACAHHHAACCCCCCCCCCCAHHHAACFFEAA...AACDCCCCCCCCCCCCCCCCCCAA.',
  '.........AAECAHHHAACCCCCCCCCCCAHHHAACFFEAA...AAACCCCCCCCCCCCCCCCCCCAA.',
  '.........AAFCAAHHAACCCCCCCCCCCAAHHAACCFEAA....AACCCCCCCCCCCCCCCCCFFAA.',
  '.........AACCAAAAAACCCCCCCCCCCAAAAAACCFEEAA...AAACCCCCCCCCCCCCFFFFFAA.',
  '........AAECCAAIIIACCCCAAACCCCAAIIIACCFFEEAA...AAECCCCCCCCCFFFFFFEEAA.',
  '........AAFCCCAAAACCCCCCACCCCCCAAAACCCCFFEAA....AACCCCCCFFFFFFEEEEEAA.',
  '.......AAEJKKKKJCCCCCCCCACCCCCCCCCJKKKKJFEEAA...AAACCFFFFFFEEEEEEAAAA.',
  '.......AAJLMMKKLJCCAACCAAACCCACCCJLMMKKLJFEAA....AAEFFFFEEEEEAAAAAA...',
  '.......AAJLLLLLLJCCCAAAAAAAAACCCCJLLLLLLJFEAA....AAAFEEEEEAAAAAA......',
  '.......AAJLLLLLLJCCCCANNNNNACCCCCJLLLLLLJEEAA.....AFFEAAAAAA..........',
  '.......AAJLLLLLLJCCCCANNNNNACCCCCJLLLLLLJEEAA....AAAFFAAA.............',
  '.......AAAJJJJJJCCCCCAOOOOOCCCCCCCJJJJJJFEEAA..AAAAAFAA...............',
  '........AAAEFFFFCCCCCCAOOOACCCCCCCFFFFFFEEAA.AAAAAEFFAAA..............',
  '.........AAAEEEFFFFFCCCAAACCFFFFFFFFFFEEEAAAAAAAPEFFFEAA..............',
  '..........AAAAEEEEFFFFFFFFFFFFFFFEEEEEEAAAAAAAPEFFFFFFAAA.............',
  '...........AFAAAAEEEEEEEEEEEEEEEEEEEAAAAAAAAAPPEFFFFFEEAA.............',
  '...........ACFAAAAAAAAAAAAAAAAAAAAACAAAPPAAAAAPPEFEEEEAAAA............',
  '..........AACCFAFAAAAAAAAAAAAAAAAACCAFFPPAAAAAPPPEEPAAAAA.............',
  '..........AACCCFACCCCCCCCCCCCCFAACCCFAPPPPAAAAAPPAAAAA................',
  '..........ACCCCFAACCCCCCCCCCCCAACCCCFAAFEEAAAAAPAAA...................',
  '.........AACCCCFAADDDDDDDDDCCAACCCCCFAAFEEPAAAAAPA....................',
  '.........AAFCCCFFADDDDDDDDDDAACCCCCFFAFFPPPPAAAPPAA...................',
  '..........AAFFCFFAADDDDDDDDAACCCCCFFAAPPPPPPAPPPPAA...................',
  '.........AAAAEFFFAADDDDDDDDAAFCEFFFAAFPPPPEAAPPPPPA...................',
  '.........AAFAEFFAADDDDDDDDDDAAFEAAAAFFFFFEEAAPPPPAAA..................',
  '.........AAFFAAAADDDDDDDDDDDAAAAAACFFFFFFEEEAAPAAAA...................',
  '.........AAFFCCCCDDDDDDDDDDDDCAACCCFFFFFFEEEAAAAA.....................',
  '..........AFFCCCCDDDDDDDDDDDCCCCCCFFFFFFFEEEAAA.......................',
  '..........AAFFCCCCCCCDDDDDCCCCCCCCFFFFFFEEEAA.........................',
  '..........AAAFFCCCCCCCCCCCCCCCCCCFFFFFFEEEAAA.........................',
  '.........AAAAAAAACCCCCCCCCCCCCCCFFFAAAAEEAAA..........................',
  '........AAAAAEEFFFCCCCCCCCCCCCFFFFFFFEEEEEAAA.........................',
  '.......AAAAEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEAAA........................',
  '.......AACCCCCCEEEAAAAAAAAAAAAAAAAAEEECCCCCEAA........................',
  '......AAACCPCCCEAAAAAAAAAAAAAAAAAAAAEECCCPCEAA........................',
  '.......AAAAPAAAAAA................AAAAAAAPAAA.........................',
  '........AAAAAAAA....................AAAAAAAA..........................',
  '......................................................................'
];
export function drawStarter(ctx, blink) {
  for (let y = 0; y < pixels.length; y++) {
    for (let x = 0; x < pixels[y].length; x++) {
      let index = pixels[y][x];
      if (index === '.') continue;
      if (blink && y >= 24 && y <= 30 && ((x >= 13 && x < 19) || (x >= 30 && x < 36))) {
        const dx = x - (x < 20 ? 13 : 30);
        index = (dx === 0 || dx === 5 ? y === 28 || y === 29 : y === 27 || y === 28) ? 'A' : 'C';
      }
      ctx.fillStyle = '#'+palette[index];
      ctx.fillRect(x,y,1,1);
    }
  }
}
