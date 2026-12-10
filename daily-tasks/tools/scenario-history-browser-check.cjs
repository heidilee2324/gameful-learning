const { chromium }=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const base=process.env.PREVIEW_URL||'http://127.0.0.1:4173/';
const output=path.resolve(__dirname,'../artifacts/scenarios');
fs.mkdirSync(output,{recursive:true});
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  const errors=[];
  try {
    const page=await browser.newPage({viewport:{width:1280,height:1000},reducedMotion:'reduce'});
    page.on('pageerror',error=>errors.push(error.message));
    let time=Date.parse('2026-12-10T04:00:00Z');
    await page.clock.install({time:new Date(time)});
    await page.addInitScript(()=>{Math.random=()=>0.99;});
    await page.goto(base+'?demo=1');
    await page.evaluate(async()=>{
      const {TaskEngine,STORAGE_KEY}=await import('./daily-tasks-engine.js');
      const engine=new TaskEngine({random:()=>0.99});
      localStorage.setItem(STORAGE_KEY,JSON.stringify(engine.snapshot()));
    });
    await page.goto(base);await page.locator('[data-tab="daily"]').click();
    await page.locator('.ttm-level-options input[value="primary"]').check();await page.locator('.ttm-level-save').click();
    const ids=new Set();
    for(let day=0;day<5;day++) {
      const before=await page.evaluate(()=>window.teacherTaskJournal.getState());
      const question=before.daily[2].scenario;
      assert.ok(question);assert.ok(!ids.has(question.questionId));ids.add(question.questionId);
      assert.equal(before.assignedScenarioIds.length,day+1);
      await page.locator('.ttm-task-open').nth(2).click();await page.locator('.ttm-scenario-drawer.is-visible').waitFor();
      await page.locator('[data-s-action="reveal"]').click();
      await page.locator('[data-s-action="close"]').click();await page.locator('.ttm-scenario-drawer').waitFor({state:'hidden'});
      await page.reload();await page.locator('[data-tab="daily"]').click();
      const restored=await page.evaluate(()=>window.teacherTaskJournal.getState());
      assert.equal(restored.daily[2].scenario.questionId,question.questionId);
      assert.equal(restored.daily[2].scenario.revealed,2);
      assert.equal(restored.assignedScenarioIds.length,day+1);
      if(day===2) {
        for(const level of ['special','primary']) {
          await page.locator('[data-action="school-level"]').click();
          await page.locator(`.ttm-level-options input[value="${level}"]`).check();await page.locator('.ttm-level-save').click();
        }
        assert.equal(await page.evaluate(()=>window.teacherTaskJournal.getState().daily[2].scenario.questionId),question.questionId);
      }
      time+=86400000;await page.clock.setFixedTime(new Date(time));
      await page.evaluate(id=>window.teacherTaskJournal.recordActivity({id,type:'clock-check'}),'next-'+day);
    }
    assert.equal(ids.size,5);
    for(let day=0;day<4;day++) {
      const state=await page.evaluate(()=>window.teacherTaskJournal.getState());
      assert.equal(state.daily.length,3);assert.notEqual(state.daily[2].catalogId.slice(0,8),'scenario');
      assert.equal(state.assignedScenarioIds.length,5);
      assert.equal(await page.locator('.ttm-task').count(),3);
      assert.equal(await page.locator('.ttm-scenario-exhausted').isVisible(),true);
      if(day===0)await page.screenshot({path:path.join(output,'exhausted-desktop.png'),fullPage:true});
      time+=86400000;await page.clock.setFixedTime(new Date(time));
      await page.evaluate(id=>window.teacherTaskJournal.recordActivity({id,type:'clock-check'}),'fallback-'+day);
      await page.reload();await page.locator('[data-tab="daily"]').click();
    }
    await page.setViewportSize({width:390,height:844});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.screenshot({path:path.join(output,'exhausted-mobile.png'),fullPage:true});
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({checks:['five unique assignments despite skipped answers','history survives reload and category changes','same question retains dialogue on reopen','exhaustion falls back to other daily types for multiple days','exactly three daily cards','exhaustion notice on desktop and mobile'],pageErrors:errors},null,2));
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
