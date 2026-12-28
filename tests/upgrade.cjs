// Exercise a real previous service worker in a disposable browser.
// Use --v2 to test the older installation from before the park was added.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const server = require('../tools/serve.cjs')();
const handler = server.listeners('request')[0];
const original = new Map();
const prePark=process.argv.includes('--v2');
const revision=prePark?'a76bd5f':'af43f2d';
for (const file of ['index.html','style.css','app.js','game.js','manifest.webmanifest','sprites.js','sw.js']) {
  original.set(file, execFileSync('git',['show',revision+':'+file]));
}
let legacy=true;
server.removeListener('request',handler);
server.on('request',(req,res)=>{
  const file = req.url.slice('/pokemon-maths/'.length)||'index.html';
  if (!legacy || !original.has(file)) return handler(req,res);
  const type = file.endsWith('.js')?'text/javascript': file.endsWith('.html')?'text/html':file.endsWith('.css')?'text/css':'application/manifest+json';
  res.writeHead(200,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-cache'});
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
    assert.equal(await page.locator('#meter .heart').count(),prePark?3:2);
    assert.equal(await page.locator('#sprite').evaluate(el=>el.width),70);
    const saveKey='polishcube.pokemon-maths.v1';
    const prior=prePark
      ? {id:25,score:{25:6,6:3,7:4,129:1,150:2},mode:'mix',limit:10}
      : {version:2,id:25,score:{25:4,6:3,7:3,129:1,150:2},mode:'auto',limit:0,
        motion:false,sound:false,lastCaught:7,wrong:[5],won:false,q:{a:4,b:3,op:'+',choices:[5,7,6,8]}};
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
    assert.ok(caches.some(s=>s.endsWith(':v4')));
    assert.ok(!caches.some(s=>/:v[23]$/.test(s)));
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
    assert.equal(await page.locator('.resident').count(),3);
    assert.equal(await page.locator('[data-pet="25"]').getAttribute('aria-label'),'Pikachu, level 2, Meadow');
    await page.tap('[data-pet="25"]');
    await page.tap('#train');
    await page.tap('#settings');
    await page.tap('#sound');
    await page.tap('#done');
    const save = await page.evaluate(()=>JSON.parse(localStorage.getItem('polishcube.pokemon-maths.v1')));
    assert.deepEqual(save.score,{25:4,6:3,7:3,129:1,150:2});
    assert.equal(save.version,2);
    if(!prePark) {
      assert.deepEqual(save.q,prior.q);
      assert.deepEqual(save.wrong,prior.wrong);
      assert.equal(save.lastCaught,7);
    }
    console.log('PASS upgrade from '+(prePark?'v2':'v3')+', offline v4 artwork, catches, training and partial hearts');
  } finally {await browser.close();}
}
server.listen(0,'127.0.0.1',()=>run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close()));
