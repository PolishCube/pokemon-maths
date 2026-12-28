const {webkit} = require('playwright');
const fs = require('node:fs');
const server = require('./serve.cjs')();
async function preview() {
  const browser = await webkit.launch();
  try {
    const page = await browser.newPage({viewport:{width:1200,height:1800}});
    page.on('pageerror',e=>console.error(e.message));
    await page.goto('http://127.0.0.1:'+server.address().port+'/pokemon-maths/game.js');
    const icons = await page.evaluate(async () => {
      const {ready,paint} = await import('./sprites.js');
      const {drawStarter} = await import('./starter.js');
      const {species} = await import('./game.js');
      await ready;
      document.body.innerHTML = '';
      document.body.style = 'margin:0;background:#9ddc9e;display:grid;grid-template-columns:repeat(12,1fr);font:13px sans-serif;text-align:center;';
      for(let i=1;i<species.length;i++){
        const cell = document.createElement('div');
        cell.style.height='114px';
        const c = document.createElement('canvas');
        paint(c,i);
        if(c.height<150 || c.width<75)throw Error('Wrong sprite dimensions for '+species[i]);
        const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
        let solid=0,clear=0;
        for(let j=3;j<pixels.length;j+=4) {
          if(pixels[j]===255)solid++;
          if(!pixels[j])clear++;
        }
        if(solid<1900 || clear<250)throw Error('Check transparency on '+species[i]);
        c.style = 'display:block;width:88px;height:88px;object-fit:contain;margin:auto';
        cell.append(c,i+' '+species[i]);
        document.body.append(cell);
      }
      // Keep the existing pixel-art Home Screen icon.
      const s = document.createElement('canvas');
      s.width=70;s.height=63;
      drawStarter(s.getContext('2d'),false);
      const icon = document.createElement('canvas');
      const ctx = icon.getContext('2d');
      const imgs = {};
      for (const n of [180,192,512]) {
        icon.width = icon.height = n;
        ctx.imageSmoothingEnabled = false;
        const bg = ctx.createLinearGradient(0,0,0,n);
        bg.addColorStop(0,'#1076f2');bg.addColorStop(1,'#84effe');
        ctx.fillStyle = bg;
        ctx.fillRect(0,0,n,n);
        ctx.drawImage(s,0,0,56,56,0,n*.04,n,n);
        imgs[n]=icon.toDataURL('image/png').split(',')[1];
      }
      for (const closed of [false,true]) {
        const hero = document.createElement('canvas');
        paint(hero,25,closed);
        hero.style='grid-column:span 4;width:350px;height:315px;object-fit:contain;margin:auto';
        document.body.append(hero);
      }
      return imgs;
    });
    for (const [size,bytes] of Object.entries(icons)) fs.writeFileSync('art/icon-'+size+'.png',Buffer.from(bytes,'base64'));
    fs.mkdirSync('tests/bin',{recursive:true});
    await page.screenshot({path:'tests/bin/atlas.png',fullPage:true});
  } finally { await browser.close(); }
}
server.listen(0,'127.0.0.1',()=>preview().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close()));
