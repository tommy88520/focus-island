// 旅行護照：每張獨立地圖一個章（第一次到就蓋），坐下專注的分鐘數記在那張地圖上。資料在 PlayerPrefs.stamps（登入會雲端同步）。
// 分區：台北出發（捷運、台鐵、F1 專線）、台灣各城市、國外各國；最後是隱藏地圖的「祕境」（沒去過顯示 ？？？）。
import { CITY_ORDER, COUNTRIES, COUNTRY_NAMES, type Country } from './pixel/city';
import { CITY_META } from './pixel/cityMeta';
import { CIRCUITS, GP_ORDER } from './pixel/circuits';
import type { Stamp } from 'src/composables/usePlayerPrefs';

type Locale = 'zh-TW' | 'en-US';
// 台北出發的那幾張的名字（從 useLocale 的 t 傳進來，免得這裡依賴整份文字）
export interface LocalNames {
  park: string;
  beitou: string;
  miaokou: string;
  shilin: string;
  zoo: string;
  f1Hub: string;
  f1: string;
}

export type Region = 'taipei' | 'tw' | Country | 'secret';
export interface PassportPlace {
  id: string;
  emoji: string;
  name: string;
  region: Region;
}

const TAIPEI_PLACES = ['shilin', 'beitou', 'park', 'zoo', 'miaokou', 'f1hub', 'f1', ...GP_ORDER] as const;
const TAIPEI_EMOJI: Record<string, string> = { shilin: '🍗', beitou: '♨️', park: '🌸', zoo: '🐼', miaokou: '🏮', f1hub: '🏎️', f1: '🏁', gptpe: '🏆', gptxg: '🏆', gpkhh: '🏆' };
const STAMPABLE = new Set<string>([...TAIPEI_PLACES, ...CITY_ORDER]);

// 這個場景能不能蓋章（圖書館、自己的家不算）
export function isStampScene(id: string): boolean {
  return STAMPABLE.has(id);
}

export function passportPlaces(names: LocalNames, locale: Locale): PassportPlace[] {
  const local: Record<string, string> = { shilin: names.shilin, beitou: names.beitou, park: names.park, zoo: names.zoo, miaokou: names.miaokou, f1hub: names.f1Hub, f1: names.f1, ...Object.fromEntries(GP_ORDER.map((id) => [id, CIRCUITS[id].title[locale]])) };
  const taipei = TAIPEI_PLACES.map((id): PassportPlace => ({ id, emoji: TAIPEI_EMOJI[id] ?? '📍', name: local[id] ?? id, region: 'taipei' }));
  const cities = CITY_ORDER.map((id): PassportPlace => ({ id, emoji: CITY_META[id].emoji, name: CITY_META[id].stop[locale].replace(/（.*）$| \(.*\)$/, ''), region: cityRegion(id) }));
  return [...taipei, ...cities];
}

function cityRegion(id: (typeof CITY_ORDER)[number]): Region {
  return CITY_META[id].hidden ? 'secret' : (CITY_META[id].country ?? 'tw');
}

// 分區的順序和標題
export function regionTitle(region: Region, locale: Locale, taipei: string, taiwan: string, secret = ''): string {
  if (region === 'taipei') return taipei;
  if (region === 'tw') return taiwan;
  if (region === 'secret') return secret;
  return `${COUNTRY_NAMES[region].flag} ${COUNTRY_NAMES[region][locale]}`;
}
export const REGION_ORDER: Region[] = ['taipei', 'tw', ...COUNTRIES, 'secret'];

// 到了一張地圖：蓋章（第一次）或更新最後來的時間；回傳是不是新章
export function visitStamp(stamps: Record<string, Stamp>, id: string, now = Date.now()): { stamps: Record<string, Stamp>; isNew: boolean } {
  const old = stamps[id];
  return { stamps: { ...stamps, [id]: old ? { ...old, last: now } : { at: now, last: now, min: 0 } }, isNew: !old };
}

// 蓋了幾個章（只算現在還有的地圖）
export function stampCount(stamps: Record<string, Stamp>): number {
  return Object.keys(stamps).filter(isStampScene).length;
}

// ── 收集冊：章分四階，用那張地圖累計專注的分鐘算（不另存）──
// 0 到過（銅）、1 專注 25 分（銀）、2 專注 60 分（金）、3 專注 180 分（彩虹）
export type StampTier = 0 | 1 | 2 | 3;
export const TIER_MIN = [0, 25, 60, 180] as const;
export function stampTier(min: number): StampTier {
  return min >= TIER_MIN[3] ? 3 : min >= TIER_MIN[2] ? 2 : min >= TIER_MIN[1] ? 1 : 0;
}
// 離下一階還差幾分鐘（已經最高階回 null）
export function minutesToNextTier(min: number): number | null {
  const tier = stampTier(min);
  return tier >= 3 ? null : (TIER_MIN[tier + 1] ?? 0) - min;
}

// 每一區集滿（每張至少銀章）送一個家裡花園的紀念品（homeArt 的 GARDEN_ITEMS id）
// 祕境沒有紀念品
export const REGION_SOUVENIR: Partial<Record<Region, string>> = {
  taipei: 'sv101',
  tw: 'svbear',
  jp: 'svtorii',
  kr: 'svlantern',
  th: 'svtuktuk',
  us: 'svliberty',
  my: 'svtwin',
  cn: 'svpearl',
};
export const SOUVENIR_REGION = Object.fromEntries(Object.entries(REGION_SOUVENIR).map(([r, id]) => [id, r])) as Record<string, Region | undefined>;

// 只看 id 和分區，不需要地名（判斷解鎖用）
function regionPlaceIds(region: Region): string[] {
  if (region === 'taipei') return [...TAIPEI_PLACES];
  return CITY_ORDER.filter((id) => cityRegion(id) === region);
}
// 一區集了幾張銀章以上／共幾張
export function regionSilver(stamps: Record<string, Stamp>, region: Region): { done: number; total: number } {
  const ids = regionPlaceIds(region);
  return { done: ids.filter((id) => !!stamps[id] && stampTier(stamps[id].min) >= 1).length, total: ids.length };
}
export function regionComplete(stamps: Record<string, Stamp>, region: Region): boolean {
  const { done, total } = regionSilver(stamps, region);
  return total > 0 && done >= total;
}
// 解鎖了哪些紀念品
export function unlockedSouvenirs(stamps: Record<string, Stamp>): Set<string> {
  return new Set(REGION_ORDER.filter((r) => REGION_SOUVENIR[r] && regionComplete(stamps, r)).map((r) => REGION_SOUVENIR[r] ?? ''));
}
// 這張地圖屬於哪一區
export function regionOf(id: string): Region | null {
  if ((TAIPEI_PLACES as readonly string[]).includes(id)) return 'taipei';
  if ((CITY_ORDER as readonly string[]).includes(id)) return cityRegion(id as (typeof CITY_ORDER)[number]);
  return null;
}
