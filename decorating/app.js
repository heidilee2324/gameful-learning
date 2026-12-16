const TASK_KEY='teacher-tasks:journal:v1';
const BADGE_KEY='teacher-badges:collection:v1';
const STORAGE_KEY='teacher-decorating:collection:v1';
const islandItems=[
  ['street-lantern','岸邊觀景燈柱','01_street_lantern.png','岸邊'],['snowman','冬日雪人夥伴','02_snowman.png','草地'],['signpost','島嶼指引木牌','03_signpost.png','山坡'],['campfire','暖黃營火小鍋爐','04_campfire.png','草地'],['fairy-pine','星光雪松','05_fairy_pine_tree.png','山坡'],['snowy-mushrooms','雪地小蘑菇','06_snowy_mushrooms.png','草地'],['cocoa-stall','暖心可可小舖','07_hot_cocoa_stall.png','小徑'],['wooden-sled','冬日木雪橇','08_wooden_sled.png','草地'],['letters','信件與包裹','09_letters_and_parcels.png','小屋旁'],['picnic-table','野餐木桌','10_picnic_table.png','草地'],['snow-igloo','雪屋小窩','11_snow_igloo.png','山坡'],['wishing-well','心願井','12_wishing_well.png','山坡'],['holly-planter','冬青花盆','13_holly_planter.png','草地'],['birdhouse','樹上的鳥屋','14_birdhouse.png','山坡'],['firewood','整齊柴薪','15_firewood_stack.png','小屋旁'],['reading-tent','暖陽閱讀帳篷','16_reading_tent.png','草地']
].map(([id,name,file,place])=>({id,name,place,kind:'island',rarity:'epic',src:`./assets/island/${file}`}));
const {species,rarityTiers,items:avatarItems}=globalThis.DecoratingCatalog;
const lottery=globalThis.DecoratingLottery;
const readJSON=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))||fallback;}catch{return fallback;}};
const saved=readJSON(STORAGE_KEY,{owned:[],acquired:[],equipped:{island:null,avatar:{}},draws:[]});
const state={owned:new Set(Array.isArray(saved.owned)?saved.owned:[]),acquired:Array.isArray(saved.acquired)?saved.acquired:[],equipped:{island:saved.equipped?.island||null,avatar:(saved.equipped?.avatar&&typeof saved.equipped.avatar==='object')?saved.equipped.avatar:{}},draws:Array.isArray(saved.draws)?saved.draws:[]};
let currentKind='island';
let currentSpecies='cat';
let selectedTicketSource='daily';
const $=selector=>document.querySelector(selector);
function currentCatalog(){
  if(currentKind==='island')return islandItems;
  return avatarItems.filter(item=>item.species===currentSpecies).map(item=>({...item,src:item.images['different-color']||Object.values(item.images)[0]}));
}
function drawCatalog(){return [...avatarItems.filter(item=>item.species===currentSpecies).map(item=>({...item,src:item.images['different-color']||Object.values(item.images)[0]})),...islandItems];}
function sourceName(source){return source==='daily'?'每日／新手任務':'成就徽章';}
function currentPools(source=selectedTicketSource){return lottery.pools(drawCatalog(),state.owned,rarityTiers,lottery.weights[source]);}
function syncKind(kind){
  if(!['island','avatar'].includes(kind))return;
  currentKind=kind;
  $('[data-kind]').value=kind;
  $('[data-animal-wrap]').hidden=kind!=='avatar';
}
function changeKind(kind){syncKind(kind);persistView();updateTickets();$('[data-result]').textContent=`正在查看${currentKind==='island'?'小島':'角色'}圖鑑；抽獎仍為目前夥伴與小島的混合獎池。`;}
function changeAnimal(id){
  if(!species.some(entry=>entry.id===id))return;
  currentSpecies=id;
  $('[data-animal]').value=id;
  persistView();updateTickets();
  $('[data-result]').textContent=`已切換為${species.find(entry=>entry.id===id).name}角色＋小島混合獎池。`;
}
function updateOdds(){
  $('[data-odds]').hidden=false;
  const pools=currentPools(),animal=species.find(entry=>entry.id===currentSpecies);
  $('[data-pool-title]').textContent=`${animal.name}角色＋小島混合獎池`;
  $('[data-odds-list]').innerHTML=rarityTiers.map(tier=>{
    const pool=pools.find(entry=>entry.id===tier.id);
    const total=drawCatalog().filter(item=>item.rarity===tier.id).length;
    const probability=pool?`${Number((pool.probability*100).toFixed(2))}%`:'0%';
    return `<li class="odds-tier rarity-${tier.id}"><span>${tier.name}<small>${tier.id}・${total} 款</small></span><strong>${probability}</strong><small>${pool?`尚有 ${pool.items.length} 款未獲得`:'已全部收藏'}</small></li>`;
  }).join('');
  const epic=pools.find(pool=>pool.id==='epic');
  const islandCount=epic?.items.filter(item=>item.kind==='island').length||0;
  const islandProbability=epic?Number((epic.probability*islandCount/epic.items.length*100).toFixed(2)):0;
  $('[data-odds-note]').textContent=pools.length?`任務券 common／rare／epic 為 75／22／3%；成就券為 60／30／10%。小島 16 款與角色 epic 5 款共用 epic 機率，階內未收藏品等機率抽取。目前抽到小島的合計機率 ${islandProbability}%。某階集滿後，依剩餘權重調整。`:'目前夥伴與小島飾品已全部收藏，可切換其他動物繼續抽取。';
}
function currentEquippedId(){return currentKind==='island'?state.equipped.island:state.equipped.avatar[currentSpecies]||null;}
function persist(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify({owned:[...state.owned],acquired:state.acquired,equipped:state.equipped,draws:state.draws}));}catch{$('[data-result]').textContent='瀏覽器目前無法保存收藏，請確認儲存空間設定。';}}
function rewardSources(){
  const tasks=readJSON(TASK_KEY,{}),badges=readJSON(BADGE_KEY,{});
  const taskIds=(Array.isArray(tasks.rewards)?tasks.rewards:[]).filter(row=>row&&typeof row.id==='string'&&['daily','novice'].includes(row.scope)).map(row=>({id:`task:${row.id}`,source:'daily'}));
  const badgeIds=Object.keys(badges.unlocks||{}).map(id=>({id:`badge:${id}`,source:'achievement'}));
  return [...new Map([...taskIds,...badgeIds].map(row=>[row.id,row])).values()];
}
function availableTickets(){return rewardSources().filter(ticket=>!state.draws.includes(ticket.id));}
function tickets(){return availableTickets().length;}
function updateTicketSource(){
  const available=availableTickets(),daily=available.filter(ticket=>ticket.source==='daily').length,achievement=available.filter(ticket=>ticket.source==='achievement').length;
  const select=$('[data-ticket-source]');
  select.innerHTML=`<option value="daily">每日／新手任務・${daily} 張</option><option value="achievement">成就徽章・${achievement} 張</option>`;
  if(!available.some(ticket=>ticket.source===selectedTicketSource))selectedTicketSource=daily?'daily':achievement?'achievement':'daily';
  select.value=selectedTicketSource;
}
function persistView(){
  const all=currentCatalog(),ownedItems=all.filter(item=>state.owned.has(item.id)),lockedItems=all.filter(item=>!state.owned.has(item.id));
  ownedItems.sort((a,b)=>{const ai=state.acquired.indexOf(a.id),bi=state.acquired.indexOf(b.id);if(ai<0&&bi<0)return 0;if(ai<0)return 1;if(bi<0)return -1;return ai-bi;});
  const items=[...ownedItems,...lockedItems];
  const collected=avatarItems.filter(item=>state.owned.has(item.id)).length;
  $('[data-count]').textContent=currentKind==='island'?`已收藏 ${ownedItems.length} / ${islandItems.length} 件・未收藏飾品會以剪影呈現`:`${species.find(item=>item.id===currentSpecies).name}已收藏 ${ownedItems.length} / ${all.length} 件・所有夥伴 ${collected} / ${avatarItems.length} 件`;
  $('[data-grid]').innerHTML=items.map(item=>{
    const owned=state.owned.has(item.id),equipped=currentEquippedId()===item.id;
    const tier=rarityTiers.find(entry=>entry.id===item.rarity);
    return `<article class="item-card ${owned?'owned':'locked'} ${equipped?'equipped':''}">${owned&&state.acquired[0]===item.id?'<span class="badge-new">最新獲得</span>':''}<img class="item-art" src="${item.src}" alt="${owned?item.name:'尚未獲得的飾品剪影'}" loading="lazy">${tier?`<span class="rarity-label rarity-${tier.id}">${tier.name}・${tier.id}</span>`:''}<span class="item-name">${owned?item.name:'尚未發現'}</span><span class="item-state">${equipped?'使用中':owned?(currentKind==='island'?`可放置・${item.place}`:'可使用'):'完成任務或獲得徽章來抽取'}</span>${owned?`<button class="equip-button" type="button" data-equip="${item.id}" ${equipped?'disabled':''}>${equipped?'正在使用':currentKind==='island'?'放到小島':'穿戴配件'}</button>`:''}</article>`;
  }).join('');
  updatePreview();
  updateOdds();
}
function updatePreview(){
  const item=currentCatalog().find(entry=>entry.id===currentEquippedId());
  const scene=$('[data-preview-scene]');scene.classList.toggle('avatar-mode',currentKind==='avatar');
  $('[data-preview-type]').textContent=currentKind==='island'?'小島':'角色・'+species.find(entry=>entry.id===currentSpecies).name;
  const character=$('[data-character]');character.hidden=currentKind!=='avatar';
  if(currentKind==='avatar'){const animal=species.find(entry=>entry.id===currentSpecies);character.src=`./assets/pets/${animal.base}_奶油白.png`;character.alt=`奶油白${animal.name}夥伴`;}
  const image=$('[data-preview-item]');image.hidden=!item;
  if(item){image.src=item.src;image.alt=`目前使用中的${item.name}`;}
  $('[data-preview-caption]').textContent=item?`${item.name}・${currentKind==='island'?`放置於${item.place}`:'已為角色穿戴'}`:'尚未使用飾品，抽到後可從收藏中裝備。';
}
function updateTickets(){updateTicketSource();const count=tickets(),sourceCount=availableTickets().filter(ticket=>ticket.source===selectedTicketSource).length,complete=!currentPools().length;$('[data-tickets]').textContent=String(count);$('[data-draw]').disabled=sourceCount<1||complete;$('[data-draw]').textContent=complete?'此獎池已全部收藏':sourceCount?'使用 1 張抽獎券':'沒有這類抽獎券';$('[data-ticket-note]').textContent=complete?'可切換其他動物或收藏類別繼續抽取，抽獎券會保留。':count?`目前選擇${sourceName(selectedTicketSource)}券；每張券獨立使用。`:'完成任務或解鎖徽章即可獲得抽獎券。';updateOdds();}
function draw(){
  const ticket=availableTickets().find(entry=>entry.source===selectedTicketSource);if(!ticket)return;
  const item=lottery.pick(currentPools(ticket.source));if(!item)return;
  state.owned.add(item.id);state.draws.push(ticket.id);
  state.acquired=state.acquired.filter(id=>id!==item.id);state.acquired.unshift(item.id);syncKind(item.kind);persist();persistView();updateTickets();
  const tier=rarityTiers.find(entry=>entry.id===item.rarity);
  $('[data-result]').textContent=`恭喜抽到${item.kind==='avatar'?species.find(entry=>entry.id===currentSpecies).name+'的':''}「${item.name}」${tier?`（${tier.name}・${tier.id}）`:''}！已使用${sourceName(ticket.source)}券，並加入收藏。`;
}
$('[data-ticket-source]').addEventListener('change',event=>{if(!['daily','achievement'].includes(event.target.value))return;selectedTicketSource=event.target.value;updateOdds();updateTickets();});
$('[data-kind]').addEventListener('change',event=>changeKind(event.target.value));
$('[data-animal]').addEventListener('change',event=>changeAnimal(event.target.value));
$('[data-draw]').addEventListener('click',draw);
$('[data-grid]').addEventListener('click',event=>{const id=event.target.closest('[data-equip]')?.dataset.equip;if(!id||!state.owned.has(id))return;if(currentKind==='island')state.equipped.island=id;else state.equipped.avatar[currentSpecies]=id;persist();persistView();updateTickets();const item=currentCatalog().find(entry=>entry.id===id);$('[data-result]').textContent=`「${item.name}」已${currentKind==='island'?'放到小島':'為角色穿戴'}。`;});
window.addEventListener('storage',event=>{if(event.key===TASK_KEY||event.key===BADGE_KEY)updateTickets();});
$('[data-animal]').innerHTML=species.map(animal=>`<option value="${animal.id}">${animal.name}</option>`).join('');
const navigation=document.querySelectorAll('.nav-link');
navigation.forEach(link=>link.addEventListener('click',()=>{navigation.forEach(entry=>entry.removeAttribute('aria-current'));link.setAttribute('aria-current','location');}));
persistView();updateTickets();
