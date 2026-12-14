// Яйцеброс — 3D-модели из простых фигур: питомцы, яйцо, заборы, дорожки, герой, ларёк.
import * as THREE from 'three';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { SPECIES, BIOMES, FENCES, TREADMILLS, RARITY, AURAS } from './data.js?v=1.15.0';
import { spiritParts } from './spirits.js?v=1.15.0';

const PI = Math.PI;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
export const RB = ['#ff4a4a', '#ff9a1f', '#ffe14d', '#2ecc71', '#2b8cff', '#7a4dff', '#ff4dff'];

// ---------- сборщик фигур ----------
// role: 'main'/'second'/'accent'/... — цвет из палитры; '#rrggbb' — свой цвет;
// 'g:#rrggbb' — светится; 'q:#rrggbb' — стекло (прозрачное).
export class Parts {
  constructor() { this.items = []; this.n = 0; }
  put(g, role, p, rot, sc) {
    _e.set(rot ? rot[0] : 0, rot ? rot[1] : 0, rot ? rot[2] : 0);
    _q.setFromEuler(_e);
    _m.compose(_v.set(p[0], p[1], p[2]), _q, sc ? _s.set(sc[0], sc[1], sc[2]) : _s.set(1, 1, 1));
    g.applyMatrix4(_m);
    this.items.push({ g, role, n: this.n++ });
    return this;
  }
  sph(role, p, r, rot, seg = 12) { const rr = Array.isArray(r) ? r : [r, r, r]; return this.put(new THREE.SphereGeometry(1, seg, Math.max(6, Math.round(seg * 0.7))), role, p, rot, rr); }
  box(role, p, s, rot) { return this.put(new THREE.BoxGeometry(s[0], s[1], s[2]), role, p, rot); }
  cyl(role, p, rt, rb, h, rot, seg = 10, sc) { return this.put(new THREE.CylinderGeometry(rt, rb, h, seg), role, p, rot, sc); }
  cone(role, p, r, h, rot, seg = 8, sc) { return this.put(new THREE.CylinderGeometry(0, r, h, seg), role, p, rot, sc); }
  tor(role, p, R, t, rot, arc = PI * 2, seg = 20, sc) { return this.put(new THREE.TorusGeometry(R, t, 6, seg, arc), role, p, rot, sc); }
  // палка от точки a до точки b (r1 — толщина у a, r2 — у b)
  seg(role, a, b, r1, r2 = r1, sides = 8) {
    const d = _v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const len = d.length() || 0.001;
    const g = new THREE.CylinderGeometry(r2, r1, len, sides);
    _q.setFromUnitVectors(UP, d.normalize());
    _m.compose(_s.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), _q, new THREE.Vector3(1, 1, 1));
    g.applyMatrix4(_m);
    this.items.push({ g, role, n: this.n++ });
    return this;
  }
  // кристалл: два конуса основаниями друг к другу
  gem(role, p, r, h, rot, sides = 6) {
    const g1 = new THREE.CylinderGeometry(0, r, h * 0.6, sides); g1.translate(0, h * 0.3, 0);
    const g2 = new THREE.CylinderGeometry(r, 0, h * 0.4, sides); g2.translate(0, -h * 0.2, 0);
    this.put(g1, role, p, rot); return this.put(g2, role, p, rot);
  }
  star(role, p, r, rot, th = 0.04) {
    const sh = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = PI / 2 + i * PI / 5, rr = i % 2 ? r * 0.45 : r; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; i ? sh.lineTo(x, y) : sh.moveTo(x, y); }
    const f = new THREE.ShapeGeometry(sh); f.translate(0, 0, th / 2);
    const b = new THREE.ShapeGeometry(sh); b.rotateY(PI); b.translate(0, 0, -th / 2);
    this.put(f, role, p, rot); return this.put(b, role, p, rot);
  }
  // собрать в одну геометрию: группа 0 — обычное, 1 — светится, 2 — стекло
  build(colorOf) {
    const groups = [[], [], []], c = new THREE.Color();
    for (const it of this.items) {
      let role = it.role, k = 0;
      if (role.startsWith('g:')) { k = 1; role = role.slice(2); } else if (role.startsWith('q:')) { k = 2; role = role.slice(2); }
      const col = role[0] === '#' ? c.set(role) : colorOf(role, it.n, c);
      const g = it.g, cnt = g.attributes.position.count, arr = new Float32Array(cnt * 3);
      for (let i = 0; i < cnt; i++) { arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; }
      g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
      groups[k].push(g);
    }
    const present = [];
    groups.forEach((l, i) => { if (l.length) present.push({ g: mergeGeometries(l, false), i }); });
    const geo = mergeGeometries(present.map(x => x.g), true);
    geo.groups.forEach((gr, j) => { gr.materialIndex = present[j].i; });
    present.forEach(x => x.g.dispose());
    this.items.forEach(it => it.g.dispose());
    return geo;
  }
}

const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);

// точка на передней поверхности лица (x, y — доли радиуса), out — насколько выдвинуть вперёд
function onFace(F, x, y, out = 0) {
  const k = 1 - x * x - y * y; const z = Math.sqrt(Math.max(0.04, k));
  return [F.c[0] + x * F.rx, F.c[1] + y * F.ry, F.c[2] + (z + out) * F.rz];
}
// точка на поверхности тела-эллипсоида по углам
function onBody(c, r, az, el, k = 0.97) {
  return [c[0] + r[0] * Math.cos(el) * Math.sin(az) * k, c[1] + r[1] * Math.sin(el) * k, c[2] + r[2] * Math.cos(el) * Math.cos(az) * k];
}

// ---------- питомцы ----------
function petParts(key, b) {
  if (key === 'admin') return adminParts();
  const S = SPECIES[key], P = new Parts(), ex = new Set(S.ex || []);
  // волшебные существа собираются в spirits.js; глазки и корону рисуем здесь
  if (S.mode === 'spirit') {
    const A = spiritParts(P, S, { eye: cuteEye, crown });
    accessory(P, BIOMES[b].acc, A.F, A.top, A);
    return P;
  }
  const [bx, by, bz] = S.body;
  let y0, F, top, T, W, back;
  const limb = ex.has('darklimbs') ? 'second' : 'main';
  const mode = S.mode;
  if (mode === 'quad') {
    const legH = S.low ? 0.07 : S.long ? 0.3 : 0.16;
    y0 = legH + by * 0.78;
    P.sph('main', [0, y0, 0], [bx, by, bz]);
    if (ex.has('belly')) P.sph('second', [0, y0 - by * 0.22, bz * 0.06], [bx * 0.86, by * 0.78, bz * 0.88]);
    const lr = Math.min(bx, bz) * 0.27, lx = S.low ? bx * 0.9 : bx * 0.55, lz = bz * 0.55;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      P.cyl(limb, [sx * lx, (legH + by * 0.4) / 2, sz * lz], lr, lr * 1.05, legH + by * 0.4);
      P.sph('second', [sx * lx, 0.045, sz * lz + 0.02], [lr * 1.2, 0.055, lr * 1.35]);
    }
    const hr = S.head * 1.12;
    let hc;
    if (ex.has('neck')) {
      const nl = key === 'giraffe' ? 0.7 : 0.3;
      hc = [0, y0 + by * 0.5 + nl + hr * 0.4, bz * 0.82 + hr * 0.2];
      P.seg('main', [0, y0 + by * 0.35, bz * 0.6], [0, hc[1] - hr * 0.3, hc[2] - hr * 0.25], bx * 0.55, hr * 0.5);
      if (ex.has('mane2')) for (let i = 0; i < 6; i++) {
        const t = i / 5, p = [0, y0 + by * 0.7 + (hc[1] + hr * 0.6 - y0 - by * 0.7) * t, bz * 0.35 + (hc[2] - hr * 0.5 - bz * 0.35) * t];
        P.sph(key === 'unicorn' ? RB[i % RB.length] : 'second', p, [0.07, 0.11, 0.09]);
      }
    } else if (S.low) hc = [0, y0 + hr * 0.25, bz * 0.85 + hr * 0.55];
    else hc = [0, y0 + by * 0.5 + hr * 0.42, bz * 0.72 + hr * 0.38];
    P.sph('main', hc, [hr, hr * 0.94, hr * 0.96]);
    F = { c: hc, rx: hr, ry: hr * 0.94, rz: hr * 0.96 };
    T = [0, y0 + by * 0.25, -bz * 0.92];
    W = [bx * 0.6, y0 + by * 0.65, -bz * 0.05];
    back = [0, y0 + by * 0.95, -bz * 0.15];
  } else if (mode === 'up') {
    y0 = by + 0.07;
    for (const sx of [-1, 1]) P.sph(limb, [sx * bx * 0.45, 0.055, 0.06], [bx * 0.3, 0.065, bx * 0.42]);
    P.sph('main', [0, y0, 0], [bx, by, bz]);
    if (ex.has('belly')) P.sph('second', [0, y0 - by * 0.1, bz * 0.2], [bx * 0.78, by * 0.82, bz * 0.85]);
    if (S.head) {
      const hr = S.head * 1.15, hc = [0, y0 + by * 0.78 + hr * 0.72, 0.02];
      P.sph('main', hc, [hr, hr * 0.94, hr * 0.96]);
      F = { c: hc, rx: hr, ry: hr * 0.94, rz: hr * 0.96 };
    } else F = { c: [0, y0 + by * 0.32, 0], rx: bx, ry: by * 0.72, rz: bz };
    if (ex.has('flippers')) for (const sx of [-1, 1]) P.sph(key === 'penguin' ? 'main' : 'accent', [sx * bx * 0.95, y0 - by * 0.05, -0.02], [0.05, by * 0.62, bz * 0.55], [0, 0, sx * 0.25]);
    else for (const sx of [-1, 1]) P.sph(limb, [sx * bx * 0.97, y0 + by * 0.05, 0.06], [0.075, by * 0.45, 0.075], [0, 0, sx * 0.4]);
    T = [0, y0 - by * 0.45, -bz * 0.88];
    W = [bx * 0.75, y0 + by * 0.35, -bz * 0.3];
    back = [0, y0 + by * 0.3, -bz * 0.9];
  } else if (mode === 'blob' || mode === 'slime') {
    const hover = S.hover ? 0.34 : 0;
    y0 = by * 0.95 + hover;
    P.sph('main', [0, y0, 0], [bx, by, bz], null, 14);
    if (mode === 'slime') P.sph('main', [0, y0 + by * 0.82, -0.02], [bx * 0.32, by * 0.42, bz * 0.32]);
    if (ex.has('belly')) P.sph('second', [0, y0 - by * 0.18, bz * 0.22], [bx * 0.74, by * 0.7, bz * 0.82]);
    if (ex.has('cheeks')) for (const sx of [-1, 1]) P.sph('second', [sx * bx * 0.62, y0 - by * 0.1, bz * 0.5], [bx * 0.34, by * 0.32, bz * 0.34]);
    if (!hover && mode !== 'slime') for (const sx of [-1, 1]) P.sph(key === 'chick' || key === 'duck' ? 'accent' : 'second', [sx * bx * 0.42, 0.045, bz * 0.35], [bx * 0.24, 0.05, bx * 0.3]);
    if (ex.has('flippers')) for (const sx of [-1, 1]) P.sph(key === 'duck' ? 'main' : 'second', [sx * bx * 0.97, y0 - by * 0.05, -0.04], [0.05, by * 0.45, bz * 0.45], [0, 0, sx * 0.4]);
    F = { c: [0, y0 + by * 0.14, 0], rx: bx, ry: by * 0.8, rz: bz };
    T = [0, y0 - by * 0.25, -bz * 0.95];
    W = [bx * 0.7, y0 + by * 0.3, -bz * 0.35];
    back = [0, y0 + by * 0.5, -bz * 0.7];
  } else if (mode === 'fish') {
    y0 = 0.52;
    P.sph('main', [0, y0, 0], [bx, by, bz], null, 14);
    if (ex.has('belly')) P.sph('second', [0, y0 - by * 0.25, bz * 0.05], [bx * 0.86, by * 0.72, bz * 0.92]);
    if (ex.has('stripes')) for (const z of [-0.35, 0.05]) P.sph('second', [0, y0, z * bz], [bx * 1.03, by * 1.03, 0.04]);
    if (S.tail === 'fish') for (const s of [-1, 1]) P.sph('accent', [0, y0 + s * 0.1, -bz - 0.1], [0.035, 0.17, 0.12], [s * 0.65, 0, 0]);
    else for (const s of [-1, 1]) P.sph('main', [s * 0.17, y0 + 0.05, -bz - 0.08], [0.2, 0.035, 0.12], [0, s * 0.45, 0]);
    if (ex.has('fins')) for (const sx of [-1, 1]) P.sph('accent', [sx * bx * 0.95, y0 - by * 0.3, bz * 0.1], [0.03, 0.08, 0.15], [0.4, 0, sx * 0.7]);
    if (ex.has('dorsal')) P.cone('main', [0, y0 + by + 0.08, -bz * 0.1], 0.15, 0.3, [-0.45, 0, 0], 8, [0.3, 1, 1]);
    F = { c: [0, y0 + by * 0.12, bz * 0.2], rx: bx * 0.95, ry: by * 0.75, rz: bz * 0.82 };
    T = [0, y0, -bz]; W = [bx, y0, 0]; back = [0, y0 + by * 0.8, -bz * 0.2];
  } else if (mode === 'octo') {
    y0 = 0.62;
    P.sph('main', [0, y0, 0], [bx, by, bz], null, 14);
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * PI * 2 + PI / 8;
      for (let j = 0; j < 4; j++) {
        const rad = bx * 0.55 + j * 0.11, y = y0 - by * 0.62 - j * 0.09 + (j === 3 ? 0.05 : 0);
        P.sph(j === 3 ? 'second' : 'main', [Math.sin(a) * rad, Math.max(0.05, y), Math.cos(a) * rad], 0.09 - j * 0.014);
      }
    }
    F = { c: [0, y0 - by * 0.05, 0], rx: bx, ry: by * 0.8, rz: bz };
    T = [0, y0, -bz]; W = [bx, y0, 0]; back = [0, y0 + by * 0.6, -bz * 0.5];
  } else if (mode === 'crab') {
    y0 = 0.3;
    P.sph('main', [0, y0, 0], [bx, by, bz]);
    for (const sx of [-1, 1]) {
      for (let k = 0; k < 3; k++) { const z = (k - 1) * 0.13; P.seg('main', [sx * bx * 0.75, y0 - 0.03, z], [sx * (bx + 0.22), 0.02, z * 1.3], 0.03, 0.022); }
      P.seg('main', [sx * bx * 0.7, y0, bz * 0.5], [sx * bx * 0.95, y0 + 0.12, bz + 0.12], 0.04, 0.035);
      P.sph('main', [sx * bx * 0.95, y0 + 0.15, bz + 0.2], [0.12, 0.09, 0.15]);
      P.sph('second', [sx * bx * 0.98, y0 + 0.12, bz + 0.33], [0.07, 0.05, 0.08]);
      P.cyl('main', [sx * 0.1, y0 + by + 0.07, bz * 0.55], 0.025, 0.03, 0.18);
      P.sph('white', [sx * 0.1, y0 + by + 0.2, bz * 0.55], 0.065);
      P.sph('eye', [sx * 0.1, y0 + by + 0.21, bz * 0.55 + 0.04], 0.04);
      P.sph('white', [sx * 0.1 + 0.015, y0 + by + 0.235, bz * 0.55 + 0.075], 0.013);
      blinkTag(P, P.items.length - 3, y0 + by + 0.2);
    }
    F = { c: [0, y0, 0], rx: bx, ry: by, rz: bz, noEyes: 1 };
    T = [0, y0, -bz]; W = [bx * 0.7, y0 + by * 0.5, -bz * 0.3]; back = [0, y0 + by * 0.9, -bz * 0.3];
  } else if (mode === 'bug') {
    y0 = by * 0.9;
    P.sph('main', [0, y0, -0.03], [bx, by, bz]);
    const dots = [[0.6, 0.7], [-0.6, 0.7], [0.9, 0.35], [-0.9, 0.35], [2.4, 0.5], [-2.4, 0.5], [3.14, 0.9]];
    for (const [az, el] of dots) P.sph('dark', onBody([0, y0, -0.03], [bx, by, bz], az + PI, el, 0.95), 0.06);
    const hr = 0.17, hc = [0, y0 * 0.85, bz * 0.92];
    P.sph('second', hc, [hr, hr * 0.85, hr * 0.8]);
    for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) P.seg('dark', [sx * bx * 0.6, 0.1, (k - 1) * 0.14], [sx * (bx + 0.1), 0.01, (k - 1) * 0.18], 0.02, 0.016);
    F = { c: hc, rx: hr, ry: hr * 0.85, rz: hr * 0.8 };
    T = [0, y0, -bz]; W = [bx * 0.6, y0 + by * 0.6, -bz * 0.2]; back = [0, y0 + by * 0.95, -bz * 0.1];
  } else if (mode === 'snail') {
    y0 = by * 0.8;
    P.sph('main', [0, y0, 0.05], [bx, by, bz]);
    const hc = [0, 0.3, bz * 0.82];
    P.sph('main', hc, [0.15, 0.17, 0.15]);
    P.tor('second', [0, 0.43, -0.1], 0.16, 0.11, [0, PI / 2, 0], PI * 2, 20);
    for (const sx of [-1, 1]) P.sph('accent', [sx * 0.07, 0.43, -0.1], [0.06, 0.1, 0.1]);
    for (const sx of [-1, 1]) {
      P.seg('main', [sx * 0.05, 0.42, hc[2]], [sx * 0.1, 0.62, hc[2] + 0.05], 0.03, 0.025);
      P.sph('white', [sx * 0.1, 0.66, hc[2] + 0.05], 0.055);
      P.sph('eye', [sx * 0.1, 0.665, hc[2] + 0.09], 0.032);
      P.sph('white', [sx * 0.1 + 0.012, 0.68, hc[2] + 0.115], 0.01, null, 6);
      blinkTag(P, P.items.length - 3, 0.66);
    }
    F = { c: hc, rx: 0.15, ry: 0.17, rz: 0.15, noEyes: 1 };
    T = [0, y0, -bz]; W = [0.12, 0.5, -0.1]; back = [0, 0.7, -0.1];
  }
  top = [F.c[0], F.c[1] + F.ry * 0.9, F.c[2] - F.rz * 0.05];
  if (mode === 'snail') top = [0, 0.7, -0.1];
  if (mode === 'crab') top = [0, y0 + by * 0.9, -0.05];

  face(P, F, S, ex, b);
  ears(P, F, S);
  tail(P, S, T, ex, mode);
  extras(P, S, ex, { y0, F, T, W, back, bx, by, bz, key });
  accessory(P, BIOMES[b].acc, F, top, { y0, bx, by, bz, back, W });
  return P;
}

