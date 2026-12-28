// Exercise an actual pre-park service worker in a disposable browser. The
// legacy assets are read from Git so the test doesn't touch any saved games.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const server = require('../tools/serve.cjs')();
const handler = server.listeners('request')[0];
const original = new Map();
for (const file of ['index.html','style.css','app.js','game.js','manifest.webmanifest','sw.js']) {
  original.set(file, execFileSync('git',['show','a76bd5f:'+file]));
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
    assert.equal(await page.locator('#meter .heart').count(),3);
    await page.evaluate(()=>{
      const score={25:6,6:3,7:4,129:1,150:2};
      localStorage.setItem('polishcube.pokemon-maths.v1',JSON.stringify({id:25,score,mode:'mix',limit:10}));
    });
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
    assert.ok(caches.some(s=>s.endsWith(':v3')));
    assert.ok(!caches.some(s=>s.endsWith(':v2')));
    await page.context().setOffline(true);
    await page.reload();
    await page.waitForSelector('#answers button');
    assert.equal(await page.locator('#meter .heart').count(),2);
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
    console.log('PASS upgrade from v2, offline v3 launch, legacy catches, training and partial hearts');
  } finally {await browser.close();}
}
server.listen(0,'127.0.0.1',()=>run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close()));
