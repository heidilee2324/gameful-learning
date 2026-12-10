# 師在不容易｜Gameful Learning

新手教師支持與教學共創平台。

## 已部署模組

- [教師法律圖書館](https://heidilee2324.github.io/gameful-learning/)｜法規查詢、校事會議自保、真實案例、常見問答、求助資源與自保工具箱。
- [事件拾光](https://heidilee2324.github.io/gameful-learning/event-journal/)：校園事件紀錄、感受整理、經驗回顧與共用心情罐。
- 事件拾光位於 `event-journal/`，不作為網站首頁。主畫面的建置由使用者另行決定。
- 原有法律圖書館的 `index.html` 及其他組員檔案繼續保留。

## 部署與維護

GitHub Pages 使用 `main` 分支的 `/ (root)`。事件拾光使用原生 JavaScript 模組，將本機 `multimedia-event-organizer/dist/` 的網頁與素材同步到 `event-journal/`，保留相對位置即可。

網站不會將事件紀錄上傳至 GitHub，紀錄保存在使用者自己的瀏覽器。本機預覽與正式網站不會自動共用資料；目前尚未支援匯入及跨裝置同步。

儲存庫原名 `teacher-law-library`，已依專案需求改名為 `gameful-learning`。詳細發布說明見 [DEPLOYMENT.md](./DEPLOYMENT.md)。