function eyeSize(F, ex) { return Math.min(F.rx, F.ry) * (ex.has('bigeyes') ? 0.31 : 0.245); }

// пометить последние фигуры как глазки: шейдер иногда «моргает» ими к центру cy
function blinkTag(P, from, cy) { for (let k = from; k < P.items.length; k++) P.items[k].bk = cy; }
// милый глазик: белок, большой зрачок и два блика (большой сверху, маленький снизу)
function cuteEye(P, p, er, sx, pupil = 'eye') {
  const i0 = P.items.length;
  P.sph('white', p, [er, er * 1.1, er * 0.75]);
  P.sph(pupil, [p[0], p[1] - er * 0.05, p[2] + er * 0.4], [er * 0.76, er * 0.84, er * 0.5]);
  P.sph('white', [p[0] + sx * er * 0.26, p[1] + er * 0.33, p[2] + er * 0.84], er * 0.28, null, 10);
  P.sph('white', [p[0] - sx * er * 0.24, p[1] - er * 0.3, p[2] + er * 0.82], er * 0.12, null, 8);
  blinkTag(P, i0, p[1]);
}

// ротик «ω» под носиком
function mouthW(P, p, w) { for (const sx of [-1, 1]) P.tor('dark', [p[0] + sx * w, p[1], p[2]], w, w * 0.2, [0, 0, PI], PI, 10); }

function face(P, F, S, ex, b) {
  if (F.noEyes) return;
  const er = eyeSize(F, ex);
  const pupil = BIOMES[b] && BIOMES[b].acc === 'darkhorns' ? 'g:#ff2b4a' : 'eye';
  if (ex.has('topeyes')) {
    for (const sx of [-1, 1]) {
      const p = [F.c[0] + sx * F.rx * 0.45, F.c[1] + F.ry * 0.75, F.c[2] + F.rz * 0.35];
      P.sph('main', p, er * 1.5);
      const i0 = P.items.length;
      P.sph('white', [p[0], p[1] + er * 0.3, p[2] + er * 0.8], er);
      P.sph(pupil, [p[0], p[1] + er * 0.3, p[2] + er * 1.32], er * 0.66);
      P.sph('white', [p[0] + sx * er * 0.25, p[1] + er * 0.6, p[2] + er * 1.75], er * 0.24, null, 10);
      P.sph('white', [p[0] - sx * er * 0.2, p[1] + er * 0.05, p[2] + er * 1.8], er * 0.1, null, 8);
      blinkTag(P, i0, p[1] + er * 0.3);
    }
  } else {
    for (const sx of [-1, 1]) {
      if (ex.has('patches')) P.sph('second', onFace(F, sx * 0.36, 0.06, -0.04), [er * 1.45, er * 1.75, er * 0.9], [0, 0, sx * 0.5]);
      cuteEye(P, onFace(F, sx * 0.36, 0.1, -0.06), er, sx, pupil);
    }
  }
  if (ex.has('mask')) P.sph('accent', onFace(F, 0, 0.1, -0.12), [F.rx * 0.88, F.ry * 0.3, F.rz * 0.3]);
  // щёчки — мягкий румянец
  if (!['fish', 'octo'].includes(S.mode)) for (const sx of [-1, 1]) P.sph('#ff9cbc', onFace(F, sx * 0.58, -0.2, -0.05), [er * 0.82, er * 0.46, er * 0.3], null, 10);
  snout(P, F, S, ex);
}

function snout(P, F, S, ex) {
  const { rx, ry, rz } = F;
  const s = S.snout;
  const front = onFace(F, 0, -0.22, 0);
  const smile = () => P.tor('dark', onFace(F, 0, -0.3, 0.02), rx * 0.13, 0.012, [0, 0, PI], PI, 12);
  switch (s) {
    case 'short': P.sph('second', front, [rx * 0.36, ry * 0.25, rz * 0.22]); P.sph('nose', [front[0], front[1] + ry * 0.1, front[2] + rz * 0.18], [rx * 0.1, ry * 0.07, rz * 0.07]); mouthW(P, [front[0], front[1] - ry * 0.02, front[2] + rz * 0.2], rx * 0.055); break;
    case 'muzzle': P.sph('second', front, [rx * 0.42, ry * 0.3, rz * 0.3]); P.sph('nose', [front[0], front[1] + ry * 0.12, front[2] + rz * 0.26], [rx * 0.13, ry * 0.09, rz * 0.09]); mouthW(P, [front[0], front[1] - ry * 0.02, front[2] + rz * 0.28], rx * 0.07); break;
    case 'long': {
      const p = [front[0], front[1] + ry * 0.02, front[2] + rz * 0.18];
      P.sph('main', p, [rx * 0.33, ry * 0.27, rz * 0.5]);
      P.sph('second', [p[0], p[1] - ry * 0.08, p[2] + rz * 0.05], [rx * 0.3, ry * 0.2, rz * 0.46]);
      P.sph('nose', [p[0], p[1] + ry * 0.07, p[2] + rz * 0.48], [rx * 0.1, ry * 0.08, rz * 0.07]);
      break; }
    case 'pig': P.cyl('accent', [front[0], front[1], front[2] + rz * 0.06], rx * 0.25, rx * 0.27, rz * 0.2, [PI / 2, 0, 0], 14);
      for (const sx of [-1, 1]) P.sph('nose', [front[0] + sx * rx * 0.09, front[1], front[2] + rz * 0.16], rx * 0.05); break;
    case 'beak': P.cone('accent', [front[0], front[1] + ry * 0.05, front[2] + rz * 0.12], rx * 0.17, rz * 0.4, [PI / 2, 0, 0]); break;
    case 'duck': P.sph('accent', [front[0], front[1], front[2] + rz * 0.18], [rx * 0.36, ry * 0.1, rz * 0.36]); break;
    case 'trunk': {
      let p = [front[0], front[1], front[2]];
      for (let i = 0; i < 5; i++) { const q = [p[0], p[1] - 0.07 - i * 0.015, p[2] + 0.06 - i * 0.012]; P.seg('main', p, q, rx * (0.2 - i * 0.025), rx * (0.18 - i * 0.025)); p = q; }
      break; }
    case 'croc': {
      const p = [front[0], front[1] - ry * 0.05, front[2] + rz * 0.45];
      P.sph('main', p, [rx * 0.55, ry * 0.28, rz * 0.8]);
      for (let i = 0; i < 4; i++) for (const sx of [-1, 1]) P.cone('white', [sx * rx * 0.42, p[1] - ry * 0.22, p[2] - rz * 0.3 + i * rz * 0.22], 0.02, 0.05, [PI, 0, 0], 4);
      for (const sx of [-1, 1]) P.sph('nose', [sx * rx * 0.12, p[1] + ry * 0.22, p[2] + rz * 0.65], rx * 0.05);
      break; }
    case 'hippo': P.sph('second', [front[0], front[1] - ry * 0.05, front[2] + rz * 0.1], [rx * 0.78, ry * 0.45, rz * 0.45]);
      for (const sx of [-1, 1]) P.sph('nose', [sx * rx * 0.25, front[1] + ry * 0.25, front[2] + rz * 0.42], rx * 0.06); break;
    case 'horse': P.sph('second', [front[0], front[1] - ry * 0.1, front[2] + rz * 0.15], [rx * 0.5, ry * 0.4, rz * 0.55]);
      for (const sx of [-1, 1]) P.sph('nose', [sx * rx * 0.17, front[1] - ry * 0.05, front[2] + rz * 0.62], rx * 0.05); break;
    case 'point': P.sph('second', [front[0], front[1], front[2] + rz * 0.12], [rx * 0.22, ry * 0.18, rz * 0.4]); P.sph('nose', [front[0], front[1] + ry * 0.03, front[2] + rz * 0.5], rx * 0.08); break;
    case 'face': P.sph('second', onFace(F, 0, -0.05, -0.18), [rx * 0.72, ry * 0.7, rz * 0.32]); P.sph('nose', [front[0], front[1] + ry * 0.08, front[2] + rz * 0.12], [rx * 0.1, ry * 0.06, rz * 0.06]); smile(); break;
    case 'nose': P.sph('nose', [front[0], front[1] + ry * 0.05, front[2] + rz * 0.05], [rx * 0.2, ry * 0.25, rz * 0.15]); break;
    default: if (!ex.has('smile')) smile(); // у кого есть большая улыбка (лягушка, слайм) — вторую не рисуем
  }
  if (ex.has('whiskers')) for (const sx of [-1, 1]) for (const dy of [0.02, -0.04]) P.seg('dark', [front[0] + sx * rx * 0.22, front[1] + dy, front[2] + rz * 0.12], [front[0] + sx * rx * 0.72, front[1] + dy * 2.5, front[2] + rz * 0.02], 0.006, 0.004, 4);
  if (ex.has('fangs')) for (const sx of [-1, 1]) P.cone('white', [front[0] + sx * rx * 0.1, front[1] - ry * 0.12, front[2] + rz * 0.02], 0.02, 0.06, [PI, 0, 0], 5);
  if (ex.has('teeth')) for (let i = -2; i <= 2; i++) P.cone('white', [front[0] + i * rx * 0.1, front[1] - ry * 0.08, front[2] + rz * 0.05], 0.022, 0.05, [PI, 0, 0], 4);
  if (ex.has('smile') && s === 'none') { /* уже нарисована */ }
}

function ears(P, F, S) {
  const [cx, cy, cz] = F.c, { rx, ry, rz } = F, role = S.earRole || 'main';
  for (const sx of [-1, 1]) switch (S.ears) {
    case 'cat':
      P.cone(role, [cx + sx * rx * 0.52, cy + ry * 0.82, cz - rz * 0.05], rx * 0.3, ry * 0.55, [0, 0, -sx * 0.35]);
      P.cone('pink', [cx + sx * rx * 0.5, cy + ry * 0.78, cz + rx * 0.09], rx * 0.17, ry * 0.36, [0, 0, -sx * 0.35], 8, [1, 1, 0.5]); break;
    case 'dog': P.sph(S.n === 'Пёсик' ? 'accent' : role, [cx + sx * rx * 0.88, cy + ry * 0.22, cz - rz * 0.05], [rx * 0.2, ry * 0.5, rz * 0.38], [0, 0, sx * 0.25]); break;
    case 'bunny':
      P.sph(role, [cx + sx * rx * 0.35, cy + ry + 0.2, cz - rz * 0.1], [0.075, 0.26, 0.055], [0, 0, -sx * 0.12]);
      P.sph('pink', [cx + sx * rx * 0.35, cy + ry + 0.2, cz - rz * 0.1 + 0.03], [0.045, 0.2, 0.035], [0, 0, -sx * 0.12]); break;
    case 'round':
      P.sph(S.n === 'Панда' ? 'second' : role, [cx + sx * rx * 0.62, cy + ry * 0.72, cz - rz * 0.1], [rx * 0.27, ry * 0.27, rz * 0.16]);
      P.sph(S.n === 'Панда' ? 'second' : 'pink', [cx + sx * rx * 0.62, cy + ry * 0.72, cz - rz * 0.02], [rx * 0.15, ry * 0.15, rz * 0.1]); break;
    case 'mouse':
      P.sph(role, [cx + sx * rx * 0.68, cy + ry * 0.75, cz - rz * 0.1], [rx * 0.45, ry * 0.45, rz * 0.12]);
      P.sph('pink', [cx + sx * rx * 0.68, cy + ry * 0.75, cz - rz * 0.02], [rx * 0.3, ry * 0.3, rz * 0.08]); break;
    case 'koala':
      P.sph(role, [cx + sx * rx * 0.82, cy + ry * 0.55, cz - rz * 0.1], [rx * 0.42, ry * 0.42, rz * 0.2]);
      P.sph('second', [cx + sx * rx * 0.82, cy + ry * 0.55, cz], [rx * 0.27, ry * 0.27, rz * 0.12]); break;
    case 'side':
      P.sph(role, [cx + sx * rx * 1.0, cy + ry * 0.1, cz - rz * 0.05], [0.06, rx * 0.3, rx * 0.3]);
      P.sph('second', [cx + sx * rx * 1.04, cy + ry * 0.1, cz - rz * 0.05], [0.03, rx * 0.2, rx * 0.2]); break;
    case 'elephant': P.sph(role, [cx + sx * rx * 0.95, cy, cz - rz * 0.25], [0.05, ry * 0.8, rz * 0.78], [0, -sx * 0.35, 0]); break;
    case 'horns': P.cone('#fff3c4', [cx + sx * rx * 0.45, cy + ry * 0.85, cz - rz * 0.35], rx * 0.14, ry * 0.6, [-0.6, 0, -sx * 0.25]); break;
    case 'tuft': P.cone(role, [cx + sx * rx * 0.5, cy + ry * 0.85, cz], rx * 0.16, ry * 0.45, [0, 0, -sx * 0.5]); break;
    case 'bat':
      P.cone(role, [cx + sx * rx * 0.5, cy + ry * 0.92, cz], rx * 0.3, ry * 0.8, [0, 0, -sx * 0.35]);
      P.cone('pink', [cx + sx * rx * 0.48, cy + ry * 0.9, cz + rx * 0.09], rx * 0.17, ry * 0.55, [0, 0, -sx * 0.35], 8, [1, 1, 0.5]); break;
    case 'antennae': {
      const a = [cx + sx * rx * 0.25, cy + ry * 0.8, cz], b = [cx + sx * rx * 0.6, cy + ry * 1.7, cz + rz * 0.25];
      P.seg('dark', a, b, 0.016); P.sph('dark', b, 0.045); break; }
  }
}

function tail(P, S, T, ex, mode) {
  const [tx, ty, tz] = T;
  switch (S.tail) {
    case 'thin': case 'tuft': {
      const pts = [[tx, ty, tz], [tx, ty + 0.1, tz - 0.12], [tx, ty + 0.25, tz - 0.17], [tx, ty + 0.38, tz - 0.14]];
      for (let i = 0; i < 3; i++) P.seg('main', pts[i], pts[i + 1], 0.042, 0.04);
      if (S.tail === 'tuft') P.sph('accent', pts[3], 0.075);
      break; }
    case 'fluffy':
      P.sph('main', [tx, ty + 0.12, tz - 0.16], [0.12, 0.13, 0.26], [0.75, 0, 0]);
      P.sph(ex.has('ringtail') ? 'accent' : 'second', [tx, ty + 0.3, tz - 0.3], [0.09, 0.1, 0.12], [0.75, 0, 0]);
      if (ex.has('ringtail')) P.sph('accent', [tx, ty + 0.13, tz - 0.17], [0.125, 0.04, 0.125], [0.75, 0, 0]);
      break;
    case 'big':
      P.sph('main', [tx, ty + 0.2, tz - 0.12], [0.13, 0.27, 0.13], [-0.3, 0, 0]);
      P.sph('main', [tx, ty + 0.48, tz - 0.06], [0.15, 0.16, 0.15]);
      P.sph('second', [tx, ty + 0.5, tz + 0.02], [0.1, 0.1, 0.1]); break;
    case 'curl': P.tor('main', [tx, ty + 0.05, tz - 0.06], 0.06, 0.022, [0, PI / 2, 0], PI * 1.7, 12); break;
    case 'puff': P.sph(S.n === 'Кролик' || S.n === 'Олень' ? 'white' : 'main', [tx, ty, tz - 0.03], 0.085); break;
    case 'long': {
      const up = mode === 'up' && S.n === 'Обезьянка';
      const pts = up ? [[tx, ty, tz], [tx, ty + 0.05, tz - 0.2], [tx, ty + 0.25, tz - 0.3], [tx, ty + 0.42, tz - 0.22], [tx, ty + 0.48, tz - 0.1]]
        : [[tx, ty, tz], [tx, ty - 0.06, tz - 0.2], [tx, ty - 0.12, tz - 0.38], [tx, ty - 0.15, tz - 0.54]];
      const r0 = up ? 0.04 : Math.min(0.11, S.body[0] * 0.35);
      for (let i = 0; i < pts.length - 1; i++) P.seg('main', pts[i], pts[i + 1], r0 * (1 - i * 0.22), r0 * (1 - (i + 1) * 0.22) + 0.01);
      if (S.n === 'Дракон') P.cone('accent', [tx, ty - 0.15, tz - 0.6], 0.06, 0.12, [-PI / 2, 0, 0], 4);
      break; }
    case 'feather':
      for (const k of [-1, 0, 1]) P.sph(k === 0 ? 'accent' : 'second', [tx + k * 0.07, ty - 0.05, tz - 0.22], [0.05, 0.03, 0.26], [0.55, k * 0.35, 0]);
      break;
    case 'stinger': P.cone('dark', [tx, ty, tz - 0.06], 0.05, 0.14, [-PI / 2, 0, 0]); break;
    case 'fluke': if (mode !== 'fish') for (const s of [-1, 1]) P.sph('main', [s * 0.1, 0.06, tz - 0.08], [0.13, 0.03, 0.08], [0, s * 0.5, 0]); break;
  }
}

