export const STORAGE_KEY = 'teacher-event-organizer:v1';
export const CATEGORIES = ['班級經營', '教學互動', '親師溝通', '同事協作'];
export const CUSTOM_CATEGORY = '__custom__';
export const EMOTIONS = ['平靜', '開心', '欣慰', '困惑', '擔心', '挫折', '疲憊', '期待'];
const fields = ['id', 'title', 'date', 'category', 'story', 'feeling', 'response', 'reflection', 'createdAt', 'updatedAt'];
export function validRecord(record) {
  return record && fields.every(key => typeof record[key] === 'string')
    && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(record.date)
    && record.id && record.title.trim() && record.story.trim()
    && (record.deletedAt === undefined || (typeof record.deletedAt === 'string' && Number.isFinite(Date.parse(record.deletedAt))))
    && Number.isFinite(Date.parse(record.createdAt)) && Number.isFinite(Date.parse(record.updatedAt))
    && record.category.trim().length > 0 && record.category.trim().length <= 40
    && Array.isArray(record.emotions)
    && record.emotions.every(value => EMOTIONS.includes(value));
}
export function loadRecords(storage) {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw === null) return { records: [], error: '' };
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.every(validRecord)
      || new Set(parsed.map(record => record.id)).size !== parsed.length) throw new Error('Invalid records');
    return { records: parsed, error: '' };
  } catch {
    return { records: [], error: '無法讀取既有紀錄，已停止寫入以保留原資料。請先匯出備份，或回到原本可正常使用的瀏覽器。' };
  }
}
export function saveRecords(storage, records) {
  if (!records.every(validRecord)) throw new Error('紀錄格式不完整，請檢查後再儲存。');
  storage.setItem(STORAGE_KEY, JSON.stringify(records));
}
