// 立體實景的共用引擎：three.js 畫的真 3D，貼圖維持像素風。只在自己的瀏覽器裡跑，不送任何訊息給伺服器。
// 每張地圖是 worlds/<id>.ts 的一個 World（路、造景、日夜顏色）；走路、鏡頭、坐下、後製都在這裡。
// 走路用跟 2D 地圖一樣的輸入（x 右、y 下），鏡頭跟著走的方向轉（往回走就繞到背後），拖曳可以轉頭看。
import {
  AdditiveBlending, BackSide, BufferGeometry, Color, ConeGeometry, DepthTexture, DirectionalLight, DoubleSide, Float32BufferAttribute, FogExp2, HalfFloatType, HemisphereLight,
  InstancedMesh, LinearFilter, Mesh, MeshBasicMaterial, MeshLambertMaterial, NeutralToneMapping, NoToneMapping, Object3D, OrthographicCamera, PCFShadowMap, PerspectiveCamera,
  PlaneGeometry, PointLight, Points, PointsMaterial, SRGBColorSpace, Scene, ShaderMaterial, SphereGeometry, Sprite, SpriteMaterial, Texture, Vector2, Vector3, Vector4, WebGLRenderTarget, WebGLRenderer, type Material, type WebGLProgramParametersWithUniforms,
} from 'three';
import { lookColors, type AvatarColors } from 'src/pages/index/pixel/pixelArt';
import { seeded } from 'src/pages/index/pixel/pixelUtil';
import type { Geo } from './geo';
import type { Path } from './path';
import type { Lamp, Plants } from './build';
import { makeBlocks } from './blocks';
import { makePerson } from './people';
import { barkTexture, cedarTexture, fernTexture, grassTexture, greenTexture, leafTexture, mapleTexture } from './textures';

export interface ViewOptions {
  input: () => { x: number; y: number };
  colors: () => AvatarColors;
  night: boolean;
  mobile: boolean;
  // 走回起點外面：回 2D 地圖
  onExit?: () => void;
  // 那個座位上坐著的別人（空的、自己的回 null）
  seatAt?: (index: number) => AvatarColors | null;
  onNearSeat?: (index: number | null) => void;
  // 專注中：推方向不會站起來，先問一聲
  locked?: () => boolean;
  onAskLeave?: () => void;
  onStand?: () => void;
  // 走到第幾家店旁邊（city.shops 的編號）、第幾班車旁邊而且現在可以上車；走開是 null
  onNearShop?: (shop: number | null) => void;
  onNearRide?: (ride: number | null) => void;
  // 手上拿著的東西（emoji）
  holding?: () => string | null;
}
// 視角：背後跟著、第一人稱、側面、高空
export const CAMERA_MODES = ['back', 'first', 'side', 'high'] as const;
export type CameraMode = (typeof CAMERA_MODES)[number];

export interface View {
  setCamera: (mode: CameraMode) => void;
  // 放大縮小：大於 1 拉遠
  zoom: (factor: number) => void;
  setNight: (night: boolean) => void;
  look: (dYaw: number, dPitch: number) => void;
  // 坐到某個座位（null＝站起來）
  sit: (index: number | null) => void;
  nearSeat: () => number | null;
  freeSeat: () => number | null;
  // 搭車、搭船（Built.rides 的第幾個；null＝下車，回到上車的地方）
  ride: (index: number | null) => void;
  rides: () => readonly Ride[];
  dispose: () => void;
  // 截圖、除錯用：直接站到某一點
  jump: (s: number, lat?: number, yaw?: number, pitch?: number) => void;
}

export interface Mood {
  sun: string; sunI: number;
  sky: string; ground: string; hemi: number;
  fog: string; fogD: number;
  top: string; horizon: string;
  exposure: number; bloom: number;
  // 從鏡頭這邊補的光
  fill: number;
}
export interface SeatSpot {
  // 這張地圖 seats 的第幾個（跟 2D 同一個座位）
  index: number;
  // 椅面上人站的高度（people.ts 坐姿的腳底基準）
  x: number; y: number; z: number;
  // 臉朝哪邊（rotation.y）
  face: number;
  // 坐著的鏡頭：朝哪邊看、多遠、比人高多少、看人的哪個高度
  view: { yaw: number; dist: number; up: number; aim: number };
}
// 買東西的地方：站到 (x, z) 旁邊 r 公尺內（預設 2）就跳「逛逛」。shop 是 city.shops 的編號；頭上飄著的小牌子離地 up 公尺（預設 2.5）
export interface ShopSpot { shop: number; x: number; z: number; r?: number; up?: number; badge?: { x: number; z: number; y?: number } }
// 可以搭的車、船。世界自己開（時刻表），引擎只管上下車和鏡頭
export interface Ride {
  emoji: string;
  title: { 'zh-TW': string; 'en-US': string };
  // 在哪裡上下車
  board: { x: number; z: number; r?: number; up?: number };
  // 現在停著、可以上車
  ready: (t: number) => boolean;
  // 座位在哪（椅面的高度，同 SeatSpot.y）、車頭朝哪邊（跟鏡頭同一種角度：0 是 -z、往右轉是正）。t 跟 update 的 t 一樣
  seat: (t: number) => { x: number; y: number; z: number; heading: number };
  // 背後視角的鏡頭：在座位後面多遠、比椅面高多少、看人的哪個高度；yaw 是一開始朝哪邊看（相對車頭，預設 0）
  view: { dist: number; up: number; aim: number; yaw?: number };
  // 站著搭（電車的車門邊）：seat 的 y 是腳底
  stand?: boolean;
  // 畫面要暗多少（0～1）：開到地圖外面、從另一頭回來的那一下
  dim?: (t: number) => number;
}
export interface Built {
  seats: SeatSpot[];
  shops?: ShopSpot[];
  rides?: Ride[];
  update?: (t: number, me: { x: number; y: number; z: number; s: number }, camera: PerspectiveCamera, night: boolean) => void;
  setNight?: (night: boolean) => void;
  // 店家頭上的小牌子現在要不要（預設一直都在；星空鐵道開出去的時候月台不在原地）
  badges?: () => boolean;
}
// 一張地圖要給的東西
export interface World {
  path: Path;
  day: Mood;
  night: Mood;
  sunDir: readonly [number, number, number];
  // 影子要蓋住的範圍：中心、半寬、半高（從太陽看過去）
  center: readonly [number, number, number];
  shadow: readonly [number, number];
  // 看得到多遠（有海、有遠山的要拉大）
  far?: number;
  // 遠的地方模糊多少（預設 1；主角在遠處、要看清楚的調小）
  farBlur?: number;
  // 離座位幾公尺就跳「坐下」（預設 2.6；路寬、座位離路中間遠的調大）
  sitRange?: number;
  // 從 s 幾公尺開始、最遠能走到哪
  start: number;
  end: number;
  // 離路邊多遠就不能再過去
  margin: (s: number) => number;
  // 頭頂有東西的一段（鳥居隧道）：鏡頭貼近、不穿出去
  tunnel?: { from: number; to: number };
  stepY?: (s: number) => number;
  // 游泳的一段：0 走路、1 游泳，中間平順過渡。人趴平踢水、腳下沒有影子，鏡頭跟著人的高度（這段的 heightAt 是人在水裡的高度，不是海底）
  swim?: (s: number) => number;
  // 走到 s 的時候快慢幾倍（預設 1；水裡慢一點）
  pace?: (s: number) => number;
  // 兩旁有房子的窄巷：鏡頭留在巷子裡，側面、高空改成順著巷子斜斜看
  walled?: { from: number; to: number };
  // 背後視角往前看的時候抬頭多少（公尺，鏡頭也跟著放低一點）：遠處有高塔的時候用
  lookUp?: (s: number) => number;
  // 往上拖的時候再多抬頭幾公尺（背後視角和坐著）：抬頭很有看頭的地方用（書塔裡面）。預設不變
  gaze?: (s: number) => number;
  // 燈光、隧道裡反光、晚上飄的光點的顏色
  lampColor?: string;
  bounce?: string;
  nightDust?: string;
  // 室內（水族館）用的：白天光點的顏色、白天燈也亮（0～1 倍）、每盞燈自己的顏色、把鏡頭留在房間裡
  dayDust?: string;
  dayLamps?: number;
  lampTint?: (lamp: Lamp) => Color;
  confine?: (camera: Vector3, me: { x: number; y: number; z: number; s: number }) => void;
  // 永遠是晚上的地圖（星空鐵道）：白天模式也照晚上畫
  alwaysNight?: boolean;
  visitors: { shirts: readonly number[]; from: number; span: number; lat: number };
  // 飄落的葉子的顏色、陽光的光束幾道
  leaves?: readonly string[];
  // 走到 s 的時候落葉、光塵剩多少（0～1，預設 1）：看遠景的地方不要飄到眼前
  drifting?: (s: number) => number;
  beams: number;
  build: (kit: Kit) => Built;
}
const STEP = 0.42;

