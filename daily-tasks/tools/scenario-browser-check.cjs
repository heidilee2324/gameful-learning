const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const base = process.env.PREVIEW_URL || 'http://127.0.0.1:4173/';
const output = path.resolve(__dirname, '../artifacts/scenarios');
fs.mkdirSync(output, {recursive:true});
const levels = ['kindergarten','primary','junior','senior','special'];
const errors=[];
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    async function open(seed=0,width=1280) {
      const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
      page.setDefaultTimeout(7000);
      page.on('pageerror',error=>errors.push(error.message));
      await page.addInitScript(value=>{Math.random=()=>value;},seed);
      const response=await page.goto(base+'?demo=1&view=daily');assert.equal(response.status(),200);
      await page.locator('.ttm-level-dialog').waitFor({state:'visible'});
      assert.equal(await page.locator('.ttm-level-options input').count(),5);
      return page;
    }
    async function chooseLevel(page,level) {
      await page.locator(`.ttm-level-options input[value="${level}"]`).check();
      await page.locator('.ttm-level-save').click();await page.locator('.ttm-level-dialog').waitFor({state:'hidden'});
    }
    async function openScenario(page) {
      await page.locator('.ttm-task-open').nth(2).click();
      await page.locator('.ttm-scenario-drawer.is-visible').waitFor();
      const geometry=await page.locator('.ttm-scenario-drawer').evaluate(el=>{const r=el.getBoundingClientRect();return{left:r.left,right:r.right,top:r.top,bottom:r.bottom,viewport:innerWidth,height:innerHeight}});
      assert.ok(Math.abs(geometry.left-(geometry.viewport-geometry.right))<2,'question is centered horizontally');
      assert.ok(Math.abs(geometry.top-(geometry.height-geometry.bottom))<2,'question is centered vertically');
      assert.ok(geometry.left>=15&&geometry.top>=20,'question keeps viewport margins');
      assert.ok(await page.locator('.ttm-scenario-drawer').evaluate(el=>el.clientHeight<=el.querySelector('.ttm-s-paper').scrollHeight+1),'short dialogue does not stretch the modal');
    }
    async function reveal(page) {
      while(await page.locator('.ttm-s-next-row').isVisible()) await page.locator('[data-s-action="reveal"]').click();
    }
    async function close(page) {
      await page.locator('[data-s-action="close"]').click();await page.locator('.ttm-scenario-drawer').waitFor({state:'hidden'});
    }
    for(const level of levels) for(const [seed,mode,label] of [[0,'choice','單選題'],[0.5,'text','一句話回答'],[0.99,'branch','分段情境']]) {
      const page=await open(seed,level==='special'?320:1280);
      await chooseLevel(page,level);assert.equal(await page.locator('.ttm-task').count(),3);
      await openScenario(page);
      assert.match(await page.locator('.ttm-s-meta').textContent(),new RegExp(label));
      assert.equal(await page.locator('.ttm-s-answer').isVisible(),false);
      if(level==='primary'&&mode==='choice') {
        await page.screenshot({path:path.join(output,'centered-question-desktop.png')});
        await page.mouse.click(5,5);await page.locator('.ttm-scenario-drawer').waitFor({state:'hidden'});
        await openScenario(page);await page.keyboard.press('Escape');await page.locator('.ttm-scenario-drawer').waitFor({state:'hidden'});
        await openScenario(page);
      }
      if(level==='special'&&mode==='choice')await page.screenshot({path:path.join(output,'centered-question-mobile.png')});
      const count=mode==='branch'?3:1;
      for(let step=0;step<count;step++) {
        await reveal(page);
        assert.equal(await page.locator('.ttm-s-confirm').isDisabled(),true);
        if(mode==='text') {
          await page.locator('.ttm-s-text').fill('   ');assert.equal(await page.locator('.ttm-s-confirm').isDisabled(),true);
          await page.locator('.ttm-s-text').fill('我會先聽你說說，再一起找一小步開始。');
        } else await page.locator('.ttm-s-choices input').nth(step===0?1:0).check();
        if(step===0) {
          const previous=await page.locator('.ttm-s-meta').textContent();
          await close(page);await openScenario(page);
          assert.equal(await page.locator('.ttm-s-meta').textContent(),previous);
          if(mode==='text')assert.match(await page.locator('.ttm-s-text').inputValue(),/先聽你說說/);
          else assert.equal(await page.locator('.ttm-s-choices input').nth(1).isChecked(),true);
        }
        await page.locator('.ttm-s-confirm').click();
        assert.equal(await page.locator('.ttm-s-feedback').isVisible(),true);
        assert.equal(await page.locator('.ttm-s-complete').isVisible(),step===count-1);
        assert.equal(await page.locator('.ttm-task-progress').nth(2).textContent(),step===count-1?'1／1':'0／1');
        if(step<count-1) await page.locator('[data-s-action="next"]').click();
      }
      if(mode==='branch')assert.equal(await page.locator('.ttm-s-history details').count(),2);
      assert.ok(await page.locator('.ttm-scenario-drawer').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      if(level==='primary') await page.screenshot({path:path.join(output,`${mode}-desktop.png`)});
      if(level==='special'&&mode==='branch')await page.screenshot({path:path.join(output,'branch-mobile.png')});
      await close(page);
      assert.equal(await page.locator('.ttm-icon-frame.is-ready').count(),3);
      const points=await page.evaluate(()=>window.teacherTaskJournal.getState().points);
      await page.locator('.ttm-icon-frame').nth(2).click();
      assert.equal(await page.evaluate(()=>window.teacherTaskJournal.getState().points),points+10);
      assert.equal(await page.locator('.ttm-task').count(),3);
      await page.locator('.ttm-icon-frame').nth(2).click();
      await page.locator('.ttm-scenario-drawer').waitFor({state:'visible'});
      assert.match(await page.locator('.ttm-s-complete').textContent(),/已完成並領獎/);
      assert.equal(await page.evaluate(()=>window.teacherTaskJournal.getState().points),points+10);
      await page.close();
    }
    // Actual local-storage mode: preserve draft/assignment across reload, grade changes and claim.
    const real=await open(0.5);
    await real.evaluate(async()=>{
      const {makeDemoState,STORAGE_KEY}=await import('./daily-tasks-engine.js');
      const state=makeDemoState('daily');delete state.novice.scenario;
      localStorage.setItem(STORAGE_KEY,JSON.stringify(state));
    });
    await real.goto(base);await real.locator('[data-tab="daily"]').click();await chooseLevel(real,'primary');await openScenario(real);await reveal(real);
    const assignment=await real.evaluate(()=>window.teacherTaskJournal.getState().daily[2].scenario);
    await real.locator('.ttm-s-text').fill('先聽你說說哪裡卡住。');await close(real);
    await real.locator('[data-action="school-level"]').click();await chooseLevel(real,'special');
    await real.reload();await real.locator('[data-tab="daily"]').click();
    assert.equal(await real.locator('.ttm-level-dialog').isVisible(),false);
    assert.match(await real.locator('.ttm-level-setting').textContent(),/特殊教育/);
    await openScenario(real);
    assert.equal(await real.locator('.ttm-s-text').inputValue(),'先聽你說說哪裡卡住。');
    const restored=await real.evaluate(()=>window.teacherTaskJournal.getState().daily[2].scenario);
    assert.equal(restored.questionId,assignment.questionId);assert.equal(restored.level,'primary');assert.equal(restored.mode,'text');
    await real.locator('.ttm-s-confirm').click();
    assert.ok(await real.evaluate(()=>window.teacherTaskJournal.getState().novice.scenario));
    await close(real);await real.locator('.ttm-icon-frame').nth(2).click();
    await real.reload();await real.locator('[data-tab="daily"]').click();
    assert.equal(await real.locator('.ttm-task.is-claimed').count(),1);
    await real.close();
    // Automatic Taipei 06:00 reset closes a stale exercise without awarding it.
    const reset=await browser.newPage({viewport:{width:1100,height:900},reducedMotion:'reduce'});
    reset.on('pageerror',error=>errors.push(error.message));
    await reset.clock.install({time:new Date('2026-12-09T21:59:30Z')});
    await reset.goto(base+'?demo=1&view=daily');await chooseLevel(reset,'primary');await openScenario(reset);
    const oldId=await reset.evaluate(()=>window.teacherTaskJournal.getState().daily[2].id);
    await reset.clock.fastForward(30150);
    assert.equal(await reset.locator('.ttm-scenario-drawer').isVisible(),false);
    assert.notEqual(await reset.evaluate(()=>window.teacherTaskJournal.getState().daily[2].id),oldId);
    assert.equal(await reset.evaluate(()=>window.teacherTaskJournal.getState().daily.length),3);
    await reset.close();
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({checks:['all five categories × three interaction types','manual dialogue and explicit confirmation','centered modal and 320px reflow','close and reopen retains draft and choices','final feedback alone completes task','one reward and same three cards','grade change applies next assignment','local save survives reload','novice scenario unlocks','automatic 06:00 reset closes stale question'],pageErrors:errors},null,2));
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