function extras(P, S, ex, A) {
  const { y0, F, W, back, bx, by, bz, key } = A;
  const bc = [0, y0, 0], br = [bx, by, bz];
  if (ex.has('spots')) for (let k = 0; k < 7; k++) P.sph('second', onBody(bc, br, k * 2.39, 0.15 + (k % 3) * 0.3), [0.075, 0.05, 0.075]);
  if (ex.has('stripes') && S.mode !== 'fish') {
    if (S.mode === 'quad') for (const z of [-0.5, -0.12, 0.25]) P.sph('accent', [0, y0, z * bz], [bx * 1.02, by * 1.02, 0.035]);
    else for (const z of [-0.45, -0.05]) P.sph('second', [0, y0, z * bz], [bx * 1.02, by * 1.02, 0.045]);
  }
  if (ex.has('mane')) for (let k = 0; k < 11; k++) { const a = k / 11 * PI * 2; P.sph('accent', [F.c[0] + Math.cos(a) * F.rx * 0.95, F.c[1] + Math.sin(a) * F.ry * 0.95, F.c[2] - F.rz * 0.35], F.rx * 0.4); }
  if (ex.has('horn')) P.cone('#ffd84d', [F.c[0], F.c[1] + F.ry * 0.95, F.c[2] + F.rz * 0.35], F.rx * 0.13, F.ry * 0.75, [0.45, 0, 0], 8);
  if (ex.has('horns')) for (const sx of [-1, 1]) P.cone('#fff3c4', [F.c[0] + sx * F.rx * 0.55, F.c[1] + F.ry * 0.78, F.c[2]], F.rx * 0.1, F.ry * 0.3, [0, 0, -sx * 0.6]);
  if (ex.has('ossicones')) for (const sx of [-1, 1]) { P.cyl('main', [F.c[0] + sx * F.rx * 0.3, F.c[1] + F.ry * 1.05, F.c[2] - F.rz * 0.1], 0.025, 0.03, 0.18); P.sph('accent', [F.c[0] + sx * F.rx * 0.3, F.c[1] + F.ry * 1.15, F.c[2] - F.rz * 0.1], 0.04); }
  if (ex.has('antlers')) for (const sx of [-1, 1]) {
    const a = [F.c[0] + sx * F.rx * 0.35, F.c[1] + F.ry * 0.8, F.c[2] - F.rz * 0.1], b = [a[0] + sx * 0.12, a[1] + 0.3, a[2] - 0.05];
    P.seg('accent', a, b, 0.025, 0.02); P.seg('accent', [a[0] + sx * 0.06, a[1] + 0.15, a[2]], [a[0] + sx * 0.2, a[1] + 0.22, a[2] + 0.05], 0.018, 0.012);
    P.seg('accent', b, [b[0] + sx * 0.12, b[1] + 0.06, b[2]], 0.018, 0.012); P.seg('accent', b, [b[0] - sx * 0.03, b[1] + 0.12, b[2]], 0.016, 0.012);
  }
  if (ex.has('tusks')) for (const sx of [-1, 1]) P.cone('white', [F.c[0] + sx * F.rx * 0.28, F.c[1] - F.ry * 0.45, F.c[2] + F.rz * 0.85], 0.035, 0.16, [2.4, 0, 0], 6);
  if (ex.has('rhinohorn')) { const f = onFace(F, 0, -0.15, 0.3); P.cone('#f0e6d0', [f[0], f[1] + 0.1, f[2]], 0.06, 0.2, [0.3, 0, 0]); }
  if (ex.has('shell')) {
    P.sph('second', [0, y0 + by * 0.18, 0], [bx * 1.12, by * 1.08, bz * 1.1]);
    for (let k = 0; k < 7; k++) P.sph('accent', onBody([0, y0 + by * 0.18, 0], [bx * 1.12, by * 1.08, bz * 1.1], k === 6 ? 0 : k * PI / 3, k === 6 ? PI / 2 : 0.75, 0.96), [0.09, 0.05, 0.09]);
  }
  if (ex.has('backspikes')) for (let i = 0; i < 5; i++) {
    const z = bz * (0.55 - i * 0.32), yy = y0 + by * Math.sqrt(Math.max(0, 1 - (z / bz) ** 2)) * 0.97;
    P.cone('accent', [0, yy + 0.05, z], 0.06, 0.14, [-0.3, 0, 0], 5);
  }
  if (ex.has('spikes')) {
    for (let i = 0; i < 34; i++) {
      const az = PI + (i * 2.39996) % (PI * 1.5) - PI * 0.75, el = 0.1 + ((i * 0.618) % 1) * 1.3;
      const p = onBody(bc, br, az, el, 0.9), n = v3(p).sub(v3(bc)).normalize();
      P.seg('accent', p, [p[0] + n.x * 0.16, p[1] + n.y * 0.16, p[2] + n.z * 0.16], 0.045, 0, 5);
    }
  }
  if (ex.has('wool')) for (let i = 0; i < 12; i++) P.sph('main', onBody(bc, br, i * 2.39996, 0.1 + (i % 4) * 0.33, 0.95), 0.13);
  if (ex.has('batwings')) for (const sx of [-1, 1]) {
    P.sph('accent', [sx * (W[0] + 0.22), W[1] + 0.12, W[2]], [0.25, 0.025, 0.16], [0, 0, sx * 0.5]);
    P.sph('accent', [sx * (W[0] + 0.32), W[1] + 0.2, W[2] - 0.12], [0.18, 0.02, 0.12], [0, sx * 0.4, sx * 0.6]);
    P.seg('second', [sx * W[0], W[1], W[2]], [sx * (W[0] + 0.45), W[1] + 0.3, W[2]], 0.02, 0.012);
  }
  if (ex.has('birdwings')) for (const sx of [-1, 1]) {
    P.sph('second', [sx * (W[0] + 0.15), W[1] + 0.1, W[2] - 0.05], [0.24, 0.045, 0.16], [0, 0, sx * 0.6]);
    P.sph('accent', [sx * (W[0] + 0.28), W[1] + 0.22, W[2] - 0.08], [0.16, 0.035, 0.1], [0, 0, sx * 0.8]);
  }
  if (ex.has('bugwings')) for (const sx of [-1, 1]) P.sph('q:#e8f8ff', [sx * 0.16, W[1] + 0.15, W[2] - 0.05], [0.17, 0.02, 0.1], [0, sx * 0.5, sx * 0.7]);
  if (ex.has('crest')) for (let k = -1; k <= 1; k++) P.sph('accent', [F.c[0] + k * 0.04, F.c[1] + F.ry * 1.0, F.c[2] - F.rz * 0.2 - Math.abs(k) * 0.03], [0.03, 0.12 - Math.abs(k) * 0.03, 0.06], [-0.4, 0, k * 0.4]);
  if (ex.has('tuft1')) P.sph('main', [F.c[0], F.c[1] + F.ry * 1.0, F.c[2]], [0.03, 0.08, 0.05], [-0.3, 0, 0.3]);
  if (ex.has('spout')) for (let k = 0; k < 4; k++) P.sph('#9fe4ff', [Math.sin(k * 1.6) * 0.07, y0 + by + 0.1 + k * 0.07, bz * 0.25], 0.045 - k * 0.006);
  if (ex.has('smile')) P.tor('dark', onFace(F, 0, -0.3, 0.02), F.rx * 0.25, 0.015, [0, 0, PI], PI, 12);
  if (key === 'monkey' || key === 'sloth') { /* лицо уже нарисовано */ }
}

function accessory(P, acc, F, top, A) {
  const [x, y, z] = top, s = Math.max(0.16, F.rx);
  const er = Math.min(F.rx, F.ry) * 0.23;
  switch (acc) {
    case 'leaf':
      P.sph('#4caf50', [x + s * 0.16, y + 0.06, z], [s * 0.32, 0.025, s * 0.15], [0, 0.4, 0.5]);
      P.cyl('#6b4020', [x, y + 0.02, z], 0.012, 0.012, 0.08); break;
    case 'glasses':
      for (const sx of [-1, 1]) {
        const p = onFace(F, sx * 0.36, 0.1, 0.28);
        P.cyl('#1b1b22', p, er * 1.3, er * 1.3, 0.02, [PI / 2, 0, 0], 14);
        P.tor('#ff4a6a', p, er * 1.3, 0.014, null, PI * 2, 14);
      }
      P.seg('#ff4a6a', onFace(F, -0.12, 0.14, 0.3), onFace(F, 0.12, 0.14, 0.3), 0.012); break;
    case 'hat':
      P.cyl('#c0763a', [x, y + 0.01, z], s * 0.95, s * 0.95, 0.03, null, 20);
      P.cyl('#a8642a', [x, y + 0.11, z], s * 0.42, s * 0.48, 0.18, null, 16);
      P.cyl('#ff4a3a', [x, y + 0.05, z], s * 0.49, s * 0.49, 0.04, null, 16); break;
    case 'flower': {
      const c = [x + s * 0.4, y - 0.04, z + 0.02];
      for (let k = 0; k < 5; k++) { const a = k / 5 * PI * 2; P.sph('#ff5a8a', [c[0] + Math.cos(a) * 0.065, c[1] + Math.sin(a) * 0.065, c[2]], [0.055, 0.055, 0.02]); }
      P.sph('#ffd23f', [c[0], c[1], c[2] + 0.015], 0.035); break; }
    case 'beanie':
      P.sph('#e8333a', [x, y - 0.06, z], [s * 0.98, s * 0.7, s * 0.98]);
      P.tor('#ffffff', [x, y - 0.09, z], s * 0.92, 0.04, [PI / 2, 0, 0]);
      P.sph('#ffffff', [x, y + s * 0.62, z], 0.075); break;
    case 'shell':
      for (let k = 0; k < 5; k++) { const a = k / 5 * PI * 2; P.seg('#ff8a65', [x, y + 0.03, z], [x + Math.cos(a) * 0.15, y + 0.03, z + Math.sin(a) * 0.15], 0.045, 0.012, 6); }
      break;
    case 'mushroom':
      P.cyl('#fff1cf', [x, y + 0.03, z], 0.05, 0.06, 0.08);
      P.sph('#ff4a4a', [x, y + 0.08, z], [s * 0.75, s * 0.42, s * 0.75]);
      for (let k = 0; k < 5; k++) { const a = k * 1.26; P.sph('#ffffff', [x + Math.cos(a) * s * 0.42, y + 0.08 + s * 0.3, z + Math.sin(a) * s * 0.42], 0.035); }
      break;
    case 'candy':
      P.sph('#ffffff', [x, y + 0.03, z], [s * 0.48, 0.08, s * 0.48]);
      P.sph('#e8102a', [x, y + 0.14, z], 0.07);
      P.seg('#3a7a2a', [x, y + 0.2, z], [x + 0.04, y + 0.3, z], 0.009); break;
    case 'flame':
      P.cone('g:#ff7a1f', [x, y + 0.13, z], 0.09, 0.3);
      P.cone('g:#ffd23f', [x + 0.07, y + 0.08, z - 0.02], 0.06, 0.2, [0, 0, -0.3]);
      P.cone('g:#ff3b1f', [x - 0.07, y + 0.08, z - 0.02], 0.06, 0.2, [0, 0, 0.3]); break;
    case 'crystal':
      P.gem('g:#7fe8ff', [A.back[0], A.back[1] + 0.1, A.back[2]], 0.07, 0.32, [-0.3, 0, 0]);
      P.gem('g:#c9a6ff', [A.back[0] + 0.1, A.back[1] + 0.05, A.back[2] - 0.06], 0.05, 0.22, [-0.3, 0, -0.4]);
      P.gem('g:#c9a6ff', [A.back[0] - 0.1, A.back[1] + 0.05, A.back[2] - 0.06], 0.05, 0.22, [-0.3, 0, 0.4]); break;
    case 'halo':
      P.tor('g:#ffe14d', [x, y + 0.2, z], s * 0.55, 0.025, [PI / 2, 0, 0]);
      for (const sx of [-1, 1]) P.sph('#ffffff', [A.back[0] + sx * 0.18, A.back[1] + 0.08, A.back[2] - 0.05], [0.19, 0.035, 0.1], [0, 0, sx * 0.6]);
      break;
    case 'antenna':
      P.seg('#8a93a6', [x, y, z], [x, y + 0.22, z], 0.015);
      P.sph('g:#ff3b3b', [x, y + 0.25, z], 0.05);
      for (const sx of [-1, 1]) P.cyl('#8a93a6', [F.c[0] + sx * F.rx * 0.98, F.c[1], F.c[2]], 0.05, 0.05, 0.06, [0, 0, PI / 2]);
      break;
    case 'neon':
      P.put(new THREE.TorusGeometry(1, 0.07, 6, 28), 'g:#00ffd5', [0, A.y0, 0], [PI / 2, 0, 0], [A.bx * 1.03, A.bz * 1.03, 0.3]);
      P.tor('g:#ff2bd6', [x, y - 0.02, z], s * 0.75, 0.018, [PI / 2, 0, 0]); break;
    case 'rainbow':
      for (let k = 0; k < 5; k++) P.tor('g:' + RB[k], [0, A.y0 + A.by * 0.5, -A.bz * 0.2], 0.36 - k * 0.045, 0.022, [0, PI / 2, 0], PI, 16);
      break;
    case 'helmet':
      P.sph('q:#cfeeff', F.c, [F.rx * 1.35, F.ry * 1.35, F.rz * 1.35], null, 16);
      P.tor('#dcdce4', [F.c[0], F.c[1] - F.ry * 0.85, F.c[2]], F.rx * 1.08, 0.04, [PI / 2, 0, 0]); break;
    case 'alien':
      for (const sx of [-1, 1]) { const b = [x + sx * 0.14, y + 0.25, z]; P.seg('#7fd35a', [x + sx * 0.05, y, z], b, 0.015); P.sph('g:#b6ff5a', b, 0.05); }
      break;
    case 'star': P.star('g:#ffe14d', [x, y + 0.2, z], 0.14); break;
    case 'orbit': {
      const R = Math.max(A.bx, A.bz) * 1.5;
      P.tor('g:#5ad6ff', [0, A.y0, 0], R, 0.015, [1.2, 0, 0.3], PI * 2, 28);
      P.sph('#ff5ad6', [R * 0.95, A.y0 + 0.08, 0.1], 0.07); break; }
    case 'sunrays':
      for (let k = 0; k < 9; k++) { const a = k / 9 * PI * 2; P.cone('g:#ffb52e', [F.c[0] + Math.cos(a) * F.rx * 1.25, F.c[1] + Math.sin(a) * F.ry * 1.25, F.c[2] - F.rz * 0.3], 0.05, 0.16, [0, 0, a - PI / 2], 5); }
      break;
    case 'comet':
      for (let k = 0; k < 3; k++) P.cone('g:#bff2ff', [A.back[0] + (k - 1) * 0.1, A.back[1] + 0.06, A.back[2] - 0.1], 0.05, 0.3, [-1.1, 0, (k - 1) * 0.3], 5);
      break;
    case 'darkhorns':
      for (const sx of [-1, 1]) { P.cone('#2b0a3a', [x + sx * s * 0.45, y + 0.08, z - 0.03], 0.06, 0.24, [-0.4, 0, -sx * 0.5], 6); P.sph('g:#8a2be2', [x + sx * s * 0.58, y + 0.2, z - 0.08], 0.025); }
      break;
    case 'fairy':
      for (const sx of [-1, 1]) {
        P.sph('q:#ffb3f0', [A.back[0] + sx * 0.2, A.back[1] + 0.15, A.back[2] - 0.05], [0.2, 0.02, 0.14], [0, sx * 0.3, sx * 0.9]);
        P.sph('q:#b8ffde', [A.back[0] + sx * 0.16, A.back[1] - 0.02, A.back[2] - 0.05], [0.13, 0.02, 0.1], [0, sx * 0.3, sx * 0.4]);
      }
      P.tor('#ffcc33', [x, y + 0.02, z], s * 0.35, 0.015, [PI / 2, 0, 0]);
      P.sph('g:#ff4dff', [x, y + 0.06, z + s * 0.33], 0.035); break;
    case 'crown': crown(P, [x, y, z], s); break;
  }
}

function crown(P, [x, y, z], s, big = 1) {
  const r = s * 0.5 * big, h = 0.12 * big;
  P.cyl('#ffcc33', [x, y + h / 2, z], r, r * 1.08, h, null, 16);
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * PI * 2;
    P.cone('#ffcc33', [x + Math.cos(a) * r * 0.95, y + h + 0.05 * big, z + Math.sin(a) * r * 0.95], 0.045 * big, 0.11 * big, null, 5);
    P.sph('#ffe680', [x + Math.cos(a) * r * 0.95, y + h + 0.11 * big, z + Math.sin(a) * r * 0.95], 0.022 * big);
  }
  P.sph('g:#ff2b4a', [x, y + h * 0.5, z + r * 1.04], 0.035 * big);
  P.sph('g:#2b8cff', [x + r * 0.7, y + h * 0.5, z + r * 0.75], 0.025 * big);
  P.sph('g:#2ecc71', [x - r * 0.7, y + h * 0.5, z + r * 0.75], 0.025 * big);
}

// Админ Пэт — единственный в своём роде, выпадает очень-очень редко
function adminParts() {
  const P = new Parts(), bx = 0.42, by = 0.4, bz = 0.4, y0 = by + 0.18;
  P.sph('main', [0, y0, 0], [bx, by, bz], null, 18);
  P.sph('second', [0, y0 - by * 0.15, bz * 0.22], [bx * 0.72, by * 0.72, bz * 0.8]);
  for (const sx of [-1, 1]) P.sph('main', [sx * bx * 0.45, 0.1, 0.12], [0.11, 0.07, 0.14]);
  for (const sx of [-1, 1]) P.sph('main', [sx * bx * 0.98, y0, 0.05], [0.08, 0.17, 0.08], [0, 0, sx * 0.5]);
  const F = { c: [0, y0 + by * 0.14, 0], rx: bx, ry: by * 0.8, rz: bz };
  for (const sx of [-1, 1]) {
    P.cone('main', [sx * bx * 0.52, y0 + by * 0.85, 0], 0.13, 0.26, [0, 0, -sx * 0.35]);
    P.cone('pink', [sx * bx * 0.5, y0 + by * 0.82, 0.05], 0.07, 0.17, [0, 0, -sx * 0.35], 8, [1, 1, 0.5]);
  }
  // большие тёмные очки в золотой оправе
  for (const sx of [-1, 1]) {
    const p = onFace(F, sx * 0.36, 0.12, 0.05);
    P.put(new THREE.CylinderGeometry(1, 1, 0.03, 18), '#111118', p, [PI / 2, 0, 0], [0.13, 1, 0.1]);
    P.tor('#ffcc33', p, 0.13, 0.016, null, PI * 2, 18, [1, 0.78, 1]);
    P.sph('white', [p[0] + sx * 0.04, p[1] + 0.04, p[2] + 0.03], 0.02);
  }
  P.seg('#ffcc33', onFace(F, -0.1, 0.16, 0.06), onFace(F, 0.1, 0.16, 0.06), 0.014);
  P.tor('dark', onFace(F, 0, -0.32, 0.02), 0.07, 0.014, [0, 0, PI], PI, 12);
  for (const sx of [-1, 1]) P.sph('pink', onFace(F, sx * 0.58, -0.22, -0.05), [0.06, 0.035, 0.025]);
  // корона
  crown(P, [0, y0 + by * 0.88, -0.02], 0.36, 1.5);
  // красный плащ и золотая цепь с алмазом
  P.sph('#d61f3a', [0, y0 - 0.02, -bz * 0.72], [bx * 1.08, by * 1.12, 0.07], [-0.18, 0, 0]);
  P.tor('#ffcc33', [0, y0 + by * 0.45, 0], bx * 0.72, 0.03, [PI / 2 - 0.25, 0, 0], PI * 2, 24);
  P.gem('g:#7fe8ff', [0, y0 + by * 0.25, bz * 0.85], 0.07, 0.16, [0.3, 0, 0]);
  // золотые крылышки
  for (const sx of [-1, 1]) P.sph('#ffe680', [sx * 0.42, y0 + 0.2, -0.22], [0.26, 0.04, 0.14], [0, sx * 0.3, sx * 0.7]);
  // сияние вокруг
  P.tor('g:#ff4dff', [0, 0.04, 0], 0.6, 0.025, [PI / 2, 0, 0], PI * 2, 32);
  P.tor('g:#00ffd5', [0, 0.04, 0], 0.7, 0.018, [PI / 2, 0, 0], PI * 2, 32);
  return P;
}

