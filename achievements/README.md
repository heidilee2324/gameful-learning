# 成就收藏冊

「師在不容易」的成就徽章子頁，依共用風格指南製作，支援手機與電腦。

- 正式入口：https://heidilee2324.github.io/gameful-learning/achievements/
- 範例模式：https://heidilee2324.github.io/gameful-learning/achievements/?demo=1
- 從儲存庫根目錄執行 `node tools/serve-site.mjs`，開啟 `http://localhost:4175/gameful-learning/achievements/`。
- 機制檢查：`node --test achievements/tests/achievements.test.mjs`。無須安裝套件或編譯。

## 功能與資料

提供首次紀念、各階段累積徽章、解鎖提示與飾品收藏。尚未開放的功能不顯示徽章；四個類別依啟用功能呈現。登入天數採不連續累積，僅在主平台提供已驗證登入事件時啟用。

資料保存在目前瀏覽器的 `teacher-badges:collection:v1`。首次開啟及任務變更時，會從同網站的 `teacher-tasks:journal:v1` 匯入完成紀錄；沒有讀取事件拾光的記事內容。範例模式只使用記憶體，不保存範例進度。沒有帳號、跨裝置同步或雲端進度。

點選徽章詳情中的解鎖條件，可在本頁開啟既有成長手帳的每日任務、新手任務或今日派發的情境題。僅跳轉不會增加進度；完成後才計數，領獎不會再加一次。情境題依 `questionId` 計算不同完成題目；同一題重做不重複累積。今日未派發情境題時提供說明，不額外增加每日三項任務。

心情氣象島等尚未整合入口會顯示說明，等待主平台接上實際畫面。情境累積門檻暫定 3／10／20／30 題；現有題庫共 25 題，每學段 5 題，最後階段須待擴充題庫。飾品目前自動加入收藏冊清單；小島實際擺放仍需主平台整合。

## 模組串接

`mountTeacherAchievements(root, options)` 由 `achievements.js` 匯出；可提供 `enabledFeatures`、`onNavigate`、`onClose`。`onNavigate(destination)` 接收功能、畫面與徽章識別碼，完成跳轉後回傳 `true` 或 `{handled:true,scrollTarget,focusTarget}`。無法處理時回傳 `false`，詳情視窗保留並顯示提示。

對外 API 提供 `recordActivity`、`recordDailyCompletion`、`recordLogin`、`importHistory`、`setAuthenticated`、`setEnabledFeatures`、`getState`、`getInventory`、`openDetails`、`open`、`close`、`destroy`。徽章僅接受具備有效識別碼與時間的紀錄，匯入採合併及去重。計數邏輯在 `achievements-engine.js`，視覺素材在 `achievements-art.js`，徽章條件與任務目的地在 `achievements-data.js`。
