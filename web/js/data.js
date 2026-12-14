// Яйцеброс — все числа игры: яйца, питомцы, шансы, цены, прокачки.
// Файл без three.js, чтобы его можно было проверять и в node (tools/sim.mjs).
import { SPIRITS } from './spirits.js?v=1.14.0';

export const VERSION = '1.14.0';

// ---------- числа ----------
const UNITS = [[1e21, 'скст'], [1e18, 'квнт'], [1e15, 'квдр'], [1e12, 'трлн'], [1e9, 'млрд'], [1e6, 'млн'], [1e3, 'тыс']];
export function fmt(n) {
  n = Math.floor(n || 0);
  if (n < 10000) return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  for (const [v, u] of UNITS) if (n >= v) {
    const x = n / v;
    const s = x >= 100 ? String(Math.floor(x)) : x >= 10 ? String(Math.floor(x * 10) / 10) : String(Math.floor(x * 100) / 100);
    return s.replace('.', ',') + ' ' + u;
  }
  return String(n);
}
const WORDS = [[1e18, ['квинтиллион', 'квинтиллиона', 'квинтиллионов']], [1e15, ['квадриллион', 'квадриллиона', 'квадриллионов']], [1e12, ['триллион', 'триллиона', 'триллионов']], [1e9, ['миллиард', 'миллиарда', 'миллиардов']], [1e6, ['миллион', 'миллиона', 'миллионов']], [1e3, ['тысяча', 'тысячи', 'тысяч']]];
function plural(n, f) { const a = Math.floor(Math.abs(n)); if (a !== Math.abs(n)) return f[1]; const d = a % 10, h = a % 100; return d === 1 && h !== 11 ? f[0] : d >= 2 && d <= 4 && (h < 12 || h > 14) ? f[1] : f[2]; }
// цена словами: «2 квинтиллиона», «1,5 миллиона»
export function fmtWords(n) {
  n = Math.floor(n || 0);
  for (const [v, f] of WORDS) if (n >= v) { const x = Math.round(n / v * 10) / 10; return String(x).replace('.', ',') + ' ' + plural(x, f); }
  return String(n);
}
export function fmtH(m) { return m >= 10000 ? fmt(m / 1000) + ' км' : fmt(m) + ' м'; }
export function fmtPct(p) {
  if (p > 0 && p < 0.00001) return '1 из ' + fmt(Math.round(1 / p));
  const x = p * 100;
  if (x >= 10) return Math.round(x) + '%';
  if (x >= 1) return (Math.round(x * 10) / 10 + '%').replace('.', ',');
  if (x >= 0.1) return (Math.round(x * 100) / 100 + '%').replace('.', ',');
  return (Math.round(x * 1000) / 1000 + '%').replace('.', ',');
}

// ---------- загон ----------
// Цены прокачки загона — как придумал автор игры (20, 2000, 50 000 …), до 20 раз.
export const PEN_COST = [20, 2000, 5e4, 5e5, 1e6, 1.5e6, 5e6, 4e7, 5e8, 8e8, 1e9, 1.5e9, 5e9, 5e10, 5e11, 1e12, 5e12, 5e13, 5e14, 1e15];
export const PEN_MAX = PEN_COST.length; // 20
export const penCap = L => L === 0 ? 2 : 7 + (L - 1) * 3; // 2, 7, 10 … 64
export const penHalf = L => 2.2 + Math.sqrt(penCap(L)) * 0.82; // половина стороны загона, м

// Заборы: у каждой прокачки свой вид.
// post: форма столбика, rails: сколько перекладин, top: что на верхушке.
export const FENCES = [
  { name: 'Простой деревянный', post: 'box', rails: 2, top: 'none', c1: '#8b5a2b', c2: '#a8743f', h: 0.9 },
  { name: 'Белый штакетник', post: 'picket', rails: 2, top: 'none', c1: '#ffffff', c2: '#e8e8e8', h: 1.0, dense: 1 },
  { name: 'Каменный', post: 'stone', rails: 0, top: 'none', c1: '#9a9a9a', c2: '#7d7d7d', h: 0.9, wall: 1 },
  { name: 'Кирпичный', post: 'box', rails: 0, top: 'cap', c1: '#c0553c', c2: '#e8dcc8', h: 1.0, wall: 1 },
  { name: 'Бамбуковый', post: 'round', rails: 3, top: 'none', c1: '#9bc23c', c2: '#6f9a28', h: 1.2, dense: 1 },
  { name: 'Ледяной', post: 'crystal', rails: 2, top: 'spike', c1: '#cdf3ff', c2: '#8fd3ff', h: 1.2, glow: 0.25 },
  { name: 'Железный', post: 'round', rails: 2, top: 'spike', c1: '#3e434d', c2: '#6b7280', h: 1.3, metal: 0.8, bars: 1 },
  { name: 'Конфетный', post: 'candy', rails: 2, top: 'ball', c1: '#ffffff', c2: '#ff4a6a', h: 1.2, c3: '#ffd23f' },
  { name: 'Коралловый', post: 'round', rails: 2, top: 'ball', c1: '#ff7f6a', c2: '#ffb199', h: 1.2, c3: '#7fe8ff' },
  { name: 'Золотой', post: 'round', rails: 2, top: 'ball', c1: '#ffc933', c2: '#ffdd6b', h: 1.3, metal: 0.95 },
  { name: 'Лавовый', post: 'stone', rails: 2, top: 'flame', c1: '#3a2020', c2: '#ff5a1f', h: 1.3, glowRail: 1 },
  { name: 'Кристальный', post: 'crystal', rails: 2, top: 'spike', c1: '#c9a6ff', c2: '#7fe8ff', h: 1.4, glow: 0.3 },
  { name: 'Облачный', post: 'cloud', rails: 2, top: 'ball', c1: '#ffffff', c2: '#bfe6ff', h: 1.3, c3: '#ffe98a' },
  { name: 'Неоновый', post: 'box', rails: 3, top: 'none', c1: '#1a1a2e', c2: '#00ffd5', h: 1.3, glowRail: 1, c3: '#ff2bd6' },
  { name: 'Изумрудный', post: 'crystal', rails: 2, top: 'star', c1: '#1fd388', c2: '#7dffc6', h: 1.5, glow: 0.35, metal: 0.4 },
  { name: 'Радужный', post: 'round', rails: 7, top: 'ball', c1: '#ffffff', c2: 'rainbow', h: 1.5 },
  { name: 'Лунный', post: 'stone', rails: 2, top: 'ball', c1: '#cfd0d8', c2: '#8a8a9a', h: 1.5, c3: '#ffe98a', glowTop: 1 },
  { name: 'Лазерный', post: 'box', rails: 4, top: 'ball', c1: '#2b2f3a', c2: '#ff2b4a', h: 1.6, glowRail: 1, laser: 1, c3: '#ff2b4a' },
  { name: 'Алмазный', post: 'crystal', rails: 2, top: 'star', c1: '#bff6ff', c2: '#ffffff', h: 1.7, glow: 0.45, metal: 0.3 },
  { name: 'Галактический', post: 'round', rails: 3, top: 'star', c1: '#3b1a6b', c2: '#ff5ad6', h: 1.8, glowRail: 1, c3: '#5ad6ff', glowTop: 1 },
  { name: 'Админский', post: 'crystal', rails: 3, top: 'crown', c1: '#ffd700', c2: 'rainbow', h: 2.0, glowRail: 1, glow: 0.4, metal: 0.8 },
];

