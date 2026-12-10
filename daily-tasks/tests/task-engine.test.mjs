import test from 'node:test';
import assert from 'node:assert/strict';
import { TaskEngine, dayKeyAt, nextResetAt } from '../daily-tasks-engine.js';
import { NOVICE_TASKS } from '../daily-tasks-data.js';

const make = (initial = '2026-11-25T02:00:00.000Z', saved) => {
  let time = Date.parse(initial), sequence = 0;
  const rewards = [];
  const engine = new TaskEngine({ state: saved, now: () => time, random: () => 0, onReward: reward => rewards.push(reward) });
  return { engine, rewards, setTime: value => { time = Date.parse(value); }, send: (type, extras = {}) => engine.recordActivity({ id: `event-${++sequence}`, type, occurredAt: new Date(time).toISOString(), ...extras }) };
};

test('Taipei day changes at 06:00, independently of the host timezone', () => {
  assert.equal(dayKeyAt(Date.parse('2026-11-24T21:59:59.999Z')), '2026-11-24');
  assert.equal(dayKeyAt(Date.parse('2026-11-24T22:00:00.000Z')), '2026-11-25');
  assert.equal(nextResetAt(Date.parse('2026-11-25T02:00:00.000Z')), Date.parse('2026-11-25T22:00:00.000Z'));
});

test('first batch has exactly three unique kinds, including both once-a-day tasks', () => {
  const { engine } = make();
  const kinds = engine.state.daily.map(t => engine.template(t).kind);
  assert.deepEqual(kinds.slice(0,2), ['mood','achievement']);
  assert.equal(new Set(kinds).size, 3);
  assert.equal(engine.state.daily.every(t => t.current === 0), true);
});

test('one activity may advance a novice task and its active daily task, without duplicate credit', () => {
  const { engine, send } = make();
  send('mood.saved', { id: 'same-event' });
  assert.ok(engine.state.novice.weather);
  assert.equal(engine.state.daily[0].current, 1);
  assert.equal(send('mood.saved', { id: 'same-event' }).accepted, false);
  const instance = engine.state.daily[0];
  assert.ok(engine.claimDaily(instance.id));
  assert.equal(engine.claimDaily(instance.id), null);
  assert.equal(engine.state.points, 10);
  assert.equal(engine.claimNovice('weather').amount, 20);
  assert.equal(engine.claimNovice('weather'), null);
  assert.equal(engine.state.points, 30);
});

test('the same three cards stay all day and no fourth task appears after claiming', () => {
  const { engine, send } = make();
  const initialIds = engine.state.daily.map(t => t.id);
  for (const current of engine.state.daily) {
    const template = engine.template(current);
    for (let i = 0; i < current.target; i++) send(template.activity, { entityId: `${current.id}-${i}` });
    assert.ok(engine.claimDaily(current.id));
  }
  for (let i = 0; i < 100; i++) {
    send('mood.saved'); send('achievement.saved'); send('resource.saved');
    assert.equal(engine.claimDaily(initialIds[i % 3]), null);
  }
  assert.deepEqual(engine.state.daily.map(t => t.id), initialIds);
  assert.equal(engine.state.daily.every(t => Number.isFinite(t.claimedAt)), true);
  assert.equal(engine.state.points, 30);
  assert.equal(engine.state.completedDaily.length, 3);
});

test('assigned tasks ignore earlier actions and the same entity cannot fill multiple counts', () => {
  const { engine, send } = make();
  const inspiration = engine.state.daily[2];
  send('resource.saved', { occurredAt: '2026-11-25T01:59:59.000Z' });
  assert.equal(inspiration.current, 0);
  inspiration.target = 2;
  send('resource.saved', { entityId: 'same-resource' });
  send('resource.saved', { entityId: 'same-resource' });
  assert.equal(inspiration.current, 1);
  send('resource.saved', { entityId: 'another-resource' });
  assert.equal(inspiration.current, 2);
});

test('06:00 automatically credits ready rewards once, drops incomplete progress, and preserves novice history', () => {
  const { engine, send, setTime, rewards } = make('2026-11-24T21:59:00.000Z');
  send('mood.saved');
  const noviceDate = engine.state.novice.weather.completedAt;
  setTime('2026-11-24T22:00:00.000Z');
  assert.equal(engine.rollover(), true);
  assert.equal(engine.state.dayKey, '2026-11-25');
  assert.equal(engine.state.points, 10);
  assert.equal(rewards.length, 1);
  assert.equal(rewards[0].automatic, true);
  assert.equal(engine.state.daily.length, 3);
  assert.equal(engine.state.daily.every(t => t.current === 0), true);
  assert.equal(engine.state.novice.weather.completedAt, noviceDate);
  assert.equal(engine.rollover(), false);
  assert.equal(engine.state.points, 10);
});

test('free-order novice completion is permanent after a save and reload', () => {
  const { engine, send } = make();
  for (const task of [...NOVICE_TASKS].reverse()) { send(task.activity); engine.claimNovice(task.id); }
  assert.equal(engine.allNoviceClaimed(), true);
  const restored = make('2026-11-26T02:00:00.000Z', engine.snapshot()).engine;
  assert.equal(restored.allNoviceClaimed(), true);
  assert.equal(restored.claimNovice('arrival'), null);
  assert.equal(Object.keys(restored.state.novice).length, 6);
});

test('malformed saves and unsupported activities cannot introduce invalid tasks', () => {
  const { engine, send } = make('2026-11-25T02:00:00.000Z', { version: 1, dayKey: '2026-11-25', daily: [{ invalid: true }] });
  assert.equal(engine.state.daily.length, 3);
  assert.equal(send('unknown.action').accepted, false);
  assert.equal(engine.recordActivity({ id: 'future', type: 'mood.saved', occurredAt: '2027-01-01T00:00:00Z' }).accepted, false);
});

