# 成就收藏冊

「師在不容易」的成就徽章子頁，依共用風格指南製作，支援手機與電腦。

- 正式入口：https://heidilee2324.github.io/gameful-learning/achievements/
- 範例模式：https://heidilee2324.github.io/gameful-learning/achievements/?demo=1
- 從儲存庫根目錄執行 `node tools/serve-site.mjs`，開啟 `http://localhost:4175/gameful-learning/achievements/`。
- 機制檢查：`node --test achievements/tests/achievements.test.mjs`。無須安裝套件或編譯。
- 離線預覽：從根目錄執行 `node tools/build-achievements-preview.mjs`，再開啟 `成就收藏冊-離線預覽.html`。所有成就獎勵共用內嵌 SVG 抽獎券插圖，無須另行下載圖片；離線版可操作成長手帳，情境練習需使用正式網站。

## 功能與資料

提供首次紀念、各階段累積徽章與解鎖提示。每解鎖一枚徽章會發一張成就抽獎券；成就券抽中日常小物／精緻收藏品／稀有主題物的機率為 60%／30%／10%，再於該級物品中等機率抽一款。尚未開放的功能不顯示徽章；四個類別依啟用功能呈現。登入天數採不連續累積，僅在主平台提供已驗證登入事件時啟用。

資料保存在目前瀏覽器的 `teacher-badges:collection:v1`。首次開啟及任務變更時，會從同網站的 `teacher-tasks:journal:v1` 匯入任務完成紀錄，並從 `teacher-tasks:scenarios:v1` 匯入獨立情境完成紀錄；不匯入作答文字，也不讀取事件拾光的記事內容。範例模式只使用記憶體，不保存範例進度。沒有帳號、跨裝置同步或雲端進度。

點選徽章詳情中的解鎖條件，可在本頁開啟既有成長手帳的每日任務、新手任務；情境條件則跳轉至 [獨立情境練習](../scenario-practice/)。僅跳轉不會增加進度；完成後才計數，領獎不會再加一次。情境題依 `questionId` 計算不同完成題目；同一題重做或舊紀錄再次匯入都不重複累積。獨立練習不增加每日完成數。

徽章券透過成長手帳的 `grantTicket('achievement', badgeId)` 寫入相同任務存檔，並以徽章 ID 去重；可前往每日任務的「獎品抽選」使用。示範模式不會寫入抽獎券。心情氣象島等尚未整合入口會顯示說明，等待主平台接上實際畫面。情境累積門檻暫定 3／10／20／30 題；現有題庫共 25 題，暫不分學段，最後階段須待擴充題庫。

## 模組串接

`mountTeacherAchievements(root, options)` 由 `achievements.js` 匯出；可提供 `enabledFeatures`、`onEarn`、`onNavigate`、`onClose`。`onEarn({badgeId,reward,source})` 在新徽章解鎖時發出一次；本頁由 `daily-tasks-engine.js` 將券寫入成長手帳存檔。`onNavigate(destination)` 接收功能、畫面與徽章識別碼，完成跳轉後回傳 `true` 或 `{handled:true,scrollTarget,focusTarget}`。無法處理時回傳 `false`，詳情視窗保留並顯示提示。

對外 API 提供 `recordActivity`、`recordDailyCompletion`、`recordLogin`、`importHistory`、`setAuthenticated`、`setEnabledFeatures`、`getState`、`getInventory`、`openDetails`、`open`、`close`、`destroy`。徽章僅接受具備有效識別碼與時間的紀錄，匯入採合併及去重。計數邏輯在 `achievements-engine.js`，視覺素材在 `achievements-art.js`，徽章條件與任務目的地在 `achievements-data.js`。

## 預設入口與示範

正式入口預設使用一般模式。新使用者從零開始，已有的本機真實進度仍保留，不自動加入範例紀錄。頁面不顯示範例紀錄標示、切換模式或試看獲得提示的按鈕。示範模式保留於 `?demo=1` 專用網址，只使用記憶體；範例操作不保存為一般進度。
