import test from 'node:test';
import assert from 'node:assert/strict';
import {AchievementEngine,loginDayAt,historyFromTasks} from '../achievements-engine.js';
import {BADGES,FEATURES,destinationForBadge} from '../achievements-data.js';
import {TaskEngine} from '../../daily-tasks/daily-tasks-engine.js';
const time=Date.parse('2026-11-26T08:00:00Z');
const make=options=>new AchievementEngine({now:()=>time,...options});
const mood=(i,extra={})=>({id:`mood-${i}`,type:'mood.saved',entityId:`entry-${i}`,occurredAt:time-i*1000,...extra});

test('deployed scenario completion records count each question once while preserving daily task totals',()=>{
  const engine=make();
  engine.recordDailyCompletion({scope:'daily',taskId:'scenario-day-1',kind:'scenario',questionId:'question-1',completedAt:time-1000});
  engine.recordDailyCompletion({scope:'daily',taskId:'scenario-day-2',kind:'scenario',questionId:'question-1',completedAt:time});
  engine.recordDailyCompletion({scope:'daily',taskId:'scenario-day-2',kind:'scenario',questionId:'question-1',completedAt:time});
  assert.equal(engine.state.records.daily.length,2);
  assert.equal(engine.state.records.scenario.length,1);
  assert.ok(engine.state.unlocks['scenario:first']);
  const restored=make({state:engine.getState()});
  restored.importHistory({dailyCompletions:[{scope:'daily',taskId:'scenario-day-1',kind:'scenario',questionId:'question-1',completedAt:time-1000}]});
  assert.equal(restored.state.records.scenario.length,1);
});

test('unlock condition destinations distinguish daily, novice, scenario and mood operations',()=>{
  assert.deepEqual(destinationForBadge('daily:5'),{badgeId:'daily:5',feature:'daily',module:'teacher-tasks',view:'daily',title:'每日小步'});
  assert.equal(destinationForBadge('novice:first').view,'newbie');
  assert.equal(destinationForBadge('scenario:3').module,'scenario');
  assert.equal(destinationForBadge('scenario:3').view,'list');
  assert.equal(destinationForBadge('mood:15').view,'create');
  assert.equal(destinationForBadge('unknown'),null);
});

test('login uses Taipei midnight, requires verified login and counts nonconsecutive dates once',()=>{
  assert.equal(loginDayAt(Date.parse('2026-11-25T15:59:59.999Z')),'2026-11-25');
  assert.equal(loginDayAt(Date.parse('2026-11-25T16:00:00Z')),'2026-11-26');
  const engine=make();assert.equal(engine.state.records.login.length,0);
  assert.equal(engine.recordLogin({}).accepted,false);
  engine.recordLogin({verified:true,occurredAt:'2026-11-25T15:59:59Z'});
  engine.recordLogin({verified:true,occurredAt:'2026-11-25T16:00:00Z'});
  assert.equal(engine.recordLogin({verified:true,occurredAt:'2026-11-25T17:00:00Z'}).accepted,false);
  engine.recordLogin({verified:true,occurredAt:'2026-11-21T12:00:00Z'});
  assert.equal(engine.state.records.login.length,3);
});

test('new record identity, event identity and edit flags prevent double credit',()=>{
  const engine=make();engine.recordActivity(mood(1));
  assert.equal(engine.recordActivity(mood(1)).accepted,false);
  engine.recordActivity(mood(2,{entityId:'entry-1'}));
  assert.equal(engine.recordActivity(mood(3,{isNew:false})).accepted,false);
  assert.equal(engine.recordActivity(mood(4,{entityId:undefined})).accepted,false);
  assert.equal(engine.recordActivity(mood(5,{occurredAt:'2027-01-01'})).accepted,false);
  assert.equal(engine.state.records.mood.length,1);
  assert.ok(engine.state.unlocks['mood:first']);
});

test('all seven milestone groups award separate permanent badges and one raffle ticket per badge',()=>{
  const enabledFeatures=['mood','events','ideas','cocreate','daily','login','scenario'];
  const engine=make({enabledFeatures});
  assert.deepEqual(Object.fromEntries(FEATURES.filter(f=>f.levels).map(f=>[f.id,f.levels])),{mood:[5,15,30,60],events:[3,10,20,30],login:[7,30,60,100],daily:[5,15,30,60],scenario:[3,10,20,30],ideas:[3,10,20,30],cocreate:[3,10,20,30]});
  const activities=[];
  for(const feature of ['mood','events','ideas','cocreate','scenario']) for(let i=0;i<60;i++) activities.push({id:`${feature}-${i}`,type:FEATURES.find(f=>f.id===feature).event,entityId:`${feature}-${i}`,occurredAt:time-(60-i)*1000});
  engine.importHistory({activities,logins:Array.from({length:100},(_,i)=>({verified:true,occurredAt:time-i*86400000})),dailyCompletions:Array.from({length:60},(_,i)=>({scope:'daily',taskId:`task-${i}`,completedAt:time-(60-i)*1000}))});
  assert.equal(BADGES.filter(b=>!b.first).length,28);
  assert.equal(Object.keys(engine.state.unlocks).length,35);
  assert.equal(Object.keys(engine.state.inventory).length,35);
  const state=engine.getState(), restored=make({state,enabledFeatures});
  restored.importHistory({activities});
  assert.deepEqual(restored.state.unlocks,state.unlocks);
  assert.equal(Object.keys(restored.state.inventory).length,35);
});

