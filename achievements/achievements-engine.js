import { BADGES, BADGE_BY_ID, FEATURES, FEATURE_BY_ID, DEFAULT_FEATURES, rewardFor } from './achievements-data.js';

export const STORAGE_KEY = 'teacher-badges:collection:v1';
export const loginDayAt = timestamp => new Date(timestamp + 8*3600000).toISOString().slice(0,10);
const clone = value => structuredClone(value);
const validId = value => typeof value === 'string' && value.trim().length > 0 && value.length <= 300;

export class AchievementEngine {
  constructor({state, enabledFeatures=DEFAULT_FEATURES, now=()=>Date.now(), save=()=>{}, onChange=()=>{}}={}) {
    this.now=now; this.save=save; this.onChange=onChange;
    this.enabled=new Set(enabledFeatures.filter(id=>FEATURE_BY_ID[id]));
    this.state={version:1,records:Object.fromEntries(FEATURES.map(f=>[f.id,[]])),proofs:{},unlocks:{},inventory:{},seen:[]};
    if(state?.version===1) {
      for(const feature of FEATURES) {
        const rows=Array.isArray(state.records?.[feature.id]) ? state.records[feature.id] : [];
        for(const row of rows) this.addFact(feature.id,row?.id,row?.at);
        const proof=this.timestamp(state.proofs?.[feature.id]);
        if(proof) this.state.proofs[feature.id]=proof;
      }
      this.state.seen=Array.isArray(state.seen) ? [...new Set(state.seen.filter(validId))] : [];
      // Reconstruct awards from validated facts, rather than trusting edited saved counters.
      for(const badge of BADGES) {
        const saved=state.unlocks?.[badge.id];
        const at=this.timestamp(saved?.earnedAt);
        if(at && this.count(badge)>=badge.target) this.grant(badge,at,saved.source==='history'?'history':'activity');
      }
    }
    this.evaluate('history');
  }
  timestamp(value) {
    if(value==null) return null;
    const at=typeof value==='number' ? value : Date.parse(value);
    return Number.isFinite(at) && at>0 && at<=this.now()+60000 ? at : null;
  }
  addFact(feature,id,at) {
    const time=this.timestamp(at);
    if(!FEATURE_BY_ID[feature] || !validId(id) || !time) return false;
    const records=this.state.records[feature];
    if(records.some(r=>r.id===id)) return false;
    // Login facts use a Taipei calendar date as ID, even when loaded from storage.
    if(feature==='login' && id!==loginDayAt(time)) return false;
    records.push({id,at:time});
    return true;
  }
  count(badge) {
    const count=this.state.records[badge.feature].length;
    return badge.first ? Math.min(1,count || (this.state.proofs[badge.feature]?1:0)) : count;
  }
  grant(badge,earnedAt,source) {
    this.state.unlocks[badge.id]={earnedAt,source};
    const reward=rewardFor(badge);
    this.state.inventory[reward.id]={...reward,unlockedAt:earnedAt};
  }
  evaluate(source='activity') {
    const earned=[];
    for(const badge of BADGES) {
      if(!this.enabled.has(badge.feature) || this.state.unlocks[badge.id] || this.count(badge)<badge.target) continue;
      const dates=this.state.records[badge.feature].map(r=>r.at).sort((a,b)=>a-b);
      const earnedAt=badge.first ? Math.min(dates[0] || Infinity,this.state.proofs[badge.feature] || Infinity) : dates[badge.target-1];
      this.grant(badge,earnedAt,source); earned.push(badge.id);
    }
    return earned;
  }
  commit(source='activity') {
    const earned=this.evaluate(source);
    const snapshot=this.getState(); this.save(snapshot); this.onChange({state:snapshot,earned,source});
    return {accepted:true,earned};
  }
  recordActivity(event, {commit=true}={}) {
    const feature=FEATURES.find(f=>f.event===event?.type);
    if(!feature || !validId(event?.id)) return {accepted:false,reason:'invalid-event'};
    if(event.isNew===false || event.action==='updated' || event.action==='reply') return {accepted:false,reason:'not-new'};
    if(this.state.seen.includes(event.id)) return {accepted:false,reason:'duplicate-event'};
    const at=this.timestamp(event.occurredAt ?? this.now());
    if(!at) return {accepted:false,reason:'invalid-time'};
    // Cumulative content and scenario metrics require stable entity IDs to avoid
    // counting edits or repeated attempts at the same scenario as new progress.
    if(feature.unique && !validId(event.entityId)) return {accepted:false,reason:'missing-entity-id'};
    const added=this.addFact(feature.id,event.entityId || event.id,at);
    this.state.seen.push(event.id);
    if(commit) return {...this.commit(),changed:added};
    return {accepted:true,changed:added};
  }
  recordLogin({occurredAt=this.now(),verified=false}={}, {commit=true}={}) {
    const at=this.timestamp(occurredAt);
    if(!verified || !at) return {accepted:false,reason:'unverified-login'};
    const added=this.addFact('login',loginDayAt(at),at);
    if(!added) return {accepted:false,reason:'already-counted-day'};
    return commit ? this.commit() : {accepted:true};
  }
  recordDailyCompletion(detail,{commit=true}={}) {
    if(detail?.scope!=='daily') return {accepted:false,reason:'not-daily'};
    const id=validId(detail.taskId) ? `daily:${detail.taskId}` : detail.id;
    const added=this.addFact('daily',id,detail.completedAt);
    // The deployed scenario module stores the stable question ID in its
    // completion ledger. Count that case once, independently of task rewards.
    const scenarioAdded=detail.kind==='scenario' && validId(detail.questionId)
      ? this.addFact('scenario',detail.questionId,detail.completedAt) : false;
    if(!added && !scenarioAdded) return {accepted:false,reason:'invalid-or-duplicate-completion'};
    return commit ? this.commit() : {accepted:true};
  }
  importHistory({activities=[],logins=[],dailyCompletions=[],firstCompletions=[]}={}, {source='history'}={}) {
    for(const event of activities) this.recordActivity(event,{commit:false});
    for(const login of logins) this.recordLogin(login,{commit:false});
    for(const detail of dailyCompletions) this.recordDailyCompletion(detail,{commit:false});
    for(const proof of firstCompletions) {
      const at=this.timestamp(proof?.completedAt);
      if(FEATURE_BY_ID[proof?.feature] && at) this.state.proofs[proof.feature]=Math.min(this.state.proofs[proof.feature] || Infinity,at);
    }
    return this.commit(source);
  }
  setEnabledFeatures(ids) {
    this.enabled=new Set(ids.filter(id=>FEATURE_BY_ID[id]));
    return this.commit('history');
  }
  mergeState(state,{commit=true}={}) {
    if(state?.version!==1) return {accepted:false};
    for(const feature of FEATURES) {
      for(const row of Array.isArray(state.records?.[feature.id])?state.records[feature.id]:[]) this.addFact(feature.id,row?.id,row?.at);
      const at=this.timestamp(state.proofs?.[feature.id]);
      if(at) this.state.proofs[feature.id]=Math.min(at,this.state.proofs[feature.id] || Infinity);
    }
    this.state.seen=[...new Set([...this.state.seen,...(Array.isArray(state.seen)?state.seen.filter(validId):[])])];
    for(const badge of BADGES) {
      const saved=state.unlocks?.[badge.id], at=this.timestamp(saved?.earnedAt);
      if(at && !this.state.unlocks[badge.id] && this.count(badge)>=badge.target) this.grant(badge,at,saved.source==='history'?'history':'activity');
    }
    return commit ? this.commit('history') : {accepted:true};
  }
  getState() { return clone(this.state); }
  getVisibleBadges() { return BADGES.filter(b=>this.enabled.has(b.feature)).map(b=>({...b,count:this.count(b),earned:this.state.unlocks[b.id] || null,reward:rewardFor(b)})); }
}

