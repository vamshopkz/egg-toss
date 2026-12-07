// Мир: небо, земля, закрытая зона с загонами, ларёк, деревья, облака.
import * as THREE from 'three';
import { Parts, buildFence, penFloor, buildTreadmill, makeSign, setSign, makeStall, makeBoard } from './models.js?v=1.10.0';
import { penHalf, PLOTS, PEN_MAX } from './data.js?v=1.10.0';
import { fxify, dress, decorate, edgePoints, textures, createAtmos, defaultTheme } from './worldfx.js?v=1.10.0';

export const ZONE = { x: 62, z: 46, gate: 6 };
// посередине карты — таблица рекордов, по бокам — ларьки; справа за ларьком продажи — автомат слияния,
// слева за ларьком следов — «Гора подарков» (такого же размера, как автомат)
export const STALLS = [{ key: 'trail', x: -20, z: -1.5, w: 4.4, d: 3.4 }, { key: 'sell', x: 20, z: -1.5, w: 4.4, d: 3.4 }, { key: 'fuse', x: 30, z: -1.5, w: 4.4, d: 3.4 }, { key: 'gift', x: -30, z: -1.5, w: 4.4, d: 3.4 }];
// три таблицы рекордов: бросок, деньги, сила
// таблицы стоят полукругом и смотрят в одну точку (центр полукруга)
export const ARC = { x: 0, z: 7, r: 10, a: 1.0 };
export const BOARDS = ['best', 'coins', 'str'].map((kind, k) => {
  const t = (k - 1) * ARC.a; // угол: левая, средняя, правая
  return { kind, x: ARC.x + Math.sin(t) * ARC.r, z: ARC.z - Math.cos(t) * ARC.r, rot: -t, w: 8.2, d: 0.8 };
});
// где стоят участки: загон слева, дорожка справа, табличка у дорожки к центру
export const PLOT_POS = Array.from({ length: PLOTS }, (_, k) => {
  const x = [-38, 0, 38][k % 3], z = k < 3 ? -22 : 22, side = k < 3 ? 1 : -1; // side: куда смотрит участок (к центру)
  return { x, z, side, pen: { x: x - 4, z }, tm: { x: x + 9.5, z, rot: side > 0 ? 0 : Math.PI }, sign: { x: x - 4, z: z + side * (penHalf(PEN_MAX) + 1.6), rot: side > 0 ? 0 : Math.PI } };
});

const SKY = [[0, '#7cc8ff', '#d8f0ff'], [400, '#4fa2f5', '#b8e0ff'], [1500, '#2b6ad6', '#7ab4f0'], [4000, '#17307a', '#3a5ab0'], [9000, '#0b1240', '#1e2a6a'], [25000, '#05061a', '#120c3a'], [70000, '#0a0018', '#2a0a3a']];
const _a = new THREE.Color(), _b = new THREE.Color();
// небо в огненной и снежной теме (у земли; высоко в космосе тема не видна)
const THEME_SKY = { 1: ['#5a0c02', '#ff7a2a', '#ff9a4a'], 2: ['#8fb0d8', '#eef6ff', '#e6f2ff'] };
const SKYMIX = { th: 0, k: 0 };
export function setSkyTheme(th, k) { SKYMIX.th = th; SKYMIX.k = k; }
function skyAt(h, i) {
  const c = skyAt0(h, i);
  if (SKYMIX.k > 0 && THEME_SKY[SKYMIX.th]) c.lerp(_b.set(THEME_SKY[SKYMIX.th][i]), SKYMIX.k * Math.max(0, 1 - h / 2500));
  return c;
}
function skyAt0(h, i) {
  for (let k = 1; k < SKY.length; k++) if (h < SKY[k][0]) {
    const t = (h - SKY[k - 1][0]) / (SKY[k][0] - SKY[k - 1][0]);
    return _a.set(SKY[k - 1][i]).lerp(_b.set(SKY[k][i]), t).clone();
  }
  return new THREE.Color(SKY[SKY.length - 1][i]);
}

