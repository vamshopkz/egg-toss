// Яйцеброс — волшебные существа: призраки, огоньки, феи, домовята, големы…
// Здесь их виды (читает data.js) и как собрать каждого из фигур (вызывает models.js).
// В файле нет three.js: фигуры кладёт сборщик P, глазки и корону рисуют помощники H из models.js.

const PI = Math.PI;
const RB = ['#ff4a4a', '#ff9a1f', '#ffe14d', '#2ecc71', '#2b8cff', '#7a4dff', '#ff4dff'];

// ---------- виды ----------
// sh — форма тела, ft — что у существа есть (рога, нимб, шляпа…), pal — [основной, второй, акцент],
// tx — узор на шкурке [вид, масштаб, сила, свечение, цвет] (виды узоров — в models.js, petPattern),
// eye — глазки (cute, glow, sleepy, happy), mo — ротик (smile, open, o, fang, cat, grin, gsmile, none),
// b — размер тела для формы blob, sz — общий размер, hover — летает над землёй.
export const SPIRITS = {
  ghost: { n: 'Призрак', g: 0, sh: 'ghost', ft: ['sparkles'], pal: ['#f6f7ff', '#dfe3ff', '#8a7bff'], tx: [9, 8, 0.7, 0.8, '#b9b2ff'], mo: 'o', hover: 1 },
  ghostgirl: { n: 'Привиденька', g: 1, sh: 'ghost', ft: ['bow'], pal: ['#fff0f8', '#ffd6ec', '#ff5fa8'], tx: [1, 7, 0.45, 0, '#ffb3d9'], mo: 'smile', hover: 1, sz: 0.85 },
  wisp: { n: 'Огонёк', g: 0, sh: 'wisp', pal: ['#5ad6ff', '#d9f7ff', '#2b6bff'], tx: [11, 3.2, 0.8, 0.9, '#eafcff'], mo: 'smile', hover: 1, sz: 0.85 },
  spark: { n: 'Искорка', g: 1, sh: 'wisp', ft: ['sparkles'], pal: ['#ffc83a', '#fff6c8', '#ff7a1f'], tx: [11, 4, 0.75, 0.9, '#fff3b0'], mo: 'open', hover: 1, sz: 0.75 },
  firesp: { n: 'Огненный дух', g: 0, sh: 'blob', b: [0.34, 0.31, 0.32], ft: ['flamehair', 'nofeet'], pal: ['#ff5a1f', '#ffd23f', '#ff2e1f'], tx: [11, 3, 0.85, 1.1, '#ffd23f'], mo: 'open', hover: 1, sz: 1.05 },
  shadow: { n: 'Тень', g: 1, sh: 'ghost', pal: ['#2e2a48', '#403a66', '#ff6bf0'], tx: [9, 10, 1, 1.2, '#d9c9ff'], eye: 'glow', ec: '#ffe14d', mo: 'gsmile', blush: 'g:#ff6bf0', hover: 1 },
  cloudy: { n: 'Облачный дух', g: 0, sh: 'cloud', pal: ['#ffffff', '#e6f2ff', '#ffb3d9'], tx: [5, 4, 0.22, 0, '#c9dcff'], eye: 'happy', mo: 'smile', hover: 1 },
  storm: { n: 'Тучка', g: 1, sh: 'cloud', ft: ['rain'], pal: ['#8e97bd', '#b8c2e0', '#fff36b'], tx: [10, 3, 0.35, 0, 'dk'], mo: 'o', hover: 1 },
  dream: { n: 'Дрёма', g: 1, sh: 'cloud', ft: ['nightcap', 'sparkles'], pal: ['#cbbcff', '#efe8ff', '#7a6bff'], tx: [9, 8, 0.8, 0.8, '#fff59a'], eye: 'sleepy', mo: 'smile', hover: 1 },
  snowsp: { n: 'Снежный дух', g: 0, sh: 'snowman', ft: ['scarf'], nose: 'carrot', pal: ['#ffffff', '#dff3ff', '#ff4a6a'], tx: [9, 9, 0.6, 0.5, '#9fd8ff'], mo: 'smile' },
  frost: { n: 'Морозик', g: 0, sh: 'blob', ft: ['icecrown'], pal: ['#bfefff', '#ffffff', '#5ab8ff'], tx: [8, 3, 0.8, 0.8, '#3fc8ff'], mo: 'cat', sz: 0.85 },
  fairy: { n: 'Фея', g: 1, sh: 'robe', ft: ['hair', 'wingsG', 'wand'], hair: '#ffd84d', pal: ['#ff9ad5', '#ffe3d0', '#ffd23f'], tx: [9, 10, 0.6, 0.6, '#ffffff'], mo: 'smile', sz: 0.85, hover: 1 },
  elf: { n: 'Эльфик', g: 0, sh: 'robe', ft: ['leafhat', 'elfears'], pal: ['#3fae49', '#ffe3d0', '#2e7d32'], tx: [6, 3, 0.45, 0, 'dk'], mo: 'smile', sz: 0.8 },
  imp: { n: 'Чертёнок', g: 0, sh: 'blob', ft: ['horns', 'tailDevil', 'wingsB'], pal: ['#ff4a4a', '#ffc2b3', '#5a1a2a'], tx: [1, 6, 0.35, 0, 'dk'], mo: 'fang', sz: 0.8 },
  angel: { n: 'Ангелочек', g: 0, sh: 'blob', ft: ['halo', 'wingsF', 'curl', 'nofeet'], pal: ['#ffffff', '#fff1d6', '#ffcf3f'], tx: [9, 9, 0.7, 0.7, '#ffd84d'], mo: 'smile', hover: 1 },
  cupid: { n: 'Амурчик', g: 0, sh: 'blob', ft: ['wingsF', 'heart', 'curl', 'nofeet'], pal: ['#ffd1dc', '#fff1e8', '#ffb02e'], tx: [1, 7, 0.35, 0, '#ff8fb0'], mo: 'open', hover: 1, sz: 0.8 },
  genie: { n: 'Джинн', g: 0, sh: 'genie', ft: ['topknot', 'earrings'], pal: ['#4a7bff', '#8fb0ff', '#ffd23f'], tx: [10, 3, 0.35, 0.2, '#bfe0ff'], mo: 'grin', hover: 1, sz: 1.15 },
  golem: { n: 'Каменный голем', g: 0, sh: 'golem', ft: ['gems'], pal: ['#9a9aa6', '#7d7d88', '#5ad6ff'], tx: [8, 3.5, 0.9, 1.0, '#5ad6ff'], mo: 'smile', sz: 1.2 },
  lavagolem: { n: 'Лавовый голем', g: 0, sh: 'golem', ft: ['gems'], pal: ['#4a3433', '#33201f', '#ff7a1f'], tx: [8, 3.5, 1, 1.4, '#ff8a2b'], mo: 'smile', sz: 1.2 },
  icegolem: { n: 'Ледяной голем', g: 0, sh: 'golem', ft: ['gems'], pal: ['#bfefff', '#8fd3ff', '#ffffff'], tx: [8, 3, 0.7, 0.6, '#ffffff'], mo: 'smile', sz: 1.2 },
  guardian: { n: 'Хранитель', g: 0, sh: 'golem', ft: ['gems', 'crown', 'wingsF'], pal: ['#ffd36b', '#e0a100', '#7fe8ff'], tx: [8, 3, 0.8, 1.0, '#fff6c8'], mo: 'smile', sz: 1.35 },
  starlet: { n: 'Звёздочка', g: 1, sh: 'star', ft: ['sparkles'], pal: ['#ffe14d', '#fff6c8', '#ff9a1f'], tx: [9, 8, 0.7, 0.8, '#ffffff'], mo: 'smile', hover: 1 },
  moonsp: { n: 'Лунный дух', g: 0, sh: 'blob', ft: ['crescent', 'nofeet'], pal: ['#e8ecff', '#cfd6ff', '#ffe14d'], tx: [13, 5, 0.5, 0, 'dk'], eye: 'sleepy', mo: 'smile', hover: 1 },
  sunsp: { n: 'Солнечный дух', g: 0, sh: 'blob', ft: ['rays', 'nofeet'], pal: ['#ffcf3f', '#fff1b0', '#ff7a1f'], tx: [10, 2.5, 0.35, 0.4, '#ff9a1f'], eye: 'happy', mo: 'open', hover: 1 },
  pumpkin: { n: 'Тыквенный дух', g: 0, sh: 'blob', b: [0.38, 0.29, 0.35], ft: ['stem'], pal: ['#ff8a1c', '#ffd27a', '#3f8f2a'], tx: [3, 10, 0.5, 0, 'dk'], mo: 'grin' },
  shroom: { n: 'Грибной дух', g: 0, sh: 'shroom', pal: ['#ff4a4a', '#fff1dc', '#ffffff'], tx: [1, 6, 1, 0, '#ffffff'], mo: 'smile', sz: 0.9 },
  borovik: { n: 'Боровичок', g: 0, sh: 'shroom', ft: ['capleaf'], pal: ['#a0602a', '#fff1dc', '#5a3515'], tx: [5, 5, 0.35, 0, 'dk'], mo: 'cat', sz: 0.9 },
  crystalsp: { n: 'Кристальный дух', g: 0, sh: 'blob', lowpoly: 1, ft: ['gems', 'nofeet'], pal: ['#c9a6ff', '#efe0ff', '#7fe8ff'], tx: [8, 4, 0.7, 0.7, '#ffffff'], mo: 'smile', hover: 1 },
  domovoy: { n: 'Домовёнок', g: 0, sh: 'blob', ft: ['hairmess', 'facepatch', 'shirt'], hr: '#d9772b', pal: ['#d9772b', '#ffd9b8', '#d63a3a'], tx: [5, 6, 0.45, 0, 'dk'], mo: 'open', sz: 0.85 },
  leshy: { n: 'Леший', g: 0, sh: 'blob', b: [0.34, 0.36, 0.32], ft: ['branches', 'beard'], bc: '#6fae3a', pal: ['#8b6a3a', '#5a3d1f', '#5cbf4a'], tx: [3, 16, 0.4, 0, 'dk'], mo: 'none', sz: 1.1 },
  vodyanoy: { n: 'Водяной', g: 0, sh: 'blob', ft: ['fins', 'lily'], pal: ['#4fc28a', '#bff2d8', '#2b9c8a'], tx: [7, 9, 0.4, 0, 'dk'], mo: 'smile' },
  kikimora: { n: 'Кикимора', g: 1, sh: 'blob', b: [0.3, 0.32, 0.29], ft: ['hairmess', 'flower'], hr: '#4a7a2a', pal: ['#8ab84a', '#d8f0a8', '#ff7fb0'], tx: [1, 6, 0.4, 0, 'dk'], mo: 'cat', sz: 0.9 },
  witch: { n: 'Ведьмочка', g: 1, sh: 'robe', ft: ['hair', 'hatWitch', 'broom'], hair: '#ff7a3a', pal: ['#7a4dff', '#ffe3d0', '#3a2260'], tx: [9, 9, 0.6, 0.6, '#ffe14d'], mo: 'smile' },
  wizard: { n: 'Волшебник', g: 0, sh: 'robe', ft: ['hatWizard', 'beard', 'staff'], pal: ['#2b4aa8', '#ffe3d0', '#2b4aa8'], tx: [9, 9, 0.7, 0.7, '#ffe14d'], mo: 'none', sz: 1.1 },
  vampire: { n: 'Вампирчик', g: 0, sh: 'blob', ft: ['cape', 'hairSlick', 'bowtie'], feet: '#2b2238', pal: ['#e6dcf5', '#d6283f', '#2b2238'], tx: [6, 4, 0.18, 0, '#c9b8e8'], mo: 'fang' },
  mummy: { n: 'Мумия', g: 1, sh: 'blob', ft: ['bandage'], pal: ['#efe6d0', '#d9cba8', '#ff9a1f'], tx: [4, 9, 0.35, 0, 'dk'], mo: 'smile' },
  treesp: { n: 'Ёлочный дух', g: 0, sh: 'tree', pal: ['#2e9e4a', '#8b5a2b', '#ffd23f'], tx: [5, 9, 0.4, 0, 'dk'], mo: 'open' },
  candle: { n: 'Свечной дух', g: 0, sh: 'candle', pal: ['#fff3d6', '#ffe0a8', '#ff9a1f'], tx: [10, 2.5, 0.25, 0, '#ffcf8a'], mo: 'o', sz: 0.9 },
  rainbowsp: { n: 'Радужный дух', g: 0, sh: 'cloud', ft: ['rainbow', 'sparkles'], pal: ['#ffffff', '#ffffff', '#ff4dff'], tx: [12, 1.6, 0.75, 0.15, 'lt'], mo: 'open', hover: 1 },
  bubble: { n: 'Пузырёк', g: 0, sh: 'bubble', pal: ['#7fd0ff', '#ffffff', '#ff9ad5'], tx: [12, 2, 0.7, 0.25, 'lt'], mo: 'o', hover: 1, sz: 0.8 },
  flowersp: { n: 'Цветочный дух', g: 0, sh: 'blob', ft: ['petals'], pal: ['#7dd65a', '#fff36b', '#ff7fb0'], tx: [1, 8, 0.35, 0, 'lt'], eye: 'happy', mo: 'open', sz: 0.85 },
  breeze: { n: 'Ветерок', g: 0, sh: 'swirl', pal: ['#bff7e8', '#ffffff', '#5ad6c8'], tx: [10, 3, 0.45, 0, 'dk'], mo: 'smile', hover: 1 },
  lantern: { n: 'Фонарик', g: 0, sh: 'lantern', pal: ['#ff4a3a', '#ffd23f', '#ffcc33'], tx: [3, 10, 0.5, 0, 'dk'], mo: 'smile', hover: 1, sz: 0.9 },
  snegurochka: { n: 'Снегурочка', g: 1, sh: 'robe', ft: ['hair', 'kokoshnik'], hair: '#ffe9a0', trim: '#ffffff', pal: ['#7fc8ff', '#ffe8dc', '#ffffff'], tx: [9, 10, 0.7, 0.5, '#ffffff'], mo: 'smile' },
  morozko: { n: 'Морозко', g: 0, sh: 'robe', ft: ['furhat', 'beard', 'staff'], trim: '#ffffff', pal: ['#3a7bd6', '#ffe3d0', '#ffffff'], tx: [9, 9, 0.6, 0.5, '#ffffff'], mo: 'none', sz: 1.1 },
  kolobok: { n: 'Колобок', g: 0, sh: 'blob', b: [0.34, 0.33, 0.33], ft: ['nofeet'], pal: ['#ffc24a', '#ffe08a', '#c0763a'], tx: [1, 10, 0.3, 0, 'lt'], mo: 'open', sz: 0.8 },
  sandsp: { n: 'Песочный дух', g: 0, sh: 'swirl', pal: ['#f2c46d', '#fff1cf', '#c0763a'], tx: [1, 24, 0.55, 0, 'dk'], mo: 'cat', hover: 1 },
};
for (const k in SPIRITS) Object.assign(SPIRITS[k], { mode: 'spirit', ears: 'none', snout: 'none', tail: 'none' });