// ---------- беговая дорожка ----------
export const TM_COST = [60, 900, 1.2e4, 1.5e5, 1.5e6, 1e7, 8e7, 6e8, 4e9, 2.5e10, 1.5e11, 1e12, 6e12, 4e13, 2.5e14, 1.5e15, 5e15, 2e16, 8e16, 3e17];
export const TM_MAX = TM_COST.length; // 20
export const tmSpeed = L => 6 + L * 5;                    // наибольшая скорость, км/ч
export const tmRamp = L => Math.max(0.6, 4.5 - L * 0.2);  // за сколько секунд разгоняется
export const tmGain = L => Math.round(Math.pow(2.45, L)); // силы в секунду на полной скорости
export const TREADMILLS = [
  { name: 'Простая дорожка', c1: '#6b7280', c2: '#2b2f3a', c3: '#9aa3b5', deco: 'none' },
  { name: 'Спортивная', c1: '#2b8cff', c2: '#22252e', c3: '#ffffff', deco: 'stripe' },
  { name: 'Красная гоночная', c1: '#e8333a', c2: '#22252e', c3: '#ffd23f', deco: 'stripe' },
  { name: 'Зелёная турбо', c1: '#2ecc71', c2: '#1d2b22', c3: '#d8ff9a', deco: 'fins' },
  { name: 'Оранжевая мега', c1: '#ff8a1c', c2: '#2a221c', c3: '#ffe0a0', deco: 'fins' },
  { name: 'Неоновая', c1: '#1a1a2e', c2: '#0d0d18', c3: '#00ffd5', deco: 'neon' },
  { name: 'Ледяная', c1: '#bfefff', c2: '#5aa8d6', c3: '#ffffff', deco: 'ice' },
  { name: 'Огненная', c1: '#3a2020', c2: '#1a0d0d', c3: '#ff5a1f', deco: 'flames' },
  { name: 'Золотая', c1: '#ffc933', c2: '#5a4310', c3: '#fff3b0', deco: 'gold' },
  { name: 'Конфетная', c1: '#ffb3e6', c2: '#ff4a6a', c3: '#ffffff', deco: 'candy' },
  { name: 'Крылатая', c1: '#ffffff', c2: '#3a5a8a', c3: '#ffe98a', deco: 'wings' },
  { name: 'Кристальная', c1: '#c9a6ff', c2: '#3b2a6b', c3: '#7fe8ff', deco: 'crystal' },
  { name: 'Ракетная', c1: '#e8e8f0', c2: '#2b2f3a', c3: '#ff5a1f', deco: 'rocket' },
  { name: 'Изумрудная', c1: '#1fd388', c2: '#0e5e3e', c3: '#7dffc6', deco: 'crystal' },
  { name: 'Лазерная', c1: '#2b2f3a', c2: '#0d0d12', c3: '#ff2b4a', deco: 'neon' },
  { name: 'Радужная', c1: '#ffffff', c2: '#2b2f3a', c3: 'rainbow', deco: 'rainbow' },
  { name: 'Лунная', c1: '#cfd0d8', c2: '#3a3a4a', c3: '#ffe98a', deco: 'rocket' },
  { name: 'Алмазная', c1: '#bff6ff', c2: '#3a6a8a', c3: '#ffffff', deco: 'crystal' },
  { name: 'Галактическая', c1: '#3b1a6b', c2: '#12002b', c3: '#ff5ad6', deco: 'wings' },
  { name: 'Солнечная', c1: '#ffd23f', c2: '#5a2a0a', c3: '#ff7a1f', deco: 'flames' },
  { name: 'Админская', c1: '#ffd700', c2: '#2b0a3a', c3: 'rainbow', deco: 'admin' },
];

// ---------- сила → высота броска ----------
export const maxHeight = S => 4 + 2.2 * Math.sqrt(Math.max(0, S));

// ---------- редкость ----------
// Когда питомец вылупился чёрным, тыкаешь 5 раз — выпадает число. От числа зависит редкость.
export const RARITY = [
  { key: 'normal', name: ['Обычный', 'Обычная'], min: 0, mult: 1, color: '#ffffff' },
  { key: 'emerald', name: ['Изумрудный', 'Изумрудная'], min: 1000, mult: 3, color: '#2ee59d' },
  { key: 'gold', name: ['Золотой', 'Золотая'], min: 20000, mult: 10, color: '#ffcc33' },
  { key: 'diamond', name: ['Алмазный', 'Алмазная'], min: 50000, mult: 40, color: '#7fe8ff' },
  { key: 'admin', name: ['Админ', 'Админ'], min: 500000, mult: 1000, color: '#ff4dff' },
];
export const rarityOf = num => num > 500000 ? 4 : num > 50000 ? 3 : num > 20000 ? 2 : num > 1000 ? 1 : 0;
// luck — удача от следа (0.05 = +5%)
export const luckBase = (b, luck = 0) => 120 * (1 + tierOf(b) * 0.12) * (1 + luck);
export function rollNumber(b, rnd = Math.random, luck = 0) {
  const u = Math.max(1e-9, rnd());
  return Math.min(9999999, Math.floor(luckBase(b, luck) / u));
}
export const chanceRarity = (b, r, luck = 0) => {
  if (r === 0) return Math.max(0, 1 - luckBase(b, luck) / RARITY[1].min);
  const hi = r < 4 ? luckBase(b, luck) / RARITY[r + 1].min : 0;
  return Math.max(0, Math.min(1, luckBase(b, luck) / RARITY[r].min) - Math.min(1, hi));
};

// ---------- следы из ларька ----------
// След тянется за яйцом в полёте и даёт удачу: чем дороже, тем больше.
// kind — как выглядят частицы (рисует trails.js).
export const TRAILS = [
  { key: 'sparks', name: 'Искорки', cost: 100, luck: 0.05, kind: 'spark', c: ['#ffffff', '#fff3a0'] },
  { key: 'bubbles', name: 'Пузырьки', cost: 400, luck: 0.08, kind: 'bubble', c: ['#bfe8ff', '#7fd0ff'] },
  { key: 'leaves', name: 'Листочки', cost: 1500, luck: 0.12, kind: 'leaf', c: ['#5cd65c', '#2e9e4a', '#b8e07a'] },
  { key: 'hearts', name: 'Сердечки', cost: 6000, luck: 0.16, kind: 'heart', c: ['#ff4a7a', '#ff8fb0'] },
  { key: 'snow', name: 'Снежинки', cost: 25000, luck: 0.2, kind: 'flake', c: ['#ffffff', '#bfe8ff'] },
  { key: 'notes', name: 'Ноты', cost: 100000, luck: 0.25, kind: 'note', c: ['#2b2f3a', '#7a4dff', '#ff4a7a'] },
  { key: 'confetti', name: 'Конфетти', cost: 500000, luck: 0.3, kind: 'confetti', c: ['#ff4a4a', '#ffd23f', '#2ecc71', '#2b8cff', '#ff4dff'] },
  { key: 'fire', name: 'Огонь', cost: 2.5e06, luck: 0.4, kind: 'fire', c: ['#ffd23f', '#ff7a1f', '#ff2e1f'] },
  { key: 'coins', name: 'Монетки', cost: 1.2e07, luck: 0.5, kind: 'coin', c: ['#ffcc33', '#ffe680'] },
  { key: 'candy', name: 'Конфетки', cost: 6e07, luck: 0.6, kind: 'candy', c: ['#ff6fb5', '#7fe8ff', '#fff36b'] },
  { key: 'lightning', name: 'Молнии', cost: 3e08, luck: 0.75, kind: 'bolt', c: ['#fff36b', '#7fe8ff'] },
  { key: 'stars', name: 'Звёзды', cost: 1.5e09, luck: 0.9, kind: 'star', c: ['#ffe14d', '#ffffff'] },
  { key: 'rainbow', name: 'Радуга', cost: 8e09, luck: 1.1, kind: 'rainbow', c: ['#ff4a4a', '#ff9a1f', '#ffe14d', '#2ecc71', '#2b8cff', '#7a4dff'] },
  { key: 'pixels', name: 'Пиксели', cost: 5e10, luck: 1.3, kind: 'pixel', c: ['#00ffd5', '#ff2bd6', '#fff36b', '#2b8cff'] },
  { key: 'ghost', name: 'Призраки', cost: 3e11, luck: 1.6, kind: 'ghost', c: ['#ffffff', '#c9c0ff'] },
  { key: 'emerald', name: 'Изумруды', cost: 2e12, luck: 2, kind: 'gem', c: ['#1fd388', '#7dffc6'] },
  { key: 'gold', name: 'Золото', cost: 1e13, luck: 2.5, kind: 'gem', c: ['#ffcc33', '#fff09a'] },
  { key: 'diamond', name: 'Алмазы', cost: 6e13, luck: 3, kind: 'gem', c: ['#bff6ff', '#ffffff', '#7fe8ff'] },
  { key: 'comet', name: 'Комета', cost: 4e14, luck: 4, kind: 'comet', c: ['#bff2ff', '#4aa8ff', '#ffffff'] },
  { key: 'galaxy', name: 'Галактика', cost: 2.5e15, luck: 5, kind: 'galaxy', c: ['#ff5ad6', '#5ad6ff', '#7a4dff', '#ffffff'] },
  { key: 'sun', name: 'Солнце', cost: 1.5e16, luck: 6.5, kind: 'fire', c: ['#fff36b', '#ffd23f', '#ff7a1f', '#ffffff'] },
  { key: 'blackhole', name: 'Чёрная дыра', cost: 1e17, luck: 8, kind: 'void', c: ['#8a2be2', '#ff2b4a', '#111111'] },
  { key: 'fairy', name: 'Сказка', cost: 5e17, luck: 10, kind: 'sparkle', c: ['#ffd6f5', '#b8ffde', '#fff59a', '#c9a6ff'] },
  { key: 'admin', name: 'Админский след', cost: 2e18, luck: 15, kind: 'admin', c: ['#ff4dff', '#ffd700', '#00ffd5'] },
];
export const trailLuck = key => { const t = TRAILS.find(x => x.key === key); return t ? t.luck : 0; };

