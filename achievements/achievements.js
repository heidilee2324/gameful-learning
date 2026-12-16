import { CATEGORIES, FEATURES, BADGE_BY_ID, FEATURE_BY_ID, DEFAULT_FEATURES, rewardFor, destinationForBadge } from './achievements-data.js';
import { AchievementEngine, STORAGE_KEY, historyFromTasks, historyFromScenarios } from './achievements-engine.js';
import { emblem, icon } from './achievements-art.js';

const escapeHTML=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const formatDate=timestamp=>new Intl.DateTimeFormat('zh-TW',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).format(timestamp).replaceAll('/','.');
let instance=0;

class TeacherAchievements {
  constructor(root,options) {
    this.root=root; this.options=options; this.prefix=`teacher-badges-${++instance}`;
    this.storageKey=options.storageKey || STORAGE_KEY; this.taskStorageKey=options.taskStorageKey || 'teacher-tasks:journal:v1';this.scenarioStorageKey=options.scenarioStorageKey || 'teacher-tasks:scenarios:v1';
    this.category=options.category || 'care'; this.listeners=[]; this.toastIds=[]; this.dialogId=null; this.destroyed=false;
    this.navigating=false; this.navigationMessage='';
    this.root.classList.add('ab-root'); this.storage=null; let saved=null;
    if(!options.demo) {
      try { this.storage=options.storage || window.localStorage; saved=JSON.parse(this.storage.getItem(this.storageKey) || 'null'); }
      catch { this.storage=null; this.storageFailed=true; }
    }
    this.engine=new AchievementEngine({
      state:options.initialState || saved,enabledFeatures:options.enabledFeatures || DEFAULT_FEATURES,
      save:state=>{if(this.storage) {try {this.storage.setItem(this.storageKey,JSON.stringify(state));}catch {this.storageFailed=true;this.storage=null;}}},
      onChange:change=>this.changed(change)
    });
    this.renderShell(); this.bind(); this.render();
    if(!options.demo && options.importTaskHistory!==false) this.syncTaskHistory();
    if(options.history) this.engine.importHistory(options.history);
    // A visit to this page is not treated as a login. Only the verified host session can
    // enable automatic midnight/focus login recording, or call recordLogin directly.
    if(options.authenticated===true) this.setAuthenticated(true);
  }
  query(selector) {return this.root.querySelector(selector);}
  listen(target,name,callback) {target.addEventListener(name,callback);this.listeners.push(()=>target.removeEventListener(name,callback));}
  emit(name,detail) {this.root.dispatchEvent(new CustomEvent(name,{detail:{module:'teacher-badges',...detail},bubbles:true,composed:true}));}
  renderShell() {
    const p=this.prefix;
    this.root.innerHTML=`<section class="ab-shell" aria-label="成就收藏冊">
      <header class="ab-header"><div class="ab-heading"><span class="ab-header-mark">${icon('star')}</span><div><p class="ab-brand">師在不容易</p><h1 class="ab-title">成就收藏冊</h1></div></div><div class="ab-header-actions"><button class="ab-close" type="button" data-action="close" aria-label="收好成就收藏冊">${icon('close')}</button></div></header>
      <div class="ab-toolbar"><div class="ab-tabs" role="tablist" aria-label="徽章分類"></div></div>
      <main class="ab-ground" id="${p}-panel" role="tabpanel"><p class="ab-storage-note" hidden>目前無法在此瀏覽器保存進度，離開前請確認平台同步。</p><p class="ab-total" aria-live="polite"></p><p class="ab-context"></p><div class="ab-sections"></div><p class="ab-footer">${icon('leaf')}<span>照自己的步調，慢慢收藏。</span></p></main>
    </section>
    <dialog class="ab-dialog" aria-labelledby="${p}-detail-title"><div class="ab-paper"></div></dialog>
    <aside class="ab-toast" aria-label="新獲得的徽章" hidden></aside><p class="ab-sr ab-announcement" role="status" aria-live="polite"></p>`;
  }
  card(badge) {
    const feature=FEATURE_BY_ID[badge.feature];
    const status=badge.earned ? `${icon('check')}<span>已獲得</span>` : `<span>${Math.min(badge.count,badge.target)} / ${badge.target} ${badge.first?'次':feature.unit}</span>`;
    const spoken=badge.earned?'已獲得':`進度 ${Math.min(badge.count,badge.target)}，目標 ${badge.target}${badge.first?'次':feature.unit}`;
    return `<button type="button" class="ab-card ${badge.first?'ab-first-card ':''}${badge.earned?'ab-earned':''}" data-badge="${badge.id}" aria-label="${escapeHTML(badge.title)}，${spoken}，查看詳情" aria-haspopup="dialog" aria-expanded="${this.dialogId===badge.id}">${emblem(badge)}<span class="ab-card-copy"><span class="ab-card-name">${escapeHTML(badge.title)}</span><span class="ab-card-status">${status}</span></span></button>`;
  }
  render() {
    const focused=document.activeElement?.dataset?.badge;
    const visible=this.engine.getVisibleBadges();
    const categories=CATEGORIES.filter(c=>visible.some(b=>b.category===c.id));
    if(!categories.some(c=>c.id===this.category)) this.category=categories[0]?.id || '';
    const tabs=this.query('.ab-tabs');
    const focusedTab=document.activeElement?.dataset?.category;
    tabs.innerHTML=categories.map(c=>`<button type="button" class="ab-tab" role="tab" id="${this.prefix}-tab-${c.id}" data-category="${c.id}" aria-selected="${c.id===this.category}" aria-controls="${this.prefix}-panel" tabindex="${c.id===this.category?0:-1}">${c.name}</button>`).join('');
    const panel=this.query('.ab-ground');
    if(this.category) panel.setAttribute('aria-labelledby',`${this.prefix}-tab-${this.category}`);
    else panel.removeAttribute('aria-labelledby');
    if(focusedTab) this.query(`[data-category="${focusedTab}"]`)?.focus({preventScroll:true});
    const badges=visible.filter(b=>b.category===this.category);
    const first=badges.filter(b=>b.first), cumulative=badges.filter(b=>!b.first);
    const firstComplete=first.length>0 && first.every(b=>b.earned);
    const sections=[{id:'first',name:'首次紀念',badges:first},{id:'growth',name:'累積成長',badges:cumulative}];
    if(firstComplete) sections.reverse();
    this.query('.ab-sections').innerHTML=badges.length?sections.filter(s=>s.badges.length).map(s=>`<section class="ab-section" data-section="${s.id}" aria-labelledby="${this.prefix}-${s.id}"><h2 class="ab-section-title" id="${this.prefix}-${s.id}">${s.name}</h2><div class="ab-grid ${s.id==='first'?'ab-first-grid':''}">${s.badges.map(b=>this.card(b)).join('')}</div></section>`).join(''):'<p class="ab-empty">收藏冊準備好了。新的成長足跡，會在功能開放後加入這裡。</p>';
    const featureIds=[...new Set(badges.map(b=>b.feature))];
    const counts=featureIds.filter(id=>FEATURE_BY_ID[id].levels).map(id=>{
      const feature=FEATURE_BY_ID[id];
      return `${feature.name}累積 ${this.engine.state.records[id].length} ${feature.unit}${id==='login'?'・不必連續':''}`;
    });
    this.query('.ab-context').textContent=counts.join('　／　') || '每一小步，都值得被看見。';
    this.query('.ab-total').textContent=`本類已收藏 ${badges.filter(b=>b.earned).length} 枚`;
    this.query('.ab-storage-note').hidden=!this.storageFailed;
    if(this.dialogId) this.renderDetails();
    if(focused && !this.query('.ab-dialog').open) this.query(`[data-badge="${focused}"]`)?.focus({preventScroll:true});
  }
  renderDetails() {
    const badge=this.engine.getVisibleBadges().find(b=>b.id===this.dialogId);
    if(!badge) {this.closeDetails();return;}
    const feature=FEATURE_BY_ID[badge.feature], reward=badge.reward;
    const condition=badge.first ? (badge.feature==='novice'?'完成全部 6 項新手任務':badge.feature==='scenario'?'首次完成情境任務並閱讀回饋':`首次完成${feature.name}`) : badge.feature==='login'?`累積登入 ${badge.target} 天，不必連續` : badge.feature==='daily'?`累積完成 ${badge.target} 個每日任務，達標就計入` : badge.feature==='scenario'?`完成 ${badge.target} 個不同的情境任務並閱讀回饋` : badge.feature==='cocreate'?`成功發布 ${badge.target} 個新點子` : `累積儲存 ${badge.target} ${feature.unit}新${feature.name}`;
    const closeWasFocused=this.query('[data-action="close-dialog"]')===document.activeElement;
    this.query('.ab-paper').innerHTML=`<div class="ab-detail-head"><div><p class="ab-eyebrow">${badge.first?'首次紀念徽章':'累積成長徽章'}</p><h2 class="ab-detail-title" id="${this.prefix}-detail-title">${escapeHTML(badge.title)}</h2></div><button class="ab-close" type="button" data-action="close-dialog" aria-label="關閉徽章詳情">${icon('close')}</button></div>
      <div class="ab-detail-art ${badge.earned?'':'ab-unearned'}">${emblem(badge)}</div><p class="ab-message">${feature.message}</p>
      <section class="ab-detail-section"><h3>解鎖條件</h3><button type="button" class="ab-condition-link" data-action="navigate-task" aria-label="${escapeHTML(condition)}，前往${escapeHTML(feature.name)}" aria-busy="${this.navigating}" ${this.navigating?'disabled':''}>${escapeHTML(this.navigating?`正在前往${feature.name}…`:condition)}</button><p class="ab-navigation-message" role="status" ${this.navigationMessage?'':'hidden'}>${escapeHTML(this.navigationMessage)}</p></section>
      <section class="ab-detail-section ab-detail-progress">${badge.earned?`<span class="ab-card-status">${icon('check')}已獲得</span><time class="ab-date" datetime="${new Date(badge.earned.earnedAt).toISOString()}">獲得日期 ${formatDate(badge.earned.earnedAt)}</time>`:`<span>目前進度 ${Math.min(badge.count,badge.target)} / ${badge.target} ${badge.first?'次':feature.unit}</span>`}</section>
      <section class="ab-detail-section"><h3>成就獎勵</h3><div class="ab-ticket-reward"><span class="ab-ticket-icon">${icon('ticket')}</span><div><strong>${escapeHTML(reward.name)} × 1</strong><p>小島日常小物 60%・精緻收藏品 30%・稀有主題物 10%</p></div></div></section>
      <p class="ab-inventory-status">每枚徽章限領一張成就抽獎券，可至成長手帳的「獎品抽選」查看券數並抽獎。</p>`;
    if(closeWasFocused) this.query('[data-action="close-dialog"]')?.focus({preventScroll:true});
  }
  openDetails(id) {
    const badge=this.engine.getVisibleBadges().find(b=>b.id===id); if(!badge) return;
    this.dialogId=id; this.navigationMessage=''; this.renderDetails();
    const dialog=this.query('.ab-dialog'); if(!dialog.open) dialog.showModal();
    this.root.querySelectorAll('[data-badge]').forEach(el=>el.setAttribute('aria-expanded',String(el.dataset.badge===id)));
    this.query('[data-action="close-dialog"]')?.focus({preventScroll:true});
  }
  closeDetails() {const dialog=this.query('.ab-dialog');if(dialog.open)dialog.close();}
  finishDetails() {
    const previous=this.dialogId;this.dialogId=null;
    this.root.querySelectorAll('[data-badge]').forEach(el=>el.setAttribute('aria-expanded','false'));
    if(!this.root.hidden) (this.query(`[data-badge="${previous}"]`) || this.query('.ab-tab[aria-selected="true"]'))?.focus({preventScroll:true});
  }
  async navigateToTask() {
    if(this.navigating || !this.dialogId) return false;
    const destination=destinationForBadge(this.dialogId);
    if(!destination) return false;
    this.navigating=true;this.navigationMessage='';this.renderDetails();
    try {
      let result=typeof this.options.onNavigate==='function' ? await this.options.onNavigate({...destination}) : false;
      if(this.destroyed) return false;
      if(result!==true && result?.handled!==true) {
        const request=new CustomEvent('teacher-badges:navigate',{detail:{module:'teacher-badges',destination:{...destination}},bubbles:true,composed:true,cancelable:true});
        this.root.dispatchEvent(request);
        result=request.defaultPrevented;
      }
      if(result!==true && result?.handled!==true) {
        this.navigationMessage=this.options.demo?'此功能入口尚未連結；目前可先試用每日任務與新手任務的跳轉。':'目前尚未連結此功能入口，請稍後再試。';
        return false;
      }
      const dialog=this.query('.ab-dialog');
      const closed=dialog.open?new Promise(resolve=>dialog.addEventListener('close',resolve,{once:true})):Promise.resolve();
      this.closeDetails();this.root.hidden=true;this.dismissToast();
      await closed;
      if(this.destroyed) return false;
      if(result?.scrollTarget instanceof HTMLElement && result.scrollTarget.isConnected) result.scrollTarget.scrollIntoView({block:'start',behavior:'auto'});
      if(result?.focusTarget instanceof HTMLElement && result.focusTarget.isConnected) result.focusTarget.focus({preventScroll:true});
      this.emit('teacher-badges:navigated',{destination:{...destination}});
      return true;
    } catch {
      this.navigationMessage='目前無法開啟此功能，請稍後再試。';
      return false;
    } finally {
      this.navigating=false;
      if(!this.destroyed && this.query('.ab-dialog').open) {
        this.renderDetails();this.query('.ab-condition-link')?.focus({preventScroll:true});
      }
    }
  }
  changed({state,earned,source}) {
    if(this.destroyed) return;
    this.render();
    const ticketResults=[];
    for(const id of earned) {
      const badge=BADGE_BY_ID[id],reward=state.inventory[rewardFor(badge).id];
      let ticket=null;
      try {ticket=this.options.onEarn?.({badgeId:id,reward,source}) || null;} catch {}
      ticketResults.push({badgeId:id,granted:!!ticket});
      this.emit('teacher-badges:earned',{id:`badge:${id}`,badgeId:id,earnedAt:state.unlocks[id].earnedAt,reward,ticket,historical:source==='history'});
    }
    if(earned.length) this.notify(earned,source,ticketResults);
    this.emit('teacher-badges:changed',{earned,source});
  }
  notify(ids,source,ticketResults=[]) {
    this.toastIds=[...new Set([...this.toastIds,...ids])];
    this.toastSource=source;clearTimeout(this.toastDelay);
    this.toastDelay=setTimeout(()=>{
      if(this.destroyed) return;
      const all=this.toastIds, badge=BADGE_BY_ID[all[all.length-1]], granted=ticketResults.every(item=>item.granted);
      if(!badge) return;
      const title=source==='history'?`補收到 ${all.length} 枚徽章${granted?'與抽獎券':'（抽獎券尚未同步）'}`:all.length>1?`獲得 ${all.length} 枚徽章${granted?'與抽獎券':'（抽獎券尚未同步）'}`:`已獲得徽章${granted?'與抽獎券':'（抽獎券尚未同步）'}`;
      this.query('.ab-toast').innerHTML=`<div class="ab-toast-art">${emblem(badge)}${granted?`<span class="ab-toast-ticket">${icon('ticket')}</span>`:''}</div><div class="ab-toast-copy"><p class="ab-toast-title">${title}</p><p class="ab-toast-name">${escapeHTML(badge.title)}</p></div><button type="button" class="ab-toast-detail" data-toast-badge="${badge.id}">查看詳情</button><button type="button" class="ab-toast-dismiss" data-action="dismiss-toast" aria-label="關閉獲得提示">${icon('close')}</button>`;
      this.query('.ab-toast').hidden=false;this.query('.ab-announcement').textContent=`${title}。${badge.title}`;
      clearTimeout(this.toastTimer);this.toastTimer=setTimeout(()=>this.dismissToast(),9000);
    },200);
  }
  dismissToast() {
    const wasFocused=this.query('.ab-toast')?.contains(document.activeElement);
    this.query('.ab-toast').hidden=true;this.toastIds=[];clearTimeout(this.toastTimer);
    if(wasFocused && !this.root.hidden) this.query('.ab-tab[aria-selected="true"]')?.focus({preventScroll:true});
  }
  pull() {
    if(!this.storage) return;
    try {this.engine.mergeState(JSON.parse(this.storage.getItem(this.storageKey) || 'null'),{commit:false});}catch{}
  }
  recordActivity(event) {this.pull();return this.engine.recordActivity(event);}
  recordDailyCompletion(detail) {this.pull();return this.engine.recordDailyCompletion(detail);}
  recordLogin(detail) {
    this.pull();
    if(detail?.verified===true && this.engine.timestamp(detail.occurredAt ?? Date.now()) && !this.engine.enabled.has('login')) this.engine.setEnabledFeatures([...this.engine.enabled,'login']);
    return this.engine.recordLogin(detail);
  }
  importHistory(history,options) {this.pull();return this.engine.importHistory(history,options);}
  syncTaskHistory({source='history'}={}) {
    if(!this.storage) return;
    try {const state=JSON.parse(this.storage.getItem(this.taskStorageKey) || 'null');if(state)this.importHistory(historyFromTasks(state),{source});}catch{}
    try {const state=JSON.parse(this.storage.getItem(this.scenarioStorageKey) || 'null');if(state)this.importHistory(historyFromScenarios(state),{source});}catch{}
  }
  setAuthenticated(authenticated) {
    this.authenticated=authenticated===true;clearTimeout(this.loginTimer);
    if(!this.authenticated) return;
    this.recordLogin({verified:true});
    const now=Date.now(),next=(Math.floor((now+8*3600000)/86400000)+1)*86400000-8*3600000;
    this.loginTimer=setTimeout(()=>this.setAuthenticated(this.authenticated),Math.max(100,next-now+100));
  }
  bind() {
    this.listen(this.query('.ab-tabs'),'keydown',event=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
      const tabs=[...this.root.querySelectorAll('.ab-tab')];if(!tabs.length)return;
      event.preventDefault();
      const index=tabs.findIndex(tab=>tab.dataset.category===this.category);
      const next=event.key==='Home'?0:event.key==='End'?tabs.length-1:(index+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
      this.category=tabs[next].dataset.category;this.render();
      this.query(`[data-category="${this.category}"]`)?.focus();
    });
    this.listen(this.root,'click',event=>{
      const button=event.target.closest('button');if(!button || !this.root.contains(button))return;
      if(button.dataset.category) {this.category=button.dataset.category;this.render();this.query(`[data-category="${this.category}"]`)?.focus({preventScroll:true});}
      else if(button.dataset.badge) this.openDetails(button.dataset.badge);
      else if(button.dataset.toastBadge) {const id=button.dataset.toastBadge;this.dismissToast();this.openDetails(id);}
      else if(button.dataset.action==='close') this.close();
      else if(button.dataset.action==='close-dialog') this.closeDetails();
      else if(button.dataset.action==='navigate-task') this.navigateToTask();
      else if(button.dataset.action==='dismiss-toast') this.dismissToast();
    });
    const dialog=this.query('.ab-dialog');
    this.listen(dialog,'click',event=>{const r=dialog.getBoundingClientRect();if(event.target===dialog && (event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom))this.closeDetails();});
    this.listen(dialog,'close',()=>this.finishDetails());
    this.listen(window,'teacher-tasks:activity',event=>{if(event.detail?.demo && !this.options.demo)return;this.recordActivity(event.detail);});
    this.listen(window,'teacher-badges:activity',event=>this.recordActivity(event.detail));
    this.listen(window,'teacher-tasks:completed',event=>{if(event.detail?.demo && !this.options.demo)return;this.recordDailyCompletion(event.detail);});
    this.listen(window,'teacher-tasks:reward-claimed',event=>{if(event.detail?.demo && !this.options.demo)return;this.recordDailyCompletion(event.detail);});
    this.listen(window,'teacher-tasks:changed',event=>{if(event.detail?.demo && !this.options.demo)return;this.syncTaskHistory({source:'activity'});});
    this.listen(window,'teacher-badges:login',event=>this.recordLogin(event.detail));
    this.listen(window,'focus',()=>{if(this.authenticated)this.setAuthenticated(true);this.syncTaskHistory();});
    this.listen(window,'storage',event=>{if(event.key===this.storageKey){try{this.engine.mergeState(JSON.parse(event.newValue || 'null'),{commit:false});this.render();}catch{}}else if(event.key===this.taskStorageKey || event.key===this.scenarioStorageKey)this.syncTaskHistory();});
    this.listen(document,'visibilitychange',()=>{if(document.visibilityState==='visible' && this.authenticated)this.setAuthenticated(true);});
    this.listen(this.query('.ab-toast'),'pointerenter',()=>clearTimeout(this.toastTimer));
    this.listen(this.query('.ab-toast'),'focusin',()=>clearTimeout(this.toastTimer));
  }
  setEnabledFeatures(ids) {return this.engine.setEnabledFeatures(ids);}
  open() {this.root.hidden=false;this.syncTaskHistory();this.render();this.query('.ab-tab[aria-selected="true"]')?.focus({preventScroll:true});}
  close() {this.closeDetails();this.root.hidden=true;this.emit('teacher-badges:closed',{});this.options.onClose?.();}
  getState() {return this.engine.getState();}
  getInventory() {return structuredClone(Object.values(this.engine.state.inventory));}
  destroy() {this.destroyed=true;this.closeDetails();this.listeners.forEach(remove=>remove());for(const timer of [this.toastDelay,this.toastTimer,this.loginTimer])clearTimeout(timer);this.root.replaceChildren();this.root.classList.remove('ab-root');}
}

export function mountTeacherAchievements(root,options={}) {
  if(!(root instanceof HTMLElement))throw new TypeError('mountTeacherAchievements requires a root HTMLElement.');
  const collection=new TeacherAchievements(root,options);
  return Object.freeze(Object.fromEntries(['open','close','destroy','recordActivity','recordDailyCompletion','recordLogin','importHistory','setEnabledFeatures','setAuthenticated','getState','getInventory','openDetails'].map(name=>[name,collection[name].bind(collection)])));
}
