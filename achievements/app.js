import { mountTeacherAchievements } from './achievements.js';
import { AchievementEngine } from './achievements-engine.js';
import { FEATURE_BY_ID, DEFAULT_FEATURES } from './achievements-data.js';
const params=new URLSearchParams(location.search),demo=params.get('demo')==='1';
const now=Date.now(),previewEngine=new AchievementEngine({enabledFeatures:[...DEFAULT_FEATURES,'login']});
if(demo) previewEngine.importHistory({
  activities:[
    ...Array.from({length:17},(_,i)=>({id:`demo-mood-${i}`,entityId:`demo-mood-${i}`,type:'mood.saved',occurredAt:now-(17-i)*86400000})),
    ...Array.from({length:2},(_,i)=>({id:`demo-scenario-${i}`,entityId:`demo-scenario-${i}`,type:'scenario.completed',occurredAt:now-(2-i)*3600000}))
  ],
  logins:Array.from({length:33},(_,i)=>({verified:true,occurredAt:now-(33-i)*86400000})),
  dailyCompletions:Array.from({length:22},(_,i)=>({scope:'daily',taskId:`demo-daily-${i}`,completedAt:now-(22-i)*3600000}))
});
const root=document.querySelector('#achievement-app'),rest=document.querySelector('#host-rest');
const taskRoot=document.querySelector('#task-preview');
let taskPreview=null;

async function navigatePreviewTask(destination) {
  // Reuse the existing task module. Other features are connected by the island
  // host through onNavigate once their actual panels or URLs are available.
  if(!['teacher-tasks','scenario'].includes(destination.module)) return false;
  let tasksModule=window.__teacherTaskPreview;
  if(!tasksModule) {
    if(!document.querySelector('[data-preview-task-style]')) {
      await new Promise((resolve,reject)=>{
        const link=document.createElement('link');link.rel='stylesheet';link.href=new URL('../daily-tasks/daily-tasks.css',document.baseURI).href;link.dataset.previewTaskStyle='true';
        link.onload=resolve;link.onerror=()=>{link.remove();reject(new Error('Task styles unavailable'));};
        document.head.append(link);
      });
    }
    tasksModule=await import('../daily-tasks/daily-tasks.js');
  }
  if(!taskPreview) taskPreview=tasksModule.mountTeacherTasks(taskRoot,{
    demo,
    previewView:demo?'daily':null,
    onClose(){
      taskRoot.hidden=true;document.querySelector('#task-navigation-note').hidden=true;document.querySelector('.preview-bar').hidden=false;
      collection.open();root.scrollIntoView({block:'start',behavior:'auto'});
    }
  });
  taskPreview.open({view:destination.module==='scenario'?'daily':destination.view});
  const note=document.querySelector('#task-navigation-note');
  note.hidden=true;
  if(destination.module==='scenario') {
    const scenarioTask=taskPreview.getState().daily.find(task=>task.catalogId.startsWith('scenario-') && !task.legacyClaim);
    if(scenarioTask) taskRoot.querySelector(`[data-open-daily="${scenarioTask.id}"]`)?.click();
    else {note.textContent='情境任務依今日任務派發；若今天未安排，會在後續每日任務中抽選。';note.hidden=false;}
  }
  document.querySelector('.preview-bar').hidden=true;
  return {handled:true,scrollTarget:taskRoot,focusTarget:taskRoot.querySelector('[role="tab"][aria-selected="true"]')};
}
const collection=mountTeacherAchievements(root,{
  demo,initialState:demo?previewEngine.getState():undefined,
  enabledFeatures:demo?[...DEFAULT_FEATURES,'login']:DEFAULT_FEATURES,
  category:params.get('category') || 'care',
  onNavigate:navigatePreviewTask,
  onClose(){rest.hidden=false;document.querySelector('#reopen').focus();}
});
document.querySelector('#preview-label').textContent=demo?'互動預覽・範例紀錄不會保存':'成就收藏冊・本機進度';
const link=document.querySelector('#preview-switch');link.textContent=demo?'查看全新狀態':'使用範例紀錄';link.href=demo?'./':'?demo=1';
const award=document.querySelector('#preview-award');award.hidden=!demo;
award.addEventListener('click',()=>{
  const state=collection.getState();
  const feature=FEATURE_BY_ID[document.querySelector('.ab-category').value==='practice'?'scenario':'mood'];
  const current=state.records[feature.id].length,target=feature.levels.find(value=>value>current);
  if(target) {
    const time=Date.now();
    for(let i=0;i<target-current;i++)collection.recordActivity({id:`demo-added-${feature.id}-${current+i}`,entityId:`demo-added-${feature.id}-${current+i}`,type:feature.event,occurredAt:time});
  } else award.disabled=true;
});
root.addEventListener('change',()=>{award.disabled=false;});
document.querySelector('#reopen').addEventListener('click',()=>{rest.hidden=true;collection.open();});
window.teacherAchievements=collection;
