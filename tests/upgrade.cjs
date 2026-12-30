// Exercise a real previous service worker in a disposable browser.
// Use --v2 through --v7 or --v9 through --v14 for older installations.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const server = require('../tools/serve.cjs')();
const handler = server.listeners('request')[0];
const original = new Map();
const version=[2,3,4,5,6,7,9,10,11,12,13,14].find(n=>process.argv.includes('--v'+n))??15;
const prePark=version===2;
const revision={2:'a76bd5f',3:'af43f2d',4:'cab55fd',5:'2a63f9e',6:'ba57d88',7:'f9436e1',9:'3aa8de6',10:'0754373',11:'43ccb63',12:'547d3c9',13:'494a5ac',14:'267d97d',15:'6a65376'}[version];
const files=['index.html','style.css','app.js','game.js','manifest.webmanifest','sprites.js','sw.js'];
if (!prePark) files.push('roster.js','features.css','park.js','art/park.webp');
if (version>=12) files.push('park-life.js','art/park-details.svg');
if (version>=13) files.push('park-wings.js');
if (version>=15) files.push('park-terrain.js','park-trees.js');
for (const file of files) {
  original.set(file, execFileSync('git',['show',revision+':'+file],{maxBuffer:8*1024*1024}));
}
let legacy=true;
server.removeListener('request',handler);
server.on('request',(req,res)=>{
  const file = req.url.slice('/pokemon-maths/'.length)||'index.html';
  if (!legacy || !original.has(file)) return handler(req,res);
  const type = file.endsWith('.webp')?'image/webp':file.endsWith('.svg')?'image/svg+xml':file.endsWith('.js')?'text/javascript': file.endsWith('.html')?'text/html':file.endsWith('.css')?'text/css':'application/manifest+json';
  res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-cache'});
  res.end(original.get(file));
});
async function run() {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
    page.setDefaultTimeout(10000);
    const base = 'http://127.0.0.1:'+server.address().port+'/pokemon-maths/';
    await page.goto(base);
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    // The worker can take control before the sprite sheet finishes loading.
    await page.waitForSelector('#answers button');
    assert.equal(await page.locator('#meter .heart').count(),prePark?3:2);
    assert.equal(await page.locator('#sprite').evaluate(el=>el.width),version>=4?222:70);
    const saveKey='polishcube.pokemon-maths.v1';
    const prior=prePark
      ? {id:25,score:{25:6,6:3,7:4,27:3,129:1,150:2},mode:'mix',limit:10}
      : {version:2,id:25,score:{25:4,6:3,7:3,27:2,129:1,150:2},mode:'auto',limit:0,
        motion:false,sound:false,lastCaught:7,wrong:[5],won:false,q:{a:4,b:3,op:'+',choices:[5,7,6,8]}};
    if (version>=9) prior.skill={'+':23,'−':13,'×':9,'÷':-2};
    if (version>=10) prior.encounterOps={25:'+',7:'×',129:'−',150:'+'};
    await page.evaluate(([key,s])=>localStorage.setItem(key,JSON.stringify(s)),[saveKey,prior]);
    legacy=false;
    await page.evaluate(async()=>{
      const reg=await navigator.serviceWorker.ready;
      const changed=new Promise(resolve=>navigator.serviceWorker.addEventListener('controllerchange',()=>resolve(true),{once:true}));
      await reg.update();
      return changed;
    });
    // A controller switch can happen before the activate event has finished
    // pruning the previous cache. Wait for the replacement to be active.
    await page.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated');
    const caches = await page.evaluate(()=>window.caches.keys());
    const ours = caches.filter(name=>name.startsWith('pokemon-maths:'+base+':'));
    assert.equal(ours.length,1);
    assert.ok(!ours[0].endsWith(':v'+version));
    await page.context().setOffline(true);
    await page.reload();
    await page.waitForSelector('#answers button');
    assert.deepEqual(await page.locator('#sprite').evaluate(el=>[el.width,el.height]),[222,200]);
    assert.equal(await page.locator('#meter .heart').count(),2);
    if(!prePark){
      assert.equal(await page.locator('#answers .wrong').count(),1);
      assert.equal(await page.locator('#answers .wrong').getAttribute('data-value'),'5');
    }
    await page.tap('#park');
    assert.equal(await page.locator('.resident').count(),4);
    assert.equal(await page.locator('#terrain > .seaweed').count(),5);
    assert.equal(await page.locator('#habitats button').count(),4);
    assert.equal(await page.evaluate(async()=>{
      const img=new Image();
      img.src='./art/park.webp';
      await img.decode();
      return img.naturalWidth;
    }),4608);
    await page.tap('#whole');
    assert.equal(await page.locator('#whole').getAttribute('aria-pressed'),'true');
    await page.tap('#whole');
    assert.equal(await page.locator('[data-pet="27"]').getAttribute('aria-label'),'Sandshrew, level 1, Oasis');
    assert.equal(await page.locator('[data-pet="25"]').getAttribute('aria-label'),'Pikachu, level 2, Meadow');
    await page.tap('[data-pet="25"]');
    await page.tap('#train');
    await page.tap('#settings');
    await page.tap('#sound');
    await page.tap('#done');
    const save = await page.evaluate(()=>JSON.parse(localStorage.getItem('polishcube.pokemon-maths.v1')));
    assert.deepEqual(save.score,{25:4,6:3,7:3,27:2,129:1,150:2});
    assert.equal(save.version,2);
    if (version>=9) assert.deepEqual(save.skill,prior.skill);
    if(!prePark) {
      assert.deepEqual(save.encounterOps,prior.encounterOps ?? {25:'+',6:'÷',7:'−',27:'−',129:'+',150:'÷'});
      assert.deepEqual(save.q,prior.q);
      assert.deepEqual(save.wrong,prior.wrong);
      assert.equal(save.lastCaught,7);
    }
    console.log('PASS upgrade from v'+version+', offline island map, catches, training and partial hearts');
  } finally {await browser.close();}
}
server.listen(0,'127.0.0.1',()=>run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close()));
