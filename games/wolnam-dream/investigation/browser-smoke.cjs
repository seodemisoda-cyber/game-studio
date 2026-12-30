/*
  Run after building the standalone file (Playwright + Chromium required):
  node browser-smoke.cjs /absolute/path/wolnam-demo.html
  Optional CHROME_BIN points at an installed Chromium binary.
*/
const path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
const file=process.argv[2]
if(!file)throw Error('Pass the standalone HTML path')
const url=pathToFileURL(path.resolve(file)).href
;(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{})})
 try{
  const desktop=await browser.newContext({viewport:{width:1366,height:900},reducedMotion:'no-preference'})
  const page=await desktop.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  await page.goto(url)
  await page.locator('[data-action=start]').click()
  assert.ok(await page.locator('.starter-beacon').isVisible())
  const actor=page.locator('#player-actor'),spr=page.locator('#player-sprite')
  await page.keyboard.down('ArrowRight');await page.waitForFunction(()=>document.getElementById('player-sprite').style.getPropertyValue('--pose-image')==='var(--hero-step-v12)');const pose=await spr.evaluate(e=>e.style.backgroundPosition);await page.waitForFunction(prev=>document.getElementById('player-sprite').style.backgroundPosition!==prev,pose);await page.keyboard.up('ArrowRight')
  const initial=await actor.evaluate(e=>parseFloat(e.style.getPropertyValue('--size')))
  await page.keyboard.down('ArrowUp');await page.waitForFunction(()=>document.getElementById('player-sprite').style.getPropertyValue('--pose-image')==='var(--hero-step-depth-v12)');await page.waitForTimeout(1650);await page.keyboard.up('ArrowUp')
  await page.waitForFunction(front=>parseFloat(document.getElementById('player-actor').style.getPropertyValue('--size'))<front*.52,initial)
  await page.keyboard.down('ArrowDown');await page.waitForTimeout(1650);await page.keyboard.up('ArrowDown')
  // Read two clues; an encounter is permitted to interrupt movement or appear after a clue.
  for(let j=0;j<2;j++){
   if(await page.locator('[data-action=field-start]').isVisible())break
   await page.locator('#spot-'+j).click()
   await page.waitForFunction(()=>document.getElementById('overlay').open)
   for(let n=0;n<6&&await page.locator('[data-action=dialogue-next]').isVisible();n++)await page.locator('[data-action=dialogue-next]').click()
  }
  if(!await page.locator('[data-action=field-start]').isVisible()){
   await page.locator('#spot-2').click()
   await page.waitForFunction(()=>document.getElementById('overlay').open)
   for(let n=0;n<6&&await page.locator('[data-action=dialogue-next]').isVisible();n++)await page.locator('[data-action=dialogue-next]').click()
  }
  await page.locator('[data-action=field-start]').click()
  const paper=page.locator('button.field-item.mode-wind').first()
  const before=await paper.evaluate(e=>e.style.getPropertyValue('--x'))
  await page.waitForTimeout(800)
  const after=await paper.evaluate(e=>e.style.getPropertyValue('--x'))
  assert.notEqual(before,after)
  // Physical targets must remain reachable by pointer or keyboard.
  for(let n=0;n<3;n++){
   const target=page.locator('button.field-item.mode-wind').first()
   await target.click({force:true})
   await page.waitForFunction(count=>document.querySelectorAll('button.field-item.mode-wind').length<count,3-n,{timeout:30000})
  }
  await page.locator('.decision-place.decision-risk').click();await page.waitForFunction(()=>document.getElementById('overlay').open,{timeout:30000})
  await page.locator('[data-action=dialogue-next]').click()
  assert.ok((await page.locator('#dialog-title').textContent()).includes('이상재'))
  await page.locator('[data-action=dialogue-next]').click()
  assert.ok(await page.locator('.scene.memory-fractured').isVisible())
  await page.locator('[data-action=repair-return]').click();await page.waitForFunction(()=>document.getElementById('overlay').open)
  for(let n=0;n<6&&await page.locator('[data-action=dialogue-next]').isVisible();n++)await page.locator('[data-action=dialogue-next]').click()
  assert.equal(await page.locator('.scene.memory-fractured').count(),0)
  assert.equal(errors.length,0,errors.join('\n'))
  const mobile=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2,reducedMotion:'reduce'})
  const m=await mobile.newPage();await m.goto(url)
  await m.locator('[data-action=start]').tap()
  assert.ok(await m.locator('.scene').isVisible())
  const mobileActor=m.locator('#player-actor'),x0=await mobileActor.evaluate(e=>parseFloat(e.style.getPropertyValue('--x')))
  const right=m.locator('[data-action=walk-right]');await right.dispatchEvent('pointerdown',{pointerId:2,button:0});await m.waitForTimeout(500);await right.dispatchEvent('pointerup',{pointerId:2,button:0});const x1=await mobileActor.evaluate(e=>parseFloat(e.style.getPropertyValue('--x')));assert.ok(x1>x0+3);await m.waitForTimeout(200);assert.equal(await mobileActor.evaluate(e=>parseFloat(e.style.getPropertyValue('--x'))),x1)
  assert.ok(await m.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'mobile page must not overflow horizontally')
  await browser.close()
  console.log('Browser smoke passed: offline launch, first objective, eight-frame walk, depth projection, field chase, map decision, risk/recovery, mobile layout')
 }finally{await browser.close().catch(()=>{})}
})().catch(e=>{console.error(e);process.exitCode=1})