export function createWorld(renderer) {
  const scene = new THREE.Scene();
  const W = { scene, plots: [] };
  // окружение для блеска золота и алмазов
  const es = new THREE.Scene(); es.background = new THREE.Color('#bfe6ff');
  const em = new THREE.Mesh(new THREE.SphereGeometry(10, 16, 8), new THREE.MeshBasicMaterial({ color: '#7ab55c', side: THREE.BackSide })); em.scale.y = 0.4; em.position.y = -6; es.add(em);
  for (let k = 0; k < 5; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 0.2), new THREE.MeshBasicMaterial({ color: '#ffffff' })); b.position.set(Math.cos(k) * 8, 5, Math.sin(k) * 8); b.lookAt(0, 0, 0); es.add(b); }
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(es, 0.04).texture; pm.dispose();

  // небо
  const skyMat = new THREE.ShaderMaterial({
    uniforms: { top: { value: new THREE.Color(SKY[0][1]) }, bottom: { value: new THREE.Color(SKY[0][2]) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = clamp(vP.y*1.4+0.15,0.0,1.0); gl_FragColor = vec4(mix(bottom, top, pow(h,0.8)),1.0); }',
    side: THREE.BackSide, depthWrite: false, fog: false,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(800, 24, 12), skyMat); sky.renderOrder = -10; scene.add(sky);
  // звёзды (видно высоко в небе)
  const sp = new Float32Array(1500 * 3);
  for (let i = 0; i < 1500; i++) { const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = 700, s = Math.sqrt(1 - u * u); sp[i * 3] = Math.cos(a) * s * r; sp[i * 3 + 1] = Math.abs(u) * r * 0.9 + 20; sp[i * 3 + 2] = Math.sin(a) * s * r; }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#ffffff', size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  scene.add(stars);
  scene.fog = new THREE.Fog('#d8f0ff', 90, 420);

  // свет
  const hemi = new THREE.HemisphereLight('#e8f6ff', '#6a9a4a', 0.95); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff4e0', 2.1); sun.position.set(20, 40, 25); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 120 });
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  W.sun = sun;

  // земля
  // трава — нарисованная текстура (worldfx.js), без швов и с крупными пятнами
  // трещины на земле во время вайпа: одна общая «ручка» для земли и дорожек
  W.crack = { value: 0 }; W.crackCol = { value: new THREE.Color('#ff6a00') }; W.crackE = { value: 2.2 };
  const CR = { crack: W.crack, crackCol: W.crackCol, crackE: W.crackE };
  const ground = new THREE.Mesh(new THREE.CircleGeometry(400, 64), fxify(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 }), { det: 'grass', s: 0.2, k: 1, m: 1.0, macro: 0.7, ground: true, ...CR }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  W.ground = ground;
  // дорожки внутри зоны
  const pathMat = fxify(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95 }), { det: 'cobble', s: 0.28, k: 1, m: 1.0, macro: 0.3, ground: true, ...CR });
  W.flat = [ground];
  const p1 = new THREE.Mesh(new THREE.BoxGeometry(ZONE.x * 2 - 4, 0.04, 10), pathMat); p1.position.y = 0.02; p1.receiveShadow = true; scene.add(p1);
  const p2 = new THREE.Mesh(new THREE.BoxGeometry(8, 0.04, ZONE.z - 5), pathMat); p2.position.set(0, 0.021, (ZONE.z + 5) / 2); p2.receiveShadow = true; scene.add(p2); W.flat.push(p1, p2);
  const padMat = fxify(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 }), { det: 'lawn', s: 0.22, k: 1, m: 1.0, macro: 0.2, ground: true, ...CR });
  for (const q of PLOT_POS) { const pad = new THREE.Mesh(new THREE.BoxGeometry(30, 0.03, 20), padMat); pad.position.set(q.x - 0.5, 0.015, q.z); pad.receiveShadow = true; scene.add(pad); W.flat.push(pad); }

  // стена закрытой зоны
  const P = new Parts();
  const wallH = 3.2;
  const wall = (ax, az, bx, bz) => {
    const len = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bx - ax, bz - az), mx = (ax + bx) / 2, mz = (az + bz) / 2;
    P.box('#b9b2a4', [mx, wallH / 2, mz], [1.2, wallH, len], [0, ang, 0]);
    P.box('#9c9586', [mx, wallH + 0.15, mz], [1.5, 0.3, len + 0.3], [0, ang, 0]);
    const n = Math.floor(len / 2.4);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; P.box('#b9b2a4', [ax + (bx - ax) * t, wallH + 0.6, az + (bz - az) * t], [1.3, 0.8, 1.0], [0, ang, 0]); }
  };
  const X = ZONE.x, Z = ZONE.z, G = ZONE.gate;
  // стены со всех сторон — из зоны не выйти
  wall(-X, -Z, X, -Z); wall(X, -Z, X, Z); wall(-X, -Z, -X, Z); wall(-X, Z, X, Z);
  // закрытые ворота (просто для красоты)
  for (const sx of [-1, 1]) {
    P.box('#8b5a2b', [sx * G / 2, 2.3, Z - 0.75], [G - 0.1, 4.4, 0.3]);
    for (let k = 0; k < 3; k++) P.box('#6b4020', [sx * G / 2, 0.9 + k * 1.4, Z - 0.95], [G - 0.3, 0.22, 0.12]);
    P.sph('#ffcc33', [sx * 0.45, 2.3, Z - 0.98], 0.14, null, 8);
  }
  for (const [tx, tz] of [[-X, -Z], [X, -Z], [-X, Z], [X, Z], [-G - 0.5, Z], [G + 0.5, Z]]) {
    P.cyl('#a8a294', [tx, 2.6, tz], 1.6, 1.8, 5.2, null, 12);
    P.cone('#d9534f', [tx, 6.2, tz], 2.1, 2.2, null, 12);
  }
  // арка ворот
  P.box('#a8a294', [0, 5.6, Z], [G * 2 + 2.5, 1.0, 1.4]);
  const wm = new THREE.Mesh(P.build((r, n, o) => o.set(r)), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
  wm.castShadow = true; wm.receiveShadow = true; scene.add(wm);
  // стены — каменные кирпичи; в огненный вайп по верху горит огонь, в снежный — висят сосульки
  const wg = new THREE.Group(); scene.remove(wm); wg.add(wm); scene.add(wg); W.walls = wg;
  dress(wg, { det: 'bricks', s: 0.62, k: 0.95, m: 1.3 });
  { const pts = [], y = wallH + 1.0, st = 3.0; const side = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), n = Math.round(L / st); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; pts.push(new THREE.Vector3(ax + (bx - ax) * t, y, az + (bz - az) * t)); } };
    side(-X, -Z, X, -Z); side(X, -Z, X, Z); side(X, Z, G + 1, Z); side(-G - 1, Z, -X, Z); side(-X, Z, -X, -Z);
    for (const [tx, tz] of [[-X, -Z], [X, -Z], [-X, Z], [X, Z], [-G - 0.5, Z], [G + 0.5, Z]]) pts.push(new THREE.Vector3(tx, 7.6, tz));
    decorate(wg, pts, { flame: 1.9, ice: 1.5 }); }
  const gs = makeSign('ЗОНА ЗАГОНОВ', '#fff36b'); gs.position.set(0, 4.7, Z - 1.05); gs.scale.setScalar(2.2); scene.add(gs);
  // часть таблички-столбиков не нужна: прячем ножки, оставляем доску
  gs.children[0].visible = false;

  // деревья и кусты снаружи и внутри
  const T = new Parts();
  const rnd = mulberry(7);
  for (let i = 0; i < 140; i++) {
    const a = rnd() * Math.PI * 2, r = 80 + rnd() * 160, x = Math.cos(a) * r, z = Math.sin(a) * r;
    tree(T, x, z, 0.8 + rnd() * 0.9, rnd);
  }
  for (let i = 0; i < 26; i++) {
    const onX = rnd() < 0.5, s = rnd() < 0.5 ? -1 : 1;
    const x = onX ? (rnd() * 2 - 1) * (X - 6) : s * (X - 3.5), z = onX ? s * (Z - 3.5) : (rnd() * 2 - 1) * (Z - 6);
    if (Math.abs(x) < G + 3 && z > Z - 8) continue;
    bush(T, x, z, rnd);
  }
  const tm = new THREE.Mesh(T.build((r, n, o) => o.set(r)), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }));
  tm.castShadow = true; tm.receiveShadow = true; scene.add(tm); W.trees = tm;
  dress(tm, { det: 'bark', s: 1.1, k: 0.4, m: 1.15 });

  // облака
  const clouds = new THREE.Group(); const C = new Parts();
  for (let i = 0; i < 16; i++) {
    const a = rnd() * Math.PI * 2, r = 40 + rnd() * 220, x = Math.cos(a) * r, z = Math.sin(a) * r, y = 45 + rnd() * 35;
    for (let k = 0; k < 5; k++) C.sph('#ffffff', [x + (k - 2) * 4.5, y + Math.sin(k * 2) * 1.5, z + (rnd() - 0.5) * 4], [5 + rnd() * 2, 3 + rnd() * 1.5, 4], null, 10);
  }
  const cm = new THREE.Mesh(C.build((r, n, o) => o.set(r)), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, emissive: '#ffffff', emissiveIntensity: 0.35 }));
  clouds.add(cm); scene.add(clouds); W.clouds = clouds; W.cloudMat = cm.material;

  // ларёк
  W.stalls = {};
  for (const st of STALLS) {
    const g = makeStall(st.key); g.position.set(st.x, 0, st.z); scene.add(g); W.stalls[st.key] = g;
    if (st.key === 'gift') { // у горы каменная текстура только на самой горе, подарки остаются гладкими
      dress(g.children[0], { det: 'cobble', s: 0.9, k: 0.45, m: 1.1 }); g.userData.theme = defaultTheme();
      decorate(g, g.userData.edge, { flame: 0.8, ice: 0.6 }); continue;
    }
    dress(g, { det: st.key === 'fuse' ? 'fine' : 'planks', s: 0.9, k: 0.55, m: 1.2 }); decorate(g, edgePoints(g, 1.1, 0.1), { flame: 0.9, ice: 0.8 });
  }
  W.boards = {};
  for (const bd of BOARDS) { const g = makeBoard(bd.kind); g.position.set(bd.x, 0, bd.z); g.rotation.y = bd.rot; scene.add(g); W.boards[bd.kind] = g; dress(g, { det: 'planks', s: 1.0, k: 0.5 }); }
  // каменная площадка-полукруг под таблицами
  const plaza = new THREE.Mesh(new THREE.RingGeometry(ARC.r - 2.2, ARC.r + 2.4, 40, 1, Math.PI / 2 - ARC.a - 0.5, ARC.a * 2 + 1.0), fxify(new THREE.MeshStandardMaterial({ color: '#e8e2d6', roughness: 1 }), { det: 'cobble', s: 0.4, k: 1, m: 1.0, ground: true, ...CR }));
  plaza.rotation.x = -Math.PI / 2; plaza.position.set(ARC.x, 0.035, ARC.z); plaza.receiveShadow = true; scene.add(plaza); W.flat.push(plaza);

  // участки
  for (let k = 0; k < PLOTS; k++) {
    const q = PLOT_POS[k];
    const g = new THREE.Group(); scene.add(g);
    const sign = makeSign('Свободно', '#ffffff'); sign.position.set(q.sign.x, 0, q.sign.z); sign.rotation.y = q.sign.rot; scene.add(sign); sign.traverse(o => { if (o.isMesh && o.material.isMeshBasicMaterial && o.material.map) o.material.userData.tint = true; }); dress(sign, { det: 'planks', s: 1.6, k: 0.55 });
    const pets = new THREE.Group(); scene.add(pets);
    W.plots.push({ k, q, g, sign, pets, pen: -1, tmL: -1, owner: null, fence: null, floor: null, tm: null, half: penHalf(0), petObjs: [] });
    setPlot(W, k, { pen: 0, tm: -1, name: null });
  }

  // небо по высоте: h — на какой высоте яйцо (метры)
  W.setAltitude = (h) => {
    W.alt = h;
    const top = skyAt(h, 1), bot = skyAt(h, 2);
    skyMat.uniforms.top.value.copy(top); skyMat.uniforms.bottom.value.copy(bot);
    scene.fog.color.copy(bot);
    stars.material.opacity = Math.min(1, Math.max(0, (h - 2500) / 5000));
    hemi.intensity = 0.95 - Math.min(0.4, h / 20000);
  };
  W.follow = (p, dt) => {
    sky.position.copy(p); stars.position.set(p.x, p.y * 0.2, p.z);
    sun.position.set(p.x + 20, 40, p.z + 25); sun.target.position.set(p.x, 0, p.z);
    clouds.rotation.y += dt * 0.003;
  };
  W.hemi = hemi; W.skyMat = skyMat; W.stars = stars;
  W.atmos = createAtmos(scene);
  W.setAltitude(0);
  return W;
}

