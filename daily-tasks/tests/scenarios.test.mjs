import test from 'node:test';
import assert from 'node:assert/strict';
import { SCHOOL_LEVELS, SCENARIO_QUESTIONS, scenarioNode } from '../daily-scenarios-data.js';
import { availableScenarios, createScenario, restoreScenario, scenarioComplete, updateScenario } from '../daily-scenarios-state.js';
function reveal(session) { while (session.revealed < scenarioNode(session).lines.length) assert.equal(updateScenario(session,{type:'reveal'}),true); }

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


test('changing mode does not bypass question identity; new bank IDs automatically become eligible', () => {
  const primaryIds=SCENARIO_QUESTIONS.filter(q=>q.level==='primary').map(q=>q.id);
  for(const random of [()=>0,()=>0.5,()=>0.99])assert.equal(createScenario('primary',random,primaryIds),null);
  const addition={...SCENARIO_QUESTIONS[0],id:'primary-new-topic-v1'};
  const expanded=[...SCENARIO_QUESTIONS,addition];
  assert.deepEqual(availableScenarios('primary',primaryIds,expanded).map(q=>q.id),[addition.id]);
  assert.equal(createScenario('primary',()=>0.5,primaryIds,expanded).questionId,addition.id);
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

test('malformed progress cannot skip branch steps or restore unsupported questions', () => {
  const session=createScenario('special',()=>0.99);
  session.confirmed=[false,true,true];session.step=2;session.choices=[null,0,0];session.answer={invalid:true};
  const restored=restoreScenario(session);
  assert.equal(restored.step,0);assert.deepEqual(restored.confirmed,[false,false,false]);assert.equal(restored.answer,'');
  assert.equal(restoreScenario({...session,questionId:'missing'}),null);
  assert.equal(restoreScenario({...session,level:'primary'}),null);
});
