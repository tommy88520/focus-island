// 「選地圖」面板用的 3D 清單：哪張地圖有哪些立體實景。獨立一份，面板才不用先下載每座城市。
// 新增 3D 地圖時這裡也要加（漏了 vue-tsc 會報錯）；名字跟各城市 Art 檔的 view3d.title 一樣，去掉「立體實景」。
import type { CityId, CityView3d, Text2 } from './city';

export type View3dId = CityView3d['id'];
export const VIEW3D_META: Record<View3dId, { city: CityId; emoji: string; name: Text2 }> = {
  alishan: { city: 'alishan', emoji: '🚂', name: { 'zh-TW': '小火車與雲海日出', 'en-US': 'Forest Train & Sea of Clouds' } },
  inari: { city: 'kyoto', emoji: '⛩️', name: { 'zh-TW': '千本鳥居', 'en-US': 'Senbon Torii' } },
  ninenzaka: { city: 'kyoto', emoji: '🍁', name: { 'zh-TW': '二年坂・八坂塔', 'en-US': 'Ninenzaka & Yasaka Pagoda' } },
  osaka: { city: 'osaka', emoji: '🦀', name: { 'zh-TW': '大阪道頓堀', 'en-US': 'Dotonbori' } },
  nara: { city: 'nara', emoji: '🦌', name: { 'zh-TW': '春日大社石燈籠參道', 'en-US': 'Kasuga Lantern Path' } },
  sapporo: { city: 'sapporo', emoji: '⛄', name: { 'zh-TW': '札幌雪夜', 'en-US': 'Snowy Sapporo' } },
  miyajima: { city: 'hiroshima', emoji: '⛩️', name: { 'zh-TW': '嚴島神社', 'en-US': 'Itsukushima Shrine' } },
  nakasu: { city: 'fukuoka', emoji: '🏮', name: { 'zh-TW': '中洲屋台', 'en-US': 'Nakasu Yatai' } },
  shuri: { city: 'okinawa', emoji: '🏯', name: { 'zh-TW': '首里城', 'en-US': 'Shuri Castle' } },
  kanazawa: { city: 'kanazawa', emoji: '🍁', name: { 'zh-TW': '東茶屋街到兼六園', 'en-US': 'Higashi Chaya to Kenroku-en' } },
  yokohama: { city: 'yokohama', emoji: '🎡', name: { 'zh-TW': '橫濱港未來', 'en-US': 'Yokohama Minato Mirai' } },
  hakodate: { city: 'hakodate', emoji: '🚋', name: { 'zh-TW': '八幡坂', 'en-US': 'Hachimanzaka' } },
  jiufen: { city: 'jiufen', emoji: '🏮', name: { 'zh-TW': '豎崎路', 'en-US': 'Shuqi Road' } },
  xiaoliuqiu: { city: 'xiaoliuqiu', emoji: '🐢', name: { 'zh-TW': '浮潛看海龜', 'en-US': 'Snorkel with Turtles' } },
  zhaori: { city: 'greenisland', emoji: '♨️', name: { 'zh-TW': '朝日溫泉', 'en-US': 'Zhaori Hot Spring' } },
  jiuqu: { city: 'lukang', emoji: '🏮', name: { 'zh-TW': '鹿港九曲巷', 'en-US': 'Lukang’s Nine-Turn Lane' } },
  qingjing: { city: 'qingjing', emoji: '🐑', name: { 'zh-TW': '清境草原', 'en-US': 'Qingjing Grassland' } },
  aquarium: { city: 'aquarium', emoji: '🐋', name: { 'zh-TW': '海底隧道', 'en-US': 'Underwater Tunnel' } },
  miaoli: { city: 'miaoli', emoji: '🚲', name: { 'zh-TW': '苗栗舊山線與龍騰斷橋', 'en-US': 'Old Mountain Line & Longteng Bridge' } },
  beihai: { city: 'matsu', emoji: '🛶', name: { 'zh-TW': '馬祖北海坑道', 'en-US': 'Beihai Tunnel' } },
  tatala: { city: 'lanyu', emoji: '🛶', name: { 'zh-TW': '拼板舟海灣', 'en-US': 'Tatala Canoe Bay' } },
  magic: { city: 'magic', emoji: '📖', name: { 'zh-TW': '浮空書院', 'en-US': 'The Floating Academy' } },
  shifen: { city: 'shifen', emoji: '🏮', name: { 'zh-TW': '十分老街與瀑布', 'en-US': 'Shifen Old Street & Waterfall' } },
  yehliu: { city: 'yehliu', emoji: '👑', name: { 'zh-TW': '野柳岬角步道', 'en-US': 'Yehliu Cape Trail' } },
  taroko: { city: 'taroko', emoji: '🏞️', name: { 'zh-TW': '燕子口與長春祠', 'en-US': 'Taroko Gorge' } },
  gaomei: { city: 'gaomei', emoji: '🌅', name: { 'zh-TW': '高美濕地的夕陽', 'en-US': 'Gaomei Wetlands at Sunset' } },
  skytower: { city: 'skytower', emoji: '🏯', name: { 'zh-TW': '雲頂試煉塔', 'en-US': 'The Skytower' } },
  cloudisles: { city: 'cloudisles', emoji: '🎈', name: { 'zh-TW': '浮雲群島', 'en-US': 'The Floating Cloud Isles' } },
  canalcity: { city: 'canalcity', emoji: '🛶', name: { 'zh-TW': '運河水都', 'en-US': 'The Canal City' } },
  giantwood: { city: 'giantwood', emoji: '🌳', name: { 'zh-TW': '巨木之森', 'en-US': 'The Giantwood' } },
  airship: { city: 'airship', emoji: '⚙️', name: { 'zh-TW': '蒸汽飛空港', 'en-US': 'The Steam Skyport' } },
  startrain: { city: 'startrain', emoji: '🌌', name: { 'zh-TW': '星空鐵道', 'en-US': 'Starlight Railway' } },
};
export const VIEW3D_IDS = Object.keys(VIEW3D_META) as View3dId[];