// ---------- цвета и материалы питомцев ----------
const BASECOL = { eye: '#1b1b22', white: '#ffffff', pink: '#ff8fb0', nose: '#3a2626', dark: '#2a2a30' };
const RARCOL = [null, ['#1fd388', '#7dffc6', '#0e9e63'], ['#ffc934', '#fff09a', '#e0a100'], ['#c8f7ff', '#ffffff', '#7fe8ff']];
function petColorFn(key, b, r) {
  const B = BIOMES[b];
  let pal;
  if (key === 'admin') pal = ['#ff4dff', '#ffffff', '#ffd700'];
  else {
    const S = SPECIES[key];
    pal = S.pal.slice();
    if (B.pal && B.pal !== 'rainbow') {
      const c = new THREE.Color();
      pal = pal.map((p, i) => '#' + c.set(p).lerp(new THREE.Color(B.pal[i]), B.mix * (i ? 0.8 : 1)).getHexString());
    }
    if (r >= 1 && r <= 3) pal = pal.map((p, i) => '#' + new THREE.Color(RARCOL[r][i]).lerp(new THREE.Color(p), 0.12).getHexString());
  }
  const rainbow = key === 'admin' || (B.pal === 'rainbow' && r === 0);
  return (role, n, out) => {
    if (rainbow && (role === 'main' || role === 'second')) return out.setHSL(((n * 0.13) % 1), 0.8, role === 'main' ? 0.62 : 0.8);
    if (role === 'main') return out.set(pal[0]);
    if (role === 'second') return out.set(pal[1]);
    if (role === 'accent') return out.set(pal[2]);
    return out.set(BASECOL[role] || '#ff00ff');
  };
}

const SIZE = { mouse: 0.72, hamster: 0.75, chick: 0.7, ladybug: 0.72, bee: 0.72, snail: 0.75, frog: 0.8, duck: 0.8, bunny: 0.85, squirrel: 0.85, hedgehog: 0.8, bat: 0.8, fish: 0.8, crab: 0.85, elephant: 1.3, hippo: 1.2, rhino: 1.25, whale: 1.3, bear: 1.15, dragon: 1.3, giraffe: 1.35, horse: 1.2, unicorn: 1.25, griffin: 1.25, dino: 1.2, shark: 1.15, admin: 1.45 };
const HOVER = { fish: 1, shark: 1, whale: 1, octopus: 0, bat: 1, bee: 1, admin: 1 };
// ---------- узор на шкурке ----------
// У каждого вида свой узор: [вид, масштаб, сила, свечение, цвет]. Узор рисует шейдер прямо по форме тела (без картинок).
// Вид: 1 пятнышки, 2 полоски, 3 дольки, 4 пояски, 5 мех, 6 пятна, 7 чешуйки/пёрышки, 8 трещинки, 9 искорки,
// 10 завитки, 11 живое пламя, 12 радуга, 13 кратеры. Сила меньше нуля — узор наоборот (у жирафа пятна, а не линии).
// Цвет: dk — темнее шкурки, lt — светлее, se / ac — второй цвет / акцент из палитры, или '#rrggbb'. Яйцо слегка подкрашивает узор.
// Узор ложится только на части основного цвета (main). У волшебных существ узор задан в spirits.js (tx).
const TEX = {
  cat: [2, 5, 0.3, 0, 'dk'], dog: [6, 2.2, 0.6, 0, 'se'], bunny: [5, 7, 0.25, 0, 'dk'], mouse: [5, 8, 0.3, 0, 'dk'], hamster: [6, 2.5, 0.65, 0, 'se'],
  pig: [1, 7, 0.35, 0, '#ff7f9a'], cow: [6, 2.2, 0.95, 0, 'se'], sheep: [5, 10, 0.3, 0, 'dk'], fox: [5, 6, 0.25, 0, 'dk'], wolf: [5, 6, 0.35, 0, 'dk'],
  bear: [5, 7, 0.3, 0, 'dk'], panda: [5, 8, 0.15, 0, 'dk'], raccoon: [5, 6, 0.3, 0, 'dk'], tiger: [2, 7, 0.8, 0, 'ac'], lion: [5, 5, 0.25, 0, 'dk'],
  monkey: [5, 6, 0.3, 0, 'dk'], elephant: [8, 4, 0.2, 0, 'dk'], giraffe: [7, 5, -0.85, 0, 'se'], hippo: [1, 6, 0.25, 0, 'dk'], penguin: [5, 9, 0.12, 0, 'lt'],
  owl: [7, 9, 0.2, 0, 'dk'], chick: [5, 9, 0.25, 0, 'lt'], duck: [7, 8, 0.2, 0, 'dk'], parrot: [7, 10, 0.12, 0, 'dk'], frog: [1, 6, 0.45, 0, 'dk'],
  turtle: [7, 6, 0.4, 0, 'dk'], lizard: [7, 11, 0.4, 0, 'dk'], croc: [7, 8, 0.45, 0, 'dk'], hedgehog: [5, 8, 0.25, 0, 'dk'], squirrel: [5, 7, 0.25, 0, 'dk'],
  deer: [1, 7, 0.8, 0, '#fff4e0'], horse: [5, 5, 0.25, 0, 'dk'], unicorn: [9, 8, 0.85, 0.8, '#ff8ed6'], dragon: [7, 11, 0.2, 0, 'dk'], phoenix: [11, 3, 0.65, 0.6, '#ffd23f'],
  fish: [7, 10, 0.4, 0, 'lt'], octopus: [1, 7, 0.45, 0, 'lt'], crab: [1, 9, 0.35, 0, 'lt'], shark: [5, 4, 0.15, 0, 'dk'], whale: [1, 5, 0.35, 0, 'lt'],
  seal: [1, 7, 0.4, 0, 'dk'], bat: [5, 8, 0.3, 0, 'dk'], bee: [4, 4.2, 0.9, 0, 'se'], ladybug: [5, 6, 0.12, 0, 'dk'], snail: [10, 3, 0.35, 0, 'dk'],
  dino: [1, 6, 0.45, 0, 'dk'], griffin: [7, 11, 0.12, 0, 'dk'], slime: [9, 7, 0.7, 0.5, '#ffffff'], koala: [5, 8, 0.25, 0, 'dk'], rhino: [8, 4, 0.2, 0, 'dk'],
  sloth: [5, 6, 0.35, 0, 'dk'], admin: [9, 8, 0.7, 0.8, '#ffd700'],
};
const _pc = new THREE.Color(), _bc = new THREE.Color(), _wh = new THREE.Color('#ffffff');
function keySeed(s) { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973; return 0.05 + 0.9 * h / 9973; }
// каждой фигуре — атрибуты: ptn (узор), pcl (цвет узора), pbl (глазик: моргать к высоте y)
function petPattern(P, key, b, r, colorOf) {
  const T = key === 'admin' ? TEX.admin : (SPECIES[key].tx || TEX[key] || [5, 6, 0.25, 0, 'dk']);
  const B = BIOMES[b], egg = B.mix && B.egg[1] !== 'rainbow' ? new THREE.Color(B.egg[1]) : null;
  const sd = keySeed(key), str = r >= 1 && r <= 3 ? T[2] * 0.7 : T[2];
  for (const it of P.items) {
    const n = it.g.attributes.position.count, ptn = new Float32Array(n * 4), pcl = new Float32Array(n * 3), pbl = new Float32Array(n * 2);
    if (T[0] > 0 && it.role.replace(/^[gq]:/, '') === 'main') {
      colorOf('main', it.n, _bc);
      const c = T[4];
      if (c === 'dk') _pc.copy(_bc).multiplyScalar(0.4);
      else if (c === 'lt') _pc.copy(_bc).lerp(_wh, 0.6);
      else if (c === 'se') colorOf('second', it.n, _pc);
      else if (c === 'ac') colorOf('accent', it.n, _pc);
      else _pc.set(c);
      if (egg) _pc.lerp(egg, B.mix * 0.3);
      for (let i = 0; i < n; i++) { ptn[i * 4] = T[0] + sd; ptn[i * 4 + 1] = T[1]; ptn[i * 4 + 2] = str; ptn[i * 4 + 3] = T[3]; pcl[i * 3] = _pc.r; pcl[i * 3 + 1] = _pc.g; pcl[i * 3 + 2] = _pc.b; }
    }
    if (it.bk !== undefined) for (let i = 0; i < n; i++) { pbl[i * 2] = 1; pbl[i * 2 + 1] = it.bk; }
    it.g.setAttribute('ptn', new THREE.BufferAttribute(ptn, 4));
    it.g.setAttribute('pcl', new THREE.BufferAttribute(pcl, 3));
    it.g.setAttribute('pbl', new THREE.BufferAttribute(pbl, 2));
  }
}

const geoCache = new Map();
export function petGeometry(key, b, r) {
  const k = key + '|' + b + '|' + r;
  if (geoCache.has(k)) return geoCache.get(k);
  const P = petParts(key, b), S = SPECIES[key];
  const colorOf = petColorFn(key, b, r);
  petPattern(P, key, b, r, colorOf);
  const geo = P.build(colorOf);
  geo.computeBoundingBox();
  const bb = geo.boundingBox, h = bb.max.y - bb.min.y, d = Math.max(bb.max.z - bb.min.z, bb.max.x - bb.min.x), y0 = bb.min.y;
  const f = (SIZE[key] || (S && S.sz) || 1) * 1.3 / Math.max(h, d * 0.8);
  geo.translate(0, -y0, 0);
  geo.scale(f, f, f);
  // высота, к которой «закрываются» глазки, — тоже в новых размерах
  const bl = geo.attributes.pbl;
  for (let i = 0; i < bl.count; i++) if (bl.getX(i) > 0.5) bl.setY(i, (bl.getY(i) - y0) * f);
  geo.computeBoundingBox(); geo.computeBoundingSphere();
  const out = { geo, h: geo.boundingBox.max.y, hover: HOVER[key] || (S && S.hover) ? 0.25 : 0 };
  geoCache.set(k, out);
  return out;
}

// ---------- шейдер питомцев: узор, дыхание, моргание ----------
// одно общее время для всех питомцев (обновляется в updateAuras); программ шейдеров — всего пара штук
export const PET_T = { value: 0 };
const PET_VERT = `#include <begin_vertex>
vPP = position; vPtn = ptn; vPcl = pcl;
{
  float ph = modelMatrix[3].x * 1.7 + modelMatrix[3].z * 2.3;
  if (pbl.x > 0.5) {
    float c = fract(uPT * 0.21 + ph * 0.13);
    float bl = smoothstep(0.0, 0.025, c) * (1.0 - smoothstep(0.04, 0.07, c));
    transformed.y = mix(transformed.y, pbl.y, bl * 0.9);
  }
  float br = sin(uPT * 2.3 + ph);
  transformed.y *= 1.0 + 0.028 * br;
  transformed.xz *= 1.0 - 0.014 * br;
}`;
const PET_VARY = 'uniform float uPT; varying vec3 vPP; varying vec4 vPtn; varying vec3 vPcl;\n';
const PET_GLSL = `
float pH(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float pN(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(pH(i), pH(i + vec3(1.0, 0.0, 0.0)), f.x), mix(pH(i + vec3(0.0, 1.0, 0.0)), pH(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
             mix(mix(pH(i + vec3(0.0, 0.0, 1.0)), pH(i + vec3(1.0, 0.0, 1.0)), f.x), mix(pH(i + vec3(0.0, 1.0, 1.0)), pH(i + vec3(1.0)), f.x), f.y), f.z);
}
float pDot(vec3 q, float sd, float r0, float r1, float keep) {
  vec3 c = floor(q);
  if (pH(c + sd) > keep) return 0.0;
  vec3 o = 0.3 + 0.4 * vec3(pH(c + 1.7), pH(c + 4.3), pH(c + 8.9));
  float r = mix(r0, r1, pH(c + 2.1));
  return 1.0 - smoothstep(r - 0.035, r + 0.02, length(fract(q) - o));
}
float pPat(int t, vec3 p, float sc, float sd, inout vec3 pc) {
  vec3 q = p * sc + sd * vec3(7.13, 3.71, 5.29);
  if (t == 1) return pDot(q, sd, 0.12, 0.24, 0.8);
  if (t == 2) return smoothstep(0.2, 0.55, sin(q.z * 3.1 + pN(q * 0.8) * 3.0));
  if (t == 3) return 1.0 - smoothstep(0.0, 0.22, abs(sin(atan(p.x, p.z) * sc * 0.5)));
  if (t == 4) return smoothstep(0.35, 0.65, sin(q.y * 3.1 + pN(q * 1.2) * 1.5));
  if (t == 5) return smoothstep(0.3, 0.8, pN(q) * 0.5 + pN(q * 2.3) * 0.3 + pN(q * 5.3) * 0.2);
  if (t == 6) return smoothstep(0.56, 0.64, pN(q) * 0.7 + pN(q * 2.2) * 0.3);
  if (t == 7) { vec3 f = fract(q + vec3(0.0, 0.5 * floor(q.x), 0.0)) - 0.5; return smoothstep(0.3, 0.48, length(f)); }
  if (t == 8) { float n = pN(q) * 0.65 + pN(q * 2.1) * 0.35; return 1.0 - smoothstep(0.0, 0.04, abs(n - 0.5)); }
  if (t == 9) return pDot(q, sd, 0.05, 0.11, 0.55) * (0.55 + 0.45 * sin(uPT * 3.0 + pH(floor(q)) * 6.28));
  if (t == 10) return smoothstep(0.2, 0.7, sin(atan(p.x, p.z) * 2.0 + q.y * 1.6 + pN(q * 0.7) * 2.0));
  if (t == 11) { vec3 w = q - vec3(0.0, uPT * 1.7, 0.0); float n = pN(w) * 0.6 + pN(w * 2.3) * 0.4; return smoothstep(0.45, 0.95, n * 0.8 + p.y * 0.35); }
  if (t == 12) { float h = fract(q.y * 0.45 + pN(q * 0.5) * 0.35 + uPT * 0.04); pc = mix(clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0), vec3(1.0), 0.3); return 1.0; }
  if (t == 13) return clamp(pDot(q, sd, 0.2, 0.3, 0.6) - 0.7 * pDot(q, sd, 0.12, 0.22, 0.6), 0.0, 1.0);
  return 0.0;
}
`;
const PET_FRAG = `#include <color_fragment>
if (vPtn.x >= 1.0) {
  vec3 pc = vPcl;
  float pm = pPat(int(vPtn.x), vPP, vPtn.y, fract(vPtn.x) * 10.0, pc);
  pm = vPtn.z < 0.0 ? (1.0 - pm) * -vPtn.z : pm * vPtn.z;
  // смешиваем «на глаз» (как в sRGB), чтобы слабый узор на тёмной шкурке оставался слабым
  diffuseColor.rgb = pow(mix(sqrt(diffuseColor.rgb), sqrt(pc * diffuse), pm), vec3(2.0));
  totalEmissiveRadiance += pc * diffuse * pm * vPtn.w;
}`;
// дыхание и моргание (для светящихся и стеклянных частей тоже, чтобы ничего не отрывалось)
function petVert(sh) {
  sh.uniforms.uPT = PET_T;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 ptn; attribute vec3 pcl; attribute vec2 pbl;\n' + PET_VARY).replace('#include <begin_vertex>', PET_VERT);
}
// + узор на шкурке
function petShader(sh) {
  petVert(sh);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + PET_VARY + PET_GLSL).replace('#include <color_fragment>', PET_FRAG);
}

const matCache = new Map();
export const adminMats = [];
// материалы для питомца: [обычный, светящийся, стекло]
export function petMaterials(b, r, admin = false, own = false) {
  const k = b + '|' + r + '|' + admin;
  if (!own && matCache.has(k)) return matCache.get(k);
  const B = BIOMES[b];
  const base = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0 });
  if (B.metal) { base.metalness = B.metal; base.roughness = 0.35; }
  if (r === 1) { base.metalness = 0.4; base.roughness = 0.28; }
  if (r === 2) { base.metalness = 0.9; base.roughness = 0.28; }
  if (r === 3) { base.metalness = 0.15; base.roughness = 0.06; base.emissive.set('#5ad6ff'); base.emissiveIntensity = 0.18; }
  if (B.glow && r === 0) { base.emissive.set(B.pal && B.pal !== 'rainbow' ? B.pal[1] : '#ffffff'); base.emissiveIntensity = B.glow; }
  if (B.ghost && r === 0) { base.transparent = true; base.opacity = 0.72; }
  if (admin) { base.metalness = 0.3; base.roughness = 0.25; base.emissive.set('#ff4dff'); base.emissiveIntensity = 0.14; adminMats.push(base); }
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const glass = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0.1, depthWrite: false });
  base.onBeforeCompile = petShader; glow.onBeforeCompile = petVert; glass.onBeforeCompile = petVert;
  const mats = [base, glow, glass];
  mats.forEach(m => { m.userData.emis = m.emissiveIntensity || 0; });
  if (!own) matCache.set(k, mats);
  return mats;
}
// p = {b, i, r}; own — свои материалы (чтобы перекрашивать из чёрного)
export function makePet(p, own = false) {
  const key = p.i < 0 ? 'admin' : BIOMES[p.b].list[p.i];
  const G = petGeometry(key, p.b, p.i < 0 ? 0 : p.r);
  const mesh = new THREE.Mesh(G.geo, petMaterials(p.b, p.i < 0 ? 0 : p.r, p.i < 0, own));
  mesh.castShadow = true;
  const g = new THREE.Group(); g.add(mesh);
  g.userData = { mesh, h: G.h, hover: G.hover };
  if (p.a >= 0) addAura(g, p.a);
  if (p.a2 >= 0) addAura(g, p.a2, true); // двойная аура — второе кольцо пошире
  if (p.fu > 1) addFuse(g, p.fu);
  return g;
}
// ---------- звёзды над питомцем из автомата слияния: сколько питомцев внутри ----------
const fuseSet = new Set(), fuseGeo = new Map();
const fuseMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
function addFuse(g, fu) {
  const h = Math.max(0.6, g.userData.h || 1), n = Math.min(10, fu), key = n + '|' + h.toFixed(2);
  if (!fuseGeo.has(key)) {
    const P = new Parts(), R = 0.22 + n * 0.035;
    for (let k = 0; k < n; k++) { const t = k / n * PI * 2; P.star(n >= 5 ? RB[k % 7] : '#ffd23f', [Math.cos(t) * R, 0, Math.sin(t) * R], 0.11, [0, -t + PI / 2, 0]); }
    P.tor(n >= 5 ? '#ff7bff' : '#ffcc33', [0, -0.02, 0], R, 0.018, [PI / 2, 0, 0], PI * 2, 32);
    fuseGeo.set(key, P.build((r, nn, o) => o.set(r)));
  }
  const m = new THREE.Mesh(fuseGeo.get(key), [fuseMat, fuseMat, fuseMat]);
  m.position.y = h + 0.28; m.userData = { t: Math.random() * 6, y: h + 0.28 };
  g.add(m); g.userData.fuse = m; fuseSet.add(m);
}