// Only import verifiable records. Novice proofs unlock a first badge without inventing
// a cumulative content count whose record ID was never saved by the task module.
export function historyFromTasks(state) {
  if(state?.version!==1) return {};
  const dailyCompletions=[...(Array.isArray(state.completedDaily)?state.completedDaily:[]),...(Array.isArray(state.rewards)?state.rewards:[])].filter(r=>r?.scope==='daily');
  for(const task of Array.isArray(state.daily)?state.daily:[]) {
    if(Number.isFinite(task.current) && task.current>=task.target && Number.isFinite(task.completedAt)) dailyCompletions.push({scope:'daily',taskId:task.id,completedAt:task.completedAt});
  }
  const firstCompletions=[];
  for(const [key,feature] of [['weather','mood'],['intention','intention'],['inspiration','resources'],['scenario','scenario']]) {
    const item=state.novice?.[key]; if(Number.isFinite(item?.completedAt)) firstCompletions.push({feature,completedAt:item.completedAt});
  }
  const novice=['arrival','weather','intention','scenario','adventure','inspiration'].map(id=>state.novice?.[id]?.completedAt);
  if(novice.every(at=>Number.isFinite(at))) firstCompletions.push({feature:'novice',completedAt:Math.max(...novice)});
  return {dailyCompletions,firstCompletions};
}

// Standalone practice contributes scenario facts, never daily completion facts.
export function historyFromScenarios(state) {
  if(state?.version!==1) return {};
  return {activities:(Array.isArray(state.completed)?state.completed:[]).filter(row=>validId(row?.questionId)).map(row=>({id:`scenario-practice:${row.questionId}`,entityId:row.questionId,type:'scenario.completed',occurredAt:row.completedAt}))};
}