// ---------- виды животных ----------
// mode: quad — на четырёх лапах, up — стоит как человечек, blob — круглый комочек, fish — плавает, octo — осьминог.
// Остальные поля читает models.js: уши, нос, хвост, крылья, особенности.
export const SPECIES = {
  cat: { n: 'Котик', g: 0, mode: 'quad', body: [.3, .26, .38], head: .3, ears: 'cat', snout: 'short', tail: 'thin', ex: ['whiskers'], pal: ['#f4a640', '#fff2dc', '#ff7fa0'] },
  dog: { n: 'Пёсик', g: 0, mode: 'quad', body: [.32, .28, .42], head: .31, ears: 'dog', snout: 'muzzle', tail: 'thin', pal: ['#c8894e', '#f5e1c8', '#3a2a20'] },
  bunny: { n: 'Кролик', g: 0, mode: 'up', body: [.28, .3, .27], head: .28, ears: 'bunny', snout: 'none', tail: 'puff', pal: ['#f2f2f2', '#ffc6d4', '#ff8fb0'] },
  mouse: { n: 'Мышка', g: 1, mode: 'quad', body: [.22, .19, .28], head: .22, ears: 'mouse', snout: 'short', tail: 'long', ex: ['whiskers'], pal: ['#a9a9b3', '#ffc6d4', '#ff8fb0'] },
  hamster: { n: 'Хомяк', g: 0, mode: 'blob', body: [.34, .3, .3], ears: 'round', snout: 'none', tail: 'none', ex: ['cheeks', 'belly'], pal: ['#e3a35b', '#fff0d8', '#ff9aa8'] },
  pig: { n: 'Свинка', g: 1, mode: 'quad', body: [.36, .3, .42], head: .3, ears: 'cat', snout: 'pig', tail: 'curl', pal: ['#ffb3c1', '#ff8fa6', '#e86a87'] },
  cow: { n: 'Корова', g: 1, mode: 'quad', body: [.4, .33, .52], head: .3, ears: 'dog', snout: 'pig', tail: 'thin', ex: ['spots', 'horns'], pal: ['#ffffff', '#2b2b2b', '#ffb3c1'] },
  sheep: { n: 'Овечка', g: 1, mode: 'quad', body: [.36, .32, .42], head: .24, ears: 'dog', snout: 'none', tail: 'puff', ex: ['wool'], pal: ['#f8f8f0', '#3a3a3a', '#ffd1dc'] },
  fox: { n: 'Лиса', g: 1, mode: 'quad', body: [.28, .25, .4], head: .28, ears: 'cat', snout: 'long', tail: 'fluffy', pal: ['#ff7a2f', '#ffffff', '#2b2b2b'] },
  wolf: { n: 'Волк', g: 0, mode: 'quad', body: [.33, .3, .46], head: .3, ears: 'cat', snout: 'long', tail: 'fluffy', pal: ['#8a8f9c', '#e7e7ef', '#3b3e47'] },
  bear: { n: 'Медведь', g: 0, mode: 'up', body: [.4, .4, .36], head: .33, ears: 'round', snout: 'muzzle', tail: 'none', ex: ['belly'], pal: ['#8b5a2b', '#d9b38c', '#3a2410'] },
  panda: { n: 'Панда', g: 1, mode: 'up', body: [.38, .38, .35], head: .33, ears: 'round', snout: 'muzzle', tail: 'none', ex: ['patches', 'darklimbs'], pal: ['#ffffff', '#222222', '#222222'] },
  raccoon: { n: 'Енот', g: 0, mode: 'quad', body: [.3, .27, .4], head: .29, ears: 'cat', snout: 'short', tail: 'fluffy', ex: ['mask', 'ringtail'], pal: ['#8e8e96', '#f0f0f0', '#2b2b2b'] },
  tiger: { n: 'Тигр', g: 0, mode: 'quad', body: [.34, .3, .48], head: .32, ears: 'round', snout: 'muzzle', tail: 'thin', ex: ['stripes', 'whiskers'], pal: ['#ff9a1f', '#ffffff', '#222222'] },
  lion: { n: 'Лев', g: 0, mode: 'quad', body: [.34, .3, .48], head: .3, ears: 'round', snout: 'muzzle', tail: 'tuft', ex: ['mane'], pal: ['#f2b950', '#fff1cf', '#b8641e'] },
  monkey: { n: 'Обезьянка', g: 1, mode: 'up', body: [.28, .3, .26], head: .29, ears: 'side', snout: 'face', tail: 'long', ex: ['arms'], pal: ['#8b5a2b', '#f1c9a0', '#5a3515'] },
  elephant: { n: 'Слон', g: 0, mode: 'quad', body: [.44, .38, .52], head: .36, ears: 'elephant', snout: 'trunk', tail: 'thin', ex: ['tusks'], pal: ['#9aa3b5', '#c8cfdc', '#ffffff'] },
  giraffe: { n: 'Жираф', g: 0, mode: 'quad', body: [.32, .3, .42], head: .24, ears: 'cat', snout: 'muzzle', tail: 'tuft', ex: ['neck', 'ossicones', 'spots'], pal: ['#f5c242', '#a8642a', '#5a3515'] },
  hippo: { n: 'Бегемот', g: 0, mode: 'quad', body: [.44, .34, .5], head: .34, ears: 'round', snout: 'hippo', tail: 'thin', pal: ['#9b8fb5', '#d9b8d0', '#ffffff'] },
  penguin: { n: 'Пингвин', g: 0, mode: 'up', body: [.3, .36, .28], head: 0, ears: 'none', snout: 'beak', tail: 'none', ex: ['belly', 'flippers'], pal: ['#2b2f3a', '#ffffff', '#ff9d1c'] },
  owl: { n: 'Сова', g: 1, mode: 'up', body: [.32, .34, .28], head: 0, ears: 'tuft', snout: 'beak', tail: 'none', ex: ['belly', 'flippers', 'bigeyes'], pal: ['#a0703c', '#f0d9b5', '#ffb02e'] },
  chick: { n: 'Цыплёнок', g: 0, mode: 'blob', body: [.3, .3, .29], ears: 'none', snout: 'beak', tail: 'none', ex: ['flippers', 'tuft1'], pal: ['#ffe23d', '#ffb52e', '#ff8a1c'] },
  duck: { n: 'Уточка', g: 1, mode: 'blob', body: [.3, .27, .34], ears: 'none', snout: 'duck', tail: 'none', ex: ['flippers'], pal: ['#ffffff', '#ffb52e', '#3fa34d'] },
  parrot: { n: 'Попугай', g: 0, mode: 'up', body: [.26, .32, .25], head: 0, ears: 'none', snout: 'beak', tail: 'feather', ex: ['crest', 'flippers'], pal: ['#2ecc40', '#ff3b3b', '#ffd23f'] },
  frog: { n: 'Лягушка', g: 1, mode: 'blob', body: [.36, .24, .32], ears: 'none', snout: 'none', tail: 'none', ex: ['topeyes', 'belly', 'smile'], pal: ['#5cd65c', '#d8ff9a', '#ff6b8a'] },
  turtle: { n: 'Черепаха', g: 1, mode: 'quad', body: [.34, .2, .38], head: .2, ears: 'none', snout: 'none', tail: 'none', ex: ['shell'], pal: ['#6fbf4a', '#8b5a2b', '#c49a52'] },
  lizard: { n: 'Ящерица', g: 1, mode: 'quad', body: [.24, .17, .42], head: .22, ears: 'none', snout: 'long', tail: 'long', low: 1, pal: ['#45c48a', '#bff2d8', '#ff8a3d'] },
  croc: { n: 'Крокодил', g: 0, mode: 'quad', body: [.3, .2, .55], head: .25, ears: 'none', snout: 'croc', tail: 'long', low: 1, ex: ['backspikes'], pal: ['#4c9a3f', '#b9e08d', '#ffffff'] },
  hedgehog: { n: 'Ёжик', g: 0, mode: 'blob', body: [.3, .25, .32], ears: 'round', snout: 'point', tail: 'none', ex: ['spikes'], pal: ['#c9a47a', '#f0d2a8', '#5a3c20'] },
  squirrel: { n: 'Белка', g: 1, mode: 'up', body: [.24, .28, .23], head: .25, ears: 'cat', snout: 'short', tail: 'big', pal: ['#d9772b', '#fff0d8', '#8b4a17'] },
  deer: { n: 'Олень', g: 0, mode: 'quad', body: [.3, .27, .44], head: .26, ears: 'dog', snout: 'muzzle', tail: 'puff', long: 1, ex: ['antlers', 'spots'], pal: ['#c08040', '#fff0d8', '#6b4020'] },
  horse: { n: 'Лошадка', g: 1, mode: 'quad', body: [.32, .3, .48], head: .26, ears: 'cat', snout: 'horse', tail: 'fluffy', long: 1, ex: ['neck', 'mane2'], pal: ['#b07a4a', '#4a2f1a', '#ffffff'] },
  unicorn: { n: 'Единорог', g: 0, mode: 'quad', body: [.32, .3, .48], head: .26, ears: 'cat', snout: 'horse', tail: 'fluffy', long: 1, ex: ['neck', 'mane2', 'horn'], pal: ['#ffffff', '#ff8ed6', '#ffd84d'] },
  dragon: { n: 'Дракон', g: 0, mode: 'quad', body: [.34, .3, .48], head: .3, ears: 'horns', snout: 'long', tail: 'long', ex: ['batwings', 'backspikes', 'belly'], pal: ['#e84a4a', '#ffd36b', '#ffffff'] },
  phoenix: { n: 'Феникс', g: 0, mode: 'up', body: [.27, .32, .26], head: 0, ears: 'none', snout: 'beak', tail: 'feather', ex: ['crest', 'birdwings'], pal: ['#ff5a1f', '#ffd23f', '#ff2e63'] },
  fish: { n: 'Рыбка', g: 1, mode: 'fish', body: [.22, .28, .36], ears: 'none', snout: 'none', tail: 'fish', ex: ['fins', 'stripes'], pal: ['#ff8a2b', '#ffffff', '#2b9cff'] },
  octopus: { n: 'Осьминог', g: 0, mode: 'octo', body: [.34, .36, .34], ears: 'none', snout: 'none', tail: 'none', pal: ['#ff6fa8', '#ffc1db', '#ffffff'] },
  crab: { n: 'Краб', g: 0, mode: 'crab', body: [.38, .18, .28], ears: 'none', snout: 'none', tail: 'none', pal: ['#ff4a3a', '#ffb199', '#ffffff'] },
  shark: { n: 'Акула', g: 1, mode: 'fish', body: [.26, .26, .55], ears: 'none', snout: 'none', tail: 'fish', ex: ['fins', 'dorsal', 'belly', 'teeth'], pal: ['#7f97b2', '#ffffff', '#2b2f3a'] },
  whale: { n: 'Кит', g: 0, mode: 'fish', body: [.4, .34, .58], ears: 'none', snout: 'none', tail: 'fluke', ex: ['fins', 'belly', 'spout'], pal: ['#3d7fd6', '#bfe1ff', '#ffffff'] },
  seal: { n: 'Тюлень', g: 0, mode: 'blob', body: [.3, .26, .42], ears: 'none', snout: 'muzzle', tail: 'fluke', ex: ['flippers', 'whiskers'], pal: ['#9aa5b8', '#dfe6f0', '#3a3e47'] },
  bat: { n: 'Летучая мышь', g: 1, mode: 'blob', body: [.26, .26, .24], ears: 'bat', snout: 'none', tail: 'none', ex: ['batwings', 'fangs'], hover: 1, pal: ['#5b4a7a', '#a58fd1', '#ff6fa8'] },
  bee: { n: 'Пчёлка', g: 1, mode: 'blob', body: [.27, .25, .3], ears: 'antennae', snout: 'none', tail: 'stinger', ex: ['stripes', 'bugwings'], hover: 1, pal: ['#ffd23f', '#2b2b2b', '#ffffff'] },
  ladybug: { n: 'Божья коровка', g: 1, mode: 'bug', body: [.3, .2, .32], ears: 'antennae', snout: 'none', tail: 'none', ex: ['dots'], pal: ['#ff3030', '#222222', '#ffffff'] },
  snail: { n: 'Улитка', g: 1, mode: 'snail', body: [.18, .14, .4], ears: 'stalks', snout: 'none', tail: 'none', pal: ['#c9e08a', '#d9772b', '#fff1cf'] },
  dino: { n: 'Динозаврик', g: 0, mode: 'up', body: [.32, .34, .32], head: .32, ears: 'none', snout: 'croc', tail: 'long', ex: ['backspikes', 'belly', 'arms'], pal: ['#5cc45c', '#c8f08a', '#ffd23f'] },
  griffin: { n: 'Грифон', g: 0, mode: 'quad', body: [.32, .29, .46], head: .28, ears: 'tuft', snout: 'beak', tail: 'tuft', ex: ['birdwings', 'crest'], pal: ['#d9a040', '#ffffff', '#ffb02e'] },
  slime: { n: 'Слайм', g: 0, mode: 'slime', body: [.34, .27, .34], ears: 'none', snout: 'none', tail: 'none', ex: ['smile'], pal: ['#4dd6ff', '#b8f2ff', '#ffffff'] },
  koala: { n: 'Коала', g: 1, mode: 'up', body: [.32, .32, .3], head: .32, ears: 'koala', snout: 'nose', tail: 'none', ex: ['belly'], pal: ['#9aa3ad', '#e6e9ee', '#2b2b2b'] },
  rhino: { n: 'Носорог', g: 0, mode: 'quad', body: [.42, .34, .5], head: .3, ears: 'cat', snout: 'muzzle', tail: 'thin', ex: ['rhinohorn'], pal: ['#a3a3ad', '#d0d0d8', '#ffffff'] },
  sloth: { n: 'Ленивец', g: 0, mode: 'up', body: [.3, .32, .28], head: .28, ears: 'none', snout: 'face', tail: 'none', ex: ['mask', 'arms'], pal: ['#a08060', '#f0dcc0', '#4a3520'] },
};
// Животные — замороженный список: по нему собраны старые яйца (0–24), менять нельзя, иначе у игроков поменяются питомцы.
export const ANIMAL_KEYS = Object.keys(SPECIES);
// Волшебные существа (spirits.js) — только в новых яйцах (spirit: 1)
Object.assign(SPECIES, SPIRITS);
export const SPIRIT_KEYS = Object.keys(SPIRITS);
export const SPECIES_KEYS = Object.keys(SPECIES);

