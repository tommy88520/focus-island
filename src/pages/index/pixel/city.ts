// 台灣各城市的指標地圖（獨立地圖，從台北車站搭高鐵／台鐵過去）：每個城市一張，共用 CityScene.vue。
// 這裡只放型別和城市的順序（pixelMap 也會讀，所以不要 import 美術）；各城市的資料、美術在 cities.ts 註冊。
// 座標單位是格（1 格 = 16px），y 往下。
import type { ShopItem } from './pixelWorld';
import type { TowerTrial } from 'src/pages/index/tower';
import type { SoundscapeKind } from 'src/pages/index/composables/synthAmbience';

// 城市的順序 = 座位編號的順序（每個城市 CITY_SEAT_COUNT 位，接在主地圖四四南村 188 號後面）：只能加在最後面，不能調換
// 也是獨立地圖的 scene id（跟後端 allowedScenes 對好）
export const CITY_ORDER = ['tainan', 'taichung', 'kaohsiung', 'tamsui', 'sunmoon', 'hualien', 'keelung', 'hsinchu', 'chiayi', 'yilan', 'taitung', 'kenting', 'penghu', 'alishan', 'airport', 'kyoto', 'osaka', 'kobe', 'tokyo', 'nara', 'sapporo', 'hiroshima', 'fukuoka', 'okinawa', 'seoul', 'bangkok', 'sanfrancisco', 'lasvegas', 'losangeles', 'newyork', 'kualalumpur', 'shanghai', 'kanazawa', 'yokohama', 'hakodate', 'jiufen', 'xiaoliuqiu', 'greenisland', 'lukang', 'qingjing', 'aquarium', 'keelungport', 'keelungprison', 'miaoli', 'kinmen', 'matsu', 'lanyu', 'magic', 'isekai', 'shifen', 'yehliu', 'taroko', 'sanxia', 'gaomei', 'skytower', 'cloudisles', 'canalcity', 'giantwood', 'airship', 'startrain'] as const;
export type CityId = (typeof CITY_ORDER)[number];
export const CITY_SEAT_COUNT = 12;

export function isCityId(value: unknown): value is CityId {
  return typeof value === 'string' && (CITY_ORDER as readonly string[]).includes(value);
}

export type Facing = 'up' | 'down' | 'left' | 'right';
export interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
export interface Text2 {
  'zh-TW': string;
  'en-US': string;
}

export interface DrawCtx {
  seconds: number;
  // 晚上（台灣時間 18 點到清晨 5 點）：燈會亮
  night: boolean;
  // 有樓層的地圖（雲頂試煉塔）：過了哪幾關、石像試煉的進度（0–1）
  passed?: readonly TowerTrial[];
  trial?: number;
}

// 一張地圖裡的一個樓層：各層是同一個座標系裡的不同區塊，畫面只看得到自己在的那層，搭電梯換層
export interface CityFloor {
  id: string;
  no: number;
  // 這層的關卡；要先過哪一關才進得來
  trial: TowerTrial;
  needs?: TowerTrial;
  // 畫面看得到的範圍；me.y 在 span 裡就算在這層；y 在 draws 裡的東西才畫
  rect: Rect;
  span: [number, number];
  draws: [number, number];
  // 例外：這段 y 的不畫（從樓上看不到樓下的東西）
  skip?: [number, number];
  // 電梯（站在旁邊跳選樓層的面板；可以有兩個）、搭到這層時站的地方
  // after：過了那一關才有的（2F 石像後面的門）
  lifts: { x: number; y: number; after?: TowerTrial }[];
  arrive: { x: number; y: number };
  // 地圖比畫面小時四周的顏色
  background: string;
  // 迷霧：只看得到自己身邊 fog 格（過了這關霧就散）
  fog?: number;
}