// 造景用的工具箱：材質（含「看穿」的洞、被風吹的葉子）、把網格放進場景
function makeKit(scene: Scene, junk: { dispose: () => void }[], mobile: boolean) {
  const keep = <T extends { dispose: () => void }>(x: T): T => { junk.push(x); return x; };
  const time = { value: 0 };

  // ── 材質 ──
  const lambert = (map: Texture, extra: ConstructorParameters<typeof MeshLambertMaterial>[0] = {}) => keep(new MeshLambertMaterial({ map: keep(map), vertexColors: true, ...extra }));
  // 從側面、高空看：擋在鏡頭和自己中間的東西，在人的周圍開一個洞（一點一點淡掉）。xy 是人在畫面上的位置、z 半徑、w 深度
  const holeTrees = { value: new Vector4() };
  const holeWood = { value: new Vector4() };
  // 離鏡頭很近的整片淡掉：高空的枝葉、側面和高空的樹幹；鳥居只淡掉幾乎貼到鏡頭的
  const nearCut = { value: 0 };
  const nearTrunk = { value: 0 };
  // 幾乎貼到鏡頭的一點一點淡掉（公尺：多近全沒了、多遠是完整的）
  const nearFade = { value: new Vector2(0.55, 1.35) };
  const seeThrough = (sh: WebGLProgramParametersWithUniforms, hole: { value: Vector4 }, cut: { value: number }, from = 0.5, to = 0.72) => {
    sh.uniforms.uHole = hole;
    sh.uniforms.uNearCut = cut;
    sh.uniforms.uNearFade = nearFade;
    sh.vertexShader = `varying float vHoleZ;\n${sh.vertexShader}`.replace('#include <project_vertex>', '#include <project_vertex>\n vHoleZ = -mvPosition.z;');
    sh.fragmentShader = `uniform vec4 uHole;\nuniform float uNearCut;\nuniform vec2 uNearFade;\nvarying float vHoleZ;\n${sh.fragmentShader}`.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      float hn = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy / 2.0), vec2(0.06711056, 0.00583715))));
      if (hn > smoothstep(uNearFade.x, uNearFade.y, vHoleZ)) discard;
      if (uHole.z > 0.0 && vHoleZ < uHole.w) {
        float hq = distance(gl_FragCoord.xy, uHole.xy) / uHole.z;
        if (hq < 0.62 + 0.38 * hn) discard;
        if (uNearCut > 0.5 && hn > smoothstep(uHole.w * ${from.toFixed(2)}, uHole.w * ${to.toFixed(2)}, vHoleZ)) discard;
      }`);
  };
  // 建築（木頭、牆、屋頂）：高空視角在人的周圍開洞；樹幹：側面視角也開
  const building = (map: Texture | null, extra: ConstructorParameters<typeof MeshLambertMaterial>[0] = {}) => {
    const m = map ? lambert(map, extra) : keep(new MeshLambertMaterial({ vertexColors: true, ...extra }));
    m.onBeforeCompile = (sh) => seeThrough(sh, holeWood, nearCut, 0.22, 0.32);
    m.customProgramCacheKey = () => 'wood-hole';
    return m;
  };
  const trunk = (map: Texture) => {
    const m = lambert(map);
    m.onBeforeCompile = (sh) => seeThrough(sh, holeTrees, nearTrunk, 0.6, 0.78);
    m.customProgramCacheKey = () => 'bark-hole';
    return m;
  };
  // 自己做的材質也能「看穿」（跟樹幹一樣）：側面、高空不擋到人。key 是這支程式的名字，extra 再加自己的改法
  const thin = <T extends Material>(m: T, key: string, extra?: (sh: WebGLProgramParametersWithUniforms) => void): T => {
    m.onBeforeCompile = (sh) => { seeThrough(sh, holeTrees, nearTrunk, 0.6, 0.78); extra?.(sh); };
    m.customProgramCacheKey = () => `thin-${key}`;
    return m;
  };
  // 葉子：去背、兩面都用同一個法線（整團才會圓圓的）、被風吹動
  const leafy = (map: Texture, sway: number) => {
    const m = lambert(map, { alphaTest: 0.5, side: DoubleSide });
    // 三個參數不一樣的程式要分開編譯
    m.customProgramCacheKey = () => `leafy-${sway}`;
    m.onBeforeCompile = (sh) => {
      seeThrough(sh, holeTrees, nearCut);
      sh.uniforms.uTime = time;
      sh.vertexShader = `uniform float uTime;\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
        float wind = sin(uTime * 1.1 + position.x * 0.6 + position.z * 0.5) + 0.5 * sin(uTime * 2.3 + position.x * 1.7 + position.y);
        transformed.x += wind * ${sway.toFixed(3)} * SWAY;
        transformed.y += wind * ${(sway * 0.4).toFixed(3)} * SWAY;`.replace(/SWAY/g, sway > 0.03 ? '1.0' : 'uv.y'));
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);');
    };
    return m;
  };
  // 地面：碎石和林地用一格一格的邊界混在一起
  const groundMat = (wild: Texture, paved: Texture) => {
  const ground = lambert(wild);
  const gravel = keep(paved);
  ground.onBeforeCompile = (sh) => {
    sh.uniforms.uGravel = { value: gravel };
    sh.vertexShader = `attribute float aPath;\nvarying float vPath;\nvarying vec2 vGround;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vPath = aPath; vGround = position.xz;');
    sh.fragmentShader = `uniform sampler2D uGravel;\nvarying float vPath;\nvarying vec2 vGround;\n${sh.fragmentShader}`.replace('#include <map_fragment>', `
      vec2 cell = floor(vGround * 14.0);
      float dith = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
      vec4 forestC = texture2D(map, vGround * 0.2);
      vec4 gravelC = texture2D(uGravel, vGround * 0.22);
      diffuseColor *= mix(forestC, gravelC, step(dith * 0.86 + 0.07, vPath));`);
  };
  return ground;
  };

  const add = (g: BufferGeometry, m: Material, cast = true, receive = true) => {
    const mesh = new Mesh(keep(g), m);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    mesh.matrixAutoUpdate = false;
    scene.add(mesh);
    return mesh;
  };

  const leaves3 = {
    maple: () => leafy(mapleTexture(), 0.035),
    green: () => leafy(greenTexture(), 0.031),
    cedar: () => leafy(cedarTexture(), 0.05),
    fern: () => leafy(fernTexture(), 0.024),
    grass: () => leafy(grassTexture(), 0.028),
  };
  // 一整批樹和草；杉樹的葉子不擋陽光：太密了，路上會整條都是陰的（樹幹和楓葉照樣有影子）
  const addPlants = (p: Plants) => {
    const put = (g: Geo, m: () => Material, cast: boolean) => { if (!g.empty) add(g.build(), m(), cast); };
    put(p.bark, () => trunk(barkTexture()), true);
    put(p.maple, leaves3.maple, true);
    put(p.green, leaves3.green, true);
    put(p.cedar, leaves3.cedar, false);
    put(p.fern, leaves3.fern, false);
    put(p.grass, leaves3.grass, false);
  };
  // 發光的東西（燈籠、窗戶）：白天晚上由引擎換亮度
  const lampMat = keep(new MeshBasicMaterial({ color: '#ffffff' }));
  const lampsAt: Lamp[] = [];
  const solid: { x: number; z: number; r: number }[] = [];
  return { kit: { scene, keep, add, addPlants, lambert, building, thin, leafy, groundMat, lampMat, time, mobile, lampsAt, solid }, holeTrees, holeWood, nearCut, nearTrunk, nearFade };
}
export type Kit = ReturnType<typeof makeKit>['kit'];

