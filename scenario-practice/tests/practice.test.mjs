import test from 'node:test';
import assert from 'node:assert/strict';
import { ScenarioPracticeEngine } from '../scenario-practice-engine.js';
import { TaskEngine, makeDemoState } from '../../daily-tasks/daily-tasks-engine.js';
import { SCENARIO_QUESTIONS, LEGACY_SCENARIO_IDS, scenarioNode } from '../../daily-tasks/daily-scenarios-data.js';
import { createScenario, updateScenario, scenarioComplete } from '../../daily-tasks/daily-scenarios-state.js';
import { AchievementEngine, historyFromScenarios, historyFromTasks } from '../../achievements/achievements-engine.js';
const time=Date.parse('2026-12-12T04:00:00Z');
function finish(engine,id) {
  const s=engine.getScenario(id);
  while(!scenarioComplete(s)) {
    while(s.revealed<scenarioNode(s).lines.length)engine.updateScenario(id,{type:'reveal'});
    engine.updateScenario(id,{type:s.mode==='text'?'answer':'choice',value:s.mode==='text'?'我會先聽你說說。':0});
    engine.updateScenario(id,{type:'confirm'});
    if(!scenarioComplete(s))engine.updateScenario(id,{type:'next'});
  }
}
function legacy(stage='partial') {
  const state=makeDemoState('daily',time);state.points=70;delete state.novice.scenario;
  for(const task of state.daily){task.current=0;task.completedAt=null;task.claimedAt=null;}
  const session=createScenario('primary',()=>0.5);
  while(session.revealed<scenarioNode(session).lines.length)updateScenario(session,{type:'reveal'});
  updateScenario(session,{type:'answer',value:'舊頁面尚未提交的回答'});
  if(stage!=='partial')updateScenario(session,{type:'confirm'});
  Object.assign(state.daily[2],{catalogId:'scenario-a',scenario:session,target:1,current:stage==='partial'?0:1,completedAt:stage==='partial'?null:time-1000,claimedAt:stage==='claimed'?time-500:null});
  if(stage==='claimed')state.rewards.push({id:`daily:${state.daily[2].id}`,scope:'daily',taskId:state.daily[2].id,kind:'scenario',amount:10,dayKey:state.dayKey,questionId:session.questionId,completedAt:new Date(time-1000).toISOString(),claimedAt:new Date(time-500).toISOString()});
  state.schoolLevel='primary';state.assignedScenarioIds=[session.questionId];
  return state;
}
test('all daily assignments exclude scenarios across grades, randomness and reset dates',()=>{
  for(const random of [()=>0,()=>0.5,()=>0.99]) {
    let now=time;const tasks=new TaskEngine({now:()=>now,random});
    for(let day=0;day<35;day++){
      assert.equal(tasks.state.daily.length,3);
      assert.deepEqual(tasks.state.daily.slice(0,2).map(t=>tasks.template(t).kind),['mood','achievement']);
      assert.ok(tasks.state.daily.every(t=>tasks.template(t).kind!=='scenario'));
      now+=86400000;tasks.rollover();
    }
  }
});
test('an unfinished daily scenario is archived and replaced with one ordinary daily card',()=>{
  const saved=legacy(),id=saved.daily[2].id,original=saved.daily[2].scenario;
  const tasks=new TaskEngine({state:saved,now:()=>time,random:()=>0.99});
  assert.equal(tasks.state.daily.length,3);assert.ok(tasks.state.daily.every(t=>tasks.template(t).kind!=='scenario'));
  assert.equal(tasks.state.points,70);assert.deepEqual(tasks.state.daily.slice(0,2).map(t=>t.id),saved.daily.slice(0,2).map(t=>t.id));
  assert.deepEqual(tasks.state.archivedScenarios.find(t=>t.id===id).scenario,original);
  const practice=new ScenarioPracticeEngine({legacy:tasks.snapshot(),now:()=>time});
  assert.deepEqual(practice.getScenario(practice.state.currentId),original);
  assert.ok(practice.state.assignedScenarioIds.includes(original.questionId));
});
test('ready or claimed legacy scenarios retain their occupied daily slot and cannot create a fourth reward',()=>{
  for(const stage of ['ready','claimed']) {
    const saved=legacy(stage);const tasks=new TaskEngine({state:saved,now:()=>time,random:()=>0.99});
    assert.equal(tasks.state.daily.length,3);assert.equal(tasks.state.daily[2].id,saved.daily[2].id);
    assert.ok(tasks.state.daily[2].legacyClaim);assert.ok(Number.isFinite(tasks.state.daily[2].claimedAt));
    // A ready legacy daily task is auto-claimed as one raffle ticket, not growth points.
    assert.equal(tasks.state.points,70);
    assert.equal(tasks.state.tickets.length,stage==='ready'?1:0);
    assert.equal(tasks.claimDaily(saved.daily[2].id),null);
    const reload=new TaskEngine({state:tasks.snapshot(),now:()=>time});
    assert.equal(reload.state.points,tasks.state.points);assert.equal(reload.state.archivedScenarios.length,1);
    const practice=new ScenarioPracticeEngine({legacy:reload.snapshot(),now:()=>time});
    assert.equal(practice.state.completed.length,1);
  }
});
test('migration before a day reset retains yesterday unfinished answers',()=>{
  const saved=legacy();const tasks=new TaskEngine({state:saved,now:()=>time+86400000});
  assert.equal(tasks.state.archivedScenarios.length,1);assert.equal(tasks.state.daily.length,3);
  const practice=new ScenarioPracticeEngine({legacy:tasks.snapshot(),now:()=>time+86400000});
  assert.equal(practice.getScenario(practice.state.currentId).answer,'舊頁面尚未提交的回答');
});
test('one shared catalog lets users select every question in their own order',()=>{
  const engine=new ScenarioPracticeEngine({now:()=>time,random:()=>0.99});
  for(const question of [...SCENARIO_QUESTIONS].reverse()) {
    const id=engine.openQuestion(question.id);assert.ok(id);
    assert.equal(engine.getScenario(id).questionId,question.id);finish(engine,id);
    assert.equal(engine.questionStatus(question.id),'completed');
  }
  assert.equal(engine.state.completed.length,25);assert.equal(engine.state.assignedScenarioIds.length,25);
  assert.equal(engine.openQuestion('missing-question'),null);
});

