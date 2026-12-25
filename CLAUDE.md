# Focus Island（像素風線上自習室）——前端

> 每個 session 都整份載入，只放每次都用得到的。現況在 `HANDOFF.md`（**接手先讀**）；功能細節 grep `docs/ARCHITECTURE.md`；
> 過去的交接 grep `docs/HANDOFF_ARCHIVE.md`；連線流程 `WS_SECURITY_FLOW.md`；對外介紹 `README.md`（文字使用者決定）。

Quasar（Vue 3 + TS、`<script setup>`）SPA＋Pinia，Tailwind v4 跟 Quasar 並用。正式網址 https://focus-island.huangyanming.com 。
後端是另一個 repo `COMEANC13-backend`（Go，私人），後端改動去那邊做。

- **接手**：「接手」／`/takeover`；**交接**：「交接」／`/handoff`（`.claude/skills/`）。Claude 的記憶每台機器各自的，跨機器的規則寫這份。
- **兩台電腦（筆電、家機）常同時開 session**，唯一互通的地方是 **`origin/master` 上的 `HANDOFF.md`**：在分支上也讀、也只寫 master 那份
  （方法在 `handoff` skill）；開工前在第 2 段認領，版本號合回 master 時才決定。
- 版號：`package.json` 的 version（頁面左側選單顯示），發版 bump＋`git tag vX.Y.Z`。
- 指令：`npm run dev`、`npm run build`（→ `dist/spa`）、`npm run lint`、`npx vue-tsc --noEmit`（沒有測試）。Node 22.12+。
  環境變數 `VITE_BACKEND_API_URL`、`VITE_BACKEND_WS_URL`（`.env.local`；沒設連 `ws://localhost:8080`）。
- **部署**：前後端都在維護者自己的機器上（Cloudflare Tunnel）。**push 不會自動上線**，要跑部署腳本——在後端 repo `deploy/home/README.md`
  （這份公開 repo 不寫機器細節）。部署完到網站實際看一次。沒有備援主機（Vercel 10-16 已刪），壞了就 revert 再部署。

## 鐵律
1. **座位順序不能動**：編號 NN ↔ 地圖 slot 順序，只能加在最後面，同時加大後端 `seatsPerZone`。
   現在每區 908：圖書館 18、101 6、動物園 6（25–30，獨立地圖）、士林夜市 12（31–42，獨立地圖，主地圖上留著編號不畫）、海灘 8、F1 22、環河公園 16、北投溫泉 16、F1 月台長椅 6、台北／台中／高雄大獎賽看台各 12、基隆廟口夜市 16、主地圖台北車站 10（163–172）、四四南村 16（173–188）、
   之後是各城市的指標地圖每個 12（`pixel/city.ts` 的 `CITY_ORDER` 順序：台南 189–200、臺中 201–212、高雄 213–224、淡水 225–236、日月潭 237–248、花蓮 249–260、基隆 261–272、新竹 273–284、嘉義 285–296、宜蘭 297–308、台東 309–320、墾丁 321–332、澎湖 333–344、阿里山 345–356、桃園機場 357–368、京都 369–380、大阪 381–392、神戶 393–404、東京 405–416、奈良 417–428、札幌 429–440、廣島宮島 441–452、福岡 453–464、沖繩 465–476、首爾 477–488、曼谷 489–500、舊金山 501–512、拉斯維加斯 513–524、洛杉磯 525–536、紐約 537–548、吉隆坡 549–560、上海 561–572、金澤 573–584、橫濱 585–596、函館 597–608、九份 609–620、小琉球 621–632、綠島 633–644、鹿港 645–656、清境 657–668、屏東海生館 669–680、基隆港 681–692、基隆監獄 693–704、苗栗 705–716、金門 717–728、馬祖 729–740、蘭嶼 741–752、隱藏地圖魔法世界 `magic` 753–764、異世界 `isekai` 765–776、台灣第五批 平溪十分 `shifen` 777–788、野柳 `yehliu` 789–800、太魯閣 `taroko` 801–812、三峽 `sanxia` 813–824、高美濕地 `gaomei` 825–836、隱藏地圖雲頂試煉塔 `skytower` 837–848、浮雲群島 `cloudisles` 849–860、運河水都 `canalcity` 861–872、巨木之森 `giantwood` 873–884、蒸汽飛空港 `airship` 885–896、星空鐵道 `startrain` 897–908，最後一塊；隱藏地圖在 `cityMeta` 設 `hidden`，車站不列，入口和解鎖條件在 `pages/index/secrets.ts`）。城市可以設 `line`（淡水在紅線、東部和阿里山走台鐵、桃園機場走機場捷運、國外的城市設 `country`（`COUNTRIES`：日、韓、泰、美、馬、中），車站只列同一國的城市＋飛回台灣，換國家一律經過桃園機場出境口 `gate`；日本走 JR，沖繩和美國城市之間是國內線 `line: 'flight'`（過場播飛機），只有一個城市的國家 `line: 'metro'`，預設高鐵；墾丁、澎湖在高鐵那排、站名寫轉乘）。有碼頭 `pier` 的地圖（基隆港、澎湖、小琉球、綠島、馬祖、蘭嶼）之間搭郵輪，過場是船。
