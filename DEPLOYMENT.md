# 師在不容易｜GitHub Pages 部署

## 新手任務頁面（2026-12-17）

- 正式網址：<https://heidilee2324.github.io/gameful-learning/newbie-tasks/>；示範模式可加上 `?demo=1`。
- 完整靜態原始碼放在 `newbie-tasks/`，保留其中檔案的相對位置，不需要安裝套件或額外編譯。
- 開啟直接顯示任務，沒有額外介紹入口；完成介紹後接到教師初心。桌機左側選單，手機上方選單。
- 使用獨立存檔 `teacher-onboarding:pages:v1`，同頁完成事件為 `teacher-tasks:activity`。尚未自動串接成長手帳的入口、跨頁進度或獎勵；細節見 [整合說明](./newbie-tasks/docs/INTEGRATION.md)。
- 測試：`node --test newbie-tasks/tests/onboarding-state.test.mjs`。直接離線預覽使用 `newbie-tasks/直接預覽.html`，原始模組使用 HTTP。

## 成就收藏冊

- 正式入口：<https://heidilee2324.github.io/gameful-learning/achievements/>
- 範例模式：<https://heidilee2324.github.io/gameful-learning/achievements/?demo=1>
- 模組直接放在 `achievements/`，以相對路徑重用 `daily-tasks/`，不取代首頁或既有模組。
- 本機檢查：`node tools/serve-site.mjs`；測試：`node --test achievements/tests/achievements.test.mjs daily-tasks/tests/*.test.mjs`。
- 進度僅保存在目前瀏覽器，未串接帳號或跨裝置同步；登入徽章需正式登入驗證，範例紀錄不儲存。
- 情境題依不同題目完成數累積，目前總題庫 25 題，30 題門檻等待題庫擴充。情境條件連往獨立情境練習頁，不占每日任務名額。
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
- 無須編譯，模組的相對樣式與 JavaScript 路徑已按子目錄部署檢查；每日清單不再派發情境卡。
- 本機啟動：`node daily-tasks/tools/serve.mjs`。機制檢查：`node --test daily-tasks/tests/task-engine.test.mjs daily-tasks/tests/scenarios.test.mjs`。
- 使用 `teacher-tasks:journal:v1` 保存目前瀏覽器進度，不讀寫事件拾光的儲存鍵。與先前網站或本機預覽不會自動同步紀錄。
- 題庫目前每學段五題、共二十五題，待教育專業審閱；未建立自動補題排程。

## 裝飾屋

- 正式入口：<https://heidilee2324.github.io/gameful-learning/decorating/>
- 頁面與所需角色飾品、小島及夥伴圖片一併放在儲存庫 `decorating/`，圖片位於 `decorating/assets/`；不依賴儲存庫外的路徑。
- 本機檢查：`node decorating/test.mjs --http`；整站本機預覽使用 `node tools/serve-site.mjs`，開啟 `/gameful-learning/decorating/`。
- 使用與任務、成就頁相同來源的瀏覽器本機儲存空間，換網址或瀏覽器不會自動共享進度。

## 情境練習

- 正式入口：<https://heidilee2324.github.io/gameful-learning/scenario-practice/>
- 線上示範：<https://heidilee2324.github.io/gameful-learning/scenario-practice/?demo=1>
- 程式放在 `scenario-practice/`，重用 `daily-tasks/daily-scenarios*` 的題庫、作答邏輯與中央視窗；發布時需保留兩個目錄。
- 由儲存庫根目錄執行 `node tools/serve-site.mjs`，預覽 `http://localhost:4175/gameful-learning/scenario-practice/`。
- 全部機制檢查：`node --test daily-tasks/tests/*.test.mjs scenario-practice/tests/*.test.mjs achievements/tests/*.test.mjs`。
- 新儲存鍵為 `teacher-tasks:scenarios:v1`。首次開啟會匯入同來源舊任務的派題歷史與作答，不清空舊資料。
- 已完成的舊情境仍保留原每日獎勵；未領獎的已完成卡自動結算並占原名額，避免當天再領第四項。未完成的舊情境改在新頁繼續，每日原位置補入一般任務。
- 情境完成會保留新手初體驗與成就的完成計數，不增加每日完成數或每日點數。
- 暫不分學段，二十五個情境顯示於同一份清單，由操作者選題；三種互動方式仍隨機。題目待教育專業審閱；未建立自動補題排程。

## 2026-12-12 版本更新

本版直接更新既有 `daily-tasks/` 與 `achievements/`，另新增 `scenario-practice/`，一般入口不帶示範參數。各頁保留 `?demo=1` 的記憶體示範模式；成長手帳可加 `&view=daily` 查看每日任務。未建立另一份會分岔的示範程式。

成長手帳移除示範資料標示與情境入口；情境頁移除兩個導覽入口與示範標示；成就收藏冊移除範例紀錄標示、模式切換與試看提示按鈕。已有的本機真實紀錄不清除。

發布前四組機制測試共 52 項通過；瀏覽器驗證每日／新手／紀念冊、共用情境題庫及作答遷移，以及收藏冊一般／示範模式、1280／390／320px、跨頁入口與記憶體示範隔離，均無頁面 JavaScript 錯誤。
