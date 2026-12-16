# 師在不容易｜成長手帳

新手任務、每日任務與成長紀念冊的靜態模組。情境練習已拆成獨立頁面。

- [一般模式](https://heidilee2324.github.io/gameful-learning/daily-tasks/)
- [每日任務示範](https://heidilee2324.github.io/gameful-learning/daily-tasks/?demo=1&view=daily)
- [新手紀念冊示範](https://heidilee2324.github.io/gameful-learning/daily-tasks/?demo=1&view=album)
- [獨立情境練習](https://heidilee2324.github.io/gameful-learning/scenario-practice/)

## 每日任務

每天台灣時間 06:00 更新，固定為心情覺察、微小成就各一項，加上從教學靈感、回顧反思、自我照顧、教學題材發想、布置小島、更換角色外觀、紓壓小遊戲七類抽選的一項。領獎後不補第四張；頁面開著也會自動換日。

每日清單不再出現情境卡，也不顯示學段選擇視窗。頁首不顯示「示範資料」標示或情境練習入口；情境練習由獨立網址進入。一般任務詳情仍在中央淡入淡出，圖示呼吸微光表示可領獎，已領後保留卡片與進度。

## 抽獎券與獎品

每日任務領獎每項取得一張每日券；每枚成就徽章解鎖取得一張徽章券。每日券抽中小島日常小物／精緻收藏品／稀有主題物的機率為 75%／22%／3%；成就券為 60%／30%／10%。先抽級別，再從該級的 8／7／5 款獎品中等機率選一款。券只能抽一次，抽中物品會加入同一瀏覽器的獎品欄。任務手帳以券來源及任務或徽章識別碼去重。

頁首顯示目前券數；「獎品抽選」頁可查看兩種券的機率、抽取與已獲獎品。新手任務維持成長點數獎勵。

## 舊情境資料

舊未完成情境存入封存資料並以一般任務替換原卡，在獨立頁面可繼續原作答。舊已完成或已領情境保留原名額；已完成未領的自動結算一次，避免當天多派第四項。點數、新手、每日完成與成就歷史保留。

新頁面會合併舊派題歷史，保留草稿並避免再次派題；新完成情境只計入情境成就與新手初體驗，不增加每日完成數或每日獎勵。詳見 [情境練習說明](../scenario-practice/README.md)。

## 本機啟動與測試

無須安裝前端套件或編譯。在儲存庫根目錄執行：

```sh
node tools/serve-site.mjs
node --test daily-tasks/tests/*.test.mjs scenario-practice/tests/*.test.mjs achievements/tests/*.test.mjs
```

開啟 `http://localhost:4175/gameful-learning/daily-tasks/?demo=1&view=daily`。單獨預覽每日頁也可執行 `node daily-tasks/tools/serve.mjs`，但跨頁連結需要上述完整網站伺服器。

瀏覽器腳本 `daily-tasks/tools/browser-check.cjs` 檢查每日、新手與紀念冊，`scenario-practice/tools/browser-check.cjs` 檢查獨立情境、舊資料搬移與成就。需可用的 Playwright 與 Chrome；前者接受 `PREVIEW_URL`，後者接受 `SITE_URL`。

## 檔案與資料限制

- `daily-tasks.js`、`daily-tasks.css`：新手、每日清單與領獎介面。
- `daily-tasks-engine.js`、`daily-tasks-data.js`：換日、抽選、獎勵與舊資料轉換；舊情境卡定義僅供相容，不再派出。
- `daily-scenarios-data.js`、`daily-scenarios-extra.js`：五類、二十五題共用原創題庫。
- `daily-scenarios-state.js`、`daily-scenarios-ui.js`、`daily-scenarios.css`：供獨立情境頁重用的作答邏輯、中央視窗與樣式。

一般模式使用目前瀏覽器的 `teacher-tasks:journal:v1`；自由文字與派題紀錄移由獨立情境頁的 `teacher-tasks:scenarios:v1` 保存，舊封存仍保留。示範只在記憶體運作，不寫入一般進度。沒有帳號、雲端保存或跨裝置同步；不同網站來源的進度不會自動同步。

心情、資源、布置與小遊戲等外部功能仍需主平台發送完成事件；尚未接共用錢包或小島擺放。未啟用自動補題或草稿排程。