// 跟著 y 排序畫的東西（建築、樹、攤車…）：y 是它的地面線，人走到它後面就會被擋住
export interface CityProp {
  y: number;
  draw: (c: CanvasRenderingContext2D, d: DrawCtx) => void;
  // 會上下走動的東西（例如奈良的鹿）：每一幀照現在的位置排前後，不給就用 y
  sortY?: (d: DrawCtx) => number;
}

export interface CitySeat {
  x: number;
  y: number;
  facing: Facing;
}

// 站進 at 這塊就跳出買東西的面板
export interface CityShop {
  name: Text2;
  call: Text2;
  items: ShopItem[];
  at: Rect;
  // 名牌畫在哪（預設 at 的中間上方）
  label?: { x: number; y: number };
}

// 走到 at 這塊按 E／點名牌：抽籤（廟、孔廟）
export interface CityFortune {
  at: Rect;
  label: { x: number; y: number };
  title: Text2;
  hint: Text2;
  draw: Text2;
  again: Text2;
  fortunes: { rank: Text2; text: Text2 }[];
}

// 地標介紹：點地標（at）或站在旁邊按 E，跳出一張小卡
export interface CityInfo {
  at: Rect;
  title: Text2;
  text: Text2;
}

export interface CityLabel {
  x: number;
  y: number;
  text: Text2;
  color: string;
}

// 路人：沿著線段來回走（用時間算的裝飾，每個人看到的一樣）
export interface CityWalkLane {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  count: number;
}

// 馬路上的車（裝飾）：橫的車道，dir 1 往東、-1 往西
export interface CityTraffic {
  y: number;
  dir: 1 | -1;
  x0: number;
  x1: number;
  count: number;
}

// 國外的國家（機場出境口照這個順序分組）
export const COUNTRIES = ['jp', 'kr', 'th', 'us', 'my', 'cn'] as const;
export type Country = (typeof COUNTRIES)[number];
export const COUNTRY_NAMES: Record<Country, Text2 & { flag: string }> = {
  jp: { flag: '🇯🇵', 'zh-TW': '日本', 'en-US': 'Japan' },
  kr: { flag: '🇰🇷', 'zh-TW': '韓國', 'en-US': 'Korea' },
  th: { flag: '🇹🇭', 'zh-TW': '泰國', 'en-US': 'Thailand' },
  us: { flag: '🇺🇸', 'zh-TW': '美國', 'en-US': 'USA' },
  my: { flag: '🇲🇾', 'zh-TW': '馬來西亞', 'en-US': 'Malaysia' },
  cn: { flag: '🇨🇳', 'zh-TW': '中國', 'en-US': 'China' },
};

// circle：要先繞著 (x, y) 走完一圈（離中心 r 格以內），出口才會打開（阿里山神木）
export interface CitySecret {
  at: Rect;
  push: 'up' | 'down' | 'left' | 'right';
  to: CityId;
  circle?: { x: number; y: number; r: number };
  // 不用推：站在 at 裡等藍色天燈飄到頭上，星空列車就會開下來（十分）
  lantern?: boolean;
}

// 立體實景（three.js 的 3D 場景，另外下載）：走到 at 旁邊跳出一顆按鈕，按了才進去；只在自己的瀏覽器裡跑
export interface CityView3d {
  id: 'inari' | 'jiufen' | 'miyajima' | 'aquarium' | 'ninenzaka' | 'nara' | 'sapporo' | 'hakodate' | 'kanazawa' | 'alishan' | 'yehliu' | 'taroko' | 'shifen' | 'xiaoliuqiu' | 'startrain' | 'canalcity' | 'cloudisles' | 'nakasu' | 'magic' | 'giantwood' | 'shuri' | 'beihai' | 'yokohama' | 'osaka' | 'qingjing' | 'miaoli' | 'gaomei' | 'skytower' | 'airship' | 'zhaori' | 'tatala' | 'jiuqu';
  emoji: string;
  at: { x: number; y: number };
  title: Text2;
  text: Text2;
}

