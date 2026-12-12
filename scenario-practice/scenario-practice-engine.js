import { isSchoolLevel, LEGACY_SCENARIO_IDS, SCENARIO_QUESTIONS } from '../daily-tasks/daily-scenarios-data.js';
import { createScenario, restoreScenario, updateScenario, scenarioComplete } from '../daily-tasks/daily-scenarios-state.js';

export const SCENARIO_STORAGE_KEY = 'teacher-tasks:scenarios:v1';
const clone = value => structuredClone(value);
const validId = value => typeof value === 'string' && value.length > 0 && value.length <= 200;
export class ScenarioPracticeEngine {
  constructor({ state, legacy, now = () => Date.now(), random = Math.random, save = () => {}, onComplete = () => {} } = {}) {
    Object.assign(this, { now, random, save, onComplete });
    this.scenarioOnly = true;
    this.sharedBank = true;
    this.state = this.restore(state);
    this.importLegacy(legacy);
    this.persist();
  }
  validTime(value) { return Number.isFinite(value) && value > 0 && value <= this.now() + 60000; }
  restore(input) {
    const s = { version: 1, schoolLevel: null, assignedScenarioIds: [], sessions: [], currentId: null, completed: [], importedTaskIds: [], sequence: 0 };
    if (input?.version !== 1) return s;
    s.schoolLevel = isSchoolLevel(input.schoolLevel) ? input.schoolLevel : null;
    s.assignedScenarioIds = [...new Set((Array.isArray(input.assignedScenarioIds) ? input.assignedScenarioIds : []).filter(validId))];
    s.importedTaskIds = [...new Set((Array.isArray(input.importedTaskIds) ? input.importedTaskIds : []).filter(validId))];
    s.sequence = Number.isSafeInteger(input.sequence) && input.sequence >= 0 ? input.sequence : 0;
    for (const item of Array.isArray(input.sessions) ? input.sessions : []) {
      const scenario = restoreScenario(item?.scenario);
      if (!validId(item?.id) || !scenario || s.sessions.some(row => row.id === item.id)) continue;
      s.sessions.push({ id: item.id, scenario, completedAt: scenarioComplete(scenario) && this.validTime(item.completedAt) ? item.completedAt : null });
      if (!s.assignedScenarioIds.includes(scenario.questionId)) s.assignedScenarioIds.push(scenario.questionId);
    }
    for (const item of Array.isArray(input.completed) ? input.completed : []) {
      if (validId(item?.questionId) && this.validTime(item.completedAt) && !s.completed.some(row => row.questionId === item.questionId)) s.completed.push({ questionId: item.questionId, completedAt: item.completedAt });
    }
    for (const item of s.sessions) if (this.validTime(item.completedAt) && !s.completed.some(row => row.questionId === item.scenario.questionId)) s.completed.push({ questionId: item.scenario.questionId, completedAt: item.completedAt });
    for (const item of s.completed) if (!s.assignedScenarioIds.includes(item.questionId)) s.assignedScenarioIds.push(item.questionId);
    s.currentId = s.sessions.some(row => row.id === input.currentId) ? input.currentId : s.sessions.findLast(row => !scenarioComplete(row.scenario))?.id || s.sessions.at(-1)?.id || null;
    return s;
  }
  importLegacy(legacy) {
    if (legacy?.version !== 1) return;
    if (!this.state.schoolLevel && isSchoolLevel(legacy.schoolLevel)) this.state.schoolLevel = legacy.schoolLevel;
    const assigned = new Set(this.state.assignedScenarioIds);
    (Array.isArray(legacy.assignedScenarioIds) ? legacy.assignedScenarioIds : []).filter(validId).forEach(id => assigned.add(id));
    if (legacy.scenarioHistoryVersion !== 1) LEGACY_SCENARIO_IDS.forEach(id => assigned.add(id));
    const rows = [...(Array.isArray(legacy.archivedScenarios) ? legacy.archivedScenarios : []), ...(Array.isArray(legacy.daily) ? legacy.daily : [])];
    for (const item of rows) {
      const scenario = restoreScenario(item?.scenario);
      if (!validId(item?.id) || !scenario) continue;
      assigned.add(scenario.questionId);
      if (this.state.importedTaskIds.includes(item.id)) continue;
      this.state.importedTaskIds.push(item.id);
      const row = { id: `legacy:${item.id}`, scenario, completedAt: scenarioComplete(scenario) && this.validTime(item.completedAt) ? item.completedAt : null };
      this.state.sessions.push(row);
      if (!this.state.currentId || !scenarioComplete(scenario) && scenarioComplete(this.getScenario(this.state.currentId))) this.state.currentId = row.id;
      if (row.completedAt) this.addCompletion(scenario.questionId, row.completedAt);
    }
    for (const item of [...(Array.isArray(legacy.completedDaily) ? legacy.completedDaily : []), ...(Array.isArray(legacy.rewards) ? legacy.rewards : [])]) {
      const at = typeof item?.completedAt === 'number' ? item.completedAt : Date.parse(item?.completedAt);
      if (item?.kind === 'scenario' && validId(item.questionId) && this.validTime(at)) { assigned.add(item.questionId); this.addCompletion(item.questionId, at); }
    }
    this.state.assignedScenarioIds = [...assigned];
  }
  addCompletion(questionId, completedAt) {
    if (!this.state.completed.some(item => item.questionId === questionId)) this.state.completed.push({ questionId, completedAt });
  }
  snapshot() { return clone(this.state); }
  persist() { this.save(this.snapshot()); }
  questionStatus(questionId) {
    if (this.state.completed.some(row => row.questionId === questionId)) return 'completed';
    return this.state.sessions.some(row => row.scenario.questionId === questionId) ? 'in-progress' : 'not-started';
  }
  getScenario(id) { return this.state.sessions.find(row => row.id === id)?.scenario || null; }
  ensureScenario(id) { return this.getScenario(id); }
  openQuestion(questionId) {
    const question = SCENARIO_QUESTIONS.find(row => row.id === questionId);
    if (!question) return null;
    // Selecting another topic never overwrites the first topic's draft or mode.
    const previous = this.state.sessions.findLast(row => row.scenario.questionId === questionId);
    if (previous) { this.state.currentId = previous.id; this.persist(); return previous.id; }
    const scenario = createScenario(question.level, this.random, [], [question]);
    let id;
    do { id = `practice:${++this.state.sequence}`; } while (this.state.sessions.some(row => row.id === id));
    if (!this.state.assignedScenarioIds.includes(questionId)) this.state.assignedScenarioIds.push(questionId);
    this.state.sessions.push({ id, scenario, completedAt: null }); this.state.currentId = id;
    this.persist(); return id;
  }
  updateScenario(id, action) {
    if (id !== this.state.currentId) return false;
    const row = this.state.sessions.find(item => item.id === id);
    if (!row || !updateScenario(row.scenario, action)) return false;
    const complete = scenarioComplete(row.scenario);
    const firstCompletion = complete && !this.state.completed.some(item => item.questionId === row.scenario.questionId);
    if (complete) { row.completedAt = this.now(); this.addCompletion(row.scenario.questionId, row.completedAt); }
    this.persist();
    if (firstCompletion) { try { this.onComplete({ questionId: row.scenario.questionId, completedAt: row.completedAt }); } catch { /* Completion cannot be undone by the host. */ } }
    return true;
  }
}
