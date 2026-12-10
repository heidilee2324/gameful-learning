import { mountTeacherTasks } from './daily-tasks.js';

const params = new URLSearchParams(location.search);
const demo = params.get('demo') === '1';
const root = document.getElementById('task-app');
const rest = document.getElementById('host-rest');
const journal = mountTeacherTasks(root, {
  demo,
  previewView: demo ? params.get('view') : null,
  onClose() {
    root.hidden = true;
    rest.hidden = false;
    document.getElementById('reopen-journal').focus();
  }
});
document.getElementById('reopen-journal').addEventListener('click', () => {
  rest.hidden = true;
  root.hidden = false;
  journal.open();
});

// A small, explicit integration surface for the island host and local verification.
window.teacherTaskJournal = journal;
