// Текстуры мира и «темы» мира: обычная, огненная (магма и лава) и снежная (лёд и снег).
// Всё рисуется кодом — файлов картинок нет. Материалы мира понимают тему через шейдер:
// у каждой постройки своя тема, поэтому постройки могут превращаться по очереди.
import * as THREE from 'three';

export const THEME = { normal: 0, fire: 1, snow: 2 };
const uTime = { value: 0 };

// ---------- генерация текстур ----------
function canvas(n) { const c = document.createElement('canvas'); c.width = c.height = n; return [c, c.getContext('2d')]; }
function rnd(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function tex(c, srgb, rep = true) {
  const t = new THREE.CanvasTexture(c);
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
// рисовать с повтором по краям, чтобы текстура не имела швов
function wrapDraw(n, x, y, f) { for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) f(x + dx, y + dy); }

// шум: R — трещины (расстояние до края ячейки), G и B — плавный шум, A не используем
function makeNoise(n = 256) {
  const R = rnd(11), pts = Array.from({ length: 30 }, () => [R(), R()]);
  const vals = (g, seed) => { const r = rnd(seed); return Array.from({ length: g * g }, () => r()); };
  const L = [[8, vals(8, 3)], [16, vals(16, 5)], [32, vals(32, 7)], [64, vals(64, 9)]];
  const L2 = [[4, vals(4, 13)], [8, vals(8, 17)], [16, vals(16, 19)], [32, vals(32, 23)]];
  const sm = t => t * t * (3 - 2 * t);
  const vn = (lv, u, v) => { const [g, a] = lv, x = u * g, y = v * g, x0 = Math.floor(x), y0 = Math.floor(y), fx = sm(x - x0), fy = sm(y - y0); const at = (i, j) => a[((j % g + g) % g) * g + ((i % g + g) % g)]; const p = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * fx, q = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * fx; return p + (q - p) * fy; };
  const fbm = (LL, u, v) => { let s = 0, w = 0.5, t = 0; for (const lv of LL) { s += vn(lv, u, v) * w; t += w; w *= 0.5; } return s / t; };
  const [c, x] = canvas(n), img = x.createImageData(n, n), d = img.data;
  const sp = rnd(29);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const u = i / n, v = j / n;
    let f1 = 9, f2 = 9;
    for (const [px, py] of pts) { let dx = Math.abs(u - px), dy = Math.abs(v - py); dx = Math.min(dx, 1 - dx); dy = Math.min(dy, 1 - dy); const dd = Math.sqrt(dx * dx + dy * dy); if (dd < f1) { f2 = f1; f1 = dd; } else if (dd < f2) f2 = dd; }
    const k = (j * n + i) * 4;
    d[k] = Math.min(255, (f2 - f1) * 6 * 255);
    d[k + 1] = Math.min(255, Math.max(0, (fbm(L, u, v) - 0.2) / 0.6 * 255));
    d[k + 2] = sp() < 0.02 ? 255 : Math.min(255, Math.max(0, (fbm(L2, u, v) - 0.2) / 0.6 * 200));
    d[k + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  return tex(c, false);
}

// трава: сочная, с травинками, клевером и цветочками
function makeGrass(n = 512) {
  const [c, x] = canvas(n), R = rnd(101);
  x.fillStyle = '#7fc455'; x.fillRect(0, 0, n, n);
  // пятна светлее и темнее
  for (let i = 0; i < 60; i++) { const px = R() * n, py = R() * n, r = 20 + R() * 60; const col = R() < 0.5 ? 'rgba(100,176,66,0.35)' : 'rgba(150,210,90,0.3)'; wrapDraw(n, px, py, (X, Y) => { const g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(X - r, Y - r, r * 2, r * 2); }); }
  // травинки
  const cols = ['#4e9a36', '#5fae3e', '#9fdc63', '#b7e36e', '#6cbf45', '#3f8a2e', '#a8d65a'];
  x.lineCap = 'round';
  for (let i = 0; i < 9000; i++) {
    const px = R() * n, py = R() * n, h = 5 + R() * 9, a = (R() - 0.5) * 0.9;
    x.strokeStyle = cols[(R() * cols.length) | 0]; x.globalAlpha = 0.55 + R() * 0.45; x.lineWidth = 1 + R() * 1.4;
    wrapDraw(n, px, py, (X, Y) => { x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + Math.sin(a) * h * 0.5, Y - h * 0.6, X + Math.sin(a) * h, Y - h); x.stroke(); });
  }
  x.globalAlpha = 1;
  // клевер
  for (let i = 0; i < 70; i++) { const px = R() * n, py = R() * n; wrapDraw(n, px, py, (X, Y) => { x.fillStyle = '#4f9f3a'; for (let k = 0; k < 3; k++) { const a = k * 2.1 + R(); x.beginPath(); x.arc(X + Math.cos(a) * 3, Y + Math.sin(a) * 3, 3, 0, 7); x.fill(); } }); }
  // цветочки
  const fl = [['#ffffff', '#ffd23f'], ['#ffe14d', '#ff9a1f'], ['#ffb3d1', '#ffffff'], ['#b9a6ff', '#ffe14d']];
  for (let i = 0; i < 46; i++) { const px = R() * n, py = R() * n, f = fl[(R() * fl.length) | 0]; wrapDraw(n, px, py, (X, Y) => { x.fillStyle = f[0]; for (let k = 0; k < 5; k++) { const a = k * 1.2566; x.beginPath(); x.arc(X + Math.cos(a) * 2.6, Y + Math.sin(a) * 2.6, 2.1, 0, 7); x.fill(); } x.fillStyle = f[1]; x.beginPath(); x.arc(X, Y, 1.7, 0, 7); x.fill(); }); }
  return tex(c, true);
}
// подстриженный газон полосами (под участками и в загонах)
function makeLawn(n = 256) {
  const [c, x] = canvas(n), R = rnd(77);
  for (let k = 0; k < 4; k++) { x.fillStyle = k % 2 ? '#93cf63' : '#a4da70'; x.fillRect(0, k * n / 4, n, n / 4); }
  const cols = ['#7cbc50', '#b4e47c', '#8acb5a', '#6aae42'];
  x.lineCap = 'round';
  for (let i = 0; i < 3500; i++) { const px = R() * n, py = R() * n, h = 3 + R() * 5; x.strokeStyle = cols[(R() * 4) | 0]; x.globalAlpha = 0.5 + R() * 0.4; x.lineWidth = 1; wrapDraw(n, px, py, (X, Y) => { x.beginPath(); x.moveTo(X, Y); x.lineTo(X + (R() - 0.5) * 3, Y - h); x.stroke(); }); }
  x.globalAlpha = 1;
  for (let i = 0; i < 14; i++) { const px = R() * n, py = R() * n; wrapDraw(n, px, py, (X, Y) => { x.fillStyle = '#ffffff'; for (let k = 0; k < 5; k++) { const a = k * 1.2566; x.beginPath(); x.arc(X + Math.cos(a) * 2, Y + Math.sin(a) * 2, 1.6, 0, 7); x.fill(); } x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(X, Y, 1.3, 0, 7); x.fill(); }); }
  return tex(c, true);
}
// булыжная дорожка
function makeCobble(n = 512) {
  const [c, x] = canvas(n), R = rnd(55);
  x.fillStyle = '#a8946a'; x.fillRect(0, 0, n, n);
  for (let i = 0; i < 1600; i++) { x.fillStyle = R() < 0.5 ? 'rgba(80,70,50,0.25)' : 'rgba(200,190,150,0.25)'; x.fillRect(R() * n, R() * n, 2, 2); }
  const g = 8, s = n / g, cols = ['#eadcb2', '#e2d1a0', '#f1e6c4', '#d8c590', '#e6d9b8', '#d9d2c0'];
  for (let j = 0; j < g; j++) for (let i = 0; i < g; i++) {
    const cx = (i + 0.5 + (j % 2) * 0.5) * s + (R() - 0.5) * s * 0.15, cy = (j + 0.5) * s + (R() - 0.5) * s * 0.15;
    const rx = s * (0.4 + R() * 0.06), ry = s * (0.38 + R() * 0.06), col = cols[(R() * cols.length) | 0];
    wrapDraw(n, cx, cy, (X, Y) => {
      x.fillStyle = 'rgba(60,50,35,0.45)'; x.beginPath(); x.ellipse(X + 2, Y + 3, rx, ry, 0, 0, 7); x.fill();
      const gr = x.createRadialGradient(X - rx * 0.3, Y - ry * 0.35, 2, X, Y, rx * 1.1); gr.addColorStop(0, '#fffaf0'); gr.addColorStop(0.25, col); gr.addColorStop(1, shade(col, -28));
      x.fillStyle = gr; x.beginPath(); x.ellipse(X, Y, rx, ry, 0, 0, 7); x.fill();
      x.fillStyle = 'rgba(120,100,70,0.18)'; for (let k = 0; k < 10; k++) { x.beginPath(); x.arc(X + (R() - 0.5) * rx * 1.4, Y + (R() - 0.5) * ry * 1.4, 1 + R() * 2, 0, 7); x.fill(); }
    });
  }
  return tex(c, true);
}
function shade(hex, k) { const c = new THREE.Color(hex); c.offsetHSL(0, 0, k / 255); return '#' + c.getHexString(); }
// серые «узоры» (умножаются на цвет постройки): кирпичи, доски, кора, мелкое зерно
function grayTex(n, draw) { const [c, x] = canvas(n); x.fillStyle = 'rgb(210,210,210)'; x.fillRect(0, 0, n, n); draw(x, n); return tex(c, false); }
function makeBricks() {
  return grayTex(256, (x, n) => {
    const R = rnd(31), bh = 32, bw = 64;
    x.fillStyle = 'rgb(120,120,120)'; x.fillRect(0, 0, n, n);
    for (let r = 0; r < n / bh; r++) for (let k = -1; k < n / bw + 1; k++) {
      const ox = (r % 2) * bw / 2, X = k * bw + ox, Y = r * bh, v = 175 + R() * 60;
      x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(X + 3, Y + 3, bw - 6, bh - 6);
      x.fillStyle = 'rgba(255,255,255,0.18)'; x.fillRect(X + 3, Y + 3, bw - 6, 3);
      x.fillStyle = 'rgba(0,0,0,0.15)'; x.fillRect(X + 3, Y + bh - 6, bw - 6, 3);
      for (let i = 0; i < 18; i++) { const q = 140 + R() * 100; x.fillStyle = `rgba(${q},${q},${q},0.5)`; x.fillRect(X + 4 + R() * (bw - 10), Y + 4 + R() * (bh - 10), 2, 2); }
    }
  });
}
function makePlanks() {
  return grayTex(256, (x, n) => {
    const R = rnd(41), pw = 32;
    for (let k = 0; k < n / pw; k++) {
      const v = 185 + R() * 45; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(k * pw, 0, pw, n);
      x.strokeStyle = 'rgba(90,90,90,0.35)'; x.lineWidth = 1;
      for (let i = 0; i < 7; i++) { const ox = k * pw + 3 + R() * (pw - 6), ph = R() * 6; x.beginPath(); for (let y = 0; y <= n; y += 8) x.lineTo(ox + Math.sin(y * 0.05 + ph) * 2, y); x.stroke(); }
      x.fillStyle = 'rgb(70,70,70)'; x.fillRect(k * pw, 0, 2, n);
      if (R() < 0.6) { const ky = R() * n, kx = k * pw + 8 + R() * 14; x.fillStyle = 'rgba(80,80,80,0.6)'; x.beginPath(); x.ellipse(kx, ky, 3, 5, 0, 0, 7); x.fill(); }
      x.fillStyle = 'rgba(60,60,60,0.5)'; for (const y of [n * 0.25, n * 0.75]) { x.beginPath(); x.arc(k * pw + 6, y, 1.6, 0, 7); x.arc(k * pw + pw - 6, y, 1.6, 0, 7); x.fill(); }
    }
  });
}
function makeBark() {
  return grayTex(128, (x, n) => {
    const R = rnd(61);
    for (let i = 0; i < 140; i++) { const v = 130 + R() * 110; x.strokeStyle = `rgb(${v},${v},${v})`; x.lineWidth = 1 + R() * 3; const ox = R() * n; x.beginPath(); for (let y = -8; y <= n + 8; y += 8) x.lineTo(ox + Math.sin(y * 0.1 + i) * 2, y); x.stroke(); }
  });
}
function makeFine() {
  return grayTex(128, (x, n) => {
    const R = rnd(71);
    for (let i = 0; i < 2600; i++) { const v = 170 + R() * 85; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(R() * n, R() * n, 1 + R() * 2, 1 + R() * 2); }
  });
}

let T = null;
export function textures() {
  if (T) return T;
  T = { noise: makeNoise(), grass: makeGrass(), lawn: makeLawn(), cobble: makeCobble(), bricks: makeBricks(), planks: makePlanks(), bark: makeBark(), fine: makeFine() };
  return T;
}

// ---------- материал мира с темой ----------
const VERT_HEAD = 'varying vec3 vWP; varying vec3 vWN;';
const FRAG_HEAD = `
uniform sampler2D uDet; uniform sampler2D uNoise;
uniform float uDetS, uDetK, uDetM, uMacro, uTheme, uCrack, uGround, uTime, uCrackE;
uniform vec3 uCrackCol;
varying vec3 vWP; varying vec3 vWN;
vec3 triS(sampler2D t, vec3 p, vec3 n, float s) {
  vec3 w = pow(abs(n), vec3(6.0)); w /= (w.x + w.y + w.z + 1e-5);
  vec3 c = vec3(0.0);
  if (w.y > 0.01) c += texture2D(t, p.xz * s).rgb * w.y;
  if (w.x > 0.01) c += texture2D(t, p.zy * s).rgb * w.x;
  if (w.z > 0.01) c += texture2D(t, p.xy * s).rgb * w.z;
  return c;
}`;
const FRAG_MAIN = `
vec3 fxE = vec3(0.0); float fxRough = 0.0; float fxRK = 0.0;
if (uDetK > 0.0) {
  vec3 det = triS(uDet, vWP, vWN, uDetS);
  if (uMacro > 0.0) det *= mix(vec3(1.0), triS(uDet, vWP, vWN, uDetS * 0.137) * 1.2, uMacro);
  diffuseColor.rgb *= mix(vec3(1.0), det * uDetM, uDetK);
}
float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
if (uTheme > 0.5) {
  vec3 nA = triS(uNoise, vWP, vWN, 0.23), nB = triS(uNoise, vWP, vWN, 0.051);
  float edge = 1.0 - smoothstep(0.0, 0.05 + uGround * 0.06, nA.r);
  if (uTheme < 1.5) {
    // магма: тёмный камень, между камнями течёт лава; на земле ещё и лавовые озёра
    vec3 rock = mix(vec3(0.075, 0.045, 0.04), vec3(0.26, 0.12, 0.075), nB.g) * (0.6 + lum * 0.9);
    float pool = uGround * smoothstep(0.64, 0.72, nB.g);
    float flow = texture2D(uNoise, vWP.xz * 0.045 + vec2(uTime * 0.021, uTime * 0.013)).g;
    float hot = clamp(edge + pool, 0.0, 1.0);
    vec3 lava = mix(vec3(1.0, 0.16, 0.0), vec3(1.0, 0.82, 0.2), flow) * (0.82 + 0.3 * sin(uTime * 2.4 + nB.g * 22.0));
    diffuseColor.rgb = mix(rock, lava * 0.55, hot);
    fxE = lava * hot * (1.5 + pool * 0.8) + vec3(1.0, 0.32, 0.03) * (1.0 - smoothstep(0.0, 0.16, nA.r)) * 0.35;
    fxE += vec3(1.0, 0.45, 0.06) * step(0.99, nA.b) * (0.6 + 0.4 * sin(uTime * 6.0 + nA.g * 30.0)) * 2.0;
    fxRough = 0.8; fxRK = 1.0;
  } else {
    // лёд и снег: сверху снег, по бокам лёд; на земле — ледяные катки
    float top = smoothstep(0.3, 0.72, vWN.y);
    vec3 ice = mix(vec3(0.5, 0.76, 0.98), vec3(0.84, 0.95, 1.0), nB.g) * (0.82 + lum * 0.3);
    ice = mix(ice, vec3(0.28, 0.56, 0.9), edge * 0.75);
    float rink = uGround * smoothstep(0.64, 0.72, nB.g);
    vec3 snow = vec3(0.95, 0.975, 1.0) * (0.88 + 0.12 * nA.g);
    snow = mix(snow, mix(vec3(0.62, 0.84, 1.0), vec3(0.85, 0.95, 1.0), nA.g), rink);
    diffuseColor.rgb = mix(ice, snow, top);
    float sp = step(0.985, nA.b) * (0.55 + 0.45 * sin(uTime * 3.0 + nA.g * 40.0));
    fxE = vec3(0.85, 0.95, 1.0) * sp * 1.6 + vec3(0.04, 0.09, 0.16) * (1.0 - top) + vec3(0.2, 0.45, 0.8) * edge * (1.0 - top) * 0.5;
    fxRough = mix(0.1, mix(0.7, 0.08, rink), top); fxRK = 1.0;
  }
}
if (uCrack > 0.001) {
  // земля трескается: трещины растут, в огонь — светятся лавой, в снег — голубым льдом
  vec3 nC = triS(uNoise, vWP, vWN, 0.06);
  float cr = (1.0 - smoothstep(0.0, 0.02 + 0.06 * uCrack, nC.r)) * step(nC.g, uCrack * 1.15);
  diffuseColor.rgb = mix(diffuseColor.rgb, uCrackCol * 0.25, cr);
  fxE += uCrackCol * cr * uCrackE * (0.8 + 0.2 * sin(uTime * 9.0));
}`;
const mats = new Set();
// opts: det — 'grass' | 'lawn' | 'cobble' | 'bricks' | 'planks' | 'bark' | 'fine' | null; s — сколько повторов на метр; k — сила узора; m — множитель; macro — крупные пятна; ground — земля (озёра лавы/катки)
export function fxify(mat, opts = {}) {
  const t = textures();
  const u = {
    uDet: { value: opts.det ? t[opts.det] : t.fine }, uNoise: { value: t.noise }, uTime,
    uDetS: { value: opts.s || 0.5 }, uDetK: { value: opts.det ? (opts.k ?? 1) : 0 }, uDetM: { value: opts.m ?? 1.2 }, uMacro: { value: opts.macro || 0 },
    uTheme: { value: opts.theme ?? current }, uCrack: opts.crack || { value: 0 }, uGround: { value: opts.ground ? 1 : 0 },
    uCrackCol: opts.crackCol || { value: new THREE.Color('#ff6a00') }, uCrackE: opts.crackE || { value: 2 },
  };
  mat.userData.fx = u; mat.userData.baseRough = mat.roughness;
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_HEAD)
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_HEAD)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + FRAG_MAIN)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, fxRough, fxRK);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += fxE;');
  };
  mat.customProgramCacheKey = () => 'eggworld1';
  mat.needsUpdate = true;
  mats.add(mat);
  return mat;
}
// заменить обычные материалы объекта на «умные» (свечение и стекло не трогаем)
export function dress(obj, opts = {}) {
  obj.traverse(o => {
    if (!o.isMesh) return;
    const arr = Array.isArray(o.material) ? o.material : [o.material];
    const out = arr.map(m => {
      if (!m || !m.isMeshStandardMaterial || m.userData.fx || m.transparent) return m;
      if (m.userData.fxClone) return m.userData.fxClone;
      const n = fxify(m.clone(), opts); m.userData.fxClone = n; return n;
    });
    o.material = Array.isArray(o.material) ? out : out[0];
  });
  obj.userData.theme = opts.theme ?? current;
  setObjTheme(obj, obj.userData.theme);
  return obj;
}
// тема одной постройки
export function setObjTheme(obj, th) {
  obj.userData.theme = th;
  obj.traverse(o => {
    if (!o.isMesh) return;
    for (const m of (Array.isArray(o.material) ? o.material : [o.material])) {
      if (m && m.userData.fx) m.userData.fx.uTheme.value = th;
      if (m && m.userData.tint) m.color.set(th === 1 ? '#ffa070' : th === 2 ? '#d6ecff' : '#ffffff'); // надписи на табличках
    }
  });
  if (obj.userData.deco) for (const k in obj.userData.deco) obj.userData.deco[k].visible = (+k === th);
}
let current = 0;
export function setDefaultTheme(th) { current = th; }
export const defaultTheme = () => current;

