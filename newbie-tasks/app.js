import { mountTeacherOnboarding } from './onboarding.js';
const query = new URLSearchParams(location.search);
const taskRoot = document.getElementById('newbie-task-root');
const newcomer = mountTeacherOnboarding(taskRoot, {
  demo: query.get('demo') === '1',
  standalone: true
});
newcomer.open(query.get('task') === 'arrival' ? 'arrival' : 'intention');
window.teacherNewbiePages = newcomer;
