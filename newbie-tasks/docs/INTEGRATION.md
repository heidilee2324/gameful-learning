# 新手任務整合說明

## 使用既有任務入口

將 `onboarding.js`、`onboarding-state.js`、`onboarding.css` 放進同一個模組資料夾。平台只需要加入一個掛載容器並載入模組 CSS，不需要複製示範的 `index.html`、`styles.css` 與 `app.js`。

```html
<link rel="stylesheet" href="./newbie-pages/onboarding.css">
<div id="newbie-pages"></div>
```

```js
import { mountTeacherOnboarding } from './newbie-pages/onboarding.js';
const pages = mountTeacherOnboarding(document.querySelector('#newbie-pages'), {
  onClose() { /* 返回原本任務畫面；視窗會自行關閉並恢復原本焦點。 */ }
});

// 從既有新手任務對應的功能入口開啟。
pages.open('arrival');   // 歡迎來到小島：新手介紹。
pages.open('intention'); // 教師的第一步：教師初心。
```

既有成長手帳以 `teacher-tasks:activity` 接收通知。同一個視窗內，任務模組已監聽此事件時，不需要再次手動轉送；避免同時用 callback 與事件重複通知。獎勵仍由成長手帳管理，不會在此套件自動領取。

```js
// 如整合者使用自訂接線，可只透過 callback 交給指定任務 API。
const pages = mountTeacherOnboarding(root, {
  onActivity(activity) { journal.recordActivity(activity); }
});
```

## 完成事件

只在使用者讀完介紹並按完成，或初心寫入成功後發出。儲存草稿、開啟視窗及取消填寫都不算完成。

| 任務 | type | 對應既有新手任務 ID |
| --- | --- | --- |
| 新手介紹 | `onboarding.completed` | `arrival` |
| 教師初心 | `intention.saved` | `intention` |

事件 `detail` 為 `{ id, type, entityId, occurredAt, demo }`，不包含初心文字。第一次完成後保留識別碼，編輯、重開及重新通知時不建立新的完成 ID，供原任務引擎去重。

同源主平台在重新掛載任務模組後，可主動讀取 `pages.getActivities()`，將既有完成紀錄交給 `journal.recordActivity()` 合併。跨分頁與 iframe 不會自動同步；整合者需檢查來源與格式後轉送，不能只因開啟網址就標記完成。

## 公開 API 與選項

- `open('arrival' | 'intention')`：打開對應視窗；初心已儲存時會先顯示回看內容。
- `close()`：關閉；有未儲存文字時顯示離開提醒。
- `getState()`：取得本模組資料副本，包含私人文字，請勿放進研究事件或公開日誌。
- `getActivities()`：只取得完成通知的 metadata（識別碼與時間等資訊），不含內文。
- `destroy()`：關閉並移除本套件監聽器與畫面。
- `demo: true`：只在記憶體保存，事件帶 `demo: true`。
- `standalone: true`：直接頁面模式，隱藏關閉鈕與儲存後的收起按鈕，Escape 不關閉頁面；介紹完成後切換到教師初心。預設為 `false`，整合原平台時仍可關閉視窗並返回任務入口。
- `onActivity`、`onClose`：對應通知與關閉 callback。
- `storage`：可傳入支援 `getItem`／`setItem` 的同步儲存介面；預設為瀏覽器 localStorage。

一個容器只掛載一次；同一文件同時只使用一個新手任務實例。

2026-12-17 版增加視窗內的任務選單，電腦在左側、手機在上方。切換選單前若有未儲存修改，會先詢問保留填寫或放下修改。配色依提供的交流平台截圖調整；CSS 使用 `--ntp-*` 區域變數，不改動主平台的全域色彩變數。

## 本機資料

獨立 key：`teacher-onboarding:pages:v1`。格式為 `{ version: 1, intro, intention, draft }`。

- `intro`：`null` 或 `{ id, completedAt }`。
- `intention`：`null` 或 `{ id, text, savedAt }`。
- `draft`：草稿文字，與已儲存的初心分開保存。

讀取損壞資料時停止保存，不自動清除或覆蓋原檔。示範與一般資料分開；沒有研究行為紀錄、外部請求、帳號或雲端保存。
確認主平台的帳號與儲存策略後再做每位使用者隔離。不要把匿名使用者的本機文字直接當成登入帳號的資料。