// ---------- языки пламени (огненная тема) и сосульки (снежная) по верхнему краю построек ----------
const flameMat = new THREE.ShaderMaterial({
  uniforms: { uTime, uNoise: { value: null } },
  vertexShader: `
    varying vec2 vUv; varying float vPh;
    void main() {
      vUv = uv; vPh = float(gl_InstanceID) * 1.731;
      vec4 c = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      float sc = length(instanceMatrix[0].xyz);
      vec3 camR = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
      vec3 up = vec3(0.0, 1.0, 0.0);
      vec3 p = c.xyz + camR * position.x * sc + up * (position.y + 0.5) * sc * 1.6;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    }`,
  fragmentShader: `
    uniform float uTime; uniform sampler2D uNoise; varying vec2 vUv; varying float vPh;
    void main() {
      vec2 uv = vUv; float t = uTime * 1.6 + vPh;
      float n = texture2D(uNoise, vec2(uv.x * 0.6 + vPh, uv.y * 0.5 - t * 0.35)).g;
      float n2 = texture2D(uNoise, vec2(uv.x * 1.3 - vPh, uv.y * 1.1 - t * 0.7)).b;
      float x = (uv.x - 0.5) * 2.0 + (n - 0.5) * 0.7 * uv.y;
      float w = (1.0 - uv.y) * (0.85 + 0.25 * n2);
      float sh = 1.0 - smoothstep(w * 0.55, w, abs(x));
      sh *= smoothstep(0.0, 0.12, uv.y) * (1.0 - smoothstep(0.65 + 0.3 * n, 1.0, uv.y));
      float core = 1.0 - smoothstep(0.0, w * 0.45, abs(x));
      vec3 col = mix(vec3(0.95, 0.16, 0.0), vec3(1.0, 0.62, 0.05), core);
      col = mix(col, vec3(1.0, 0.97, 0.75), core * (1.0 - uv.y) * 0.8);
      if (sh < 0.02) discard;
      gl_FragColor = vec4(col * (1.05 + 0.25 * core), sh * 0.95);
    }`,
  transparent: true, depthWrite: false, blending: THREE.NormalBlending, toneMapped: false, fog: false,
});
const flameGeo = new THREE.PlaneGeometry(1, 1);
const icicleGeo = (() => { const g = new THREE.ConeGeometry(0.11, 1, 6, 1); g.rotateX(Math.PI); g.translate(0, -0.5, 0); return g; })();
const icicleMat = new THREE.MeshStandardMaterial({ color: '#cfeeff', emissive: '#4aa8ff', emissiveIntensity: 0.35, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.88 });
// точки по верхнему краю постройки: прямоугольник по её габаритам (стены, ларьки, загоны)
export function edgePoints(obj, step = 2.5, pad = 0) {
  obj.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(obj.matrixWorld).invert();
  const box = new THREE.Box3();
  obj.traverse(o => { if (o.isMesh && !o.userData.noEdge && o.geometry && !o.isInstancedMesh) { o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); box.union(b); } });
  if (box.isEmpty()) return [];
  const pts = [], y = box.max.y, x0 = box.min.x - pad, x1 = box.max.x + pad, z0 = box.min.z - pad, z1 = box.max.z + pad;
  const side = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / step)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; pts.push(new THREE.Vector3(ax + (bx - ax) * t, y, az + (bz - az) * t)); } };
  side(x0, z0, x1, z0); side(x1, z0, x1, z1); side(x1, z1, x0, z1); side(x0, z1, x0, z0);
  return pts;
}
// украсить постройку: огонь и сосульки (видны только в своей теме)
export function decorate(obj, pts, { flame = 1, ice = 1 } = {}) {
  if (!pts.length) return;
  if (obj.userData.deco) for (const k in obj.userData.deco) { obj.remove(obj.userData.deco[k]); obj.userData.deco[k].dispose?.(); }
  flameMat.uniforms.uNoise.value = textures().noise;
  const R = rnd(pts.length * 7 + 3), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  const F = new THREE.InstancedMesh(flameGeo, flameMat, pts.length);
  pts.forEach((p, i) => { const k = flame * (0.8 + R() * 0.7); m.compose(p.clone().add(new THREE.Vector3(0, -0.05, 0)), q, s.set(k, k, k)); F.setMatrixAt(i, m); });
  F.frustumCulled = false; F.userData.noEdge = true; F.renderOrder = 5;
  const I = new THREE.InstancedMesh(icicleGeo, icicleMat, pts.length);
  pts.forEach((p, i) => { const L = ice * (0.35 + R() * 0.9); m.compose(p.clone().add(new THREE.Vector3((R() - 0.5) * 0.3, -0.02, (R() - 0.5) * 0.3)), q, s.set(1, L, 1)); I.setMatrixAt(i, m); });
  I.castShadow = false; I.userData.noEdge = true;
  obj.add(F, I);
  obj.userData.deco = { 1: F, 2: I };
  F.visible = obj.userData.theme === 1; I.visible = obj.userData.theme === 2;
}

