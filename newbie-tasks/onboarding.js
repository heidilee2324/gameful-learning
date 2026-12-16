import { STORAGE_KEY, EMPTY_STATE, loadState, saveState, validateIntention, completeIntro, completeIntention, activityFor } from './onboarding-state.js';
const INTRO = [
  { tag: '初次見面', title: '歡迎來到這座小島', text: '這裡陪你記錄教學裡的小事，也留一點位置給自己的感受。', icon: 'leaf', cards: [['照自己的步調','不需要一次完成所有事情。'],['從一個片刻開始','今天想看看、寫寫，或先休息都可以。']] },
  { tag: '認識你的角落', title: '在需要的時候，找到陪伴', text: '每個角落都有不同用途，先認識它們就好。', icon: 'book', cards: [['事件拾光','記錄校園事件、整理感受與反思。'],['教師法律圖書館','查找教育相關法律、案例與求助入口。'],['成長手帳','回看新手任務、每日小事與累積的經驗。']] },
  { tag: '把開始留下來', title: '為什麼想成為老師？', text: '你可以在「教師初心」寫下一句自己的答案。之後迷惘的時候，也能回來看看。', icon: 'spark', cards: [['想一個真實的小瞬間','可能是一位老師、一段相遇，或一個你在意的改變。'],['沒有標準答案','這份文字留給你自己，準備好再寫也可以。']] },
  { tag: '準備好了', title: '從一件小事，慢慢開始', text: '你已認識這裡的陪伴方式。接下來，依自己的需要選一個角落就好。', icon: 'leaf', cards: [['完成介紹後','回到原本的新手任務，再依自己的步調探索。'],['獎勵由成長手帳處理','這裡只通知完成介紹，不會代替你領取獎勵。']] }
];
const ICONS = {
  leaf: '<path d="M24 39V21M24 30C11 30 10 18 11 15c9-1 14 5 13 15ZM24 23c0-11 8-15 15-14 0 9-6 16-15 14Z"/>',
  book: '<path d="M24 38c-6-4-13-4-18-2V11c6-2 12-2 18 2 6-4 12-4 18-2v25c-5-2-12-2-18 2ZM24 13v25"/>',
  spark: '<path d="m24 7 4 12 13 5-13 4-4 13-4-13-13-4 13-5ZM38 5v8m-4-4h8"/>'
};
function icon(name) { return '<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ICONS[name] + '</svg>'; }
const uid = () => globalThis.crypto?.randomUUID?.() || 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2);
export function mountTeacherOnboarding(root, options = {}) {
  if (!(root instanceof HTMLElement)) throw Error('請提供頁面容器。');
  if (root.querySelector('.ntp-dialog')) throw Error('此容器已掛載新手任務。');
  const abort = new AbortController(), signal = abort.signal;
  const clone = value => JSON.parse(JSON.stringify(value));
  let storage, state = clone(EMPTY_STATE), storageError = '', task = 'intention', step = 0, phase = 'edit', baseline = '', returnFocus, pendingTask = null, destroyed = false;
  try { storage = options.demo ? null : (options.storage || window.localStorage); if (storage) state = loadState(storage); }
  catch { storageError = '目前無法讀取瀏覽器紀錄，已停止儲存。請保留原網站資料，換個瀏覽器再試。'; }
  root.classList.add('ntp-root');
  root.innerHTML = '<dialog class="ntp-dialog" aria-labelledby="ntp-panel-title" aria-describedby="ntp-subtitle"><div class="ntp-inner"><header class="ntp-top"><div class="ntp-heading"><span class="ntp-heading-icon">' + icon('book') + '</span><h1 id="ntp-panel-title">新手任務</h1></div><button type="button" class="ntp-close" data-action="close" aria-label="關閉新手任務"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></header><aside class="ntp-sidebar"><p class="ntp-nav-label">任務頁面</p><nav class="ntp-nav" aria-label="新手任務頁面"><button type="button" class="ntp-nav-item" data-action="arrival"><span class="ntp-nav-icon">' + icon('book') + '</span><span>認識小島</span></button><button type="button" class="ntp-nav-item" data-action="intention"><span class="ntp-nav-icon ntp-nav-icon-leaf">' + icon('leaf') + '</span><span>教師初心</span></button></nav><p class="ntp-sidebar-note">每一步，<br>都可以照自己的步調。</p></aside><section class="ntp-workspace"><div class="ntp-scene"></div><div class="ntp-page-body"><main class="ntp-main"></main><div class="ntp-leave" hidden><h3>要先離開這一頁嗎？</h3><p>這次還沒儲存的文字會放下，先前儲存的紀錄仍會保留。</p><div class="ntp-leave-actions"><button type="button" class="ntp-secondary" data-action="continue">繼續填寫</button><button type="button" class="ntp-secondary" data-action="discard">放下修改並離開</button></div></div><p class="ntp-status" role="status" aria-live="polite"></p><p class="ntp-error" role="alert" hidden></p></div><div class="ntp-bottom"><footer class="ntp-footer"></footer><p class="ntp-storage-note"></p></div></section></div></dialog>';
  const $ = selector => root.querySelector(selector), dialog = $('.ntp-dialog');
  // Direct pages stay visible; the integrated modal still provides its close control.
  $('.ntp-close').hidden = Boolean(options.standalone);
  function setError(text = '') { $('.ntp-error').textContent = text; $('.ntp-error').hidden = !text; }
  function notice(text = '') { $('.ntp-status').textContent = text; }
  function persist(next) {
    if (storageError) throw Error(storageError);
    const result = options.demo ? clone(next) : saveState(storage, next);
    state = result;
  }
  function dirty() { const input = $('.ntp-answer'); return phase === 'edit' && input && input.value !== baseline; }
  function emitActivity() {
    const detail = activityFor(state, task, Boolean(options.demo));
    // The host owns progress and rewards. Send metadata only, never the private answer.
    root.dispatchEvent(new CustomEvent('teacher-tasks:activity', { detail, bubbles: true, composed: true }));
    try { options.onActivity?.(clone(detail)); } catch { notice('內容已儲存；任務通知暫時未能交付，可重新開啟後再試。'); }
  }
  function close(force = false) {
    if (!dialog.open) return;
    if (options.standalone && !force) return;
    pendingTask = null;
    if (!force && dirty()) { $('.ntp-leave').hidden = false; $('[data-action="continue"]').focus(); return; }
    dialog.close(); $('.ntp-leave').hidden = true;
    try { options.onClose?.({ task, completed: Boolean(task === 'arrival' ? state.intro : state.intention) }); } finally { returnFocus?.focus?.(); }
  }
  function focusTitle() { $('#ntp-title').focus({ preventScroll: true }); }
  function switchTask(value) {
    task = value; step = 0; pendingTask = null;
    phase = task === 'intention' && state.intention && !state.draft ? 'saved' : 'edit';
    render(); $('.ntp-page-body').scrollTop = 0; focusTitle();
  }
  function render() {
    notice(); setError(storageError); $('.ntp-leave').hidden = true;
    const isIntro = task === 'arrival', item = INTRO[step];
    $('.ntp-scene').innerHTML = '<div><p class="ntp-topic-title">' + (isIntro ? '認識這座小島' : '教師的第一步') + '</p><p class="ntp-topic-subtitle">' + (isIntro ? '先認識這裡的陪伴方式，再依自己的步調開始。' : '留下一句初心，讓未來的自己可以回頭看看。') + '</p></div>';
    root.querySelectorAll('.ntp-nav-item').forEach(button => { if (button.dataset.action === task) button.setAttribute('aria-current', 'page'); else button.removeAttribute('aria-current'); });
    $('.ntp-storage-note').textContent = options.demo ? '示範模式：只在本次頁面暫存，不會改寫一般紀錄。' : '文字只保存在這個瀏覽器，不會上傳；不會同步到其他裝置。';
    if (isIntro) {
      $('.ntp-main').innerHTML = '<p class="ntp-eyebrow">' + item.tag + '</p><h1 id="ntp-title" tabindex="-1">' + item.title + '</h1><p id="ntp-subtitle" class="ntp-subtitle">' + item.text + '</p><div class="ntp-notes">' + item.cards.map(([title, text]) => '<article class="ntp-note"><h2>' + title + '</h2><p>' + text + '</p></article>').join('') + '</div>';
      $('.ntp-footer').innerHTML = '<button type="button" class="ntp-secondary" data-action="back"' + (step === 0 ? ' disabled' : '') + '>上一步</button><span class="ntp-step" aria-label="第 ' + (step + 1) + ' 頁，共 4 頁">' + (step + 1) + ' / 4</span><button type="button" class="ntp-primary" data-action="next">' + (step === 3 ? '完成新手介紹' : '繼續') + '</button>';
    } else if (phase === 'saved') {
      $('.ntp-main').innerHTML = '<p class="ntp-eyebrow">教師的第一步</p><h1 id="ntp-title" tabindex="-1">把這份初心，好好收著</h1><p id="ntp-subtitle" class="ntp-subtitle">它不必一直相同。以後的你，也可以寫下新的想法。</p><blockquote class="ntp-saved"></blockquote><p class="ntp-saved-date"></p>';
      $('.ntp-saved').textContent = state.intention.text;
      $('.ntp-saved-date').textContent = '已儲存於 ' + new Intl.DateTimeFormat('zh-TW', { timeZone: 'Asia/Taipei', dateStyle: 'medium' }).format(new Date(state.intention.savedAt));
      $('.ntp-footer').innerHTML = '<button type="button" class="ntp-secondary" data-action="edit">再寫一點</button>' + (options.standalone ? '' : '<button type="button" class="ntp-primary" data-action="close">收好這份初心</button>');
    } else {
      $('.ntp-main').innerHTML = '<p class="ntp-eyebrow">教師的第一步</p><h1 id="ntp-title" tabindex="-1">你為什麼想當老師？</h1><p id="ntp-subtitle" class="ntp-subtitle">留一句送給未來的自己，寫下最初想成為老師的一件事。</p><form class="ntp-form" novalidate><label for="ntp-answer">我的教師初心</label><textarea class="ntp-answer" id="ntp-answer" maxlength="2000" rows="3" placeholder="我想成為老師，因為……" aria-describedby="ntp-hint ntp-count"></textarea><div class="ntp-answer-meta"><p id="ntp-hint">一句話就可以，沒有標準答案。</p><p id="ntp-count">0 / 2,000</p></div><details class="ntp-prompts"><summary>還沒有頭緒時，可以想想</summary><ul><li>曾經有哪位老師，讓你覺得被理解？</li><li>你希望孩子在你的課堂，得到什麼？</li></ul></details></form>';
      const value = state.draft || state.intention?.text || ''; $('.ntp-answer').value = value; baseline = value; updateCount();
      $('.ntp-footer').innerHTML = '<button type="button" class="ntp-secondary" data-action="draft">儲存草稿</button><button type="button" class="ntp-primary" data-action="save">儲存初心</button>';
    }
    if (storageError) root.querySelectorAll('[data-action="save"],[data-action="draft"],[data-action="next"]').forEach(button => { if (button.dataset.action !== 'next' || step === 3) button.disabled = true; });
  }
  function updateCount() { if ($('.ntp-answer')) $('#ntp-count').textContent = $('.ntp-answer').value.length.toLocaleString('en-US') + ' / 2,000'; }
  function saveIntention() {
    const input = $('.ntp-answer'), text = input.value, error = validateIntention(text);
    if (error) { setError(error); input.setAttribute('aria-invalid', 'true'); input.focus(); return; }
    try {
      persist(completeIntention(state, text, new Date().toISOString(), uid()));
      baseline = text; phase = 'saved'; render(); emitActivity(); notice('初心已儲存。任務獎勵請回到成長手帳領取。'); focusTitle();
    } catch { setError('這次未能儲存，文字仍留在畫面上。請確認瀏覽器儲存空間後再試。'); }
  }
  function handleAction(event) {
    const button = event.target.closest('button[data-action]'); if (!button || button.disabled) return;
    const action = button.dataset.action; setError(storageError);
    if (action === 'close') return close();
    if (action === 'arrival' || action === 'intention') {
      if (action === task) return;
      if (dirty()) { pendingTask = action; $('.ntp-leave').hidden = false; $('[data-action="continue"]').focus(); return; }
      switchTask(action); return;
    }
    if (action === 'continue') { pendingTask = null; $('.ntp-leave').hidden = true; $('.ntp-answer')?.focus(); return; }
    if (action === 'discard') { if (pendingTask) switchTask(pendingTask); else close(true); return; }
    if (action === 'edit') { phase = 'edit'; render(); focusTitle(); return; }
    if (action === 'back') { step = Math.max(0, step - 1); render(); focusTitle(); return; }
    if (action === 'next') {
      if (step < 3) { step++; render(); focusTitle(); return; }
      try {
        persist(completeIntro(state, new Date().toISOString(), uid())); emitActivity();
        if (options.standalone) { switchTask('intention'); notice('新手介紹已完成。準備好時，可以留下一句教師初心。'); }
        else close(true);
      } catch { setError('這次未能保存完成紀錄，請稍後再試。'); }
    }
    if (action === 'save') saveIntention();
    if (action === 'draft') {
      try { persist({ ...state, draft: $('.ntp-answer').value }); baseline = $('.ntp-answer').value; notice('草稿已儲存。完成初心前，不會通知任務完成。'); } catch { setError('草稿未能儲存，請先保留畫面上的文字。'); }
    }
  }
  root.addEventListener('click', handleAction, { signal });
  root.addEventListener('input', event => { if (event.target.matches('.ntp-answer')) { updateCount(); event.target.removeAttribute('aria-invalid'); setError(storageError); notice(); } }, { signal });
  root.addEventListener('submit', event => { event.preventDefault(); saveIntention(); }, { signal });
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); }, { signal });
  const unload = event => { if (dialog.open && dirty()) { event.preventDefault(); event.returnValue = ''; } };
  window.addEventListener('beforeunload', unload, { signal });
  return {
    open(value = 'intention') {
      if (destroyed) throw Error('模組已卸載。');
      if (dialog.open) { dialog.focus(); return; }
      task = value === 'arrival' ? 'arrival' : 'intention'; step = 0; pendingTask = null; phase = task === 'intention' && state.intention && !state.draft ? 'saved' : 'edit';
      returnFocus = document.activeElement; render(); dialog.showModal(); focusTitle();
    },
    close: () => close(), getState: () => clone(state),
    // Reuse stable IDs when the host mounts after this page; the task engine deduplicates them.
    getActivities: () => ['arrival', 'intention'].map(t => activityFor(state, t, Boolean(options.demo))).filter(Boolean),
    destroy() { close(true); abort.abort(); root.replaceChildren(); root.classList.remove('ntp-root'); destroyed = true; }
  };
}