// ---------- яйца ----------
// h — с какой высоты броска получается это яйцо. like — кто чаще всего вылупляется. legends — самые редкие (в конце списка).
// acc — что носят питомцы из этого яйца. mix — насколько сильно перекрашены в цвета яйца. glow — светятся.
export const PETS_PER_EGG = 42;
export const BIOMES = [
  { key: 'meadow', name: 'Луговое', adj: ['Луговой', 'Луговая'], h: 0, egg: ['#f7f3e8', '#9ad46a'], pat: 'spots', pal: null, mix: 0, acc: 'none', like: ['cat', 'dog', 'bunny', 'chick', 'mouse', 'hamster', 'pig', 'duck', 'sheep', 'cow', 'frog', 'horse'], legends: ['deer', 'fox', 'unicorn', 'dragon'] },
  { key: 'forest', name: 'Лесное', adj: ['Лесной', 'Лесная'], h: 15, egg: ['#9b6b3d', '#4caf50'], pat: 'stripes', pal: ['#6a9a3a', '#8b5a2b', '#b8e07a'], mix: 0.22, acc: 'leaf', like: ['hedgehog', 'squirrel', 'fox', 'owl', 'raccoon', 'snail', 'ladybug', 'frog', 'wolf', 'bear', 'deer'], legends: ['koala', 'sloth', 'griffin', 'unicorn'] },
  { key: 'beach', name: 'Пляжное', adj: ['Пляжный', 'Пляжная'], h: 35, egg: ['#ffe3a1', '#3fc1ff'], pat: 'waves', pal: ['#ffd98a', '#3fc1ff', '#ff8a65'], mix: 0.18, acc: 'glasses', like: ['crab', 'turtle', 'duck', 'seal', 'fish', 'parrot', 'snail', 'penguin', 'frog'], legends: ['octopus', 'shark', 'whale', 'phoenix'] },
  { key: 'desert', name: 'Пустынное', adj: ['Пустынный', 'Пустынная'], h: 60, egg: ['#f2c46d', '#c0763a'], pat: 'zigzag', pal: ['#e8b866', '#c0763a', '#5fa84a'], mix: 0.3, acc: 'hat', like: ['lizard', 'mouse', 'fox', 'snail', 'turtle', 'hedgehog', 'bat', 'croc', 'horse'], legends: ['rhino', 'dino', 'griffin', 'dragon'] },
  { key: 'jungle', name: 'Джунглевое', adj: ['Джунглевый', 'Джунглевая'], h: 100, egg: ['#3fae49', '#ffd23f'], pat: 'spots', pal: ['#2e9e4a', '#ffd23f', '#ff5a5a'], mix: 0.3, acc: 'flower', like: ['monkey', 'parrot', 'frog', 'tiger', 'sloth', 'lizard', 'croc', 'elephant', 'hippo', 'giraffe', 'lion', 'rhino'], legends: ['dino', 'griffin', 'phoenix', 'dragon'] },
  { key: 'snow', name: 'Снежное', adj: ['Снежный', 'Снежная'], h: 160, egg: ['#eaf6ff', '#8fd3ff'], pat: 'flakes', pal: ['#f4fbff', '#8fd3ff', '#4a7bd6'], mix: 0.45, acc: 'beanie', like: ['penguin', 'seal', 'bunny', 'owl', 'fox', 'wolf', 'bear', 'deer', 'whale'], legends: ['griffin', 'phoenix', 'unicorn', 'dragon'] },
  { key: 'ocean', name: 'Морское', adj: ['Морской', 'Морская'], h: 240, egg: ['#2b8cff', '#7ff0ff'], pat: 'waves', pal: ['#2b8cff', '#7ff0ff', '#ffffff'], mix: 0.35, acc: 'shell', like: ['fish', 'crab', 'octopus', 'turtle', 'seal', 'penguin', 'shark', 'duck', 'whale'], legends: ['slime', 'unicorn', 'phoenix', 'dragon'] },
  { key: 'mushroom', name: 'Грибное', adj: ['Грибной', 'Грибная'], h: 350, egg: ['#ff5a5a', '#ffffff'], pat: 'dots', pal: ['#e0c09a', '#ff5a5a', '#ffffff'], mix: 0.3, acc: 'mushroom', like: ['snail', 'frog', 'hedgehog', 'ladybug', 'mouse', 'bunny', 'squirrel', 'slime', 'owl'], legends: ['koala', 'griffin', 'unicorn', 'dragon'] },
  { key: 'candy', name: 'Конфетное', adj: ['Конфетный', 'Конфетная'], h: 500, egg: ['#ffb3e6', '#7fe8ff'], pat: 'swirl', pal: ['#ffb3e6', '#7fe8ff', '#fff36b'], mix: 0.55, acc: 'candy', like: ['bunny', 'cat', 'pig', 'bee', 'slime', 'hamster', 'sheep', 'chick', 'bear'], legends: ['unicorn', 'griffin', 'phoenix', 'dragon'] },
  { key: 'volcano', name: 'Вулканическое', adj: ['Вулканический', 'Вулканическая'], h: 700, egg: ['#3a2020', '#ff5a1f'], pat: 'cracks', pal: ['#4a2a2a', '#ff5a1f', '#ffd23f'], mix: 0.55, glow: 0.18, acc: 'flame', like: ['lizard', 'croc', 'rhino', 'bat', 'wolf', 'dino', 'hedgehog', 'turtle'], legends: ['griffin', 'unicorn', 'phoenix', 'dragon'] },
  { key: 'crystal', name: 'Кристальное', adj: ['Кристальный', 'Кристальная'], h: 1000, egg: ['#b07bff', '#7fe8ff'], pat: 'crystal', pal: ['#c9a6ff', '#7fe8ff', '#ffffff'], mix: 0.6, glow: 0.12, acc: 'crystal', like: ['bat', 'snail', 'slime', 'turtle', 'hedgehog', 'owl', 'fox', 'deer'], legends: ['griffin', 'phoenix', 'unicorn', 'dragon'] },
  { key: 'cloud', name: 'Облачное', adj: ['Облачный', 'Облачная'], h: 1400, egg: ['#ffffff', '#bfe6ff'], pat: 'clouds', pal: ['#ffffff', '#bfe6ff', '#ffe98a'], mix: 0.6, acc: 'halo', like: ['sheep', 'owl', 'bunny', 'parrot', 'duck', 'chick', 'whale', 'bat', 'cat'], legends: ['griffin', 'phoenix', 'unicorn', 'dragon'] },
  { key: 'ghost', name: 'Призрачное', adj: ['Призрачный', 'Призрачная'], h: 1900, egg: ['#d8d8ff', '#7a6bff'], pat: 'swirl', pal: ['#eeeeff', '#9a8cff', '#ffffff'], mix: 0.72, glow: 0.3, ghost: 1, acc: 'none', like: ['bat', 'owl', 'cat', 'wolf', 'slime', 'fish', 'octopus', 'raccoon'], legends: ['griffin', 'phoenix', 'unicorn', 'dragon'] },
  { key: 'robot', name: 'Механическое', adj: ['Механический', 'Механическая'], h: 2600, egg: ['#9aa3b5', '#ffd23f'], pat: 'bolts', pal: ['#b8c2d6', '#5a6478', '#ffd23f'], mix: 0.65, metal: 0.6, acc: 'antenna', like: ['dog', 'cat', 'crab', 'bee', 'dino', 'penguin', 'rhino', 'shark'], legends: ['griffin', 'phoenix', 'unicorn', 'dragon'] },
  { key: 'neon', name: 'Неоновое', adj: ['Неоновый', 'Неоновая'], h: 3500, egg: ['#1a1a2e', '#00ffd5'], pat: 'neon', pal: ['#22223a', '#00ffd5', '#ff2bd6'], mix: 0.7, glow: 0.25, acc: 'neon', like: ['cat', 'fox', 'fish', 'shark', 'octopus', 'bat', 'tiger', 'slime'], legends: ['griffin', 'phoenix', 'unicorn', 'dragon'] },
  { key: 'rainbow', name: 'Радужное', adj: ['Радужный', 'Радужная'], h: 4700, egg: ['#ffffff', 'rainbow'], pat: 'rainbow', pal: 'rainbow', mix: 0.55, acc: 'rainbow', like: ['unicorn', 'horse', 'cat', 'bunny', 'parrot', 'fish', 'slime', 'chick'], legends: ['griffin', 'phoenix', 'whale', 'dragon'] },
  { key: 'moon', name: 'Лунное', adj: ['Лунный', 'Лунная'], h: 6300, egg: ['#d8d8d0', '#8a8a90'], pat: 'craters', pal: ['#dcdce4', '#8a8a9a', '#ffe98a'], mix: 0.6, acc: 'helmet', like: ['bunny', 'dog', 'cat', 'mouse', 'owl', 'bat', 'turtle', 'penguin'], legends: ['griffin', 'phoenix', 'unicorn', 'dragon'] },
  { key: 'mars', name: 'Марсианское', adj: ['Марсианский', 'Марсианская'], h: 8400, egg: ['#d9542b', '#8b2a10'], pat: 'craters', pal: ['#e0663a', '#7fd35a', '#ffd23f'], mix: 0.6, acc: 'alien', like: ['slime', 'octopus', 'frog', 'lizard', 'crab', 'bee', 'dino', 'snail'], legends: ['griffin', 'phoenix', 'unicorn', 'dragon'] },
  { key: 'stars', name: 'Звёздное', adj: ['Звёздный', 'Звёздная'], h: 11000, egg: ['#1b1f4a', '#ffe14d'], pat: 'stars', pal: ['#2a2f6a', '#ffe14d', '#ffffff'], mix: 0.65, glow: 0.2, acc: 'star', like: ['cat', 'owl', 'bunny', 'fox', 'whale', 'fish', 'bat', 'deer'], legends: ['griffin', 'phoenix', 'unicorn', 'dragon'] },
  { key: 'galaxy', name: 'Галактическое', adj: ['Галактический', 'Галактическая'], h: 15000, egg: ['#3b1a6b', '#ff5ad6'], pat: 'galaxy', pal: ['#3b1a6b', '#ff5ad6', '#5ad6ff'], mix: 0.7, glow: 0.28, acc: 'orbit', like: ['octopus', 'slime', 'cat', 'whale', 'dino', 'shark', 'owl', 'fox'], legends: ['griffin', 'phoenix', 'unicorn', 'dragon'] },
  { key: 'sun', name: 'Солнечное', adj: ['Солнечный', 'Солнечная'], h: 20000, egg: ['#ffcf3f', '#ff7a1f'], pat: 'rays', pal: ['#ffd23f', '#ff7a1f', '#ffffff'], mix: 0.65, glow: 0.35, acc: 'sunrays', like: ['lion', 'tiger', 'chick', 'fox', 'parrot', 'lizard', 'horse', 'bee'], legends: ['griffin', 'unicorn', 'dragon', 'phoenix'] },
  { key: 'comet', name: 'Кометное', adj: ['Кометный', 'Кометная'], h: 27000, egg: ['#9fe8ff', '#ffffff'], pat: 'trail', pal: ['#c8f4ff', '#4aa8ff', '#ffffff'], mix: 0.65, glow: 0.3, acc: 'comet', like: ['fox', 'wolf', 'deer', 'penguin', 'seal', 'whale', 'owl', 'bunny'], legends: ['griffin', 'phoenix', 'unicorn', 'dragon'] },
  { key: 'dark', name: 'Тёмное', adj: ['Тёмный', 'Тёмная'], h: 36000, egg: ['#141418', '#8a2be2'], pat: 'cracks', pal: ['#222228', '#8a2be2', '#ff2b4a'], mix: 0.75, glow: 0.15, acc: 'darkhorns', like: ['bat', 'wolf', 'cat', 'raccoon', 'croc', 'shark', 'octopus', 'dino'], legends: ['griffin', 'phoenix', 'unicorn', 'dragon'] },
  { key: 'fairy', name: 'Сказочное', adj: ['Сказочный', 'Сказочная'], h: 48000, egg: ['#ffd6f5', '#b8ffde'], pat: 'sparkle', pal: ['#ffd6f5', '#b8ffde', '#fff59a'], mix: 0.6, glow: 0.2, acc: 'fairy', like: ['bunny', 'deer', 'cat', 'owl', 'squirrel', 'hedgehog', 'bee', 'ladybug'], legends: ['griffin', 'phoenix', 'dragon', 'unicorn'] },
  { key: 'legend', name: 'Легендарное', adj: ['Легендарный', 'Легендарная'], h: 65000, egg: ['#ffd700', '#ff2bd6'], pat: 'legend', pal: ['#ffe680', '#ff6bd6', '#6bf2ff'], mix: 0.55, glow: 0.35, acc: 'crown', like: ['lion', 'tiger', 'wolf', 'elephant', 'whale', 'shark', 'owl', 'fox'], legends: ['griffin', 'unicorn', 'phoenix', 'dragon'] },
  // ---- яйца с волшебными существами (добавлены в конец, чтобы старые номера яиц не сдвинулись) ----
  // они стоят по высоте между старыми яйцами; tier — какой «ступенькой» считать доход и удачу (между соседями)
  { key: 'magic', name: 'Волшебное', adj: ['Волшебный', 'Волшебная'], h: 130, tier: 4.5, spirit: 1, egg: ['#c9a6ff', '#fff59a'], pat: 'sparkle', pal: null, mix: 0, acc: 'none', like: ['cloudy', 'wisp', 'ghost', 'spark', 'starlet', 'shroom', 'bubble', 'kolobok', 'flowersp', 'ghostgirl', 'dream'], legends: ['fairy', 'angel', 'genie', 'rainbowsp'] },
  { key: 'night', name: 'Ночное', adj: ['Ночной', 'Ночная'], h: 800, tier: 9.5, spirit: 1, egg: ['#241a4a', '#ffb02e'], pat: 'stars', pal: ['#3a2f6a', '#ff8a1c', '#ffd23f'], mix: 0.12, glow: 0.08, acc: 'none', like: ['pumpkin', 'ghost', 'shadow', 'vampire', 'mummy', 'imp', 'candle', 'lantern', 'witch', 'moonsp', 'ghostgirl'], legends: ['wizard', 'genie', 'guardian', 'firesp'] },
  { key: 'witchy', name: 'Колдовское', adj: ['Колдовской', 'Колдовская'], h: 5500, tier: 15.5, spirit: 1, egg: ['#1f6b4a', '#c9a6ff'], pat: 'swirl', pal: ['#2e8a5a', '#c9a6ff', '#ffd23f'], mix: 0.12, acc: 'none', like: ['domovoy', 'leshy', 'vodyanoy', 'kikimora', 'kolobok', 'witch', 'borovik', 'shroom', 'elf', 'treesp', 'breeze'], legends: ['wizard', 'snegurochka', 'morozko', 'genie'] },
  { key: 'elements', name: 'Стихийное', adj: ['Стихийный', 'Стихийная'], h: 30000, tier: 21.5, spirit: 1, egg: ['#ff5a1f', '#5ad6ff'], pat: 'zigzag', pal: null, mix: 0, glow: 0.1, acc: 'none', like: ['firesp', 'wisp', 'storm', 'frost', 'breeze', 'sandsp', 'golem', 'lavagolem', 'icegolem', 'snowsp', 'sunsp'], legends: ['crystalsp', 'guardian', 'genie', 'rainbowsp'] },
  { key: 'heaven', name: 'Небесное', adj: ['Небесный', 'Небесная'], h: 90000, tier: 25, spirit: 1, egg: ['#fff6c8', '#7fd0ff'], pat: 'clouds', pal: ['#fff6c8', '#bfe6ff', '#ffe14d'], mix: 0.15, glow: 0.12, acc: 'none', like: ['angel', 'cupid', 'cloudy', 'starlet', 'moonsp', 'sunsp', 'dream', 'bubble', 'fairy', 'spark', 'snegurochka'], legends: ['wizard', 'guardian', 'genie', 'rainbowsp'] },
];
// ступенька дохода и удачи: у старых яиц — их номер, у новых — tier
function tierOf(b) { const B = BIOMES[b]; return B && B.tier !== undefined ? B.tier : b; }
// номера яиц по высоте (от низкого к высокому) — для коллекции
export const BIOME_ORDER = BIOMES.map((_, i) => i).sort((a, b) => BIOMES[a].h - BIOMES[b].h);

