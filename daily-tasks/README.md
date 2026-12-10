# 師在不容易｜成長手帳

新手任務、每日任務與情境練習的獨立靜態模組。

- [一般模式](https://heidilee2324.github.io/gameful-learning/daily-tasks/)
- [每日任務示範](https://heidilee2324.github.io/gameful-learning/daily-tasks/?demo=1&view=daily)
- [新手紀念冊示範](https://heidilee2324.github.io/gameful-learning/daily-tasks/?demo=1&view=album)

## 使用方式

開啟每日任務，首次可選幼兒園、國小、國中、高中職或特殊教育。點情境卡後，題目在畫面中央以手帳視窗呈現；手機保留四周留白。點「繼續對話」逐句閱讀，完成作答後顯示參考回饋。

點「關閉」、視窗外背景或按 Escape 可關閉。單選、一句話回答與三段分支情境隨新任務隨機派發；重開同一題保留答案與進度。這是練習回饋，不判對錯、不評分，也不使用 AI 評讀自由文字。

每天台灣時間 06:00 更新，固定為心情覺察、微小成就各一項，加上從八類任務抽選的一項，領獎後不補第四張。情境題共二十五題，各學段／類別五題，皆為待教育專業審閱的原創試行情境。

一般模式在派題時記錄情境 ID，未完成也不重派。更改學段、領獎與換日不清除派題歷史。某個學段題目耗盡後先改派其他每日任務，未來加入新 ID 後再納入抽選。舊版沒有完整派題紀錄，升級時會保守避開原先五題；正在作答的題目與獎勵保留。

## 本機啟動與測試

這個模組無須安裝前端套件。若已安裝 Node.js，在儲存庫根目錄執行：

```sh
node daily-tasks/tools/serve.mjs
```

再開啟 `http://localhost:4173/?demo=1&view=daily`。或在 `daily-tasks/` 內執行 `node tools/serve.mjs`。

機制測試：

```sh
node --test daily-tasks/tests/task-engine.test.mjs daily-tasks/tests/scenarios.test.mjs
```

瀏覽器驗證腳本位於 `tools/`，需要可用的 Playwright 與 Chrome；可用 `PREVIEW_URL` 指定本機伺服器。測試涵蓋中央定位、手機排版、三題型、對話與作答保存、30 項機制檢查及題庫耗盡替代任務。

## 檔案

- `index.html`、`app.js`、`styles.css`：獨立展示頁。
- `daily-tasks.js`、`daily-tasks.css`：新手、每日清單與領獎介面。
- `daily-tasks-engine.js`、`daily-tasks-data.js`：換日、派題、獎勵、事件與卡片資料。
- `daily-scenarios-data.js`、`daily-scenarios-extra.js`：學段與二十五題原創題庫。
- `daily-scenarios-state.js`、`daily-scenarios-ui.js`、`daily-scenarios.css`：作答狀態、中央視窗與樣式。內部舊類別名稱 `ttm-scenario-drawer` 為相容性保留，實際顯示已改為中央視窗。

## 資料與整合限制

一般進度與自由文字只保存在目前瀏覽器的 `teacher-tasks:journal:v1`，不送到 GitHub。清除網站資料或換裝置後無法保證不再遇到舊題。示範模式只使用記憶體，重新整理會重置，也不寫入一般存檔。

GitHub Pages 與先前網站、本機預覽為不同來源，進度不會自動搬移。相同 GitHub Pages 網域的其他模組可能存取同來源儲存；本模組不讀寫其他模組的儲存鍵。

心情、資源、布置與小遊戲等外部功能仍需由主平台發送完成事件；目前未接帳號、雲端同步或共用錢包。平台主畫面、小島入口與新手分類搬移維持原先待辦。未啟用自動補題或定期草稿排程。
