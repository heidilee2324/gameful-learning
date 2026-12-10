import test from 'node:test';
import assert from 'node:assert/strict';
import { TaskEngine, makeDemoState } from '../daily-tasks-engine.js';
import { SCHOOL_LEVELS, SCENARIO_QUESTIONS, LEGACY_SCENARIO_IDS, scenarioNode } from '../daily-scenarios-data.js';
import { availableScenarios, createScenario, restoreScenario, scenarioComplete, updateScenario } from '../daily-scenarios-state.js';
const at = Date.parse('2026-12-10T04:00:00Z');
function reveal(session) { while (session.revealed < scenarioNode(session).lines.length) assert.equal(updateScenario(session, { type: 'reveal' }), true); }
function answer(engine, task, choice = 0) {
  const session = engine.ensureScenario(task.id);
  while (session.revealed < scenarioNode(session).lines.length) engine.updateScenario(task.id, { type: 'reveal' });
  engine.updateScenario(task.id, { type: session.mode === 'text' ? 'answer' : 'choice', value: session.mode === 'text' ? '我先聽你說說。' : choice });
  engine.updateScenario(task.id, { type: 'confirm' });
}
function scenarioEngine(random = () => 0) {
  return new TaskEngine({ state: makeDemoState('daily', at), now: () => at, random });
}

test('all five categories have original, traceable pilot questions', () => {
  assert.equal(SCHOOL_LEVELS.length, 5);
  for (const level of SCHOOL_LEVELS) {
    const questions = SCENARIO_QUESTIONS.filter(q => q.level === level.id);
    assert.equal(questions.length,5);
    assert.ok(questions.every(q => q.provenance.type === 'original-practice' && q.provenance.review === 'pending-educator-review'));
  }
});

test('all 25 stable question IDs are unique; every question supports all six branch paths', () => {
  assert.equal(SCENARIO_QUESTIONS.length,25);
  assert.equal(new Set(SCENARIO_QUESTIONS.map(q=>q.id)).size,25);
  for(const question of SCENARIO_QUESTIONS) for(let first=0;first<3;first++) for(let second=0;second<2;second++) {
    const session=createScenario(question.level,()=>0.99,SCENARIO_QUESTIONS.filter(q=>q.id!==question.id).map(q=>q.id));
    assert.equal(session.questionId,question.id);
    for(const choice of [first,second,0]) {
      const node=scenarioNode(session);
      assert.ok(node.title&&node.background&&node.lines.length);
      assert.ok(node.lines.every(line=>typeof line.text==='string'&&line.text.length>0));
      assert.equal(node.feedback.length,node.choices.length);
      assert.ok(node.feedback.every(f=>f.reference&&f.reason&&f.caution));
      reveal(session);updateScenario(session,{type:'choice',value:choice});updateScenario(session,{type:'confirm'});
      if(session.step<2)updateScenario(session,{type:'next'});
    }
    assert.equal(scenarioComplete(session),true);
  }
});

test('every category assigns each question once, including skipped tasks, then falls back indefinitely', () => {
  for(const level of SCHOOL_LEVELS) {
    let time=at;
    let engine=new TaskEngine({state:makeDemoState('daily',time),now:()=>time,random:()=>0.99});
    engine.setSchoolLevel(level.id);
    const observed=new Set();
    for(let day=0;day<12;day++) {
      const task=engine.state.daily[2];
      if(day<5) {
        assert.equal(engine.template(task).kind,'scenario');
        assert.ok(!observed.has(task.scenario.questionId));observed.add(task.scenario.questionId);
        assert.ok(engine.state.assignedScenarioIds.includes(task.scenario.questionId));
      } else assert.notEqual(engine.template(task).kind,'scenario');
      assert.deepEqual(engine.state.daily.slice(0,2).map(t=>engine.template(t).kind),['mood','achievement']);
      assert.equal(engine.state.daily.length,3);
      const saved=engine.snapshot();
      engine=new TaskEngine({state:saved,now:()=>time,random:()=>0.99});
      if(day<5)assert.equal(engine.state.daily[2].scenario.questionId,task.scenario.questionId);
      time+=86400000;engine.rollover();
    }
    assert.equal(observed.size,5);assert.equal(engine.state.assignedScenarioIds.length,5);
  }
});

test('changing mode does not bypass question identity; new bank IDs automatically become eligible', () => {
  const primaryIds=SCENARIO_QUESTIONS.filter(q=>q.level==='primary').map(q=>q.id);
  for(const random of [()=>0,()=>0.5,()=>0.99])assert.equal(createScenario('primary',random,primaryIds),null);
  const addition={...SCENARIO_QUESTIONS[0],id:'primary-new-topic-v1'};
  const expanded=[...SCENARIO_QUESTIONS,addition];
  assert.deepEqual(availableScenarios('primary',primaryIds,expanded).map(q=>q.id),[addition.id]);
  assert.equal(createScenario('primary',()=>0.5,primaryIds,expanded).questionId,addition.id);
});