// Детерминированное перемешивание — у всех игроков одинаковые списки.
function shuffle(arr, seed) {
  const a = arr.slice(); let s = seed * 9301 + 49297;
  for (let i = a.length - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; const j = Math.floor(s / 233280 * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
BIOMES.forEach((b, bi) => {
  const used = new Set([...b.like, ...b.legends]);
  const rest = shuffle((b.spirit ? SPIRIT_KEYS : ANIMAL_KEYS).filter(k => !used.has(k)), bi + 7);
  const mid = rest.slice(0, PETS_PER_EGG - b.like.length - b.legends.length);
  // любимые виды яйца — в начале (часто), остальные — в середине, легенды — в самом конце (очень редко)
  b.list = [...b.like, ...mid, ...b.legends];
  if (b.list.length !== PETS_PER_EGG || new Set(b.list).size !== PETS_PER_EGG || b.list.some(k => !SPECIES[k])) throw new Error('яйцо ' + b.key + ': ' + b.list.length);
  b.idx = bi;
});
export const PET_COUNT = BIOMES.length * PETS_PER_EGG + 1; // + Админ Пэт

// шанс питомца внутри яйца: первые — часто, последние — редко
// удача от следа делает редких чуть чаще (список «выравнивается»)
const wCache = {};
function weights(luck = 0) {
  const k = Math.round(luck * 100);
  if (wCache[k]) return wCache[k];
  const f = 1 / (1 + luck * 0.18);
  const w = Array.from({ length: PETS_PER_EGG }, (_, i) => Math.pow(0.88, i * f));
  const s = w.reduce((a, b) => a + b, 0);
  return (wCache[k] = { w, s });
}
export const petChance = (i, luck = 0) => { const W = weights(luck); return W.w[i] / W.s; };
export function rollPet(rnd = Math.random, luck = 0) {
  const W = weights(luck);
  let x = rnd() * W.s;
  for (let i = 0; i < PETS_PER_EGG; i++) { x -= W.w[i]; if (x <= 0) return i; }
  return PETS_PER_EGG - 1;
}

// яйцо для высоты: самое высокое из тех, до которых долетел (номер яйца ≠ порядок по высоте)
export function biomeAt(h) {
  let b = 0;
  for (let i = 0; i < BIOMES.length; i++) if (h >= BIOMES[i].h && BIOMES[i].h >= BIOMES[b].h) b = i;
  return b;
}

// ---------- размер питомца ----------
// Питомец вылупляется крошечным, маленьким, средним, большим, огромным или гигантским — или где-то между.
// Чем больше, тем больше денег приносит и тем больше удачи даёт (пока стоит на ферме).
export const SIZES = [
  { name: ['Крошечный', 'Крошечная'], min: 0.5, max: 0.7, p: 0.10, color: '#9aa3b5' },
  { name: ['Маленький', 'Маленькая'], min: 0.7, max: 0.9, p: 0.22, color: '#7fd0ff' },
  { name: ['Средний', 'Средняя'], min: 0.9, max: 1.15, p: 0.35, color: '#ffffff' },
  { name: ['Большой', 'Большая'], min: 1.15, max: 1.5, p: 0.22, color: '#ffd23f' },
  { name: ['Огромный', 'Огромная'], min: 1.5, max: 2.0, p: 0.09, color: '#ff8a1c' },
  { name: ['Гигантский', 'Гигантская'], min: 2.0, max: 2.5, p: 0.02, color: '#ff4a7a' },
];
export function rollSize(rnd = Math.random) {
  let x = rnd(), z = SIZES[SIZES.length - 1];
  for (const q of SIZES) { if (x < q.p) { z = q; break; } x -= q.p; }
  return Math.round((z.min + (z.max - z.min) * rnd()) * 100) / 100;
}
export const sizeOf = p => (p && p.s) || 1;
export const sizeIdx = s => { for (let k = 0; k < SIZES.length; k++) if (s < SIZES[k].max) return k; return SIZES.length - 1; };
export const petGender = p => p.i < 0 ? 0 : SPECIES[BIOMES[p.b].list[p.i]].g;
export const sizeName = p => SIZES[sizeIdx(sizeOf(p))].name[petGender(p)];
export const sizeMult = s => Math.pow(s, 1.5);
export const petLuck = p => 0.02 * sizeOf(p);
export const fmtSize = s => ('×' + (Math.round(s * 100) / 100)).replace('.', ',');

// ---------- доход ----------
export const tierBase = b => Math.round(Math.pow(2.75, tierOf(b)));
// i = -1 — Админ Пэт
export const ADMIN_INCOME = 300000000; // Админ Пэт всегда даёт 300 миллионов в секунду
// ---------- ауры ----------
// Если при вылуплении число больше 1000 — у питомца появляется аура. Она добавляет деньги в секунду.
// Чем круче аура, тем реже она выпадает.
// 10 000 аур = 100 видов × 100 вариантов («Золотая аура дракона»).
// Виды идут от самой простой (Бумажная) к самой крутой (Админская), варианты — от простого к крутому.
// Бумажная +1000, Изумрудная +10 000, Золотая +50 000, Алмазная +100 000, Космическая +1 000 000, Админская +3 000 000 —
// как придумал автор игры; остальные — между ними. Чем дороже аура, тем меньше шанс.
const AURA_ROWS = `Бумажная|#ffffff|#f2e2b8|sheet
Картонная|#c9a06a|#e8cfa0|sheet
Деревянная|#a8743f|#d9a86a|cube
Песочная|#f2d38a|#ffe9b0|ball
Глиняная|#c0763a|#e8a070|ball
Каменная|#9a9a9a|#cfcfcf|cube
Травяная|#5cbf4a|#b8e07a|leaf
Листочковая|#3fa34d|#9ad46a|leaf
Цветочная|#ff7fb0|#ffd23f|leaf
Грибная|#ff4a4a|#ffffff|ball
Медовая|#ffb52e|#ffe680|ball
Пузырьковая|#bfe8ff|#ffffff|ball
Водяная|#2b8cff|#7ff0ff|ball
Облачная|#ffffff|#bfe6ff|ball
Ветряная|#d8f5ff|#9ad0e8|leaf
Дождевая|#5aa8ff|#bfe8ff|gem
Снежная|#ffffff|#cdeeff|star
Ледяная|#9fe8ff|#e0faff|gem
Морская|#1e88c8|#5ad6ff|ball
Ракушечная|#ffd1c4|#fff1e8|leaf
Коралловая|#ff7f6a|#ffb199|leaf
Медная|#c77b3a|#f0a868|coin
Бронзовая|#b07a3a|#e0b070|coin
Железная|#6b7280|#aab2c0|cube
Стальная|#8a93a6|#d0d6e0|cube
Серебряная|#c8cfdc|#ffffff|coin
Жемчужная|#fff6ea|#ffd6e8|ball
Янтарная|#ff9a1f|#ffd27a|gem
Изумрудная|#2ee59d|#7dffc6|gem
Малахитовая|#1a9c6a|#5ce0a8|gem
Нефритовая|#4fc28a|#bff2d8|gem
Мятная|#7dffd0|#d8fff0|leaf
Лимонная|#fff36b|#ffffff|ball
Апельсиновая|#ff8a1c|#ffd27a|ball
Клубничная|#ff3b5c|#ffd1dc|leaf
Конфетная|#ff6fb5|#7fe8ff|star
Карамельная|#d98a3a|#ffd9a0|cube
Шоколадная|#6b3a1f|#a86a3f|cube
Мармеладная|#ff4dff|#7dffc6|ball
Леденцовая|#ff4a6a|#ffffff|star
Огненная|#ff5a1f|#ffd23f|flame
Лавовая|#ff3b1f|#ff9a1f|flame
Вулканическая|#c0301a|#ff7a1f|flame
Солнечная|#ffd23f|#ff9a1f|star
Рубиновая|#e8102a|#ff7a8a|gem
Сапфировая|#1a4fd6|#6b9bff|gem
Аметистовая|#9a4dff|#d0b0ff|gem
Топазовая|#ffb52e|#fff09a|gem
Золотая|#ffcc33|#fff09a|coin
Платиновая|#e6e9ee|#ffffff|coin
Хрустальная|#e0f8ff|#ffffff|gem
Кристальная|#c9a6ff|#7fe8ff|gem
Неоновая|#00ffd5|#ff2bd6|cube
Лазерная|#ff2b4a|#ff9aaa|flame
Электрическая|#fff36b|#7fe8ff|star
Грозовая|#5a6ad6|#fff36b|star
Молниевая|#ffe14d|#ffffff|flame
Алмазная|#7fe8ff|#ffffff|gem
Радужная|#ff4a4a|#2b8cff|star
Сияющая|#7dffc6|#c9a6ff|star
Звёздная|#ffe14d|#ffffff|star
Лунная|#e8e8f0|#fff6c8|ball
Метеоритная|#8a5a3a|#ff9a1f|flame
Кометная|#bff2ff|#4aa8ff|flame
Призрачная|#eeeeff|#9a8cff|ball
Теневая|#3a3a4a|#8a8aa6|cube
Ночная|#1b1f4a|#ffe14d|star
Драконья|#e84a4a|#ffd36b|flame
Фениксовая|#ff5a1f|#ffd23f|flame
Единорожья|#ffb3e6|#ffffff|star
Сказочная|#ffd6f5|#b8ffde|star
Волшебная|#b07bff|#ffd6f5|star
Магическая|#7a4dff|#ff4dff|gem
Ангельская|#ffffff|#ffe98a|leaf
Тёмная|#2b0a3a|#ff2b4a|flame
Вихревая|#9fe8ff|#ffffff|leaf
Ураганная|#6b9bff|#e0f0ff|leaf
Волновая|#2b8cff|#bfe8ff|ball
Земная|#3fa34d|#2b8cff|ball
Марсианская|#d9542b|#ffb199|ball
Планетная|#ff9a6b|#ffd27a|ball
Кольцевая|#e8d0a0|#a88a5a|coin
Звездопадная|#fff36b|#ffffff|star
Галактическая|#ff5ad6|#5ad6ff|star
Небесная|#5ad6ff|#ffffff|star
Космическая|#8a5cff|#5ad6ff|star
Бездонная|#111111|#8a2be2|ball
Квантовая|#00ffd5|#ffffff|cube
Пиксельная|#ff2bd6|#00ffd5|cube
Голографическая|#c9a6ff|#7fe8ff|cube
Киберная|#00ffd5|#2b2f3a|cube
Роботная|#9aa3b5|#ffd23f|cube
Мифическая|#ffd700|#ff4dff|gem
Легендарная|#ffd700|#ff7a1f|star
Божественная|#fff6c8|#ffd700|star
Императорская|#b8002a|#ffd700|coin
Королевская|#7a2bff|#ffd700|coin
Чемпионская|#ffd700|#ffffff|coin
Бесконечная|#ff4dff|#00ffd5|star
Админская|#ff4dff|#ffd700|star`.split('\n');
const AURA_OF = ['', 'капли', 'пёрышка', 'листика', 'камушка', 'ветерка', 'ручейка', 'облачка', 'лучика', 'искорки', 'бабочки', 'котёнка', 'щенка', 'зайчика', 'ёжика', 'белочки', 'лисички', 'совы', 'пингвина', 'дельфина',
  'радуги', 'цветка', 'сада', 'леса', 'реки', 'моря', 'океана', 'горы', 'пещеры', 'вулкана', 'пустыни', 'джунглей', 'снегопада', 'метели', 'грозы', 'молнии', 'урагана', 'торнадо', 'цунами', 'рассвета',
  'заката', 'полудня', 'полночи', 'луны', 'солнца', 'звезды', 'кометы', 'планеты', 'галактики', 'вселенной', 'рыцаря', 'воина', 'ниндзя', 'пирата', 'волшебника', 'мага', 'героя', 'чемпиона', 'капитана', 'генерала',
  'тигра', 'льва', 'волка', 'медведя', 'орла', 'акулы', 'кита', 'мамонта', 'динозавра', 'единорога', 'грифона', 'пегаса', 'феникса', 'дракона', 'титана', 'великана', 'гиганта', 'робота', 'киборга', 'пришельца',
  'призрака', 'тени', 'бури', 'огня', 'льда', 'света', 'тьмы', 'времени', 'пространства', 'вечности', 'бесконечности', 'короля', 'королевы', 'императора', 'повелителя', 'легенды', 'мифа', 'бога', 'создателя', 'админа'];
export const AURA_KINDS = AURA_ROWS.map(row => { const [n, c0, c1, shape] = row.split('|'); return { n, c: [c0, c1], shape, rb: n === 'Радужная' || n === 'Админская' || n === 'Бесконечная' }; });
export const AURA_VARS = AURA_OF.length; // 100
// опорные бонусы (номер ауры → бонус), между ними плавно растёт
const AURA_ANCHOR = { 'Бумажная': 1000, 'Изумрудная': 10000, 'Золотая': 50000, 'Алмазная': 100000, 'Космическая': 1000000, 'Админская': 3000000 };
const anchors = AURA_KINDS.map((k, i) => AURA_ANCHOR[k.n] ? [i * AURA_VARS, AURA_ANCHOR[k.n]] : null).filter(Boolean);
const nice = v => { const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(v)) - 2)); return Math.round(v / p) * p; };
function auraBonusAt(k) {
  let i = 0; while (i < anchors.length - 2 && k > anchors[i + 1][0]) i++;
  const [k0, v0] = anchors[i], [k1, v1] = anchors[i + 1];
  return nice(v0 * Math.pow(v1 / v0, (k - k0) / (k1 - k0)));
}
const AURA_Q = Math.exp(-Math.log(300) / 9999); // у самой дорогой шанс в 300 раз меньше, чем у самой дешёвой
export const AURAS = [];
for (let b = 0; b < AURA_KINDS.length; b++) for (let v = 0; v < AURA_VARS; v++) {
  const K = AURA_KINDS[b], k = b * AURA_VARS + v;
  AURAS.push({ key: 'a' + k, kind: b, v, name: K.n + ' аура' + (v ? ' ' + AURA_OF[v] : ''), bonus: auraBonusAt(k), w: Math.pow(AURA_Q, k), c: K.c, shape: K.shape, rb: K.rb || v === 20 || v === 99 });
}
for (let k = 1; k < AURAS.length; k++) if (AURAS[k].bonus <= AURAS[k - 1].bonus) AURAS[k].bonus = AURAS[k - 1].bonus + 1;
const ACUM = new Float64Array(AURAS.length); { let s = 0; AURAS.forEach((x, k) => { s += x.w; ACUM[k] = s; }); }
const AW = ACUM[AURAS.length - 1];
export const auraChance = k => AURAS[k].w / AW;
export const auraKindChance = b => { const a = b * AURA_VARS, z = a + AURA_VARS - 1; return (ACUM[z] - (a ? ACUM[a - 1] : 0)) / AW; };
export function rollAura(rnd = Math.random) {
  const x = rnd() * AW; let lo = 0, hi = AURAS.length - 1;
  while (lo < hi) { const m = (lo + hi) >> 1; if (ACUM[m] < x) lo = m + 1; else hi = m; }
  return lo;
}
// даже если число больше 1000, аура выпадает не всегда — только в 3 случаях из 10
export const AURA_CHANCE = 0.3;
export const auraOf = p => (p && p.a >= 0 && p.a < AURAS.length) ? AURAS[p.a] : null;
export const auraOf2 = p => (p && p.a2 >= 0 && p.a2 < AURAS.length) ? AURAS[p.a2] : null; // вторая аура (двойная аура)
export const auraBonus = p => { const a = auraOf(p), b = auraOf2(p); return (a ? a.bonus : 0) + (b ? b.bonus : 0); };

