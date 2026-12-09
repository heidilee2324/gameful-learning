import { CATEGORIES, CUSTOM_CATEGORY, EMOTIONS, STORAGE_KEY, loadRecords, saveRecords } from './storage.js';
import { ensureExampleRecord } from './example-record.js';
import { activeRecords, moveToTrash, restoreFromTrash } from './record-actions.js';
const $ = id => document.getElementById(id);
// User-supplied text is always inserted through textContent, never as HTML.
const make = (tag, className, text) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
};
const MOOD_COLORS = ['#B7C9B1', '#E8D99F', '#D7BDAA', '#BDC7D9', '#AFC6C6', '#D2AFAF', '#C4BECF', '#D6C89E'];
const MOOD_EMOJIS = { 平靜: '😌', 開心: '😊', 欣慰: '🤗', 困惑: '😕', 擔心: '😟', 挫折: '😣', 疲憊: '😴', 期待: '🤩' };
function makeMoodFace(emotion, className) {
  const face = make('span', className);
  face.setAttribute('aria-hidden', 'true');
  if (emotion !== '期待') {
    face.textContent = MOOD_EMOJIS[emotion] + '\uFE0E';
    return face;
  }
  // Star-struck emoji has no reliable monochrome glyph across operating systems.
  // Draw the same expression with currentColor so it always uses the ball color.
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'mood-face-icon');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.5');
  const outline = document.createElementNS(svg.namespaceURI, 'circle');
  outline.setAttribute('cx', '12'); outline.setAttribute('cy', '12'); outline.setAttribute('r', '10');
  svg.append(outline);
  for (const x of [7.5, 16.5]) {
    const eye = document.createElementNS(svg.namespaceURI, 'path');
    eye.setAttribute('d', 'M0 -3 L.9 -1 L3.1 -.8 L1.5 .7 L1.9 3 L0 1.9 L-1.9 3 L-1.5 .7 L-3.1 -.8 L-.9 -1 Z');
    eye.setAttribute('transform', `translate(${x} 9)`);
    eye.setAttribute('fill', 'currentColor'); eye.setAttribute('stroke', 'none');
    svg.append(eye);
  }
  const smile = document.createElementNS(svg.namespaceURI, 'path');
  smile.setAttribute('d', 'M7 15 Q12 22 17 15 Z');
  smile.setAttribute('stroke-linejoin', 'round');
  svg.append(smile); face.append(svg);
  return face;
}
function localDate() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}
let storage;
let loaded;
try { storage = window.localStorage; loaded = loadRecords(storage); }
catch { loaded = { records: [], error: '目前瀏覽器無法使用本機儲存，請切換到允許網站儲存資料的瀏覽器。' }; }
if (!loaded.error) {
  try { loaded.records = ensureExampleRecord(storage, loaded.records); }
  catch { loaded.error = '無法保存示範紀錄，原有紀錄仍保留。請確認瀏覽器允許網站儲存資料，且儲存空間足夠。'; }
}
const state = { records: loaded.records, category: null, query: '', view: 'list', current: null, editing: null, initial: '', locked: Boolean(loaded.error) };
let pendingAction = null;
let toastTimer;
if (loaded.error) { $('storage-warning').textContent = loaded.error; $('storage-warning').hidden = false; }
function notify(message) {
  clearTimeout(toastTimer); $('toast').textContent = message; $('toast').hidden = false;
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, 4500);
}
function show(view, title) {
  for (const name of ['list', 'form', 'detail']) $(name + '-view').hidden = name !== view;
  state.view = view; document.title = title + '｜事件拾光・師在不容易';
  const heading = $(view === 'list' ? 'list-title' : view === 'form' ? 'form-title' : 'detail-title');
  heading.focus({ preventScroll: true }); window.scrollTo({ top: 0, behavior: 'instant' });
}
function formSnapshot() { return JSON.stringify([...new FormData($('event-form')).entries()]); }
function isDirty() { return state.view === 'form' && formSnapshot() !== state.initial; }
function go(action) {
  if (!isDirty()) { action(); return; }
  pendingAction = action; $('leave-dialog').showModal(); $('keep-editing').focus();
}
function showList() { show('list', '事件列表'); renderList(); }
// Keep filter button nodes stable while typing or selecting a category.
let filterSignature = '';
function renderFilters(records) {
  const custom = [...new Set(records.map(record => record.category).filter(value => !CATEGORIES.includes(value)))];
  const categories = [null, ...CATEGORIES, ...custom];
  if (!categories.includes(state.category)) state.category = null;
  const signature = JSON.stringify(categories);
  if (signature !== filterSignature) {
    $('filters').replaceChildren();
    for (const category of categories) {
      const label = category === null ? '全部' : category === '全部' ? '全部（自訂）' : category;
      const button = make('button', '', label); button.type = 'button';
      button.addEventListener('click', () => { state.category = category; renderList(); });
      $('filters').append(button);
    }
    filterSignature = signature;
  }
  [...$('filters').children].forEach((button, index) => button.setAttribute('aria-pressed', String(categories[index] === state.category)));
}
function updateCustomCategory(focus = false) {
  const isCustom = $('category').value === CUSTOM_CATEGORY;
  $('custom-category-group').hidden = !isCustom;
  $('custom-category').disabled = !isCustom;
  $('custom-category').required = isCustom;
  $('custom-category').removeAttribute('aria-invalid');
  $('custom-category-error').hidden = true;
  if (isCustom && focus) $('custom-category').focus();
}