// ---------- ауры вокруг питомца ----------
const auraSet = new Set(), auraMats = {}, auraGeo = new Map();
function auraMat(a) {
  if (auraMats[a]) return auraMats[a];
  const c = AURAS[a].c[0];
  return (auraMats[a] = {
    ring: new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, toneMapped: false, depthWrite: false }),
    beam: new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
    orb: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  });
}
// что летает вокруг: зависит от вида ауры (shape), а сколько и как — от варианта (v)
function auraOrbit(a, R, h) {
  const k = a + '|' + R.toFixed(2) + '|' + h.toFixed(2);
  if (auraGeo.has(k)) return auraGeo.get(k);
  const P = new Parts(), A = AURAS[a], v = A.v || 0, n = 4 + (v % 7), big = 1 + (v % 5) * 0.08 + (v >= 80 ? 0.2 : 0);
  for (let i = 0; i < n; i++) {
    const t = i / n * PI * 2, p = [Math.cos(t) * R, h * (0.25 + 0.5 * ((i * 0.618 + v * 0.13) % 1)), Math.sin(t) * R], col = A.rb ? RB[i % RB.length] : A.c[i % 2];
    switch (A.shape) {
      case 'sheet': P.box(col, p, [0.13 * big, 0.17 * big, 0.012], [0.3, t, 0.4]); break;
      case 'cube': P.box(col, p, [0.11 * big, 0.11 * big, 0.11 * big], [0.5, t, 0.6]); break;
      case 'ball': P.sph(col, p, 0.065 * big, null, 8); break;
      case 'leaf': P.sph(col, p, [0.09 * big, 0.025, 0.05 * big], [0.4, t, 0.6], 8); break;
      case 'coin': P.cyl(col, p, 0.07 * big, 0.07 * big, 0.025, [PI / 2, t, 0], 12); break;
      case 'flame': P.cone(col, p, 0.06 * big, 0.2 * big, null, 6); break;
      case 'star': P.star(col, p, 0.09 * big, [0, t, 0]); break;
      default: P.gem(col, p, 0.06 * big, 0.16 * big, [0, t, 0]);
    }
  }
  // крутые варианты: второе кольцо из маленьких искорок
  if (v >= 50) for (let i = 0; i < 10; i++) { const t = i / 10 * PI * 2; P.sph(A.rb ? RB[i % RB.length] : A.c[1], [Math.cos(t) * R * 1.25, 0.12, Math.sin(t) * R * 1.25], 0.035, null, 6); }
  // самые крутые: корона из звёздочек над головой
  if (v >= 90) for (let i = 0; i < 5; i++) { const t = i / 5 * PI * 2; P.star('#ffd700', [Math.cos(t) * 0.25, h * 1.15, Math.sin(t) * 0.25], 0.07, [0, t, 0]); }
  const geo = P.build((r, nn, o) => o.set(r));
  auraGeo.set(k, geo);
  return geo;
}
export function addAura(g, a, second = false) {
  if (!AURAS[a]) return;
  const slot = second ? 'aura2' : 'aura';
  if (g.userData[slot]) { g.remove(g.userData[slot]); auraSet.delete(g.userData[slot]); }
  const h = Math.max(0.6, g.userData.h || 1), R = Math.max(0.55, h * 0.6) * (second ? 1.35 : 1), M = auraMat(a);
  const grp = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.045, 6, 40), M.ring); ring.rotation.x = PI / 2; ring.position.y = 0.06;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.92, R, h * 1.3, 24, 1, true), M.beam); beam.position.y = h * 0.65;
  const orb = new THREE.Mesh(auraOrbit(a, R, h), [M.orb, M.orb, M.orb]);
  grp.add(ring, beam, orb);
  grp.userData = { ring, orb, a, t: Math.random() * 6 };
  if (second) { beam.visible = false; ring.position.y = 0.14; }
  g.add(grp); g.userData[slot] = grp; auraSet.add(grp);
}
function inScene(o) { while (o) { if (o.isScene) return true; o = o.parent; } return false; }
export function updateAuras(dt, time) {
  PET_T.value = time; // питомцы дышат, моргают, пламя шевелится
  updateEggFx(dt, time);
  for (const k in auraMats) {
    const M = auraMats[k];
    M.beam.opacity = 0.13 + Math.sin(time * 2.5 + +k) * 0.05;
    if (AURAS[+k].rb) { M.ring.color.setHSL((time * 0.25) % 1, 1, 0.6); M.beam.color.setHSL((time * 0.25 + 0.3) % 1, 1, 0.55); }
  }
  for (const x of fuseSet) {
    if (!inScene(x)) { fuseSet.delete(x); continue; }
    const u = x.userData; u.t += dt; x.rotation.y += dt * 1.6; x.position.y = u.y + Math.sin(u.t * 2.2) * 0.05;
  }
  for (const x of auraSet) {
    if (!inScene(x)) { auraSet.delete(x); continue; }
    const u = x.userData; u.t += dt;
    u.orb.rotation.y += dt * (1 + (AURAS[u.a].v || 0) / 50); u.orb.position.y = Math.sin(u.t * 2) * 0.05;
    u.ring.scale.setScalar(1 + Math.sin(u.t * 3) * 0.06);
  }
}
// 0 — чёрный силуэт, 1 — настоящие цвета
export function setReveal(pet, t) {
  const mats = pet.userData.mesh.material;
  for (const m of mats) {
    m.color.setScalar(t);
    if (m.emissiveIntensity !== undefined && m.userData.emis !== undefined) m.emissiveIntensity = m.userData.emis * t;
  }
}

// ---------- яйцо ----------
function eggProfile(s0, s1, N = 26) {
  const pts = [];
  for (let i = 0; i <= N; i++) {
    const s = s0 + (s1 - s0) * i / N, t = s * PI, y = (1 - Math.cos(t)) / 2;
    pts.push(new THREE.Vector2(Math.max(0.0001, 0.4 * Math.sin(t) * (1 - 0.22 * y)), y));
  }
  return pts;
}
function eggGeo(s0, s1) {
  const g = new THREE.LatheGeometry(eggProfile(s0, s1), 32);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, s0 + (s1 - s0) * uv.getY(i));
  return g;
}
export const EGG_GEO = { full: eggGeo(0, 1), bottom: eggGeo(0, 0.62), top: eggGeo(0.4, 1) };

function rnd(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
const eggTexCache = new Map();
export function eggCanvas(b) {
  if (eggTexCache.has(b)) return eggTexCache.get(b);
  const B = BIOMES[b], W = 512, H = 256, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d'), R = rnd(b * 97 + 13);
  const c1 = B.egg[0], c2 = B.egg[1];
  const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, c1); gr.addColorStop(1, shade(c1, -0.12));
  x.fillStyle = gr; x.fillRect(0, 0, W, H);
  x.fillStyle = c2; x.strokeStyle = c2; x.lineCap = 'round'; x.lineJoin = 'round';
  const circle = (cx, cy, r) => { x.beginPath(); x.arc(cx, cy, r, 0, PI * 2); x.fill(); };
  const wrap = (fn) => { fn(0); x.save(); x.translate(W, 0); fn(0); x.restore(); x.save(); x.translate(-W, 0); fn(0); x.restore(); };
  switch (B.pat) {
    case 'spots': for (let i = 0; i < 26; i++) { const cx = R() * W, cy = 20 + R() * (H - 40), r = 8 + R() * 18; wrap(() => circle(cx, cy, r)); } break;
    case 'stripes': x.lineWidth = 18; for (const yy of [70, 128, 186]) { x.beginPath(); for (let i = 0; i <= W; i += 8) x.lineTo(i, yy + Math.sin(i / W * PI * 8) * 10); x.stroke(); } break;
    case 'waves': x.lineWidth = 12; for (let k = 0; k < 5; k++) { x.beginPath(); for (let i = 0; i <= W; i += 8) x.lineTo(i, 40 + k * 44 + Math.sin(i / W * PI * 10 + k) * 12); x.stroke(); } break;
    case 'zigzag': x.lineWidth = 16; for (const yy of [90, 165]) { x.beginPath(); for (let i = 0; i <= 16; i++) x.lineTo(i * W / 16, yy + (i % 2 ? -22 : 22)); x.stroke(); } break;
    case 'flakes': x.lineWidth = 4; for (let i = 0; i < 22; i++) { const cx = R() * W, cy = 20 + R() * (H - 40), r = 8 + R() * 10; for (let k = 0; k < 3; k++) { const a = k * PI / 3; x.beginPath(); x.moveTo(cx - Math.cos(a) * r, cy - Math.sin(a) * r); x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); x.stroke(); } } break;
    case 'dots': for (let i = 0; i < 16; i++) { const cx = R() * W, cy = 20 + R() * (H - 60), r = 12 + R() * 16; wrap(() => circle(cx, cy, r)); } break;
    case 'swirl': x.lineWidth = 22; for (let k = -6; k < 10; k++) { x.beginPath(); x.moveTo(k * 70, 0); x.lineTo(k * 70 + 140, H); x.stroke(); } break;
    case 'cracks': x.lineWidth = 6; x.shadowColor = c2; x.shadowBlur = 12; for (let k = 0; k < 9; k++) { let cx = R() * W, cy = R() * H; x.beginPath(); x.moveTo(cx, cy); for (let j = 0; j < 6; j++) { cx += (R() - 0.5) * 70; cy += (R() - 0.3) * 40; x.lineTo(cx, cy); } x.stroke(); } x.shadowBlur = 0; break;
    case 'crystal': for (let i = 0; i < 30; i++) { const cx = R() * W, cy = R() * H, r = 14 + R() * 20; x.globalAlpha = 0.4 + R() * 0.5; x.beginPath(); x.moveTo(cx, cy - r); x.lineTo(cx + r * 0.6, cy); x.lineTo(cx, cy + r); x.lineTo(cx - r * 0.6, cy); x.fill(); } x.globalAlpha = 1; break;
    case 'clouds': for (let i = 0; i < 14; i++) { const cx = R() * W, cy = 30 + R() * (H - 60); for (let k = 0; k < 4; k++) circle(cx + k * 14 - 20, cy + Math.sin(k * 2) * 6, 14 + (k % 2) * 6); } break;
    case 'bolts': x.lineWidth = 4; x.strokeStyle = shade(c1, -0.3); for (let yy = 32; yy < H; yy += 64) { x.beginPath(); x.moveTo(0, yy); x.lineTo(W, yy); x.stroke(); } for (let yy = 16; yy < H; yy += 32) for (let xx = 16; xx < W; xx += 48) circle(xx + (yy % 64 ? 24 : 0), yy, 6); break;
    case 'neon': x.lineWidth = 6; x.shadowColor = c2; x.shadowBlur = 16; for (let k = 0; k < 6; k++) { x.strokeStyle = k % 2 ? '#ff2bd6' : c2; x.beginPath(); for (let i = 0; i <= W; i += 16) x.lineTo(i, 30 + k * 40 + (i / 16 % 2 ? 10 : -10)); x.stroke(); } x.shadowBlur = 0; break;
    case 'rainbow': for (let k = 0; k < 7; k++) { x.fillStyle = RB[k]; x.fillRect(0, k * H / 7, W, H / 7 + 1); } break;
    case 'craters': for (let i = 0; i < 18; i++) { const cx = R() * W, cy = 20 + R() * (H - 40), r = 8 + R() * 20; x.fillStyle = c2; circle(cx, cy, r); x.fillStyle = shade(c2, 0.25); circle(cx - r * 0.2, cy - r * 0.2, r * 0.6); } break;
    case 'stars': for (let i = 0; i < 30; i++) starPath(x, R() * W, R() * H, 6 + R() * 10); break;
    case 'galaxy': for (let i = 0; i < 6; i++) { const cx = R() * W, cy = R() * H, g2 = x.createRadialGradient(cx, cy, 0, cx, cy, 80); g2.addColorStop(0, i % 2 ? '#5ad6ff' : c2); g2.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g2; x.fillRect(cx - 80, cy - 80, 160, 160); } x.fillStyle = '#fff'; for (let i = 0; i < 120; i++) circle(R() * W, R() * H, R() * 2 + 0.5); break;
    case 'rays': for (let k = 0; k < 16; k++) { x.globalAlpha = 0.6; x.beginPath(); x.moveTo(k * 32, 0); x.lineTo(k * 32 + 16, H); x.lineTo(k * 32 + 32, 0); x.fill(); } x.globalAlpha = 1; break;
    case 'trail': x.lineWidth = 8; for (let i = 0; i < 20; i++) { const cx = R() * W, cy = R() * H; x.globalAlpha = 0.5 + R() * 0.5; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx - 60, cy + 30); x.stroke(); circle(cx, cy, 7); } x.globalAlpha = 1; break;
    case 'sparkle': for (let i = 0; i < 26; i++) { const cx = R() * W, cy = R() * H, r = 8 + R() * 10; x.fillStyle = i % 3 ? c2 : '#fff59a'; x.beginPath(); x.moveTo(cx, cy - r); x.quadraticCurveTo(cx, cy, cx + r, cy); x.quadraticCurveTo(cx, cy, cx, cy + r); x.quadraticCurveTo(cx, cy, cx - r, cy); x.quadraticCurveTo(cx, cy, cx, cy - r); x.fill(); } break;
    case 'legend': x.fillStyle = '#ff2bd6'; for (let k = 0; k < 3; k++) x.fillRect(0, 50 + k * 70, W, 10); for (let i = 0; i < 14; i++) { const cx = i * W / 14 + 18, cy = 85 + (i % 2) * 70; x.fillStyle = RB[i % 7]; x.beginPath(); x.moveTo(cx, cy - 14); x.lineTo(cx + 10, cy); x.lineTo(cx, cy + 14); x.lineTo(cx - 10, cy); x.fill(); } break;
  }
  eggTexCache.set(b, cv);
  return cv;
}
function starPath(x, cx, cy, r) { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, rr = i % 2 ? r * 0.45 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.fill(); }
function shade(hex, k) { const c = new THREE.Color(hex); return '#' + (k < 0 ? c.lerp(new THREE.Color('#000'), -k) : c.lerp(new THREE.Color('#fff'), k)).getHexString(); }

// трещины на яйце: level 1, 2
export function crackCanvas(b, level, seed = 1) {
  const src = eggCanvas(b), cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height;
  const x = cv.getContext('2d'); x.drawImage(src, 0, 0);
  const R = rnd(seed * 31 + 7), H = cv.height, W = cv.width;
  const n = level === 1 ? 3 : 7;
  for (let k = 0; k < n; k++) {
    let cx = (k / n) * W + R() * 40, cy = H * (0.45 + (R() - 0.5) * 0.15);
    const pts = [[cx, cy]];
    for (let j = 0; j < 5 + level * 2; j++) { cx += 10 + R() * 22; cy += (R() - 0.5) * 34; pts.push([cx, cy]); }
    for (const [lw, col] of [[7, 'rgba(255,255,255,0.8)'], [4, '#2a1a10']]) {
      x.lineWidth = lw; x.strokeStyle = col; x.lineJoin = 'miter'; x.beginPath(); pts.forEach(([a, c], i) => i ? x.lineTo(a, c) : x.moveTo(a, c)); x.stroke();
    }
  }
  return cv;
}
// маски половинок (зубчатый край)
function halfMask(bottom) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
  const x = cv.getContext('2d'); x.fillStyle = bottom ? '#000' : '#fff'; x.fillRect(0, 0, 256, 128);
  x.fillStyle = bottom ? '#fff' : '#000'; x.beginPath(); x.moveTo(0, 128);
  for (let i = 0; i <= 16; i++) x.lineTo(i * 16, 128 * (1 - 0.51) + (i % 2 ? -7 : 7));
  x.lineTo(256, 128); x.closePath(); x.fill();
  const t = new THREE.CanvasTexture(cv); return t;
}
const MASK = { bottom: null, top: null };
export function makeEgg(b) {
  const tex = new THREE.CanvasTexture(eggCanvas(b)); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const B = BIOMES[b];
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: B.metal ? 0.4 : 0.05 });
  if (B.glow) { mat.emissive.set('#ffffff'); mat.emissiveMap = tex; mat.emissiveIntensity = B.glow * 1.4; }
  const mesh = new THREE.Mesh(EGG_GEO.full, mat); mesh.castShadow = true;
  const g = new THREE.Group(); g.add(mesh);
  g.userData = { mesh, mat, tex, b };
  return g;
}
// ещё одно яйцо с тем же видом (для броска 3 и 10 яиц): общий материал — меняет цвет и трескается вместе с главным
export function eggTwin(egg) {
  const u = egg.userData, mesh = new THREE.Mesh(u.mesh.geometry, u.mat); mesh.castShadow = true;
  const g = new THREE.Group(); g.add(mesh);
  g.userData = { mesh, mat: u.mat, tex: u.tex, b: u.b, twin: true };
  return g;
}
export function setEggBiome(egg, b) {
  const u = egg.userData; if (u.b === b) return;
  u.tex.dispose();
  const tex = new THREE.CanvasTexture(eggCanvas(b)); tex.colorSpace = THREE.SRGBColorSpace;
  const B = BIOMES[b];
  u.mat.map = tex; u.mat.emissiveMap = B.glow ? tex : null; u.mat.emissive.set(B.glow ? '#ffffff' : '#000000'); u.mat.emissiveIntensity = (B.glow || 0) * 1.4; u.mat.metalness = B.metal ? 0.4 : 0.05;
  u.mat.needsUpdate = true; u.tex = tex; u.b = b;
}
export function crackEgg(egg, level) {
  const u = egg.userData;
  const tex = new THREE.CanvasTexture(crackCanvas(u.b, level, level)); tex.colorSpace = THREE.SRGBColorSpace;
  u.mat.map = tex; if (u.mat.emissiveMap) u.mat.emissiveMap = tex; u.mat.needsUpdate = true; u.tex.dispose(); u.tex = tex;
}
// разделить яйцо на две половинки (верх улетает)
export function splitEgg(egg) {
  const u = egg.userData;
  if (!MASK.bottom) { MASK.bottom = halfMask(true); MASK.top = halfMask(false); }
  const mk = (geo, mask) => {
    const m = u.mat.clone(); m.alphaMap = mask; m.alphaTest = 0.5; m.side = THREE.FrontSide;
    const outer = new THREE.Mesh(geo, m); outer.castShadow = true;
    const inner = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#fff8ec', side: THREE.BackSide, alphaMap: mask, alphaTest: 0.5, roughness: 0.8 }));
    const g = new THREE.Group(); g.add(outer, inner); return g;
  };
  const bottom = mk(EGG_GEO.bottom, MASK.bottom), top = mk(EGG_GEO.top, MASK.top);
  u.mesh.visible = false;
  egg.add(bottom, top);
  return { bottom, top };
}

