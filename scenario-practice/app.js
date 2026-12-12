import { ScenarioPracticeEngine, SCENARIO_STORAGE_KEY } from './scenario-practice-engine.js';
import { SCENARIO_QUESTIONS } from '../daily-tasks/daily-scenarios-data.js';
import { ScenarioUI } from '../daily-tasks/daily-scenarios-ui.js';
import { TaskEngine, STORAGE_KEY as TASK_STORAGE_KEY } from '../daily-tasks/daily-tasks-engine.js';

const root = document.querySelector('#scenario-app'), q = selector => root.querySelector(selector);
const demo = new URLSearchParams(location.search).get('demo') === '1';
let storage = null, saved = null, legacy = null, storageFailed = false;
if (!demo) {
  try { storage = localStorage; saved = JSON.parse(storage.getItem(SCENARIO_STORAGE_KEY) || 'null'); legacy = JSON.parse(storage.getItem(TASK_STORAGE_KEY) || 'null'); }
  catch { storage = null; storageFailed = true; }
}
function notify(text) { q('.sp-notice').textContent = text; q('.sp-notice').hidden = false; }
const engine = new ScenarioPracticeEngine({ state: saved, legacy,
  save: state => { if (storage) { try { storage.setItem(SCENARIO_STORAGE_KEY, JSON.stringify(state)); } catch { storage = null; storageFailed = true; q('.sp-storage-note').hidden = false; } } },
  onComplete: record => queueMicrotask(() => {
    const event = { id: `scenario-practice:${record.questionId}`, entityId: record.questionId, type: 'scenario.completed', occurredAt: new Date(record.completedAt).toISOString(), demo };
    // Existing novice proof still receives the completion; no daily card advances.
    if (storage) {
      try {
        const taskState = JSON.parse(storage.getItem(TASK_STORAGE_KEY) || 'null');
        const tasks = new TaskEngine({ state: taskState, save: state => storage.setItem(TASK_STORAGE_KEY, JSON.stringify(state)) });
        tasks.recordActivity(event);
      } catch { notify('情境練習已保存；成長手帳同步暫未完成，之後可從成就收藏冊回看。'); }
    }
    window.dispatchEvent(new CustomEvent('teacher-tasks:activity', { detail: event }));
  })
});
let ui, filter = 'all', search = '', lastQuestionId = null;
const labels = { 'not-started': '未開始', 'in-progress': '進行中', completed: '已完成' };
const esc = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function render() {
  q('.sp-storage-note').hidden = !storageFailed;
  const rows = SCENARIO_QUESTIONS.map((question, index) => ({ question, index, status: engine.questionStatus(question.id) }));
  const visible = rows.filter(({ question, status }) => (filter === 'all' || status === filter) && (question.title + question.background).includes(search));
  q('.sp-grid').innerHTML = visible.map(({ question, index, status }) => `<article class="sp-card" data-question="${esc(question.id)}"><div class="sp-card-head"><span class="sp-number">情境 ${String(index + 1).padStart(2, '0')}</span><span class="sp-status ${status}" id="sp-status-${index}">${labels[status]}</span></div><h4 id="sp-question-${index}">${esc(question.title)}</h4><p class="sp-summary">${esc(question.background)}</p><button type="button" class="ttm-s-primary sp-open ${status === 'completed' ? 'is-review' : ''}" data-open-question="${esc(question.id)}" aria-describedby="sp-question-${index} sp-status-${index}">${status === 'completed' ? '回看情境' : status === 'in-progress' ? '繼續練習' : '開始練習'}</button></article>`).join('');
  const completed = rows.filter(row => row.status === 'completed').length;
  q('.sp-progress').textContent = `共 ${rows.length} 個情境 · 已完成 ${completed} 個`;
  q('.sp-result-count').textContent = `顯示 ${visible.length} 個情境`;
  q('.sp-empty').hidden = visible.length > 0;
  for (const button of root.querySelectorAll('[data-filter]')) button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
}
ui = new ScenarioUI({ root: q('.ttm-shell'), prefix: 'scenario-practice', engine, beforeAction: () => false,
  onChange: render, onNotice: notify, onClose: () => { render(); ([...root.querySelectorAll('[data-open-question]')].find(button => button.dataset.openQuestion === lastQuestionId) || q('[data-filter="all"]')).focus({ preventScroll: true }); }
});
root.addEventListener('click', event => {
  const button = event.target.closest('[data-open-question], [data-filter]'); if (!button) return;
  if (button.dataset.filter) { filter = button.dataset.filter; render(); return; }
  lastQuestionId = button.dataset.openQuestion;
  const id = engine.openQuestion(lastQuestionId); render(); if (id) ui.open(id);
});
q('.sp-search input').addEventListener('input', event => { search = event.target.value.trim(); render(); });
window.addEventListener('storage', event => {
  if (demo || !event.newValue) return;
  if (event.key === SCENARIO_STORAGE_KEY) { try { engine.state = engine.restore(JSON.parse(event.newValue)); render(); ui.refresh(); } catch { /* Preserve current draft on invalid writes. */ } }
});
render();
window.scenarioPractice = Object.freeze({ getState: () => engine.snapshot() });