test('history survives category changes and does not block the currently assigned last question', () => {
  const engine=scenarioEngine(()=>0.99);engine.setSchoolLevel('primary');
  const task=engine.state.daily[2],first=task.scenario;
  engine.state.assignedScenarioIds=SCENARIO_QUESTIONS.filter(q=>q.level==='primary').map(q=>q.id);
  assert.equal(engine.hasUnassignedScenarios(),false);
  engine.setSchoolLevel('special');engine.setSchoolLevel('primary');
  assert.equal(engine.ensureScenario(task.id),first);
  assert.equal(engine.state.assignedScenarioIds.length,5);
  answer(engine,task);engine.updateScenario(task.id,{type:'next'});answer(engine,task);engine.updateScenario(task.id,{type:'next'});answer(engine,task);
  assert.equal(task.current,1);assert.ok(engine.claimDaily(task.id));
  assert.equal(engine.state.assignedScenarioIds.length,5);
});

test('an exhausted category replaces only an unassigned placeholder and never grants a fourth card', () => {
  const saved=makeDemoState('daily',at);
  saved.assignedScenarioIds=SCENARIO_QUESTIONS.filter(q=>q.level==='primary').map(q=>q.id);
  saved.points=25;
  const engine=new TaskEngine({state:saved,now:()=>at,random:()=>0.99});
  const before=engine.state.daily.map(t=>t.id);
  engine.setSchoolLevel('primary');
  assert.equal(engine.state.daily.length,3);assert.notEqual(engine.template(engine.state.daily[2]).kind,'scenario');
  assert.deepEqual(engine.state.daily.slice(0,2).map(t=>t.id),before.slice(0,2));
  assert.equal(engine.state.points,25);assert.equal(engine.state.assignedScenarioIds.length,5);
});

test('legacy saves retire the original five questions without altering active answers or rewards', () => {
  const old=scenarioEngine(()=>0);old.setSchoolLevel('primary');answer(old,old.state.daily[2]);
  const saved=old.snapshot();delete saved.assignedScenarioIds;delete saved.scenarioHistoryVersion;
  const session=structuredClone(saved.daily[2].scenario),points=saved.points;
  const restored=new TaskEngine({state:saved,now:()=>at,random:()=>0.99});
  assert.deepEqual(restored.state.daily[2].scenario,session);
  assert.ok(LEGACY_SCENARIO_IDS.every(id=>restored.state.assignedScenarioIds.includes(id)));
  assert.equal(restored.state.points,points);assert.equal(restored.state.daily.length,3);
  assert.equal(availableScenarios('primary',restored.state.assignedScenarioIds).length,4);
});