// обновить вид участка: pen — уровень загона, tm — уровень дорожки (-1 — нет дорожки), name — хозяин (null — свободно)
export function setPlot(W, k, { pen, tm, name, color }) {
  const P = W.plots[k], q = P.q;
  if (P.pen !== pen) {
    if (P.fence) { P.g.remove(P.fence); P.fence.geometry.dispose(); }
    if (P.floor) { P.g.remove(P.floor); P.floor.geometry.dispose(); }
    P.half = penHalf(pen);
    P.fence = buildFence(pen, P.half, q.side); P.fence.position.set(q.pen.x, 0, q.pen.z); P.g.add(P.fence);
    dress(P.fence, { det: 'planks', s: 1.2, k: 0.55, m: 1.2 });
    decorate(P.fence, edgePoints(P.fence, 1.7), { flame: 0.75, ice: 0.6 });
    P.floor = penFloor(pen, P.half); P.floor.position.set(q.pen.x, 0.03, q.pen.z); P.g.add(P.floor);
    P.floor.material.color.lerp(new THREE.Color('#ffffff'), 0.6);
    dress(P.floor, { det: 'lawn', s: 0.32, k: 1, m: 1.12, ground: true });
    P.pen = pen;
  }
  if (P.tmL !== tm) {
    if (P.tm) P.g.remove(P.tm);
    P.tm = null;
    if (tm >= 0) { P.tm = buildTreadmill(tm); P.tm.position.set(q.tm.x, 0, q.tm.z); P.tm.rotation.y = q.tm.rot; P.g.add(P.tm); dress(P.tm, { det: 'fine', s: 2, k: 0.4 }); }
    P.tmL = tm;
  }
  const label = name || 'Свободно';
  if (P.label !== label) { setSign(P.sign, label, name ? '#fff36b' : '#ffffff'); P.label = label; }
  P.owner = name;
}