// ---------- искры в воздухе (огонь) и снегопад (снег) ----------
function dotTex() { const [c, x] = canvas(64); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return tex(c, false, false); }
export function createAtmos(scene) {
  const N = 1400, A = { N };
  const mk = (map, color, size, blend) => {
    const g = new THREE.BufferGeometry(), p = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { p[i * 3] = (Math.random() - 0.5) * 80; p[i * 3 + 1] = Math.random() * 30; p[i * 3 + 2] = (Math.random() - 0.5) * 80; }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const m = new THREE.PointsMaterial({ map, color, size, transparent: true, depthWrite: false, blending: blend, opacity: 0, fog: false });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.visible = false; scene.add(pts);
    return pts;
  };
  A.embers = mk(dotTex(), '#ff8a2a', 0.32, THREE.AdditiveBlending);
  A.snow = makeSnowfall(scene);
  A.want = 0; A.k = { 1: 0, 2: 0 };
  // px — сколько пикселей экрана в 1 метре на расстоянии 1 м (для размера снежинок)
  A.update = (dt, center, px) => {
    { // снег — много снежинок, двигаются прямо в видеокарте
      const P = A.snow, target = A.want === 2 ? 1 : 0; A.k[2] += (target - A.k[2]) * Math.min(1, dt * 1.2);
      P.visible = A.k[2] > 0.01; const u = P.material.uniforms; u.uO.value = A.k[2] * 0.95; u.uC.value.copy(center); if (px) u.uPx.value = px;
    }
    for (const [th, P] of [[1, A.embers]]) {
      const target = A.want === th ? 1 : 0; A.k[th] += (target - A.k[th]) * Math.min(1, dt * 1.2);
      P.visible = A.k[th] > 0.01; P.material.opacity = A.k[th] * (th === 1 ? 0.95 : 0.9);
      if (!P.visible) continue;
      P.position.set(Math.round(center.x), 0, Math.round(center.z));
      const a = P.geometry.attributes.position.array, t = uTime.value;
      for (let i = 0; i < N; i++) {
        const j = i * 3;
        if (th === 1) { a[j + 1] += dt * (1.5 + (i % 7) * 0.35); a[j] += Math.sin(t * 1.3 + i) * dt * 0.8; a[j + 2] += Math.cos(t * 1.1 + i * 0.7) * dt * 0.8; if (a[j + 1] > 26) a[j + 1] = 0; }
        else { a[j + 1] -= dt * (1.6 + (i % 5) * 0.3); a[j] += Math.sin(t * 0.8 + i) * dt * 0.9; a[j + 2] += Math.cos(t * 0.7 + i * 1.3) * dt * 0.6; if (a[j + 1] < 0) a[j + 1] = 28; }
        if (a[j] > 40) a[j] -= 80; else if (a[j] < -40) a[j] += 80; if (a[j + 2] > 40) a[j + 2] -= 80; else if (a[j + 2] < -40) a[j + 2] += 80;
      }
      P.geometry.attributes.position.needsUpdate = true;
    }
  };
  return A;
}
export function tickFx(dt) { uTime.value += dt; }