export function createView(canvas: HTMLCanvasElement, o: ViewOptions, world: World): View {
  const { heightAt, frameAt, toWorld, nearest, halfWidth, groundAt, LENGTH } = world.path;
  const { margin, tunnel: TUNNEL } = world;
  const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  // 東西都不會動：影子只在換日夜時算一次
  renderer.shadowMap.autoUpdate = false;
  const scene = new Scene();
  const camera = new PerspectiveCamera(46, 1, 0.12, world.far ?? 170);
  const junk: { dispose: () => void }[] = [];
  const { kit, holeTrees, holeWood, nearCut, nearTrunk, nearFade } = makeKit(scene, junk, o.mobile);
  const { keep, time, solid, lampsAt } = kit;
  const built = world.build(kit);
  // 燈（一整塊發光的網格）：顏色跟著日夜
  const lampMat = kit.lampMat;

  // ── 天空、光 ──
  const skyMat = keep(new ShaderMaterial({
    side: BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new Color() }, horizon: { value: new Color() }, stars: { value: 0 } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 top; uniform vec3 horizon; uniform float stars; varying vec3 vDir;
      void main(){ vec3 d = normalize(vDir); float h = clamp(d.y * 1.7, 0.0, 1.0); vec3 c = mix(horizon, top, pow(h, 0.7));
      vec2 cell = floor(vec2(atan(d.z, d.x) * 90.0, d.y * 110.0)); float s = fract(sin(dot(cell, vec2(12.9898,78.233))) * 43758.5453);
      c += stars * step(0.9965, s) * smoothstep(0.05, 0.4, d.y) * vec3(0.9,0.95,1.1); gl_FragColor = vec4(c, 1.0); }`,
  }));
  const sky = new Mesh(keep(new SphereGeometry(camera.far * 0.7, 24, 16)), skyMat);
  scene.add(sky);
  const fog = new FogExp2('#ffffff', 0.02);
  scene.fog = fog;
  const hemi = new HemisphereLight('#ffffff', '#ffffff', 1);
  scene.add(hemi);
  const sun = new DirectionalLight('#ffffff', 1);
  const SUN_DIR = new Vector3(...world.sunDir).normalize();
  const center = new Vector3(...world.center);
  sun.position.copy(center).addScaledVector(SUN_DIR, 60);
  sun.target.position.copy(center);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(o.mobile ? 2048 : 4096);
  const sc = sun.shadow.camera;
  sc.left = -world.shadow[0]; sc.right = world.shadow[0]; sc.top = world.shadow[1]; sc.bottom = -world.shadow[1]; sc.near = 5; sc.far = 120;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  // 從鏡頭這邊補一點光：朝著人的那一面才不會整片死暗
  const fill = new DirectionalLight('#ffe0c4', 1);
  fill.position.set(-0.25, 0.5, 1);
  scene.add(fill);
  // 燈籠的光：只點亮離人最近的幾盞
  const pool = Array.from({ length: o.mobile ? 4 : 7 }, () => { const l = new PointLight(world.lampColor ?? '#ffc078', 0, 9, 1.15); scene.add(l); return l; });
  // 隧道裡朱紅色的反光
  const bounce = new PointLight(world.bounce ?? '#ffb48a', 0, 7, 1.1);
  scene.add(bounce);

  // ── 光束：順著陽光的方向，畫面上永遠朝著鏡頭 ──
  const beamCanvas = document.createElement('canvas');
  beamCanvas.width = 32;
  beamCanvas.height = 64;
  const bc = beamCanvas.getContext('2d');
  if (bc) {
    const img = bc.createImageData(32, 64);
    for (let y = 0; y < 64; y += 1) for (let x = 0; x < 32; x += 1) {
      const a = Math.sin(((x + 0.5) / 32) * Math.PI) ** 2 * Math.sin(((y + 0.5) / 64) * Math.PI) ** 0.8;
      img.data.set([255, 255, 255, Math.round(a * 255)], (y * 32 + x) * 4);
    }
    bc.putImageData(img, 0, 0);
  }
  const beamTex = keep(new Texture(beamCanvas));
  beamTex.needsUpdate = true;
  const beamGeo = keep(new PlaneGeometry(1, 1));
  const br = seeded(88);
  const beams = Array.from({ length: world.beams }, (_, i) => {
    const s = 5 + (i / world.beams) * (LENGTH - 8) + br() * 2;
    const q = toWorld(s, (br() - 0.5) * 7);
    const m = new Mesh(beamGeo, keep(new MeshBasicMaterial({ map: beamTex, color: '#ffe2a6', transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false, side: DoubleSide, opacity: 0 })));
    m.position.set(q.x, groundAt(q.x, q.z), q.z).addScaledVector(SUN_DIR, 5);
    m.scale.set(0.5 + br() * 1.3, 13, 1);
    scene.add(m);
    return { m, phase: br() * 9, k: 0.05 + br() * 0.07 };
  });

  // ── 飄落的葉子、光塵（晚上是螢火蟲）──
  const LEAVES = world.leaves ? (o.mobile ? 60 : 110) : 0;
  const leafMat = keep(new MeshLambertMaterial({ map: keep(leafTexture()), alphaTest: 0.5, side: DoubleSide }));
  const leaves = new InstancedMesh(keep(new PlaneGeometry(0.13, 0.13)), leafMat, LEAVES);
  leaves.frustumCulled = false;
  const lr = seeded(55);
  const leafSeeds = Array.from({ length: LEAVES }, (_, i) => {
    leaves.setColorAt(i, new Color(world.leaves![Math.floor(lr() * world.leaves!.length)]));
    return { x: lr() * 18, z: lr() * 18, v: 0.35 + lr() * 0.4, p: lr() * 20, sway: 0.4 + lr() * 0.7 };
  });
  scene.add(leaves);
  const DUST = 150;
  const dustG = keep(new BufferGeometry());
  dustG.setAttribute('position', new Float32BufferAttribute(new Float32Array(DUST * 3), 3));
  const dustSeeds = Array.from({ length: DUST }, () => ({ x: lr() * 16, y: lr() * 3.6, z: lr() * 16, p: lr() * 20 }));
  const dustMat = keep(new PointsMaterial({ size: 0.035, color: '#ffe9b8', transparent: true, opacity: 0.5, blending: AdditiveBlending, depthWrite: false }));
  const dust = new Points(dustG, dustMat);
  dust.frustumCulled = false;
  scene.add(dust);

  // ── 人物（people.ts）：腳下一塊柔柔的影子（影子圖是固定的，會動的人不在裡面）──
  const blobMat = keep(new MeshBasicMaterial({ map: beamTex, color: '#000000', transparent: true, opacity: 0.55, depthWrite: false }));
  const cast = (colors: AvatarColors, seed: number) => {
    const person = makePerson(colors, seed);
    const shadow = new Mesh(beamGeo, blobMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.scale.set(0.95, 0.7, 1);
    scene.add(person.group, shadow);
    return { person, shadow };
  };
  const lookKey = (c: AvatarColors) => [c.hair, c.hairLight, c.shirt, c.body ?? 0, c.acc ?? 0].join('|');
  let heroKey = lookKey(o.colors());
  let hero = cast(o.colors(), 0);
  // 高空、側面看的時候頭上有一個小箭頭，被鳥居擋住也找得到自己
  // ── 商店、車站頭上飄著的小牌子，和拿在手上的東西 ──
  const bubble = (emoji: string, plain = false) => {
    const c = document.createElement('canvas');
    c.width = c.height = 96;
    const g = c.getContext('2d');
    if (g) {
      if (!plain) {
        g.fillStyle = '#2b2440';
        g.fillRect(12, 6, 72, 72); g.fillRect(6, 12, 84, 60); g.fillRect(40, 78, 16, 12);
        g.fillStyle = '#fff6df';
        g.fillRect(12, 12, 72, 60); g.fillRect(42, 72, 12, 12);
      }
      g.font = `${plain ? 72 : 52}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(emoji, 48, plain ? 52 : 45);
    }
    const tex = keep(new Texture(c));
    tex.colorSpace = SRGBColorSpace;
    tex.needsUpdate = true;
    const sp = new Sprite(keep(new SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false })));
    sp.renderOrder = 5;
    scene.add(sp);
    return sp;
  };
  const shops = built.shops ?? [];
  const rides = built.rides ?? [];
  const badges = [
    ...shops.map((x) => ({ sp: bubble('🛍️'), x: x.badge?.x ?? x.x, z: x.badge?.z ?? x.z, up: x.up ?? 2.5, y: x.badge?.y })),
    ...rides.map((x) => ({ sp: bubble(x.emoji), x: x.board.x, z: x.board.z, up: x.board.up ?? 2.5, y: undefined })),
  ].map((b) => ({ ...b, y: b.y ?? groundAt(b.x, b.z) + b.up }));
  let held: { emoji: string; sp: Sprite } | null = null;
  function updateBadges(t: number, visible: boolean): void {
    badges.forEach((b, i) => {
      const d = Math.hypot(b.x - camera.position.x, b.z - camera.position.z);
      const k = visible ? Math.min(1, Math.max(0, (d - 1.6) / 1.2)) * Math.min(1, Math.max(0, (24 - d) / 6)) : 0;
      b.sp.visible = k > 0.02;
      b.sp.material.opacity = k;
      b.sp.scale.setScalar(0.62);
      b.sp.position.set(b.x, b.y + Math.sin(t * 2.2 + i) * 0.06, b.z);
    });
    const now = o.holding?.() ?? null;
    if (now !== (held?.emoji ?? null)) {
      if (held) scene.remove(held.sp);
      held = now ? { emoji: now, sp: bubble(now, true) } : null;
    }
    if (!held) return;
    // 右手邊
    held.sp.visible = hero.person.group.visible;
    held.sp.scale.setScalar(0.34);
    held.sp.position.set(me.x + Math.cos(me.heading) * 0.36 + Math.sin(me.heading) * 0.2, me.y + (sitting || (riding && !riding.stand) ? 0.42 : 0.72) + Math.sin(t * 2) * 0.015, me.z + Math.sin(me.heading) * 0.36 - Math.cos(me.heading) * 0.2);
  }
  const arrow = new Mesh(keep(new ConeGeometry(0.13, 0.24, 4)), keep(new MeshBasicMaterial({ color: '#ffc531', depthTest: false, transparent: true, fog: false })));
  arrow.rotation.x = Math.PI;
  arrow.renderOrder = 10;
  scene.add(arrow);
  const me = { s: world.start, x: 0, z: 0, y: 0, heading: 0, moving: false, clock: 0 };
  {
    const q = toWorld(me.s, 0);
    me.x = q.x; me.z = q.z; me.y = heightAt(me.s);
    const f = frameAt(me.s);
    me.heading = Math.atan2(f.tx, -f.tz);
  }
  const nr = seeded(909);
  const visitors = Array.from({ length: world.visitors.shirts.length }, (_, i) => ({
    body: cast(lookColors(Math.floor(nr() * 5), world.visitors.shirts[i] ?? 1, { body: i % 2 ? 1 : 0, acc: [2, 4, 5, 3][i] ?? 0 }), 1 + i * 2.3), lat: (i % 2 ? 1 : -1) * (world.visitors.lat + nr() * 0.2), v: 0.55 + nr() * 0.35, p: nr() * 2,
  }));
  const stepY = world.stepY ?? ((s: number) => heightAt(Math.floor(s / STEP) * STEP + STEP / 2) + 0.02);

  // 鏡頭不鑽進牆和樹幹（進場之後慢慢算）
  const blocks = makeBlocks(scene, world.path, stepY);

  // ── 後製：縮小模糊（景深、光暈共用）→ 合成 ──
  const fsq = keep(new PlaneGeometry(2, 2));
  const fsCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const target = keep(new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: 4 }));
  target.depthTexture = new DepthTexture(4, 4);
  const small = () => keep(new WebGLRenderTarget(4, 4, { type: HalfFloatType, depthBuffer: false, magFilter: LinearFilter, minFilter: LinearFilter }));
  const [half, softA, softB, glowA, glowB] = [small(), small(), small(), small(), small()] as const;
  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const pass = (uniforms: Record<string, { value: unknown }>, fragmentShader: string) => {
    const m = keep(new ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false }));
    const sceneP = new Scene();
    sceneP.add(new Mesh(fsq, m));
    return { m, sceneP, uniforms };
  };
  const down = pass({ t: { value: null }, px: { value: new Vector2() } }, 'uniform sampler2D t; uniform vec2 px; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv + px*vec2(-.5,-.5)).rgb + texture2D(t, vUv + px*vec2(.5,-.5)).rgb + texture2D(t, vUv + px*vec2(-.5,.5)).rgb + texture2D(t, vUv + px*vec2(.5,.5)).rgb; gl_FragColor = vec4(min(c * .25, vec3(8.)), 1.); }');
  const blur = pass({ t: { value: null }, dir: { value: new Vector2() }, cut: { value: 0 } }, `uniform sampler2D t; uniform vec2 dir; uniform float cut; varying vec2 vUv;
    vec3 s(vec2 u){ vec3 c = texture2D(t, u).rgb; float l = max(c.r, max(c.g, c.b)); return cut > 0. ? c * smoothstep(cut, cut * 2.2, l) : c; }
    void main(){ vec3 c = s(vUv) * .2270; c += (s(vUv + dir*1.3846) + s(vUv - dir*1.3846)) * .3162; c += (s(vUv + dir*3.2308) + s(vUv - dir*3.2308)) * .0703; gl_FragColor = vec4(c, 1.); }`);
  const final = pass({ t: { value: null }, soft: { value: null }, glow: { value: null }, depth: { value: null }, near: { value: camera.near }, far: { value: camera.far }, focus: { value: 5 }, bloom: { value: 1 }, warm: { value: 0 }, tilt: { value: 0 }, close: { value: 1 }, farBlur: { value: world.farBlur ?? 1 } }, `
    uniform sampler2D t, soft, glow, depth; uniform float near, far, focus, bloom, warm, tilt, close, farBlur; varying vec2 vUv;
    void main(){
      float d = texture2D(depth, vUv).x;
      float z = near * far / (far - d * (far - near));
      float coc = smoothstep(focus * mix(2.6, 1.3, tilt), focus * mix(9.0, 3.0, tilt), z) * 0.85 * farBlur + smoothstep(focus * mix(0.5, 0.74, tilt), focus * mix(0.16, 0.3, tilt), z) * 0.95 * close;
      vec3 c = mix(texture2D(t, vUv).rgb, texture2D(soft, vUv).rgb, clamp(coc, 0., 1.));
      c += texture2D(glow, vUv).rgb * bloom;
      vec2 q = vUv - .5; c *= 1. - dot(q, q) * .62;
      float l = dot(c, vec3(.2126, .7152, .0722));
      c = mix(vec3(l), c, 1.1);
      c *= mix(vec3(.93, .98, 1.09), vec3(1.035, 1.0, .955), clamp(warm + l * .5, 0., 1.));
      gl_FragColor = vec4(max(c, 0.), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`);
  final.m.toneMapped = true;
  const draw = (p: { sceneP: Scene }, to: WebGLRenderTarget | null) => { renderer.setRenderTarget(to); renderer.render(p.sceneP, fsCam); };

  // 每種視角的視野：上下至少 v 度、左右至少 h 度（直的手機畫面靠 h 撐開）
  const FOV: Record<CameraMode, { v: number; h: number; max: number }> = { back: { v: 44, h: 50, max: 66 }, first: { v: 60, h: 62, max: 78 }, side: { v: 38, h: 54, max: 66 }, high: { v: 36, h: 46, max: 60 } };
  let mode: CameraMode = 'back';
  const fovNow = () => {
    const f = FOV[mode];
    return Math.min(f.max, Math.max(f.v, (2 * Math.atan(Math.tan((f.h * Math.PI) / 360) / camera.aspect) * 180) / Math.PI));
  };
  let ratio = Math.min(window.devicePixelRatio || 1, 2);
  let size = { w: 0, h: 0 };
  function resize(): void {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h || (w === size.w && h === size.h)) return;
    size = { w, h };
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    const [pw, ph] = [Math.round(w * ratio), Math.round(h * ratio)];
    target.setSize(pw, ph);
    half.setSize(pw >> 1, ph >> 1);
    for (const x of [softA, softB, glowA, glowB]) x.setSize(pw >> 2, ph >> 2);
    camera.aspect = w / h;
    camera.fov = fovNow();
    camera.updateProjectionMatrix();
  }

  // ── 日夜 ──
  let night = o.night;
  function setNight(want: boolean): void {
    const v = want || !!world.alwaysNight;
    night = v;
    const m = v ? world.night : world.day;
    sun.color.set(m.sun);
    sun.intensity = m.sunI;
    hemi.color.set(m.sky);
    hemi.groundColor.set(m.ground);
    hemi.intensity = m.hemi;
    fill.intensity = m.fill;
    fog.color.set(m.fog);
    fog.density = m.fogD;
    (skyMat.uniforms.top!.value as Color).set(m.top);
    (skyMat.uniforms.horizon!.value as Color).set(m.horizon);
    skyMat.uniforms.stars!.value = v ? 1 : 0;
    renderer.toneMappingExposure = m.exposure;
    final.uniforms.bloom!.value = m.bloom;
    final.uniforms.warm!.value = v ? 0 : 0.6;
    if (v) lampMat.color.setRGB(3.6, 2.0, 0.85); else lampMat.color.set('#fff3dc');
    dustMat.size = v ? 0.075 : 0.035;
    dustMat.color.set(v ? (world.nightDust ?? '#d8ff8a') : (world.dayDust ?? '#ffe9b8'));
    built.setNight?.(v);
    renderer.shadowMap.needsUpdate = true;
  }
  setNight(night);

  // ── 走路和鏡頭 ──
  // 角度都是「朝哪邊看」：0 是 -z，往右轉是正。
  const norm = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
  const pathYaw = (s: number) => {
    const f = frameAt(Math.min(LENGTH - 2, Math.max(0, s)));
    return Math.atan2(f.tx, -f.tz);
  };
  // 走到第幾公尺、離路中間多遠。path.nearest 是一格一格算的，彎道內側會把每一步抵銷掉、人停在原地，所以走路用這個平順的
  const lane = (s: number) => {
    const [a, b, c] = [toWorld(s + 0.4, 0), toWorld(s - 0.4, 0), toWorld(s, 0)];
    const len = Math.hypot(a.x - b.x, a.z - b.z) || 1;
    return { x: c.x, z: c.z, tx: (a.x - b.x) / len, tz: (a.z - b.z) / len };
  };
  const project = (x: number, z: number) => {
    let s = nearest(x, z).s;
    let f = lane(s);
    // 一次只修一半：急彎外側走整步會來回跳、越修越偏，人就卡在那裡
    for (let i = 0; i < 8; i += 1) { s += ((x - f.x) * f.tx + (z - f.z) * f.tz) * 0.5; f = lane(s); }
    return { s, lat: -(x - f.x) * f.tz + (z - f.z) * f.tx };
  };
  // 路有多窄：0 是廣場，1 是隧道
  const narrow = (s: number) => Math.min(1, Math.max(0, (4 - halfWidth(s)) / 1.8));
  // cy：鏡頭的方向；goal：想轉到的方向；glance：邊走邊拖曳時暫時看旁邊
  let cy = me.heading;
  let goal = me.heading;
  let glance = 0;
  let turnV = 0;
  let pitch = 0;
  // 站著拖曳：自己選的角度，隧道裡可以退到外面看整排鳥居
  let free = 0;
  let freeTo = 0;
  let lookedAt = -9;
  // 走的方向（相對參道）。按住的時候記著，鏡頭轉過去了也不會跟著打轉
  let rel = 0;
  let along: 1 | -1 = 1;
  let latched = false;
  let latchAng = 0;
  let lastAng = 0;
  let stuck = 0;
  let round: { c: { x: number; z: number; r: number }; way: number; left: number } | null = null;
  let side: 1 | -1 = -1;
  const camAt = new Vector3();
  const lookAt = new Vector3();
  let fresh = true;
  let far = 1;
  // 剛換視角的那一小段時間鏡頭飛慢一點
  let settle = 0;
  // 鏡頭被東西擋住：現在只能退到幾成、多擠（0～1）、中間有沒有細的東西擋著人
  let pull = 1;
  let tight = 0;
  let veil = 0;
  const head = new Vector3();

  // ── 坐下：座位是 2D 地圖那個座位，畫在這裡的長椅上 ──
  let sitting: SeatSpot | null = null;
  let satAt = 0;
  let asked = false;
  let nearSeat: number | null = null;
  const seatFree = (i: number) => (o.seatAt?.(i) ?? null) === null;
  // 坐著推方向：專注中先問一聲（放開再推才會再問），不然就站起來
  function sitWalk(push: boolean): void {
    me.moving = false;
    if (!push) { asked = false; return; }
    if (asked) return;
    asked = true;
    if (o.locked?.()) o.onAskLeave?.();
    else { sit(null); o.onStand?.(); }
  }
  function sit(index: number | null): void {
    if (index === null) {
      if (!sitting) return;
      // 站到椅子前面
      const q = nearest(sitting.x + Math.sin(sitting.face) * 0.9, sitting.z + Math.cos(sitting.face) * 0.9);
      sitting = null;
      me.s = Math.min(world.end, q.s);
      const room = halfWidth(me.s) - margin(me.s);
      const at = toWorld(me.s, Math.min(room, Math.max(-room, q.lat)));
      me.x = at.x; me.z = at.z;
      latched = false;
      cy = norm(cy + glance);
      goal = cy;
      glance = 0;
      settle = 0.9;
      return;
    }
    const spot = built.seats.find((x) => x.index === index);
    if (!spot || sitting === spot || riding) return;
    sitting = spot;
    satAt = time.value;
    lookedAt = -9;
    // 坐下那一下還按著方向鍵：放開之前不算要站起來
    asked = true;
    Object.assign(me, { x: spot.x, z: spot.z, s: nearest(spot.x, spot.z).s, heading: Math.PI - spot.face, moving: false });
    goal = spot.view.yaw;
    glance = 0;
    pitch = 0;
    settle = 1.2;
  }
  // ── 搭車：人固定在車上的座位，鏡頭跟著車走 ──
  let riding: Ride | null = null;
  // 坐在車上自己轉頭看的角度（相對車頭）
  let rideYaw = 0;
  const rideAt = new Vector3();
  const rideWas = new Vector3();
  function ride(index: number | null): void {
    if (index === null) {
      if (!riding) return;
      const q = nearest(riding.board.x, riding.board.z);
      const room = halfWidth(q.s) - margin(q.s);
      const at = toWorld(q.s, Math.min(room, Math.max(-room, q.lat)));
      riding = null;
      Object.assign(me, { x: at.x, z: at.z, y: stepY(q.s), s: q.s, moving: false });
      latched = false;
      cy = goal = pathYaw(me.s);
      glance = pitch = turnV = 0;
      fresh = true;
      return;
    }
    const next = rides[index];
    if (!next || riding || sitting) return;
    riding = next;
    rideYaw = next.view.yaw ?? 0;
    glance = pitch = turnV = 0;
    free = freeTo = 0;
    const q = next.seat(time.value);
    rideWas.set(q.x, q.y, q.z);
    settle = 1.2;
  }
  function onRide(t: number): void {
    if (!riding) return;
    const q = riding.seat(t);
    rideAt.set(q.x, q.y, q.z);
    // 鏡頭先整個跟著車移動，剩下的再慢慢轉
    camAt.add(rideAt).sub(rideWas);
    lookAt.add(rideAt).sub(rideWas);
    rideWas.copy(rideAt);
    Object.assign(me, { x: q.x, y: q.y, z: q.z, heading: q.heading, moving: false, s: Math.min(world.end, Math.max(0, nearest(q.x, q.z).s)) });
    cy = goal = norm(q.heading + rideYaw);
  }
  let nearShop: number | null = null;
  let nearRide: number | null = null;
  // 直直走在路中間也要按得到：範圍至少到路中間再多半公尺（離路太遠的不算）
  const centre = new WeakMap<object, number>();
  const toLane = (x: { x: number; z: number }) => {
    let d = centre.get(x);
    if (d === undefined) { d = nearest(x.x, x.z).dist; centre.set(x, d); }
    return d < 6.5 ? d + 0.6 : 0;
  };
  function checkSpots(t: number): void {
    const pick = (list: readonly { x: number; z: number; r?: number }[], reach: number, ok: (i: number) => boolean) => {
      let best: number | null = null;
      let bd = Infinity;
      if (!riding && !sitting) list.forEach((x, i) => {
        const d = Math.hypot(me.x - x.x, me.z - x.z);
        if (d < Math.max(x.r ?? reach, toLane(x)) && d < bd && ok(i)) { bd = d; best = i; }
      });
      return best as number | null;
    };
    const a = pick(shops, 2, () => true);
    const s = a === null ? null : shops[a]?.shop ?? null;
    if (s !== nearShop) { nearShop = s; o.onNearShop?.(s); }
    const b = pick(rides.map((x) => x.board), 2.2, (i) => rides[i]!.ready(t));
    if (b !== nearRide) { nearRide = b; o.onNearRide?.(b); }
  }
  // 離空位夠近就告訴外面（跳「坐下」的按鈕）；2.6：走在路中間經過路邊的長椅也要看得到
  function checkSeats(): void {
    let best: number | null = null;
    let bd = Infinity;
    if (!sitting && !riding) for (const x of built.seats) {
      const d = Math.hypot(me.x - x.x, me.z - x.z);
      if (d < bd && d < Math.max(world.sitRange ?? 2.6, toLane(x)) && seatFree(x.index)) { bd = d; best = x.index; }
    }
    if (best !== nearSeat) { nearSeat = best; o.onNearSeat?.(best); }
  }
  // 別人坐在這裡的座位上
  const sitters = new Map<number, { key: string; person: ReturnType<typeof makePerson> }>();
  function updateSitters(t: number, dt: number): void {
    for (const x of built.seats) {
      const c = o.seatAt?.(x.index) ?? null;
      const had = sitters.get(x.index);
      const key = c ? lookKey(c) : '';
      if (had && had.key !== key) { scene.remove(had.person.group); had.person.dispose(); sitters.delete(x.index); }
      if (!c) continue;
      let now = sitters.get(x.index);
      if (!now) { now = { key, person: makePerson(c, 3 + x.index) }; scene.add(now.person.group); sitters.set(x.index, now); }
      now.person.update(x.x, x.y, x.z, Math.PI - x.face, false, 0, t, dt, true);
    }
  }

  // 往 dir（相對參道）走的時候，這個視角該朝哪邊看
  function viewYaw(dir: number, s: number): number {
    const k = narrow(s);
    const base = pathYaw(s);
    const ahead = pathYaw(s + along * 2.2) + (along > 0 ? 0 : Math.PI);
    // 窄的地方看著路的前方，往旁邊走只稍微偏過去
    const lean = norm(dir - (along > 0 ? 0 : Math.PI));
    const tight = ahead + Math.max(-0.6, Math.min(0.6, lean)) * 0.4;
    const face = base + dir + norm(tight - base - dir) * k;
    if (mode === 'back' || mode === 'first') return face;
    // 側面、高空：留在參道右邊（山谷那側比較空），走反方向就轉過來看另一頭
    const w = inWalls(s);
    const off = mode === 'side' ? 1.2 - 0.72 * w : 0.62 - 0.5 * w;
    const cost = (v: 1 | -1) => Math.abs(norm(face + v * off - base + Math.PI / 2)) - (v === side ? 0.4 : 0);
    side = cost(1) < cost(-1) ? 1 : -1;
    return face + side * off;
  }
  function walk(dt: number): void {
    const { x, y } = o.input();
    if (riding) { me.moving = false; return; }
    if (sitting) { sitWalk(Math.hypot(x, y) > 0.15); return; }
    const was = me.moving;
    me.moving = Math.hypot(x, y) > 0.15;
    if (!me.moving) {
      if (was) {
        // 停下來：鏡頭把剛才的轉彎轉完
        goal = glance ? cy + glance : viewYaw(rel, me.s);
        cy += glance;
        glance = 0;
        latched = false;
      }
      return;
    }
    freeTo = 0;
    const base = pathYaw(me.s);
    const ang = Math.atan2(x, -y);
    const jump = !was || Math.abs(norm(ang - lastAng)) > 0.5;
    const chase = mode === 'back' || mode === 'first';
    if (chase && Math.abs(ang) < 1.1) {
      // 往前：一直以鏡頭為準，推斜的就慢慢轉彎
      latched = false;
      rel = norm(cy + ang - base);
    } else if (!latched || jump || Math.abs(norm(ang - latchAng)) > 0.9) {
      // 往旁邊、往回：記住按下去那一刻的方向，再讓鏡頭繞過來
      latched = true;
      latchAng = ang;
      rel = norm(cy + (was ? 0 : glance) + ang - base);
    } else if (!chase) rel = norm(rel + norm(ang - lastAng));
    lastAng = ang;
    if (Math.abs(Math.cos(rel)) > 0.25) along = Math.cos(rel) > 0 ? 1 : -1;

    // 貼到路邊就順著路走，不會卡在柱子上
    const lim = halfWidth(me.s) - margin(me.s);
    const now = project(me.x, me.z);
    const out = Math.abs(now.lat) > lim - 0.06 && Math.sign(now.lat) === Math.sign(Math.sin(rel));
    const slim = narrow(me.s) > 0.5;
    // 寬的地方：斜斜地推才順著走；正對著邊邊推就是要停在那裡看風景
    const hug = out && !slim && Math.abs(Math.cos(rel)) > 0.25;
    const edge = (out && slim) || hug;
    stuck = edge ? stuck + dt : 0;
    const go = edge && (Math.abs(Math.cos(rel)) > 0.25 || stuck > 0.25) ? (along > 0 ? 0 : Math.PI) : rel;
    const dir = base + go;
    const v = 3.1 * Math.min(1, Math.hypot(x, y)) * (world.pace?.(me.s) ?? 1);
    const n = project(me.x + Math.sin(dir) * v * dt, me.z - Math.cos(dir) * v * dt);
    const s = Math.min(world.end, n.s);
    const room = halfWidth(s) - margin(s);
    // 直直走的時候慢慢回到路中間，不會一路貼著柱子、最後撞上狐狸
    const lean = norm(go - (along > 0 ? 0 : Math.PI));
    const straight = !edge && Math.abs(lean) < 0.35 && (latched || Math.abs(ang) < 0.25);
    const mid = n.lat * (straight ? Math.exp(-dt * 0.5) : 1);
    const [f, lat] = [lane(s), Math.min(room, Math.max(-room, mid))];
    const q = { x: f.x - f.tz * lat, z: f.z + f.tx * lat };
    // 大鳥居的柱子、狐狸、燈籠
    const push = () => {
      let hit: (typeof solid)[number] | null = null;
      for (const c of solid) {
        const d = Math.hypot(q.x - c.x, q.z - c.z);
        if (d < c.r && d > 0.001) { q.x = c.x + ((q.x - c.x) / d) * c.r; q.z = c.z + ((q.z - c.z) / d) * c.r; hit = c; }
      }
      return hit;
    };
    const hit = push();
    // 貼著路邊撞到椅子、攤車：從靠路中間那一側繞過去，不要原地踏步；開始繞就繞到旁邊沒擋住為止
    if (!round && hit && Math.abs(Math.cos(go)) > 0.25) {
      const at = project(q.x, q.z);
      if (Math.abs(at.lat) > 0.3 && (at.s - me.s) * along < 0.3 * v * dt) {
        const g = lane(me.s);
        const way = -(me.z - hit.z) * (g.x - me.x) + (me.x - hit.x) * (g.z - me.z) >= 0 ? 1 : -1;
        round = { c: hit, way, left: 0.4 + hit.r * 1.2 };
      }
    }
    if (round) {
      const { c, way } = round;
      const [dx, dz] = [me.x - c.x, me.z - c.z];
      const d = Math.hypot(dx, dz) || 1;
      const g = lane(me.s);
      round.left -= dt;
      // 繞過最寬的地方、離開它、或繞太久了就放手
      if (round.left <= 0 || d > c.r + 0.2 || Math.abs(Math.cos(go)) < 0.25 || (dx * g.tx + dz * g.tz) * along > 0) round = null;
      else { q.x = me.x - (dz / d) * way * v * dt; q.z = me.z + (dx / d) * way * v * dt; push(); }
    }
    me.x = q.x;
    me.z = q.z;
    me.s = s;
    me.heading = dir;
    me.clock += dt;

    // 往前直走：鏡頭順便慢慢對正參道
    if (straight && !latched) rel = norm(rel - lean * 0.35);
    const turnTo = latched || straight || narrow(s) > 0.99 ? rel : norm(cy + ang * 0.5 - base);
    // 一直斜斜往前推：最多偏這麼多，不會轉到面對路邊、或轉回頭一直繞圈；本來就看著旁邊的不拉回來
    const face = along > 0 ? 0 : Math.PI;
    const most = hug ? 0.3 : Math.max(0.8, Math.abs(norm(cy - base - face)));
    goal = viewYaw(chase && !latched && !straight ? face + Math.max(-most, Math.min(most, norm(turnTo - face))) : turnTo, s);
    if (time.value - lookedAt > 0.6) {
      glance *= Math.exp(-dt * 1.4);
      if (Math.abs(glance) < 0.002) glance = 0;
      if (mode === 'back' || mode === 'first') pitch *= Math.exp(-dt * 0.9);
    }
    if (s < 0.1 && Math.cos(go) < -0.2) o.onExit?.();
  }
  // 鏡頭轉過去：慢慢起步、慢慢停，最快一秒 160 度左右
  function turn(dt: number): void {
    if (!dt) return;
    let diff = norm(goal - cy);
    if (Math.abs(diff) > 2.2) {
      // 幾乎是回頭：從比較空的那一邊繞
      const a = cy - pathYaw(me.s);
      const lat = nearest(me.x, me.z).lat;
      const way = Math.abs(turnV) > 0.2 ? Math.sign(turnV) : Math.sin(a + Math.PI / 2) * lat >= 0 ? 1 : -1;
      if (Math.sign(diff) !== way) diff += way * Math.PI * 2;
    }
    const st = 0.32;
    const om = 2 / st;
    const e = 1 / (1 + om * dt + 0.48 * (om * dt) ** 2 + 0.235 * (om * dt) ** 3);
    const c = Math.max(-2.8 * st, Math.min(2.8 * st, -diff));
    const temp = (turnV + om * c) * dt;
    turnV = (turnV - om * temp) * e;
    cy = norm(cy - c + (c + temp) * e);
  }
  const inTunnel = (s: number) => (TUNNEL ? Math.min(1, Math.max(0, (s - TUNNEL.from + 0.5) / 4)) * Math.min(1, Math.max(0, (TUNNEL.to + 9 - s) / 4)) : 0);
  const WALLS = world.walled;
  function inWalls(s: number): number {
    return WALLS ? Math.min(1, Math.max(0, (s - WALLS.from) / 3)) * Math.min(1, Math.max(0, (WALLS.to - s) / 3)) : 0;
  }
  // 鏡頭在巷子裡就不穿過牆
  function keepInWalls(at: Vector3, room: number): void {
    const n = nearest(at.x, at.z);
    const w = inWalls(n.s);
    if (w <= 0 || Math.abs(n.lat) <= room) return;
    const q = toWorld(n.s, n.lat + (Math.sign(n.lat) * room - n.lat) * w);
    at.x = q.x;
    at.z = q.z;
  }
  // 想去的地方有東西就往人這邊靠；太近的時候抬高一點往下看，才看得到人
  function keepClear(at: Vector3, to: Vector3, dt: number, through: boolean, roomy: boolean): void {
    head.set(me.x, me.y + 1.3, me.z);
    const want = head.distanceTo(at);
    const seen = blocks.reach(head, at, through, roomy);
    const next = want > 0.5 ? Math.min(1, seen.d / want) : 1;
    // 靠近要快、退回去慢慢來
    pull += (next - pull) * (fresh ? 1 : 1 - Math.exp(-dt * (next < pull ? 11 : 2.2)));
    veil += ((seen.narrow ? 1 : 0) - veil) * (fresh ? 1 : 1 - Math.exp(-dt * 6));
    if (pull < 0.999) at.lerpVectors(head, at, pull);
    if (mode !== 'back' || sitting) { tight = 0; return; }
    const flat = Math.hypot(at.x - me.x, at.z - me.z);
    tight = Math.min(1, Math.max(0, (3.4 - flat) / 1.9)) * (1 - (world.swim?.(me.s) ?? 0));
    if (tight <= 0) return;
    const up = Math.max(at.y, me.y + 1.3 + 1.15 * tight);
    if (!blocks.hit(at.x, up + 0.25, at.z)) at.y = up;
    // 低頭最多 22 度左右，才不會只看到地板
    to.y = Math.max(to.y - 0.5 * tight * Math.max(0, 1 - Math.abs(pitch)), at.y - (0.4 + Math.max(0, pitch) * 0.6) * Math.hypot(to.x - at.x, to.z - at.z));
  }
  function follow(dt: number): void {
    turn(dt);
    free += (freeTo - free) * (fresh ? 1 : 1 - Math.exp(-dt * 5));
    const yaw = cy + glance;
    const k = inTunnel(me.s);
    const swim = riding ? 0 : world.swim?.(me.s) ?? 0;
    settle = Math.max(0, settle - dt);
    let rate = settle > 0 ? 5 : 9;
    const at = new Vector3();
    const to = new Vector3();
    let through = false;
    if (riding && mode !== 'first') {
      const v = riding.view;
      // 背後：坐在車裡；側面、高空：從車外看
      const dist = (mode === 'back' ? v.dist : mode === 'side' ? 6.4 : 7.5) * far;
      const a = mode === 'back' ? yaw : yaw + (mode === 'side' ? 1.15 : 0.5);
      rate = settle > 0 ? 4 : 10;
      at.set(me.x - Math.sin(a) * dist, me.y + (v.up + (mode === 'high' ? 5.4 : mode === 'side' ? 0.6 : 0)) * (mode === 'back' ? 1 : far) + pitch * 1.2, me.z + Math.cos(a) * dist);
      to.set(me.x + Math.sin(a) * 1.2, me.y + v.aim, me.z - Math.cos(a) * 1.2);
    } else if (sitting && mode !== 'first') {
      // 坐著：鏡頭慢慢左右晃，看得到自己和風景
      const drift = time.value - lookedAt > 5 ? Math.sin((time.value - satAt) * 0.09) * 0.22 : 0;
      const a = yaw + drift;
      const dist = (mode === 'back' ? sitting.view.dist : mode === 'side' ? sitting.view.dist * 1.35 : sitting.view.dist * 1.7) * far;
      rate = 2.6;
      at.set(me.x - Math.sin(a) * dist, 0, me.z + Math.cos(a) * dist);
      at.y = Math.max(groundAt(at.x, at.z) + 0.5, me.y + (sitting.view.up + (mode === 'high' ? 4.2 : mode === 'side' ? 0.7 : 0) + pitch * 2) * far);
      to.set(me.x + Math.sin(a) * 1.2, me.y + sitting.view.aim, me.z - Math.cos(a) * 1.2);
    } else if (mode === 'first') {
      rate = settle > 0 ? 8 : 22;
      at.set(me.x, me.y + (riding && !riding.stand ? 0.78 : 1.2) - swim * 0.45, me.z);
      const flat = Math.cos(pitch);
      to.set(at.x + Math.sin(yaw) * flat * 4, at.y - Math.sin(pitch) * 4, at.z - Math.cos(yaw) * flat * 4);
    } else if (mode === 'side' || mode === 'high') {
      const high = mode === 'high';
      const w = inWalls(me.s);
      const flat = (high ? 9.2 - 3.6 * w : 8.8 - 3.4 * w) * far;
      at.set(me.x - Math.sin(yaw) * flat, 0, me.z + Math.cos(yaw) * flat);
      keepInWalls(at, high ? 0.9 : 1.15);
      const g = groundAt(at.x, at.z);
      // 高空往山下看的時候鏡頭在上坡那邊，要再高一點才不會貼著鳥居的屋頂
      at.y = Math.max(g + 0.8, me.y + (high ? 9.4 - 1.6 * w + Math.max(0, g - me.y) * 0.9 : 2.5 - 0.7 * w - swim * 0.8) * far + pitch * 3);
      to.set(me.x, me.y + (high ? 0.7 : 1.25 - swim * 0.5), me.z);
    } else {
      const across = Math.abs(Math.sin(yaw - pathYaw(me.s)));
      // 站著把鏡頭拖到側面：退到隧道外面看整排鳥居
      const out = WALLS ? 0 : Math.max(0, (across - 0.5) * 2) * k * free;
      through = out > 0.05;
      const dist = (6.4 - k * 1.7 + out * 3.6 - swim * 0.9) * far;
      const high = 2.35 - k * 0.55 + out * 1.2 + across * (1 - free) * k * 0.4 + pitch * 1.6;
      let cx = me.x - Math.sin(yaw) * dist;
      let cz = me.z + Math.cos(yaw) * dist;
      // 在隧道裡鏡頭不穿出柱子；轉彎的時候貼近一點繞過去
      const cn = nearest(cx, cz);
      if (TUNNEL && out < 0.05 && cn.s > TUNNEL.from - 1 && cn.s < TUNNEL.to + 1) {
        const w = 0.62 + across * 0.5;
        const q = toWorld(cn.s, Math.min(w, Math.max(-w, cn.lat)));
        cx = q.x;
        cz = q.z;
      }
      if (WALLS) {
        at.set(cx, 0, cz);
        keepInWalls(at, 1.25);
        cx = at.x;
        cz = at.z;
      }
      const g = groundAt(cx, cz);
      // 懸崖邊往回看：鏡頭不跟著地面掉下去
      const over = Math.max(me.y - 2.4, g + (me.y - g) * 0.25 * (1 - k)) + high;
      at.set(cx, Math.max(g + 0.55, swim ? over + (me.y + high - 1.1 - over) * swim : over), cz);
      to.set(me.x + Math.sin(yaw) * 1.4, me.y + 1.6 - k * 0.1 - pitch * 0.6 - swim * 0.95, me.z - Math.cos(yaw) * 1.4);
      if (world.lookUp) {
        const lift = world.lookUp(me.s) * Math.max(0, Math.cos(yaw - pathYaw(me.s)));
        at.y -= lift * 0.35;
        // 抬頭最多抬到腳還在畫面裡（橫的螢幕很容易切掉）；自己往上拖的不算
        const foot = Math.atan2(at.y - me.y, Math.hypot(at.x - me.x, at.z - me.z));
        const most = Math.atan(0.92 * Math.tan((camera.fov * Math.PI) / 360)) - foot;
        const room = at.y + Math.tan(most) * Math.hypot(to.x - at.x, to.z - at.z) - (to.y + pitch * 0.6);
        to.y += Math.min(lift, Math.max(0, room));
      }
    }
    if (world.gaze && mode === 'back' && !riding && pitch < 0) to.y += (world.gaze(me.s) * -pitch) / 0.55;
    if (!riding) world.confine?.(at, me);
    if (riding) { tight = veil = 0; pull = 1; }
    else if (mode === 'back' || mode === 'side') keepClear(at, to, dt, through || mode === 'side', !sitting && mode === 'back' && Math.abs(Math.sin(yaw - pathYaw(me.s))) > 0.5);
    else tight = veil = 0;
    const move = fresh ? 1 : 1 - Math.exp(-dt * rate);
    camAt.lerp(at, move);
    lookAt.lerp(to, move);
    camera.position.copy(camAt);
    camera.lookAt(lookAt);
    const fov = Math.max(fovNow(), 44 + 16 * tight);
    if (Math.abs(camera.fov - fov) > 0.05) {
      camera.fov += (fov - camera.fov) * (fresh ? 1 : 1 - Math.exp(-dt * 6));
      camera.updateProjectionMatrix();
    }
    fresh = false;
  }
  // 人在畫面上的哪裡：給「看穿」和景深用
  function aimHole(): void {
    const chest = new Vector3(me.x, me.y + 0.75, me.z);
    const d = camera.position.distanceTo(chest);
    const p = chest.project(camera);
    const px = ((target.height / 2) * 1.25) / (d * Math.tan((camera.fov * Math.PI) / 360));
    const open = mode === 'side' || mode === 'high';
    holeTrees.value.set(((p.x + 1) / 2) * target.width, ((p.y + 1) / 2) * target.height, open ? px * 1.9 : px * 1.5 * veil, d - (open ? 1.2 : 0.9));
    holeWood.value.set(holeTrees.value.x, holeTrees.value.y, mode === 'high' ? px : 0, d - 0.5);
    final.uniforms.focus!.value = mode === 'first' ? 6 : d;
    final.uniforms.close!.value = mode === 'first' ? 0 : 1;
    nearCut.value = mode === 'high' ? 1 : 0;
    // 太近的不畫：鏡頭貼著東西的時候不會看到它的裡面
    const cut = mode === 'first' ? 0.12 : 0.45;
    nearFade.value.set(mode === 'first' ? 0.1 : 0.55, mode === 'first' ? 0.3 : 1.35);
    if (camera.near !== cut) { camera.near = cut; camera.updateProjectionMatrix(); final.uniforms.near!.value = cut; }
    nearTrunk.value = open ? 1 : 0;
    final.uniforms.tilt!.value = mode === 'high' ? 1 : mode === 'side' ? 0.35 : 0;
  }

  const dummy = new Object3D();
  const wrap = (v: number, n: number) => ((v % n) + n) % n;
  function ambient(t: number): void {
    const drift = world.drifting?.(me.s) ?? 1;
    leafSeeds.forEach((l, i) => {
      const x = me.x - 9 + wrap(l.x + Math.sin(t * l.sway + l.p) * 0.8 + t * 0.12 - me.x, 18);
      const z = me.z - 13 + wrap(l.z + Math.cos(t * l.sway * 0.7 + l.p) * 0.5 - me.z, 18);
      dummy.position.set(x, me.y + 6.5 - wrap(t * l.v + l.p, 7.5), z);
      // 太靠近鏡頭的一片會變成一大塊，先縮起來
      dummy.scale.setScalar(dummy.position.distanceTo(camera.position) < 2.6 || i >= LEAVES * drift ? 0.001 : 1);
      dummy.rotation.set(t * l.sway * 2 + l.p, t * l.sway + l.p, Math.sin(t + l.p));
      dummy.updateMatrix();
      leaves.setMatrixAt(i, dummy.matrix);
    });
    if (LEAVES) leaves.instanceMatrix.needsUpdate = true;
    const dp = dustG.getAttribute('position');
    dustSeeds.forEach((d, i) => {
      dummy.position.set(me.x - 8 + wrap(d.x + Math.sin(t * 0.3 + d.p) * 0.7 - me.x, 16), me.y + 0.2 + d.y + Math.sin(t * 0.5 + d.p) * 0.35, me.z - 12 + wrap(d.z + Math.cos(t * 0.25 + d.p) * 0.7 - me.z, 16));
      // 太靠近鏡頭的不畫，不然會變成一大塊
      if (dummy.position.distanceTo(camera.position) < 2.8) dummy.position.y = -99;
      dp.setXYZ(i, dummy.position.x, dummy.position.y, dummy.position.z);
    });
    dp.needsUpdate = true;
    dustMat.opacity = (night ? 0.55 + Math.sin(t * 1.7) * 0.25 : 0.42) * drift;
    for (const b of beams) {
      const mat = b.m.material;
      mat.opacity = night ? 0 : b.k * (0.65 + 0.35 * Math.sin(t * 0.35 + b.phase));
      b.m.visible = mat.opacity > 0;
      if (!b.m.visible) continue;
      // 長邊順著陽光，寬邊垂直於視線
      const view = camera.position.clone().sub(b.m.position).normalize();
      const xAxis = SUN_DIR.clone().cross(view).normalize();
      dummy.matrix.makeBasis(xAxis, SUN_DIR, xAxis.clone().cross(SUN_DIR));
      b.m.quaternion.setFromRotationMatrix(dummy.matrix);
    }
    // 最近的幾盞燈
    const near = lampsAt.map((l) => ({ l, d: Math.hypot(l.x - me.x, l.y - me.y - 1, l.z - me.z) })).sort((a, b) => a.d - b.d);
    pool.forEach((p, i) => {
      const n = near[i];
      if (!n || (!night && !world.dayLamps)) { p.intensity = 0; return; }
      if (world.lampTint) p.color.copy(world.lampTint(n.l));
      p.position.set(n.l.x, n.l.y, n.l.z);
      const edge = near[pool.length]?.d ?? 20;
      p.intensity = 4.2 * n.l.r * Math.min(1, Math.max(0, (edge - n.d) / 2.5)) * (0.94 + 0.06 * Math.sin(t * 7 + i * 3)) * (night ? 1 : world.dayLamps ?? 1);
    });
    const k = inTunnel(me.s);
    bounce.position.copy(camera.position);
    bounce.intensity = (night ? 0.5 : 1.5) * k;
  }

  // ── 每一幀 ──
  let raf = 0;
  let last = 0;
  let slow = 0;
  let frameNo = 0;
  function frame(ms: number): void {
    raf = requestAnimationFrame(frame);
    // 坐著專注要開很久：一秒 30 張就夠，省電、手機不燙
    const calm = !!sitting && !!o.locked?.();
    if (calm && last && ms - last < 30) return;
    const dt = last ? Math.min(0.05, (ms - last) / 1000) : 0;
    // 跑不動就降解析度（最低 1 倍），畫面順比較重要
    if (last && frameNo > 40 && !calm) {
      slow = slow * 0.95 + (ms - last) * 0.05;
      if (slow > 27 && ratio > 1) { ratio = Math.max(1, ratio - 0.25); size = { w: 0, h: 0 }; slow = 16; frameNo = 0; }
    }
    last = ms;
    frameNo += 1;
    resize();
    if (!size.w) return;
    const t = ms / 1000;
    time.value = t;
    walk(dt);
    if (riding) onRide(t);
    else me.y += ((sitting ? sitting.y : stepY(me.s)) - me.y) * (dt ? 1 - Math.exp(-dt * 16) : 1);
    checkSeats();
    checkSpots(t);
    follow(dt);
    const look = lookKey(o.colors());
    if (look !== heroKey) {
      // 開著的時候去設定換了造型
      heroKey = look;
      scene.remove(hero.person.group, hero.shadow);
      hero.person.dispose();
      hero = cast(o.colors(), 0);
    }
    const swimming = sitting || riding ? 0 : world.swim?.(me.s) ?? 0;
    hero.person.update(me.x, me.y, me.z, me.heading, me.moving, me.clock, t, dt, !!sitting || (!!riding && !riding.stand), swimming);
    updateSitters(t, dt);
    hero.shadow.visible = !sitting && !riding && swimming < 0.3;
    hero.shadow.position.set(me.x, me.y + 0.035, me.z);
    // 第一人稱（和鏡頭飛進飛出的那一下）不畫自己
    const gapMe = camera.position.distanceTo(new Vector3(me.x, me.y + 1.1, me.z));
    const seeMe = mode === 'first' ? gapMe > 1.1 : gapMe > 0.7;
    hero.person.group.visible = seeMe;
    // 鏡頭貼著繞過去的時候淡一點，不會整個畫面都是頭
    hero.person.setOpacity(mode === 'first' ? 1 : Math.min(1, Math.max(0, (gapMe - 1) / 0.9)));
    arrow.visible = seeMe && !sitting && !riding && (mode === 'side' || mode === 'high');
    arrow.position.set(me.x, me.y + 1.72 + Math.sin(t * 3) * 0.05, me.z);
    arrow.rotation.y = t * 1.5;
    for (const v of visitors) {
      const span = world.visitors.span;
      const u = ((t * v.v) / span + v.p) % 2;
      const s = world.visitors.from + (u < 1 ? u : 2 - u) * span;
      const q = toWorld(s, v.lat);
      const f = frameAt(s);
      const dir = u < 1 ? 1 : -1;
      const vy = heightAt(s) + 0.03;
      v.body.person.update(q.x, vy, q.z, Math.atan2(f.tx * dir, -f.tz * dir), true, t * (0.75 + v.v * 0.3), t, dt);
      v.body.shadow.position.set(q.x, vy + 0.035, q.z);
      // 擋在鏡頭和自己中間的人慢慢變透明
      const away = Math.hypot(q.x - camera.position.x, q.z - camera.position.z);
      const gap = mode === 'back' ? away - Math.hypot(me.x - camera.position.x, me.z - camera.position.z) : mode === 'first' ? away - 0.3 : 9;
      const seenK = Math.min(1, Math.max(0, (gap - 0.1) / 1.2));
      v.body.person.setOpacity(seenK);
      // 人淡掉，腳下的影子也跟著縮掉
      v.body.shadow.scale.set(0.95 * seenK, 0.7 * seenK, 1);
    }
    updateBadges(t, !riding && (built.badges?.() ?? true));
    ambient(t);
    blocks.work(o.mobile ? 3 : 4);
    built.update?.(t, { x: me.x, y: me.y, z: me.z, s: me.s }, camera, night);
    aimHole();
    sky.position.copy(camera.position);

    renderer.toneMapping = NoToneMapping;
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    const [pw, ph] = [target.width, target.height];
    down.uniforms.t!.value = target.texture;
    (down.uniforms.px!.value as Vector2).set(1 / pw, 1 / ph);
    draw(down, half);
    const dir = blur.uniforms.dir!.value as Vector2;
    const run = (src: Texture, dx: number, dy: number, cut: number, to: WebGLRenderTarget) => { blur.uniforms.t!.value = src; dir.set(dx * (4 / pw), dy * (4 / ph)); blur.uniforms.cut!.value = cut; draw(blur, to); };
    run(half.texture, 1, 0, 0, softA);
    run(softA.texture, 0, 1, 0, softB);
    run(half.texture, 1, 0, night ? 0.75 : 1.0, glowA);
    run(glowA.texture, 0, 1, 0, glowB);
    run(glowB.texture, 2.4, 0, 0, glowA);
    run(glowA.texture, 0, 2.4, 0, glowB);
    final.uniforms.t!.value = target.texture;
    final.uniforms.soft!.value = softB.texture;
    final.uniforms.glow!.value = glowB.texture;
    final.uniforms.depth!.value = target.depthTexture;
    renderer.toneMapping = NeutralToneMapping;
    const lit = renderer.toneMappingExposure;
    renderer.toneMappingExposure = lit * (1 - Math.min(1, Math.max(0, riding?.dim?.(t) ?? 0)));
    draw(final, null);
    renderer.toneMappingExposure = lit;
  }
  raf = requestAnimationFrame(frame);

  return {
    setNight,
    sit,
    ride,
    rides: () => rides,
    nearSeat: () => nearSeat,
    freeSeat: () => built.seats.find((x) => seatFree(x.index))?.index ?? null,
    setCamera(next) {
      if (next === mode) return;
      mode = next;
      if (sitting || riding) { settle = 0.9; pitch = 0; return; }
      goal = viewYaw(norm(me.heading - pathYaw(me.s)), me.s);
      cy = goal;
      glance = 0;
      turnV = 0;
      pitch = 0;
      freeTo = 0;
      settle = 0.9;
    },
    zoom(factor) {
      far = Math.min(1.7, Math.max(0.62, far * factor));
    },
    look(dYaw, dPitch) {
      lookedAt = time.value;
      pitch = Math.min(1.1, Math.max(mode === 'first' ? -1.1 : -0.55, pitch + dPitch));
      const chase = mode === 'back' || mode === 'first';
      if (riding) { rideYaw = norm(rideYaw + dYaw); return; }
      if (sitting) { goal = cy = norm(cy + dYaw); turnV = 0; return; }
      if (me.moving && (!chase || narrow(me.s) > 0.5)) {
        glance = norm(glance + dYaw);
        return;
      }
      // 站著：想看哪就看哪；在寬的地方邊走邊拖：順便帶著人轉彎
      cy = norm(cy + dYaw);
      goal = cy;
      turnV = 0;
      if (me.moving) rel = norm(rel + dYaw);
      else freeTo = 1;
    },
    jump(s, lat = 0, yaw = 0, p = 0) {
      const q = toWorld(s, lat);
      Object.assign(me, { s, x: q.x, z: q.z, y: stepY(s), heading: pathYaw(s) });
      along = 1;
      rel = 0;
      latched = false;
      cy = norm(viewYaw(0, s) + yaw);
      goal = cy;
      glance = 0;
      turnV = 0;
      pitch = p;
      free = freeTo = yaw ? 1 : 0;
      fresh = true;
    },
    dispose() {
      cancelAnimationFrame(raf);
      target.depthTexture?.dispose();
      junk.forEach((x) => x.dispose());
      hero.person.dispose();
      visitors.forEach((v) => v.body.person.dispose());
      sitters.forEach((v) => v.person.dispose());
      leaves.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
