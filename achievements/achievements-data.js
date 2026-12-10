export const CATEGORIES = [
  { id:'care', name:'心情照顧與復原' },
  { id:'practice', name:'任務練習與遊戲成長' },
  { id:'teaching', name:'教學共創與資源' },
  { id:'support', name:'同儕交流支持' }
];

// 只啟用目前可與現有專案對接的項目。主平台完成其他功能後，以 enabledFeatures 開放。
export const DEFAULT_FEATURES = ['mood','daily','novice','scenario'];
export const FEATURES = [
  { id:'mood', category:'care', name:'心情紀錄', unit:'筆', icon:'weather', event:'mood.saved', unique:true, levels:[5,15,30,60], first:'第一筆心情', message:'願意看見感受，就是照顧自己的開始。', reward:'天氣', kind:'island' },
  { id:'events', category:'care', name:'事件整理', unit:'件', icon:'book', event:'event.saved', unique:true, levels:[3,10,20,30], first:'把經驗留在這裡', message:'那些走過的時刻，都值得被好好安放。', reward:'手帳', kind:'island' },
  { id:'intention', category:'care', name:'教師初心', unit:'次', icon:'sprout', event:'intention.saved', first:'記得最初的心情', message:'把最初的心意留下，陪伴往後的自己。', reward:'初心', kind:'avatar' },
  { id:'garden', category:'care', name:'成長花園', unit:'次', icon:'flower', event:'garden.flower-created', first:'第一朵復原花', message:'照自己的步調，讓成長慢慢開花。', reward:'花園', kind:'island' },
  { id:'memory', category:'care', name:'回憶收藏與星空樹洞', unit:'次', icon:'star', event:'memory.saved', first:'收藏一份溫暖', message:'把支持與鼓勵收好，需要時再回來看看。', reward:'星光', kind:'island' },
  { id:'selfcare', category:'care', name:'自我照顧', unit:'次', icon:'leaf', event:'selfcare.completed', first:'把時間留給自己', message:'願意照顧自己，也是一件值得紀念的事。', reward:'休息', kind:'avatar' },
  { id:'micro', category:'care', name:'微小成就', unit:'次', icon:'star', event:'achievement.saved', first:'看見一點微光', message:'今天做得不錯的小事，也是實實在在的努力。', reward:'微光', kind:'island' },
  { id:'login', category:'practice', name:'小島足跡', unit:'天', icon:'home', levels:[7,30,60,100], first:'初次來到這裡', message:'謝謝你願意回來，為自己留一點時間。', reward:'小島', kind:'island' },
  { id:'daily', category:'practice', name:'每日小步', unit:'個', icon:'checklist', levels:[5,15,30,60], first:'完成第一件小事', message:'一件件完成的小事，都在陪你慢慢往前。', reward:'小步', kind:'avatar' },
  { id:'scenario', category:'practice', name:'情境任務', unit:'個', icon:'scenario', event:'scenario.completed', unique:true, levels:[3,10,20,30], first:'勇敢試著回應', message:'每一次練習，都在替未來的自己多準備一點勇氣。', reward:'情境', kind:'island' },
  { id:'novice', category:'practice', name:'新手任務', unit:'次', icon:'flower', first:'第一段旅程', message:'第一段路已經走過，接著可以依自己的步調探索。', reward:'啟程', kind:'island' },
  { id:'game', category:'practice', name:'紓壓小遊戲', unit:'次', icon:'game', event:'minigame.completed', first:'休息一局也很好', message:'為自己留一小段輕鬆的時間。', reward:'遊戲', kind:'avatar' },
  { id:'island', category:'practice', name:'小島布置', unit:'次', icon:'home', event:'island.updated', first:'我的安心角落', message:'留下一處自己喜歡的風景。', reward:'布置', kind:'island' },
  { id:'avatar', category:'practice', name:'角色外觀', unit:'次', icon:'shirt', event:'avatar.updated', first:'今天喜歡的模樣', message:'選一個今天喜歡的樣子，陪自己出發。', reward:'造型', kind:'avatar' },
  { id:'ideas', category:'teaching', name:'教學題材發想', unit:'個', icon:'bulb', event:'lessonidea.saved', unique:true, levels:[3,10,20,30], first:'一個點子發芽了', message:'一個小小的構想，也能長成課堂裡的新風景。', reward:'靈感', kind:'island' },
  { id:'cocreate', category:'teaching', name:'共同發想', unit:'個', icon:'chat', event:'cocreation.published', unique:true, levels:[3,10,20,30], first:'分享第一個點子', message:'把新點子分享出去，讓教學有更多可能。', reward:'共創', kind:'avatar' },
  { id:'resources', category:'teaching', name:'教學資源收藏', unit:'次', icon:'book', event:'resource.saved', first:'口袋裡的一份靈感', message:'為下一堂課，留下一份可用的支持。', reward:'閱讀', kind:'island' },
  { id:'support', category:'support', name:'同儕交流支持', unit:'次', icon:'heart', event:'support.published', first:'讓支持被聽見', message:'一份願意分享的支持，也可能照亮另一個人。', reward:'陪伴', kind:'avatar' }
];

export const BADGES = FEATURES.flatMap(feature => [
  { id:`${feature.id}:first`, feature:feature.id, category:feature.category, title:feature.first, target:1, tier:0, first:true, icon:feature.icon },
  ...(feature.levels || []).map((target,i)=>({id:`${feature.id}:${target}`,feature:feature.id,category:feature.category,title:`${feature.name}・${target}${feature.unit}`,target,tier:i+1,first:false,icon:feature.icon}))
]);
export const FEATURE_BY_ID = Object.fromEntries(FEATURES.map(f=>[f.id,f]));
export const BADGE_BY_ID = Object.fromEntries(BADGES.map(b=>[b.id,b]));

// Semantic destinations for the island host, not guessed deployment URLs.
// The host resolves module/view to its actual panel or page in onNavigate.
export function destinationForBadge(badgeId) {
  const badge=BADGE_BY_ID[badgeId];
  if(!badge) return null;
  const feature=FEATURE_BY_ID[badge.feature];
  const taskViews={daily:'daily',novice:'newbie'};
  const view=taskViews[feature.id] || (feature.id==='scenario'?'list':feature.id==='mood'?'create':'main');
  return {badgeId:badge.id,feature:feature.id,module:taskViews[feature.id]?'teacher-tasks':feature.id,view,title:feature.name};
}

// 獎勵對應暫定；保留穩定 id，圖像與名稱可以替換，不會重發既有獎勵。
export function rewardFor(badge) {
  const feature = FEATURE_BY_ID[badge.feature];
  const suffix = ['紀念小物','葉芽小物','枝葉小物','花苞小物','花開小物'][badge.tier];
  return { id:`decoration:${badge.id}`, badgeId:badge.id, kind:feature.kind, name:`${feature.reward}${suffix}`, icon:feature.icon, tier:badge.tier, provisional:true };
}