// ---------- подарки за дни игры (кнопка «Подарок») ----------
// Каждый день, когда заходишь в игру, открывается следующий подарок. 50 дней, на 50-й — Админ Пэт.
// t: coins — монеты, pen — улучшение загона, tm — улучшение дорожки, pet — питомец, trail — след, admin — Админ Пэт
const pet2 = (b, i, r, a, a2) => ({ t: 'pet', p: { b, i, r, s: 1, a, a2 } });
export const DAILY = [
  // 1-я неделя — как придумал автор игры
  { t: 'coins', v: 1000 }, { t: 'pen' }, { t: 'coins', v: 1e4 }, pet2(4, 0, 0, 2800, 4800), { t: 'coins', v: 1e5 }, { t: 'coins', v: 5e5 }, { t: 'coins', v: 1e6 },
  // дальше подарки всё дороже
  { t: 'coins', v: 2e6 }, { t: 'pen' }, { t: 'coins', v: 5e6 }, pet2(5, 0, 1, 3500, 5000), { t: 'coins', v: 1e7 }, { t: 'tm' }, { t: 'coins', v: 2.5e7 },
  { t: 'coins', v: 5e7 }, { t: 'pen' }, { t: 'coins', v: 1e8 }, pet2(4, 3, 2, 5700, 6000), { t: 'coins', v: 2.5e8 }, { t: 'trail', key: 'fire' }, { t: 'coins', v: 5e8 },
  { t: 'coins', v: 1e9 }, { t: 'pen' }, { t: 'coins', v: 2e9 }, pet2(9, 41, 3, 7300, 7700), { t: 'coins', v: 5e9 }, { t: 'tm' }, { t: 'coins', v: 1e10 },
  { t: 'coins', v: 2.5e10 }, { t: 'pen' }, { t: 'coins', v: 5e10 }, pet2(10, 40, 3, 8000, 8300), { t: 'coins', v: 1e11 }, { t: 'trail', key: 'rainbow' }, { t: 'coins', v: 2.5e11 },
  { t: 'coins', v: 5e11 }, { t: 'pen' }, { t: 'coins', v: 1e12 }, pet2(19, 41, 2, 8500, 8800), { t: 'coins', v: 2.5e12 }, { t: 'tm' }, { t: 'coins', v: 5e12 },
  { t: 'coins', v: 1e13 }, { t: 'pen' }, { t: 'coins', v: 2.5e13 }, pet2(24, 40, 3, 9500, 9900), { t: 'coins', v: 5e13 }, { t: 'trail', key: 'galaxy' }, { t: 'coins', v: 1e14 },
  { t: 'admin' },
];
// ---------- подарки за время игры (кнопка с телефоном) ----------
// 5 подарков открываются через 1, 3, 6, 10 и 15 минут игры; собрал все — начинается новый круг
export const TIME_GIFTS = [
  { sec: 60, g: { t: 'coins', v: 1000 } },
  { sec: 180, g: { t: 'coins', v: 5000 } },
  { sec: 360, g: { t: 'coins', v: 10000 } },
  { sec: 600, g: { t: 'pet', p: { b: 4, i: 0, r: 0, s: 1 } } },
  { sec: 900, g: { t: 'coins', v: 100000 } },
];
export function giftText(g) {
  switch (g.t) {
    case 'coins': return fmtWords(g.v) + ' монет';
    case 'pen': return 'Улучшение загона';
    case 'tm': return 'Улучшение дорожки';
    case 'trail': { const T = TRAILS.find(x => x.key === g.key); return 'След «' + (T ? T.name : '') + '»'; }
    case 'admin': return 'Админ Пэт!';
    case 'pet': return petName(g.p) + (g.p.a2 >= 0 ? ' с двойной аурой' : g.p.a >= 0 ? ' с аурой' : '');
  }
  return '';
}

