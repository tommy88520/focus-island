// 各城市指標地圖的註冊表（CityScene 用）：新增城市要
// 1. 在 city.ts 的 CITY_ORDER 最後面加 id（座位接在最後面，後端 seatsPerZone 加 CITY_SEAT_COUNT、allowedScenes 加 id）
// 2. 寫一份資料（座位、店家）＋美術，匯出 CityDef，加到下面
// 3. 新的小吃 id 加進 cityItems.ts、pixelWorld 的 ShopItemId、後端 allowedShopItems
import type { CityDef, CityId } from './city';
import { TAINAN } from './tainanArt';
import { TAICHUNG } from './taichungArt';
import { KAOHSIUNG } from './kaohsiungArt';
import { TAMSUI } from './tamsuiArt';
import { SUNMOON } from './sunmoonArt';
import { HUALIEN } from './hualienArt';
import { KEELUNG } from './keelungArt';
import { HSINCHU } from './hsinchuArt';
import { CHIAYI } from './chiayiArt';
import { YILAN } from './yilanArt';
import { TAITUNG } from './taitungArt';
import { KENTING } from './kentingArt';
import { PENGHU } from './penghuArt';
import { ALISHAN } from './alishanArt';
import { AIRPORT } from './airportArt';
import { KYOTO } from './kyotoArt';
import { OSAKA } from './osakaArt';
import { KOBE } from './kobeArt';
import { TOKYO } from './tokyoArt';
import { NARA } from './naraArt';
import { SAPPORO } from './sapporoArt';
import { HIROSHIMA } from './hiroshimaArt';
import { FUKUOKA } from './fukuokaArt';
import { OKINAWA } from './okinawaArt';
import { SEOUL } from './seoulArt';
import { BANGKOK } from './bangkokArt';
import { SANFRANCISCO } from './sanfranciscoArt';
import { LASVEGAS } from './lasvegasArt';
import { LOSANGELES } from './losangelesArt';
import { NEWYORK } from './newyorkArt';
import { KUALALUMPUR } from './kualalumpurArt';
import { SHANGHAI } from './shanghaiArt';
import { KANAZAWA } from './kanazawaArt';
import { YOKOHAMA } from './yokohamaArt';
import { HAKODATE } from './hakodateArt';
import { JIUFEN } from './jiufenArt';
import { XIAOLIUQIU } from './xiaoliuqiuArt';
import { GREENISLAND } from './greenislandArt';
import { LUKANG } from './lukangArt';
import { QINGJING } from './qingjingArt';
import { AQUARIUM } from './aquariumArt';
import { KEELUNGPORT } from './keelungportArt';
import { KEELUNGPRISON } from './keelungprisonArt';

export const CITIES: Record<CityId, CityDef> = {
  tainan: TAINAN,
  taichung: TAICHUNG,
  kaohsiung: KAOHSIUNG,
  tamsui: TAMSUI,
  sunmoon: SUNMOON,
  hualien: HUALIEN,
  keelung: KEELUNG,
  hsinchu: HSINCHU,
  chiayi: CHIAYI,
  yilan: YILAN,
  taitung: TAITUNG,
  kenting: KENTING,
  penghu: PENGHU,
  alishan: ALISHAN,
  airport: AIRPORT,
  kyoto: KYOTO,
  osaka: OSAKA,
  kobe: KOBE,
  tokyo: TOKYO,
  nara: NARA,
  sapporo: SAPPORO,
  hiroshima: HIROSHIMA,
  fukuoka: FUKUOKA,
  okinawa: OKINAWA,
  seoul: SEOUL,
  bangkok: BANGKOK,
  sanfrancisco: SANFRANCISCO,
  lasvegas: LASVEGAS,
  losangeles: LOSANGELES,
  newyork: NEWYORK,
  kualalumpur: KUALALUMPUR,
  shanghai: SHANGHAI,
  kanazawa: KANAZAWA,
  yokohama: YOKOHAMA,
  hakodate: HAKODATE,
  jiufen: JIUFEN,
  xiaoliuqiu: XIAOLIUQIU,
  greenisland: GREENISLAND,
  lukang: LUKANG,
  qingjing: QINGJING,
  aquarium: AQUARIUM,
  keelungport: KEELUNGPORT,
  keelungprison: KEELUNGPRISON,
};