export interface CityDef {
  id: CityId;
  W: number;
  H: number;
  // 過場、地圖名稱：「臺南 · 孔廟」；台北車站路線圖上的站名、圖示
  title: Text2;
  stop: Text2;
  emoji: string;
  // 從台北車站搭哪條線過去（路線圖上放在哪一排、過場的列車顏色）：hsr 高鐵（預設）、red 捷運紅線、tra 台鐵、airport 機場捷運、
  // jr 日本 JR、metro 國外的地鐵／機場快線（只有一個城市的國家，車站只能飛回台灣）、flight 國內線飛機（沖繩、美國城市之間搭飛機）
  line?: 'hsr' | 'red' | 'tra' | 'airport' | 'jr' | 'metro' | 'flight';
  // 哪個國家（預設台灣）：車站面板只列同一國的城市，多一顆「搭飛機回台灣」；不同國家之間都從桃園機場轉機
  country?: Country;
  // 機場的出境口：站到這點旁邊跳出「要飛去哪裡」（列出國外的城市）
  gate?: { x: number; y: number; name: Text2 };
  // 碼頭：站到這點旁邊跳出「要搭船去哪裡」，列出其他有碼頭的地圖（基隆港的郵輪 ↔ 離島）；有碼頭的兩張地圖之間都播搭船的過場
  pier?: { x: number; y: number; name: Text2 };
  // 搭車的地方：站到這點旁邊跳出「要去哪裡」；剛到的人站在 arrive
  station: { x: number; y: number; name: Text2; arrive: { x: number; y: number } };
  background: string;
  soundscape: SoundscapeKind;
  paintGround: (c: CanvasRenderingContext2D, floor?: string) => void;
  props: CityProp[];
  // 擋路的格子（建築、牆、水池…）；複雜的形狀另外用 blocked
  solid: Rect[];
  blocked?: (x: number, y: number) => boolean;
  // 可以下水的格子（小琉球浮潛）：走進去人只露出頭、戴蛙鏡咬呼吸管（不要同時算進 solid）
  swim?: (x: number, y: number) => boolean;
  // 剛好 CITY_SEAT_COUNT 個，順序 = 座位編號
  seats: CitySeat[];
  // 座位的家具：人畫在 back 之後、front 之前（背對畫面坐的椅背畫在 front）
  drawSeat: (c: CanvasRenderingContext2D, i: number, d: DrawCtx) => void;
  drawSeatFront?: (c: CanvasRenderingContext2D, i: number, d: DrawCtx) => void;
  shops: CityShop[];
  fortune?: CityFortune;
  // 通往隱藏地圖的祕密出口：站在 at 裡、往 push 方向推 SECRET_PUSH_S 秒；能不能去、提示在 secrets.ts 的 secretLock
  secret?: CitySecret | CitySecret[];
  // 樓層（試煉塔）；gates 是過了某一關才走得過去的地方；desk 是領挑戰者證的櫃台
  floors?: CityFloor[];
  gates?: { at: Rect; until: TowerTrial }[];
  desk?: Rect;
  view3d?: CityView3d[];
  infos: CityInfo[];
  labels: CityLabel[];
  walkers: CityWalkLane[];
  traffic: CityTraffic[];
  // 晚上整張乘上的顏色（預設 #5f6a9c）；霓虹城市（拉斯維加斯）用淺一點的，招牌才亮得起來
  nightTint?: string;
  // 12 月放大聖誕樹的地方（格；樹幹底部中心），要留 4 格寬、6 格高的空地（xmas.ts）
  xmasTree?: { x: number; y: number };
  // 農曆新年掛一串燈籠的地方（格）：x 左柱、y 地面、w 寬；柱子不擋路，要選不會擋住座位、店家的地方（lunar.ts）
  lunarSpot?: { x: number; y: number; w: number };
  // 晚上會亮的燈（世界座標 px）
  lights: { x: number; y: number; r: number; color?: string }[];
  hintDesktop: Text2;
  hintTouch: Text2;
}
