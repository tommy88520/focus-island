# 交接（2026-12-22 傍晚——隱藏地圖 1、2 做完，等看截圖、等部署）

> 固定 7 段、整份改寫、**≤4KB**。**只在 master 上改這份**（兩台電腦靠它互通，方法見 `.claude/skills/handoff`）。細節 grep `docs/HANDOFF_ARCHIVE.md`。

## 1. 版本
- 正式站：前端 v1.40.2（`4f1c591`：第五批五張、管理員傳送門、聖誕樹重畫）、後端 `68e72f0`（836）。
- master 比正式站新、**不能部署**：TEMP 開關（`CityScene.vue` 的 `__me/__cityScale/__cityNight`、`SeatScenePixel.vue` 的 `__player`）＋`cityStub.ts`。後端 `ea049d6`（860）已 push 沒部署。
- 上線每次都要他點頭；**後端先部署、前端後**。傳送門：`users.perks.teleport`，已給他的帳號（好友碼 SJPH4R＝id 1）。

## 2. 進行中（他說**畫圖先暫停**，下個 session 再做）
- 〔筆電・master・12-22 傍晚〕隱藏地圖（`docs/PLAN_HIDDEN_WORLDS.md`），**等他看截圖、點頭部署**：
  - 1 雲頂試煉塔 `skytower` 837–848：5 層做完，全程自動走過一次。規則 `pages/index/tower.ts`、樓層 `CityDef.floors`（同一座標系的不同區塊，後端不用改）、2F／3F 美術 `skytowerTrials.ts`。截圖「截圖/雲頂試煉塔/五層版」。
  - 2 浮雲群島 `cloudisles` 849–860：四個待修都修了，截圖「截圖/浮雲群島/第二版」。
  - 部署前：拿掉 TEMP 開關和 `cityStub.ts`、build、後端先。3–6 還沒動；全做完再試做立體實景。

## 3. 等使用者決定
1. 試煉塔 5 層、浮雲群島第二版的截圖可不可以、要不要部署這兩張。
2. 真機試：Android 通知、iPhone 主畫面＋通知、邀請坐下自動開始、隱藏地圖、好友邀請。
3. 還沒挑：公會／讀書小組、UptimeRobot（要他帳號）。cron-job.org 排程要他自己關。

## 4. 下次要看
- 他登入專注一輪後：排行有算到、log 沒大量 `adjusted`、買小吃別人看得到。
- 農曆新年 2027-01-29 起；dev 用 localStorage `focus_island_debug_now` 預覽，十二生肖還沒進地圖看。
- 接手照例查 `bug_reports`。

## 5. 使用者新規則（原話在存檔）
- **助手一次只開 1 個**（16GB）。新城市規格 `docs/CITY_BRIEF.md`。動漫風地圖名字、造型全部原創。
- **美感第一**：畫完自己截圖挑毛病修好再給他看；截圖放桌面「截圖/<地圖>」並打開資料夾。
- 喜歡日本，日本優先。回覆每一句繁中。每個新功能顧手機版。
- 他離開時可排程接著做；排程裡**不能部署**。

## 6. 最近做完
- 12-22（筆電）高美濕地收尾→v1.40.0 第五批部署；v1.40.1 管理員傳送門；v1.40.2 聖誕樹重畫；隱藏地圖規劃六張；試煉塔、浮雲群島（含入口）。
- 12-10 台灣第五批 1–4；12-09 v1.39.0。

## 7. 已知問題
- 沒有測試（前端 vue-tsc、lint；後端 go test）。
- 隱藏地圖解鎖是前端判斷（用的章分鐘已被伺服器核對；連續天數是本機的）。
- 去找他還是整頁重新載入。Android 通知要分頁開著。農曆 2041 起要加表。
- 截圖用 puppeteer-core（腳本在 session scratchpad，會被清；寫法：headless shell 在 `~/.cache/puppeteer`）；筆電 node 在 `~/.nvm/versions/node/v24.22.2/bin`。
- 高美濕地縮到最小看時海上有一塊深色長方形（正常倍數看不到）。後端 `dump.rdb` 不要 commit。
