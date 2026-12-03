// 旅行護照：每張獨立地圖一個章（第一次到就蓋），坐下專注的分鐘數記在那張地圖上。資料在 PlayerPrefs.stamps（登入會雲端同步）。
// 分區：台北出發（捷運、台鐵、F1 專線）、台灣各城市、國外各國。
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

export type Region = 'taipei' | 'tw' | Country;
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
  const cities = CITY_ORDER.map((id): PassportPlace => ({ id, emoji: CITY_META[id].emoji, name: CITY_META[id].stop[locale].replace(/（.*）$| \(.*\)$/, ''), region: CITY_META[id].country ?? 'tw' }));
  return [...taipei, ...cities];
}

// 分區的順序和標題
export function regionTitle(region: Region, locale: Locale, taipei: string, taiwan: string): string {
  if (region === 'taipei') return taipei;
  if (region === 'tw') return taiwan;
  return `${COUNTRY_NAMES[region].flag} ${COUNTRY_NAMES[region][locale]}`;
}
export const REGION_ORDER: Region[] = ['taipei', 'tw', ...COUNTRIES];

// 到了一張地圖：蓋章（第一次）或更新最後來的時間；回傳是不是新章
export function visitStamp(stamps: Record<string, Stamp>, id: string, now = Date.now()): { stamps: Record<string, Stamp>; isNew: boolean } {
  const old = stamps[id];
  return { stamps: { ...stamps, [id]: old ? { ...old, last: now } : { at: now, last: now, min: 0 } }, isNew: !old };
}

// 蓋了幾個章（只算現在還有的地圖）
export function stampCount(stamps: Record<string, Stamp>): number {
  return Object.keys(stamps).filter(isStampScene).length;
}
