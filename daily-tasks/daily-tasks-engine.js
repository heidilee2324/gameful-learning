import { NOVICE_TASKS, DAILY_ONCE, DAILY_POOL, LEGACY_SCENARIO_TASKS, RAFFLE_ODDS, RAFFLE_PRIZES } from './daily-tasks-data.js';
import { isSchoolLevel, LEGACY_SCENARIO_IDS } from './daily-scenarios-data.js';
import { restoreScenario, scenarioComplete } from './daily-scenarios-state.js';

export const STORAGE_KEY = 'teacher-tasks:journal:v1';
export const REWARDS = Object.freeze({ novice: 20, daily: 10 });
export const dayKeyAt = (timestamp = Date.now()) => new Date(timestamp + 2 * 3600000).toISOString().slice(0, 10);
export const nextResetAt = timestamp => Date.parse(dayKeyAt(timestamp) + 'T22:00:00.000Z');
const iso = timestamp => new Date(timestamp).toISOString();
const clone = value => JSON.parse(JSON.stringify(value));
const CATALOG = [...DAILY_ONCE, ...DAILY_POOL, ...LEGACY_SCENARIO_TASKS];
const ACTIVITY_TYPES = new Set([...CATALOG, ...NOVICE_TASKS].map(t => t.activity));

export class TaskEngine {
  constructor({ state, now = () => Date.now(), random = Math.random, save = () => {}, onReward = () => {}, onComplete = () => {}, rewards = REWARDS } = {}) {
    this.now = now;
    this.random = random;
    this.save = save;
    this.onReward = onReward;
    this.onComplete = onComplete;
    this.rewards = { ...REWARDS, ...rewards };
    this.state = this.restore(state);
    this.syncCompletedDaily(false);
    this.rollover();
    this.persist();
  }

