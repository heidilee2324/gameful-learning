import { SCENARIO_MODES, SCENARIO_QUESTIONS, isSchoolLevel, scenarioNode } from './daily-scenarios-data.js';
const pick = (items, random) => items[Math.max(0, Math.min(items.length - 1, Math.floor(random() * items.length)))];
export function availableScenarios(level, assignedIds = [], questions = SCENARIO_QUESTIONS) {
  const assigned = new Set(assignedIds);
  return questions.filter(item => item.level === level && !assigned.has(item.id));
}
export function createScenario(level, random = Math.random, assignedIds = [], questions = SCENARIO_QUESTIONS) {
  if (!isSchoolLevel(level)) return null;
  const available = availableScenarios(level, assignedIds, questions);
  if (!available.length) return null;
  const question = pick(available, random);
  return { version: 1, questionId: question.id, level, mode: pick(Object.keys(SCENARIO_MODES), random), step: 0, revealed: 1, choices: [null, null, null], confirmed: [false, false, false], answer: '' };
}
export const scenarioComplete = session => !!session && (session.mode === 'branch' ? session.confirmed.every(Boolean) : session.confirmed[0] === true);
export function restoreScenario(input) {
  if (!input || input.version !== 1 || !Object.hasOwn(SCENARIO_MODES, input.mode) || !SCENARIO_QUESTIONS.some(q => q.id === input.questionId && q.level === input.level)) return null;
  const session = { version: 1, questionId: input.questionId, level: input.level, mode: input.mode, step: 0, revealed: 1, choices: [null, null, null], confirmed: [false, false, false], answer: typeof input.answer === 'string' ? input.answer.slice(0, 600) : '' };
  for (let i = 0; i < (session.mode === 'branch' ? 3 : 1); i++) {
    const value = input.choices?.[i];
    if (Number.isInteger(value) && value >= 0 && value < scenarioNode(session, i).choices.length) session.choices[i] = value;
    const valid = session.mode === 'text' ? !!session.answer.trim() : session.choices[i] !== null;
    session.confirmed[i] = input.confirmed?.[i] === true && valid && (i === 0 || session.confirmed[i - 1]);
  }
  const maxStep = session.mode !== 'branch' ? 0 : session.confirmed[1] ? 2 : session.confirmed[0] ? 1 : 0;
  session.step = Number.isInteger(input.step) ? Math.max(0, Math.min(maxStep, input.step)) : 0;
  session.revealed = session.confirmed[session.step] ? scenarioNode(session).lines.length : Math.max(1, Math.min(scenarioNode(session).lines.length, Number(input.revealed) || 1));
  return session;
}
export function updateScenario(session, action) {
  if (!session || !action || scenarioComplete(session)) return false;
  const node = scenarioNode(session), index = session.step;
  if (action.type === 'reveal' && session.revealed < node.lines.length) { session.revealed++; return true; }
  if (action.type === 'next' && session.mode === 'branch' && session.confirmed[index] && index < 2) { session.step++; session.revealed = 1; return true; }
  if (session.confirmed[index] || session.revealed < node.lines.length) return false;
  if (action.type === 'choice' && session.mode !== 'text' && Number.isInteger(action.value) && action.value >= 0 && action.value < node.choices.length) { session.choices[index] = action.value; return true; }
  if (action.type === 'answer' && session.mode === 'text' && typeof action.value === 'string') { session.answer = action.value.slice(0, 600); return true; }
  if (action.type === 'confirm' && (session.mode === 'text' ? !!session.answer.trim() : session.choices[index] !== null)) { session.answer = session.answer.trim(); session.confirmed[index] = true; return true; }
  return false;
}