// ---------- помощники ----------
// точка на передней поверхности лица (x, y — доли радиуса); cyl — лицо на цилиндре (свечка)
function onFace(F, x, y, out = 0) {
  const k = 1 - x * x - (F.cyl ? 0 : y * y), z = Math.sqrt(Math.max(0.04, k));
  return [F.c[0] + x * F.rx, F.c[1] + y * F.ry, F.c[2] + (z + out) * F.rz];
}
function onBody(c, r, az, el, k = 0.97) {
  return [c[0] + r[0] * Math.cos(el) * Math.sin(az) * k, c[1] + r[1] * Math.sin(el) * k, c[2] + r[2] * Math.cos(el) * Math.cos(az) * k];
}
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
// палочка из точки p наружу по направлению n
function spike(P, role, p, n, len, r) {
  const l = Math.hypot(n[0], n[1], n[2]) || 1;
  P.seg(role, p, [p[0] + n[0] / l * len, p[1] + n[1] / l * len, p[2] + n[2] / l * len], r, 0, 7);
}

// ---------- формы тела ----------
// каждая форма кладёт фигуры и возвращает рамку: F — лицо, top — макушка, back — спина, W — где крылья,
// hand — правая рука, tailP — откуда хвост, neck — шея, body — главный шар тела
const SHAPES = {
  // привидение: купол, юбочка с волнами снизу, ручки «бу!»
  ghost(P) {
    const bx = 0.34, by = 0.36, bz = 0.32, y0 = 0.62;
    P.sph('main', [0, y0, 0], [bx, by, bz], null, 16);
    P.cyl('main', [0, y0 - 0.13, 0], bx, bx * 1.12, 0.26, null, 18, [1, 1, bz / bx]);
    for (let k = 0; k < 9; k++) { const a = k / 9 * PI * 2 + 0.2; P.sph('main', [Math.sin(a) * bx * 1.0, y0 - 0.27, Math.cos(a) * bz * 1.0], [0.1, 0.085, 0.1], null, 10); }
    for (const sx of [-1, 1]) P.sph('main', [sx * bx * 1.0, y0 - 0.04, 0.06], [0.07, 0.13, 0.07], [0.3, 0, sx * 0.95], 10);
    const F = { c: [0, y0 + 0.02, 0], rx: bx, ry: by * 0.85, rz: bz };
    return { F, top: [0, y0 + by * 0.98, 0], back: [0, y0 + 0.04, -bz * 0.9], W: [bx * 0.65, y0 + 0.1, -bz * 0.5], hand: [bx * 1.12, y0 + 0.06, 0.1], tailP: [0, y0 - 0.3, -bz], neck: [0, y0 - 0.1, 0], body: { c: [0, y0 - 0.05, 0], r: [bx * 1.05, by * 1.2, bz * 1.05] }, y0, bx, by, bz };
  },
  // огонёк: шарик, вверх — язычок пламени
  wisp(P) {
    const y0 = 0.4, bx = 0.3, by = 0.3, bz = 0.28;
    P.sph('main', [0, y0, 0], [bx, by, bz], null, 16);
    P.cone('main', [0, y0 + 0.31, -0.05], 0.235, 0.42, [-0.18, 0, 0], 14, [1, 1, 0.95]);
    for (const sx of [-1, 1]) P.cone('main', [sx * 0.19, y0 + 0.23, -0.03], 0.1, 0.3, [0, 0, -sx * 0.55], 10);
    P.sph('main', [0, y0 - 0.34, -0.06], 0.06, null, 10); P.sph('main', [0.03, y0 - 0.44, -0.08], 0.035, null, 8);
    const F = { c: [0, y0 - 0.02, 0], rx: bx, ry: by * 0.85, rz: bz };
    return { F, top: [0, y0 + by * 0.95, -0.02], back: [0, y0 + 0.05, -bz * 0.9], W: [bx * 0.7, y0 + 0.08, -bz * 0.4], hand: [bx * 1.0, y0 - 0.05, 0.1], tailP: [0, y0 - 0.2, -bz], neck: [0, y0 - 0.15, 0], body: { c: [0, y0 + 0.1, 0], r: [bx * 1.1, by * 1.4, bz * 1.1] }, y0, bx, by, bz };
  },
  // облачко: шар и пушистые комочки вокруг
  cloud(P) {
    const y0 = 0.42, bx = 0.32, by = 0.25, bz = 0.28;
    P.sph('main', [0, y0, 0], [bx, by, bz], null, 14);
    const puffs = [[-0.27, -0.04, -0.02, 0.17], [0.27, -0.04, -0.02, 0.17], [-0.15, 0.17, -0.04, 0.17], [0.11, 0.2, -0.05, 0.19], [0, 0.08, -0.17, 0.21], [-0.37, -0.1, -0.08, 0.11], [0.38, -0.1, -0.08, 0.11]];
    for (const [x, y, z, r] of puffs) P.sph('main', [x, y0 + y, z], r, null, 12);
    const F = { c: [0, y0 - 0.01, 0.02], rx: bx, ry: by, rz: bz };
    return { F, top: [0.05, y0 + 0.37, -0.04], back: [0, y0 + 0.1, -0.3], W: [0.42, y0 + 0.08, -0.15], hand: [0.42, y0 - 0.05, 0.05], tailP: [0, y0 - 0.1, -0.3], neck: [0, y0 - 0.2, 0], body: { c: [0, y0, 0], r: [0.5, 0.32, 0.34] }, y0, bx, by, bz };
  },
  // кругляш на ножках (S.b — размер тела)
  blob(P, S, ft) {
    const [bx, by, bz] = S.b || [0.34, 0.32, 0.32];
    const feet = !ft.has('nofeet') && !S.hover;
    const y0 = by * 0.95 + (feet ? 0.05 : 0);
    P.sph('main', [0, y0, 0], [bx, by, bz], null, S.lowpoly ? 7 : 16);
    if (feet) for (const sx of [-1, 1]) P.sph(S.feet || 'second', [sx * bx * 0.42, 0.05, bz * 0.32], [bx * 0.24, 0.06, bx * 0.3], null, 10);
    for (const sx of [-1, 1]) P.sph('main', [sx * bx * 0.97, y0 - by * 0.12, bz * 0.12], [0.075, 0.12, 0.075], [0, 0, sx * 0.55], S.lowpoly ? 6 : 10);
    const F = { c: [0, y0 + by * 0.1, 0], rx: bx, ry: by * 0.8, rz: bz };
    return { F, top: [0, y0 + by * 0.97, -0.01], back: [0, y0 + by * 0.3, -bz * 0.85], W: [bx * 0.62, y0 + by * 0.4, -bz * 0.5], hand: [bx * 1.02, y0 - by * 0.3, bz * 0.2], tailP: [0, y0 - by * 0.45, -bz * 0.92], neck: [0, y0 - by * 0.2, 0], body: { c: [0, y0, 0], r: [bx, by, bz] }, y0, bx, by, bz };
  },
  // в платье-колокольчике: голова отдельно, рукава
  robe(P, S) {
    const rh = 0.44, rb = 0.3;
    P.cyl('main', [0, rh / 2, 0], 0.14, rb, rh, null, 18);
    P.tor(S.trim || 'accent', [0, 0.025, 0], rb * 0.97, 0.03, [PI / 2, 0, 0], PI * 2, 24);
    const hr = 0.25, hc = [0, rh + hr * 0.75, 0.02];
    P.sph('second', hc, [hr, hr * 0.95, hr * 0.95], null, 16);
    for (const sx of [-1, 1]) {
      P.seg('main', [sx * 0.11, rh * 0.82, 0], [sx * 0.25, rh * 0.42, 0.08], 0.06, 0.085, 10);
      P.sph('second', [sx * 0.26, rh * 0.36, 0.1], 0.05, null, 10);
    }
    const F = { c: hc, rx: hr, ry: hr * 0.95, rz: hr * 0.95 };
    return { F, top: [0, hc[1] + hr * 0.9, 0.01], back: [0, rh * 0.75, -0.13], W: [0.1, rh * 0.82, -0.1], hand: [0.26, rh * 0.36, 0.1], tailP: [0, 0.1, -0.25], neck: [0, rh + 0.01, 0], body: { c: [0, rh * 0.45, 0], r: [rb, rh * 0.55, rb] }, y0: rh * 0.5, bx: rb, by: rh * 0.5, bz: rb };
  },
  // джинн: тело, вниз — хвостик-дымок спиралью
  genie(P) {
    const y0 = 0.66;
    P.sph('main', [0, y0, 0], [0.3, 0.25, 0.25], null, 16);
    for (let k = 0; k < 8; k++) {
      const t = (k + 1) / 8, a = t * PI * 1.6;
      P.sph('main', [Math.sin(a) * 0.13 * t, y0 - 0.16 - t * 0.46, -Math.cos(a) * 0.08 * t + 0.02], 0.19 * (1 - t * 0.78), null, 12);
    }
    P.tor('accent', [0, y0 - 0.12, 0], 0.262, 0.028, [PI / 2, 0, 0], PI * 2, 22);
    const hr = 0.25, hc = [0, y0 + 0.32, 0.02];
    P.sph('main', hc, [hr, hr * 0.95, hr * 0.95], null, 16);
    for (const sx of [-1, 1]) {
      P.seg('main', [sx * 0.2, y0 + 0.08, 0], [sx * 0.33, y0 - 0.06, 0.1], 0.06, 0.055, 10);
      P.sph('main', [sx * 0.34, y0 - 0.09, 0.12], 0.055, null, 10);
      P.tor('accent', [sx * 0.33, y0 - 0.05, 0.1], 0.055, 0.016, [PI / 2, 0, sx * 0.6], PI * 2, 14);
    }
    const F = { c: hc, rx: hr, ry: hr * 0.95, rz: hr * 0.95 };
    return { F, top: [0, hc[1] + hr * 0.92, 0], back: [0, y0 + 0.05, -0.2], W: [0.2, y0 + 0.1, -0.12], hand: [0.34, y0 - 0.09, 0.12], tailP: [0, y0 - 0.3, -0.1], neck: [0, y0 + 0.14, 0], body: { c: [0, y0, 0], r: [0.27, 0.23, 0.23] }, y0, bx: 0.27, by: 0.23, bz: 0.23 };
  },
  // голем: угловатые камни
  golem(P) {
    const y0 = 0.44;
    P.sph('main', [0, y0, 0], [0.36, 0.3, 0.3], null, 7);
    const hr = 0.21, hc = [0, y0 + 0.34, 0.07];
    P.sph('main', hc, [hr * 1.15, hr, hr * 1.02], null, 7);
    for (const sx of [-1, 1]) {
      P.sph('main', [sx * 0.39, y0 + 0.1, 0], 0.14, null, 6);
      P.sph('main', [sx * 0.46, y0 - 0.12, 0.06], [0.12, 0.17, 0.12], null, 6);
      P.sph('second', [sx * 0.47, y0 - 0.3, 0.09], 0.11, null, 6);
      P.sph('second', [sx * 0.17, 0.09, 0.02], [0.13, 0.1, 0.14], null, 6);
    }
    const F = { c: hc, rx: hr * 1.15, ry: hr, rz: hr * 1.02 };
    return { F, top: [0, hc[1] + hr * 0.95, 0.04], back: [0, y0 + 0.15, -0.27], W: [0.3, y0 + 0.2, -0.2], hand: [0.47, y0 - 0.3, 0.09], tailP: [0, y0 - 0.2, -0.3], neck: [0, y0 + 0.22, 0], body: { c: [0, y0, 0], r: [0.36, 0.3, 0.3] }, y0, bx: 0.36, by: 0.3, bz: 0.3 };
  },
  // грибочек: лицо на ножке, сверху шляпка
  shroom(P) {
    const y0 = 0.3;
    P.sph('second', [0, y0, 0], [0.25, 0.28, 0.23], null, 14);
    for (const sx of [-1, 1]) P.sph('second', [sx * 0.11, 0.04, 0.08], [0.07, 0.045, 0.08], null, 8);
    P.sph('main', [0, 0.64, -0.01], [0.42, 0.22, 0.4], null, 18);
    P.cyl('#f3e3c8', [0, 0.53, -0.01], 0.36, 0.3, 0.05, null, 20);
    for (const sx of [-1, 1]) P.sph('second', [sx * 0.25, y0 - 0.04, 0.06], [0.06, 0.1, 0.06], [0, 0, sx * 0.5], 8);
    const F = { c: [0, y0 - 0.02, 0], rx: 0.25, ry: 0.24, rz: 0.23 };
    return { F, top: [0, 0.84, -0.01], back: [0, y0 + 0.05, -0.2], W: [0.18, y0 + 0.08, -0.12], hand: [0.27, y0 - 0.08, 0.08], tailP: [0, y0 - 0.15, -0.22], neck: [0, y0 + 0.2, 0], body: { c: [0, 0.64, 0], r: [0.42, 0.22, 0.4] }, y0, bx: 0.25, by: 0.28, bz: 0.23, cap: 1 };
  },
  // ёлочка: зелёный кругляш, сверху ярусы, игрушки и звезда
  tree(P) {
    const y0 = 0.36;
    P.sph('main', [0, y0, 0], [0.33, 0.3, 0.31], null, 16);
    P.cyl('second', [0, 0.04, 0], 0.09, 0.1, 0.09, null, 10);
    P.cone('main', [0, y0 + 0.36, -0.03], 0.3, 0.34, null, 14);
    P.cone('main', [0, y0 + 0.57, -0.03], 0.21, 0.28, null, 14);
    for (const sx of [-1, 1]) P.cone('main', [sx * 0.36, y0 - 0.02, 0.04], 0.07, 0.2, [0, 0, -sx * 1.2], 8);
    P.star('g:#ffe14d', [0, y0 + 0.79, -0.03], 0.1, null, 0.05);
    const balls = [[0.2, y0 + 0.3, 0.12], [-0.17, y0 + 0.33, 0.13], [0.07, y0 + 0.5, 0.11], [-0.1, y0 + 0.56, 0.06], [0.27, y0 - 0.12, 0.17], [-0.26, y0 - 0.14, 0.18], [0.02, y0 + 0.38, 0.19]];
    balls.forEach((p, k) => P.sph('g:' + RB[k % RB.length], p, 0.035, null, 8));
    const F = { c: [0, y0 + 0.0, 0], rx: 0.33, ry: 0.26, rz: 0.31 };
    return { F, top: [0, y0 + 0.86, -0.03], back: [0, y0 + 0.1, -0.28], W: [0.25, y0 + 0.12, -0.2], hand: [0.45, y0 + 0.05, 0.05], tailP: [0, y0 - 0.1, -0.3], neck: [0, y0 + 0.2, 0], body: { c: [0, y0 + 0.1, 0], r: [0.36, 0.45, 0.33] }, y0, bx: 0.33, by: 0.3, bz: 0.31 };
  },
  // свечка: столбик с капельками воска, сверху огонёк
  candle(P) {
    const h = 0.56, r = 0.22;
    P.cyl('main', [0, 0.02 + h / 2, 0], r, r * 1.06, h, null, 20);
    P.cyl('main', [0, 0.02 + h, 0], r * 0.92, r, 0.03, null, 20);
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * PI * 2 + 0.3, L = [0.05, 0.11, 0.07, 0.15, 0.06, 0.1, 0.13, 0.07][k];
      P.sph('main', [Math.sin(a) * r * 0.98, 0.02 + h - 0.01, Math.cos(a) * r * 0.98], [0.055, 0.045, 0.055], null, 8);
      if (Math.abs(Math.sin(a)) > 0.5) P.sph('main', [Math.sin(a) * r * 1.01, 0.02 + h - L * 0.55, Math.cos(a) * r * 1.01], [0.035, L * 0.6, 0.035], null, 8);
    }
    P.seg('dark', [0, 0.02 + h, 0], [0, 0.02 + h + 0.07, 0], 0.012);
    const fy = 0.02 + h + 0.15;
    P.sph('g:#ff9a1f', [0, fy, 0], [0.075, 0.11, 0.075], null, 10);
    P.cone('g:#ffb02e', [0, fy + 0.11, 0], 0.06, 0.14, null, 10);
    P.sph('g:#fff3b0', [0, fy - 0.02, 0.04], [0.04, 0.06, 0.04], null, 8);
    for (const sx of [-1, 1]) P.sph('main', [sx * r * 1.02, 0.28, 0.04], [0.05, 0.09, 0.05], [0, 0, sx * 0.4], 8);
    const F = { c: [0, 0.33, 0], rx: r, ry: 0.25, rz: r, cyl: 1 };
    return { F, top: [0, fy + 0.2, 0], back: [0, 0.35, -r], W: [r * 0.8, 0.42, -0.12], hand: [r * 1.05, 0.22, 0.06], tailP: [0, 0.15, -r], neck: [0, 0.45, 0], body: { c: [0, 0.3, 0], r: [r, 0.3, r] }, y0: 0.3, bx: r, by: 0.3, bz: r };
  },
  // звёздочка: пухлая серединка и пять закруглённых лучей
  star(P) {
    const y0 = 0.46;
    P.sph('main', [0, y0, 0], [0.25, 0.25, 0.19], null, 16);
    for (let k = 0; k < 5; k++) {
      const a = PI / 2 + k * PI * 2 / 5, c = Math.cos(a), s = Math.sin(a);
      P.cone('main', [c * 0.3, y0 + s * 0.3, 0], 0.14, 0.3, [0, 0, a - PI / 2], 12, [1, 1, 0.62]);
      P.sph('main', [c * 0.43, y0 + s * 0.43, 0], [0.035, 0.035, 0.03], null, 8);
    }
    const F = { c: [0, y0 + 0.01, 0.0], rx: 0.25, ry: 0.24, rz: 0.19 };
    return { F, top: [0, y0 + 0.45, 0], back: [0, y0, -0.17], W: [0.2, y0 + 0.05, -0.12], hand: [0.4, y0 + 0.12, 0.04], tailP: [0, y0 - 0.2, -0.15], neck: [0, y0 - 0.2, 0], body: { c: [0, y0, 0], r: [0.42, 0.42, 0.2] }, y0, bx: 0.25, by: 0.25, bz: 0.19 };
  },
  // снеговичок: два снежных шара, руки-веточки
  snowman(P) {
    P.sph('main', [0, 0.27, 0], [0.3, 0.27, 0.29], null, 16);
    const hr = 0.23, hc = [0, 0.27 + 0.25 + hr * 0.6, 0.02];
    P.sph('main', hc, hr, null, 16);
    for (const y of [0.36, 0.24]) P.sph('dark', [0, y, 0.285 - (0.36 - y) * 0.1], 0.028, null, 8);
    for (const sx of [-1, 1]) {
      const a = [sx * 0.26, 0.4, 0], b = [sx * 0.5, 0.55, 0.03];
      P.seg('#6b4020', a, b, 0.018, 0.012, 6);
      P.seg('#6b4020', [sx * 0.42, 0.5, 0.02], [sx * 0.47, 0.62, 0.03], 0.011, 0.008, 5);
    }
    const F = { c: hc, rx: hr, ry: hr * 0.95, rz: hr };
    return { F, top: [0, hc[1] + hr * 0.95, 0.02], back: [0, 0.4, -0.27], W: [0.2, 0.45, -0.18], hand: [0.5, 0.55, 0.03], tailP: [0, 0.2, -0.28], neck: [0, 0.54, 0.01], neckR: 0.19, body: { c: [0, 0.27, 0], r: [0.3, 0.27, 0.29] }, y0: 0.27, bx: 0.3, by: 0.27, bz: 0.29 };
  },
  // китайский фонарик с кисточкой
  lantern(P) {
    const y0 = 0.46;
    P.sph('main', [0, y0, 0], [0.3, 0.32, 0.3], null, 18);
    P.cyl('accent', [0, y0 + 0.31, 0], 0.12, 0.16, 0.07, null, 16);
    P.cyl('accent', [0, y0 - 0.31, 0], 0.16, 0.12, 0.07, null, 16);
    P.tor('accent', [0, y0 + 0.4, 0], 0.05, 0.013, null, PI * 2, 12);
    P.seg('accent', [0, y0 - 0.34, 0], [0, y0 - 0.44, 0], 0.012);
    P.cone('accent', [0, y0 - 0.5, 0], 0.045, 0.12, [PI, 0, 0], 8);
    const F = { c: [0, y0 - 0.02, 0], rx: 0.3, ry: 0.27, rz: 0.3 };
    return { F, top: [0, y0 + 0.36, 0], back: [0, y0, -0.28], W: [0.24, y0 + 0.08, -0.18], hand: [0.32, y0 - 0.1, 0.06], tailP: [0, y0 - 0.2, -0.28], neck: [0, y0 - 0.2, 0], body: { c: [0, y0, 0], r: [0.3, 0.32, 0.3] }, y0, bx: 0.3, by: 0.32, bz: 0.3 };
  },
  // пузырёк: прозрачный шар, внутри светлое сердечко-ядро
  bubble(P) {
    const y0 = 0.42;
    P.sph('q:#e6f8ff', [0, y0, 0], 0.36, null, 22);
    P.sph('main', [0, y0 - 0.03, -0.04], [0.26, 0.26, 0.24], null, 16);
    P.tor('q:#ffffff', [0, y0, 0], 0.36, 0.012, [PI / 2 - 0.3, 0, 0.2], PI * 2, 28);
    P.sph('white', [-0.16, y0 + 0.19, 0.24], [0.07, 0.04, 0.02], [0.4, -0.5, 0.7], 10);
    P.sph('white', [-0.23, y0 + 0.07, 0.25], [0.025, 0.025, 0.012], null, 8);
    const F = { c: [0, y0, 0], rx: 0.36, ry: 0.34, rz: 0.36 };
    return { F, top: [0, y0 + 0.36, 0], back: [0, y0, -0.34], W: [0.28, y0 + 0.08, -0.2], hand: [0.36, y0 - 0.1, 0.06], tailP: [0, y0 - 0.2, -0.3], neck: [0, y0 - 0.2, 0], body: { c: [0, y0, 0], r: [0.36, 0.36, 0.36] }, y0, bx: 0.36, by: 0.36, bz: 0.36 };
  },
  // вихрь: голова-шарик, вниз закручивается хвост-смерч
  swirl(P) {
    const y0 = 0.62;
    P.sph('main', [0, y0, 0], [0.28, 0.27, 0.26], null, 16);
    for (let k = 0; k < 10; k++) {
      const t = (k + 1) / 10, a = t * PI * 3.2, rr = 0.14 * (1 - t) + 0.03, r = 0.18 * (1 - t * 0.8);
      P.sph('main', [Math.sin(a) * rr, y0 - 0.16 - t * 0.5, Math.cos(a) * rr * 0.7 - 0.04], [r, r * 0.75, r], null, 12);
    }
    for (const sx of [-1, 1]) P.sph('main', [sx * 0.29, y0 - 0.06, 0.05], [0.06, 0.1, 0.06], [0, 0, sx * 0.7], 10);
    const F = { c: [0, y0 + 0.02, 0], rx: 0.28, ry: 0.24, rz: 0.26 };
    return { F, top: [0, y0 + 0.26, 0], back: [0, y0, -0.24], W: [0.2, y0 + 0.08, -0.15], hand: [0.32, y0 - 0.1, 0.06], tailP: [0, y0 - 0.3, -0.1], neck: [0, y0 - 0.18, 0], body: { c: [0, y0 - 0.15, 0], r: [0.3, 0.45, 0.28] }, y0, bx: 0.28, by: 0.27, bz: 0.26 };
  },
};

