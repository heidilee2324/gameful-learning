const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const base=process.env.SITE_URL||'http://127.0.0.1:4175/gameful-learning/';
const out=path.resolve(__dirname,'../../../artifacts/scenario-separation');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});const errors=[];
 try {
  async function page(seed=0,width=1280) {const p=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});p.setDefaultTimeout(8000);p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(v=>{Math.random=()=>v},seed);return p;}
  async function reveal(p) {while(await p.locator('.ttm-s-next-row').isVisible())await p.locator('[data-s-action="reveal"]').click();}
  async function close(p) {await p.locator('[data-s-action="close"]').click();await p.locator('.ttm-scenario-drawer').waitFor({state:'hidden'});}
  async function open(p,qid) {await p.locator('[data-open-question="'+qid+'"]').click();await p.locator('.ttm-scenario-drawer.is-visible').waitFor();}
  async function finish(p) {
   while(!await p.locator('.ttm-s-complete').isVisible()) {
    await reveal(p);
    if(await p.locator('.ttm-s-text').isVisible())await p.locator('.ttm-s-text').fill('我會先聽你說說，再一起試一小步。');
    else await p.locator('.ttm-s-choices input').first().check();
    await p.locator('.ttm-s-confirm').click();
    if(await p.locator('.ttm-s-continue-row').isVisible())await p.locator('[data-s-action="next"]').click();
   }
  }
  for(const width of [1280,390,320])for(const [seed,mode]of [[0,'單選題'],[0.5,'一句話回答'],[0.99,'分段情境']]) {
   const p=await page(seed,width);const response=await p.goto(base+'scenario-practice/?demo=1');assert.equal(response.status(),200);
   await p.locator('.sp-card').first().waitFor();assert.equal(await p.locator('.sp-card').count(),25);
   assert.equal(await p.locator('.ttm-level-dialog').count(),0);assert.equal(await p.locator('dialog[open]').count(),0);
   assert.doesNotMatch(await p.locator('.sp-ground').textContent(),/選擇學段|學段／類別/);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   if(seed===0&&width!==390)await p.screenshot({path:path.join(out,width===1280?'catalog-desktop.png':'catalog-mobile.png'),fullPage:true});
   const qid=await p.locator('.sp-open').nth(12).getAttribute('data-open-question');
   await open(p,qid);assert.match(await p.locator('.ttm-s-meta').textContent(),new RegExp(mode));
   assert.doesNotMatch(await p.locator('.ttm-s-meta').textContent(),/國小|國中|高中|特殊教育|幼兒園/);
   assert.ok(await p.locator('.ttm-scenario-drawer').evaluate(el=>{const r=el.getBoundingClientRect();return Math.abs(r.left-(innerWidth-r.right))<2&&Math.abs(r.top-(innerHeight-r.bottom))<2&&el.scrollWidth<=el.clientWidth+1}));
   await reveal(p);assert.equal(await p.locator('.ttm-s-confirm').isDisabled(),true);
   if(mode==='一句話回答')await p.locator('.ttm-s-text').fill('先保存這句話');else await p.locator('.ttm-s-choices input').first().check();
   const first=await p.evaluate(()=>window.scenarioPractice.getState().currentId);
   await close(p);
   await p.locator('[data-filter="in-progress"]').click();assert.equal(await p.locator('.sp-card').count(),1);
   await open(p,qid);assert.equal(await p.evaluate(()=>window.scenarioPractice.getState().currentId),first);
   if(mode==='一句話回答')assert.equal(await p.locator('.ttm-s-text').inputValue(),'先保存這句話');
   await finish(p);assert.match(await p.locator('.ttm-s-complete').textContent(),/練習已完成/);
   assert.doesNotMatch(await p.locator('.ttm-s-complete').textContent(),/領獎|每日/);await close(p);
   assert.equal(await p.locator('.sp-card').count(),0);await p.locator('[data-filter="completed"]').click();assert.equal(await p.locator('.sp-card').count(),1);
   await open(p,qid);assert.equal(await p.locator('.ttm-s-complete').isVisible(),true);await p.keyboard.press('Escape');await p.locator('.ttm-scenario-drawer').waitFor({state:'hidden'});
   assert.equal(await p.evaluate(()=>window.scenarioPractice.getState().completed.length),1);
   await p.locator('[data-filter="all"]').click();assert.equal(await p.locator('.sp-card').count(),25);
   await p.locator('.sp-search input').fill('作業');assert.ok(await p.locator('.sp-card').count()>0);assert.ok(await p.locator('.sp-card').count()<25);
   await p.locator('.sp-search input').fill('找不到的題目XYZ');assert.equal(await p.locator('.sp-card').count(),0);assert.equal(await p.locator('.sp-empty').isVisible(),true);
   await p.locator('.sp-search input').fill('');assert.equal(await p.locator('.sp-card').count(),25);
   assert.equal(await p.evaluate(()=>localStorage.length),0);await p.close();
  }
  const p=await page(0.5);await p.goto(base+'daily-tasks/?demo=1');
  await p.evaluate(async()=>{
   const {makeDemoState}=await import('./daily-tasks-engine.js');const {createScenario,updateScenario}=await import('./daily-scenarios-state.js');const {scenarioNode}=await import('./daily-scenarios-data.js');
   const state=makeDemoState('daily');for(const t of state.daily){t.current=0;t.completedAt=null;t.claimedAt=null;}delete state.novice.scenario;
   const s=createScenario('primary',()=>0.5);while(s.revealed<scenarioNode(s).lines.length)updateScenario(s,{type:'reveal'});updateScenario(s,{type:'answer',value:'從舊每日任務保留的草稿'});
   Object.assign(state.daily[2],{catalogId:'scenario-a',scenario:s,target:1});state.schoolLevel='primary';state.assignedScenarioIds=[s.questionId];state.points=70;
   localStorage.setItem('teacher-tasks:journal:v1',JSON.stringify(state));
  });
  await p.goto(base+'daily-tasks/');await p.locator('[data-tab="daily"]').click();
  assert.equal(await p.locator('.ttm-task').count(),3);assert.equal(await p.locator('.ttm-level-dialog').count(),0);
  assert.doesNotMatch(await p.locator('.ttm-list').textContent(),/情境/);
  const before=await p.evaluate(()=>window.teacherTaskJournal.getState());
  assert.equal(await p.locator('.ttm-related-links, .ttm-demo-label').count(),0);
  await p.goto(base+'scenario-practice/');
  await p.locator('.sp-card').first().waitFor();
  const qid=await p.evaluate(()=>{const s=window.scenarioPractice.getState();return s.sessions.find(t=>t.id===s.currentId).scenario.questionId;});
  await open(p,qid);assert.equal(await p.locator('.ttm-s-text').inputValue(),'從舊每日任務保留的草稿');
  await p.locator('.ttm-s-text').fill('新頁面修改後的草稿');await close(p);
  const other=await p.locator('.sp-open:not([data-open-question="'+qid+'"])').first().getAttribute('data-open-question');
  await open(p,other);await reveal(p);await p.locator('.ttm-s-text').fill('另一題的草稿');await close(p);
  await p.reload();await open(p,qid);assert.equal(await p.locator('.ttm-s-text').inputValue(),'新頁面修改後的草稿');
  await finish(p);await close(p);await open(p,other);assert.equal(await p.locator('.ttm-s-text').inputValue(),'另一題的草稿');await finish(p);await close(p);
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('teacher-tasks:journal:v1')).novice.scenario);
  const after=await p.evaluate(()=>JSON.parse(localStorage.getItem('teacher-tasks:journal:v1')));
  assert.equal(after.points,before.points);assert.equal(after.completedDaily.length,before.completedDaily.length);assert.deepEqual(after.daily.map(t=>({...t,legacyClaim:t.legacyClaim===true})),before.daily.map(t=>({...t,legacyClaim:t.legacyClaim===true})));
  for(let i=0;i<3;i++){await p.locator('.sp-card:has(.sp-status.not-started) .sp-open').first().click();await p.locator('.ttm-scenario-drawer.is-visible').waitFor();await finish(p);await close(p);}
  assert.equal(await p.locator('.sp-card').count(),25);assert.match(await p.locator('.sp-progress').textContent(),/已完成 5/);
  await p.reload();assert.equal(await p.locator('.sp-card:has(.sp-status.completed)').count(),5);
  await p.goto(base+'achievements/?category=practice');assert.match(await p.locator('.ab-context').textContent(),/情境任務累積 5/);assert.match(await p.locator('.ab-context').textContent(),/每日小步累積 0/);
  await p.locator('[data-badge="scenario:10"]').click();await p.locator('[data-action="navigate-task"]').click();await p.waitForURL('**/scenario-practice/');
  await p.locator('.sp-card').first().waitFor();assert.equal(await p.locator('.sp-card').count(),25);
  await p.close();assert.deepEqual(errors,[]);
  console.log(JSON.stringify({checks:['shared catalog of 25 selectable topics without grade selection','three interaction types at 1280/390/320px','central modal and no horizontal overflow','status filters, keyword search and empty state','multiple drafts survive switching and reload','completed review does not reroll or count twice','legacy draft migrates','daily page keeps three non-scenario cards','practice completion leaves daily rewards/counts unchanged','achievement scenario counts and navigation'],pageErrors:errors},null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
