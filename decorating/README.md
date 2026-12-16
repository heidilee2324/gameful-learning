# 裝飾屋

網站：<https://heidilee2324.github.io/gameful-learning/decorating/>

## 功能

- 使用每日／新手任務券抽取飾品的機率為 common／rare／epic 75%／22%／3%；成就徽章券為 60%／30%／10%。抽獎時可選券種。
- 角色圖鑑有 10 種夥伴、每種 20 件飾品。已集滿的稀有度不再抽取，剩餘權重重新分配；重複飾品不會抽到。
- 小島裝飾、角色配件可收藏與穿戴，頁面附小島／角色預覽。
- 抽獎券與每日任務 `teacher-tasks:journal:v1`、成就徽章 `teacher-badges:collection:v1` 使用相同網站來源的瀏覽器本機資料。

## 本機檢查

從儲存庫根目錄執行：

```powershell
node decorating/test.mjs
node decorating/test.mjs --http
node tools/serve-site.mjs
```

再開啟 <http://localhost:4175/gameful-learning/decorating/>。測試涵蓋抽選機率、券種、圖鑑與裝備保存。角色飾品、小島素材及夥伴底圖已收在 `assets/`，頁面不依賴儲存庫外的圖片路徑。