test('scenario badges count distinct completed cases and ignore retries, edits and opened cases',()=>{
  const engine=make();
  const first={id:'attempt-1',type:'scenario.completed',entityId:'case-1',occurredAt:time};
  assert.equal(engine.getVisibleBadges().filter(b=>b.feature==='scenario').length,5);
  assert.equal(engine.recordActivity(first).accepted,true);
  assert.ok(engine.state.unlocks['scenario:first']);
  assert.equal(engine.recordActivity(first).accepted,false);
  engine.recordActivity({...first,id:'attempt-2'});
  assert.equal(engine.state.records.scenario.length,1);
  assert.equal(engine.recordActivity({...first,id:'edit',action:'updated'}).accepted,false);
  assert.equal(engine.recordActivity({...first,id:'open',type:'scenario.opened'}).accepted,false);
  assert.equal(engine.recordActivity({...first,id:'unknown-case',entityId:undefined}).accepted,false);
  engine.recordActivity({...first,id:'attempt-3',entityId:'case-2'});
  engine.recordActivity({...first,id:'attempt-4',entityId:'case-3'});
  assert.ok(engine.state.unlocks['scenario:3']);
  assert.equal(engine.state.records.scenario.length,3);
  assert.equal(engine.state.records.daily.length,0);
  assert.equal(Object.keys(engine.state.inventory).length,2);
  const restored=make({state:engine.getState()});restored.importHistory({activities:[first]});
  assert.equal(restored.state.records.scenario.length,3);
  assert.equal(Object.keys(restored.state.inventory).length,2);
});

test('legacy scenario completion proves its first badge without inventing case IDs or daily completions',()=>{
  const tasks=new TaskEngine({now:()=>time,random:()=>0});
  tasks.recordActivity({id:'legacy-scenario',type:'scenario.completed'});
  const engine=make();engine.importHistory(historyFromTasks(tasks.snapshot()));
  assert.equal(engine.state.unlocks['scenario:first'].earnedAt,time);
  assert.equal(engine.state.records.scenario.length,0);
  assert.equal(engine.state.records.daily.length,0);
  assert.equal(engine.state.unlocks['scenario:3'],undefined);
});

test('saves made before scenario badges retain existing awards and start with empty scenario progress',()=>{
  const oldEngine=make({enabledFeatures:['mood']});oldEngine.recordActivity(mood(1));
  const oldSave=oldEngine.getState();delete oldSave.records.scenario;
  const restored=make({state:oldSave});
  assert.deepEqual(restored.state.unlocks,oldSave.unlocks);
  assert.deepEqual(restored.state.records.scenario,[]);
  assert.equal(restored.state.unlocks['scenario:first'],undefined);
});

test('history uses actual threshold completion dates and repeated imports are idempotent',()=>{
  const changes=[];const engine=make({onChange:change=>changes.push(change)});
  const activities=Array.from({length:15},(_,i)=>mood(i,{occurredAt:time-(15-i)*86400000})).reverse();
  engine.importHistory({activities});
  assert.equal(engine.state.unlocks['mood:5'].earnedAt,time-11*86400000);
  assert.equal(engine.state.unlocks['mood:15'].source,'history');
  engine.importHistory({activities});
  assert.equal(engine.state.records.mood.length,15);assert.deepEqual(changes.at(-1).earned,[]);
});

test('closed features are hidden and do not award until explicitly opened',()=>{
  const engine=make();engine.recordActivity({id:'idea-1',entityId:'idea-1',type:'lessonidea.saved',occurredAt:time});
  assert.equal(engine.getVisibleBadges().some(b=>b.feature==='ideas'),false);
  assert.equal(engine.state.unlocks['ideas:first'],undefined);
  engine.setEnabledFeatures(['ideas']);
  assert.ok(engine.state.unlocks['ideas:first']);
  assert.equal(engine.getVisibleBadges().length,5);
  engine.setEnabledFeatures([]);assert.equal(engine.getVisibleBadges().length,0);
  assert.ok(engine.state.inventory['ticket:achievement:ideas:first']);
});

test('library views and replies are not achievements; co-creation counts only new published ideas',()=>{
  const engine=make({enabledFeatures:['cocreate']});
  assert.equal(engine.recordActivity({id:'law',type:'library.opened'}).accepted,false);
  assert.equal(engine.recordActivity({id:'reply',entityId:'reply',type:'cocreation.replied'}).accepted,false);
  assert.equal(engine.recordActivity({id:'reply2',entityId:'reply2',type:'cocreation.published',action:'reply'}).accepted,false);
  engine.recordActivity({id:'post',entityId:'post',type:'cocreation.published',occurredAt:time});
  assert.equal(engine.state.records.cocreate.length,1);
});