2. 同一個帳號（userId）同時只留一條連線（10-20 使用者要的）：新的連上，舊的收到 4001 關掉、跳「在這裡繼續」，不會自己重連；
   背景分頁和舊版前端（沒帶 `v=2`）是 passive，只會擋自己、不踢人（免得互踢）。座位還是記在分頁（sessionId）上。
3. 座位只有換位子或斷線才放掉（沒有離開訊息），站起來只是保留中。
4. WS 訊息種類、表情（`EMOTE_IDS` ↔ 後端 `allowedEmotes`）跟後端對好，加新的要後端先改。
5. `WidgetPage.vue` 共用 `FocusClockPanel`＋`AmbientAudioPlayer`，這兩個**不能用固定定位**。
6. 路人、動物、計程車、海灘遊客、`demo_` 機器人都是用時間算的裝飾；載具每個瀏覽器自己的。不要為它們加伺服器狀態或訊息。
7. **repo 是公開的**：文件、commit 不寫機密、不寫其他專案或機器的細節。Google OAuth Client ID 是公開值，可以進 repo。

## 使用者的規則
- 一律繁體中文（含進度回報）；回覆短，先講結論和要他做什麼。
- 交代的事做得到就直接做，不要列步驟叫他做；只有要他帳號的（Cloudflare、Google 後台）才請他動手。
- **每個新功能都要顧手機版**（他常用 iPhone，~375–402px 寬）：面板、按鈕列不能爆版或擠成一排，觸控目標夠大，
  不能只有 icon 沒字；做完用手機尺寸實際截圖看過再交。不要等他提醒。
- 美術跟手感優先，畫面醜他會在意。新地圖要做精緻：參考實景的地標、有名的店家都要有，做完用截圖逐區看過（遠景＋近景＋手機）。**不要為了功能改掉既有的美術**，要讓人注意到就加提示（牌子、名牌）。
- 他回報 bug 會錄影放在 `~/Desktop/截圖/`。
- **編譯、截圖、部署前先查筆電和家機的負載和記憶體**（`uptime`、`memory_pressure -Q`、`sysctl vm.swapusage`），忙就等；重的事一次一件、用 `nice`，不要操到當機（12-25）。畫圖可以同時開 4 個助手（12-25 放寬），截圖、型別檢查、打包盡量用家機跑、最多同時 2 件。

## 坑
- Quasar `.flex` 會加 `flex-wrap: wrap`，一行的列加 `!flex-nowrap`。Quasar 全域 CSS 蓋過 Tailwind：`hidden`、`flex`、標題字級要用 `!`
  （`md:!hidden`、`!text-sm`）；`dark:` 跟 Quasar 的 `body--dark`。
- 輸入框：iPhone 點到字小於 16px 的會自動放大；`app.scss` 已讓觸控裝置上所有 input／textarea／select 一律 16px（蓋過 Tailwind 字級），新加的輸入框提示字要在 16px 下放得下。
- 像素 UI：`app.scss` 的 `pixel-panel／btn／field／track`＋`--px-*` 顏色，同一元素不要再疊 Tailwind 的 `bg-／border-／shadow-`；`font-pixel` 只有英數。
- 本機沒後端：座位用預設值畫；樓梯要 `/api/v1/library/floors` 有回應才出現。
- 預先畫好的圖（地圖底圖、有字的建築）用 `pixelUtil` 的 `layerCanvas`＋`drawLayer`（照畫面倍數×螢幕像素畫），不要開 1 倍畫布再放大，字和線會糊；畫布用 `canvasDpr()`。
- 地圖有負座標（101 x<0、台北車站 y<0），鏡頭／小地圖／光影用 world 範圍。