function renderMoodJar() {
  const saved = activeRecords(state.records).filter(record => !(state.view === 'form' && record.id === state.editing));
  const counts = Object.fromEntries(EMOTIONS.map(emotion => [emotion, 0]));
  saved.forEach(record => record.emotions.forEach(emotion => { if (emotion in counts) counts[emotion] += 1; }));
  if (state.view === 'form') {
    document.querySelectorAll('input[name="emotions"]:checked').forEach(input => { counts[input.value] += 1; });
  }
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
  for (const id of ['mood-jar-home', 'mood-jar-form']) {
    const target = $(id);
    if (!target) continue;
    target.replaceChildren();
    const summary = make('p', 'mood-jar-summary', total ? `共 ${total} 顆心情球` : '還沒有心情球，選擇一種心情，讓它成為第一顆。');
    summary.setAttribute('aria-live', 'polite');
    const vessel = make('div', 'mood-jar-vessel');
    vessel.setAttribute('aria-hidden', 'true');
    if (!total) vessel.classList.add('is-empty');
    EMOTIONS.forEach((emotion, index) => {
      for (let count = 0; count < counts[emotion]; count += 1) {
        const ball = make('span', 'mood-ball');
        ball.style.setProperty('--ball-color', MOOD_COLORS[index]);
        ball.dataset.emotion = emotion;
        ball.append(makeMoodFace(emotion, 'mood-face'));
        vessel.append(ball);
      }
    });
    const legend = make('ul', 'mood-jar-legend');
    EMOTIONS.forEach((emotion, index) => {
      if (!counts[emotion]) return;
      const item = make('li');
      const swatch = make('span', 'mood-swatch'); swatch.style.setProperty('--ball-color', MOOD_COLORS[index]);
      const emoji = makeMoodFace(emotion, 'mood-legend-emoji');
      emoji.style.setProperty('--ball-color', MOOD_COLORS[index]);
      item.append(swatch, emoji, make('span', '', `${emotion} ${counts[emotion]}`));
      legend.append(item);
    });
    target.append(summary, vessel, legend);
  }
}

