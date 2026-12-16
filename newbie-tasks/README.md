# 師在不容易｜新手任務頁面

2026-12-17 依提供的交流平台截圖調整為奶油底、米金細框、墨綠文字與淺綠選取狀態，包含「歡迎來到小島」介紹與「教師的第一步」初心紀錄。模組放在獨立的 `newbie-tasks/` 子頁。

線上網址：<https://heidilee2324.github.io/gameful-learning/newbie-tasks/>；示範模式：<https://heidilee2324.github.io/gameful-learning/newbie-tasks/?demo=1>。

## 直接預覽

解壓縮後，雙擊 **直接預覽.html** 即可使用，不需要下載套件。這個檔案已內嵌樣式與程式，可離線開啟。直接顯示教師初心，不再另外顯示介紹入口頁；使用左側選單切換「認識小島」與「教師初心」，手機會改為上方橫向選單。

獨立頁面沒有關閉按鈕，完成介紹後會接到教師初心。整合回原平台的視窗仍保留關閉功能。

一般模式儲存於目前瀏覽器；檔案網址的儲存支援依瀏覽器而異，如無法保存，會顯示提示並保留填寫內容。正式整合請使用 HTTP 網址。

## 原始碼預覽

需要已安裝 Node.js 18 以上版本，不需要 npm 或其他相依套件。在本資料夾的終端機執行：

```sh
node tools/serve.mjs
```

- 教師初心：<http://127.0.0.1:4186/?task=intention>
- 新手介紹：<http://127.0.0.1:4186/?task=arrival>
- 不寫入一般存檔的示範：<http://127.0.0.1:4186/?task=intention&demo=1>

結束後按 Ctrl+C。`index.html` 使用 JavaScript ES modules（瀏覽器模組），請透過本機伺服器開啟；可直接雙擊的是 `直接預覽.html`。

## 已完成

- 新手介紹四頁、上一步與繼續、完成介紹。
- 教師初心填寫、2,000 字限制、空白檢查、儲存草稿、儲存後回看及編輯。
- 桌機左側選單、手機上方選單、鍵盤焦點及切換任務時的未儲存提醒。
- 參考圖的奶油面板、米金邊框、墨綠文字與淺綠選取狀態，沿用粗黑體；元件 CSS 限定 `.ntp-root`。
- 整合視窗提供圓形關閉鈕與 Escape 關閉；獨立頁面保持開啟，避免出現空白入口。
- 獨立的本機資料、成功儲存後才發出任務通知、示範模式不寫入一般紀錄。
- 所有素材與程式都在套件中，無外部套件、字型下載或 AI 文字評讀。

## 整合與限制

嵌入方式、任務事件與資料格式見 [docs/INTEGRATION.md](./docs/INTEGRATION.md)。實際小島、新手任務入口、跨頁轉送、帳號與雲端同步仍需整合者接線。

此套件不會自行改寫成長手帳的存檔、直接完成其他新手任務，或自行發放點數。心情、情境、大冒險與資源收藏仍由原模組處理。

## 維護

- `onboarding.js`：視窗與互動；`onboarding-state.js`：儲存與事件資料。
- `onboarding.css`：模組樣式；`styles.css`、`app.js`、`index.html`：直接開啟的獨立頁面。
- `assets/`：沿用專案的葉片與小島 SVG。
- `tools/build-preview.mjs`：重新產生單檔預覽；原始碼修改後請執行 `node tools/build-preview.mjs`。
- `tests/onboarding-state.test.mjs`：資料與通知檢查，以 `node --test tests/onboarding-state.test.mjs` 執行。
- `VALIDATION.md`：這次實際檢查結果。
