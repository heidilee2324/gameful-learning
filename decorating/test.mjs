import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {once} from 'node:events';

const root=path.dirname(fileURLToPath(import.meta.url));
const scripts=await Promise.all(['catalog.js','lottery.js','app.js'].map(file=>fs.readFile(path.join(root,file),'utf8')));
const html=await fs.readFile(path.join(root,'index.html'),'utf8');
function boot(store=new Map()){
  const nodes=new Map();
  const element=()=>({innerHTML:'',textContent:'',hidden:false,disabled:false,value:'',classList:{toggle(){}},listeners:{},addEventListener(event,handler){this.listeners[event]=handler;}});
  const context={console,document:{querySelector(selector){assert(html.includes(selector.slice(1,-1)),`Missing HTML control: ${selector}`);if(!nodes.has(selector))nodes.set(selector,element());return nodes.get(selector);},querySelectorAll(){return [];}},window:{addEventListener(){}},localStorage:{getItem:key=>store.get(key)||null,setItem:(key,value)=>store.set(key,value)}};
  vm.createContext(context);
  scripts.forEach(script=>vm.runInContext(script,context));
  return {context,nodes,store,run:source=>vm.runInContext(source,context),change(selector,value){nodes.get(selector).listeners.change({target:{value}});}};
}
const app=boot();
const {species,items,rarityTiers}=app.context.DecoratingCatalog;
const lottery=app.context.DecoratingLottery;
assert.equal(species.length,10);
assert.equal(items.length,200);
let imageCount=0;
for(const pet of species){
  const petItems=items.filter(item=>item.species===pet.id);
  assert.equal(petItems.length,20);
  for(const tier of rarityTiers)assert.equal(petItems.filter(item=>item.rarity===tier.id).length,tier.itemCount);
  for(const item of petItems)for(const image of Object.values(item.images)){await fs.access(path.resolve(root,image));imageCount++;}
  await fs.access(path.resolve(root,`./assets/pets/${pet.base}_奶油白.png`));
}
assert.equal(imageCount,200);
for(const item of app.run('islandItems'))await fs.access(path.resolve(root,item.src));
const mixed=app.run('drawCatalog()');
assert.equal(mixed.length,36);
assert.equal(mixed.filter(item=>item.rarity==='epic').length,21);
assert.equal(mixed.filter(item=>item.kind==='island'&&item.rarity==='epic').length,16);
for(const source of ['daily','achievement']){
  const pools=lottery.pools(mixed,new Set(),rarityTiers,lottery.weights[source]);
  assert.equal(pools.find(pool=>pool.id==='epic').probability,source==='daily'?.03:.1);
}
const cat=items.filter(item=>item.species==='cat');
const initial=lottery.pools(cat,new Set(),rarityTiers);
assert.deepEqual(Array.from(initial,pool=>pool.probability),[.6,.3,.1]);
const dailyPools=lottery.pools(cat,new Set(),rarityTiers,lottery.weights.daily);
const achievementPools=lottery.pools(cat,new Set(),rarityTiers,lottery.weights.achievement);
assert.deepEqual(Array.from(dailyPools,pool=>pool.probability),[.75,.22,.03]);
assert.deepEqual(Array.from(achievementPools,pool=>pool.probability),[.6,.3,.1]);
for(const [roll,rarity] of [[0,'common'],[.599999,'common'],[.6,'rare'],[.899999,'rare'],[.9,'epic'],[.999999,'epic']]){
  let call=0;assert.equal(lottery.pick(initial,()=>call++===0?roll:0).rarity,rarity);
}
const counts={common:0,rare:0,epic:0};
// 等距檢查 10,000 個亂數輸入，避免隨機測試偶爾失敗。
for(let index=0;index<10000;index++){let call=0;counts[lottery.pick(initial,()=>call++===0?(index+.5)/10000:.5).rarity]++;}
assert.deepEqual(counts,{common:6000,rare:3000,epic:1000});
const commonOwned=new Set(cat.filter(item=>item.rarity==='common').map(item=>item.id));
assert.deepEqual(Array.from(lottery.pools(cat,commonOwned,rarityTiers,lottery.weights.daily),pool=>pool.probability),[.88,.12]);
assert.equal(lottery.pick(lottery.pools(cat,new Set(cat.map(item=>item.id)),rarityTiers)),null);