function renderList() {
  const visibleRecords = activeRecords(state.records);
  renderMoodJar();
  renderFilters(visibleRecords);
  $('own-count').textContent = visibleRecords.length;
  $('export').disabled = !state.locked && visibleRecords.length === 0;
  $('trash-open').disabled = state.locked;
  $('trash-count').textContent = state.records.filter(record => record.deletedAt).length;
  document.querySelectorAll('[data-action="new"]').forEach(button => { button.disabled = state.locked; });
  const source = visibleRecords;
  const filtered = source.filter(record =>
    (state.category === null || record.category === state.category)
    && [record.title, record.category, record.story, record.feeling, record.response, record.reflection, ...record.emotions].join(' ').toLocaleLowerCase().includes(state.query.toLocaleLowerCase())
  ).sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt.localeCompare(a.updatedAt));
  $('result-count').textContent = '共 ' + filtered.length + ' 筆事件紀錄';
  $('cards').replaceChildren();
  for (const record of filtered) {
    const card = make('article', 'event-card'); card.dataset.category = record.category;
    const top = make('div', 'card-top'); const date = make('time', '', record.date.replaceAll('-', '.')); date.dateTime = record.date;
    top.append(make('span', 'category-tag', record.category), date);
    const emotions = make('div', 'card-emotions');
    record.emotions.forEach(value => emotions.append(make('span', '', value)));
    const bottom = make('div', 'card-bottom');
    const open = make('button', '', '回看事件'); open.type = 'button'; open.setAttribute('aria-label', '回看事件：' + record.title);
    const isDemo = record.isExample === true; open.addEventListener('click', () => showDetail(record));
    bottom.append(make('span', 'record-type', isDemo ? '文字紀錄 · 示範' : '文字紀錄'), open);
    card.append(top, make('h3', '', record.title), make('p', 'card-story', record.story), emotions, bottom);
    $('cards').append(card);
  }
  $('empty').hidden = filtered.length !== 0;
  const noRecords = !source.length;
  $('empty-title').textContent = noRecords ? '每一件小事，都值得被好好安放' : '暫時沒有符合的事件';
  $('empty-copy').textContent = noRecords ? '從今天的一個片刻開始，不需要一次寫得完整。' : '試著換個關鍵字，或選擇其他分類。';
  $('empty').querySelector('button').hidden = !noRecords;
}
function clearErrors() {
  for (const name of ['title', 'date', 'category', 'custom-category', 'story']) { $(name).removeAttribute('aria-invalid'); $(name + '-error').hidden = true; }
  $('save-error').hidden = true;
}
function showForm(record = null) {
  if (state.locked) { notify('目前無法儲存，請先處理頁面上方的儲存提示。'); return; }
  $('event-form').reset(); clearErrors();
  state.editing = record ? record.id : null;
  $('form-title').textContent = state.editing ? '編輯這個片刻' : '記下一件事';
  for (const field of ['title', 'date', 'story', 'feeling', 'response', 'reflection']) $(field).value = record ? record[field] : field === 'date' ? localDate() : '';
  const custom = Boolean(record && !CATEGORIES.includes(record.category));
  $('category').value = custom ? CUSTOM_CATEGORY : record?.category || '';
  $('custom-category').value = custom ? record.category : '';
  updateCustomCategory();
  document.querySelectorAll('input[name="emotions"]').forEach(input => { input.checked = Boolean(record?.emotions.includes(input.value)); });
  state.initial = formSnapshot();
  show('form', state.editing ? '編輯事件' : '新增事件');
  renderMoodJar();
}
function showDetail(record) {
  const demo = record.isExample === true;
  state.current = record;
  $('detail-title').textContent = record.title;
  $('detail-meta').replaceChildren(make('span', 'category-tag', record.category), make('span', '', record.date.replaceAll('-', '.')), make('span', '', demo ? '文字紀錄 · 示範' : '文字紀錄'));
  $('detail-demo').hidden = !demo;
  $('edit-event').textContent = '編輯紀錄';
  $('edit-event').disabled = state.locked;
  $('delete-event').disabled = state.locked;
  $('detail-content').replaceChildren();
  for (const [heading, field] of [['發生了什麼事', 'story'], ['當時的心情', 'feeling'], ['我的處理方式與結果', 'response'], ['留給下一次的自己', 'reflection']]) {
    const section = make('section', 'detail-section'); section.append(make('h2', '', heading));
    if (field === 'feeling' && record.emotions.length) {
      const tags = make('div', 'card-emotions'); record.emotions.forEach(value => tags.append(make('span', '', value))); section.append(tags);
    }
    section.append(make('p', record[field] ? '' : 'unfilled', record[field] || '先留一點空間，準備好了再回來補上。'));
    $('detail-content').append(section);
  }
  $('detail-updated').textContent = demo ? '示範事件，非真實紀錄。' : '最近更新：' + new Intl.DateTimeFormat('zh-TW', { timeZone: 'Asia/Taipei', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(record.updatedAt));
  show('detail', record.title);
}
$('category').append(new Option('選擇事件分類', ''));
CATEGORIES.forEach(value => $('category').append(new Option(value, value)));
$('category').append(new Option('自行輸入', CUSTOM_CATEGORY));
$('category').addEventListener('change', () => updateCustomCategory(true));
EMOTIONS.forEach(value => {
  const label = make('label'); const input = make('input'); input.type = 'checkbox'; input.name = 'emotions'; input.value = value;
  input.setAttribute('aria-label', value);
  label.append(input, make('span', '', value)); $('emotion-options').append(label);
  input.addEventListener('change', renderMoodJar);
});
document.querySelectorAll('[data-action="home"]').forEach(button => button.addEventListener('click', () => go(showList)));
document.querySelectorAll('[data-action="new"]').forEach(button => button.addEventListener('click', () => go(() => showForm())));
document.querySelector('[data-action="cancel"]').addEventListener('click', () => go(() => {
  if (state.editing && state.current) showDetail(state.current); else showList();
}));
$('edit-event').addEventListener('click', () => showForm(state.current));

function renderTrash() {
  const deleted = state.records.filter(record => record.deletedAt)
    .sort((a, b) => b.deletedAt.localeCompare(a.deletedAt));
  $('trash-list').replaceChildren();
  $('trash-empty').hidden = deleted.length !== 0;
  $('trash-error').hidden = true;
  for (const record of deleted) {
    const row = make('div', 'trash-row');
    const copy = make('div');
    copy.append(make('h3', '', record.title), make('p', 'muted', record.date.replaceAll('-', '.') + (record.isExample ? ' · 示範' : '')));
    const restore = make('button', 'secondary', '復原');
    restore.type = 'button'; restore.setAttribute('aria-label', '復原事件：' + record.title);
    restore.addEventListener('click', () => {
      restore.disabled = true;
      try {
        state.records = restoreFromTrash(storage, state.records, record.id);
        renderList(); renderTrash(); $('trash-close').focus(); notify('事件已復原到我的紀錄。');
      } catch {
        restore.disabled = false;
        $('trash-error').textContent = '這次未能復原，事件仍保留在最近刪除。請確認瀏覽器儲存空間後再試一次。';
        $('trash-error').hidden = false;
      }
    });
    row.append(copy, restore); $('trash-list').append(row);
  }
}
$('delete-event').addEventListener('click', () => {
  if (state.locked || !state.current) return;
  $('delete-event-title').textContent = state.current.title;
  $('delete-error').hidden = true;
  $('delete-dialog').showModal(); $('delete-cancel').focus();
});
$('delete-cancel').addEventListener('click', () => $('delete-dialog').close());
$('delete-confirm').addEventListener('click', () => {
  if (state.locked || !state.current) return;
  const button = $('delete-confirm'); button.disabled = true; button.textContent = '刪除中…';
  try {
    state.records = moveToTrash(storage, state.records, state.current.id);
    state.current = null; state.editing = null;
    $('delete-dialog').close(); showList(); notify('事件已移到最近刪除，可隨時復原。');
  } catch {
    $('delete-error').textContent = '這次未能刪除，事件仍完整保留。請確認瀏覽器允許儲存資料後再試一次。';
    $('delete-error').hidden = false;
  } finally { button.disabled = false; button.textContent = '確認刪除'; }
});
$('trash-open').addEventListener('click', () => { renderTrash(); $('trash-dialog').showModal(); });
$('trash-close').addEventListener('click', () => $('trash-dialog').close());

$('search').addEventListener('input', event => { state.query = event.target.value.trim(); renderList(); });
$('help-open').addEventListener('click', () => $('help-dialog').showModal());
$('help-close').addEventListener('click', () => $('help-dialog').close());
$('keep-editing').addEventListener('click', () => { pendingAction = null; $('leave-dialog').close(); });
$('leave-dialog').addEventListener('cancel', () => { pendingAction = null; });
$('discard').addEventListener('click', () => { $('leave-dialog').close(); const action = pendingAction; pendingAction = null; action?.(); });
window.addEventListener('beforeunload', event => { if (isDirty()) { event.preventDefault(); event.returnValue = ''; } });
$('event-form').addEventListener('submit', event => {
  event.preventDefault(); clearErrors();
  if (state.locked) return;
  let firstInvalid;
  const messages = { title: '請先為這件事寫一個標題。', date: '請選擇有效的發生日期。', category: '請選擇一個事件分類。', 'custom-category': '請輸入分類名稱（最多 40 個字）。', story: '請簡單記下事件經過，之後可以再補充。' };
  for (const key of ['title', 'date', 'category', 'custom-category', 'story']) {
    const input = $(key);
    if (input.disabled) continue;
    if (!input.value.trim() || !input.validity.valid) {
      input.setAttribute('aria-invalid', 'true'); $(key + '-error').textContent = messages[key]; $(key + '-error').hidden = false; firstInvalid ||= input;
    }
  }
  if (firstInvalid) { firstInvalid.focus(); return; }
  const original = state.records.find(record => record.id === state.editing);
  const now = new Date().toISOString();
  const record = { id: original?.id || crypto.randomUUID(), isExample: original?.isExample === true, createdAt: original?.createdAt || now, updatedAt: now, emotions: [...new FormData($('event-form')).getAll('emotions')] };
  for (const field of ['title', 'date', 'story', 'feeling', 'response', 'reflection']) record[field] = $(field).value.trim();
  record.category = $('category').value === CUSTOM_CATEGORY ? $('custom-category').value.trim() : $('category').value;
  const next = original ? state.records.map(item => item.id === original.id ? record : item) : [...state.records, record];
  const button = $('save-button'); button.disabled = true; button.textContent = '儲存中…';
  try {
    saveRecords(storage, next);
    state.records = next; state.category = null; state.query = ''; $('search').value = '';
    state.initial = formSnapshot(); showDetail(record); notify('紀錄已儲存，想補充時隨時回來。');
  } catch {
    $('save-error').textContent = '這次未能儲存，填寫內容仍保留在畫面上。請確認瀏覽器允許網站儲存資料，且儲存空間足夠，再試一次。';
    $('save-error').hidden = false;
  } finally { button.disabled = false; button.textContent = '儲存紀錄'; }
});
$('export').addEventListener('click', () => {
  try {
    const payload = state.locked ? storage.getItem(STORAGE_KEY) ?? '' : JSON.stringify({ format: 'teacher-event-organizer', version: 1, exportedAt: new Date().toISOString(), records: activeRecords(state.records) }, null, 2);
    const url = URL.createObjectURL(new Blob([payload], { type: 'application/json;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = 'event-journal-' + localDate() + (state.locked ? '-raw-backup' : '') + '.json';
    document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify('已開始匯出，請確認下載檔案已保存。');
  } catch { notify('無法讀取資料以匯出，請先保留目前瀏覽器的網站資料。'); }
});
renderList();
