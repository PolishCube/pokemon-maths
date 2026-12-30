const {webkit,chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const server = require('../tools/serve.cjs')();
const chrome = process.argv.includes('--chrome');
const live = process.argv.find(s=>s.startsWith('https://'));
const out = 'tests/bin/'+(live?'live-':'')+(chrome?'chrome':'webkit')+'/park';
fs.mkdirSync(out,{recursive:true});
async function run(base) {
  const browser = chrome ? await chromium.launch({channel:'chrome'}) : await webkit.launch();
  try {
    const page = await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
    const errors = [];
    page.on('pageerror',e=>{console.error(e.message);errors.push(e.message);});
    page.setDefaultTimeout(8000);
    const get = s=>page.locator(s);
    const tap = s=>get(s).tap();
    const pic = async name=>{
      await page.evaluate(()=>document.fonts.ready);
      await page.screenshot({path:out+'/'+name+'.png'});
    };
    const size = async (width,height)=>{await page.setViewportSize({width,height});await page.waitForTimeout(150);};
    await page.goto(base);
    await get('#answers button').first().waitFor();
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:45000});
    await tap('#park');await pic('empty');
    assert.equal(await get('.resident').count(),0);
    const beds=()=>get('#terrain > .seaweed').evaluateAll(els=>els.map(el=>
      [el.dataset.bed,el.style.left,el.style.top,el.querySelector('use').getAttribute('href')]));
    const pondMap=await beds();
    assert.equal(pondMap.length,5);
    assert.ok(pondMap.every(([,x,y,art])=>x&&y&&art==='#seaweed-bed'));
    assert.equal(await get('#habitats button').count(),4);
    assert.ok(await get('.scenery .cascade').count()>0);
    await tap('#begin');
    // Load a pre-update save containing three levels, partial catches and
    // a group of wild Pokémon that should not be in the park.
    const load = async (caught,focus=25,motion=false)=>{
      await page.evaluate(({caught,focus,motion})=>{
        const score = Object.fromEntries(caught.map(n=>[n,3]));
        score[25]=9;
        if (!score[1])score[1]=2;
        if (!score[6])score[6]=1;
        const s={id:focus,score,sound:false,motion,mode:'mix',limit:10};
        localStorage.setItem('polishcube.pokemon-maths.v1',JSON.stringify(s));
      },{caught,focus,motion});
      await page.reload();await get('#answers button').first().waitFor();
    };
    const ids = [25,12,19,37,133,143,26,7,54,61,79,118,131,4,42,74,104,150,27,103,84,111];
    await load(ids);
    assert.equal(await get('#count').textContent(),ids.length+'/151');
    await tap('#park');await pic('meadow');
    const depth=selector=>get(selector).evaluate(el=>Number(getComputedStyle(el).zIndex));
    const oak='[data-tree="oak"]';
    await page.waitForFunction(()=>document.querySelector('[data-tree="oak"]')?.width===1440);
    assert.ok(await get(oak).evaluate(c=>{
      const ctx=c.getContext('2d');
      return getComputedStyle(c).pointerEvents==='none'&&
        ctx.getImageData(630,390,1,1).data[3]>240&&ctx.getImageData(1200,480,1,1).data[3]===0;
    }));
    const inPark=()=>page.evaluate(()=>Object.fromEntries([...document.querySelectorAll('.resident')]
      .map(el=>[el.dataset.pet,[el.style.left,el.getAttribute('aria-label').split(', ').at(-1)]])));
    const firstGroup=await inPark();
    await tap('#whole');await pic('island');
    const island=await get('#terrain').boundingBox();
    assert.ok(island.x>=0&&island.y>=0&&island.width<390&&island.height<844);
    await page.touchscreen.tap(island.x+.3*island.width,island.y+.7*island.height);
    await get('[data-home="ridge"][aria-pressed=true]').waitFor();
    await tap('[data-home="meadow"]');
    assert.equal(await get('.resident').count(),ids.length);
    assert.equal(await get('.scenery').count(),0);
    assert.equal(await get('[data-pet="1"]').count(),0);
    assert.equal(await get('[data-pet="6"]').count(),0);
    await tap('[data-pet="25"]');await pic('visit');
    assert.match(await get('#visitCard').innerText(),/Level 3/);
    assert.equal(await get('.resident.selected canvas').evaluate(el=>getComputedStyle(el).animationName),'none');
    await tap('[data-outing="shade"]');
    assert.equal(await get('.resident.selected').getAttribute('data-action'),'shade');
    assert.ok(await depth('.resident.selected')<await depth(oak));
    await tap('[data-outing="shade"]');
    assert.equal(await get('.resident.selected').getAttribute('data-action'),'idle');
    assert.ok(await depth('.resident.selected')>await depth(oak));
    await tap('.dismiss');await tap('[data-home="pond"]');await pic('pond');
    await tap('[data-pet="7"]');await pic('squirtle');
    await tap('[data-home="oasis"]');await pic('oasis');
    assert.equal(await get('[data-home="oasis"] small').textContent(),'5');
    await tap('[data-pet="27"]');
    assert.match(await get('#visitCard').innerText(),/Sandshrew/);
    await tap('[data-home="ridge"]');await pic('ridge');
    await tap('#closer');await pic('zoom');
    await tap('#further');
    await size(1440,900);await pic('wide');
    await tap('[data-pet="150"]');
    assert.match(await get('#visitCard').innerText(),/\?/);
    await tap('#train');
    assert.equal(await get('#name').textContent(),'Mewtwo');
    const sign = await get('#sum .op').textContent();
    await tap('#park');await tap('[data-pet="150"]');
    assert.ok((await get('#visitCard').innerText()).includes(sign));
    await tap('#train');
    assert.equal(await get('#sum .op').textContent(),sign);
    await tap('#settings');await tap('[data-mode="div"]');await tap('#done');
    assert.equal(await get('#sum .op').textContent(),'÷');
    await size(390,844);await pic('divide');
    await tap('#hint');await pic('divide-hint');
    const qty = await get('.bead').count(), groups = await get('.basket').count();
    assert.ok(qty>0 && qty<=20);
    for(let j=0;j<qty/groups;j++) await tap('#deal');
    assert.match(await get('#counted').textContent(),/= /);
    assert.equal(await get('.there').count(),qty);
    await pic('shared');await tap('#back');
    await tap('#dex');await pic('dex');
    await tap('[data-id="25"]');await pic('details');
    await tap('#visit');await pic('from-dex');
    assert.ok(await get('[data-pet="25"]').evaluate(el=>el.classList.contains('selected')));
    await tap('#close');
    await load(Array.from({length:151},(_,i)=>i+1));
    await tap('#park');
    assert.equal(await get('.resident').count(),151);
    const fullGroup=await inPark();
    assert.equal(Object.keys(fullGroup).length,151);
    for(const id of ids)assert.deepEqual(fullGroup[id],firstGroup[id]);
    assert.deepEqual(await page.evaluate(async()=>{
      const {profiles}=await import('./roster.js');
      return [...document.querySelectorAll('.resident')].filter(el=>!el.getAttribute('aria-label')
        .toLowerCase().endsWith(profiles[el.dataset.pet].home)).map(el=>el.dataset.pet);
    }),[]);
    await pic('full');
    const homes={meadow:51,pond:36,oasis:26,ridge:38};
    for(const [home,count] of Object.entries(homes)){
      await tap('[data-home="'+home+'"]');
      await get('[data-home="'+home+'"][aria-pressed=true]').waitFor();
      assert.equal(await get('[data-home="'+home+'"] small').textContent(),String(count));
      await pic('full-'+home);
    }
    await tap('[data-home="meadow"]');
    await size(320,568);await pic('small');
    const mapButton=await get('#whole').boundingBox();
    const title=await get('#title').boundingBox();
    assert.ok(mapButton.x>=title.x+title.width);
    await tap('#whole');await pic('small-island');await tap('#whole');
    assert.deepEqual(await page.evaluate(()=>Array.from(document.querySelectorAll('#habitats .key'))
      .filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.dataset.home)),[]);
    await size(844,390);await pic('landscape');
    await tap('#whole');await pic('landscape-island');await tap('#whole');
    await size(1536,1024);await pic('all');
    const collisions = await page.evaluate(()=>{
      const bad = [];
      for (const el of document.querySelectorAll('.resident')) {
        const r = el.getBoundingClientRect();
        const target = document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
        if (target?.closest('.resident')!==el) bad.push([el.dataset.pet,target?.outerHTML.slice(0,100)]);
      }
      return bad;
    });
    assert.deepEqual(collisions,[]);
    // Tap through the actual leaves, including with the raised selection.
    await tap('[data-pet="39"]');
    assert.ok(await depth('.resident.selected')<await depth(oak));
    assert.match(await get('#visitCard').innerText(),/Jigglypuff/);
    await tap('.dismiss');
    await tap('[data-pet="103"]');
    assert.ok(await depth('.resident.selected')<await depth('[data-tree="inner-palms"]'));
    await tap('[data-outing="eat"]');
    assert.ok(await depth('.resident.selected')>await depth('[data-tree="inner-palms"]'));
    await tap('.dismiss');
    await tap('[data-pet="79"]');
    await tap('[data-outing="eat"]');
    assert.equal(await get('.resident.selected').getAttribute('data-feeding'),'inlet');
    assert.equal(await get('.resident.selected').getAttribute('data-action'),'eat');
    assert.equal(await get('.resident .meal,.resident .seaweed').count(),0);
    assert.deepEqual(await beds(),pondMap);
    await tap('#close');await size(320,568);await tap('#dex');await pic('small-dex');
    await tap('#close');await tap('#settings');await pic('small-settings');
    await tap('#close');

    await page.emulateMedia({reducedMotion:'no-preference'});
    const group=[1,4,6,7,8,9,10,12,16,19,21,23,25,26,27,29,32,35,37,39,41,43,46,50,52,54,56,60,63,66,74,77,86,104,118,129,131];
    for(const collection of [group,Array.from({length:151},(_,i)=>i+1)]){
      await load(collection,25,true);
      await tap('#park');
      // Check the resting artwork, including species outside the viewport.
      // The button itself must stay still while the body gestures.
      const rest=await page.evaluate(async()=>{
        const pets=Array.from(document.querySelectorAll('.resident'));
        const samples=()=>pets.map(el=>{
          const canvas=el.querySelector('canvas'),style=getComputedStyle(canvas);
          const r=el.getBoundingClientRect();
          return {name:style.animationName,body:style.transform,phase:style.animationDelay,
            duration:parseFloat(style.animationDuration),x:r.x,y:r.y};
        });
        const a=samples();
        await new Promise(resolve=>setTimeout(resolve,650));
        const b=samples();
        return {gestures:[...new Set(a.map(s=>s.name))].sort(),
          phases:new Set(a.map(s=>s.phase)).size,
          lengths:a.map(s=>s.duration),
          active:a.filter((s,i)=>s.body!==b[i].body).length,
          shifted:a.filter((s,i)=>s.x!==b[i].x||s.y!==b[i].y).length};
      });
      assert.deepEqual(rest.gestures,['breathe','float','perk','soar','sway']);
      assert.equal(rest.lengths.length,collection.length);
      assert.ok(rest.lengths.every(n=>n>=6&&n<=8.5));
      assert.ok(rest.phases>collection.length*.9);
      assert.ok(rest.active>0&&rest.active<collection.length);
      assert.equal(rest.shifted,0);
      await pic('rest-'+collection.length);
      await tap('#whole');
      assert.equal(await get('.resident canvas').first().evaluate(el=>getComputedStyle(el).animationName),'none');
      await tap('#close');
    }
    await load([25,27,7,4],25,true);
    await tap('#park');
    const outing=async (action,label)=>{
      const alreadyThere=(await get('.resident.selected').getAttribute('data-action'))===action;
      await tap('[data-outing="'+action+'"]');
      if(!alreadyThere)assert.equal(await get('.resident.selected').getAttribute('data-action'),'move');
      await get('.selected[data-action="'+action+'"]').waitFor({timeout:13000});
      const r=await get('.resident.selected').boundingBox();
      const card=await get('#visitCard').boundingBox();
      assert.ok(r.x+r.width/2>0&&r.x+r.width/2<page.viewportSize().width);
      assert.ok(r.y+r.height/2>0&&r.y+r.height/2<card.y);
      assert.ok(card.x>=0&&card.x+card.width<=page.viewportSize().width);
      await pic(label);
    };
    await tap('[data-pet="25"]');
    await outing('shade','shade-small');
    assert.ok(await depth('.resident.selected')<await depth(oak));
    assert.ok(await get('.resident.selected').evaluate(el=>Number(el.style.getPropertyValue('--light'))<.9));
    await size(390,844);
    while(await get('#closer').isEnabled())await tap('#closer');
    await outing('eat','eat-zoom');
    assert.ok(await depth('.resident.selected')>await depth(oak));
    await outing('drink','drink-zoom');
    await tap('[data-home="oasis"]');
    await get('[data-home="oasis"][aria-pressed=true]').waitFor();
    await tap('[data-pet="27"]');
    await outing('drink','oasis-drink');
    await size(844,390);
    await outing('shade','oasis-shade');
    await page.emulateMedia({reducedMotion:'reduce'});
    await tap('[data-outing="eat"]');
    assert.equal(await get('.resident.selected').getAttribute('data-action'),'eat');
    assert.equal(await get('.resident.selected').evaluate(el=>getComputedStyle(el,'::after').animationName),'none');
    assert.equal(await get('.resident.selected canvas').evaluate(el=>getComputedStyle(el).animationName),'none');
    await tap('#train');
    assert.equal(await get('#name').textContent(),'Sandshrew');
    await get('#terrain').waitFor({state:'detached'});

    await size(390,844);
    await page.emulateMedia({reducedMotion:'no-preference'});
    await load([7,4],7,true);
    await tap('#park');
    await tap('[data-pet="7"]');
    assert.deepEqual(await get('.outings button').allTextContents(),['Eat']);
    assert.equal(await get('[data-outing="eat"] use').getAttribute('href'),'#i-seaweed');
    await tap('#closer');await tap('#closer');
    await tap('[data-outing="eat"]');
    await page.waitForFunction(()=>Number(getComputedStyle(document.querySelector('.swim .wake')).opacity)>.45);
    assert.deepEqual(await beds(),pondMap);
    await pic('swim');
    await get('.swim[data-action="eat"][data-feeding]').waitFor();
    assert.deepEqual(await beds(),pondMap);
    assert.equal(await get('.swim .wake').evaluate(el=>getComputedStyle(el).opacity),'0');
    await pic('pond-food');
    await tap('[data-home="ridge"]');
    await tap('[data-pet="4"]');
    assert.deepEqual(await get('.outings button').allTextContents(),['Drink','Eat']);
    assert.equal(await get('[data-outing="eat"] use').getAttribute('href'),'#i-apple');
    await tap('#closer');
    await outing('drink','ridge-drink');
    await outing('eat','ridge-food');
    await tap('#close');

    for(const [id,bed,kind] of [[79,'inlet','walk'],[144,'falls','fly'],[149,'falls','walk']]){
      await load([id],id,true);
      await tap('#park');
      await tap('[data-pet="'+id+'"]');
      await tap('#closer');await tap('#closer');
      const start=await get('.selected').evaluate(el=>el.style.translate);
      await outing('eat','pond-'+id);
      const diner=get('.selected.'+kind);
      assert.equal(await diner.getAttribute('data-feeding'),bed);
      assert.notEqual(await diner.evaluate(el=>el.style.translate),start);
      const patch=await get('[data-bed="'+bed+'"]').boundingBox();
      const r=await diner.boundingBox();
      assert.ok(patch.x>=0&&patch.x+patch.width<=390&&patch.y>0);
      assert.ok(Math.hypot(r.x+r.width/2-patch.x-patch.width/2,
        r.y+r.height*.94-patch.y-patch.height*.76)<patch.width*1.4);
      await tap('[data-outing="eat"]');
      await get('.selected[data-action="idle"]').waitFor();
      assert.equal(await diner.evaluate(el=>el.style.translate),start);
      assert.deepEqual(await beds(),pondMap);
      await tap('#close');
    }

    await load([12,16,17,18],12,true);
    await tap('#park');
    assert.equal(await get('.resident.hop').count(),4);
    await tap('[data-pet="12"]');
    const wingFrame=()=>get('.selected canvas').evaluate(c=>c.toDataURL());
    const still=await wingFrame();
    await tap('[data-outing="eat"]');
    await page.waitForFunction(frame=>document.querySelector('.selected canvas').toDataURL()!==frame,still);
    await pic('wings');
    await get('.selected[data-action="eat"]').waitFor();
    assert.ok(await wingFrame()===still);
    await tap('#close');
    assert.deepEqual(errors,[]);
    console.log('PASS fixed feeding sites, Slowpoke, Articuno and Dragonite trips, tree depth, all 151 residents, swimming, wingbeats, activities, reduced motion, zoom, train, sharing and park links',base);
  }finally{await browser.close();}
}
const start=base=>run(base).catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{if(server.listening)server.close();});
if(live)start(live);
else server.listen(0,'127.0.0.1',()=>start('http://127.0.0.1:'+server.address().port+'/pokemon-maths/'));