app.change('[data-kind]','avatar');
assert.equal(app.nodes.get('[data-kind]').value,'avatar');
assert(app.nodes.get('[data-odds-list]').innerHTML.includes('75%'));
app.run('draw()');assert.equal(app.run('state.owned.size'),0); // 無券不抽。
app.store.set('teacher-tasks:journal:v1',JSON.stringify({rewards:Array.from({length:50},(_,index)=>({id:`test-${index}`,scope:'daily'}))}));
app.store.set('teacher-badges:collection:v1',JSON.stringify({unlocks:{'test-badge':true}}));
assert.equal(app.run('tickets()'),51);
app.change('[data-ticket-source]','achievement');
assert.equal(app.run('currentPools().find(pool=>pool.id===\'epic\').probability'),.1);
app.run('Math.random=()=>0;draw()');
const first=app.run('state.acquired[0]');
assert.equal(app.run('state.draws[0]'),'badge:test-badge');
assert.equal(app.run('tickets()'),50);
assert(app.nodes.get('[data-grid]').innerHTML.indexOf('owned')<app.nodes.get('[data-grid]').innerHTML.indexOf('locked'));
app.nodes.get('[data-grid]').listeners.click({target:{closest(){return {dataset:{equip:first}};}}});
assert.equal(app.run('state.equipped.avatar.cat'),first);
assert(app.nodes.get('[data-preview-item]').src.endsWith('__different-color.png'));
assert.equal(app.run('state.owned.size'),1);
assert.equal(app.run('tickets()'),50);
for(let index=1;index<36;index++)app.run('draw()');
assert.equal(app.run('state.owned.size'),36);
assert.equal(app.run('new Set(state.acquired).size'),36);
assert.equal(app.run('tickets()'),15);
assert.equal(app.nodes.get('[data-draw]').disabled,true);
app.run('draw()');assert.equal(app.run('tickets()'),15); // 集滿不扣券。
const restored=boot(app.store);
assert.equal(restored.run('state.owned.size'),36);
assert.equal(restored.run('state.equipped.avatar.cat'),first);
app.change('[data-kind]','avatar');
for(const pet of species){
  app.change('[data-animal]',pet.id);
  assert.equal(app.run('currentCatalog().length'),20);
  assert(!app.run('currentCatalog().some(item=>!item.src)'));
}
app.change('[data-animal]','frog');
assert.equal(app.run('currentSpecies'),'frog');
assert(!html.includes('data-variant'));
assert(app.nodes.get('[data-grid]').innerHTML.includes('__different-color.png'));
app.change('[data-kind]','island');
assert.equal(app.run('currentCatalog().length'),16);
assert.equal(app.nodes.get('[data-kind]').value,'island');
assert.equal(app.nodes.get('[data-odds]').hidden,false);
app.run('draw()');assert.equal(app.run('tickets()'),14);
assert.equal(app.nodes.get('[data-kind]').value,'avatar');
const islandApp=boot(new Map([['teacher-badges:collection:v1',JSON.stringify({unlocks:{islandTest:true}})]]));
islandApp.run('Math.random=()=>.999;draw()');
assert.equal(islandApp.run('state.owned.size'),1);
assert.equal(islandApp.run('currentKind'),'island');
assert.equal(islandApp.run('tickets()'),0);
const islandPrize=islandApp.run('state.acquired[0]');
assert(islandApp.run('islandItems').some(item=>item.id===islandPrize));
islandApp.nodes.get('[data-grid]').listeners.click({target:{closest(){return {dataset:{equip:islandPrize}};}}});
assert.equal(islandApp.run('state.equipped.island'),islandPrize);
console.log('PASS: 10 species / 200 accessories / 200 bundled accessory images; mixed pool 36 items / 21 epic including 16 island; daily 75/22/3 and achievement 60/30/10; source-specific tickets; no duplicates; collection selection; automatic result category; avatar and island equip; save/reload; full mixed-pool stop.');

let previewServer;
if(process.argv.includes('--http')){
  process.env.PORT='4178';
  previewServer=(await import('./serve.mjs')).server;
  if(!previewServer.listening)await once(previewServer,'listening');
  process.env.PREVIEW_URL='http://127.0.0.1:4178/';
}
try{if(process.env.PREVIEW_URL){
  const routes=['index.html','styles.css','catalog.js','lottery.js','app.js',...items.flatMap(item=>Object.values(item.images)),...app.run('islandItems.map(item=>item.src)'),...species.map(pet=>`./assets/pets/${pet.base}_奶油白.png`)];
  for(const route of routes){const response=await fetch(new URL(route,process.env.PREVIEW_URL));assert.equal(response.status,200,route);await response.arrayBuffer();}
  console.log(`PASS: HTTP 200 for ${routes.length} page, code and image routes.`);
}}finally{if(previewServer)await new Promise((resolve,reject)=>previewServer.close(error=>error?reject(error):resolve()));}