export function petIncome(p) {
  const f = p.f || 0; // прибавка от автомата слияния
  if (p.i < 0) return Math.max(1, ADMIN_INCOME + auraBonus(p) + f);
  const i = p.i;
  return Math.max(1, Math.max(1, Math.round(tierBase(p.b) * Math.pow(1.06, i) * sizeMult(sizeOf(p)))) * RARITY[p.r].mult + auraBonus(p) + f);
}
// ---------- аукцион: цена питомца = доход в секунду × 1000 ----------
export const AUC_MULT = 1000;
export const aucPrice = p => petIncome({ ...p, s: 1 }) * AUC_MULT;
// ---------- автомат слияния ----------
// кладёшь 2–5 питомцев, остаётся первый: его доход = доход всех вместе.
// за 3, 4, 5 питомцев — ещё прибавка, и первый становится редче (обычный → изумрудный → золотой → алмазный)
export const FUSE_MIN = 2, FUSE_MAX = 5;
export const FUSE_BONUS = [0, 0, 0, 0.1, 0.25, 0.5]; // по числу питомцев
export function fusePets(list) {
  const first = list[0], n = list.length;
  const total = Math.round(list.reduce((s, p) => s + petIncome(p), 0) * (1 + (FUSE_BONUS[n] || 0)));
  const np = { ...first }; delete np.f;
  if (n >= 3 && np.i >= 0 && np.r < 3) np.r++;
  np.fu = list.reduce((s, p) => s + (p.fu || 1), 0); // сколько питомцев внутри (звёзды)
  np.f = total - petIncome(np);
  return np;
}
export const ADMIN_I = -1;
// за сколько продать в ларьке: доход за 2 минуты
export const sellPrice = p => Math.max(5, Math.round(petIncome(p) * 120));
export const INV_SLOTS = 7; // клеток в инвентаре, остальное — в рюкзак
// сколько яиц бросать за раз: 3 и 10 покупаются навсегда (выбор — на шкале броска)
export const MULTI = [{ n: 1, cost: 0, w: '1 яйцо' }, { n: 3, cost: 20e6, w: '3 яйца' }, { n: 10, cost: 1e12, w: '10 яиц' }];
export const eggsWord = n => n % 10 === 1 && n % 100 !== 11 ? 'яйцо' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'яйца' : 'яиц';
// сколько осталось до вылупления: 0:42, 4:05, 1:02:03
export function fmtLeft(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60, p = v => String(v).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(x)}` : `${m}:${p(x)}`;
}
// сколько яйцо лежит в загоне до вылупления: чем реже питомец внутри, тем дольше
// (обычный — около 20 секунд, редкий алмазный — до получаса и дольше, Админ Пэт — 30 минут; аура — ещё в полтора раза дольше)
export function hatchTime(b, i, r, aura, luck = 0) {
  if (r === 4) return 1800;
  const P = Math.max(1e-12, petChance(i, luck) * chanceRarity(b, r, luck));
  let s = 8 * Math.pow(1 / P, 0.4);
  if (aura) s *= 1.5;
  return Math.round(Math.max(10, Math.min(3600, s)));
}
export const petsWord = n => n % 10 === 1 && n % 100 !== 11 ? 'питомец' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'питомца' : 'питомцев';
export function petName(p) {
  return petName0(p) + (p.fu > 1 ? ' ★' + p.fu : '');
}
function petName0(p) {
  if (p.i < 0) return 'Админ Пэт';
  const sp = SPECIES[BIOMES[p.b].list[p.i]], g = sp.g;
  const r = p.r > 0 ? RARITY[p.r].name[g] + ' ' : '';
  const bn = BIOMES[p.b].adj[g];
  const s = r + (r ? bn.toLowerCase() : bn) + ' ' + sp.n.toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
}
export const petSpecies = p => p.i < 0 ? 'admin' : BIOMES[p.b].list[p.i];
export const petKey = p => p.b + ':' + p.i; // для коллекции

// ---------- серверы ----------
// 5 обычных серверов для всех; ещё игроки могут добавлять свои серверы (net.js, «Опубликовать»)
export const SERVERS = ['Сервер 1', 'Сервер 2', 'Сервер 3', 'Сервер 4', 'Сервер 5'];
export const PLOTS = 6; // загонов в закрытой зоне на одном сервере