  restore(input) {
    const fresh = { version: 1, dayKey: '', daily: [], novice: {}, seenEvents: [], recentKinds: [], recentVariants: [], points: 0, tickets: [], ticketGrants: [], prizeInventory: [], ticketDraws: [], sequence: 0, rewards: [], completedDaily: [], schoolLevel: null, scenarioHistoryVersion: 1, assignedScenarioIds: [], archivedScenarios: [] };
    if (!input || input.version !== 1 || !/^\d{4}-\d{2}-\d{2}$/.test(input.dayKey || '')) return fresh;
    try {
      const s = clone(input);
      s.archivedScenarios = Array.isArray(s.archivedScenarios) ? s.archivedScenarios.filter(t => t && typeof t.id === 'string').map(t => ({...t,scenario:restoreScenario(t.scenario)})).filter(t => t.scenario) : [];
      s.schoolLevel = isSchoolLevel(s.schoolLevel) ? s.schoolLevel : null;
      // Keep stable IDs even when a question is temporarily removed from the bank.
      // Do not cap or reset this history at rollover, claim, or category change.
      const assigned = new Set(Array.isArray(s.assignedScenarioIds) ? s.assignedScenarioIds.filter(id => typeof id === 'string' && id.length > 0 && id.length <= 200) : []);
      // Older releases did not store past assignments. Retire their original five
      // questions conservatively, while preserving any currently active exercise.
      if (s.scenarioHistoryVersion !== 1) LEGACY_SCENARIO_IDS.forEach(id => assigned.add(id));
      s.scenarioHistoryVersion = 1;
      if (!Array.isArray(s.daily) || s.daily.length !== 3 || !s.daily.every(t => CATALOG.some(c => c.id === t.catalogId) && typeof t.id === 'string' && Number.isFinite(t.current) && Number.isFinite(t.target) && t.target > 0 && Number.isFinite(t.assignedAt))) return fresh;
      if (new Set(s.daily.map(t => t.id)).size !== 3) return fresh;
      s.daily.forEach(t => {
        t.current = Math.max(0, Math.min(t.current, t.target));
        t.entities = Array.isArray(t.entities) ? t.entities.slice(-20) : [];
        t.claimedAt = Number.isFinite(t.claimedAt) ? t.claimedAt : null;
        if (Number.isFinite(t.claimedAt)) { t.current = t.target; if (!Number.isFinite(t.completedAt)) t.completedAt = t.claimedAt; }
        t.legacyClaim = t.legacyClaim === true && Number.isFinite(t.claimedAt);
        if (this.template(t).kind === 'scenario') {
          t.scenario = restoreScenario(t.scenario);
          if (t.scenario) assigned.add(t.scenario.questionId);
          if (!scenarioComplete(t.scenario) && !Number.isFinite(t.claimedAt)) { t.current = 0; t.completedAt = null; }
        }
      });
      const activeKinds = s.daily.filter(t => !Number.isFinite(t.claimedAt)).map(t => this.template(t).kind);
      if (new Set(activeKinds).size !== activeKinds.length) return fresh;
      s.novice = s.novice && typeof s.novice === 'object' ? s.novice : {};
      for (const key of Object.keys(s.novice)) {
        const item = s.novice[key];
        if (!NOVICE_TASKS.some(t => t.id === key) || !item || !Number.isFinite(item.completedAt)) delete s.novice[key];
        else if (!Number.isFinite(item.claimedAt)) delete item.claimedAt;
      }
      s.seenEvents = Array.isArray(s.seenEvents) ? s.seenEvents.filter(x => typeof x === 'string').slice(-1000) : [];
      s.recentKinds = Array.isArray(s.recentKinds) ? s.recentKinds.slice(-2) : [];
      s.recentVariants = Array.isArray(s.recentVariants) ? s.recentVariants.slice(-12) : [];
      s.rewards = Array.isArray(s.rewards) ? s.rewards.slice(-200) : [];
      s.tickets = Array.isArray(s.tickets) ? s.tickets.filter(t => t && typeof t.id === 'string' && ['daily','achievement'].includes(t.source) && Number.isFinite(Date.parse(t.issuedAt))).slice(-500) : [];
      s.ticketGrants = Array.isArray(s.ticketGrants) ? s.ticketGrants.filter(t => t && typeof t.id === 'string' && ['daily','achievement'].includes(t.source) && Number.isFinite(Date.parse(t.issuedAt))).slice(-500) : [];
      s.prizeInventory = Array.isArray(s.prizeInventory) ? s.prizeInventory.filter(p => p && RAFFLE_PRIZES.some(item => item.id === p.itemId) && typeof p.id === 'string').slice(-500) : [];
      s.ticketDraws = Array.isArray(s.ticketDraws) ? s.ticketDraws.filter(d => d && typeof d.id === 'string' && ['daily','achievement'].includes(d.source) && RAFFLE_PRIZES.some(item => item.id === d.itemId)).slice(-500) : [];
      s.completedDaily = Array.isArray(s.completedDaily) ? s.completedDaily.filter(r => r?.scope === 'daily' && typeof r.taskId === 'string' && Number.isFinite(Date.parse(r.completedAt))) : [];
      for (const item of [...s.rewards, ...s.completedDaily]) if (item.kind === 'scenario' && typeof item.questionId === 'string' && item.questionId.length <= 200) assigned.add(item.questionId);
      s.archivedScenarios.forEach(t=>assigned.add(t.scenario.questionId));
      s.assignedScenarioIds = [...assigned];
      s.points = Number.isFinite(s.points) && s.points >= 0 ? s.points : 0;
      s.sequence = Number.isInteger(s.sequence) && s.sequence >= 0 ? s.sequence : 0;
      return s;
    } catch { return fresh; }
  }

  template(instance) { return CATALOG.find(t => t.id === instance.catalogId); }
  snapshot() { return clone(this.state); }
  allNoviceClaimed() { return NOVICE_TASKS.every(t => Number.isFinite(this.state.novice[t.id]?.claimedAt)); }
  persist() { this.save(this.snapshot()); }

  syncCompletedDaily(notify = true) {
    const existing = new Set(this.state.completedDaily.map(r => r.taskId));
    const candidates = [
      ...this.state.rewards.filter(r => r.scope === 'daily'),
      ...this.state.daily.filter(t => t.current >= t.target && Number.isFinite(t.completedAt)).map(t => ({ scope: 'daily', taskId: t.id, kind: this.template(t).kind, completedAt: iso(t.completedAt) }))
    ];
    for (const item of candidates) {
      if (existing.has(item.taskId)) continue;
      const completion = { id: `daily:${item.taskId}`, taskId: item.taskId, scope: 'daily', kind: item.kind, completedAt: item.completedAt };
      const questionId = item.questionId || this.state.daily.find(task => task.id === item.taskId)?.scenario?.questionId;
      if (item.kind === 'scenario' && questionId) completion.questionId = questionId;
      existing.add(item.taskId);
      this.state.completedDaily.push(completion);
      if (notify) { try { this.onComplete(clone(completion)); } catch { /* Host callbacks cannot undo a completion. */ } }
    }
  }