// ---------- эффекты на яйце: видно, кто внутри ----------
// изумрудный, золотой, алмазный — свечение своего цвета, кольцо и искорки; Админ Пэт — радуга;
// аура — кольцо и луч, как у питомца с аурой; обычный питомец — без эффекта
const eggFxSet = new Set();
let GLOW_TEX = null, SPARK_TEX = null;
function glowTex() {
  if (GLOW_TEX) return GLOW_TEX;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return (GLOW_TEX = new THREE.CanvasTexture(c));
}
function sparkTex() {
  if (SPARK_TEX) return SPARK_TEX;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 14); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  x.fillStyle = '#fff'; x.beginPath(); x.moveTo(32, 3); x.quadraticCurveTo(35, 29, 61, 32); x.quadraticCurveTo(35, 35, 32, 61); x.quadraticCurveTo(29, 35, 3, 32); x.quadraticCurveTo(29, 29, 32, 3); x.fill();
  return (SPARK_TEX = new THREE.CanvasTexture(c));
}
export function eggFx(egg, r, a = -1) {
  eggFxOff(egg);
  const grp = new THREE.Group(), u = { r, t: Math.random() * 6, sp: [], k: 1.5 + r * 0.25 };
  if (r > 0) {
    const col = new THREE.Color(RARITY[r].color), add = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false };
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: col, opacity: 0.75, ...add }));
    glow.scale.setScalar(u.k); glow.position.y = 0.5; grp.add(glow); u.glow = glow;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.6, 40), new THREE.MeshBasicMaterial({ color: col, opacity: 0.85, side: THREE.DoubleSide, ...add }));
    ring.rotation.x = -PI / 2; ring.position.y = 0.04; grp.add(ring); u.ring = ring;
    const orbit = new THREE.Group(); grp.add(orbit); u.orbit = orbit;
    const n = [0, 7, 10, 14, 18][r];
    for (let k = 0; k < n; k++) {
      const c = r === 4 ? new THREE.Color().setHSL(k / n, 1, 0.6) : k % 3 === 0 ? new THREE.Color('#ffffff') : col;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex(), color: c, ...add }));
      const t = k / n * PI * 2, R = 0.6 + (k % 2) * 0.13;
      s.position.set(Math.cos(t) * R, 0.12 + ((k * 0.618) % 1) * 0.95, Math.sin(t) * R); s.scale.setScalar(0.17 + (k % 3) * 0.05);
      orbit.add(s); u.sp.push({ s, ph: k * 1.7 });
    }
  }
  grp.userData = u; egg.add(grp); egg.userData.fx = grp; eggFxSet.add(grp);
  if (a >= 0 && AURAS[a]) { egg.userData.h = 1; addAura(egg, a); }
}
export function eggFxOff(egg) {
  const u = egg.userData;
  if (u.fx) { egg.remove(u.fx); eggFxSet.delete(u.fx); u.fx = null; }
  if (u.aura) { egg.remove(u.aura); auraSet.delete(u.aura); u.aura = null; }
}
// яйцо в загоне (пока идёт таймер): у яиц одного вида общий материал — их бывает много
const penEggMats = new Map();
export function penEgg(b) {
  if (!penEggMats.has(b)) { const e = makeEgg(b); penEggMats.set(b, e.userData.mat); }
  const mat = penEggMats.get(b), mesh = new THREE.Mesh(EGG_GEO.full, mat); mesh.castShadow = true;
  const g = new THREE.Group(); g.add(mesh); g.userData = { mesh, mat, b, pen: true };
  return g;
}
function updateEggFx(dt, time) {
  for (const x of eggFxSet) {
    if (!inScene(x)) { eggFxSet.delete(x); continue; }
    const u = x.userData; u.t += dt;
    if (u.glow) { u.glow.material.opacity = 0.55 + Math.sin(u.t * 3) * 0.2; u.glow.scale.setScalar(u.k * (1 + Math.sin(u.t * 2) * 0.07)); }
    if (u.ring) u.ring.scale.setScalar(1 + Math.sin(u.t * 3) * 0.09);
    if (u.orbit) { u.orbit.rotation.y += dt * (0.8 + u.r * 0.3); for (const p of u.sp) p.s.material.opacity = 0.45 + 0.55 * Math.abs(Math.sin(u.t * 4 + p.ph)); }
    if (u.r === 4 && u.glow) { const h = (time * 0.25) % 1; u.glow.material.color.setHSL(h, 1, 0.6); u.ring.material.color.setHSL((h + 0.33) % 1, 1, 0.6); }
  }
}

// ---------- забор загона ----------
export const GATE_W = 2.4; // ширина входа в загон
// gate: +1 — вход на стороне +z, -1 — на стороне -z, 0 — без входа
export function buildFence(L, half, gate = 0) {
  const F = FENCES[L], P = new Parts(), h = F.h;
  const c1 = F.c1, rail = (k) => F.c2 === 'rainbow' ? RB[k % RB.length] : F.c2, glowR = F.glowRail ? 'g:' : '';
  const step = F.dense ? 0.5 : 1.25;
  const g2 = GATE_W / 2;
  let sides = [[[-half, -half], [half, -half]], [[half, -half], [half, half]], [[half, half], [-half, half]], [[-half, half], [-half, -half]]];
  const ends = [];
  if (gate) {
    const k = gate > 0 ? 2 : 0, [[ax, az], [bx, bz]] = sides[k], sx = Math.sign(bx - ax);
    sides = sides.filter((_, i) => i !== k);
    sides.push([[ax, az], [-sx * g2, az]], [[sx * g2, bz], [bx, bz]]);
    ends.push([-sx * g2, az], [sx * g2, bz]);
    // столбы входа повыше и перекладина-арка
    for (const [x, z] of ends) { P.cyl(c1, [x, (h + 0.7) / 2, z], 0.1, 0.12, h + 0.7, null, 8); P.sph((F.glowTop ? 'g:' : '') + (F.c3 || F.c2 === 'rainbow' ? (F.c3 || '#ffd23f') : F.c2), [x, h + 0.78, z], 0.15, null, 8); }
    P.box(F.c2 === 'rainbow' ? '#ffd23f' : F.c2, [0, h + 0.6, az], [GATE_W + 0.2, 0.16, 0.16]);
  }
  for (const [[ax, az], [bx, bz]] of sides) {
    const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / step)), ang = Math.atan2(bx - ax, bz - az);
    for (let i = 0; i < n; i++) {
      const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      post(P, F, x, z, h, ang);
    }
    const mx = (ax + bx) / 2, mz = (az + bz) / 2;
    if (F.wall) {
      P.box(c1, [mx, h * 0.38, mz], [0.24, h * 0.76, len], [0, ang, 0]);
      P.box(F.c2, [mx, h * 0.8, mz], [0.32, 0.1, len + 0.1], [0, ang, 0]);
    }
    for (let k = 0; k < F.rails; k++) {
      const y = F.rails === 1 ? h * 0.6 : h * (0.28 + 0.55 * k / (F.rails - 1));
      if (F.laser) P.box('g:' + F.c2, [mx, y, mz], [0.03, 0.03, len], [0, ang, 0]);
      else if (F.post === 'round' || F.post === 'candy' || F.post === 'cloud') P.seg(glowR + rail(k), [ax, y, az], [bx, y, bz], 0.04, 0.04, 6);
      else P.box(glowR + rail(k), [mx, y, mz], [0.06, 0.08, len], [0, ang, 0]);
    }
  }
  const geo = P.build((r, n, out) => out.set(r));
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: F.metal ? 0.3 : 0.75, metalness: F.metal || 0 });
  if (F.glow) { mat.emissive.set(F.c2 === 'rainbow' ? '#ffffff' : F.c2); mat.emissiveIntensity = F.glow; }
  const mesh = new THREE.Mesh(geo, [mat, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), mat]);
  mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}
function post(P, F, x, z, h, ang) {
  const c1 = F.c1, c3 = F.c3 || F.c2;
  switch (F.post) {
    case 'box': P.box(c1, [x, h / 2, z], [0.14, h, 0.14]); break;
    case 'picket': P.box(c1, [x, h * 0.45, z], [0.13, h * 0.9, 0.05], [0, ang + PI / 2, 0]); P.cone(c1, [x, h * 0.95, z], 0.095, 0.14, [0, ang + PI / 4, 0], 4, [1, 1, 0.4]); break;
    case 'stone': P.box(c1, [x, h / 2, z], [0.3, h, 0.3]); P.box(F.c2, [x, h + 0.04, z], [0.36, 0.08, 0.36]); break;
    case 'round': P.cyl(c1, [x, h / 2, z], 0.07, 0.08, h, null, 8); break;
    case 'crystal': P.gem(c1, [x, h * 0.5, z], 0.12, h * 1.1, [0, ang, 0], 6); break;
    case 'candy': for (let k = 0; k < 5; k++) P.cyl(k % 2 ? F.c2 : c1, [x, h * (k + 0.5) / 5, z], 0.075, 0.075, h / 5, null, 8); break;
    case 'cloud': P.sph(c1, [x, h * 0.35, z], 0.2, null, 8); P.sph(c1, [x, h * 0.7, z], 0.16, null, 8); break;
  }
  switch (F.top) {
    case 'ball': P.sph((F.glowTop ? 'g:' : '') + c3, [x, h + 0.08, z], 0.1, null, 8); break;
    case 'spike': P.cone(F.c2, [x, h + 0.1, z], 0.06, 0.22, null, 5); break;
    case 'cap': P.box(F.c2, [x, h + 0.04, z], [0.22, 0.08, 0.22]); break;
    case 'flame': P.cone('g:#ff7a1f', [x, h + 0.16, z], 0.09, 0.3, null, 6); P.cone('g:#ffd23f', [x, h + 0.12, z], 0.05, 0.18, null, 6); break;
    case 'star': P.star('g:' + c3, [x, h + 0.18, z], 0.14, [0, ang, 0]); break;
    case 'crown': P.cyl('#ffcc33', [x, h + 0.06, z], 0.11, 0.12, 0.1, null, 8); for (let k = 0; k < 4; k++) P.cone('#ffcc33', [x + Math.cos(k * PI / 2) * 0.09, h + 0.15, z + Math.sin(k * PI / 2) * 0.09], 0.03, 0.08, null, 4); P.sph('g:#ff2b4a', [x, h + 0.2, z], 0.04); break;
  }
}
export function penFloor(L, half) {
  const F = FENCES[L];
  const c = new THREE.Color('#9bd36a').lerp(new THREE.Color(F.c2 === 'rainbow' ? '#ffd6f5' : F.c2), 0.18);
  const m = new THREE.Mesh(new THREE.BoxGeometry(half * 2, 0.06, half * 2), new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 }));
  m.position.y = 0.03; m.receiveShadow = true;
  return m;
}

// ---------- беговая дорожка ----------
export function buildTreadmill(L) {
  const T = TREADMILLS[L], P = new Parts(), g = new THREE.Group();
  const len = 2.7 + L * 0.03, w = 1.2 + L * 0.01;
  const c3 = (k = 0) => T.c3 === 'rainbow' ? RB[k % RB.length] : T.c3;
  P.box(T.c1, [0, 0.13, 0], [w, 0.26, len]);
  for (const sx of [-1, 1]) {
    P.box(T.c2, [sx * (w / 2 - 0.07), 0.3, 0], [0.14, 0.08, len]);
    P.cyl(T.c1, [sx * (w / 2 - 0.08), 0.8, len / 2 - 0.22], 0.045, 0.055, 1.2, [-0.18, 0, 0]);
    P.seg(c3(), [sx * (w / 2 - 0.08), 1.18, len / 2 - 0.15], [sx * (w / 2 - 0.08), 1.08, len / 2 - 0.85], 0.03);
    P.sph(c3(1), [sx * (w / 2 - 0.08), 1.08, len / 2 - 0.85], 0.04);
  }
  const cc = [0, 1.36, len / 2 - 0.1];
  P.box(T.c2, cc, [w * 0.82, 0.36, 0.12], [0.5, PI, 0]);
  switch (T.deco) {
    case 'stripe': for (const sx of [-1, 1]) P.box(T.c3, [sx * (w / 2 + 0.005), 0.15, 0], [0.01, 0.07, len * 0.9]); break;
    case 'fins': for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) P.box(T.c3, [sx * (w / 2 + 0.06), 0.18, -len / 2 + 0.4 + k * 0.4], [0.12, 0.2, 0.06], [0, 0, sx * 0.4]); break;
    case 'neon': for (const sx of [-1, 1]) { P.box('g:' + T.c3, [sx * (w / 2 + 0.01), 0.03, 0], [0.03, 0.04, len]); P.box('g:' + T.c3, [sx * (w / 2 + 0.01), 0.25, 0], [0.03, 0.03, len]); } P.box('g:' + T.c3, [0, 0.03, -len / 2 - 0.01], [w, 0.04, 0.03]); break;
    case 'ice': for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) P.gem('g:#bff2ff', [sx * w / 2, 0.35, sz * len / 2.2], 0.08, 0.45, [0, 0, sx * 0.3]); break;
    case 'flames': for (let k = -1; k <= 1; k++) { P.cone('g:#ff7a1f', [k * 0.35, 0.3, -len / 2 - 0.15], 0.12, 0.45, [-PI / 2 - 0.3, 0, 0], 6); P.cone('g:#ffd23f', [k * 0.35, 0.3, -len / 2 - 0.1], 0.07, 0.28, [-PI / 2 - 0.3, 0, 0], 6); } break;
    case 'gold': for (const sx of [-1, 1]) P.box(T.c3, [sx * (w / 2 + 0.01), 0.13, 0], [0.02, 0.2, len * 0.95]); P.sph(T.c3, [0, 1.62, len / 2 - 0.02], 0.08); break;
    case 'candy': for (let k = 0; k < 7; k++) for (const sx of [-1, 1]) P.box(k % 2 ? '#ffffff' : '#ff4a6a', [sx * (w / 2 + 0.005), 0.13, -len / 2 + (k + 0.5) * len / 7], [0.01, 0.24, len / 7]); break;
    case 'wings': for (const sx of [-1, 1]) { P.sph(T.c1, [sx * (w / 2 + 0.35), 0.45, -0.2], [0.42, 0.04, 0.24], [0, sx * 0.2, sx * 0.5]); P.sph(T.c3, [sx * (w / 2 + 0.5), 0.6, -0.35], [0.3, 0.035, 0.16], [0, sx * 0.2, sx * 0.7]); } break;
    case 'crystal': P.gem('g:' + T.c3, [0, 1.72, len / 2 - 0.05], 0.09, 0.4); for (const sx of [-1, 1]) P.gem('g:' + T.c3, [sx * (w / 2), 0.4, -len / 2 + 0.2], 0.08, 0.38, [0, 0, sx * 0.3]); break;
    case 'rocket': for (const sx of [-1, 1]) { P.cyl(T.c1, [sx * (w / 2 + 0.12), 0.3, -len / 2 + 0.3], 0.14, 0.14, 0.7, [PI / 2, 0, 0], 12); P.cone(T.c3, [sx * (w / 2 + 0.12), 0.3, -len / 2 + 0.75], 0.14, 0.2, [PI / 2, 0, 0], 12); P.cone('g:#ffd23f', [sx * (w / 2 + 0.12), 0.3, -len / 2 - 0.15], 0.1, 0.3, [-PI / 2, 0, 0], 8); } break;
    case 'rainbow': for (let k = 0; k < 6; k++) for (const sx of [-1, 1]) P.box('g:' + RB[k], [sx * (w / 2 + 0.005), 0.03 + k * 0.04, 0], [0.012, 0.035, len]); break;
    case 'admin': crown(P, [0, 1.58, len / 2 - 0.1], 0.4, 1.3); for (let k = 0; k < 6; k++) for (const sx of [-1, 1]) P.box('g:' + RB[k], [sx * (w / 2 + 0.005), 0.03 + k * 0.04, 0], [0.012, 0.035, len]); for (const sx of [-1, 1]) P.sph('#ffe680', [sx * (w / 2 + 0.4), 0.5, -0.2], [0.45, 0.04, 0.25], [0, sx * 0.2, sx * 0.5]); break;
  }
  const geo = P.build((r, n, out) => out.set(r));
  const metal = T.deco === 'gold' || T.deco === 'admin' ? 0.8 : 0.25;
  const body = new THREE.Mesh(geo, [new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: metal }), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), new THREE.MeshStandardMaterial({ vertexColors: true })]);
  body.castShadow = true; body.receiveShadow = true;
  g.add(body);
  // лента
  const bc = document.createElement('canvas'); bc.width = 32; bc.height = 64;
  const bx = bc.getContext('2d'); bx.fillStyle = T.c2; bx.fillRect(0, 0, 32, 64); bx.fillStyle = 'rgba(255,255,255,0.18)'; bx.fillRect(0, 0, 32, 10);
  const bt = new THREE.CanvasTexture(bc); bt.wrapS = bt.wrapT = THREE.RepeatWrapping; bt.repeat.set(1, len / 0.35); bt.colorSpace = THREE.SRGBColorSpace;
  const belt = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.3, len - 0.3), new THREE.MeshStandardMaterial({ map: bt, roughness: 0.9 }));
  belt.rotation.x = -PI / 2; belt.position.y = 0.262; belt.receiveShadow = true;
  g.add(belt);
  // экран
  const sc = document.createElement('canvas'); sc.width = 256; sc.height = 96;
  const st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.74, 0.27), new THREE.MeshBasicMaterial({ map: st, toneMapped: false }));
  const n = new THREE.Vector3(0, Math.sin(0.5), -Math.cos(0.5));
  screen.position.set(cc[0] + n.x * 0.065, cc[1] + n.y * 0.065, cc[2] + n.z * 0.065);
  screen.rotation.set(0.5, PI, 0);
  g.add(screen);
  g.userData = { belt, beltTex: bt, screen, screenCanvas: sc, screenTex: st, len, w, level: L };
  drawScreen(g, 0, 0);
  return g;
}
export function drawScreen(tm, kmh, gain) {
  const u = tm.userData, x = u.screenCanvas.getContext('2d');
  x.fillStyle = '#0b1220'; x.fillRect(0, 0, 256, 96);
  x.fillStyle = '#00ffb0'; x.font = 'bold 44px Nunito, Arial, sans-serif'; x.textAlign = 'center';
  x.fillText(Math.round(kmh) + ' км/ч', 128, 52);
  x.fillStyle = '#ffd23f'; x.font = 'bold 24px Nunito, Arial, sans-serif';
  x.fillText(gain > 0 ? '+' + gain + ' силы/с' : 'Встань и беги!', 128, 84);
  u.screenTex.needsUpdate = true;
}

