// 各城市指標地圖的註冊表（CityScene 用）：地圖的程式很大，要去的時候才載入（loadCity），首頁只載 cityMeta.ts 的目錄。
// 新增城市要
// 1. 在 city.ts 的 CITY_ORDER 最後面加 id（座位接在最後面，後端 seatsPerZone 加 CITY_SEAT_COUNT、allowedScenes 加 id）
// 2. 寫一份資料（座位、店家）＋美術，匯出 CityDef，加到下面的 LOADERS，cityMeta.ts 也加一筆目錄
// 3. 新的小吃 id 加進 cityItems.ts、pixelWorld 的 ShopItemId、後端 allowedShopItems
import type { CityDef, CityId } from './city';
import { CITY_META } from './cityMeta';

const LOADERS: Record<CityId, () => Promise<CityDef>> = {
  tainan: () => import('./tainanArt').then((m) => m.TAINAN),
  taichung: () => import('./taichungArt').then((m) => m.TAICHUNG),
  kaohsiung: () => import('./kaohsiungArt').then((m) => m.KAOHSIUNG),
  tamsui: () => import('./tamsuiArt').then((m) => m.TAMSUI),
  sunmoon: () => import('./sunmoonArt').then((m) => m.SUNMOON),
  hualien: () => import('./hualienArt').then((m) => m.HUALIEN),
  keelung: () => import('./keelungArt').then((m) => m.KEELUNG),
  hsinchu: () => import('./hsinchuArt').then((m) => m.HSINCHU),
  chiayi: () => import('./chiayiArt').then((m) => m.CHIAYI),
  yilan: () => import('./yilanArt').then((m) => m.YILAN),
  taitung: () => import('./taitungArt').then((m) => m.TAITUNG),
  kenting: () => import('./kentingArt').then((m) => m.KENTING),
  penghu: () => import('./penghuArt').then((m) => m.PENGHU),
  alishan: () => import('./alishanArt').then((m) => m.ALISHAN),
  airport: () => import('./airportArt').then((m) => m.AIRPORT),
  kyoto: () => import('./kyotoArt').then((m) => m.KYOTO),
  osaka: () => import('./osakaArt').then((m) => m.OSAKA),
  kobe: () => import('./kobeArt').then((m) => m.KOBE),
  tokyo: () => import('./tokyoArt').then((m) => m.TOKYO),
  nara: () => import('./naraArt').then((m) => m.NARA),
  sapporo: () => import('./sapporoArt').then((m) => m.SAPPORO),
  hiroshima: () => import('./hiroshimaArt').then((m) => m.HIROSHIMA),
  fukuoka: () => import('./fukuokaArt').then((m) => m.FUKUOKA),
  okinawa: () => import('./okinawaArt').then((m) => m.OKINAWA),
  seoul: () => import('./seoulArt').then((m) => m.SEOUL),
  bangkok: () => import('./bangkokArt').then((m) => m.BANGKOK),
  sanfrancisco: () => import('./sanfranciscoArt').then((m) => m.SANFRANCISCO),
  lasvegas: () => import('./lasvegasArt').then((m) => m.LASVEGAS),
  losangeles: () => import('./losangelesArt').then((m) => m.LOSANGELES),
  newyork: () => import('./newyorkArt').then((m) => m.NEWYORK),
  kualalumpur: () => import('./kualalumpurArt').then((m) => m.KUALALUMPUR),
  shanghai: () => import('./shanghaiArt').then((m) => m.SHANGHAI),
  kanazawa: () => import('./kanazawaArt').then((m) => m.KANAZAWA),
  yokohama: () => import('./yokohamaArt').then((m) => m.YOKOHAMA),
  hakodate: () => import('./hakodateArt').then((m) => m.HAKODATE),
  jiufen: () => import('./jiufenArt').then((m) => m.JIUFEN),
  xiaoliuqiu: () => import('./xiaoliuqiuArt').then((m) => m.XIAOLIUQIU),
  greenisland: () => import('./greenislandArt').then((m) => m.GREENISLAND),
  lukang: () => import('./lukangArt').then((m) => m.LUKANG),
  qingjing: () => import('./qingjingArt').then((m) => m.QINGJING),
  aquarium: () => import('./aquariumArt').then((m) => m.AQUARIUM),
  keelungport: () => import('./keelungportArt').then((m) => m.KEELUNGPORT),
  keelungprison: () => import('./keelungprisonArt').then((m) => m.KEELUNGPRISON),
  miaoli: () => import('./miaoliArt').then((m) => m.MIAOLI),
  kinmen: () => import('./kinmenArt').then((m) => m.KINMEN),
  matsu: () => import('./matsuArt').then((m) => m.MATSU),
  lanyu: () => import('./lanyuArt').then((m) => m.LANYU),
  magic: () => import('./magicArt').then((m) => m.MAGIC),
  isekai: () => import('./isekaiArt').then((m) => m.ISEKAI),
  shifen: () => import('./shifenArt').then((m) => m.SHIFEN),
  yehliu: () => import('./yehliuArt').then((m) => m.YEHLIU),
  taroko: () => import('./tarokoArt').then((m) => m.TAROKO),
  sanxia: () => import('./sanxiaArt').then((m) => m.SANXIA),
  gaomei: () => import('./gaomeiArt').then((m) => m.GAOMEI),
  skytower: () => import('./skytowerArt').then((m) => m.SKYTOWER),
  cloudisles: () => import('./cloudislesArt').then((m) => m.CLOUDISLES),
  canalcity: () => import('./canalcityArt').then((m) => m.CANALCITY),
  giantwood: () => import('./giantwoodArt').then((m) => m.GIANTWOOD),
  airship: () => import('./airshipArt').then((m) => m.AIRSHIP),
  startrain: () => import('./startrainArt').then((m) => m.STARTRAIN),
};

const loaded = new Map<CityId, CityDef>();
const pending = new Map<CityId, Promise<CityDef>>();

// 已經載入過的地圖（沒有就 undefined）
export function loadedCity(id: CityId): CityDef | undefined {
  return loaded.get(id);
}

// 載入一張地圖（同一張只會下載一次；失敗了下次再叫會重新下載）
export function loadCity(id: CityId): Promise<CityDef> {
  const hit = loaded.get(id);
  if (hit) return Promise.resolve(hit);
  const running = pending.get(id);
  if (running) return running;
  const job = LOADERS[id]()
    .then((def) => {
      loaded.set(id, def);
      if (import.meta.env.DEV) checkMeta(def);
      return def;
    })
    .finally(() => pending.delete(id));
  pending.set(id, job);
  return job;
}

// 開發模式：目錄（cityMeta.ts）跟地圖本身的值要一致
function checkMeta(def: CityDef): void {
  const meta = CITY_META[def.id];
  const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
  const diffs: string[] = (['title', 'stop', 'emoji', 'soundscape', 'line', 'country'] as const).filter((k) => !same(meta[k], def[k]));
  if (Boolean(meta.pier) !== Boolean(def.pier)) diffs.push('pier');
  if (diffs.length) console.error(`[cityMeta] ${def.id} 跟地圖不一致：${diffs.join(', ')}`);
}