  instance(template, now = this.now()) {
    this.state.sequence += 1;
    const instance = { id: `${this.state.dayKey}:${this.state.sequence}`, catalogId: template.id, current: 0, target: template.target, assignedAt: now, completedAt: null, claimedAt: null, entities: [] };
    return instance;
  }

  archiveLegacyScenarios() {
    let changed=false;
    for(const task of this.state.daily) {
      if(this.template(task).kind!=='scenario' || !task.scenario || this.state.archivedScenarios.some(t=>t.id===task.id)) continue;
      this.state.archivedScenarios.push(clone(task)); changed=true;
    }
    return changed;
  }

  migrateSeparatedScenarios() {
    let changed=false;
    this.state.daily=this.state.daily.map(task=>{
      if(this.template(task).kind!=='scenario') return task;
      changed=true;
      if(task.current>=task.target) {
        if(!Number.isFinite(task.claimedAt)) {
          this.award('daily',task.id,'scenario',true,task.completedAt ?? this.now());
          task.claimedAt=this.now();
        }
        // Keep an earned slot occupied instead of granting a fourth task today.
        return {...task,catalogId:DAILY_POOL[0].id,legacyClaim:true};
      }
      return this.instance(this.chooseRepeat(this.state.daily));
    });
    return changed;
  }

  migrateFixedDaily() {
    if (this.state.dailyPolicy === 'fixed-three') return;
    const todayRewards = () => this.state.rewards.filter(r => r.scope === 'daily' && r.dayKey === this.state.dayKey && typeof r.taskId === 'string' && Number.isFinite(Date.parse(r.claimedAt)) && CATALOG.some(t => t.kind === r.kind));
    if (todayRewards().length) {
      // Older versions replaced claimed cards. Preserve already-earned rewards,
      // reconstruct their occupied slots, and never grant three extra tasks today.
      for (const task of this.state.daily) {
        if (task.current >= task.target && !Number.isFinite(task.claimedAt)) this.award('daily', task.id, this.template(task).kind, true, task.completedAt || this.now());
      }
      const rewards = [...new Map(todayRewards().map(r => [r.taskId, r])).values()].slice(0, 3);
      const claimed = rewards.map(reward => {
        const original = this.state.daily.find(t => t.id === reward.taskId);
        const template = CATALOG.find(t => t.kind === reward.kind);
        const completedAt = Number.isFinite(Date.parse(reward.completedAt)) ? Date.parse(reward.completedAt) : Date.parse(reward.claimedAt);
        return original
          ? { ...original, current: original.target, completedAt, claimedAt: Date.parse(reward.claimedAt) }
          : { id: reward.taskId, catalogId: template.id, current: 1, target: 1, assignedAt: completedAt, completedAt, claimedAt: Date.parse(reward.claimedAt), entities: [], legacyClaim: true };
      });
      const pending = this.state.daily.filter(t => t.current < t.target && !claimed.some(c => c.id === t.id)).slice(0, 3 - claimed.length);
      this.state.daily = [...claimed, ...pending];
      while (this.state.daily.length < 3) this.state.daily.push(this.instance(this.chooseRepeat(this.state.daily)));
    }
    this.state.dailyPolicy = 'fixed-three';
    this.persist();
  }

  chooseRepeat(active = [], excluded = '') {
    const kinds = new Set(active.map(t => this.template(t)?.kind));
    const eligible = DAILY_POOL;
    let candidates = eligible.filter(t => !kinds.has(t.kind) && t.kind !== excluded && !this.state.recentKinds.includes(t.kind));
    if (!candidates.length) candidates = eligible.filter(t => !kinds.has(t.kind) && t.kind !== excluded);
    const fresh = candidates.filter(t => !this.state.recentVariants.includes(t.id));
    if (fresh.length) candidates = fresh;
    const index = Math.max(0, Math.min(candidates.length - 1, Math.floor(this.random() * candidates.length)));
    return candidates[index];
  }

