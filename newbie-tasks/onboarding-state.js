export const STORAGE_KEY = 'teacher-onboarding:pages:v1';
export const EMPTY_STATE = { version: 1, intro: null, intention: null, draft: '' };
const copy = value => JSON.parse(JSON.stringify(value));
const validDate = value => typeof value === 'string' && Number.isFinite(Date.parse(value));
export function validateIntention(value) {
  const text = String(value ?? '').trim();
  return text.length === 0 ? '請先寫下一句想法，長短都可以。' : text.length > 2000 ? '請將文字調整在 2,000 字以內。' : '';
}
export function restoreState(value) {
  if (!value || value.version !== 1 || typeof value.draft !== 'string' || value.draft.length > 2000) throw Error('INVALID_STATE');
  if (value.intro !== null && (typeof value.intro?.id !== 'string' || !value.intro.id || !validDate(value.intro.completedAt))) throw Error('INVALID_INTRO');
  if (value.intention !== null && (typeof value.intention?.id !== 'string' || !value.intention.id || typeof value.intention.text !== 'string' || validateIntention(value.intention.text) || !validDate(value.intention.savedAt))) throw Error('INVALID_INTENTION');
  return copy({ version: 1, intro: value.intro, intention: value.intention, draft: value.draft });
}
export function loadState(storage) {
  const raw = storage.getItem(STORAGE_KEY);
  return raw === null ? copy(EMPTY_STATE) : restoreState(JSON.parse(raw));
}
export function saveState(storage, state) {
  const checked = restoreState(state);
  storage.setItem(STORAGE_KEY, JSON.stringify(checked));
  return checked;
}
export function completeIntro(state, timestamp, id) {
  return restoreState({ ...state, intro: state.intro || { id, completedAt: timestamp } });
}
export function completeIntention(state, text, timestamp, id) {
  const error = validateIntention(text);
  if (error) throw Error(error);
  return restoreState({ ...state, intention: { id: state.intention?.id || id, text: text.trim(), savedAt: timestamp }, draft: '' });
}
export function activityFor(state, task, demo = false) {
  const record = task === 'arrival' ? state.intro : state.intention;
  if (!record) return null;
  return { id: (task === 'arrival' ? 'onboarding:' : 'intention:') + record.id,
    type: task === 'arrival' ? 'onboarding.completed' : 'intention.saved',
    entityId: record.id, occurredAt: record.completedAt || record.savedAt, demo };
}
