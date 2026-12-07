// Снег на снежном вайп-сервере: каждая снежинка добавляет крошечную капельку, поэтому снег копится весь час.
// Сначала тонкий слой по всей зоне, потом на свободных местах и у стен растут сугробы (не маленькие, но и не горы).
// Высота зависит только от времени вайпа, поэтому у всех игроков на сервере сугробы одинаковые.
// После 18:30 снег тает и к закрытию сервера (18:40) исчезает.
import * as THREE from 'three';
import { ZONE, PLOT_POS, ARC } from './world.js?v=1.10.0';

const STEP = 0.8;            // шаг сетки снега, м
const LAYER = 0.1;           // тонкий слой к концу вайпа, м
const MOUNDS = 46;           // сколько сугробов
function hash(x, z) { let h = Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export function createSnowCover(scene) {
  const X = ZONE.x - 0.6, Z = ZONE.z - 0.6; // внутренняя сторона стен
  // где сугробам не место: дорожки, участки с загонами, таблицы рекордов и колесо, полоса у стен (там свои сугробы)
  const busy = (x, z, m) => {
    if (Math.abs(z) < 5 + m) return true;
    if (Math.abs(x) < 4 + m && z > 0) return true;
    if (Math.hypot(x - ARC.x, z - ARC.z) < ARC.r + 3 + m) return true;
    for (const q of PLOT_POS) if (Math.abs(x - (q.x - 0.5)) < 15 + m && Math.abs(z - q.z) < 10 + m) return true;
    if (Math.abs(x) > X - 2 - m || Math.abs(z) > Z - 2 - m) return true;
    return false;
  };
  const R = mulberry(2026), mounds = [];
  for (let k = 0; k < 6000 && mounds.length < MOUNDS; k++) {
    const r = 2.2 + R() * 3.0, x = (R() * 2 - 1) * X, z = (R() * 2 - 1) * Z;
    if (busy(x, z, r * 0.75)) continue;
    if (mounds.some(m => Math.hypot(m.x - x, m.z - z) < (m.r + r) * 0.7)) continue;
    mounds.push({ x, z, r, h: 0.55 + R() * 0.6, sx: 1 + R() * 0.6, a: R() * Math.PI });
  }
  // сугробы у стен: ветер наметает снег к стенам
  const wallDrift = (x, z) => {
    const dx = X - Math.abs(x), dz = Z - Math.abs(z), d = Math.min(dx, dz);
    if (d > 7) return 0;
    const alongX = dz < dx, t = alongX ? x : z, seed = alongX ? (z > 0 ? 17 : 41) : (x > 0 ? 73 : 97);
    let h = 0.95 * (0.45 + 0.9 * vnoise(t * 0.16 + seed, seed * 0.5)) * Math.exp(-d / 2.3);
    if (z > 0 && alongX && Math.abs(x) < 8) h *= 0.35; // у ворот меньше
    return h;
  };
  const moundAt = (x, z) => {
    let h = wallDrift(x, z);
    for (const m of mounds) {
      const dx = x - m.x, dz = z - m.z; if (Math.abs(dx) > m.r * m.sx + 0.5 || Math.abs(dz) > m.r * m.sx + 0.5) continue;
      const c = Math.cos(m.a), s = Math.sin(m.a), u = (dx * c + dz * s) / m.sx, v = -dx * s + dz * c, q = (u * u + v * v) / (m.r * m.r);
      if (q < 1) h += m.h * (1 - q) * (1 - q) * (0.85 + 0.3 * vnoise(x * 0.9 + m.x, z * 0.9));
    }
    return h;
  };
  const layerAt = (x, z) => LAYER * (0.7 + 0.6 * vnoise(x * 0.3 + 11, z * 0.3 + 5)) + 0.025 * vnoise(x * 1.4, z * 1.4);
  // на чём лежит снег: дорожки и площадки чуть выше земли
  const surf = (x, z) => {
    if (Math.abs(z) < 5 && Math.abs(x) < ZONE.x - 2) return 0.041;
    if (Math.abs(x) < 4 && z > 5) return 0.042;
    for (const q of PLOT_POS) if (Math.abs(x - (q.x - 0.5)) < 15 && Math.abs(z - q.z) < 10) return 0.031;
    return 0;
  };

  // сетка
  const nx = Math.round(2 * X / STEP) + 1, nz = Math.round(2 * Z / STEP) + 1, sx = 2 * X / (nx - 1), sz = 2 * Z / (nz - 1);
  const n = nx * nz, L = new Float32Array(n), M = new Float32Array(n);
  const pos = new Float32Array(n * 3), aS = new Float32Array(n * 2), aG = new Float32Array(n * 4);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, x = -X + i * sx, z = -Z + j * sz;
    L[k] = layerAt(x, z); M[k] = moundAt(x, z);
    pos[k * 3] = x; pos[k * 3 + 1] = surf(x, z) - 0.014; pos[k * 3 + 2] = z;
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, i0 = Math.max(0, i - 1), i1 = Math.min(nx - 1, i + 1), j0 = Math.max(0, j - 1), j1 = Math.min(nz - 1, j + 1);
    const dxs = (i1 - i0) * sx, dzs = (j1 - j0) * sz;
    aS[k * 2] = L[k]; aS[k * 2 + 1] = M[k];
    aG[k * 4] = (L[j * nx + i1] - L[j * nx + i0]) / dxs; aG[k * 4 + 1] = (L[j1 * nx + i] - L[j0 * nx + i]) / dzs;
    aG[k * 4 + 2] = (M[j * nx + i1] - M[j * nx + i0]) / dxs; aG[k * 4 + 3] = (M[j1 * nx + i] - M[j0 * nx + i]) / dzs;
  }
  const idx = new Uint32Array((nx - 1) * (nz - 1) * 6); let t = 0;
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; idx[t++] = a; idx[t++] = c; idx[t++] = b; idx[t++] = b; idx[t++] = c; idx[t++] = d; }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3).fill(0), 3));
  geo.setAttribute('aS', new THREE.BufferAttribute(aS, 2));
  geo.setAttribute('aG', new THREE.BufferAttribute(aG, 4));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.6, 0), Math.hypot(X, Z) + 2);

  // слой растёт быстро (видно уже через пару минут), сугробы — ровно за час
  const U = { uL: { value: 0 }, uK: { value: 0 } };
  const mat = new THREE.MeshStandardMaterial({ color: '#f5faff', roughness: 0.86, metalness: 0 });
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'attribute vec2 aS; attribute vec4 aG; uniform float uL, uK; varying vec2 vSW; varying vec3 vWN; varying float vSH;\n' + sh.vertexShader
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(vec3(-(aG.x * uL + aG.z * uK), 1.0, -(aG.y * uL + aG.w * uK)));\n#ifdef USE_TANGENT\nvec3 objectTangent = vec3(tangent.xyz);\n#endif')
      .replace('#include <begin_vertex>', 'vec3 transformed = vec3(position); vSH = aS.x * uL + aS.y * uK; transformed.y += vSH; vSW = (modelMatrix * vec4(transformed, 1.0)).xz; vWN = normalize(mat3(modelMatrix) * objectNormal);');
    // зернистость и искорки на снегу
    // склоны от солнца — голубоватые, вершины сугробов — белые: так сугробы хорошо видно на белой земле
    sh.fragmentShader = 'varying vec2 vSW; varying vec3 vWN; varying float vSH;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float gh = fract(sin(dot(floor(vSW * 16.0), vec2(12.9898, 78.233))) * 43758.5453);
      float lit = dot(normalize(vWN), normalize(vec3(0.45, 0.75, 0.55)));
      vec3 cold = vec3(0.62, 0.76, 0.95);
      diffuseColor.rgb *= mix(cold, vec3(1.0), smoothstep(0.25, 0.72, lit));
      diffuseColor.rgb *= mix(vec3(0.86, 0.92, 1.0), vec3(1.0), smoothstep(0.08, 0.45, vSH));
      diffuseColor.rgb *= 0.93 + 0.07 * gh;
      totalEmissiveRadiance += vec3(0.85, 0.93, 1.0) * step(0.988, gh) * 0.7;`);
  };
  mat.customProgramCacheKey = () => 'snowcover1';
  const mesh = new THREE.Mesh(geo, mat);
  // сугробы отбрасывают тень (для тени тоже поднимаем снег)
  const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  dm.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.vertexShader = 'attribute vec2 aS; uniform float uL, uK;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = vec3(position); transformed.y += aS.x * uL + aS.y * uK;'); };
  dm.customProgramCacheKey = () => 'snowdepth1';
  mesh.customDepthMaterial = dm;
  mesh.receiveShadow = true; mesh.castShadow = true; mesh.visible = false; scene.add(mesh);

  const C = { mesh, k: 0, mounds };
  // k: 0 — снега нет, 1 — конец вайпа (самые большие сугробы)
  C.set = k => {
    k = Math.max(0, Math.min(1, k || 0)); if (Math.abs(k - C.k) < 1e-6 && mesh.visible === k > 0.002) return;
    C.k = k; U.uK.value = k; U.uL.value = Math.sqrt(k); mesh.visible = k > 0.002;
  };
  // высота снега в точке (чтобы ходить по сугробам)
  C.heightAt = (x, z) => {
    if (!mesh.visible) return 0;
    const fx = Math.max(0, Math.min(nx - 1.001, (x + X) / sx)), fz = Math.max(0, Math.min(nz - 1.001, (z + Z) / sz));
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * nx + i;
    const bl = (A) => (A[k] * (1 - u) + A[k + 1] * u) * (1 - v) + (A[k + nx] * (1 - u) + A[k + nx + 1] * u) * v;
    return bl(L) * U.uL.value + bl(M) * U.uK.value;
  };
  return C;
}