test('a task completion and later reward notification share a single completion identity',()=>{
  const engine=make();const record={scope:'daily',taskId:'one',completedAt:time};
  engine.recordDailyCompletion(record);engine.recordDailyCompletion({...record,id:'daily:one',claimedAt:time+10});
  engine.recordDailyCompletion({scope:'novice',taskId:'weather',completedAt:time});
  assert.equal(engine.state.records.daily.length,1);assert.ok(engine.state.unlocks['daily:first']);
});

test('legacy novice history proves a first action without inventing a new record count',()=>{
  const history=historyFromTasks({version:1,novice:{weather:{completedAt:time}},rewards:[{scope:'daily',taskId:'known',completedAt:new Date(time).toISOString()}],daily:[]});
  const engine=make();engine.importHistory(history);
  assert.ok(engine.state.unlocks['mood:first']);assert.equal(engine.state.records.mood.length,0);
  assert.equal(engine.state.records.daily.length,1);
});

test('invalid saved counters cannot award badges and exported state cannot mutate the engine',()=>{
  const engine=make({state:{version:1,records:{mood:[{id:'bad',at:'invalid'}]},unlocks:{'mood:60':{earnedAt:time}},inventory:{fake:{}}}});
  assert.deepEqual(engine.state.unlocks,{});assert.deepEqual(engine.state.inventory,{});
  const exported=engine.getState();exported.records.mood.push({id:'fake',at:time});assert.equal(engine.state.records.mood.length,0);
});

test('states from separate tabs merge facts rather than replacing progress',()=>{
  const first=make(),second=make();first.recordActivity(mood(1));second.recordActivity(mood(2));
  first.mergeState(second.getState());second.mergeState(first.getState());
  assert.equal(first.state.records.mood.length,2);assert.equal(second.state.records.mood.length,2);
  assert.equal(Object.keys(second.state.inventory).length,1);
});

test('daily engine records completion immediately before claiming and retains it across 06:00',()=>{
  let now=Date.parse('2026-11-25T21:59:00Z');const notifications=[];
  const tasks=new TaskEngine({now:()=>now,random:()=>0,onComplete:detail=>notifications.push(detail)});
  tasks.recordActivity({id:'mood',type:'mood.saved',entityId:'mood',occurredAt:new Date(now).toISOString()});
  assert.equal(tasks.state.points,0);assert.equal(tasks.state.rewards.length,0);
  assert.equal(tasks.state.completedDaily.length,1);assert.equal(notifications.length,1);
  const badges=make({now:()=>now});badges.importHistory(historyFromTasks(tasks.snapshot()));
  assert.equal(badges.state.records.daily.length,1);
  now=Date.parse('2026-11-25T22:00:00Z');tasks.rollover();
  assert.equal(notifications.length,1);assert.equal(tasks.state.completedDaily.length,1);
  const loaded=new TaskEngine({state:tasks.snapshot(),now:()=>now,random:()=>0,onComplete:detail=>notifications.push(detail)});
  assert.equal(loaded.state.completedDaily.length,1);assert.equal(notifications.length,1);
});

test('two saved resources complete one assigned task, not two badges tasks',()=>{
  const tasks=new TaskEngine({now:()=>time,random:()=>0});tasks.state.daily[2].target=2;
  tasks.recordActivity({id:'resource-1',type:'resource.saved',entityId:'resource-1'});
  assert.equal(tasks.state.completedDaily.length,0);
  tasks.recordActivity({id:'resource-2',type:'resource.saved',entityId:'resource-2'});
  assert.equal(tasks.state.completedDaily.length,1);
});

test('daily lifetime completion ledger outlives the capped wallet reward history',()=>{
  let now=time-70*86400000;
  const tasks=new TaskEngine({now:()=>now,random:()=>0});
  // The current task project has three fixed cards per day. Accumulate 210
  // genuine completions over 70 days instead of expecting replacement cards.
  for(let day=0;day<70;day++) {
    if(day) {now+=86400000;tasks.rollover();}
    for(const [index,task] of [...tasks.state.daily].entries()) {
      const template=tasks.template(task);
      for(let j=0;j<task.target;j++)tasks.recordActivity({id:`loop-${day}-${index}-${j}`,type:template.activity,entityId:`loop-${day}-${index}-${j}`});
      assert.ok(tasks.claimDaily(task.id));
    }
  }
  assert.equal(tasks.state.rewards.length,200);assert.equal(tasks.state.completedDaily.length,210);
  const badges=make();badges.importHistory(historyFromTasks(tasks.snapshot()));
  assert.equal(badges.state.records.daily.length,210);
});
