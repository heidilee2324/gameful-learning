import { saveRecords } from './storage.js';

// Add the requested fictional example once; preserve saved edits and other records.
export function ensureExampleRecord(storage, records) {
  if (records.some(record => record.id === 'demo-1')) return records;
  const example = {
    id: 'demo-1', isExample: true,
    title: '先聽見孩子，再一起找方法', date: '2026-11-27', category: '班級經營',
    story: '小組討論時，學生 A 一直沒有加入。我先走到旁邊，問他是不是遇到困難。他說不知道怎麼開口，我們一起想了一個可以開始的小問題。',
    emotions: ['擔心', '欣慰'],
    feeling: '一開始擔心他排斥活動，後來才發現，他只是需要一點協助。',
    response: '先聽他說，再陪他練習一句提問。後來他主動向組員分享了想法。',
    reflection: '下次可以先給小組討論的提問範例，讓比較安靜的孩子也有加入的方式。',
    createdAt: '2026-11-27T04:00:00.000Z', updatedAt: '2026-11-27T04:00:00.000Z'
  };
  const next = [...records, example];
  saveRecords(storage, next);
  return next;
}