  rollover() {
    const now = this.now(), key = dayKeyAt(now);
    const archived=this.archiveLegacyScenarios();
    this.syncCompletedDaily();
    if (key === this.state.dayKey) {
      this.migrateFixedDaily();
      const migrated=this.migrateSeparatedScenarios();
      if(archived || migrated)this.persist();
      return migrated;
    }
    // A completed task never loses its reward just because the teacher left the page.
    for (const task of this.state.daily) if (task.current >= task.target && !Number.isFinite(task.claimedAt)) this.award('daily', task.id, this.template(task).kind, true, task.completedAt || now);
    this.state.dayKey = key;
    this.state.dailyPolicy = 'fixed-three';
    this.state.daily = DAILY_ONCE.map(t => this.instance(t, now));
    this.state.daily.push(this.instance(this.chooseRepeat(this.state.daily), now));
    this.persist();
    return true;
  }

  recordActivity(event) {
    this.rollover();
    if (!event || typeof event.id !== 'string' || !event.id.trim() || event.id.length > 200 || !ACTIVITY_TYPES.has(event.type)) return { accepted: false, reason: 'invalid-event' };
    if (this.state.seenEvents.includes(event.id)) return { accepted: false, reason: 'duplicate-event' };
    const at = event.occurredAt == null ? this.now() : Date.parse(event.occurredAt);
    if (!Number.isFinite(at) || at > this.now() + 60000) return { accepted: false, reason: 'invalid-time' };
    this.state.seenEvents.push(event.id);
    this.state.seenEvents = this.state.seenEvents.slice(-1000);
    let changed = false;
    const novice = NOVICE_TASKS.find(t => t.activity === event.type);
    if (novice && !this.state.novice[novice.id]) {
      this.state.novice[novice.id] = { completedAt: at };
      changed = true;
    }
    for (const task of this.state.daily) {
      const template = this.template(task);
      if (template.kind === 'scenario' && (!scenarioComplete(task.scenario) || event.entityId !== task.id)) continue;
      if (template.activity !== event.type || task.current >= task.target || at < task.assignedAt || dayKeyAt(at) !== this.state.dayKey) continue;
      const entityId = typeof event.entityId === 'string' && event.entityId ? event.entityId.slice(0, 200) : event.id;
      if (task.entities.includes(entityId)) continue;
      task.entities.push(entityId);
      task.current = Math.min(task.target, task.current + 1);
      if (task.current >= task.target) task.completedAt = at;
      changed = true;
    }
    this.syncCompletedDaily();
    this.persist();
    return { accepted: true, changed };
  }

  award(scope, taskId, kind, automatic = false, completedAt = this.now()) {
    const rewardId = `${scope}:${taskId}`;
    if (this.state.rewards.some(r => r.id === rewardId)) return null;
    const amount = scope === 'daily' ? 1 : this.rewards[scope];
    const reward = { id: rewardId, taskId, scope, kind, amount, currency: scope === 'daily' ? 'raffle-ticket' : 'growth', automatic, completedAt: iso(completedAt), claimedAt: iso(this.now()), dayKey: this.state.dayKey };
    const questionId = this.state.daily.find(task => task.id === taskId)?.scenario?.questionId;
    if (scope === 'daily' && kind === 'scenario' && questionId) reward.questionId = questionId;
    if (scope === 'daily') {
      const ticket = { id: `ticket:daily:${taskId}`, source: 'daily', issuedAt: reward.claimedAt, sourceId: taskId };
      if (!this.state.ticketGrants.some(t => t.id === ticket.id)) {
        this.state.tickets.push(ticket);
        this.state.ticketGrants.push(ticket);
      }
      reward.ticketId = ticket.id;
    } else this.state.points += amount;
    this.state.rewards.push(reward);
    this.state.rewards = this.state.rewards.slice(-200);
    try { this.onReward(clone(reward)); } catch { /* A host listener cannot undo a committed reward. */ }
    return reward;
  }

  grantTicket(source, sourceId) {
    if (!['daily','achievement'].includes(source) || typeof sourceId !== 'string' || !sourceId.trim() || sourceId.length > 200) return null;
    const id = `ticket:${source}:${sourceId}`;
    if (this.state.ticketGrants.some(ticket => ticket.id === id)) return null;
    const ticket = { id, source, sourceId, issuedAt: iso(this.now()) };
    this.state.tickets.push(ticket);
    this.state.ticketGrants.push(ticket);
    this.state.ticketGrants = this.state.ticketGrants.slice(-500);
    this.persist();
    return clone(ticket);
  }

