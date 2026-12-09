<div align="center">

<img src="public/icons/logo.svg" width="96" height="96" alt="Focus Island" style="image-rendering: pixelated" />

# Focus Island

**一間 24 小時開著燈的像素風線上自習室。**
挑個位子坐下、按下番茄鐘，跟同一層樓的人一起安靜專注。

[**立即入座 → focus-island.huangyanming.com**](https://focus-island.huangyanming.com/)

![Vue 3](https://img.shields.io/badge/Vue_3-35495E?logo=vuedotjs&logoColor=4FC08D)
![Quasar](https://img.shields.io/badge/Quasar-1976D2?logo=quasar&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Go](https://img.shields.io/badge/Go_·_Gin-00ADD8?logo=go&logoColor=white)
![WebSocket](https://img.shields.io/badge/WebSocket-realtime-010101)
![PWA](https://img.shields.io/badge/PWA-ready-5A0FC8?logo=pwa&logoColor=white)

</div>

<p align="center">
  <img src="docs/screenshots/library-day.png" alt="白天的圖書館：書牆、樓梯、自習桌與懶骨頭區" width="100%" />
</p>

<table>
  <tr>
    <td width="68%"><img src="docs/screenshots/library-night.png" alt="夜間模式：落地燈與檯燈的暖光" /></td>
    <td width="32%"><img src="docs/screenshots/mobile.png" alt="手機版：鏡頭跟著人物走" /></td>
  </tr>
  <tr>
    <td align="center"><sub>深色模式是「入夜後開著燈的圖書館」</sub></td>
    <td align="center"><sub>手機版：地圖為主，左手搖桿、右手打招呼</sub></td>
  </tr>
</table>

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/beitou.png" alt="北投溫泉：泡在露天溫泉裡專注" /></td>
    <td width="50%"><img src="docs/screenshots/park.png" alt="環河公園：櫻花季的湖畔咖啡與運河" /></td>
  </tr>
  <tr>
    <td align="center"><sub>♨️ 北投溫泉：走進露天溫泉就能泡著專注</sub></td>
    <td align="center"><sub>🌸 環河公園：櫻花季的湖畔咖啡，店員會幫你點飲料</sub></td>
  </tr>
</table>

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/station.png" alt="主地圖北邊的台北車站：黑白格子大廳、LED 看板與閘門" /></td>
    <td width="50%"><img src="docs/screenshots/tainan.png" alt="臺南孔廟：大成殿與明倫堂前的書桌" /></td>
  </tr>
  <tr>
    <td align="center"><sub>🚉 台北車站：一張路線圖搭到所有地方</sub></td>
    <td align="center"><sub>🏯 臺南孔廟：坐在明倫堂前的書桌讀書，「全臺首學」</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/miaokou.png" alt="基隆廟口夜市：黃色燈籠招牌的攤位與奠濟宮" /></td>
    <td width="50%"><img src="docs/screenshots/villa.png" alt="大宅：浴室、雙人床、客廳電視和沙發" /></td>
  </tr>
  <tr>
    <td align="center"><sub>🏮 基隆廟口夜市：用專注幣跟攤位買小吃</sub></td>
    <td align="center"><sub>🏠 自己的家（大宅）：客廳電視放 YouTube，朋友來可以一起看</sub></td>
  </tr>
</table>

## 有什麼

**自習室本身**
- 🪑 **即時座位同步**：誰坐在哪裡、誰剛離開，同一個房間的人都即時看得到。同一個帳號同時只會在一個裝置／分頁上線，新開的會把舊的請下線（舊的那邊按「在這裡繼續」就能接回來）。
- 🧭 **走進圖書館**：Gather 風格的俯視像素地圖。用 WASD／方向鍵走路，或點地板、點座位自動尋路（A*）過去坐下。一進頁面就能直接用鍵盤走。
- 🏝️ **四種分區**：每層樓有靜謐森林、城市咖啡、深海艙、圖書館四個分區，各有自己的場景和環境音；走樓梯上下一層，或搭電梯直達任何一層、換到同層的其他分區（數字鍵選樓層、`Z` `X` `C` `V` 選分區）。
- ⏱️ **不會被瀏覽器拖慢的番茄鐘**：倒數跑在 Web Worker 裡，切到背景分頁也不會被降頻；開了「一起專注」就每個整點、半點自動開始 25 分鐘，同時在線的人對齊同一個時鐘。

**走出去：一整個台灣**
- 🗺️ **主地圖**：館外連著北邊的台北車站（黑白格子大廳、LED 看板、閘門）、東邊的四四南村（好丘、榕樹下下象棋、大草坪，週末有簡單市集）、左邊台北 101、南邊的陽光沙灘。每個地方都有位子可以坐下專注。
- 🚉 **一張路線圖搭到所有地方**：台北車站的閘門、101 旁的捷運站口都是同一張路線圖——
  - 紅線：同一層的其他分區、劍潭（🍗 士林夜市）、♨️ 北投溫泉
  - 綠線：🌸 環河公園（櫻花季／雪季、湖畔咖啡、遊船）
  - 台鐵：🏮 基隆廟口夜市（黃色燈籠攤位、奠濟宮求籤、雨都會下雨）
  - 文湖線：🐼 動物園（大貓熊館、企鵝館、無尾熊館…，可以租腳踏車騎）
  - F1 專線：🏎️ F1 月台，再選台北、台中、高雄三條大獎賽賽道（開車跑圈、看台專注）
  - 高鐵：台灣各城市的指標地圖——🏯 **臺南孔廟**（大成殿、明倫堂前的書桌、泮池、林百貨、度小月、府中街、莉莉水果店）、🍦 **臺中**（宮原眼科、第四信用合作社、綠川、中山綠橋、紅磚臺中車站舊站）、⚓ **高雄**（駁二、愛河與愛之船、草皮輕軌、高雄流行音樂中心、鹽埕老店）、🛶 **日月潭**（水社、遊艇、拉魯島、向山自行車道、玄光寺阿婆茶葉蛋、慈恩塔）
  - 紅線坐到底是 🌅 **淡水**（紅毛城、老街、福佑宮、金色水岸、渡船頭）；台鐵往東是 🌊 **花蓮七星潭**（礫石灘、太平洋、觀景台、星星廣場），往北是 🌈 **基隆正濱漁港**（彩色屋、漁船、和平橋、和平島、阿根納造船廠遺構），往南是 🏯 **新竹**（城隍廟口小吃、東門城、護城河、新竹車站）和 🚂 **嘉義**（阿里山森林鐵路的小火車、北門驛、檜意森活村、文化路夜市、噴水圓環、嘉義車站），往東北是 🌾 **宜蘭**（宜蘭河堤、蘭陽平原的稻田和龜山島、宜蘭酒廠、東門夜市、丟丟噹森林、宜蘭車站）、🎈 **台東**（鐵花村的熱氣球燈籠、舊台東車站的藍皮列車、海濱公園國際地標、太平洋），還有坐小火車上 🌲 **阿里山**（雲海和日出、姊妹潭、巨木群棧道、香林神木、櫻花）；高鐵往南轉車到 🏖️ **墾丁**（大尖山、墾丁大街夜市、小灣沙灘、船帆石、鵝鑾鼻燈塔）和 ⛵ **澎湖**（天后宮求籤、咾咕石老屋、四眼井、西瀛虹橋的彩虹燈和煙火、石滬）
  - 機場捷運：✈️ **桃園機場第一航廈**（窗邊看飛機起飛、航班看板），從出境口搭飛機出國：
    - 🇯🇵 **日本**（國內搭 JR）：⛩️ **京都**（清水寺、產寧坂、八坂塔、千本鳥居、鴨川）、🏯 **大阪**（大阪城、道頓堀、通天閣）、⚓ **神戶**（北野異人館、南京町、神戶塔、摩天輪）、🗼 **東京**（淺草寺、雷門、仲見世、隅田川）、🦌 **奈良**（東大寺、奈良公園的鹿、五重塔、猿澤池）、⛄ **札幌**（大通公園、電視塔、時計台、拉麵橫丁）、⛩️ **廣島宮島**（海上大鳥居、嚴島神社）、🏮 **福岡**（中洲屋台、那珂川、櫛田神社），✨ **金澤**（兼六園、徽軫燈籠、東茶屋街、近江町市場、鼓門）、🎡 **橫濱**（港未來夜景、摩天輪、紅磚倉庫、中華街、山下公園）、🚡 **函館**（函館山纜車、八幡坂、元町教堂、金森紅磚倉庫、朝市），搭國內線到 🌺 **沖繩**（國際通、首里城、波之上海灘）
    - 🇺🇸 **美國**（國內搭飛機）：🌉 **舊金山**（金門大橋、叮噹車、漁人碼頭的海獅）、🎰 **拉斯維加斯**（大道、噴泉秀、歡迎招牌、拉霸機）、🌴 **洛杉磯**（好萊塢山丘、星光大道、聖塔莫尼卡碼頭）、🗽 **紐約**（時代廣場、中央公園、自由女神）
    - 🏯 **首爾**（景福宮守門將換崗、北村韓屋、清溪川、明洞小吃）、🛕 **曼谷**（鄭王廟、大皇宮、昭披耶河、嘟嘟車）、🕌 **吉隆坡**（雙子星塔、亞羅街夜市、獨立廣場）、🌃 **上海**（外灘、浦東夜景、豫園、城隍廟）
- 🪙 **專注幣**：每專注一分鐘得一枚（新帳號先送 300），可以跟攤位老闆買小吃（拿在手上別人看得到）、在士林夜市撈金魚、買配件、布置花園、升級大宅。登入的帳號由伺服器用它自己記的專注時間核對，多算的會扣回。
- 🛂 **旅行護照**：到一個地方蓋一個章，在那裡專注越久章越高級；集滿一區送花園紀念品。完成特定挑戰還會打開隱藏地圖（入口自己找）。
- 📋 **每日任務＋連續天數**：每天三個小任務，做完發專注幣；連續專注 3、7、14、30 天各有獎勵。專注完跳一張結算卡，可以存成圖分享。
- 🚴 **到處玩**：YouBike 借還、海灘車、划小船、下海游泳、躺沙灘椅；地圖上的路人、攤販、動物都是用時間算的，每個人看到的一樣。

**跟朋友**
- 👥 **看得到彼此**：同房間的人站著、走動、騎車、躺著都看得到，名牌標出誰在專注（⏳）、誰開了勿擾（🔕）；點名牌看他今天專注幾分鐘、連續幾天，還可以加好友。
- 👋 **打招呼、悄悄話**：四種表情冒對話泡泡；點名牌送一句預設的悄悄話（只有他收得到）。靜謐森林是靜音區。
- 🏠 **自己的家**：登入後有自己的家——衣櫃換裝、書架改設定、坐書桌專注、用專注幣布置花園；可以去好友家坐坐，屋主在家才看得到他。一般的家可以花專注幣升級成大宅（浴室泡澡、雙人床、美人魚噴水池）。
- 📺 **一起看 YouTube**：圖書館後牆、家裡客廳都有電視，貼網址就疊在電視上播；按「邀請同房間（家裡的人）一起看」，別人按了才會跟著看，播放、暫停、跳轉都同步。
- 📍 **分享位置**：一鍵複製連結，朋友打開就直接出現在你旁邊——同一層、同一分區、同一張地圖。
- 🟢 **好友在線、去找他**：好友清單看得到誰在線、在哪張地圖、是不是在專注、今天專注幾分鐘；按「去找他」就走過去站在他旁邊（他在誰家、那個家你也進得去的話，直接去那個家）。可以開隱身。
- 🍅 **邀請一起專注**：邀請好友過來，對方答應後走過去、番茄鐘對齊你的，一坐下就自動一起開始。
- 🏆 **排行榜**：好友本週排行，和全服的本週／今天排行（全服用伺服器自己記的專注時間，不信前端的數字；隱身的人不上榜）。

**其他**
- 🎨 **自己的角色**：髮色、衣服、配件（眼鏡、帽子、耳機、皇冠…），完成越多輪番茄鐘解鎖越多顏色。
- 🌧️ **即時合成的環境音**：雨聲、海浪、圖書館底噪、夜市人聲、藍調、古典鋼琴用 Web Audio 現場合成，沒有 mp3 循環接縫。
- 🌦️ **跟著真實時間**：場景隨當地時間變成清晨、白天、黃昏、夜晚（路燈、燈籠、窗戶會亮）。
- 🎄 **節日活動**：12 月各地放聖誕樹、專注拿限定章；農曆新年（除夕前一週到元宵）台北車站前擺當年生肖、到處掛燈籠，有新春限定章，第一次打開送 88 枚專注幣紅包。
- 📈 **進度與紀錄**：今日完成幾輪、累積多少分鐘、最近 7 天的長條圖與連續天數；每日目標顯示在頁首。
- 🔐 **Google 登入（可選）**：進度、外觀、專注幣、花園跨裝置同步；不登入也能用，資料存在瀏覽器裡。
- 📱 **手機優先**：左下角虛擬搖桿、面板改到上方不擋搖桿；地圖可以全螢幕（直拿會自動轉成橫的）；第一次進來有新手引導。
- 💾 **記得你在哪**：關掉瀏覽器再回來，會回到上次的樓層、分區和地圖，坐著就坐回原位。
- 📲 **加到主畫面＋通知**：選單裡有 iPhone／Android／電腦的加到主畫面步驟；專注結束時頁面在背景也會跳通知（iPhone 要先加到主畫面，Android 用 Chrome）。
- 🌗 **細節**：全站像素風 UI、繁中／English、深淺色模式，以及可以用 iframe 嵌進其他網站的迷你版（`/widget`）。

## 架構

```mermaid
flowchart LR
  subgraph Browser["瀏覽器"]
    UI["Quasar / Vue 3<br/>像素地圖 · 番茄鐘 UI"]
    Worker["Web Worker<br/>計時"]
    Audio["Web Audio<br/>環境音合成"]
  end
  subgraph Server["Go 後端（自架 · Cloudflare Tunnel）"]
    REST["REST<br/>座位快照 · 樓層人數 · WS token"]
    Hub["WebSocket Hub<br/>JOIN / MOVE / POS / EMOTE<br/>LEAVE / SYNC_ALL"]
  end
  Redis[("Redis<br/>座位擁有權 · 房間狀態")]
  PG[("PostgreSQL")]

  UI <--> Worker
  UI --> Audio
  UI -->|"① 先抓快照"| REST
  UI -->|"② 換短效 token"| REST
  UI <-->|"③ 帶 token 連線"| Hub
  Hub <--> Redis
  REST <--> Redis
  REST <--> PG
```

進一個房間的順序是：先用 REST 拿座位快照，再換一張短效的 WebSocket token，最後才建立長連線。WebSocket 只負責快照之後的增量事件，詳細流程寫在 [`WS_SECURITY_FLOW.md`](WS_SECURITY_FLOW.md)。

座位（`MOVE`）存在 Redis，之後進房的人透過 `SYNC_ALL` 拿到；站著的位置（`POS`）和打招呼（`EMOTE`）只轉發、不存。後端只接受這幾種訊息，會重新編碼 payload、清理名字，並對每條連線限速，洗訊息會被斷線。

後端在另一個 repo：[**COMEANC13-backend**](https://github.com/tommy88520/COMEANC13-backend)（Go · Gin · Gorilla WebSocket · Redis · PostgreSQL）。

## 技術重點

| | 做法 |
|---|---|
| 像素地圖 | 2D canvas、整數倍放大、物件依 y 座標排前後；靜態底圖只畫一次，每格只重畫家具與人物 |
| 尋路 | 純邏輯的格子 A*，再把鋸齒路徑拉直；鍵盤移動分軸判斷碰撞，貼牆可以順著滑 |
| 人物 | 16×20 的字元圖 sprite，四方向 × 走路兩格；配色、泳裝都是同一張圖換色 |
| 分區主題 | 座位與碰撞共用同一張地圖，主題只換地板、牆、後牆裝飾與小動態，加新主題不用動尋路 |
| 別人的位置 | 走動時節流送出，收到後平滑追上，站著不動定時補送；有人進房會重送 |
| 一起專注 | 不靠伺服器，用各自的時鐘對齊整點、半點 |
| 名牌 | 在螢幕座標另外畫，字不會跟著像素一起放大變糊 |
| 計時 | `setInterval` 放在 Web Worker，避開背景分頁的計時器節流 |
| 環境音 | 噪音底 + 事件排程在 AudioContext 的時間軸上，自然音沒有循環接縫 |
| 連線 | 單調遞增的 `connectionVersion` 擋掉過期的回呼；心跳 + 斷線延遲重連 |

## 專案結構

```
src/
├─ layouts/MainLayout.vue            # 頁首、手機版抽屜、每日目標進度、深淺色與語言切換
├─ pages/
│  ├─ IndexPage.vue                  # 主頁：選位、連線流程、底部工具列、一起專注
│  ├─ ProgressPage.vue               # 今日進度與最近 7 天
│  ├─ SettingsPage.vue               # 每日目標、角色外觀、勿擾
│  ├─ WidgetPage.vue                 # 可嵌入的迷你版
│  └─ index/
│     ├─ components/SeatScenePixel.vue   # 主地圖：圖書館、台北車站、四四南村、101、海灘、路線圖
│     ├─ components/CityScene.vue        # 台灣各城市的指標地圖（共用玩法，城市資料在 pixel/）
│     ├─ components/MiaokouScene.vue     # 基隆廟口夜市
│     ├─ components/ShilinScene.vue      # 士林夜市
│     ├─ components/ZooScene.vue         # 動物園
│     ├─ components/F1HubScene.vue       # F1 月台（選賽道）
│     ├─ components/GrandPrixScene.vue   # 台北／台中／高雄大獎賽
│     ├─ components/RiverParkScene.vue   # 環河公園（櫻花季／雪季）
│     ├─ components/BeitouScene.vue      # 北投溫泉
│     ├─ components/HomeScene.vue        # 自己的家／好友家（花園、大宅、客廳電視）
│     ├─ sceneRemotes.ts                 # 獨立地圖上同房間的人（送位置、平滑畫出來）
│     ├─ shareLocation.ts                # 分享位置連結、重整後回到原本的地圖
│     ├─ pixel/pixelMap.ts               # 地圖配置：座位、家具、海灘、載具、懶骨頭區
│     ├─ pixel/pixelWorld.ts             # 戶外：101、動物園、夜市攤位、YouBike 站、路人
│     ├─ pixel/pixelArt.ts               # 程式繪製的地板／牆／人物／載具 + Kenney 圖塊
│     ├─ pixel/pixelThemes.ts            # 森林、咖啡、深海艙的主題美術
│     ├─ pixel/city.ts · cities.ts       # 城市地圖的型別、順序、註冊（每個城市一份資料＋美術，例如 tainan.ts／tainanArt.ts）
│     ├─ composables/seatNavigation.ts   # 碰撞與 A* 尋路（純邏輯）
│     ├─ composables/useLibrarySocket.ts # REST 快照 + WebSocket
│     ├─ composables/useYouTubeTv.ts     # YouTube 電視
│     ├─ composables/useWatchTogether.ts # 一起看 YouTube
│     └─ composables/synthAmbience.ts    # Web Audio 環境音合成
├─ composables/usePlayerPrefs.ts     # 每日目標、外觀、勿擾、一起專注
├─ composables/groupFocus.ts         # 一起專注的時鐘對齊
├─ composables/useAccount.ts         # Google 登入、進度與設定跨裝置同步
├─ composables/focusNotify.ts        # 瀏覽器通知
├─ stores/pomodoro.ts                # 番茄鐘狀態、每日統計、累計輪數
└─ workers/timer.worker.ts           # 背景計時
```

## 本機開發

需要 Node 22.12 以上。

```bash
npm install
npm run dev        # 開發伺服器，網址會印在終端機
npm run lint
npm run build      # 輸出到 dist/spa
```

在 `.env.local` 設定後端位址（沒設的話，WebSocket 預設連 `ws://localhost:8080`，REST 會從它推出 `http://localhost:8080`）：

```bash
VITE_BACKEND_API_URL=https://your-backend.example.com
VITE_BACKEND_WS_URL=wss://your-backend.example.com
```

正式環境跑在維護者自己的機器上（`npm run build` 出來的 `dist/spa` 由一個小的靜態伺服器提供，經 Cloudflare Tunnel 對外）。也可以部署在 Vercel：Framework 選 `Other`，Build Command `npm run build`，Output Directory `dist/spa`，SPA 路由交給 `vercel.json` 改寫。

## 接下來

- [x] 角色裝扮：髮色、衣服、配件
- [x] 同步走路位置，看得到別人在圖書館裡走動
- [x] 更多地方：F1 與三條大獎賽、環河公園、北投溫泉、士林夜市、基隆廟口、動物園、台北車站、四四南村
- [x] 一起看 YouTube（同房間、家裡）
- [x] 點別人的名牌：悄悄話、加好友、去好友家
- [x] 好友在線、去找他、邀請一起專注、好友／全服排行榜
- [x] 旅行護照、每日任務、節日活動（聖誕、農曆新年）、隱藏地圖
- [x] 台灣城市地圖：臺南、臺中、高雄、淡水、日月潭、花蓮、基隆、新竹、嘉義、宜蘭、台東、墾丁、澎湖、阿里山
- [x] 出國：桃園機場；日本（京都、大阪、神戶、東京、奈良、札幌、廣島宮島、福岡、金澤、橫濱、函館、沖繩）、美國（舊金山、拉斯維加斯、洛杉磯、紐約）、首爾、曼谷、吉隆坡、上海

## 致謝

- 桌椅、圓桌與盆栽圖塊：[Kenney · Roguelike Indoors](https://kenney.nl/assets/roguelike-indoors)（CC0），授權檔在 [`public/pixel/`](public/pixel/)。
- 書牆、樓梯、地板、懶骨頭、沙發、海灘、載具、人物和各張地圖的建築，都是在 [`src/pages/index/pixel/`](src/pages/index/pixel/) 裡用程式畫的。
- 像素字體：[Silkscreen](https://fonts.google.com/specimen/Silkscreen)（OFL）。