// ---------- герой ----------
export function makeCharacter(shirt = '#3fa9f5', hair = '#5a3515') {
  const cols = { shirt, skin: '#ffd3b0', pants: '#33427a', shoe: '#2b2b33', hair, eye: '#1b1b22', white: '#ffffff', pink: '#ff9aa8', dark: '#3a2626' };
  const colorOf = (r, n, out) => out.set(cols[r] || '#ff00ff');
  const mk = (P) => { const m = new THREE.Mesh(P.build(colorOf), [new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }), new THREE.MeshBasicMaterial({ vertexColors: true }), new THREE.MeshStandardMaterial({ vertexColors: true })]); m.castShadow = true; return m; };
  const g = new THREE.Group();
  const B = new Parts();
  B.sph('shirt', [0, 0.88, 0], [0.3, 0.34, 0.24], null, 14);
  B.sph('pants', [0, 0.66, 0], [0.27, 0.14, 0.21]);
  const hc = [0, 1.42, 0.02];
  B.sph('skin', hc, [0.34, 0.32, 0.31], null, 16);
  B.sph('hair', [0, 1.52, -0.03], [0.36, 0.26, 0.33], null, 14);
  B.sph('hair', [0.12, 1.56, 0.18], [0.16, 0.1, 0.12], [0.3, 0, -0.3]);
  const F = { c: hc, rx: 0.34, ry: 0.32, rz: 0.31 };
  for (const sx of [-1, 1]) {
    const p = onFace(F, sx * 0.34, -0.02, -0.05);
    B.sph('white', p, [0.075, 0.085, 0.05]);
    B.sph('eye', [p[0], p[1] - 0.005, p[2] + 0.03], [0.05, 0.058, 0.035]);
    B.sph('white', [p[0] + sx * 0.015, p[1] + 0.025, p[2] + 0.06], 0.017);
    B.sph('pink', onFace(F, sx * 0.55, -0.3, -0.05), [0.05, 0.03, 0.02]);
  }
  B.tor('dark', onFace(F, 0, -0.38, 0.01), 0.05, 0.012, [0, 0, PI], PI, 10);
  const body = mk(B); g.add(body);
  const limb = (role, hand, x, y) => {
    const piv = new THREE.Group(); piv.position.set(x, y, 0);
    const P = new Parts();
    if (hand) { P.cyl(role, [0, -0.2, 0], 0.075, 0.07, 0.4); P.sph('skin', [0, -0.42, 0], 0.08); }
    else { P.cyl(role, [0, -0.26, 0], 0.095, 0.09, 0.52); P.sph('shoe', [0, -0.53, 0.05], [0.11, 0.07, 0.15]); }
    piv.add(mk(P)); g.add(piv); return piv;
  };
  const armL = limb('shirt', true, -0.34, 1.08), armR = limb('shirt', true, 0.34, 1.08);
  armL.rotation.z = -0.18; armR.rotation.z = 0.18;
  const legL = limb('pants', false, -0.13, 0.6), legR = limb('pants', false, 0.13, 0.6);
  g.userData = { armL, armR, legL, legR, body, t: 0 };
  return g;
}
// a: 0 стоит, 1 идёт, 2 бежит, 3 бросает
export function animateCharacter(ch, dt, a, k = 1) {
  const u = ch.userData; u.t += dt * (a === 2 ? 14 : 9) * k;
  if (a === 4) { u.legL.rotation.x = u.legR.rotation.x = -1.45; u.armL.rotation.x = u.armR.rotation.x = -0.35; u.body.position.y = 0; return; } // сидит на лавочке
  const sw = a === 1 ? 0.7 : a === 2 ? 1.05 : 0;
  const s = Math.sin(u.t) * sw;
  u.legL.rotation.x = s; u.legR.rotation.x = -s;
  if (a === 3) { u.armL.rotation.x = -2.8; u.armR.rotation.x = -2.8; }
  else { u.armL.rotation.x = -s * 0.9; u.armR.rotation.x = s * 0.9; }
  u.body.position.y = a ? Math.abs(Math.cos(u.t)) * 0.05 * sw : Math.sin(u.t * 0.3) * 0.01;
}

// ---------- надписи ----------
export function textSprite(text, color = '#ffffff', size = 1, bg = 'rgba(0,0,0,0.35)') {
  const cv = document.createElement('canvas'), x = cv.getContext('2d');
  const fs = 56; x.font = `900 ${fs}px Nunito, Arial, sans-serif`;
  const w = Math.ceil(x.measureText(text).width) + 40; cv.width = w; cv.height = fs + 28;
  x.font = `900 ${fs}px Nunito, Arial, sans-serif`;
  if (bg) { x.fillStyle = bg; roundRect(x, 0, 0, w, cv.height, 22); x.fill(); }
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 8; x.strokeStyle = 'rgba(0,0,0,0.55)';
  x.strokeText(text, w / 2, cv.height / 2 + 2); x.fillStyle = color; x.fillText(text, w / 2, cv.height / 2 + 2);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: true, transparent: true }));
  sp.scale.set(w / cv.height * 0.42 * size, 0.42 * size, 1);
  return sp;
}
function roundRect(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }

// табличка у загона
export function makeSign(text, color = '#ffffff') {
  const g = new THREE.Group(), P = new Parts();
  for (const sx of [-1, 1]) P.cyl('#8b5a2b', [sx * 1.0, 0.7, 0], 0.06, 0.07, 1.4);
  P.box('#a8743f', [0, 1.3, 0], [2.4, 0.7, 0.1]);
  const m = new THREE.Mesh(P.build((r, n, o) => o.set(r)), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }));
  m.castShadow = true; g.add(m);
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 140;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2.25, 0.6), new THREE.MeshBasicMaterial({ map: tex }));
  face.position.set(0, 1.3, 0.056); g.add(face);
  const back = face.clone(); back.rotation.y = PI; back.position.z = -0.056; g.add(back);
  g.userData = { cv, tex };
  setSign(g, text, color);
  return g;
}
export function setSign(sign, text, color = '#ffffff') {
  const { cv, tex } = sign.userData, x = cv.getContext('2d');
  x.fillStyle = '#6b4020'; x.fillRect(0, 0, 512, 140);
  x.fillStyle = '#7d4e28'; x.fillRect(8, 8, 496, 124);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  let fs = 60; x.font = `900 ${fs}px Nunito, Arial, sans-serif`;
  while (x.measureText(text).width > 470 && fs > 24) { fs -= 4; x.font = `900 ${fs}px Nunito, Arial, sans-serif`; }
  x.lineWidth = 8; x.strokeStyle = 'rgba(0,0,0,0.5)'; x.strokeText(text, 256, 74); x.fillStyle = color; x.fillText(text, 256, 74);
  tex.needsUpdate = true;
}

// ---------- ларёк со следами ----------
// ларёк: kind 'trail' — следы (розовый), 'sell' — продажа питомцев (зелёный)
export function makeStall(kind = 'trail') {
  if (kind === 'fuse') return makeFuser();
  if (kind === 'gift') return makeGiftHill();
  const P = new Parts(), g = new THREE.Group(), sell = kind === 'sell';
  const col = sell ? '#2ecc71' : '#ff4a7a', col2 = sell ? '#1e9c52' : '#d92f5e', title = sell ? 'ПРОДАТЬ ПИТОМЦЕВ' : 'ЛАРЁК СЛЕДОВ';
  // помост из досок со ступеньками
  P.box('#a8743f', [0, 0.12, 0.2], [4.8, 0.24, 3.8]);
  P.box('#8b5a2b', [0, 0.06, 2.35], [3.0, 0.12, 0.6]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) P.cyl('#6b4020', [sx * 2.3, 0.12, 0.2 + sz * 1.8], 0.14, 0.14, 0.26, null, 8);
  // домик
  P.box('#f6e7cb', [0, 1.2, -0.25], [4.2, 2.0, 2.5]);
  P.box(col, [0, 0.42, -0.25], [4.24, 0.36, 2.54]);                   // цветная полоса снизу
  P.box('#7a4a22', [0, 2.24, -0.25], [4.4, 0.12, 2.7]);
  // прилавок
  P.box('#8b5a2b', [0, 1.02, 1.32], [3.9, 0.14, 0.62]);
  P.box('#b07a45', [0, 0.6, 1.25], [3.8, 0.84, 0.34]);
  for (let k = 0; k < 5; k++) P.box(k % 2 ? col : '#ffffff', [-1.52 + k * 0.76, 0.62, 1.43], [0.7, 0.5, 0.03]);
  // столбы с фонарями
  for (const sx of [-1, 1]) {
    P.cyl('#6b4020', [sx * 2.05, 1.5, 1.62], 0.09, 0.11, 3.0, null, 8);
    P.box('#3a2a1a', [sx * 2.05, 3.08, 1.62], [0.34, 0.06, 0.34]);
    P.box('q:#fff4c2', [sx * 2.05, 3.3, 1.62], [0.26, 0.36, 0.26]);
    P.sph('g:#ffd86b', [sx * 2.05, 3.3, 1.62], 0.1, null, 8);
    P.cone('#3a2a1a', [sx * 2.05, 3.58, 1.62], 0.24, 0.22, null, 4);
    // цветы в горшках
    P.cyl('#c0603a', [sx * 2.55, 0.42, 1.2], 0.26, 0.2, 0.36, null, 10);
    P.sph('#3fa34d', [sx * 2.55, 0.75, 1.2], [0.32, 0.26, 0.32], null, 8);
    for (let k = 0; k < 4; k++) P.sph(['#ff5a8a', '#ffd23f', '#ffffff', '#b07bff'][k], [sx * 2.55 + Math.cos(k * 1.6) * 0.22, 0.92, 1.2 + Math.sin(k * 1.6) * 0.22], 0.08, null, 6);
  }
  // полосатый навес с фестонами
  for (let k = 0; k < 8; k++) P.box(k % 2 ? '#ffffff' : col, [-1.9 + k * 0.543 + 0.27, 2.85, 1.0], [0.543, 0.08, 1.7], [0.32, 0, 0]);
  for (let k = 0; k < 8; k++) P.sph(k % 2 ? '#ffffff' : col, [-1.9 + k * 0.543 + 0.27, 2.5, 1.86], [0.27, 0.2, 0.06], null, 10);
  P.box(col2, [0, 2.3, -0.25], [4.45, 0.22, 2.75]);
  // гирлянда лампочек по краю навеса
  for (let k = 0; k <= 12; k++) { const t = k / 12, x = -2.0 + t * 4.0, y = 2.32 - Math.sin(t * PI * 3) ** 2 * 0.16; P.sph('g:' + RB[k % 7], [x, y, 1.97], 0.075, null, 8); }
  // вывеска в рамке над навесом
  P.box('#6b4020', [0, 3.55, 0.35], [3.9, 0.95, 0.12]);
  P.box(col, [0, 3.55, 0.42], [3.7, 0.78, 0.04]);
  for (const sx of [-1, 1]) P.star('g:#ffe14d', [sx * 1.7, 4.1, 0.43], 0.16);
  // полки сзади
  for (let r = 0; r < 2; r++) P.box('#8b5a2b', [0, 1.35 + r * 0.55, -1.32], [3.6, 0.06, 0.4]);
  if (sell) {
    // монеты, весы, сундук с золотом и доска с ценами
    for (let k = 0; k < 5; k++) for (let h = 0; h < 3 + (k % 3); h++) P.cyl('#ffcc33', [-1.5 + k * 0.14, 1.12 + h * 0.04, 1.4], 0.12, 0.12, 0.035, null, 14);
    P.cyl('#9aa3b5', [0.5, 1.4, 1.38], 0.03, 0.03, 0.62); P.box('#9aa3b5', [0.5, 1.7, 1.38], [0.9, 0.04, 0.04]);
    for (const sx of [-1, 1]) P.cyl('#c8cfdc', [0.5 + sx * 0.42, 1.52, 1.38], 0.16, 0.12, 0.06, null, 12);
    P.box('#8b4a1b', [1.45, 1.22, 1.35], [0.62, 0.34, 0.42]); P.box('#ffcc33', [1.45, 1.4, 1.35], [0.66, 0.04, 0.46]);
    for (let k = 0; k < 6; k++) P.sph('g:#ffd23f', [1.25 + (k % 3) * 0.2, 1.44 + Math.floor(k / 3) * 0.06, 1.3 + (k % 2) * 0.1], 0.07, null, 8);
    for (let k = 0; k < 6; k++) P.cyl('#ffcc33', [-1.4 + k * 0.56, 1.42 + (k % 2) * 0.55, -1.3], 0.1, 0.1, 0.18, null, 10);
    P.box('#2d3b2d', [0, 1.9, -1.48], [1.6, 0.8, 0.05]);
  } else {
    // банки со светящимися следами
    for (let r = 0; r < 2; r++) for (let k = 0; k < 6; k++) { const x = -1.45 + k * 0.58, y = 1.56 + r * 0.55; P.cyl('q:#e8f6ff', [x, y, -1.3], 0.15, 0.15, 0.36, null, 10); P.sph('g:' + RB[(k + r * 3) % 7], [x, y - 0.03, -1.3], [0.11, 0.14, 0.11], null, 8); P.cyl('#8b5a2b', [x, y + 0.21, -1.3], 0.16, 0.16, 0.06, null, 10); }
    for (let k = 0; k < 6; k++) P.sph('g:' + RB[k], [-1.6 + k * 0.64, 1.2, 1.42], 0.1, null, 8);
    P.tor('g:#ff7bff', [0.9, 1.25, 1.4], 0.16, 0.04, [PI / 2, 0, 0], PI * 2, 18);
  }
  const m = new THREE.Mesh(P.build((r, n, o) => o.set(r)), [new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.15, metalness: 0.1 })]);
  m.castShadow = true; m.receiveShadow = true; g.add(m);
  const sign = textSprite(title, '#fff36b', 2.2, sell ? 'rgba(30,156,82,0.95)' : 'rgba(255,74,122,0.95)');
  sign.position.set(0, 3.58, 0.6); g.add(sign);
  // над крышей крутится значок: золотая монета или радужное кольцо следа
  const I = new Parts();
  if (sell) { I.cyl('#ffcc33', [0, 0, 0], 0.55, 0.55, 0.12, [PI / 2, 0, 0], 28); I.cyl('#ffe680', [0, 0, 0.07], 0.42, 0.42, 0.02, [PI / 2, 0, 0], 28); I.cyl('#ffe680', [0, 0, -0.07], 0.42, 0.42, 0.02, [PI / 2, 0, 0], 28); I.star('#e0a800', [0, 0, 0.09], 0.24); I.star('#e0a800', [0, 0, -0.09], 0.24, [0, PI, 0]); }
  else for (let k = 0; k < 7; k++) I.tor(RB[k], [0, 0, 0], 0.62 - k * 0.07, 0.035, null, PI, 24);
  const icon = new THREE.Mesh(I.build((r, n, o) => o.set(r)), sell ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.7, emissive: '#5a3a00', emissiveIntensity: 0.4 }) : new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
  icon.position.set(0, 4.75, 0.35); g.add(icon);
  g.userData.anim = [{ o: icon, spin: 1.4, bob: 0.12, y: 4.75 }];
  animSet.add(g);
  return g;
}

