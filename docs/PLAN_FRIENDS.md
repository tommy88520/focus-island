# 計畫：紀錄延長、好友強化、好友本週排行（2026-12-04 夜排定）

照順序做：**A 紀錄延長 → B 好友強化 → C 好友本週排行**。公會／讀書小組排到更後面，這次不做。
規則：`CLAUDE.md` 鐵律＋使用者規則（每句繁中、手機 375／402 截圖看過、不改既有美術、助手一次最多 1 個）。
**排程裡不部署**，只 commit＋push。版本號合回 master 時才定（台灣第四批在筆電的 `wip/taiwan4`，**不要碰**）。

## 分支
- 前端：從 master 開 `wip/friends`；後端 `COMEANC13-backend` 也從 master 開 `wip/friends`。
- 後端**不要在部署用的那份資料夾裡改**（部署腳本會在那裡 `git pull`），用另一份 clone 或 worktree。
- 每項做完：前端 `npx vue-tsc --noEmit`＋`npm run lint`；後端 `go build ./... && go vet ./internal/...`；commit＋push 分支。
- 全部做完、手機截圖看過 → 合回兩邊的 master（不 bump 版號、不部署）→ `/handoff`（HANDOFF 只寫 master）。

## A. 紀錄延長（只動前端，小）
- `stores/pomodoro.ts` 的 `HISTORY_MAX_DAYS` 30 → **180**（連續天數、進度頁才不會卡在 31 天）。`currentStreak` 迴圈上限跟著改。
- 雲端 `PUT /me/data` 上限 64KB：180 天約 12KB，先算一下現在最大的資料（花園 300 格＋護照）加起來不會爆；爆的話歷史改存 `[date, sec, sessions]` 陣列。
- `useAccount.ts` 的 `mergeProgress` 確認兩邊合併後也是 180 天。

## B. 好友強化（後端先、前端後）
### B1 後端：好友在線、在哪、在做什麼（`friend_handler.go`、`library_handler.go`）
- `Client` 已有 `lastSpot`（名字、地圖、坐著，來自 POS）；加 `focusing`（MOVE 的 `state == "FOCUS"` 時 true，READY／BREAK false），和 POS 的 x、y。
- `GET /me/friends` 每個好友多一個 `presence`：`{online, scene, room, x, y, seated, focusing, inHome}`。
  - 跟 `GetLiveOnline` 一樣用 `GlobalHub.Snapshot` 拿一次（3 秒逾時拿不到就全部 `online:false`，不要卡住）。
  - 在**別人**家（第三個人）只回 `inHome:"other"`，不透露是誰家；在自己家回 `inHome:"own"`。
  - **隱身**：好友的雲端 prefs 有 `hidePresence: true` 就一律回 `online:false`。
- 每個好友多一個 `days`：從他同步上來的 `data.progress`（`history`＋今天）取最近 30 天 `[[date, seconds], ...]`，前端自己算今天、連續、本週。數字是前端回報的（跟專注幣一樣不核對），只給好友看，先接受。
### B2 前端：好友面板（`FriendsPanel.vue`、`useFriends.ts`）
- 好友一列：🟢 在線／⚪ 離線、📍 地圖名（用 `passportPlaces`／`cityMeta` 的 emoji＋名字）、🍅 專注中、今天 X 分、🔥 連續 N 天。在線的排前面，面板開著每 30 秒刷新。
- **「去找他」**按鈕（在線、不在別人家、不在賽車地圖時）：沿用 `shareLocation.ts` 的流程（樓層分區＋地圖＋x、y），跟打開分享連結一樣走過場；專注中先問要不要結束。在他自己家 → 走現成的「去他家」。
- 設定頁加「隱身（好友看不到我在線、在哪）」開關，存 `PlayerPrefs.hidePresence`（雲端同步）。
### B3 邀請一起專注（後端＋前端）
- 新 WS 訊息 `INVITE {to}`（加進 `clientMessageTypes`）：只能邀**已同意的好友**（查 `friendshipBetween`，在 readPump 做、不要在 Hub.Run 裡查 DB），同一連線 ≥10 秒一次；送到對方**任何房間**的分頁（參考 HOME 的跨房間送法）。
  伺服器補上邀請人的名字、`room`、`scene`、x、y；前端帶番茄鐘 `{base, left, running}`（數字夾在合理範圍）。
- 收到的人：跳卡片「XX 邀你一起專注（在 📍台南，還剩 18 分）［去找他一起專注］［不要］」。按去 → 走「去找他」，到了 `store.alignTimer(base, left)`＋開始。
  勿擾中、封鎖名單裡的人、自己正在專注 → 不跳（只在好友面板留一行「XX 剛剛邀你」）。
- 邀請人那邊：好友列「邀請一起專注」按鈕（對方在線才有），送出後按鈕變「已邀請」60 秒。
- 前後端的 WS 型別都要對好（鐵律 4）；後端 `CLAUDE.md` 的 Friends 段、前端 `docs/ARCHITECTURE.md` 補一條。

## C. 好友本週排行（只動前端，用 B1 的 `days`）
- 好友面板加分頁「本週排行」：自己＋所有好友，本週（週一到今天，本地日期）專注分鐘由多到少；前三名 🥇🥈🥉，每列附 🔥 連續天數。
- 下面一行小字：「數字是各自裝置回報的」。沒有好友時顯示加好友的說明＋自己的好友碼。
- 自己的數字直接用 `store`（不用等同步）；好友的數字跟同步頻率一樣新（`useAccount` 改動後幾秒上傳）。

## 做完要交代
- HANDOFF 第 3 段：「v1.36.0 要一起上的東西（每日任務、台灣第四批、好友）等他看過再部署；**後端先部署**（presence、INVITE），前端後」。
- 第 4 段：請他用兩個帳號試「去找他」、邀請一起專注、隱身、排行。