// ---------- снегопад: 16 000 снежинок вокруг игрока (заметные, медленно кружатся) ----------
const SNOW_N = 16000, SB = 90, SH = 26;
function bigFlakeTex() {
  const [c, x] = canvas(64);
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 30); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,0.9)'); g.addColorStop(0.55, 'rgba(235,246,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  x.strokeStyle = '#ffffff'; x.lineCap = 'round'; x.translate(32, 32);
  for (let k = 0; k < 6; k++) { x.rotate(Math.PI / 3); x.lineWidth = 5; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, 27); x.stroke(); x.lineWidth = 3.5; x.beginPath(); x.moveTo(0, 15); x.lineTo(8, 22); x.moveTo(0, 15); x.lineTo(-8, 22); x.stroke(); }
  return tex(c, false, false);
}
function makeSnowfall(scene) {
  const g = new THREE.BufferGeometry(), p = new Float32Array(SNOW_N * 3), r = new Float32Array(SNOW_N * 3);
  for (let i = 0; i < SNOW_N; i++) {
    p[i * 3] = (Math.random() - 0.5) * SB; p[i * 3 + 1] = Math.random() * SH; p[i * 3 + 2] = (Math.random() - 0.5) * SB;
    r[i * 3] = 1.0 + Math.random() * 1.4; r[i * 3 + 1] = Math.random() * 6.2832; r[i * 3 + 2] = 0.13 + Math.pow(Math.random(), 2) * 0.24;
  }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aR', new THREE.BufferAttribute(r, 3));
  const f = v => v.toFixed(1);
  const m = new THREE.ShaderMaterial({
    uniforms: { uTime, uC: { value: new THREE.Vector3() }, uO: { value: 0 }, uPx: { value: 500 }, uMap: { value: bigFlakeTex() } },
    vertexShader: `
      attribute vec3 aR; uniform float uTime, uPx; uniform vec3 uC; varying float vRot, vA;
      void main() {
        float t = uTime; vec3 p = position;
        p.y = mod(p.y - t * aR.x, ${f(SH)});
        p.x += sin(t * 0.7 + aR.y) * 0.9 + t * 0.35;
        p.z += cos(t * 0.6 + aR.y * 1.3) * 0.7;
        p.x = uC.x + mod(p.x - uC.x + ${f(SB / 2)}, ${f(SB)}) - ${f(SB / 2)};
        p.z = uC.z + mod(p.z - uC.z + ${f(SB / 2)}, ${f(SB)}) - ${f(SB / 2)};
        vec4 mv = viewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(aR.z * uPx / max(0.5, -mv.z), 1.5, 56.0);
        vRot = aR.y + t * (aR.x - 1.6) * 0.8;
        vA = smoothstep(0.0, 0.25, p.y) * (1.0 - smoothstep(${f(SH - 3)}, ${f(SH)}, p.y));
      }`,
    fragmentShader: `
      uniform sampler2D uMap; uniform float uO; varying float vRot, vA;
      void main() {
        vec2 c = gl_PointCoord - 0.5; float s = sin(vRot), co = cos(vRot);
        c = vec2(co * c.x - s * c.y, s * c.x + co * c.y) + 0.5;
        float a = texture2D(uMap, c).a * uO * vA;
        if (a < 0.03) discard;
        gl_FragColor = vec4(1.0, 1.0, 1.0, a);
      }`,
    transparent: true, depthWrite: false, fog: false,
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.visible = false; pts.renderOrder = 4; scene.add(pts);
  return pts;
}
