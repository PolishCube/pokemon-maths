const {webkit, chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const server = require('../tools/serve.cjs')();
const live = process.argv.find(s=>s.startsWith('https://'));
const chrome = process.argv.includes('--chrome');
const out = 'tests/bin/'+(live?'live-':'')+(chrome?'chrome':'webkit');
fs.mkdirSync(out,{recursive:true});

async function run(base) {
  const browser = chrome ? await chromium.launch({channel:'chrome'}) : await webkit.launch();
  try {
    const ctx = await browser.newContext({isMobile:true,hasTouch:true,deviceScaleFactor:1,viewport:{width:390,height:844}});
    const page = await ctx.newPage();
    const errors = [];
    page.setDefaultTimeout(12000);
    page.on('pageerror',e=>{console.error(e);errors.push(e.message);});
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url()+' '+r.status());});
    page.on('console',m=>{if(m.type()==='error')console.error(m.text());});
    const get = selector=>page.locator(selector);
    const tap = selector=> get(selector).tap();
    const visible = async selector=>get(selector).waitFor({state:'visible'});
    const snapshot = async name=>{
      await page.evaluate(()=>document.fonts.ready);
      await page.screenshot({path:out+'/'+name+'.png'});
    };
    const load = async()=>{
      await page.goto(base);
      await visible('#name');
    };
    const session = ()=>page.evaluate(()=>JSON.parse(localStorage.getItem('polishcube.pokemon-maths.v1')));
    const answer = async (wrong=false)=>{
      const {a,b,op} = await get('#sum').evaluate(el=>({a:Number(el.children[0].textContent),op:el.children[1].textContent,b:Number(el.children[2].textContent)}));
      const value = ({'+':a+b,'−':a-b,'×':a*b,'÷':a/b})[op];
      await get('#answers button:enabled'+(wrong?':not([data-value="'+value+'"])':'[data-value="'+value+'"]')).first().tap();
      if(!wrong)await page.waitForFunction(()=>!document.querySelector('#sum .solved') || !document.querySelector('#result').hidden);
    };
    const layout = async (w,h)=>{
      await page.setViewportSize({width:w,height:h});
      const issues = await page.evaluate(()=>{
        const errors = [];
        for(const el of document.querySelectorAll('button:not(dialog *),#challenge,.label,#sum,#sprite,#answers,#prompt,.logo')) {
          const r=el.getBoundingClientRect();
          if(!r.width||!r.height) continue;
          if(r.x < -1 || r.right>innerWidth+1 || r.y< -1 || r.bottom>innerHeight+1 || el.scrollWidth > el.clientWidth+2)
            errors.push([el.id||el.innerText,Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height),el.scrollWidth,el.clientWidth]);
        }
        return errors;
      });
      await snapshot('view-'+w+'-'+h);
      if(issues.length)console.log('layout',w,h,issues);
      return issues;
    };
    await load();
    assert.equal(await get('#name').textContent(),'Pikachu');
    assert.deepEqual(await get('#sprite').evaluate(el=>[el.width,el.height]),[222,200]);
    const issues = [];
    for (const [w,h] of [[390,844],[320,568],[375,667],[430,932],[568,320],[667,375],[844,390],[1024,768],[768,1024],[1440,900],[1366,720]]) {
      issues.push(...await layout(w,h));
    }
    if(process.argv.includes('--views'))return;
    await page.setViewportSize({width:390,height:844});
    await page.waitForFunction(()=>!!navigator.serviceWorker?.controller,null,{timeout:60000});
    await page.evaluate(async()=>{const c=await caches.open('meridian-collection:unrelated:test');await c.put('./other',new Response('ok'));});
    await tap('#settings');await snapshot('settings');
    assert.match(await get('#offline').innerText(),/Ready to play offline/);
    await tap('#sound');await tap('#motion');await tap('#done');
    const initialSkill = (await session()).skill;
    assert.equal(await get('#meter .heart').count(),2);
    await answer(true);
    await snapshot('retry');
    assert.equal(await get('.wrong').count(),1);
    await tap('#hint');await snapshot('hint');
    assert.equal(await get('.dot').count(),7);
    await tap('.dot:first-child');
    assert.match(await get('#counted').innerText(),/1/);
    await tap('#back');
    await answer();
    assert.equal((await session()).score[25],1);
    assert.equal((await session()).q.op,'+');
    await answer(true);
    await page.reload();await visible('#name');
    assert.equal(await get('#meter .filled').count(),1);
    assert.equal(await get('#answers .wrong').count(),1);
    const retryQ = (await session()).q;
    await answer(true);
    await visible('#another');
    assert.equal(await get('#answers button').count(),0);
    assert.equal(await get('.solved').textContent(),String(retryQ.a+retryQ.b));
    await snapshot('missed');
    await page.keyboard.press('1');
    await page.reload();await visible('#another');
    assert.equal((await session()).score[25],1);
    assert.equal((await session()).wrong.length,2);
    await tap('#another');
    assert.notDeepEqual((await session()).q,retryQ);
    await answer();
    await visible('#result');await snapshot('caught');
    assert.equal(await get('#count').textContent(),'1/151');
    await page.reload();await visible('#result');
    await tap('#park');
    assert.equal(await get('.resident').count(),1);
    await snapshot('first-park');
    await tap('#close');
    await tap('#next');await snapshot('second');
    const wild=await session();
    assert.notEqual(wild.id,25);
    assert.equal(wild.encounterOps[wild.id],wild.q.op);
    assert.equal(wild.encounterOps[25],undefined);
    assert.equal(await get('#world').getAttribute('data-area'),'meadow');
    await tap('#map');await snapshot('map');
    await tap('[data-route="1"]');await snapshot('coast');
    assert.equal(await get('#world').getAttribute('data-area'),'coast');
    await tap('#dex');await tap('[data-id="7"]');await tap('#pick');
    assert.equal(await get('#name').textContent(),'Squirtle');
    await tap('#settings');await tap('[data-mode="sub"]');await tap('#done');
    assert.equal((await session()).q.op,'−');
    await tap('#hint');await snapshot('takeaway');
    assert.equal(await get('.out').count(),(await session()).q.b);
    await tap('#close');
    await tap('#settings');await tap('[data-mode="auto"]');await tap('#done');
    await tap('#dex');await snapshot('dex');
    assert.equal(await get('.tile').count(),151);
    assert.equal(await get('[data-id="151"] .operator-badge').innerText(),'?');
    assert.equal(await get('[data-id="'+wild.id+'"] .operator-badge').innerText(),wild.q.op);
    await get('#find').fill('mew');
    assert.equal(await get('.tile').count(),2);
    await tap('[data-id="151"]');await snapshot('mew-entry');
    assert.match(await get('#content').innerText(),/Mystery sign/);
    assert.equal((await session()).encounterOps[151],undefined);
    await tap('#pick');await snapshot('peak');
    assert.equal(await get('#name').textContent(),'Mew');
    const sign = (await session()).q.op;
    assert.equal((await session()).encounterOps[151],sign);
    await page.reload();await visible('#name');
    assert.equal(await get('#sum .op').textContent(),sign);
    await tap('#dex');
    assert.equal(await get('[data-id="151"] .operator-badge').innerText(),sign);
    await tap('#close');
    await tap('#settings');await tap('[data-mode="mul"]');await tap('#done');
    const mew = await session();
    assert.equal(mew.q.op,'×');
    assert.ok([5,10,20].includes(mew.q.limit));
    assert.ok(mew.q.a*mew.q.b<=mew.q.limit);
    assert.equal(await get('#meter .heart').count(),3);
    await tap('#hint');await snapshot('multiply');
    assert.equal(await get('.basket').count(),mew.q.a);
    for(let i=0;i<mew.q.a;i++) await get('.basket:enabled').first().tap();
    assert.match(await get('#counted').textContent(),/= /);
    await tap('#back');
    for(let i=0;i<2;i++) {
      await answer(true);await answer(true);await tap('#another');
    }
    const easier = await session();
    assert.ok([5,10].includes(easier.q.limit));
    assert.ok(easier.q.a*easier.q.b<=easier.q.limit);
    await page.reload();await visible('#name');
    assert.deepEqual((await session()).q,easier.q);
    await tap('#settings');
    assert.match(await get('#practice').innerText(),/Multiplication usually up to 5/);
    await tap('[data-mode="auto"]');
    assert.equal((await session()).q.op,sign);
    await tap('[data-mode="sub"]');await tap('[data-limit="100"]');await tap('#done');
    await snapshot('big');await tap('#hint');await snapshot('big-hint');await tap('#close');
    assert.equal((await session()).limit,100);
    assert.equal((await session()).q.op,'−');
    await answer();
    await tap('#settings');await tap('[data-mode="add"]');await tap('[data-limit="5"]');await tap('#done');
    assert.equal((await session()).q.op,'+');
    // On Windows, WebKit's network switch can abort navigation before
    // a service worker receives it. For the local run take down the origin.
    const cached = await page.evaluate(async()=>{
      const name = (await caches.keys()).find(s=>s.startsWith('pokemon-maths:'));
      return (await (await caches.open(name)).keys()).map(req=>req.url);
    });
    assert.ok(cached.includes(base) && cached.some(s=>s.endsWith('art/kanto-red-green.webp')));
    assert.ok(cached.some(s=>s.endsWith('frames.js')));
    assert.ok(!cached.some(s=>s.endsWith('art/kanto.jpg')));
    assert.ok(cached.some(s=>s.endsWith('art/park.webp')));
    if (chrome) await ctx.setOffline(true);
    else if (!live) {
      server.close();
      server.closeAllConnections();
    }
    await page.reload();await visible('#name');
    assert.equal(await get('#name').textContent(),'Mew');
    await answer();
    await answer();
    assert.equal(await get('#count').textContent(),'2/151');
    await tap('#park');
    assert.equal(await get('.resident').count(),2);
    await tap('[data-pet="151"]');
    assert.equal((await session()).encounterOps[151],undefined);
    await snapshot('offline-park');
    await tap('#close');
    await tap('#map');await tap('[data-route="0"]');
    await tap('#dex');await tap('[data-id="25"]');await tap('#pick');
    await answer();await answer();
    assert.equal((await session()).score[25],4);
    assert.equal(await get('#count').textContent(),'2/151');
    assert.ok(await page.evaluate(async()=>await caches.has('meridian-collection:unrelated:test')));
    await tap('#settings');await tap('#erase');await tap('#keep');
    assert.equal((await session()).score[25],4);
    await tap('#settings');await tap('#erase');await tap('#reset');
    assert.equal(await get('#count').textContent(),'0/151');
    assert.equal((await session()).limit,5);
    assert.deepEqual((await session()).skill,initialSkill);
    assert.deepEqual((await session()).encounterOps,{25:'+'});
    await tap('#park');
    assert.equal(await get('.resident').count(),0);
    await tap('#close');
    assert.deepEqual(errors,[]);
    assert.deepEqual(issues,[]);
    console.log('PASS touch, layout, catching, hints, settings, save, training, reset and',chrome||!live?'offline play':'offline cache',base);
  } finally {await browser.close();}
}
const start = base=>run(base).catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{if(server.listening)server.close();});
if(live)start(live);
else server.listen(0,'127.0.0.1',()=>start('http://127.0.0.1:'+server.address().port+'/pokemon-maths/'));
