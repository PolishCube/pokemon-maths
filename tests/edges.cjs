const {webkit} = require('playwright');
const assert = require('node:assert/strict');
const server = require('../tools/serve.cjs')();
const fs = require('node:fs');
async function run(base) {
  const browser = await webkit.launch();
  try {
    fs.mkdirSync('tests/bin',{recursive:true});
    const page = await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:393,height:852}});
    page.setDefaultTimeout(6000);
    await page.goto(base);
    await page.waitForSelector('#answers button');
    await page.addStyleTag({content:':root{--top:59px;--bottom:34px}'});
    await page.screenshot({path:'tests/bin/safe.png'});
    const setCase = async (id,won=false) => {
      await page.evaluate(async({id,won})=>{
        const {start,storageKey,hearts} = await import('./game.js');
        const s = start();
        s.id = id;
        s.won = won;
        s.mode = 'sub'; s.limit = 100;
        s.score = Object.fromEntries(Array.from({length:151},(_,i)=>[i+1,hearts(i+1)]));
        s.score[id] = won ? hearts(id) : hearts(id)-1;
        s.q = {a:100,b:100,op:'−',choices:[1,0,100,10]};
        localStorage.setItem(storageKey,JSON.stringify(s));
      },{id,won});
      await page.reload();
      await page.waitForSelector('#name');
    };
    await setCase(39);
    const sizes = [[320,568],[375,550],[390,670],[393,852],[568,320],[812,375],[852,393]];
    for (const [width,height] of sizes) {
      const safe = width>800 ? '--left:59px;--right:59px;--bottom:21px':width>=390&&height>600?'--top:59px;--bottom:34px':'';
      await page.setViewportSize({width,height});
      await page.evaluate(s=>document.documentElement.style.cssText=s,safe);
      await page.screenshot({path:'tests/bin/full-'+width+'.png'});
      const issues=await page.evaluate(()=>{
        const all = ['#meter','#challenge','#name','#prompt','#dex','#map','#park','#hint','#sum','#answers','.label','nav'];
        return all.filter(s=>{const e=document.querySelector(s);return e.scrollWidth>e.clientWidth+1 || (s!=='.label' && e.scrollHeight>e.clientHeight+2);});
      });
      assert.deepEqual(issues,[],'Layout at '+width+' × '+height+' overflows for '+issues.join(', '));
    }
    await page.setViewportSize({width:320,height:568});
    await page.evaluate(()=>document.documentElement.style.cssText='');
    await page.tap('#hint');
    await page.screenshot({path:'tests/bin/zero.png'});
    assert.equal(await page.locator('.out').count(),100);
    await page.tap('#close');
    await page.tap('[data-value="0"]');
    await page.waitForSelector('#result');
    assert.match(await page.locator('#summary').innerText(),/151/);
    await page.screenshot({path:'tests/bin/complete.png'});
    await page.tap('#settings');
    await page.tap('[data-limit="5"]');
    await page.tap('#done');
    await page.reload();
    await page.waitForSelector('#result');
    await page.tap('#next');
    await page.waitForSelector('#quiz');
    await page.tap('#dex');
    await page.screenshot({path:'tests/bin/full-dex.png'});
    console.log('PASS zero answer, completing Pokédex, settings after catch and retraining');
  } finally {await browser.close();}
}
server.listen(0,'127.0.0.1',()=>run('http://127.0.0.1:'+server.address().port+'/pokemon-maths/').catch(e=>{console.error(e); process.exitCode=1;}).finally(()=>server.close()));
