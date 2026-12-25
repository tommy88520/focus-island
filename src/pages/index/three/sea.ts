// 立體實景共用的海（一格一格的波光、往太陽或月亮方向的反光）和遠山、小島。
import { Color, ShaderMaterial, Vector3 } from 'three';
import { seeded } from 'src/pages/index/pixel/pixelUtil';
import type { Geo } from './geo';
import { pick } from './textures';

type V3 = [number, number, number];

// uniforms：deep／shallow／horizon／glint 顏色、sunAt 太陽方向、haze 多遠開始變成地平線的顏色
export function seaMaterial(time: { value: number }): ShaderMaterial {
  return new ShaderMaterial({
    fog: false,
    uniforms: { uTime: time, deep: { value: new Color() }, shallow: { value: new Color() }, horizon: { value: new Color() }, glint: { value: new Color() }, sunAt: { value: new Vector3() }, haze: { value: 0.004 } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uTime; uniform vec3 deep, shallow, horizon, glint, sunAt; uniform float haze; varying vec3 vW;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float wave(vec2 p){ return sin(p.x * .35 + uTime * .5) * .5 + sin(p.y * .5 - uTime * .4 + p.x * .12) * .5 + sin((p.x + p.y) * .9 + uTime * .8) * .3; }
      void main(){
        vec3 v = vW - cameraPosition; float d = length(v.xz);
        // 遠的格子大一點，才不會閃
        float cellSize = max(.8, floor(d / 60.0) * .8 + .8);
        vec2 cell = floor(vW.xz / vec2(cellSize * 2.2, cellSize)) * vec2(cellSize * 2.2, cellSize);
        float w = wave(cell);
        vec3 c = mix(deep, shallow, smoothstep(-.6, 1.2, w) * .6);
        c = mix(c, shallow * 1.25, step(.93, hash(cell + floor(uTime * .7))) * .5);
        vec2 toSun = normalize(sunAt.xz);
        float line = max(0., dot(normalize(v.xz), toSun));
        float path = pow(line, 60.0) + pow(line, 400.0) * .8;
        c += glint * path * step(.62 - path * .25, hash(cell * 1.7 + floor(uTime * 2.2)));
        c = mix(c, horizon, 1. - exp(-pow(d * haze, 1.6)));
        gl_FragColor = vec4(c, 1.);
      }`,
  });
}
// 海上的島和遠山：一圈一圈往上縮，邊緣歪歪的
export function mountain(g: Geo, x: number, z: number, y0: number, w: number, h: number, stretch: number, ry: number, tones: readonly string[], seed: number, sharp = 1): void {
  const r = seeded(seed);
  const N = 56;
  const R = 20;
  // 稜線：幾條往下放射的山脊，再加細的起伏
  const [p1, p2, p3] = [r() * 6, r() * 6, r() * 6];
  const wob = Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2; return 1 + Math.sin(a * 3 + p1) * 0.12 + Math.sin(a * 7 + p2) * 0.08 + Math.sin(a * 13 + p3) * 0.05; });
  const bump = Array.from({ length: (R + 1) * N }, () => r() - 0.5);
  const at = (i: number, k: number): V3 => {
    const t = k / R;
    const a = (i / N) * Math.PI * 2;
    const rad = w * (1 - t) ** (0.72 * sharp) * (wob[i % N]! * (1 - t * 0.5) + t * 0.5) * (1 + bump[k * N + (i % N)]! * 0.09 + Math.abs(Math.sin((i / N) * Math.PI * 11 + k * 0.16)) * 0.1 * (1 - t));
    const px0 = Math.sin(a) * rad * stretch;
    const pz = Math.cos(a) * rad;
    return [x + px0 * Math.cos(ry) + pz * Math.sin(ry), y0 + h * t * (1 + bump[k * N + (i % N)]! * 0.045), z - px0 * Math.sin(ry) + pz * Math.cos(ry)];
  };
  for (let k = 0; k < R; k += 1) for (let i = 0; i < N; i += 1) g.quad([at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)], [[i * 0.5, k * 0.25], [(i + 1) * 0.5, k * 0.25], [(i + 1) * 0.5, (k + 1) * 0.25], [i * 0.5, (k + 1) * 0.25]], [pick(tones, r())], [0.86 + (k / R) * 0.2], undefined, true);
}