// ---------- лицо ----------
function face(P, S, F, H) {
  const er = Math.min(F.rx, F.ry) * (S.er || 0.26), eye = S.eye || 'cute';
  for (const sx of [-1, 1]) {
    const p = onFace(F, sx * 0.36, 0.08, -0.06);
    if (eye === 'cute') H.eye(P, p, er, sx);
    else if (eye === 'glow') {
      const i0 = P.items.length;
      P.sph('g:' + (S.ec || '#ffe14d'), p, [er * 0.9, er * 1.15, er * 0.7], null, 12);
      P.sph('white', [p[0] + sx * er * 0.25, p[1] + er * 0.35, p[2] + er * 0.62], er * 0.22, null, 8);
      for (let k = i0; k < P.items.length; k++) P.items[k].bk = p[1];
    } else {
      // закрытые глазки: sleepy — дужкой вниз (спит), happy — дужкой вверх (радуется)
      P.tor('dark', [p[0], p[1] + (eye === 'happy' ? -er * 0.3 : er * 0.2), p[2] + er * 0.45], er * 0.62, er * 0.14, eye === 'happy' ? null : [0, 0, PI], PI, 12);
    }
    if (!S.noblush) P.sph(S.blush || '#ff9cbc', onFace(F, sx * 0.6, -0.16, -0.06), [er * 0.82, er * 0.46, er * 0.3], null, 10);
  }
  const m = onFace(F, 0, -0.3, 0), rx = F.rx, ry = F.ry;
  switch (S.mo || 'smile') {
    case 'smile': P.tor('dark', m, rx * 0.11, 0.014, [0, 0, PI], PI, 12); break;
    case 'gsmile': P.tor('g:' + (S.ec || '#ffe14d'), m, rx * 0.11, 0.016, [0, 0, PI], PI, 12); break;
    case 'open':
      P.sph('#5a2030', [m[0], m[1] - ry * 0.02, m[2] - 0.01], [rx * 0.13, ry * 0.1, 0.035], null, 12);
      P.sph('#ff7a9a', [m[0], m[1] - ry * 0.06, m[2] + 0.008], [rx * 0.08, ry * 0.045, 0.03], null, 10); break;
    case 'grin':
      P.sph('#5a2030', [m[0], m[1] - ry * 0.02, m[2] - 0.01], [rx * 0.2, ry * 0.1, 0.035], null, 12);
      P.sph('#ff7a9a', [m[0], m[1] - ry * 0.07, m[2] + 0.006], [rx * 0.11, ry * 0.04, 0.03], null, 10);
      P.box('#ffffff', [m[0] + rx * 0.06, m[1] + ry * 0.05, m[2] + 0.018], [rx * 0.07, ry * 0.05, 0.02]); break;
    case 'o': P.sph('#5a2030', m, [rx * 0.055, ry * 0.07, 0.03], null, 10); break;
    case 'fang':
      P.tor('dark', m, rx * 0.11, 0.014, [0, 0, PI], PI, 12);
      for (const sx of [-1, 1]) P.cone('white', [m[0] + sx * rx * 0.07, m[1] - ry * 0.06, m[2] + 0.01], 0.016, 0.045, [PI, 0, 0], 5);
      break;
    case 'cat': for (const sx of [-1, 1]) P.tor('dark', [m[0] + sx * rx * 0.055, m[1] + ry * 0.02, m[2]], rx * 0.055, 0.012, [0, 0, PI], PI, 10); break;
  }
  if (S.nose === 'carrot') { const n = onFace(F, 0, -0.08, 0.02); P.cone('#ff8a1c', [n[0], n[1], n[2] + 0.07], 0.035, 0.16, [PI / 2, 0, 0], 8); }
}

