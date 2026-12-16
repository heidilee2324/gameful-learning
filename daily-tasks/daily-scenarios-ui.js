import { SCHOOL_LEVELS, SCENARIO_MODES, scenarioNode, scenarioFeedback } from './daily-scenarios-data.js';
import { scenarioComplete } from './daily-scenarios-state.js';
const esc = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const levelLabel = value => SCHOOL_LEVELS.find(level => level.id === value)?.label || '尚未選擇';
function avatar() { return '<span class="ttm-s-avatar" aria-hidden="true"><span class="ttm-s-shirt"></span><span class="ttm-s-face"><span class="ttm-s-eyes"></span><span class="ttm-s-mouth"></span></span><span class="ttm-s-hair"></span></span>'; }

export class ScenarioUI {
  constructor({ root, prefix, engine, beforeAction, onChange, onNotice, onClose = () => {} }) {
    Object.assign(this, { root, prefix, engine, beforeAction, onChange, onNotice, onClose });
    this.taskId = null;
    this.pendingId = null;
    this.listeners = [];
    this.destroyed = false;
    this.container = document.createElement('div');
    this.container.className = 'ttm-scenario-ui';
    this.container.innerHTML = `
      ${engine.sharedBank ? '' : `<dialog class="ttm-level-dialog" aria-labelledby="${prefix}-level-title">
        <div class="ttm-level-paper"><div class="ttm-s-toolbar"><p class="ttm-eyebrow">${engine.scenarioOnly ? '情境練習' : '每日任務'}</p><button type="button" class="ttm-s-close" data-s-action="close-level">稍後選擇</button></div>
          <h2 id="${prefix}-level-title">你在哪個教育現場？</h2><p class="ttm-level-description">選擇學段或類別，讓情境題更貼近你的日常。之後也可以更改。</p>
          <div class="ttm-level-options" role="radiogroup" aria-label="學段或類別">${SCHOOL_LEVELS.map(level => `<label class="ttm-s-choice"><input type="radio" name="${prefix}-level" value="${level.id}"><span>${level.label}</span></label>`).join('')}</div>
          <p class="ttm-level-change-note">更改只套用至下次新派發的情境任務，目前的題目與進度會保留。</p>
          <button type="button" class="ttm-s-primary ttm-level-save" data-s-action="save-level" disabled>儲存選擇</button>
        </div>
      </dialog>`}
      <dialog class="ttm-scenario-drawer" aria-labelledby="${prefix}-scenario-title">
        <div class="ttm-s-paper"><div class="ttm-s-toolbar"><p class="ttm-eyebrow">情境任務</p><button type="button" class="ttm-s-close" data-s-action="close" autofocus>關閉</button></div>
          <p class="ttm-s-meta"></p><h2 class="ttm-s-title" id="${prefix}-scenario-title"></h2>
          <div class="ttm-s-history" hidden></div><p class="ttm-s-background"></p>
          <div class="ttm-s-conversation" role="log" aria-label="情境對話" aria-live="polite"></div>
          <div class="ttm-s-next-row"><span class="ttm-s-dialogue-count"></span><button type="button" class="ttm-s-primary" data-s-action="reveal">繼續對話</button></div>
          <section class="ttm-s-answer" hidden><h3 class="ttm-s-question" id="${prefix}-scenario-question"></h3><p class="ttm-s-input-hint"></p>
            <div class="ttm-s-choices" role="radiogroup" aria-labelledby="${prefix}-scenario-question"></div>
            <textarea class="ttm-s-text" aria-labelledby="${prefix}-scenario-question" aria-describedby="${prefix}-scenario-hint" rows="3" maxlength="600" placeholder="我會對學生說……"></textarea>
            <div class="ttm-s-submit-row"><span id="${prefix}-scenario-hint">照自己的想法回答</span><button type="button" class="ttm-s-primary ttm-s-confirm" data-s-action="confirm" disabled>確認回答</button></div>
          </section>
          <section class="ttm-s-feedback" aria-label="本段參考回饋" hidden><h3>❧ 本段參考回應</h3><blockquote class="ttm-s-reference"></blockquote><h4>處理思路</h4><p class="ttm-s-reason"></p><h4>可以留意</h4><p class="ttm-s-caution"></p>
            <p class="ttm-s-alternative">這是一種參考做法，你也可以有不同的回應。</p>
            <div class="ttm-s-continue-row" hidden><span>這一段先練習到這裡</span><button type="button" class="ttm-s-primary" data-s-action="next">繼續情境</button></div>
            <p class="ttm-s-complete" hidden>✓ 本次情境任務已完成。關閉後，點發亮的圖示領取獎勵。</p>
          </section><p class="ttm-sr ttm-s-live" role="status" aria-live="polite"></p>
        </div>
      </dialog>`;
    root.append(this.container);
    this.drawer = this.q('.ttm-scenario-drawer');
    this.levelDialog = this.q('.ttm-level-dialog');
    this.listen(this.container, 'click', event => {
      const button = event.target.closest('button[data-s-action]');
      if (!button) return;
      const action = button.dataset.sAction;
      if (action === 'close') this.close();
      else if (action === 'close-level') this.closeLevel();
      else if (action === 'save-level') this.saveLevel();
      else this.act({ type: action });
    });
    this.listen(this.container, 'change', event => {
      if (!event.target.matches('input[type="radio"]')) return;
      if (this.levelDialog?.contains(event.target)) this.q('.ttm-level-save').disabled = false;
      else this.act({ type: 'choice', value: Number(event.target.value) }, false);
    });
    this.listen(this.q('.ttm-s-text'), 'input', event => this.act({ type: 'answer', value: event.target.value }, false));
    for (const dialog of [this.drawer, this.levelDialog].filter(Boolean)) {
      this.listen(dialog, 'cancel', event => { event.preventDefault(); dialog === this.drawer ? this.close() : this.closeLevel(); });
      this.listen(dialog, 'click', event => {
        const rect = dialog.getBoundingClientRect();
        if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) dialog === this.drawer ? this.close() : this.closeLevel();
      });
    }
  }
  q(selector) { return this.container.querySelector(selector); }
  listen(target, type, handler) { target.addEventListener(type, handler); this.listeners.push(() => target.removeEventListener(type, handler)); }
  requireLevel() { if (this.levelDialog && !this.engine.state.schoolLevel && !this.levelDialog.open) this.openLevel(); }
  openLevel(pendingId = null) {
    if (!this.levelDialog) return;
    if (this.beforeAction()) return;
    this.pendingId = pendingId;
    this.levelOpener = document.activeElement;
    this.q('.ttm-level-change-note').hidden = !this.engine.state.schoolLevel;
    for (const radio of this.levelDialog.querySelectorAll('input')) radio.checked = radio.value === this.engine.state.schoolLevel;
    this.q('.ttm-level-save').disabled = !this.engine.state.schoolLevel;
    if (!this.levelDialog.open) this.levelDialog.showModal();
  }
  saveLevel() {
    if (this.beforeAction()) return;
    const selected = this.levelDialog.querySelector('input:checked');
    if (!selected) return;
    const previous = this.engine.state.schoolLevel, pending = this.pendingId;
    if (!this.engine.setSchoolLevel(selected.value)) return;
    this.closeLevel();
    this.onChange();
    if (previous && previous !== selected.value) this.onNotice('已更新學段／類別，下次新派發的情境題會使用新的選擇。');
    if (pending) this.open(pending);
  }
  closeLevel() {
    this.pendingId = null;
    if (this.levelDialog?.open) this.levelDialog.close();
    if (this.levelOpener?.isConnected) this.levelOpener.focus({ preventScroll: true });
  }
  open(id) {
    if (this.beforeAction()) return;
    if (!this.engine.sharedBank && !this.engine.state.schoolLevel) { this.openLevel(id); return; }
    const session = this.engine.ensureScenario(id);
    if (!session) return;
    clearTimeout(this.closeTimer);
    this.opener = document.activeElement;
    this.taskId = id;
    this.render();
    if (!this.drawer.open) this.drawer.showModal();
    requestAnimationFrame(() => { if (!this.destroyed && this.drawer.open) this.drawer.classList.add('is-visible'); });
  }
  current() { return this.engine.scenarioOnly ? this.engine.getScenario(this.taskId) : this.engine.state.daily.find(task => task.id === this.taskId)?.scenario; }
  render() {
    const session = this.current();
    if (!session) { this.close(true); return; }
    const node = scenarioNode(session), branch = session.mode === 'branch', text = session.mode === 'text', confirmed = session.confirmed[session.step];
    this.q('.ttm-s-meta').textContent = `${this.engine.sharedBank ? '' : levelLabel(session.level) + '・'}${SCENARIO_MODES[session.mode]}${branch ? ` ${session.step + 1}／3` : ''}`;
    this.q('.ttm-s-title').textContent = node.title;
    this.q('.ttm-s-background').textContent = node.background;
    this.q('.ttm-s-conversation').innerHTML = node.lines.slice(0, session.revealed).map(item => `<div class="ttm-s-message ${item.kind}">${avatar()}<div class="ttm-s-message-copy"><span class="ttm-s-role">${esc(item.role)}</span><p class="ttm-s-bubble">${esc(item.text)}</p></div></div>`).join('');
    this.q('.ttm-s-next-row').hidden = session.revealed >= node.lines.length;
    this.q('.ttm-s-dialogue-count').textContent = `對話 ${session.revealed}／${node.lines.length}`;
    this.q('.ttm-s-answer').hidden = session.revealed < node.lines.length;
    this.q('.ttm-s-question').textContent = node.question;
    this.q('.ttm-s-input-hint').textContent = text ? '寫一句你想說的話就好，不必填寫姓名等個人資料。' : '先選擇一個做法，再按「確認回答」。';
    this.q('.ttm-s-choices').hidden = text;
    this.q('.ttm-s-choices').innerHTML = text ? '' : node.choices.map((choice, i) => `<label class="ttm-s-choice"><input type="radio" name="${this.prefix}-step-${session.step}" value="${i}" ${session.choices[session.step] === i ? 'checked' : ''} ${confirmed ? 'disabled' : ''}><span>${esc(choice)}</span></label>`).join('');
    const textarea = this.q('.ttm-s-text');
    textarea.hidden = !text; textarea.value = session.answer; textarea.readOnly = confirmed;
    this.updateConfirm();
    this.q('.ttm-s-feedback').hidden = !confirmed;
    const fb = scenarioFeedback(session);
    this.q('.ttm-s-reference').textContent = fb.reference; this.q('.ttm-s-reason').textContent = fb.reason; this.q('.ttm-s-caution').textContent = fb.caution;
    this.q('.ttm-s-continue-row').hidden = !(branch && confirmed && session.step < 2);
    this.q('.ttm-s-complete').hidden = !scenarioComplete(session);
    const task = this.engine.scenarioOnly ? null : this.engine.state.daily.find(item => item.id === this.taskId);
    this.q('.ttm-s-complete').textContent = this.engine.scenarioOnly ? '✓ 這次情境練習已完成，關閉後可回到清單選擇其他題目。' : Number.isFinite(task?.claimedAt) ? '✓ 本次情境任務已完成並領獎。' : '✓ 本次情境任務已完成。關閉後，點發亮的圖示領取獎勵。';
    const history = this.q('.ttm-s-history');
    const expanded = new Set([...history.querySelectorAll('details[open]')].map(item => item.dataset.step));
    history.hidden = !branch || session.step === 0;
    history.innerHTML = branch ? Array.from({ length: session.step }, (_, i) => {
      const old = scenarioNode(session, i), oldFb = scenarioFeedback(session, i);
      return `<details data-step="${i}" ${expanded.has(String(i)) ? 'open' : ''}><summary>查看第 ${i + 1} 段的情境與回饋</summary><p>${old.lines.map(item => esc(item.role + '：' + item.text)).join('<br>')}</p><p>你的選擇：${esc(old.choices[session.choices[i]])}</p><blockquote>${esc(oldFb.reference)}</blockquote><p>處理思路：${esc(oldFb.reason)}</p><p>可以留意：${esc(oldFb.caution)}</p></details>`;
    }).join('') : '';
  }
  updateConfirm() {
    const session = this.current();
    if (!session) return;
    const confirmed = session.confirmed[session.step];
    this.q('.ttm-s-confirm').disabled = confirmed || (session.mode === 'text' ? !session.answer.trim() : session.choices[session.step] === null);
    this.q('.ttm-s-confirm').textContent = confirmed ? '已確認回答' : '確認回答';
  }
  act(action, render = true) {
    if (this.beforeAction() || !this.drawer.open || !this.taskId) return;
    if (!this.engine.updateScenario(this.taskId, action)) return;
    if (render) this.render(); else this.updateConfirm();
    if (action.type === 'confirm') {
      this.q('.ttm-s-live').textContent = scenarioComplete(this.current()) ? '最後回饋已顯示，本次情境任務已完成。' : '本段回饋已顯示，可以繼續情境。';
      this.q('.ttm-s-feedback').scrollIntoView({ block: 'nearest' });
      this.onChange();
    } else if (action.type === 'next') {
      this.drawer.scrollTop = 0;
      this.q('[data-s-action="reveal"]').focus({ preventScroll: true });
    }
  }
  refresh() { if (this.drawer.open) this.render(); }
  close(immediate = false) {
    clearTimeout(this.closeTimer);
    if (!this.drawer.open && !this.taskId) return;
    this.drawer.classList.remove('is-visible');
    const finish = () => {
      if (this.drawer.open) this.drawer.close();
      const button = [...this.root.querySelectorAll('[data-open-daily]')].find(item => item.dataset.openDaily === this.taskId);
      if (button) button.focus({ preventScroll: true });
      else if (this.opener?.isConnected) this.opener.focus({ preventScroll: true });
      this.taskId = null;
      if (!this.destroyed) this.onClose();
    };
    if (immediate) finish(); else this.closeTimer = setTimeout(finish, 250);
  }
  closeAll() { this.close(true); this.closeLevel(); }
  destroy() { this.destroyed = true; this.closeAll(); this.listeners.forEach(remove => remove()); this.container.remove(); }
}
