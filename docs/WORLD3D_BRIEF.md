# 立體實景：畫一張新地圖的規格

先讀：`docs/PLAN_3D.md` 裡那張地圖的那一行、`src/pages/index/three/engine.ts` 的 `World`／`Built`／`Kit`、`path.ts`、`geo.ts`、`build.ts`、`sea.ts`、`textures.ts`（另有 `machiya.ts` 町家、`deer.ts` 鹿、`snow.ts` 雪、`clouds.ts` 雲海日出、`rail.ts` 鐵軌），再把 `worlds/jiufen.ts`＋`jiufenPath.ts`＋`jiufenBuild.ts` 整份看過（**照這張的品質和寫法做**）。2D 版的資料在 `src/pages/index/pixel/<城市>.ts`＋`Art.ts`，地標、店名、造型跟 2D 一致，不用真的店名。

## 檔案
- 自己的：`three/worlds/<id>.ts`（`export const world: World`）、`<id>Path.ts`、`<id>Build.ts`。只碰自己的檔案。
- 引擎不夠用才改 `engine.ts`：只能加**選填**欄位、預設值不改變現有地圖（京都、九份會逐像素比對）。加了什麼要回報。座位離路中間超過 2.6 公尺的，設 `sitRange`，直直走過去也要跳得出「坐下」。共用造型想改就自己檔案裡另寫。
- `View3D.vue`、`city.ts`、`cityMeta`、2D 檔案、文件、git 都不要動，主 session 會接。不要 commit、不要部署。

## 內容
- 一條路走 1–2 分鐘（約 70–110 公尺，走路 3.1 m/s）。起點 s=1.4 附近一進來的第一眼就要認得出是哪裡；最漂亮的一刻放在中後段。路要從頭走到尾不卡住。
- 座位 2–6 個：`seats[].index` 用指定的 2D 座位編號；坐著的鏡頭（`view`）要看得到人和最漂亮的風景，前面不能有東西擋住（鏡頭會左右慢慢晃 0.22 弧度）。
- 日夜兩種 `Mood`；晚上要有自己的燈光氣氛。會動的東西至少 3 種（水、旗、魚、貓、煙…），用時間算。
- 貼圖用程式畫、像素風（`NearestFilter`，`tile`／`cutout`）；人物用引擎的，不用畫。不要載外部檔案。
- 顏色不要過曝、不要整片同一個色；近看牆面、地面要有細節，遠處要有東西（山、海、房子），不能看到地形的邊或空洞。
- 效能：合併網格（一種材質一塊），三角形總數 60 萬以內；要動的東西用 InstancedMesh 或 shader。

## 買東西、搭車、鏡頭（共用功能，每張地圖都要接）
- **買東西**：`build()` 回傳 `shops: ShopSpot[]`，`shop` 是 2D 那張地圖 `shops` 的編號（同一個錢包、同樣的東西，不用改後端）。已經畫了店面的用 `stall.ts` 的 `doorAt(PATH, shop, s, side)`；沒有店面的用 `stalls(kit, [{ shop, ...beside(PATH, s, lat), name, awning, goods }])` 擺攤車，`update` 裡叫 `carts.update(t)`。走近會出現店名按鈕，按了才開面板。
- **搭車、搭船**：回傳 `rides: Ride[]`（範例：`worlds/alishan.ts` 的 `trainRide`）。世界自己照時刻表開，引擎管上下車和鏡頭：`ready(t)` 停著才能上、`seat(t)` 每幀的座位和車頭方向、`view` 背後視角。人坐的那節要是敞車（鏡頭才看得到外面）；開到的地方也要有地形和樹；有人坐的時候車不能藏起來。
- **從路中間要按得到**：引擎會自動把店、座位、上車點的範圍放大到路中間（離路 6.5 公尺內），不用自己調。人站在軌道上會把車擋下來的，擋下來時也要能上車（十分的 `held`）。攤車不要放在座位鏡頭的後面，鏡頭會被推到貼著後腦勺（稻荷踩過）。
- **鏡頭不鑽進東西裡**：`blocks.ts` 進場後把 `kit.add` 放的實心東西切成小格子，鏡頭碰到就往人靠，不用自己寫 `confine` 躲牆躲樹。會動的 mesh 標 `userData.moves = true`；不想擋鏡頭的標 `userData.ghost = true`。每張都要站在路上轉頭看四個方向（`yaw` 0、1.57、3.14、-1.57）拍一輪，看有沒有鑽進東西。

## 檢查（一定照做，這台電腦記憶體很緊）
- 截圖只能用排隊腳本（同一時間只有一個瀏覽器）：主 session 會給路徑。不要自己開瀏覽器、dev server、`npm run build`。
- 每輪把要看的角度一次拍完、拼成一張看，總共不超過 10 輪。四種視角（back／first／side／high）、日夜、坐著、手機直式都要看過；醜的地方修好才算完成。
- 型別和 lint 用排隊的檢查腳本，最後跑，不超過 3 次。