test('fixed daily cards, claimed markers and completion history survive reload, then reset at 06:00', () => {
  const { engine, send } = make('2026-11-24T21:59:00.000Z');
  for (const task of engine.state.daily) { send(engine.template(task).activity); engine.claimDaily(task.id); }
  const oldIds = engine.state.daily.map(t => t.id);
  const restored = make('2026-11-24T21:59:30.000Z', engine.snapshot());
  assert.deepEqual(restored.engine.state.daily.map(t => t.id), oldIds);
  assert.equal(restored.engine.state.daily.every(t => Number.isFinite(t.claimedAt)), true);
  assert.equal(restored.engine.state.completedDaily.length, 3);
  restored.setTime('2026-11-24T22:00:00.000Z');
  restored.engine.rollover();
  assert.equal(restored.engine.state.points, 30);
  assert.equal(restored.rewards.length, 0);
  assert.equal(restored.engine.state.daily.length, 3);
  assert.equal(restored.engine.state.daily.every(t => t.current === 0 && t.claimedAt === null), true);
  assert.ok(restored.engine.state.daily.every(t => !oldIds.includes(t.id)));
  assert.equal(restored.engine.state.completedDaily.length, 3);
});

test('upgrading a rotating save counts earlier claims toward the three-task daily limit', () => {
  const { engine, send } = make();
  send('mood.saved'); engine.claimDaily(engine.state.daily[0].id);
  const saved = engine.snapshot(), originalId = saved.daily[0].id;
  delete saved.dailyPolicy;
  saved.daily[0] = { ...saved.daily[0], id: saved.dayKey + ':4', catalogId: 'reflection-a', current: 0, completedAt: null, claimedAt: null };
  saved.sequence = 4;
  const upgraded = make('2026-11-25T02:01:00.000Z', saved);
  assert.equal(upgraded.engine.state.daily.length, 3);
  assert.equal(upgraded.engine.state.daily[0].id, originalId);
  assert.equal(upgraded.engine.state.daily[0].legacyClaim, true);
  assert.equal(upgraded.engine.state.daily.filter(t => Number.isFinite(t.claimedAt)).length, 1);
  assert.equal(upgraded.engine.state.points, 10);
  for (const task of upgraded.engine.state.daily.filter(t => !Number.isFinite(t.claimedAt))) {
    for (let i=0;i<task.target;i++) upgraded.send(upgraded.engine.template(task).activity, {id:'upgrade-'+task.id+'-'+i,entityId:task.id+'-'+i});
    upgraded.engine.claimDaily(task.id);
  }
  assert.equal(upgraded.engine.state.points, 30);
  assert.equal(upgraded.engine.state.daily.every(t => Number.isFinite(t.claimedAt)), true);
});

test('upgrading a day that already exceeded three preserves points and history without new tasks', () => {
  const { engine } = make();
  const saved = engine.snapshot(); delete saved.dailyPolicy;
  saved.points = 50;
  saved.rewards = Array.from({length:5},(_,i)=>({id:'daily:legacy-'+i,taskId:'legacy-'+i,scope:'daily',kind:'inspiration',amount:10,dayKey:saved.dayKey,completedAt:'2026-11-25T01:00:00Z',claimedAt:'2026-11-25T01:00:01Z'}));
  const upgraded = make('2026-11-25T02:01:00.000Z', saved).engine;
  assert.equal(upgraded.state.points, 50);
  assert.equal(upgraded.state.completedDaily.length, 5);
  assert.equal(upgraded.state.daily.length, 3);
  assert.equal(upgraded.state.daily.every(t=>Number.isFinite(t.claimedAt)), true);
  const reloaded = make('2026-11-25T02:02:00.000Z', upgraded.snapshot()).engine;
  assert.equal(reloaded.state.points, 50);
  assert.equal(reloaded.state.daily.every(t=>Number.isFinite(t.claimedAt)), true);
});

test('daily completion notifies badges once when earned, independently of claiming', () => {
  let sequence=0;const completions=[];
  const engine=new TaskEngine({now:()=>Date.parse('2026-11-25T02:00:00Z'),random:()=>0,onComplete:c=>completions.push(c)});
  engine.recordActivity({id:'badge-'+(++sequence),type:'mood.saved'});
  assert.equal(completions.length,1);
  engine.recordActivity({id:'badge-'+(++sequence),type:'mood.saved'});
  engine.claimDaily(engine.state.daily[0].id);
  engine.rollover();
  assert.equal(completions.length,1);
  assert.equal(engine.state.completedDaily.length,1);
});

test('upgrading preserves rewards earned on old rotating cards before the daily limit changed', () => {
  const {engine,send}=make();
  send('mood.saved');engine.claimDaily(engine.state.daily[0].id);
  const saved=engine.snapshot();delete saved.dailyPolicy;
  saved.daily[0]={...saved.daily[0],id:saved.dayKey+':4',catalogId:'reflection-a',current:0,completedAt:null,claimedAt:null};
  saved.daily[1].current=1;saved.daily[1].completedAt=Date.parse('2026-11-25T02:00:00Z');
  const upgraded=make('2026-11-25T02:01:00Z',saved).engine;
  assert.equal(upgraded.state.points,20);
  assert.equal(upgraded.state.daily.filter(t=>Number.isFinite(t.claimedAt)).length,2);
  assert.equal(upgraded.state.daily.length,3);
  assert.ok(upgraded.state.completedDaily.some(t=>t.kind==='achievement'));
});
