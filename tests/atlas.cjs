// Chrome + Playwright. Run against docs/ or pass ATLAS_URL for the live site.
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { createServer } = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const { once } = require('node:events');
const root = path.resolve(__dirname, '../docs');
const mime = {'.html':'text/html','.js':'text/javascript','.woff2':'font/woff2',
              '.webp':'image/webp','.jpg':'image/jpeg','.css':'text/css'};
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url,'http://localhost');
    const name = decodeURIComponent(url.pathname);
    const file = path.resolve(root,'.'+name+(name.endsWith('/')?'index.html':''));
    if (!file.startsWith(root+path.sep)) throw new Error('Outside site');
    const data = await fs.readFile(file);
    res.setHeader('Content-Type',mime[path.extname(file)] || 'application/octet-stream');
    res.end(data);
  } catch { res.writeHead(404); res.end() }
});
async function run() {
  let base = process.env.ATLAS_URL;
  if (!base) {
    server.listen(0,'127.0.0.1');
    await once(server,'listening');
    base = 'http://127.0.0.1:'+server.address().port+'/';
  }
  const browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try {
    const p = await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'});
    p.setDefaultTimeout(45000);
    const errors = [];
    p.on('pageerror',err=>errors.push(err.message));
    p.on('response',r=>{if (r.url().startsWith(base) && r.status()>=400) errors.push(r.url())});
    const here = id=>p.waitForSelector('[data-site="'+id+'"][aria-current="true"]',{state:'attached'});
    const noOverflow = ()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth &&
      ['#menu','#modes button','#atlas','#details','#share'].every(s=>
        Array.from(document.querySelectorAll(s)).every(el=>{
          const r=el.getBoundingClientRect();
          return r.left>=-1 && r.right<=innerWidth+1 && r.bottom<=innerHeight+1;
        })));
    await p.goto(base,{waitUntil:'domcontentloaded'});
    await here('monas');
    await p.waitForSelector('#aerial[aria-pressed=true]');
    const old = await p.locator('#compass').innerText();
    await p.keyboard.press('ArrowRight');
    await p.waitForFunction(b=>document.querySelector('#compass').textContent!==b,old);
    for(const n of [0,1,2,3]){
      await p.click('#inspect');
      await p.locator('#shots button').nth(n).click();
      assert.match(await p.locator('#tag').textContent(),n?/Rail simulation/:/Flame/);
    }
    await p.context().grantPermissions(['clipboard-read','clipboard-write']);
    await p.click('#share');
    const link = await p.evaluate(()=>navigator.clipboard.readText());
    assert.equal(link.split('#')[1],'monas?view=3');
    await p.goto(link);
    await p.reload({waitUntil:'domcontentloaded'});
    await here('monas');
    await p.waitForFunction(()=>document.querySelector('#tag').textContent.includes('Carriage'));
    await p.keyboard.press('Escape');
    await p.click('#thermal');
    assert.equal(await p.locator('#thermal').getAttribute('aria-pressed'),'true');
    await p.click('#inspect');await p.locator('#shots button').nth(1).click();
    assert.equal(await p.locator('#thermal').getAttribute('aria-pressed'),'false');
    console.log('PASS railway angles, height, keyboard and shareable camera');
    for(const id of ['borobudur','prambanan','toraja','toba','padar','kelimutu','monas']){
      await p.click('[data-site='+id+']');
      await here(id);
      assert.ok((await p.locator('#details').getAttribute('href')).includes(id+'/index.html'));
      await p.click('#near');
      await p.click('#inspect');
      await p.locator('#shots button').first().click();
      assert.equal(await p.locator('#notice').isVisible(),false);
      await p.waitForFunction(id=>document.querySelector('#world').dataset.ready===id,id);
      assert.equal(await p.evaluate(()=>document.body.classList.contains('fallback')),false);
      await p.click('#aerial');
    }
    console.log('PASS all seven model packets and field notes');
    for(const [width,height] of [[1280,720],[820,1024],[390,844],[360,740],[320,640]]){
      await p.setViewportSize({width,height});
      assert.ok(await noOverflow(),'Controls exceed '+width+'px');
    }
    await p.setViewportSize({width:1280,height:720});
    await p.click('#atlas');
    const f=p.frameLocator('#pick');
    await f.locator('#controls:not([hidden])').waitFor();
    await f.locator('a.gambir').click();
    await p.waitForFunction(()=>location.hash.includes('monas?view=1'));
    assert.equal(await p.locator('#locator').isVisible(),false);
    await p.click('#aerial');
    await p.click('#atlas');
    await f.locator('#showModel').click();
    await f.locator('body.onModel').waitFor({state:'attached'});
    await f.locator('#info .guide').first().click();
    await p.waitForFunction(()=>location.hash.includes('monas?cam='));
    await p.click('#atlas');
    await f.locator('#back').click();
    await f.locator('#q').fill('candi');
    assert.equal(await f.locator('.row').count(),2);
    await f.locator('[data-id=prambanan]').click();
    await f.locator('#showModel').click();
    await f.locator('body.onModel').waitFor({state:'attached'});
    await f.locator('#info .guide').first().click();
    await here('prambanan');
    await p.setViewportSize({width:390,height:844});
    await p.click('#atlas');
    await f.locator('#back').click();
    await f.locator('#q').fill('padar');await f.locator('#q').press('Enter');
    await f.locator('#info .guide').first().click();
    await here('padar');
    assert.equal(await p.locator('#locator').isVisible(),false);
    await p.click('#menu');await p.click('[data-site=toraja]');await here('toraja');
    await p.goto(base+'toraja/');
    await p.locator('.bar .keep').click();
    await here('toraja');
    await p.goto(base+'#scale');
    await p.waitForURL('**/collection.html#scale');
    assert.ok(await p.locator('#scale').isVisible());
    console.log('PASS tilted map, search, return, narrow viewports and old gallery links');
    // Enter the cinematic loop explicitly, keeping the atlas accessible
    // by default for visitors with reduced motion.
    await p.setViewportSize({width:1280,height:720});
    await p.goto(base+'?frame=390',{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>document.querySelector('#storyHUD').dataset.frame==='390');
    assert.equal(await p.locator('#world').isVisible(),true);
    assert.equal(await p.locator('#places').isVisible(),false);
    assert.equal(await p.locator('#filmVolume').isVisible(),false);
    await p.keyboard.press('ArrowRight');
    await p.locator('#filmVolume').waitFor({state:'visible'});
    const cuts=await p.locator('[data-cut]').evaluateAll(nodes=>nodes.map(n=>Number(n.dataset.cut)));
    assert.equal(cuts.length,10);
    for (const [i,t] of cuts.entries()) {
      if(i===8)await p.setViewportSize({width:390,height:844});
      await p.click('#cutMenu');
      await p.locator('#chapters button').nth(i).click();
      await p.waitForFunction(t=>{
        const frame=Number(document.querySelector('#storyHUD').dataset.frame);
        return frame>=Math.floor(t*30) && frame<Math.floor((t+1.8)*30);
      },t);
      assert.equal(await p.evaluate(()=>document.querySelector('#world').getContext('webgl2').isContextLost()),false);
    }
    await p.click('#skip');
    await here('monas');
    await p.click('#storyLink');
    await p.waitForFunction(()=>document.querySelector('#storyHUD').dataset.frame==='0'||Number(document.querySelector('#storyHUD').dataset.frame)<120);
    await p.keyboard.press('Escape');
    assert.equal(await p.locator('#filmMenu').isVisible(),false);
    assert.ok(await noOverflow());
    console.log('PASS Jakarta chapters, reference frame, radio controls, atlas and replay');
    assert.deepEqual(errors,[]);
  } finally { await browser.close() }
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