## 程式在哪
- `pages/IndexPage.vue` 主頁；連線 `pages/index/composables/useLibrarySocket.ts`＋`actions/`。
- 場景：`SeatScenePixel.vue`（主地圖：北邊台北車站、東邊四四南村在 `pixel/xinyi.ts`＋`xinyiArt.ts`）、
  `CityScene.vue`（台灣各城市的指標地圖，從台北車站搭高鐵去；共用玩法，每個城市一份資料＋美術：`pixel/city.ts` 型別與順序、`cities.ts` 註冊（去的時候才下載）、`cityMeta.ts` 城市目錄（車站面板、過場用；新城市兩邊都要加，值要一樣）、`cityItems.ts` 小吃、`cityArt.ts` 共用畫法（街屋、路燈、行道樹、攤車…）、台南 `tainan.ts`＋`tainanArt.ts`、臺中 `taichung.ts`＋`taichungArt.ts`、高雄 `kaohsiung.ts`＋`kaohsiungArt.ts`、淡水 `tamsui.ts`＋`tamsuiArt.ts`、日月潭 `sunmoon.ts`＋`sunmoonArt.ts`、花蓮 `hualien.ts`＋`hualienArt.ts`、基隆 `keelung.ts`＋`keelungArt.ts`、新竹 `hsinchu.ts`＋`hsinchuArt.ts`、嘉義 `chiayi.ts`＋`chiayiArt.ts`、宜蘭 `yilan.ts`＋`yilanArt.ts`、台東 `taitung`、墾丁 `kenting`、澎湖 `penghu`、阿里山 `alishan`、桃園機場 `airport`、京都 `kyoto`、大阪 `osaka`、神戶 `kobe`、東京 `tokyo`、奈良 `nara`、札幌 `sapporo`、廣島宮島 `hiroshima`、福岡 `fukuoka`、沖繩 `okinawa`、首爾 `seoul`、曼谷 `bangkok`、舊金山 `sanfrancisco`、拉斯維加斯 `lasvegas`、洛杉磯 `losangeles`、紐約 `newyork`、吉隆坡 `kualalumpur`、上海 `shanghai`、金澤 `kanazawa`、橫濱 `yokohama`、函館 `hakodate`、九份 `jiufen`、小琉球 `xiaoliuqiu`、綠島 `greenisland`、鹿港 `lukang`、清境 `qingjing`、海生館 `aquarium`、基隆港 `keelungport`、基隆監獄 `keelungprison`、苗栗 `miaoli`、金門 `kinmen`、馬祖 `matsu`、蘭嶼 `lanyu`、十分 `shifen`、野柳 `yehliu`、太魯閣 `taroko`、三峽 `sanxia`（各自 `.ts`＋`Art.ts`）；夜市桌椅、燈泡串、牌樓、石椅、椰子樹、海浪在 `cityArt.ts` 共用）、`F1HubScene.vue`（F1 月台：選賽道）→ `F1Scene.vue`／`GrandPrixScene.vue`（台北台中高雄，賽道 `pixel/circuits.ts`＋`gpTrack.ts`、城市 `gpCity.ts`、地標 `gpArt.ts`、月台 `hubArt.ts`）、`MiaokouScene.vue`（基隆廟口夜市，資料 `pixel/miaokou.ts`、美術 `miaokouArt.ts`）、`ShilinScene.vue`（士林夜市，`pixel/shilin.ts`＋`shilinArt.ts`）、`ZooScene.vue`（動物園，`pixel/zoo.ts`＋`zooArt.ts`）、`RiverParkScene.vue`、`BeitouScene.vue`、`HomeScene.vue`（自己的家）；獨立地圖的 scene id 在 `sceneRemotes.ts` 的 `MAP_SCENES`（跟後端 allowedScenes 對好）；`pixel/`：`pixelMap`（座位家具）、`pixelWorld`（戶外）、`pixelArt`、`pixelThemes`；
  `seatNavigation.ts`（碰撞、A*）。
- `composables/`：`useAmbientAudio`＋`synthAmbience`（音樂）、`useYouTubeTv`（YouTube）、`usePlayerPrefs`、`useAccount`（Google 登入）、`groupFocus`。
  分享位置 `pages/index/shareLocation.ts`。旅行護照 `pages/index/passport.ts`＋`PassportPanel.vue`（章存在 `PlayerPrefs.stamps`，階級用分鐘算、集滿一區送花園紀念品 `homeArt.ts` 的 `sv*`）。專注結算卡 `FocusSummaryCard.vue`＋分享圖 `focusShareImage.ts`。每日任務＋連續天數 `composables/useDailyQuests.ts`＋`components/DailyQuestPanel.vue`（頁首按鈕）。好友在線／去找他／邀請一起專注／本週排行 `useFriends.ts`＋`FriendsPanel.vue`＋`pages/index/friendTravel.ts`（WS `INVITE`）。聖誕活動（每年 12 月）`pixel/xmas.ts`、城市放樹 `CityDef.xmasTree`；農曆新年 `pixel/lunar.ts`（查表到 2040，十二生肖都畫了，2041 起要加）、城市燈籠 `CityDef.lunarSpot`、紅包 `RedEnvelopeCard.vue`，活動日期走 `eventClock.ts`（dev 可用 `focus_island_debug_now` 假裝日期）。加到主畫面＋通知說明 `composables/installGuide.ts`＋`components/InstallGuideDialog.vue`；通知用的 service worker `public/notify-sw.js`（只發通知、不快取，`focusNotify.ts` 註冊）。雲端存檔被伺服器核對（專注幣、護照分鐘、每日任務，回 `adjusted` 就照改，`useAccount.applyAdjusted`）。全服排行 `composables/useLeaderboard.ts`（好友面板排行榜分頁）。番茄鐘 `stores/pomodoro.ts`＋`workers/timer.worker.ts`。

美術參考 Gather（2D 像素）；優先 CC0 素材，沒有就照 Kenney 色盤用程式畫。
