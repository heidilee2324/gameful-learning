import { NOVICE_TASKS, DAILY_POOL, DAILY_ONCE, TASK_EVENTS, RAFFLE_ODDS, RAFFLE_PRIZES } from './daily-tasks-data.js';
import { TaskEngine, STORAGE_KEY, REWARDS, makeDemoState, nextResetAt } from './daily-tasks-engine.js';



export { TASK_EVENTS } from './daily-tasks-data.js';
const escapeHTML = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const formatDate = timestamp => new Intl.DateTimeFormat('zh-TW', { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(timestamp)).replaceAll('/', '.');
let moduleSequence = 0;
const ICONS = {
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  conversation: '<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l-3 2V11.5A8.5 8.5 0 0 1 9.5 3h3a8.5 8.5 0 0 1 8.5 8.5Z"/><path d="M6 9h10M6 13h7"/>',
  weather: '<path d="M16 3v2m5 3-1.5 1M8 4l1 2M3 9l2 1"/><path d="M13 12a4 4 0 1 1 6 3"/><path d="M8 20a4 4 0 1 1 1-7 5 5 0 0 1 9 3 3 3 0 0 1-1 4Z"/>',
  sparkles: '<path d="m12 3 2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2Z"/><path d="M21 2v4m-2-2h4M3 19v3m-1.5-1.5h3"/>',
  bulb: '<path d="M9 18h6m-5 3h4M8.5 14.5a6 6 0 1 1 7 0c-.8.7-1.5 1.5-1.5 3.5h-4c0-2-.7-2.8-1.5-3.5Z"/>',
  book: '<path d="M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1m0-15c3-2 6-2 9-1v15c-3-1-6-1-9 1Zm-6 3h3m-3 4h3m6-4h3m-3 4h3"/>',
  leaf: '<path d="M20 3C9 2 3 7 5 14s14 8 15-11Z"/><path d="M4 21c2-5 5-8 11-12"/>',
  pencil: '<path d="m15 4 5 5M4 20l4-1L21 6a2.1 2.1 0 0 0-3-3L5 16Zm0 0h10m-7-3 2 2"/>',
  island: '<path d="M3 20c4-3 14-3 18 0M12 18V8m0 0C7 7 6 4 6 4s5-1 6 4Zm0 0c0-4 5-5 5-5s1 4-5 5Zm0 0c4-1 7 1 7 1s-3 3-7-1"/>',
  shirt: '<path d="m8 3-6 4 3 5 3-2v11h8V10l3 2 3-5-6-4c-1 3-7 3-8 0Z"/>',
  game: '<path d="M7 7h10c3 0 5 11 2 12-2 1-4-3-4-3H9s-2 4-4 3C2 18 4 7 7 7Z"/><path d="M8 10v5m-2.5-2.5h5m5-1h.01m2 2h.01"/>'
};
function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.sparkles}</svg>`;
}
function plant(stage, index = 0) {
  const tall = stage !== 'seedling';
  const head = stage === 'flower'
    ? `<g class="ttm-flower-head">${[0,72,144,216,288].map(angle => `<ellipse class="ttm-petal" cx="64" cy="23" rx="12" ry="18" transform="rotate(${angle} 64 40)"/>`).join('')}<circle class="ttm-flower-center" cx="64" cy="40" r="9"/></g>`
    : stage === 'bud'
      ? '<path class="ttm-bud-head" d="M64 33C43 43 49 65 63 68c18-1 21-25 1-35Z"/><path class="ttm-leaf" d="M52 61q12 9 24-1-1 17-13 12-8 0-11-11Z"/>'
      : '';
  return `<span class="ttm-plant ${index % 2 ? 'is-golden' : ''}" aria-hidden="true"><svg viewBox="0 0 128 136" fill="none"><ellipse class="ttm-earth" cx="64" cy="123" rx="48" ry="9"/><path class="ttm-stem" d="M63 123q-3-21 1-${tall ? '66' : '35'}"/><path class="ttm-leaf" d="M63 103C40 106 34 88 35 85c19-3 27 5 28 18Z"/><path class="ttm-leaf" d="M64 92C84 94 92 76 91 74 72 73 65 80 64 92Z"/>${head}</svg></span>`;
}

class TeacherTaskJournal {
  constructor(root, options) {
    this.root = root;
    this.options = options;
    this.prefix = `teacher-tasks-${++moduleSequence}`;
    this.activeTab = 'newbie';
    this.viewOriginalRoute = false;
    this.destroyed = false;
    this.dialogTask = null;
    this.timers = new Set();
    this.eventListeners = [];
    this.storageKey = options.storageKey || STORAGE_KEY;
    this.root.classList.add('ttm-root');
    this.storage = null;
    let saved;
    if (!options.demo) {
      try { this.storage = options.storage || window.localStorage; saved = JSON.parse(this.storage.getItem(this.storageKey) || 'null'); }
      catch { saved = null; }
    }
    this.engine = new TaskEngine({
      state: options.demo ? makeDemoState(options.previewView) : saved,
      rewards: options.rewards || REWARDS,
      save: state => { if (this.storage && !options.demo) { try { this.storage.setItem(this.storageKey, JSON.stringify(state)); } catch { this.storage = null; } } },
      onReward: reward => queueMicrotask(() => { if (!this.destroyed) this.emit(TASK_EVENTS.reward, reward); }),
      onComplete: completion => queueMicrotask(() => { if (!this.destroyed) this.emit(TASK_EVENTS.complete, completion); })
    });
    this.renderChrome();
    this.activeTab = options.demo && options.previewView === 'album' ? 'newbie' : options.demo && options.previewView === 'daily' ? 'daily' : this.engine.allNoviceClaimed() ? 'daily' : 'newbie';
    this.render();
    this.bindEvents();
    this.scheduleReset();
  }

  query(selector) { return this.root.querySelector(selector); }
  emit(name, detail) { this.root.dispatchEvent(new CustomEvent(name, { detail: { module: 'teacher-tasks', demo: this.options.demo === true, ...detail }, bubbles: true, composed: true })); }
  later(fn, delay) {
    const timer = setTimeout(() => { this.timers.delete(timer); if (!this.destroyed) fn(); }, delay);
    this.timers.add(timer); return timer;
  }
  listen(target, event, callback) { target.addEventListener(event, callback); this.eventListeners.push(() => target.removeEventListener(event, callback)); }

  renderChrome() {
    const p = this.prefix;
    this.root.innerHTML = `<section class="ttm-shell" aria-label="任務手帳">
      <header class="ttm-header"><div><p class="ttm-brand">師在不容易</p><h1 class="ttm-title">成長手帳</h1></div><div class="ttm-header-actions"><span class="ttm-ticket-count" aria-live="polite">🎟 抽獎券 <b data-ticket-count>0</b></span><button class="ttm-close" type="button" data-action="close" aria-label="關閉任務頁，返回小島">${icon('close')}</button></div></header>
      <nav class="ttm-tabs" role="tablist" aria-label="任務分頁"><button class="ttm-tab" id="${p}-tab-newbie" type="button" role="tab" data-tab="newbie" aria-controls="${p}-newbie" aria-selected="true">新手任務</button><button class="ttm-tab" id="${p}-tab-daily" type="button" role="tab" data-tab="daily" aria-controls="${p}-daily" aria-selected="false">每日任務</button><button class="ttm-tab" id="${p}-tab-raffle" type="button" role="tab" data-tab="raffle" aria-controls="${p}-raffle" aria-selected="false">獎品抽選</button></nav>
      <main class="ttm-ground"><section id="${p}-newbie" role="tabpanel" aria-labelledby="${p}-tab-newbie" class="ttm-newbie-panel"></section><section id="${p}-daily" role="tabpanel" aria-labelledby="${p}-tab-daily" class="ttm-daily-panel" hidden></section><section id="${p}-raffle" role="tabpanel" aria-labelledby="${p}-tab-raffle" class="ttm-raffle-panel" hidden></section><div class="ttm-grass-edge" aria-hidden="true"><span>〃</span><span>·</span><span>〃</span><span>·</span><span>〃</span></div></main>
      <div class="ttm-floats" aria-hidden="true"></div><p class="ttm-toast" role="status" hidden></p><p class="ttm-sr" role="status" aria-live="polite"></p>
      <dialog class="ttm-dialog" aria-labelledby="${p}-dialog-title"><div class="ttm-paper"><span class="ttm-paper-holes" aria-hidden="true"></span><p class="ttm-eyebrow ttm-dialog-kind"></p><h2 class="ttm-dialog-title" id="${p}-dialog-title"></h2><section class="ttm-detail-section"><h3>任務內容</h3><p class="ttm-description"></p></section><section class="ttm-detail-section"><h3>從哪裡進行</h3><p class="ttm-location"></p></section><div class="ttm-detail-footer"><span class="ttm-dialog-progress"></span><span class="ttm-dialog-reward"></span></div></div></dialog>
    </section>`;
  }

  render(newBloomId = null) {
    this.renderNewbie(newBloomId);
    this.renderDaily();
    this.renderRaffle();
    this.updateTabState();
    this.refreshDialog();
  }

  renderNewbie(newBloomId = null) {
    const panel = this.query('.ttm-newbie-panel');
    if (this.engine.allNoviceClaimed() && !this.viewOriginalRoute) {
      const ordered = [...NOVICE_TASKS].sort((a,b) => this.engine.state.novice[a.id].completedAt - this.engine.state.novice[b.id].completedAt);
      panel.innerHTML = `<div class="ttm-album-head"><div><p class="ttm-eyebrow">每一步，都值得留下</p><h2 class="ttm-heading">我的成長紀念冊</h2></div><button type="button" class="ttm-route-link" data-action="original-route">查看原本路線</button></div><div class="ttm-timeline" aria-label="依實際完成順序排列的任務紀念">${ordered.map((task,i) => `<article class="ttm-memory">${plant('flower',i)}<div><h3 class="ttm-memory-title">${escapeHTML(task.title)}</h3><div class="ttm-memory-meta"><span class="ttm-memory-seal">完成</span><time datetime="${new Date(this.engine.state.novice[task.id].completedAt).toISOString()}">${formatDate(this.engine.state.novice[task.id].completedAt)}</time></div></div></article>`).join('')}</div>`;
      return;
    }
    panel.innerHTML = `<div class="ttm-section-head"><div><p class="ttm-eyebrow">照自己的步調，慢慢往前</p><h2 class="ttm-heading">讓第一朵花，從這裡開始</h2></div>${this.engine.allNoviceClaimed() ? '<button type="button" class="ttm-route-link" data-action="album">回到紀念冊</button>' : ''}</div><div class="ttm-garden"><svg class="ttm-trail" viewBox="0 0 800 620" preserveAspectRatio="none" aria-hidden="true"><path class="ttm-trail-main" d="M190 90C310 105 490 90 610 90C755 90 755 300 610 300C470 300 330 300 190 300C45 300 45 510 190 510C330 510 470 510 610 510"/><path class="ttm-trail-dots" d="M190 90C310 105 490 90 610 90C755 90 755 300 610 300C470 300 330 300 190 300C45 300 45 510 190 510C330 510 470 510 610 510"/></svg><div class="ttm-nodes">${NOVICE_TASKS.map((task,i) => {
      const state = this.engine.state.novice[task.id];
      const claimed = Number.isFinite(state?.claimedAt);
      const ready = !!state && !claimed;
      const stage = claimed ? 'flower' : ready ? 'bud' : 'seedling';
      return `<div class="ttm-node${newBloomId === task.id ? ' ttm-new-bloom' : ''}"><button class="ttm-node-open" type="button" data-open-novice="${task.id}" aria-label="${escapeHTML(task.title)}，${claimed ? '已完成並領獎' : ready ? '已達成，可領獎' : '尚未完成'}，查看詳情">${plant(stage,i)}<span class="ttm-node-name">${escapeHTML(task.title)}</span></button>${ready ? `<button class="ttm-node-claim" type="button" data-claim-novice="${task.id}" aria-label="領取${escapeHTML(task.title)}的獎勵">領取獎勵</button>` : ''}${claimed ? `<span class="ttm-node-stamp" aria-hidden="true">完成</span><time class="ttm-node-date" datetime="${new Date(state.completedAt).toISOString()}">${formatDate(state.completedAt)}</time>` : ''}</div>`;
    }).join('')}</div><span class="ttm-stone ttm-stone-one"></span><span class="ttm-stone ttm-stone-two"></span></div>`;
  }

  dailyMarkup(instance) {
    const task = this.engine.template(instance), claimed = Number.isFinite(instance.claimedAt), ready = instance.current >= instance.target && !claimed;
    const title = instance.legacyClaim ? '今日已完成的任務' : task.title;
    return `<article class="ttm-task${claimed ? ' is-claimed' : ''}" data-instance="${instance.id}"><button class="ttm-icon-frame${ready ? ' is-ready' : ''}${claimed ? ' is-claimed' : ''}" type="button" data-daily-icon="${instance.id}" aria-label="${ready ? '領取獎勵：' : claimed ? '已領取獎勵，查看任務：' : '查看任務：'}${escapeHTML(title)}">${icon(task.icon)}${claimed ? '<span class="ttm-claimed-check" aria-hidden="true">✓</span>' : ''}</button><button class="ttm-task-open" type="button" data-open-daily="${instance.id}" aria-label="查看${escapeHTML(title)}的詳情"><span class="ttm-task-title">${escapeHTML(title)}</span><span class="ttm-task-state"><span class="ttm-task-progress">${instance.current}／${instance.target}</span>${claimed ? '<span class="ttm-claimed-label">已領取</span>' : ''}</span></button></article>`;
  }
  renderDaily() {
    const allClaimed=this.engine.state.daily.every(t=>Number.isFinite(t.claimedAt));
    this.query('.ttm-daily-panel').innerHTML=`<div class="ttm-section-head"><div><p class="ttm-eyebrow">一點點，就很好</p><h2 class="ttm-heading">今天，做一件小事</h2></div><p class="ttm-refresh-time">每日 3 項・06:00 更新</p></div><div class="ttm-list" aria-label="今天固定的三個每日任務">${this.engine.state.daily.map(t=>this.dailyMarkup(t)).join('')}</div>${allClaimed?'<p class="ttm-daily-finished" role="status">今天的三個任務都完成了，明天早上 6 點再來看看。</p>':''}`;
  }

  renderRaffle() {
    const count = source => this.engine.state.tickets.filter(ticket => ticket.source === source).length;
    const recent = [...this.engine.state.prizeInventory].reverse().slice(0, 8).map(item => {
      const prize = RAFFLE_PRIZES.find(row => row.id === item.itemId);
      if (!prize) return '';
      return `<article class="ttm-prize-item ttm-tier-${item.tier}"><span class="ttm-prize-icon">${prize.icon}</span><span>${escapeHTML(prize.name)}</span><small>${item.tier === 'common' ? '小島日常小物' : item.tier === 'rare' ? '精緻收藏品' : '稀有主題物'}</small></article>`;
    }).join('');
    const oddsMarkup = source => {
      const odds = RAFFLE_ODDS[source];
      return `<div class="ttm-odds-row"><span>小島日常小物 <small>8 款</small></span><b>${Math.round(odds.common * 100)}%</b></div><div class="ttm-odds-row"><span>精緻收藏品 <small>7 款</small></span><b>${Math.round(odds.rare * 100)}%</b></div><div class="ttm-odds-row"><span>稀有主題物 <small>5 款</small></span><b>${Math.round(odds.epic * 100)}%</b></div>`;
    };
    this.query('.ttm-raffle-panel').innerHTML = `<div class="ttm-section-head"><div><p class="ttm-eyebrow">一張券，抽一份小島禮物</p><h2 class="ttm-heading">獎品抽選</h2><p class="ttm-page-description">先抽獎品級別，再從該級物品中等機率抽出一款。</p></div></div><div class="ttm-raffle-grid"><article class="ttm-raffle-card"><div class="ttm-raffle-card-head"><span class="ttm-raffle-stamp">每日</span><h3>每日任務抽獎券</h3></div><p class="ttm-ticket-balance">目前有 <strong>${count('daily')}</strong> 張</p><div class="ttm-odds-list">${oddsMarkup('daily')}</div><button class="ttm-draw-button" type="button" data-draw-source="daily" ${count('daily') ? '' : 'disabled'}>抽一張每日券</button></article><article class="ttm-raffle-card"><div class="ttm-raffle-card-head"><span class="ttm-raffle-stamp ttm-stamp-achievement">徽章</span><h3>成就徽章抽獎券</h3></div><p class="ttm-ticket-balance">目前有 <strong>${count('achievement')}</strong> 張</p><div class="ttm-odds-list">${oddsMarkup('achievement')}</div><button class="ttm-draw-button" type="button" data-draw-source="achievement" ${count('achievement') ? '' : 'disabled'}>抽一張徽章券</button></article></div><section class="ttm-prize-shelf"><div class="ttm-prize-shelf-head"><div><p class="ttm-eyebrow">抽中的禮物會收進這裡</p><h3>我的獎品</h3></div><span>${this.engine.state.prizeInventory.length} 件</span></div>${recent ? `<div class="ttm-prize-inventory">${recent}</div>` : '<p class="ttm-prize-empty">完成任務或成就解鎖抽獎券，來抽一份小島禮物吧。</p>'}</section>`;
  }

  updateTabState() {
    this.root.querySelectorAll('[data-tab]').forEach(button => {
      const selected = button.dataset.tab === this.activeTab;
      button.setAttribute('aria-selected', String(selected));
      button.tabIndex = selected ? 0 : -1;
    });
    this.query('.ttm-newbie-panel').hidden = this.activeTab !== 'newbie';
    this.query('.ttm-daily-panel').hidden = this.activeTab !== 'daily';
    this.query('.ttm-raffle-panel').hidden = this.activeTab !== 'raffle';
    this.query('[data-ticket-count]').textContent = this.engine.state.tickets.length;
  }
  selectTab(tab, focus = false) {
    if (!['newbie','daily','raffle'].includes(tab)) return;
    this.closeDetails();
    this.activeTab = tab;
    this.query('.ttm-floats').replaceChildren();
    this.updateTabState();
    if (focus) this.query(`[data-tab="${tab}"]`).focus();
  }

  bindEvents() {
    this.listen(this.root, 'click', event => {
      const target = event.target.closest('button');
      if (!target || !this.root.contains(target)) return;
      if (target.dataset.tab) this.selectTab(target.dataset.tab);
      else if (target.dataset.drawSource) this.drawTicket(target.dataset.drawSource);
      else if (target.dataset.openNovice) this.openDetails('novice', target.dataset.openNovice);
      else if (target.dataset.claimNovice) this.claimNovice(target.dataset.claimNovice, target);
      else if (target.dataset.openDaily) this.openDetails('daily', target.dataset.openDaily);
      else if (target.dataset.dailyIcon) {
        const task = this.engine.state.daily.find(t => t.id === target.dataset.dailyIcon);
        if (!task) return;
        if (task.current >= task.target && !Number.isFinite(task.claimedAt)) this.claimDaily(task.id, target);
        else this.openDetails('daily', task.id);
      } else if (target.dataset.action === 'close') this.close();
      else if (target.dataset.action === 'original-route') { this.viewOriginalRoute = true; this.renderNewbie(); }
      else if (target.dataset.action === 'album') { this.viewOriginalRoute = false; this.renderNewbie(); }
    });
    this.listen(this.query('.ttm-tabs'), 'keydown', event => {
      if (['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) {
        event.preventDefault();
        const tabs = ['newbie','daily','raffle'];
        const current = tabs.indexOf(this.activeTab);
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (current + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
        this.selectTab(tabs[next], true);
      }
    });
    const dialog = this.query('.ttm-dialog');
    this.listen(dialog, 'click', event => {
      const r = dialog.getBoundingClientRect();
      if (event.target === dialog && (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom)) this.closeDetails();
    });
    this.listen(dialog, 'cancel', event => { event.preventDefault(); this.closeDetails(); });
    this.listen(window, TASK_EVENTS.activity, event => this.recordActivity(event.detail));
    this.listen(window, TASK_EVENTS.open, event => this.open(event.detail));
    this.listen(window, 'focus', () => this.checkReset());
    this.listen(document, 'visibilitychange', () => { if (document.visibilityState === 'visible') this.checkReset(); });
    this.listen(window, 'storage', event => {
      if (this.options.demo || event.key !== this.storageKey || !event.newValue) return;
      try { this.engine.state = this.engine.restore(JSON.parse(event.newValue)); this.engine.rollover(); this.render(); }
      catch { /* Ignore unrelated or incomplete storage writes. */ }
    });
  }

  openDetails(scope, id) {
    if (this.checkReset()) return;
    const instance = scope === 'daily' ? this.engine.state.daily.find(task => task.id === id) : null;
    this.dialogTask = { scope, id };
    if (!this.refreshDialog()) return;
    const dialog = this.query('.ttm-dialog');
    if (this.dialogCloseTimer) { clearTimeout(this.dialogCloseTimer); this.timers.delete(this.dialogCloseTimer); }
    if (!dialog.open) dialog.showModal();
    requestAnimationFrame(() => { if (!this.destroyed && this.dialogTask) dialog.classList.add('is-visible'); });
  }
  refreshDialog() {
    if (!this.dialogTask) return false;
    const { scope, id } = this.dialogTask;
    const instance = scope === 'daily' ? this.engine.state.daily.find(t => t.id === id) : null;
    const task = scope === 'novice' ? NOVICE_TASKS.find(t => t.id === id) : instance && this.engine.template(instance);
    if (!task) { this.closeDetails(); return false; }
    const state = this.engine.state.novice[id];
    this.query('.ttm-dialog-kind').textContent = scope === 'novice' ? '新手任務' : '每日任務';
    this.query('.ttm-dialog-title').textContent = instance?.legacyClaim ? '今日已完成的任務' : task.title;
    this.query('.ttm-description').textContent = instance?.legacyClaim ? '這項今日任務已完成並領獎，完成紀錄已保留。' : task.description;
    this.query('.ttm-location').textContent = task.location;
    this.query('.ttm-dialog-progress').textContent = scope === 'daily' ? `任務進度 ${instance.current}／${instance.target}${Number.isFinite(instance.claimedAt) ? '・已領取' : ''}` : Number.isFinite(state?.claimedAt) ? '已完成並領獎' : state ? '已達成，於花苞旁領獎' : '尚未完成';
    this.query('.ttm-dialog-reward').textContent = scope === 'daily' ? '完成獎勵 🎟 抽獎券 1 張' : `獎勵 ✦ 成長點數 ${this.engine.rewards.novice}`;
    return true;
  }
  closeDetails(immediate = false) {
    const dialog = this.query('.ttm-dialog');
    if (!dialog?.open) return;
    this.dialogTask = null;
    dialog.classList.remove('is-visible');
    if (this.dialogCloseTimer) { clearTimeout(this.dialogCloseTimer); this.timers.delete(this.dialogCloseTimer); }
    if (immediate) dialog.close();
    else this.dialogCloseTimer = this.later(() => dialog.close(), 250);
  }

  floatReward(anchor, reward) {
    const r = anchor.getBoundingClientRect(), shell = this.query('.ttm-shell').getBoundingClientRect();
    const float = document.createElement('span');
    float.className = 'ttm-reward-float';
    float.textContent = reward.currency === 'raffle-ticket' ? '🎟 抽獎券 +1' : `✦ 成長點數 +${reward.amount}`;
    float.style.left = Math.max(8, Math.min(r.left - shell.left, shell.width - 180)) + 'px';
    float.style.top = Math.max(10, r.top - shell.top - 4) + 'px';
    this.query('.ttm-floats').append(float);
    this.later(() => float.remove(), 1400);
    this.query('.ttm-sr').textContent = reward.currency === 'raffle-ticket' ? '已獲得一張抽獎券。' : `已獲得 ${reward.amount} 成長點數。`;
  }
  claimNovice(id, anchor) {
    if (this.checkReset()) return;
    const reward = this.engine.claimNovice(id);
    if (!reward) return;
    this.floatReward(anchor, reward);
    this.renderNewbie(id);
    this.emitChanged();
    const followup = this.query(`[data-open-novice="${id}"]`) || this.query('[data-tab="newbie"]');
    followup.focus({ preventScroll: true });
  }
  claimDaily(id, anchor) {
    if (this.checkReset()) return;
    const reward = this.engine.claimDaily(id);
    if (!reward) return;
    this.floatReward(anchor, reward);
    this.renderDaily();
    this.renderRaffle();
    this.updateTabState();
    this.query(`[data-daily-icon="${id}"]`).focus({ preventScroll: true });
    this.emitChanged();
  }

  recordActivity(event) {
    this.checkReset();
    const result = this.engine.recordActivity(event);
    if (result.accepted && result.changed) { this.render(); this.scheduleReset(); this.emitChanged(); }
    return result;
  }
  emitChanged() { this.emit(TASK_EVENTS.change, { dayKey: this.engine.state.dayKey, noviceCompleted: Object.keys(this.engine.state.novice).length, noviceClaimed: Object.values(this.engine.state.novice).filter(t => Number.isFinite(t.claimedAt)).length, dailyIds: this.engine.state.daily.map(t => t.id) }); }
  checkReset() {
    const previousRewards = this.engine.state.rewards.length;
    if (!this.engine.rollover()) return false;
    this.closeDetails(true);
    this.render();
    this.scheduleReset();
    if (this.engine.state.rewards.length > previousRewards) this.toast('昨天達成的每日任務已折成抽獎券，今天也照自己的步調來。');
    this.emitChanged();
    return true;
  }
  scheduleReset() {
    clearTimeout(this.resetTimer);
    this.resetTimer = setTimeout(() => this.checkReset(), Math.max(100, nextResetAt(Date.now()) - Date.now() + 100));
  }
  toast(text) {
    const toast = this.query('.ttm-toast'); toast.textContent = text; toast.hidden = false;
    this.later(() => { toast.hidden = true; }, 4500);
  }
  open(request = {}) {
    const requestedView = ['daily','newbie','raffle'].includes(request?.view) ? request.view : null;
    this.closeDetails(true);
    this.root.hidden = false;
    this.checkReset();
    this.viewOriginalRoute = requestedView === 'newbie';
    this.activeTab = requestedView || (this.engine.allNoviceClaimed() ? 'daily' : 'newbie');
    this.render();
    this.query(`[data-tab="${this.activeTab}"]`).focus({ preventScroll: true });
  }
  close() {
    this.closeDetails(true);
    this.root.hidden = true;
    this.emit(TASK_EVENTS.close, {});
    this.options.onClose?.();
  }
  getState() { return this.engine.snapshot(); }
  grantTicket(source, sourceId) {
    const ticket = this.engine.grantTicket(source, sourceId);
    if (ticket) { this.renderRaffle(); this.updateTabState(); this.emit('teacher-tasks:ticket-granted', ticket); }
    return ticket;
  }
  drawTicket(source) {
    const result = this.engine.drawTicket(source);
    if (!result) return null;
    const tier = result.tier === 'epic' ? '稀有主題物' : result.tier === 'rare' ? '精緻收藏品' : '小島日常小物';
    this.renderRaffle();
    this.updateTabState();
    this.toast(`抽中了「${result.item.name}」！${tier}已收進獎品欄。`);
    this.emit('teacher-tasks:prize-drawn', result);
    this.emitChanged();
    return result;
  }
  destroy() {
    this.destroyed = true;
    clearTimeout(this.resetTimer);
    this.timers.forEach(clearTimeout);
    this.eventListeners.forEach(remove => remove());
    this.closeDetails(true);
    this.root.replaceChildren();
    this.root.classList.remove('ttm-root');
  }
}

export function mountTeacherTasks(root, options = {}) {
  if (!(root instanceof HTMLElement)) throw new TypeError('mountTeacherTasks requires a root HTMLElement.');
  const journal = new TeacherTaskJournal(root, options);
  return Object.freeze({
    open: request => journal.open(request),
    close: () => journal.close(),
    grantTicket: (source, sourceId) => journal.grantTicket(source, sourceId),
    recordActivity: event => journal.recordActivity(event),
    getState: () => journal.getState(),
    destroy: () => journal.destroy()
  });
}