// ---------- автомат слияния питомцев ----------
const fuserSet = new Set(), animSet = new Set();
export function makeFuser() {
  const P = new Parts(), g = new THREE.Group();
  // платформа со светящейся полосой и ступеньки
  P.box('#3b2470', [0, 0.16, 0], [4.8, 0.32, 3.8]);
  P.box('g:#ff7bff', [0, 0.33, 0], [4.84, 0.04, 3.84]);
  P.box('#4a2f8a', [0, 0.08, 2.25], [2.4, 0.16, 0.7]);
  // корпус
  P.box('#7b52d6', [0, 1.28, -0.35], [3.7, 1.86, 2.2]);
  P.box('#9b74f0', [0, 0.52, -0.35], [3.8, 0.34, 2.3]);
  P.box('#5e3bb8', [0, 2.26, -0.35], [3.95, 0.16, 2.4]);
  for (const sx of [-1, 1]) { P.box('#5e3bb8', [sx * 1.88, 1.3, 0.78], [0.14, 1.9, 0.14]); P.box('g:#7dffc6', [sx * 1.88, 1.3, 0.86], [0.05, 1.7, 0.03]); }
  // табло с пятью лампочками — до пяти питомцев
  P.box('#1c1240', [0, 1.5, 0.76], [2.9, 0.95, 0.06]);
  for (let k = 0; k < 5; k++) { P.cyl('#3a2a6a', [-1.1 + k * 0.55, 1.62, 0.8], 0.2, 0.2, 0.04, [PI / 2, 0, 0], 16); P.cyl('g:' + RB[k + 1], [-1.1 + k * 0.55, 1.62, 0.83], 0.15, 0.15, 0.04, [PI / 2, 0, 0], 16); }
  for (let k = 0; k < 9; k++) P.box('g:' + (k % 2 ? '#ff7bff' : '#7dffc6'), [-1.2 + k * 0.3, 1.2, 0.8], [0.18, 0.05, 0.02]);
  // лоток, куда выпадает питомец
  P.box('#ffcc33', [0, 0.66, 1.05], [1.7, 0.24, 0.75]);
  P.box('#3b2470', [0, 0.76, 0.87], [1.4, 0.08, 0.34]);
  P.box('g:#ffe14d', [0, 0.79, 1.42], [1.5, 0.04, 0.04]);
  // боковые колбы со светящейся жидкостью
  for (const sx of [-1, 1]) {
    P.cyl('#c8cfdc', [sx * 2.2, 0.45, -0.35], 0.42, 0.48, 0.3, null, 16);
    P.cyl('g:' + (sx < 0 ? '#7dffc6' : '#ff7bff'), [sx * 2.2, 1.3, -0.35], 0.3, 0.3, 1.4, null, 16);
    P.cyl('#c8cfdc', [sx * 2.2, 2.06, -0.35], 0.42, 0.36, 0.18, null, 16);
    P.seg('#9aa3b5', [sx * 2.2, 2.1, -0.35], [sx * 1.2, 2.7, -0.35], 0.09);
    P.seg('#9aa3b5', [sx * 1.2, 2.7, -0.35], [sx * 0.8, 2.72, -0.35], 0.09);
    P.sph('g:#ffe14d', [sx * 2.2, 2.25, -0.35], 0.09, null, 8);
    // воронки сверху — куда кладут питомцев
    P.cyl('#c8cfdc', [sx * 1.4, 2.55, 0.4], 0.2, 0.26, 0.4, null, 14);
    P.cone('#dfe4ee', [sx * 1.4, 2.95, 0.4], 0.46, 0.42, [PI, 0, 0], 14);
    // антенны с огоньками
    P.cyl('#9aa3b5', [sx * 1.7, 2.9, -1.2], 0.03, 0.03, 1.1, null, 6);
    P.sph('g:' + (sx < 0 ? '#ff4a7a' : '#2b8cff'), [sx * 1.7, 3.5, -1.2], 0.12, null, 10);
  }
  P.cyl('#c8cfdc', [0, 2.38, -0.35], 1.0, 1.1, 0.24, null, 28);         // основание колбы
  P.tor('g:#ff7bff', [0, 2.5, -0.35], 1.02, 0.05, [PI / 2, 0, 0], PI * 2, 36);
  for (let k = 0; k < 12; k++) { const t = k / 12 * PI * 2; P.sph('g:' + RB[k % 7], [Math.cos(t) * 1.06, 2.34, -0.35 + Math.sin(t) * 1.06], 0.06, null, 6); }
  const m = new THREE.Mesh(P.build((r, n, o) => o.set(r)), [new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.25 }), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), new THREE.MeshStandardMaterial({ vertexColors: true })]);
  m.castShadow = true; m.receiveShadow = true; g.add(m);
  // стеклянная колба
  const glass = new THREE.Mesh(new THREE.SphereGeometry(0.98, 32, 20, 0, PI * 2, 0, PI * 0.62), new THREE.MeshStandardMaterial({ color: '#d8f2ff', transparent: true, opacity: 0.3, roughness: 0.03, metalness: 0.2, depthWrite: false }));
  glass.position.set(0, 2.45, -0.35); g.add(glass);
  // внутри крутится вихрь из звёздочек
  const S2 = new Parts();
  for (let k = 0; k < 9; k++) { const t = k / 9 * PI * 2; S2.star(RB[k % 7], [Math.cos(t) * 0.52, 0.12 + (k % 3) * 0.18, Math.sin(t) * 0.52], 0.13, [0, -t, 0]); }
  S2.sph('#ffffff', [0, 0.35, 0], 0.2, null, 12);
  const swirl = new THREE.Mesh(S2.build((r, n, o) => o.set(r)), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
  swirl.position.set(0, 2.45, -0.35); g.add(swirl);
  // два кольца крутятся вокруг колбы
  const ringM = new THREE.MeshBasicMaterial({ color: '#ffe14d', toneMapped: false });
  const r1 = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.035, 8, 48), ringM); r1.position.set(0, 2.75, -0.35); r1.rotation.x = 1.2; g.add(r1);
  const r2 = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.03, 8, 48), new THREE.MeshBasicMaterial({ color: '#7dffc6', toneMapped: false })); r2.position.set(0, 2.75, -0.35); r2.rotation.x = 2.0; g.add(r2);
  // луч энергии вверх
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.42, 4.5, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#ff9bff', transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  beam.position.set(0, 5.1, -0.35); beam.userData.noEdge = true; g.add(beam);
  const sign = textSprite('АВТОМАТ СЛИЯНИЯ', '#fff36b', 2.2, 'rgba(123,82,214,0.95)');
  sign.position.set(0, 4.25, 0.5); g.add(sign);
  g.userData = { swirl, r1, r2, beam, t: 0 };
  fuserSet.add(g);
  return g;
}
// ---------- «Гора подарков»: каменная горка со снегом, наверху большой подарок ----------
// размер как у автомата слияния; спереди ступеньки наверх, у подножия маленькие подарки
const hillSet = new Set();
export function makeGiftHill() {
  const P = new Parts(), g = new THREE.Group(), cz = -0.25, SQ = [1, 1, 0.8];
  // трава у подножия и камень горы (гранёный, сверху площадка под подарок)
  P.cyl('#5cbf4a', [0, 0.14, cz], 2.3, 2.45, 0.28, null, 16, SQ);
  P.cyl('#9a8a78', [0, 1.17, cz], 0.86, 2.05, 1.9, null, 9, SQ);
  P.cyl('#f4fbff', [0, 2.16, cz], 0.94, 1.02, 0.18, null, 9, SQ);           // снег на макушке
  // вершинки по бокам и сзади, у каждой снежная шапка
  const peaks = [[-1.4, 0.1, 0.95, 1.75, '#8d7d6a'], [1.45, -0.05, 0.9, 1.55, '#a39380'], [-0.75, -1.05, 1.0, 2.05, '#968673'], [0.85, -1.0, 0.95, 1.85, '#8a7a67']];
  for (const [x, z, r, h, c] of peaks) {
    P.cone(c, [x, 0.12 + h / 2, z], r, h, [0, x * 0.7, 0], 6);
    P.cone('#ffffff', [x, 0.12 + h * 0.83, z], r * 0.4, h * 0.34, [0, x * 0.7, 0], 6);
  }
  // кустики травы на склонах
  for (const [x, y, z] of [[-1.55, 0.3, 0.85], [1.6, 0.28, 0.7], [-0.4, 0.3, 1.25], [1.15, 0.6, 0.45], [-1.1, 0.7, 0.55]]) P.sph('#4caf50', [x, y, z], [0.32, 0.2, 0.28], null, 8);
  // каменные ступеньки по склону спереди
  const front = y => cz + 1.64 - (y - 0.24) * 0.52;
  for (let k = 0; k < 6; k++) { const y = 0.3 + k * 0.32; P.box('#d8cfc0', [0, y, front(y) + 0.08], [0.9 - k * 0.04, 0.12, 0.42]); }
  // маленькие подарки у подножия
  const small = [[-1.85, 1.05, 0.5, '#2b8cff', '#ffffff', 0.4], [1.9, 0.95, 0.42, '#2ecc71', '#ff4a7a', -0.3], [-2.05, -0.55, 0.44, '#7a4dff', '#ffe14d', 0.2], [2.05, -0.6, 0.48, '#ffd23f', '#ff4a7a', -0.5], [0.75, 1.45, 0.34, '#ff9a1f', '#ffffff', 0.6]];
  for (const [x, z, s, c, rc, ry] of small) {
    P.box(c, [x, s / 2 + 0.02, z], [s, s, s], [0, ry, 0]);
    P.box(rc, [x, s / 2 + 0.02, z], [s * 0.22, s + 0.02, s + 0.02], [0, ry, 0]);
    P.box(rc, [x, s / 2 + 0.02, z], [s + 0.02, s + 0.02, s * 0.22], [0, ry, 0]);
    P.sph(rc, [x, s + 0.08, z], [s * 0.28, s * 0.16, s * 0.28], null, 8);
  }
  const m = new THREE.Mesh(P.build((r, n, o) => o.set(r)), [new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), new THREE.MeshStandardMaterial({ vertexColors: true })]);
  m.castShadow = true; m.receiveShadow = true; g.add(m);
  // большой подарок наверху (отдельно — он качается и поворачивается)
  const Q = new Parts(), gs = 1.3;
  Q.box('#ff3b6b', [0, 0.5, 0], [gs, 1.0, gs]);
  Q.box('#ff5c86', [0, 1.12, 0], [gs + 0.14, 0.28, gs + 0.14]);
  Q.box('#ffd23f', [0, 0.5, 0], [0.26, 1.02, gs + 0.02]); Q.box('#ffd23f', [0, 0.5, 0], [gs + 0.02, 1.02, 0.26]);
  Q.box('#ffd23f', [0, 1.12, 0], [0.28, 0.3, gs + 0.16]); Q.box('#ffd23f', [0, 1.12, 0], [gs + 0.16, 0.3, 0.28]);
  for (const ry of [0, PI / 2]) for (const sx of [-1, 1]) Q.tor('#ffd23f', [Math.cos(ry) * sx * 0.27, 1.5, -Math.sin(ry) * sx * 0.27], 0.27, 0.085, [0, ry, sx * 0.75], PI * 2, 18);
  Q.sph('#ffb800', [0, 1.33, 0], 0.17, null, 10);
  // белые звёздочки на боках коробки
  for (let s = 0; s < 4; s++) { const a = s * PI / 2; for (const [u, v] of [[-0.36, 0.78], [0.36, 0.26]]) Q.star('#ffffff', [Math.sin(a) * (gs / 2 + 0.01) + Math.cos(a) * u, v, Math.cos(a) * (gs / 2 + 0.01) - Math.sin(a) * u], 0.13, [0, a, 0], 0.01); }
  const gift = new THREE.Mesh(Q.build((r, n, o) => o.set(r)), [new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.15 }), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), new THREE.MeshStandardMaterial({ vertexColors: true })]);
  gift.castShadow = true; gift.position.set(0, 2.25, cz); g.add(gift);
  // вокруг подарка кружатся звёздочки
  const S2 = new Parts();
  for (let k = 0; k < 7; k++) { const t = k / 7 * PI * 2; S2.star('g:' + RB[k], [Math.cos(t) * 1.25, (k % 2) * 0.35, Math.sin(t) * 1.25], 0.14, [0, -t, 0]); }
  const spark = new THREE.Mesh(S2.build((r, n, o) => o.set(r)), [new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })]);
  spark.position.set(0, 2.95, cz); spark.userData.noEdge = true; g.add(spark);
  const sign = textSprite('ГОРА ПОДАРКОВ', '#fff36b', 2.2, 'rgba(255,74,122,0.95)');
  sign.position.set(0, 4.75, 0.3); g.add(sign);
  // красный значок «!» — когда можно забрать подарок
  const bc = document.createElement('canvas'); bc.width = bc.height = 128;
  { const x = bc.getContext('2d'); x.fillStyle = '#ff2d55'; x.beginPath(); x.arc(64, 64, 58, 0, PI * 2); x.fill(); x.lineWidth = 8; x.strokeStyle = '#ffffff'; x.stroke(); x.fillStyle = '#ffffff'; x.font = '900 88px Nunito, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('!', 64, 70); }
  const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace;
  const badge = new THREE.Sprite(new THREE.SpriteMaterial({ map: bt, transparent: true, depthTest: false }));
  badge.scale.setScalar(0.85); badge.position.set(1.05, 3.95, cz + 0.3); badge.renderOrder = 6; badge.visible = false; g.add(badge);
  // где на горе огонь и сосульки во время вайпа: край снежной макушки и вершинки
  const edge = [];
  for (let k = 0; k < 9; k++) { const t = k / 9 * PI * 2; edge.push(new THREE.Vector3(Math.cos(t) * 0.98, 2.24, cz + Math.sin(t) * 0.8)); }
  for (const [x, z, r, h] of peaks) edge.push(new THREE.Vector3(x, 0.12 + h * 0.72, z));
  g.userData = { gift, spark, badge, t: 0, ready: false, edge };
  hillSet.add(g);
  return g;
}
// крутить вихрь и кольца; boost — когда только что объединили (быстрее и ярче)
export function updateFusers(dt) {
  for (const g of hillSet) {
    const u = g.userData; u.t += dt;
    const k = u.ready ? 1 : 0;
    u.gift.rotation.y += dt * (0.35 + k * 0.5);
    u.gift.position.y = 2.25 + Math.max(0, Math.sin(u.t * (2 + k * 3))) * (0.06 + k * 0.16);
    u.gift.rotation.z = k ? Math.sin(u.t * 14) * 0.06 * Math.max(0, Math.sin(u.t * 1.7)) : 0;
    u.spark.rotation.y -= dt * (0.8 + k * 1.6);
    u.spark.position.y = 2.95 + Math.sin(u.t * 2) * 0.12;
    u.badge.visible = u.ready;
    if (u.ready) u.badge.position.y = 3.95 + Math.abs(Math.sin(u.t * 4)) * 0.25;
  }
  for (const g of fuserSet) {
    const u = g.userData; u.t += dt; u.boost = Math.max(0, (u.boost || 0) - dt);
    u.swirl.rotation.y += dt * (1.2 + u.boost * 8);
    u.swirl.scale.setScalar(1 + Math.sin(u.t * 3) * 0.06 + u.boost * 0.25);
    u.r1.rotation.z += dt * (0.9 + u.boost * 4); u.r2.rotation.z -= dt * (0.7 + u.boost * 4);
    u.beam.material.opacity = 0.16 + Math.sin(u.t * 4) * 0.06 + u.boost * 0.2;
    u.beam.scale.set(1 + u.boost * 0.6, 1, 1 + u.boost * 0.6);
  }
  for (const g of animSet) for (const a of g.userData.anim) { a.o.rotation.y += dt * a.spin; a.o.position.y = a.y + Math.sin(performance.now() / 600) * a.bob; }
}

// ---------- таблица рекордов посередине карты ----------
const BOARD_TXT = { best: ['РЕКОРДЫ: БРОСОК', 'самый высокий бросок яйца'], coins: ['РЕКОРДЫ: ДЕНЬГИ', 'у кого больше всего монет'], str: ['РЕКОРДЫ: СИЛА', 'кто сильнее всех'] };
export function makeBoard(kind = 'best') {
  const g = new THREE.Group(), P = new Parts();
  const W = 7.2, H = 4.6, y0 = 1.6;
  for (const sx of [-1, 1]) { P.cyl('#8b5a2b', [sx * (W / 2 + 0.1), (y0 + H) / 2, 0], 0.16, 0.2, y0 + H + 0.2, null, 10); P.sph('#ffcc33', [sx * (W / 2 + 0.1), y0 + H + 0.25, 0], 0.26, null, 10); }
  P.box('#6b4020', [0, y0 + H / 2, 0], [W + 0.5, H + 0.5, 0.22]);
  P.box('#ffcc33', [0, y0 + H + 0.32, 0], [W + 0.7, 0.18, 0.3]);
  crown(P, [0, y0 + H + 0.38, 0], 0.9, 1.6);
  const m = new THREE.Mesh(P.build((r, n, o) => o.set(r)), [new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.1 }), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), new THREE.MeshStandardMaterial({ vertexColors: true })]);
  m.castShadow = true; m.receiveShadow = true; g.add(m);
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 660;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat); front.position.set(0, y0 + H / 2, 0.115); g.add(front);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat); back.rotation.y = PI; back.position.set(0, y0 + H / 2, -0.115); g.add(back);
  g.userData = { cv, tex, W, kind };
  drawBoard(g, [], null);
  return g;
}
// rows: [{n, v}] уже отсортированы; me — мой id, чтобы подсветить
export function drawBoard(board, rows, myRow) {
  const { cv, tex } = board.userData, x = cv.getContext('2d'), Wc = cv.width, Hc = cv.height;
  const gr = x.createLinearGradient(0, 0, 0, Hc); gr.addColorStop(0, '#1b2a6a'); gr.addColorStop(1, '#3b1a6b');
  x.fillStyle = gr; x.fillRect(0, 0, Wc, Hc);
  x.textBaseline = 'middle';
  x.fillStyle = '#fff36b'; x.font = '900 64px Nunito, Arial, sans-serif'; x.textAlign = 'center';
  const T = BOARD_TXT[board.userData.kind] || BOARD_TXT.best;
  x.fillText(T[0], Wc / 2, 52);
  x.fillStyle = 'rgba(255,255,255,0.75)'; x.font = '800 30px Nunito, Arial, sans-serif';
  x.fillText(T[1] + ' · нажми, чтобы увидеть всех', Wc / 2, 102);
  const medal = ['#ffcc33', '#d8dde6', '#e0915a'];
  const n = Math.min(10, rows.length);
  if (!n) { x.fillStyle = '#ffffff'; x.font = '800 40px Nunito, Arial, sans-serif'; x.fillText('Пока пусто — стань первым!', Wc / 2, Hc / 2); }
  for (let k = 0; k < n; k++) {
    const r = rows[k], y = 150 + k * 47, mine = myRow && r.id === myRow;
    if (mine) { x.fillStyle = 'rgba(46,204,113,0.35)'; x.fillRect(30, y - 22, Wc - 60, 44); }
    else if (k % 2) { x.fillStyle = 'rgba(255,255,255,0.06)'; x.fillRect(30, y - 22, Wc - 60, 44); }
    x.textAlign = 'left';
    x.fillStyle = medal[k] || '#ffffff'; x.font = '900 36px Nunito, Arial, sans-serif'; x.fillText((k + 1) + '.', 50, y);
    x.fillStyle = mine ? '#7dffc6' : '#ffffff'; x.font = '900 36px Nunito, Arial, sans-serif';
    let name = r.n; while (x.measureText(name).width > 560 && name.length > 3) name = name.slice(0, -1);
    x.fillText(name, 130, y);
    x.textAlign = 'right'; x.fillStyle = '#fff36b'; x.fillText(r.v, Wc - 50, y);
  }
  if (myRow && rows.length > 10) {
    const k = rows.findIndex(r => r.id === myRow);
    if (k >= 10) { x.textAlign = 'center'; x.fillStyle = '#7dffc6'; x.font = '900 32px Nunito, Arial, sans-serif'; x.fillText(`Ты на ${k + 1} месте: ${rows[k].v}`, Wc / 2, Hc - 26); }
  }
  tex.needsUpdate = true;
}
