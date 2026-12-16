# 裝飾小屋

靜態網頁，包含角色與小島混合抽獎、剪影圖鑑、收藏、穿戴與底部預覽。

## 使用方式

- 直接用 Chrome 或 Edge 開啟 index.html 預覽，不需安裝套件。
- 線上版本：https://heidilee2324.github.io/gameful-learning/decorating/
- 本機伺服器：安裝 Node.js 後，在本資料夾執行 node serve.mjs，開啟 http://localhost:4178/。
- 功能測試：node test.mjs；包含 HTTP 載入檢查：node test.mjs --http。

## 機制與素材

- 10 種動物各 20 款飾品，小島共 16 款。每次獎池為目前動物的 20 款＋小島 16 款。
- 每日／新手任務券的 common／rare／epic 為 75%／22%／3%；成就券為 60%／30%／10%。
- 小島飾品歸入稀有主題物抽獎區，與角色 epic 共用該階機率。階內未收藏品等機率；某階集滿後依剩餘權重調整。全部集滿不再扣券。
- 圖鑑可切換動物與小島；抽獎區沒有重複的分類選單，也沒有飾品色系選單。
- assets 內附 200 張飾品、16 張小島及 10 張夥伴底圖，共 226 張 PNG。所有素材皆在本資料夾內。
- 角色、小島裝備為本頁預覽，尚未寫入平台首頁實際場景。

## 進度與抽獎券

每日任務與徽章進度須來自相同瀏覽器及網站來源。檔案、本機 HTTP 與正式網站各自保存進度，不會自動同步；本包不包含使用者個人存檔或預設抽獎券。正式 GitHub Pages 版本可讀取同來源任務／成就資料。

儲存鍵：teacher-tasks:journal:v1、teacher-badges:collection:v1、teacher-decorating:collection:v1。資料只存於目前瀏覽器，沒有帳號或跨裝置同步。