test('switching topics preserves multiple drafts and cannot reroll an existing interaction type',()=>{
  const engine=new ScenarioPracticeEngine({now:()=>time,random:()=>0.5});
  const [first,second]=SCENARIO_QUESTIONS;
  assert.equal(engine.questionStatus(first.id),'not-started');
  const id=engine.openQuestion(first.id),s=engine.getScenario(id);assert.equal(s.mode,'text');
  while(s.revealed<scenarioNode(s).lines.length)engine.updateScenario(id,{type:'reveal'});
  engine.updateScenario(id,{type:'answer',value:'第一題草稿'});
  const next=engine.openQuestion(second.id);assert.notEqual(next,id);
  engine.random=()=>0.99;assert.equal(engine.openQuestion(first.id),id);assert.equal(engine.getScenario(id),s);
  assert.equal(s.answer,'第一題草稿');assert.equal(s.mode,'text');assert.equal(engine.questionStatus(first.id),'in-progress');
  assert.equal(engine.getScenario(next).questionId,second.id);assert.equal(engine.state.sessions.length,2);
});

test('all three random modes are available on the standalone page',()=>{
  for(const [random,mode] of [[0,'choice'],[0.5,'text'],[0.99,'branch']]) {
    const engine=new ScenarioPracticeEngine({now:()=>time,random:()=>random});
    assert.equal(engine.getScenario(engine.openQuestion(SCENARIO_QUESTIONS[0].id)).mode,mode);
  }
});
test('draft, dialogue, path and selection history survive reload without a reset clock',()=>{
  const engine=new ScenarioPracticeEngine({now:()=>time,random:()=>0.5});const id=engine.openQuestion(SCENARIO_QUESTIONS[0].id);
  while(engine.getScenario(id).revealed<scenarioNode(engine.getScenario(id)).lines.length)engine.updateScenario(id,{type:'reveal'});
  engine.updateScenario(id,{type:'answer',value:'保存這句草稿'});const snapshot=engine.snapshot();
  const restored=new ScenarioPracticeEngine({state:snapshot,now:()=>time+10*86400000});
  assert.deepEqual(restored.snapshot(),snapshot);assert.equal(restored.openQuestion(SCENARIO_QUESTIONS[0].id),id);
});
test('reimporting legacy state never overwrites a draft edited on the new page',()=>{
  const old=legacy();const engine=new ScenarioPracticeEngine({legacy:old,now:()=>time});const id=engine.state.currentId;
  engine.updateScenario(id,{type:'answer',value:'新頁面修改後的回答'});engine.importLegacy(old);
  assert.equal(engine.getScenario(id).answer,'新頁面修改後的回答');assert.equal(engine.state.sessions.length,1);
  assert.equal(engine.state.assignedScenarioIds.length,1);
});
test('legacy history without case identifiers retires the original five cases conservatively',()=>{
  const old=legacy();delete old.scenarioHistoryVersion;delete old.assignedScenarioIds;
  const engine=new ScenarioPracticeEngine({legacy:old,now:()=>time});
  assert.ok(LEGACY_SCENARIO_IDS.every(id=>engine.state.assignedScenarioIds.includes(id)));
  assert.ok(engine.getScenario(engine.state.currentId));
});
test('final feedback creates one standalone completion and no daily completion or reward',()=>{
  const callbacks=[];const engine=new ScenarioPracticeEngine({now:()=>time,random:()=>0.99,onComplete:c=>callbacks.push(c)});const id=engine.openQuestion(SCENARIO_QUESTIONS[0].id);
  finish(engine,id);assert.equal(engine.updateScenario(id,{type:'confirm'}),false);assert.equal(callbacks.length,1);
  const tasks=new TaskEngine({now:()=>time,random:()=>0});const before=tasks.snapshot();
  tasks.recordActivity({id:`practice:${callbacks[0].questionId}`,entityId:callbacks[0].questionId,type:'scenario.completed'});
  assert.deepEqual(tasks.state.daily,before.daily);assert.equal(tasks.state.points,before.points);assert.equal(tasks.state.completedDaily.length,before.completedDaily.length);assert.ok(tasks.state.novice.scenario);
  const badges=new AchievementEngine({now:()=>time});badges.importHistory(historyFromScenarios(engine.snapshot()));badges.importHistory(historyFromScenarios(engine.snapshot()));badges.importHistory(historyFromTasks(tasks.snapshot()));
  assert.equal(badges.state.records.scenario.length,1);assert.equal(badges.state.records.daily.length,0);
});
test('old daily completion and standalone completion of the same case count once for scenario badges',()=>{
  const old=legacy('claimed');const tasks=new TaskEngine({state:old,now:()=>time});const practice=new ScenarioPracticeEngine({legacy:tasks.snapshot(),now:()=>time});
  const badges=new AchievementEngine({now:()=>time});badges.importHistory(historyFromTasks(tasks.snapshot()));badges.importHistory(historyFromScenarios(practice.snapshot()));
  assert.equal(badges.state.records.scenario.length,1);assert.equal(badges.state.records.daily.length,1);
});

test('reviewing completed topics reuses answers and cannot create another completion',()=>{
  const completed=[];const engine=new ScenarioPracticeEngine({now:()=>time,onComplete:row=>completed.push(row)});
  const q=SCENARIO_QUESTIONS[0].id,id=engine.openQuestion(q);finish(engine,id);
  assert.equal(engine.openQuestion(q),id);assert.equal(engine.updateScenario(id,{type:'confirm'}),false);
  assert.equal(completed.length,1);assert.equal(engine.state.sessions.length,1);assert.equal(engine.state.completed.length,1);
});

test('a legacy completion without saved answers remains counted once when explicitly selected',()=>{
  const completed=[];const q=SCENARIO_QUESTIONS[0].id;
  const engine=new ScenarioPracticeEngine({state:{version:1,completed:[{questionId:q,completedAt:time-1000}],assignedScenarioIds:[q]},now:()=>time,onComplete:row=>completed.push(row)});
  assert.equal(engine.questionStatus(q),'completed');finish(engine,engine.openQuestion(q));
  assert.equal(completed.length,0);assert.equal(engine.state.completed.length,1);assert.equal(engine.state.completed[0].completedAt,time-1000);
});
