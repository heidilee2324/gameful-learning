# 師在不容易｜GitHub Pages 部署

## 成就收藏冊

- 正式入口：<https://heidilee2324.github.io/gameful-learning/achievements/>
- 範例模式：<https://heidilee2324.github.io/gameful-learning/achievements/?demo=1>
- 模組直接放在 `achievements/`，以相對路徑重用 `daily-tasks/`，不取代首頁或既有模組。
- 本機檢查：`node tools/serve-site.mjs`；測試：`node --test achievements/tests/achievements.test.mjs daily-tasks/tests/*.test.mjs`。
- 進度僅保存在目前瀏覽器，未串接帳號或跨裝置同步；登入徽章需正式登入驗證，範例紀錄不儲存。
- 情境題依不同題目完成數累積，目前總題庫 25 題，30 題門檻等待題庫擴充。未派發情境題時維持每日固定三項。
- 心情氣象島入口及小島飾品擺放仍待平台整合；詳見 `achievements/README.md`。

## 儲存庫與入口

- GitHub：<https://github.com/heidilee2324/gameful-learning>
- 事件拾光：<https://heidilee2324.github.io/gameful-learning/event-journal/>
- 儲存庫原名 `teacher-law-library`。GitHub 名稱不支援中文字，使用 `gameful-learning`；中文專案名稱為「師在不容易」。
- 事件拾光是獨立子頁，不取代儲存庫根目錄的 `index.html`。網站主畫面的建置由使用者另行決定。

## 發布方式

GitHub Pages 使用 `main` 分支的 `/ (root)`，直接發布靜態網頁，不需要安裝外部套件或另外的編譯步驟。

將本機專案的 `dist/` 內容放進儲存庫 `event-journal/`，保留 `assets/` 與所有檔案的相對位置。根目錄 `.nojekyll` 表示直接提供靜態檔案。

每次更新先執行本機語法與頁面檢查，再提交 `event-journal/` 的變更；等待 GitHub Pages 的建置與部署成功，最後確認正式網址。不要上傳 `backups/`、`tmp/`、測試資料或瀏覽器匯出的個人紀錄。

## 資料與限制

事件資料保存在使用者自己的瀏覽器，網站程式不會將紀錄上傳至 GitHub。正式網站和 `127.0.0.1` 是不同網站來源，不會自動共用紀錄；目前匯出提供 JSON 備份，尚未支援匯入與跨裝置同步。

GitHub Pages 的同一網域下，其他子頁可以存取同來源的 localStorage；事件模組使用既有 `teacher-event-organizer:v1`，未新增其他模組的資料存取。

儲存庫更名後，舊的 GitHub Pages 網址不保證轉址，請使用上述新網址。

## 成長手帳與每日任務

- 一般模式：<https://heidilee2324.github.io/gameful-learning/daily-tasks/>
- 每日示範：<https://heidilee2324.github.io/gameful-learning/daily-tasks/?demo=1&view=daily>
- 原始碼與測試放在 `daily-tasks/`，不更動根目錄法律圖書館或 `event-journal/` 的入口。
- 無須編譯，模組的相對樣式與 JavaScript 路徑已按子目錄部署檢查；情境題改為中央視窗。
- 本機啟動：`node daily-tasks/tools/serve.mjs`。機制檢查：`node --test daily-tasks/tests/task-engine.test.mjs daily-tasks/tests/scenarios.test.mjs`。
- 使用 `teacher-tasks:journal:v1` 保存目前瀏覽器進度，不讀寫事件拾光的儲存鍵。與先前網站或本機預覽不會自動同步紀錄。
- 題庫目前每學段五題、共二十五題，待教育專業審閱；未建立自動補題排程。

## 裝飾屋

- 正式入口：<https://heidilee2324.github.io/gameful-learning/decorating/>
- 頁面與所需角色飾品、小島及夥伴圖片一併放在儲存庫 `decorating/`，圖片位於 `decorating/assets/`；不依賴儲存庫外的路徑。
- 本機檢查：`node decorating/test.mjs`；整站本機預覽使用 `node tools/serve-site.mjs`，開啟 `/gameful-learning/decorating/`。
- 使用與任務、成就頁相同來源的瀏覽器本機儲存空間，換網址或瀏覽器不會自動共享進度。