// ---------- что есть у существа ----------
const FEAT = {
  sparkles(P, S, A) {
    const { c, r } = A.body;
    [[1.2, 0.5, 0.3], [-1.3, 0.75, 0.1], [0.9, -0.2, -0.6], [-0.7, 1.1, -0.4], [1.6, 1.0, -0.2]].forEach(([x, y, z], k) =>
      P.star('g:' + (k % 2 ? '#fff59a' : '#ffffff'), [c[0] + x * r[0], c[1] + y * r[1] * 0.6, c[2] + z * r[2]], 0.04 + (k % 3) * 0.012, [0, k * 0.7, 0], 0.02));
  },
  bow(P, S, A) {
    const F = A.F, x = F.c[0] + F.rx * 0.5, y = F.c[1] + F.ry * 0.92, z = F.c[2] + F.rz * 0.2;
    for (const sx of [-1, 1]) P.sph('accent', [x + sx * 0.075, y, z], [0.08, 0.055, 0.035], [0, 0, sx * 0.35], 10);
    P.sph('accent', [x, y, z + 0.015], 0.032, null, 8);
  },
  horns(P, S, A) {
    const F = A.F;
    for (const sx of [-1, 1]) P.cone(S.hc || 'accent', [F.c[0] + sx * F.rx * 0.45, A.top[1] + 0.02, F.c[2] - F.rz * 0.05], F.rx * 0.14, 0.16, [-0.15, 0, -sx * 0.35], 8);
  },
  halo(P, S, A) { P.tor('g:#ffe14d', [A.top[0], A.top[1] + 0.13, A.top[2] - 0.02], A.F.rx * 0.55, 0.026, [PI / 2 - 0.25, 0, 0], PI * 2, 24); },
  wingsF(P, S, A) {
    const [wx, wy, wz] = A.W;
    for (const sx of [-1, 1]) for (let j = 0; j < 3; j++)
      P.sph('#ffffff', [sx * (wx + 0.13 + j * 0.03), wy + 0.1 - j * 0.07, wz - 0.03 - j * 0.01], [0.18 - j * 0.035, 0.045, 0.09 - j * 0.01], [0, sx * 0.35, sx * (0.55 + j * 0.25)], 10);
  },
  wingsG(P, S, A) {
    const [wx, wy, wz] = A.W;
    for (const sx of [-1, 1]) {
      P.sph('q:#ffc6f2', [sx * (wx + 0.17), wy + 0.15, wz - 0.04], [0.19, 0.02, 0.13], [0, sx * 0.3, sx * 0.9], 12);
      P.sph('q:#b8ffe6', [sx * (wx + 0.13), wy - 0.03, wz - 0.04], [0.13, 0.02, 0.09], [0, sx * 0.3, sx * 0.35], 12);
    }
  },
  wingsB(P, S, A) {
    const [wx, wy, wz] = A.W;
    for (const sx of [-1, 1]) {
      P.sph('accent', [sx * (wx + 0.16), wy + 0.08, wz], [0.17, 0.022, 0.11], [0, 0, sx * 0.5], 10);
      P.sph('accent', [sx * (wx + 0.24), wy + 0.14, wz - 0.08], [0.12, 0.02, 0.08], [0, sx * 0.4, sx * 0.6], 10);
    }
  },
  crown(P, S, A, H) { H.crown(P, [A.top[0], A.top[1] - 0.02, A.top[2]], A.F.rx * 1.1); },
  flamehair(P, S, A) {
    const [x, y, z] = A.top;
    P.cone('g:#ffd23f', [x, y + 0.12, z - 0.03], 0.1, 0.3, [-0.2, 0, 0], 10);
    for (const sx of [-1, 1]) P.cone('g:#ff7a1f', [x + sx * 0.12, y + 0.06, z - 0.03], 0.08, 0.22, [-0.15, 0, -sx * 0.5], 8);
  },
  tailDevil(P, S, A) {
    const t = A.tailP, pts = [t, add(t, [0, -0.02, -0.12]), add(t, [0, 0.08, -0.24]), add(t, [0, 0.22, -0.27])];
    for (let i = 0; i < 3; i++) P.seg('main', pts[i], pts[i + 1], 0.028, 0.024, 7);
    P.cone('accent', add(pts[3], [0, 0.05, 0]), 0.07, 0.12, [0, 0, 0], 4, [1, 1, 0.35]);
  },
  hatWitch(P, S, A) {
    const F = A.F, s = F.rx, x = F.c[0], y = F.c[1] + F.ry * 0.62, z = F.c[2] - 0.02;
    P.cyl('accent', [x, y, z], s * 1.3, s * 1.3, 0.03, [-0.12, 0, 0], 24);
    P.cyl('#ffd23f', [x, y + 0.04, z - 0.005], s * 0.66, s * 0.68, 0.05, [-0.12, 0, 0], 18);
    P.cone('accent', [x, y + 0.22, z - 0.04], s * 0.66, 0.4, [-0.12, 0, 0.08], 16);
    P.cone('accent', [x + 0.08, y + 0.43, z - 0.1], 0.065, 0.17, [-0.4, 0, -1.0], 8);
  },
  hatWizard(P, S, A) {
    const F = A.F, s = F.rx, x = F.c[0], y = F.c[1] + F.ry * 0.62, z = F.c[2] - 0.02;
    P.cyl('accent', [x, y, z], s * 1.25, s * 1.25, 0.03, [-0.1, 0, 0], 24);
    P.cyl('accent', [x, y + 0.14, z - 0.02], s * 0.42, s * 0.68, 0.28, [-0.1, 0, 0], 16);
    P.cone('accent', [x - 0.03, y + 0.4, z - 0.08], s * 0.43, 0.28, [-0.35, 0, 0.25], 14);
    P.star('g:#ffe14d', [x - 0.02, y + 0.15, z + s * 0.56], 0.05, null, 0.02);
    P.star('g:#ffffff', [x + 0.08, y + 0.27, z + s * 0.36], 0.03, null, 0.02);
    P.star('g:#ffe14d', [x - 0.08, y + 0.33, z + s * 0.25], 0.025, null, 0.02);
  },
  nightcap(P, S, A) {
    const [x, y, z] = A.top, s = A.F.rx;
    const a0 = [x, y - 0.06, z], a1 = [x + 0.04, y + 0.12, z - 0.04], a2 = [x + 0.16, y + 0.22, z - 0.08], a3 = [x + 0.28, y + 0.17, z - 0.1];
    P.seg('accent', a0, a1, s * 0.62, s * 0.4, 14); P.seg('accent', a1, a2, s * 0.4, s * 0.18, 12); P.seg('accent', a2, a3, s * 0.18, s * 0.06, 10);
    P.tor('#ffffff', [x, y - 0.06, z], s * 0.62, 0.04, [PI / 2, 0, 0], PI * 2, 20);
    P.sph('#ffffff', a3, 0.06, null, 10);
  },
  leafhat(P, S, A) {
    const F = A.F, s = F.rx, x = F.c[0], y = F.c[1] + F.ry * 0.72, z = F.c[2] - 0.02;
    P.cone('accent', [x, y + 0.13, z - 0.05], s * 0.82, 0.34, [-0.4, 0, 0], 14);
    P.sph('#7dd65a', [x + 0.1, y + 0.03, z + s * 0.45], [0.07, 0.02, 0.04], [0, 0.4, 0.5], 8);
    P.sph('#ff4a4a', [x - 0.02, y + 0.32, z - 0.18], 0.035, null, 8);
  },
  elfears(P, S, A) {
    const F = A.F;
    for (const sx of [-1, 1]) P.cone('second', [F.c[0] + sx * F.rx * 1.02, F.c[1] + F.ry * 0.15, F.c[2] - 0.03], 0.06, 0.2, [0, 0, -sx * (PI / 2 - 0.45)], 8, [1, 1, 0.5]);
  },
  hair(P, S, A) {
    const F = A.F, h = S.hair || '#5a3515';
    P.sph(h, [F.c[0], F.c[1] + F.ry * 0.36, F.c[2] - F.rz * 0.08], [F.rx * 1.06, F.ry * 0.74, F.rz * 1.02], null, 16);
    P.sph(h, [F.c[0], F.c[1] - F.ry * 0.25, F.c[2] - F.rz * 0.42], [F.rx * 0.98, F.ry * 1.0, F.rz * 0.62], null, 14);
    for (const sx of [-1, 1]) P.sph(h, [F.c[0] + sx * F.rx * 0.78, F.c[1] - F.ry * 0.2, F.c[2] + F.rz * 0.05], [F.rx * 0.28, F.ry * 0.55, F.rz * 0.35], [0, 0, sx * 0.15], 10);
  },
  beard(P, S, A) {
    const F = A.F, c = S.bc || '#ffffff', b = onFace(F, 0, -0.52, -0.3);
    P.sph(c, b, [F.rx * 0.66, F.ry * 0.58, F.rz * 0.45], null, 14);
    P.cone(c, [b[0], b[1] - F.ry * 0.62, b[2] + 0.02], F.rx * 0.38, F.ry * 0.5, [PI + 0.15, 0, 0], 10);
    for (const sx of [-1, 1]) P.sph(c, onFace(F, sx * 0.17, -0.2, 0.02), [F.rx * 0.2, F.ry * 0.09, 0.05], [0, 0, sx * 0.35], 10);
  },
  bandage(P, S, A) {
    const { y0, bx, by, bz } = A;
    [[0.84, 0.15], [0.62, -0.12], [-0.48, 0.1], [-0.7, -0.08]].forEach(([t, tilt]) => {
      const k = Math.sqrt(1 - t * t) * 1.02;
      P.tor('second', [0, y0 + by * t, 0], bx * k, 0.024, [PI / 2 + tilt, 0, tilt * 0.5], PI * 2, 26, [1, bz / bx, 1]);
    });
    P.sph('second', [bx * 0.55, y0 - by * 0.55, bz * 0.75], [0.05, 0.11, 0.02], [0.3, 0, 0.3], 8);
  },
  cape(P, S, A) {
    const { y0, bx, by, bz } = A;
    P.sph('accent', [0, y0 - 0.02, -bz * 0.62], [bx * 1.12, by * 1.02, 0.08], [-0.15, 0, 0], 16);
    P.sph('second', [0, y0 - 0.02, -bz * 0.56], [bx * 1.02, by * 0.92, 0.05], [-0.15, 0, 0], 16);
  },
  hairSlick(P, S, A) {
    const F = A.F;
    P.sph('#2b2238', [F.c[0], F.c[1] + F.ry * 0.74, F.c[2] - F.rz * 0.1], [F.rx * 0.96, F.ry * 0.5, F.rz * 0.96], null, 16);
    P.cone('#2b2238', onFace(F, 0, 0.62, -0.02), 0.1, 0.2, [PI - 0.45, 0, 0], 8, [1, 1, 0.5]);
  },
  scarf(P, S, A) {
    const n = A.neck, r = A.neckR || 0.2;
    P.tor('accent', n, r, 0.055, [PI / 2, 0, 0], PI * 2, 22);
    P.sph('accent', [n[0] + 0.11, n[1] - 0.12, n[2] + r * 0.9], [0.055, 0.13, 0.03], [0.2, 0, 0.25], 10);
    for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2; P.tor('#ffffff', [n[0] + Math.sin(a) * r, n[1], n[2] + Math.cos(a) * r], 0.056, 0.012, [0, a, 0], PI * 2, 10); }
  },
  wand(P, S, A) {
    const h = A.hand, t = add(h, [0.06, 0.24, 0.06]);
    P.seg('#ffffff', h, t, 0.012, 0.01, 6);
    P.star('g:#ffe14d', add(t, [0, 0.03, 0]), 0.065, null, 0.03);
  },
  staff(P, S, A) {
    const h = A.hand, x = -h[0] - 0.02, z = h[2] + 0.02;
    P.seg('#8b5a2b', [x, 0.02, z], [x, h[1] + 0.5, z], 0.02, 0.022, 8);
    P.gem('g:#7fe8ff', [x, h[1] + 0.6, z], 0.07, 0.18, null, 6);
    P.tor('#ffcc33', [x, h[1] + 0.5, z], 0.035, 0.012, [PI / 2, 0, 0], PI * 2, 12);
  },
  broom(P, S, A) {
    const a = [-0.36, 0.1, -0.24], b = [0.3, 0.6, -0.27];
    P.seg('#8b5a2b', a, b, 0.017, 0.017, 6);
    P.seg('#e0b050', [-0.3, 0.145, -0.24], [-0.48, 0.02, -0.235], 0.03, 0.085, 10);
    P.tor('#a8743f', [-0.31, 0.137, -0.24], 0.034, 0.01, [0, PI / 2, 0.64], PI * 2, 10);
  },
  branches(P, S, A) {
    const F = A.F;
    for (const sx of [-1, 1]) {
      const a = [F.c[0] + sx * F.rx * 0.4, A.top[1] - 0.04, F.c[2] - F.rz * 0.1], b = [a[0] + sx * 0.14, a[1] + 0.28, a[2] - 0.05];
      P.seg('second', a, b, 0.03, 0.022, 7); P.seg('second', [a[0] + sx * 0.07, a[1] + 0.14, a[2]], [a[0] + sx * 0.24, a[1] + 0.2, a[2] + 0.04], 0.02, 0.014, 6);
      P.seg('second', b, [b[0] + sx * 0.12, b[1] + 0.07, b[2]], 0.02, 0.014, 6); P.seg('second', b, [b[0] - sx * 0.02, b[1] + 0.13, b[2]], 0.018, 0.012, 6);
      for (const p of [[b[0] + sx * 0.13, b[1] + 0.08, b[2]], [b[0] - sx * 0.02, b[1] + 0.15, b[2]], [a[0] + sx * 0.25, a[1] + 0.21, a[2] + 0.04]]) P.sph('accent', p, [0.06, 0.035, 0.045], [0, 0, sx * 0.5], 8);
    }
  },
  rain(P, S, A) {
    const y = A.y0 - 0.3;
    [[-0.22, 0, 0.05], [-0.08, -0.1, 0.12], [0.24, -0.04, 0.02], [-0.3, -0.13, -0.08]].forEach(([x, dy, z]) => {
      P.sph('#7fc8ff', [x, y + dy, z], [0.032, 0.042, 0.032], null, 8);
      P.cone('#7fc8ff', [x, y + dy + 0.045, z], 0.028, 0.05, null, 6);
    });
    const b = [[0.12, y + 0.05, 0.14], [0.06, y - 0.07, 0.15], [0.14, y - 0.09, 0.15], [0.07, y - 0.22, 0.16]];
    for (let i = 0; i < 3; i++) P.seg('g:#fff36b', b[i], b[i + 1], 0.022, 0.018, 5);
  },
  stem(P, S, A) {
    const [x, y, z] = A.top;
    P.cyl('#5a8a2a', [x, y + 0.05, z], 0.035, 0.05, 0.13, [0.2, 0, 0.15], 8);
    P.sph('#4caf50', [x + 0.1, y + 0.03, z + 0.02], [0.1, 0.02, 0.06], [0, 0.3, 0.3], 8);
    P.tor('#5a8a2a', [x - 0.08, y + 0.06, z], 0.04, 0.009, [0, PI / 2, 0], PI * 1.6, 10);
  },
  capleaf(P, S, A) {
    const [x, y, z] = A.top;
    P.sph('#e8a040', [x + 0.12, y - 0.02, z + 0.08], [0.09, 0.018, 0.045], [0.2, 0.6, 0.25], 8);
    P.sph('#7dd65a', [x - 0.06, y + 0.0, z + 0.05], [0.07, 0.016, 0.035], [0.1, -0.5, -0.2], 8);
  },
  heart(P, S, A) {
    const { y0, by, bz } = A, c = [0, y0 - by * 0.32, bz * 0.96];
    for (const sx of [-1, 1]) P.sph('#ff4a7a', [c[0] + sx * 0.045, c[1] + 0.02, c[2]], [0.055, 0.055, 0.04], null, 10);
    P.cone('#ff4a7a', [c[0], c[1] - 0.045, c[2]], 0.085, 0.09, [PI, 0, 0], 12, [1, 1, 0.45]);
  },
  curl(P, S, A) { P.tor('accent', [A.top[0], A.top[1] + 0.035, A.top[2] + 0.02], 0.04, 0.014, null, PI * 1.5, 10); },
  kokoshnik(P, S, A) {
    const F = A.F, c = [F.c[0], F.c[1] + F.ry * 0.62, F.c[2] - F.rz * 0.05], R = F.rx * 0.92;
    P.cyl('#bfe8ff', c, R, R, 0.04, [PI / 2 - 0.15, 0, 0], 26);
    P.gem('g:#7fe8ff', [c[0], c[1] + R * 0.55, c[2] + 0.05], 0.045, 0.12, [0.15, 0, 0], 6);
    for (let k = 0; k < 9; k++) { const a = PI * (0.12 + k / 8 * 0.76); P.sph('#ffffff', [c[0] + Math.cos(a) * R, c[1] + Math.sin(a) * R, c[2] - 0.0], 0.025, null, 8); }
  },
  topknot(P, S, A) {
    const [x, y, z] = A.top;
    P.sph('#2b2f3a', [x, y + 0.02, z - 0.02], 0.065, null, 10);
    P.seg('#2b2f3a', [x, y + 0.06, z - 0.03], [x - 0.06, y + 0.22, z - 0.12], 0.04, 0.012, 8);
    P.tor('accent', [x, y + 0.07, z - 0.03], 0.04, 0.012, [PI / 2, 0, 0], PI * 2, 12);
  },
  earrings(P, S, A) {
    const F = A.F;
    for (const sx of [-1, 1]) P.tor('#ffcc33', [F.c[0] + sx * F.rx * 0.98, F.c[1] - F.ry * 0.32, F.c[2]], 0.04, 0.011, [0, PI / 2, 0], PI * 2, 12);
  },
  rays(P, S, A) {
    const F = A.F;
    for (let k = 0; k < 10; k++) { const a = k / 10 * PI * 2; P.cone('g:#ffb52e', [F.c[0] + Math.cos(a) * F.rx * 1.22, F.c[1] + Math.sin(a) * F.ry * 1.35, F.c[2] - F.rz * 0.35], 0.06, 0.16, [0, 0, a - PI / 2], 6); }
  },
  crescent(P, S, A) {
    const F = A.F, R = F.rx * 1.3, c = [F.c[0], F.c[1] + 0.02, F.c[2] - F.rz * 0.55];
    for (let k = 0; k <= 12; k++) { const t = k / 12, a = PI * (0.35 + t * 1.15), r = 0.018 + 0.075 * Math.sin(t * PI); P.sph('g:#ffe14d', [c[0] + Math.cos(a) * R, c[1] + Math.sin(a) * R, c[2]], r, null, 8); }
  },
  fins(P, S, A) {
    const F = A.F;
    for (const sx of [-1, 1]) P.sph('accent', [F.c[0] + sx * F.rx * 0.98, F.c[1] + F.ry * 0.15, F.c[2] - 0.02], [0.03, 0.12, 0.1], [0.3, 0, -sx * 0.5], 10);
  },
  lily(P, S, A) {
    const [x, y, z] = A.top, s = A.F.rx;
    P.cyl('#3fa34d', [x, y + 0.01, z], s * 0.78, s * 0.78, 0.025, [-0.15, 0, 0.1], 20);
    const c = [x + 0.06, y + 0.06, z + 0.02];
    for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2; P.sph('#ffb3d9', [c[0] + Math.cos(a) * 0.045, c[1] + 0.01, c[2] + Math.sin(a) * 0.045], [0.04, 0.025, 0.02], [0, -a, 0.6], 8); }
    P.sph('#ffe14d', [c[0], c[1] + 0.02, c[2]], 0.025, null, 8);
  },
  hairmess(P, S, A) {
    const F = A.F, h = S.hr || 'accent';
    for (let k = 0; k < 9; k++) {
      const az = (k - 4) * 0.38, el = 0.95 + (k % 3) * 0.17 - Math.abs(k - 4) * 0.08;
      const p = onBody(F.c, [F.rx, F.ry * 1.15, F.rz], az, el, 0.95), n = [p[0] - F.c[0], (p[1] - F.c[1]) * 1.4, p[2] - F.c[2] - 0.08];
      spike(P, h, p, n, 0.15 + (k % 2) * 0.05, 0.065);
    }
  },
  bowtie(P, S, A) {
    const c = onFace(A.F, 0, -0.66, -0.04);
    for (const sx of [-1, 1]) P.cone('second', [c[0] + sx * 0.05, c[1], c[2]], 0.045, 0.1, [0, 0, sx * PI / 2], 8, [1, 1, 0.5]);
    P.sph('second', c, [0.03, 0.03, 0.025], null, 8);
  },
  facepatch(P, S, A) { P.sph('second', onFace(A.F, 0, -0.05, -0.18), [A.F.rx * 0.74, A.F.ry * 0.72, A.F.rz * 0.32], null, 14); },
  shirt(P, S, A) {
    const { y0, bx, by, bz } = A;
    P.sph('accent', [0, y0 - by * 0.32, 0], [bx * 1.02, by * 0.66, bz * 1.02], null, 16);
    for (let k = 0; k < 3; k++) P.sph('#ffffff', [0, y0 - by * (0.3 + k * 0.16), bz * 1.01 - k * 0.012], 0.018, null, 6);
  },
  flower(P, S, A) {
    const F = A.F, c = [F.c[0] + F.rx * 0.55, F.c[1] + F.ry * 0.75, F.c[2] + F.rz * 0.35];
    for (let k = 0; k < 5; k++) { const a = k / 5 * PI * 2; P.sph('accent', [c[0] + Math.cos(a) * 0.055, c[1] + Math.sin(a) * 0.055, c[2]], [0.045, 0.045, 0.018], null, 8); }
    P.sph('#ffe14d', [c[0], c[1], c[2] + 0.012], 0.03, null, 8);
  },
  petals(P, S, A) {
    const F = A.F;
    for (let k = 0; k < 10; k++) { const a = k / 10 * PI * 2; P.sph('accent', [F.c[0] + Math.cos(a) * F.rx * 1.08, F.c[1] + Math.sin(a) * F.ry * 1.15, F.c[2] - F.rz * 0.4], [0.12, 0.065, 0.04], [0, 0, a], 10); }
  },
  gems(P, S, A) {
    const [x, y, z] = A.top;
    P.gem('g:accent', [x, y + 0.08, z - 0.04], 0.055, 0.2, [-0.2, 0, 0], 6);
    P.gem('g:accent', [x + 0.1, y + 0.03, z - 0.06], 0.04, 0.14, [-0.2, 0, -0.5], 6);
    P.gem('g:accent', [x - 0.1, y + 0.03, z - 0.06], 0.04, 0.14, [-0.2, 0, 0.5], 6);
    if (S.sh === 'golem') for (const sx of [-1, 1]) P.gem('g:accent', [sx * 0.4, A.y0 + 0.24, -0.02], 0.045, 0.16, [0, 0, -sx * 0.45], 6);
  },
  icecrown(P, S, A) {
    const [x, y, z] = A.top;
    for (let k = -2; k <= 2; k++) P.gem(k % 2 ? 'g:#bff6ff' : 'q:#e0faff', [x + k * 0.075, y + 0.06 - Math.abs(k) * 0.02, z - 0.02], 0.04, 0.2 - Math.abs(k) * 0.04, [-0.1, 0, -k * 0.3], 6);
  },
  furhat(P, S, A) {
    const F = A.F, s = F.rx, x = F.c[0], y = F.c[1] + F.ry * 0.7, z = F.c[2] - 0.02;
    P.sph('main', [x, y + 0.08, z - 0.02], [s * 0.82, s * 0.62, s * 0.82], null, 16);
    P.tor('#ffffff', [x, y, z - 0.01], s * 0.86, 0.06, [PI / 2 - 0.1, 0, 0], PI * 2, 22);
  },
  rainbow(P, S, A) {
    const { c } = A.body;
    for (let k = 0; k < 6; k++) P.tor('g:' + RB[k], [c[0], c[1] + 0.08, c[2] - 0.22], 0.5 - k * 0.045, 0.022, null, PI, 20);
  },
};

// собрать существо: форма + лицо + всё, что у него есть
export function spiritParts(P, S, H) {
  const ft = new Set(S.ft || []);
  const A = (SHAPES[S.sh] || SHAPES.blob)(P, S, ft);
  face(P, S, ft.has('facepatch') ? { ...A.F, rz: A.F.rz * 1.13 } : A.F, H);
  for (const f of ft) if (FEAT[f]) FEAT[f](P, S, A, H);
  return A;
}