test('unbounded history retains retired IDs and is not truncated by many reward records', () => {
  const saved=makeDemoState('daily',at);
  saved.assignedScenarioIds=['retired-question',...Array.from({length:1200},(_,i)=>`old-${i}`),'retired-question',null,42];
  saved.rewards=Array.from({length:250},(_,i)=>({scope:'daily',kind:'scenario',questionId:`reward-question-${i}`}));
  const restored=new TaskEngine({state:saved,now:()=>at,random:()=>0});
  assert.ok(restored.state.assignedScenarioIds.includes('retired-question'));
  assert.ok(restored.state.assignedScenarioIds.includes('old-0'));
  assert.ok(restored.state.assignedScenarioIds.includes('old-1199'));
  assert.equal(new Set(restored.state.assignedScenarioIds).size,restored.state.assignedScenarioIds.length);
  assert.ok(restored.state.assignedScenarioIds.every(id=>typeof id==='string'));
});
test('new assignments randomly select all three modes and reject unsupported levels', () => {
  assert.equal(createScenario('unknown'), null);
  for (const [value, mode] of [[0,'choice'],[0.5,'text'],[0.99,'branch']]) assert.equal(createScenario('primary', () => value).mode, mode);
});
test('each category supports six branching paths, with no early completion', () => {
  for (const level of SCHOOL_LEVELS) for (let first = 0; first < 3; first++) for (let second = 0; second < 2; second++) {
    const session = createScenario(level.id, () => 0.99);
    for (const choice of [first, second, 0]) {
      assert.equal(updateScenario(session, {type:'confirm'}), false);
      reveal(session);
      assert.equal(updateScenario(session, {type:'choice',value:choice}), true);
      assert.equal(updateScenario(session, {type:'confirm'}), true);
      if (session.step < 2) {
        assert.equal(scenarioComplete(session), false);
        assert.equal(updateScenario(session, {type:'next'}), true);
      }
    }
    assert.equal(scenarioComplete(session), true);
    assert.equal(updateScenario(session, {type:'confirm'}), false);
    assert.equal(updateScenario(session, {type:'choice',value:1}), false);
    assert.deepEqual(restoreScenario(session), session);
  }
});
test('single choice and free text require manual reveal and explicit confirmation', () => {
  for (const level of SCHOOL_LEVELS) for (const random of [() => 0, () => 0.5]) {
    const session = createScenario(level.id, random);
    assert.equal(updateScenario(session,{type:'answer',value:'先聽你說。'}),false);
    reveal(session);
    if(session.mode==='text') {
      updateScenario(session,{type:'answer',value:'   '});
      assert.equal(updateScenario(session,{type:'confirm'}),false);
      updateScenario(session,{type:'answer',value:'  我先聽你說。  '});
    } else {
      assert.equal(updateScenario(session,{type:'choice',value:9}),false);
      updateScenario(session,{type:'choice',value:1});
    }
    assert.equal(scenarioComplete(session),false);
    assert.equal(updateScenario(session,{type:'confirm'}),true);
    assert.equal(scenarioComplete(session),true);
  }
});
test('saved state retains mode, grade, draft, revealed dialogue and branching path', () => {
  const engine=scenarioEngine(()=>0.5),task=engine.state.daily[2];
  engine.setSchoolLevel('primary');
  const session=engine.ensureScenario(task.id); reveal(session);
  engine.updateScenario(task.id,{type:'answer',value:'先聽你說說哪裡卡住。'});
  const reloaded=new TaskEngine({state:engine.snapshot(),now:()=>at,random:()=>0.99});
  assert.deepEqual(reloaded.ensureScenario(task.id),session);
  assert.equal(reloaded.state.schoolLevel,'primary');
  assert.equal(reloaded.state.daily.length,3);
});
test('changing category keeps assigned question; next day uses the new category', () => {
  let time=at;
  const engine=new TaskEngine({state:makeDemoState('daily',at),now:()=>time,random:()=>0.99});
  engine.setSchoolLevel('primary');
  const task=engine.state.daily[2];answer(engine,task,1);
  const current=structuredClone(task.scenario);
  engine.setSchoolLevel('kindergarten');
  assert.deepEqual(task.scenario,current);
  time=Date.parse('2026-12-10T22:00:00Z');
  engine.rollover();
  assert.equal(engine.state.daily.length,3);
  assert.equal(engine.state.daily[2].scenario.level,'kindergarten');
  assert.equal(engine.state.daily[2].scenario.step,0);
  assert.equal(engine.state.daily[2].current,0);
});
test('completion credits daily and novice once, claims once, and keeps exactly three cards', () => {
  const notifications=[];
  const engine=new TaskEngine({state:makeDemoState('daily',at),now:()=>at,random:()=>0.99,onComplete:item=>notifications.push(item)});
  delete engine.state.novice.scenario;
  engine.setSchoolLevel('primary');
  const task=engine.state.daily[2], ids=engine.state.daily.map(t=>t.id);
  for(let i=0;i<3;i++) {
    answer(engine,task);
    assert.equal(task.current,i===2?1:0);
    if(i<2) engine.updateScenario(task.id,{type:'next'});
  }
  assert.ok(engine.state.novice.scenario);
  assert.equal(notifications.filter(item=>item.kind==='scenario').length,1);
  const before=engine.state.points;
  assert.ok(engine.claimDaily(task.id));
  assert.equal(engine.claimDaily(task.id),null);
  assert.equal(engine.updateScenario(task.id,{type:'confirm'}),false);
  assert.equal(engine.state.points,before+10);
  assert.deepEqual(engine.state.daily.map(t=>t.id),ids);
});
test('an external event cannot finish an unanswered assigned scenario', () => {
  const engine=scenarioEngine();engine.setSchoolLevel('primary');
  const task=engine.state.daily[2];
  engine.recordActivity({id:'external',type:'scenario.completed',entityId:task.id});
  assert.equal(task.current,0);
  assert.equal(engine.claimDaily(task.id),null);
});
test('old saves upgrade without changing cards or losing rewards', () => {
  const original=new TaskEngine({now:()=>at,random:()=>0});
  const saved=original.snapshot();delete saved.schoolLevel;
  saved.points=70;
  const restored=new TaskEngine({state:saved,now:()=>at,random:()=>0.99});
  assert.deepEqual(restored.state.daily,saved.daily.map(task=>({...task,legacyClaim:false})));
  assert.equal(restored.state.points,70);
  assert.equal(restored.state.schoolLevel,null);
});
test('malformed progress cannot skip branch steps or restore unsupported questions', () => {
  const session=createScenario('special',()=>0.99);
  session.confirmed=[false,true,true];session.step=2;session.choices=[null,0,0];session.answer={invalid:true};
  const restored=restoreScenario(session);
  assert.equal(restored.step,0);assert.deepEqual(restored.confirmed,[false,false,false]);assert.equal(restored.answer,'');
  assert.equal(restoreScenario({...session,questionId:'missing'}),null);
  assert.equal(restoreScenario({...session,level:'primary'}),null);
});
