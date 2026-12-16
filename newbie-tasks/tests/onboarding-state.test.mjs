import test from 'node:test';
import assert from 'node:assert/strict';
import { EMPTY_STATE, STORAGE_KEY, loadState, saveState, completeIntro, completeIntention, activityFor } from '../onboarding-state.js';
const time = '2026-12-15T08:00:00.000Z';
const fresh = () => structuredClone(EMPTY_STATE);
test('只使用獨立儲存名稱，首次開啟不預先完成任務', () => {
  const seen=[]; const state=loadState({getItem:key=>{seen.push(key);return null;}});
  assert.deepEqual(seen,[STORAGE_KEY]); assert.equal(state.intro,null); assert.equal(state.intention,null);
  assert.equal(activityFor(state,'arrival'),null); assert.equal(activityFor(state,'intention'),null);
});
test('空白或過長的初心不得產生完成紀錄', () => {
  for(const text of ['   ','x'.repeat(2001)]) assert.throws(()=>completeIntention(fresh(),text,time,'a'));
});
test('草稿可保存，但不會產生任務完成通知', () => {
  let raw=null; const storage={setItem:(key,value)=>raw=value,getItem:()=>raw};
  saveState(storage,{...fresh(),draft:'先留下一句草稿'});
  const state=loadState(storage); assert.equal(state.draft,'先留下一句草稿'); assert.equal(activityFor(state,'intention'),null);
});
test('初心成功保存後清除草稿，回傳的通知不包含私密文字', () => {
  const state=completeIntention({...fresh(),draft:'old'},'  我想陪孩子找到自己的步調。  ',time,'intent-a');
  assert.equal(state.intention.text,'我想陪孩子找到自己的步調。'); assert.equal(state.draft,'');
  const event=activityFor(state,'intention'); assert.equal(event.type,'intention.saved'); assert.equal(event.id,'intention:intent-a');
  assert.equal(Object.keys(event).includes('text'),false); assert.equal(JSON.stringify(event).includes('孩子'),false);
});
test('重複介紹、編輯初心沿用識別碼供既有任務引擎去重', () => {
  const once=completeIntro(fresh(),time,'intro-a'); const twice=completeIntro(once,'2026-12-16T08:00:00Z','intro-b');
  assert.deepEqual(activityFor(once,'arrival'),activityFor(twice,'arrival'));
  const first=completeIntention(fresh(),'第一句',time,'intent-a'); const edit=completeIntention(first,'第二句',time,'intent-b');
  assert.equal(activityFor(first,'intention').id,activityFor(edit,'intention').id);
});
test('損壞紀錄不得自動覆蓋，寫入失敗不得修改原狀態', () => {
  let writes=0;const storage={getItem:()=>'{broken',setItem:()=>writes++};assert.throws(()=>loadState(storage));assert.equal(writes,0);
  const state=fresh(); const before=structuredClone(state);assert.throws(()=>saveState({setItem:()=>{throw Error('quota');}},completeIntention(state,'一個想法',time,'a')));assert.deepEqual(state,before);
});
test('示範通知保留 demo 標記，錯誤的已儲存文字型別會被拒絕', () => {
  const state=completeIntention(fresh(),'示範',time,'a');assert.equal(activityFor(state,'intention',true).demo,true);
  assert.throws(()=>saveState({setItem(){}},{...state,intention:{...state.intention,text:123}}));
});