  drawTicket(source = 'daily') {
    if (!['daily','achievement'].includes(source)) return null;
    const index = this.state.tickets.findIndex(ticket => ticket.source === source);
    if (index < 0) return null;
    const odds = RAFFLE_ODDS[source];
    const roll = Math.max(0, Math.min(0.999999999999, this.random()));
    const tier = roll < odds.common ? 'common' : roll < odds.common + odds.rare ? 'rare' : 'epic';
    const prizes = RAFFLE_PRIZES.filter(item => item.tier === tier);
    const prize = prizes[Math.max(0, Math.min(prizes.length - 1, Math.floor(this.random() * prizes.length)))];
    const [ticket] = this.state.tickets.splice(index, 1);
    const drawnAt = iso(this.now());
    const record = { id: `draw:${ticket.id}`, source, ticketId: ticket.id, itemId: prize.id, tier, drawnAt };
    this.state.ticketDraws.push(record);
    this.state.ticketDraws = this.state.ticketDraws.slice(-500);
    this.state.prizeInventory.push({ id: `prize:${ticket.id}`, itemId: prize.id, tier, source, drawnAt });
    this.state.prizeInventory = this.state.prizeInventory.slice(-500);
    this.persist();
    return { ...clone(record), item: clone(prize) };
  }

  claimNovice(id) {
    this.rollover();
    const item = this.state.novice[id];
    if (!NOVICE_TASKS.some(t => t.id === id) || !item || Number.isFinite(item.claimedAt)) return null;
    item.claimedAt = this.now();
    const reward = this.award('novice', id, id, false, item.completedAt);
    this.persist();
    return reward;
  }

  claimDaily(id) {
    this.rollover();
    const index = this.state.daily.findIndex(t => t.id === id);
    if (index < 0 || this.state.daily[index].current < this.state.daily[index].target || Number.isFinite(this.state.daily[index].claimedAt)) return null;
    const item = this.state.daily[index], template = this.template(item);
    const reward = this.award('daily', item.id, template.kind, false, item.completedAt);
    if (!reward) return null;
    item.claimedAt = this.now();
    this.state.recentKinds = [...this.state.recentKinds, template.kind].slice(-2);
    this.state.recentVariants = [...this.state.recentVariants, template.id].slice(-12);
    this.persist();
    return reward;
  }
}

// Issue a badge ticket into the shared task ledger even if the task page is not mounted.
export function grantTicketToStorage(source, sourceId, options = {}) {
  if (!['daily','achievement'].includes(source) || typeof sourceId !== 'string' || !sourceId.trim() || sourceId.length > 200) return null;
  try {
    const storage = options.storage || globalThis.localStorage;
    if (!storage) return null;
    const saved = JSON.parse(storage.getItem(STORAGE_KEY) || 'null');
    const engine = new TaskEngine({
      state: saved,
      now: options.now || (() => Date.now()),
      save: state => storage.setItem(STORAGE_KEY, JSON.stringify(state))
    });
    return engine.grantTicket(source, sourceId);
  } catch {
    return null;
  }
}

export function makeDemoState(view, timestamp = Date.now()) {
  const engine = new TaskEngine({ now: () => timestamp, random: () => 0 });
  const s = engine.state;
  s.novice = {
    arrival: { completedAt: timestamp - 86400000, claimedAt: timestamp - 86400000 + 3000 },
    weather: { completedAt: timestamp - 60000 },
    intention: { completedAt: timestamp - 3600000, claimedAt: timestamp - 3500000 },
    scenario: { completedAt: timestamp - 30000 }
  };
  s.daily[0].current = 1; s.daily[0].completedAt = timestamp - 30000;
  s.daily[1].current = 1; s.daily[1].completedAt = timestamp - 10000;
  if (view === 'album') NOVICE_TASKS.forEach((task, i) => { s.novice[task.id] = { completedAt: timestamp - (6 - i) * 3600000, claimedAt: timestamp - (6 - i) * 3600000 + 1000 }; });
  return engine.snapshot();
}
