import { mountTeacherAchievements } from './achievements.js';
import { AchievementEngine } from './achievements-engine.js';
import { DEFAULT_FEATURES } from './achievements-data.js';
import { grantTicketToStorage } from '../daily-tasks/daily-tasks-engine.js';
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
  if(destination.module==='scenario') {
    const url=new URL('../scenario-practice/',document.baseURI);
    if(demo)url.searchParams.set('demo','1');
    location.assign(url.href);
    return {handled:true};
  }
  // Reuse the existing task module. Other features are connected by the island
  // host through onNavigate once their actual panels or URLs are available.
  if(destination.module!=='teacher-tasks') return false;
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
      taskRoot.hidden=true;document.querySelector('#task-navigation-note').hidden=true;
      collection.open();root.scrollIntoView({block:'start',behavior:'auto'});
    }
  });
  taskPreview.open({view:destination.view});
  const note=document.querySelector('#task-navigation-note');
  note.hidden=true;
  return {handled:true,scrollTarget:taskRoot,focusTarget:taskRoot.querySelector('[role="tab"][aria-selected="true"]')};
}
const collection=mountTeacherAchievements(root,{
  demo,initialState:demo?previewEngine.getState():undefined,
  enabledFeatures:demo?[...DEFAULT_FEATURES,'login']:DEFAULT_FEATURES,
  category:params.get('category') || 'care',
  onEarn:({badgeId})=>{
    if(demo)return null;
    const journal=window.teacherTaskJournal || window.__teacherTaskPreview;
    return typeof journal?.grantTicket==='function'
      ? journal.grantTicket('achievement',badgeId)
      : grantTicketToStorage('achievement',badgeId);
  },
  onNavigate:navigatePreviewTask,
  onClose(){rest.hidden=false;document.querySelector('#reopen').focus();}
});
// Convert previously earned badge rewards once; the task ledger deduplicates stable badge IDs.
if(!demo) for(const badgeId of Object.keys(collection.getState().unlocks)) grantTicketToStorage('achievement',badgeId);
document.querySelector('#reopen').addEventListener('click',()=>{rest.hidden=true;collection.open();});
window.teacherAchievements=collection;