function tree(P, x, z, s, rnd) {
  P.cyl('#8b5a2b', [x, 1.4 * s, z], 0.3 * s, 0.4 * s, 2.8 * s, null, 6);
  const c = ['#3fa34d', '#4caf50', '#2e8b3e', '#5cbf4a'][Math.floor(rnd() * 4)];
  if (rnd() < 0.5) { P.cone(c, [x, 4.2 * s, z], 2.2 * s, 3.4 * s, null, 7); P.cone(c, [x, 5.6 * s, z], 1.6 * s, 2.6 * s, null, 7); }
  else P.sph(c, [x, 4.2 * s, z], [2.2 * s, 2.0 * s, 2.2 * s], null, 8);
}
function bush(P, x, z, rnd) {
  P.sph('#4caf50', [x, 0.5, z], [1.1, 0.8, 1.1], null, 8);
  P.sph('#5cbf4a', [x + 0.6, 0.6, z + 0.3], [0.7, 0.6, 0.7], null, 8);
  if (rnd() < 0.6) for (let k = 0; k < 4; k++) P.sph(['#ff5a8a', '#ffd23f', '#ffffff', '#b07bff'][k], [x + Math.cos(k * 1.6) * 0.9, 0.9, z + Math.sin(k * 1.6) * 0.9], 0.13, null, 6);
}
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
