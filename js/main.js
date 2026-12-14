// Яйцеброс — главный файл: герой, бросок яйца, вылупление, загон, прокачки, серверы.
import * as THREE from 'three';
import * as D from './data.js?v=1.15.0';
import * as M from './models.js?v=1.15.0';
import { createWorld, setPlot, PLOT_POS, ZONE, STALLS, BOARDS } from './world.js?v=1.15.0';
import { Particles, EggTrail } from './trails.js?v=1.15.0';
import { Net, cleanName } from './net.js?v=1.15.0';
import { UI } from './ui.js?v=1.15.0';
import { SFX } from './sfx.js?v=1.15.0';
import { tickFx } from './worldfx.js?v=1.15.0';
import { createEvents, PRIZES, WHEEL_CD, rollPrize, WIPE_SERVERS, wipeOpen, wipeKindOf } from './event.js?v=1.15.0';
import { createHouse, AUC_KEY, AUC_NAME, FLOORS, floorInfo, ADMIN_B } from './auction.js?v=1.15.0';
import { createArena, createFight, petPower, AR_KEY, AR_NAME, isArena, TEAM, PETS_MAX } from './arena.js?v=1.15.0';

const Q = new URLSearchParams(location.search);
// ---------- аккаунты: 3 места, у каждого своё сохранение ----------
const ACC_N = 3, SLOT_KEY = 'eggtoss.slot';
const keyOf = k => k === 0 ? 'eggtoss.save.v1' : 'eggtoss.save.v1.' + k;
let SLOT = 0; try { SLOT = Math.max(0, Math.min(ACC_N - 1, +(localStorage.getItem(SLOT_KEY) || 0) | 0)); } catch (e) { }
const KEY = keyOf(SLOT);
function readAcc(k) { try { const s = JSON.parse(localStorage.getItem(keyOf(k))); return s && s.v === 1 ? s : null; } catch (e) { return null; } }
const SHIRTS = ['#3fa9f5', '#ff8a1c', '#2ecc71', '#ff4a7a', '#7a4dff', '#ffd23f', '#00c2b8', '#e8333a'];
const rid = () => Math.random().toString(36).slice(2, 10);
function defaults() {
  return { v: 1, coins: 0, str: 0, pen: 0, tm: 0, pets: [], inv: [], bag: [], found: {}, trails: [], trail: null, name: 'Игрок' + (100 + Math.floor(Math.random() * 900)), shirt: SHIRTS[Math.floor(Math.random() * SHIRTS.length)], id: rid(), server: 'auto', sound: true, last: Date.now(), hatched: 0, best: 0, eggs: [] };
}
function load() {
  if (Q.has('reset')) try { localStorage.removeItem(KEY); } catch (e) { }
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return Object.assign(defaults(), s); } catch (e) { }
  return defaults();
}
const S = load();
let EV = null, wipeT = 0; // глобальные вайпы (создаются ниже, когда готов интерфейс)
const DEMO = Q.has('demo');
if (DEMO) {
  Object.assign(S, { coins: 2.5e6, str: 3200, pen: 3, tm: 4, trails: ['sparks', 'hearts', 'fire'], trail: 'fire', server: -1 });
  S.pets = [{ b: 4, i: 0, r: 0, s: 0.62 }, { b: 4, i: 3, r: 2, s: 1.8 }, { b: 3, i: 1, r: 0, s: 1 }, { b: 2, i: 0, r: 1, s: 1.3 }, { b: 1, i: 2, r: 0, s: 0.8 }, { b: 5, i: 0, r: 0, s: 2.4 }, { b: 0, i: 41, r: 3, s: 1.1 }, { b: 4, i: 7, r: 0, s: 1.6 }, { b: 2, i: 4, r: 0, s: 0.95 }, { b: 3, i: 6, r: 0, s: 1.2 }, { b: 0, i: -1, r: 4, s: 1.4 }];
  S.inv = [{ b: 6, i: 2, r: 0, s: 1 }, { b: 7, i: 0, r: 1, s: 0.7 }, { b: 9, i: 5, r: 0, s: 1.9 }];
  S.bag = [{ b: 3, i: 2, r: 0, s: 1 }, { b: 5, i: 1, r: 1, s: 1.3 }, { b: 8, i: 4, r: 0, s: 0.8 }, { b: 1, i: 7, r: 0, s: 1 }]; S.best = 128;
  [...S.pets, ...S.inv, ...S.bag].forEach(p => { S.found[D.petKey(p)] = (p.r || 0) + 1; });
}
function save() { if (DEMO) return; S.last = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }
SFX.enabled = S.sound;

// ---------- картинка ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: Q.has('shot') });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 0.95;
renderer.domElement.className = 'game';
document.getElementById('app').appendChild(renderer.domElement);
const W = createWorld(renderer), scene = W.scene;
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 2000);
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });

const fxSpark = new Particles(scene, 'spark', 400, true);
const fxConf = new Particles(scene, 'confetti', 500);
const fxStreak = new Particles(scene, 'streak', 300, true);
const fxCloud = new Particles(scene, 'cloud', 120);
const trail = new EggTrail(scene);
const otherTrail = new EggTrail(scene);

// ---------- герой ----------
const me = { obj: null, pos: new THREE.Vector3(), ry: 0, anim: 0, animT: 0, onTM: false, tmV: 0, tmCool: 0, plot: 1, walkTo: null, lastSent: 0, y: 0, vy: 0 };
// прыжок
function jump() {
  if (me.y > 0.02 || (mode !== 'idle' && mode !== 'charge') || afk.on || ui.isOpen() || me.seated) return;
  if (me.onTM) leaveTM();
  me.vy = 9.5; SFX.tone(420, 0.15, 'triangle', 0.12, 1.8);
}
function buildMe() {
  if (me.obj) scene.remove(me.obj);
  me.obj = M.makeCharacter(S.shirt); scene.add(me.obj);
  me.label = M.textSprite(S.name, '#ffffff', 0.9); me.label.position.y = 2.15; me.obj.add(me.label);
}
buildMe();
const cam = { yaw: 0, pitch: 0.36, dist: 7 }; // камера поближе к герою
function spawnAtPlot() {
  const q = PLOT_POS[me.plot];
  me.pos.set(q.x + 3, 0, q.z + q.side * 9.5);
  me.ry = q.side > 0 ? Math.PI : 0;
  cam.yaw = q.side > 0 ? 0.35 : Math.PI + 0.35;
  me.onTM = false;
}
spawnAtPlot();

// ---------- игроки на сервере ----------
const net = new Net(S.id);
const others = new Map();

// ---------- участки и питомцы в загонах ----------
function plotOwner(k) {
  if (k === me.plot) return { pen: S.pen, tm: S.tm, name: S.name, color: S.shirt, pets: S.pets, mine: true };
  for (const o of others.values()) if (o.plot === k && o.st) return { pen: o.st.pe, tm: o.st.tm, name: o.st.n, color: o.st.sh, pets: o.pets };
  return { pen: 0, tm: -1, name: null, pets: [] };
}
function refreshPlots() {
  for (let k = 0; k < D.PLOTS; k++) { const o = plotOwner(k); setPlot(W, k, o); syncPets(k, o.pets || []); }
}
const pk = p => p.b + ':' + p.i + ':' + p.r + ':' + D.sizeOf(p) + ':' + (p.a >= 0 ? p.a : -1) + ':' + (p.a2 >= 0 ? p.a2 : -1) + ':' + (p.fu || 1);
function syncPets(k, list) {
  const P = W.plots[k], have = P.petObjs;
  const need = {}; list.slice(0, 64).forEach(p => { const key = pk(p); need[key] = (need[key] || 0) + 1; });
  const cnt = {};
  for (let j = have.length - 1; j >= 0; j--) {
    const h = have[j]; cnt[h.key] = (cnt[h.key] || 0) + 1;
    if (cnt[h.key] > (need[h.key] || 0)) { P.pets.remove(h.obj); have.splice(j, 1); cnt[h.key]--; }
  }
  for (const key of Object.keys(need)) {
    for (let n = cnt[key] || 0; n < need[key]; n++) {
      const [b, i, r, sz, au, au2] = key.split(':').map(Number);
      const pp = { b, i, r }; if (au >= 0) pp.a = au; if (au2 >= 0) pp.a2 = au2;
      const obj = M.makePet(pp);
      obj.scale.setScalar(sz); obj.userData.sz = sz;
      const h = Math.max(0.3, P.half - 0.3 - 0.8 * sz);
      obj.position.set(P.q.pen.x + (Math.random() * 2 - 1) * h, obj.userData.hover, P.q.pen.z + (Math.random() * 2 - 1) * h);
      obj.rotation.y = Math.random() * 6.28;
      P.pets.add(obj);
      have.push({ key, obj, p: { b, i, r, s: sz }, tx: obj.position.x, tz: obj.position.z, wait: Math.random() * 3, t: Math.random() * 10, inc: D.petIncome({ ...pp, s: sz }) });
    }
  }
}
function updatePens(dt) {
  for (const P of W.plots) {
    const cx = P.q.pen.x, cz = P.q.pen.z;
    for (const a of P.petObjs) {
      const o = a.obj, sz = o.userData.sz || 1, h = Math.max(0.3, P.half - 0.3 - 0.8 * sz); a.t += dt;
      if (a.wait > 0) { a.wait -= dt; o.position.y = (o.userData.hover + (o.userData.hover ? Math.sin(a.t * 2) * 0.08 : 0)) * sz; if (a.wait <= 0) { a.tx = cx + (Math.random() * 2 - 1) * h; a.tz = cz + (Math.random() * 2 - 1) * h; } continue; }
      const dx = a.tx - o.position.x, dz = a.tz - o.position.z, d = Math.hypot(dx, dz);
      // загон мог уменьшиться у чужого игрока — держим внутри
      o.position.x = Math.max(cx - h, Math.min(cx + h, o.position.x)); o.position.z = Math.max(cz - h, Math.min(cz + h, o.position.z));
      if (d < 0.1) { a.wait = 1 + Math.random() * 3.5; continue; }
      const sp = 0.9 * Math.sqrt(sz) * dt;
      o.position.x += dx / d * Math.min(sp, d); o.position.z += dz / d * Math.min(sp, d);
      const want = Math.atan2(dx, dz); let dr = want - o.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); o.rotation.y += dr * Math.min(1, dt * 6);
      o.position.y = o.userData.hover * sz + Math.abs(Math.sin(a.t * 7)) * 0.14 * sz;
    }
  }
}
const income = () => S.pets.reduce((s, p) => s + D.petIncome(p), 0);
// удача: от следа + от питомцев на ферме (чем больше питомец, тем больше удачи)
const petsLuck = () => S.pets.reduce((s, p) => s + D.petLuck(p), 0);
const totalLuck = () => D.trailLuck(S.trail) + petsLuck();

// ---------- прокачки ----------
function buyPen() {
  if (S.pen >= D.PEN_MAX) return false;
  const c = D.PEN_COST[S.pen]; if (S.coins < c) return false;
  S.coins -= c; S.pen++; refreshPlots(); SFX.buy();
  const P = W.plots[me.plot]; burst(new THREE.Vector3(P.q.pen.x, 1, P.q.pen.z), 60, ['#ffd23f', '#ffffff', '#2ecc71'], 7);
  ui.toast(`Загон улучшен! ${D.FENCES[S.pen].name} забор, мест: ${D.penCap(S.pen)}`);
  sendState(); save(); return true;
}
function buyTm() {
  if (S.tm >= D.TM_MAX) return false;
  const c = D.TM_COST[S.tm]; if (S.coins < c) return false;
  S.coins -= c; S.tm++; if (me.onTM) leaveTM(); refreshPlots(); SFX.buy();
  const P = W.plots[me.plot]; burst(new THREE.Vector3(P.q.tm.x, 1, P.q.tm.z), 60, ['#ffd23f', '#ffffff', '#2b8cff'], 7);
  ui.toast(`Дорожка улучшена: ${D.TREADMILLS[S.tm].name}! Скорость ${D.tmSpeed(S.tm)} км/ч`);
  sendState(); save(); return true;
}
function buyTrail(key) {
  const T = D.TRAILS.find(t => t.key === key); if (!T || S.trails.includes(key) || S.coins < T.cost) return false;
  S.coins -= T.cost; S.trails.push(key); S.trail = key; SFX.buy(); save(); return true;
}
function equipTrail(key) { if (key && !S.trails.includes(key)) return; S.trail = key; SFX.click(); save(); }
const INV_SLOTS = D.INV_SLOTS; // 7 клеток инвентаря, остальные питомцы — в рюкзаке (без лимита)
if (!Array.isArray(S.bag)) S.bag = [];
if (S.inv.length > INV_SLOTS) S.bag.push(...S.inv.splice(INV_SLOTS));
// положить питомца: в инвентарь, а если 7 клеток заняты — в рюкзак
function addToInventory(p) { if (S.inv.length < INV_SLOTS) { S.inv.push(p); return 'inv'; } S.bag.push(p); return 'bag'; }
const listOf = w => w === 'inv' ? S.inv : w === 'bag' ? S.bag : S.pets;
function farmChanged() { syncPets(me.plot, S.pets); sendState(); }
function deletePet(where, idx) { listOf(where).splice(idx, 1); if (where === 'pen') farmChanged(); save(); ui.update(); }
function toInv(idx) { const w = addToInventory(S.pets.splice(idx, 1)[0]); farmChanged(); save(); ui.update(); return w; }
function fromInv(idx) { if (S.pets.length >= D.penCap(S.pen)) return false; S.pets.push(S.inv.splice(idx, 1)[0]); farmChanged(); save(); ui.update(); return true; }
function invToBag(idx) { S.bag.push(S.inv.splice(idx, 1)[0]); save(); ui.update(); return true; }
function bagToInv(idx) { if (S.inv.length >= INV_SLOTS) return false; S.inv.push(S.bag.splice(idx, 1)[0]); save(); ui.update(); return true; }
function bagToFarm(idx) { if (S.pets.length >= D.penCap(S.pen)) return false; S.pets.push(S.bag.splice(idx, 1)[0]); farmChanged(); save(); ui.update(); return true; }
// автомат слияния: sel — [{w: 'inv'|'bag'|'pen', i}], первый — главный, остальные вливаются в него
function fuse(sel) {
  if (trade) return { err: 'Сначала закончи обмен' };
  if (!Array.isArray(sel) || sel.length < D.FUSE_MIN || sel.length > D.FUSE_MAX) return { err: 'Нужно от 2 до 5 питомцев' };
  if (new Set(sel.map(x => x.w + x.i)).size !== sel.length) return { err: 'Один питомец два раза' };
  const pets = sel.map(x => listOf(x.w)[x.i]);
  if (pets.some(p => !p)) return { err: 'Питомец пропал, выбери заново' };
  const np = D.fusePets(pets);
  let farm = false;
  for (const x of [...sel].sort((a, b) => b.i - a.i)) { listOf(x.w).splice(x.i, 1); if (x.w === 'pen') farm = true; }
  const f = sel[0];
  if (f.w === 'pen') { S.pets.push(np); farm = true; }
  else if (f.w === 'inv') S.inv.splice(Math.min(f.i, S.inv.length), 0, np);
  else S.bag.splice(Math.min(f.i, S.bag.length), 0, np);
  const key = D.petKey(np); S.found[key] = Math.max(S.found[key] || 0, np.r + 1);
  if (farm) farmChanged();
  const st = W.stalls.fuse; if (st) { st.userData.boost = 2.5; burst(st.position.clone().add(new THREE.Vector3(0, 2.6, -0.35)), 46, ['#ff7bff', '#ffd23f', '#7dffc6', '#ffffff'], 5); }
  save(); ui.update();
  return { pet: np, where: f.w };
}
// ларёк продажи: продаём только из инвентаря
function sellPet(idx) {
  const p = S.inv[idx]; if (!p) return 0;
  const price = D.sellPrice(p);
  S.inv.splice(idx, 1); S.coins += price; SFX.coin(); save(); ui.update();
  return price;
}

// ---------- беговая дорожка ----------
function tmLocal(P) {
  const t = P.tm, th = P.q.tm.rot, dx = me.pos.x - t.position.x, dz = me.pos.z - t.position.z;
  return { lx: dx * Math.cos(th) - dz * Math.sin(th), lz: dx * Math.sin(th) + dz * Math.cos(th), th, t };
}
function toWorld(t, th, lx, lz) { return new THREE.Vector3(t.position.x + lx * Math.cos(th) + lz * Math.sin(th), 0, t.position.z - lx * Math.sin(th) + lz * Math.cos(th)); }
function leaveTM(dir) {
  const P = W.plots[me.plot]; if (!P.tm) { me.onTM = false; return; }
  const { th, t } = tmLocal(P), u = t.userData;
  let lx = 0, lz = -u.len / 2 - 0.9;
  if (dir) { const ldx = dir.x * Math.cos(th) - dir.z * Math.sin(th); if (Math.abs(ldx) > 0.5) { lx = Math.sign(ldx) * (u.w / 2 + 0.8); lz = -0.3; } }
  me.pos.copy(toWorld(t, th, lx, lz)); me.onTM = false; me.tmV = 0; me.tmCool = 0.6;
  M.drawScreen(t, 0, 0);
}
let strAcc = 0, scrT = 0;
function updateTM(dt, input) {
  const P = W.plots[me.plot];
  if (!P.tm) return;
  const { lx, lz, th, t } = tmLocal(P), u = t.userData;
  if (!me.onTM) {
    if (me.tmCool > 0 || mode !== 'idle') return;
    if (Math.abs(lx) < u.w / 2 - 0.15 && Math.abs(lz) < u.len / 2 - 0.25) { me.onTM = true; me.tmV = 0; SFX.click(); ui.toast('Беги! Дорожка даёт силу'); }
    return;
  }
  // на дорожке: стоим на месте и бежим
  me.pos.copy(toWorld(t, th, 0, -0.25)); me.ry = th;
  const fwd = new THREE.Vector3(Math.sin(th), 0, Math.cos(th));
  if (input.lengthSq() > 0.2 && input.clone().normalize().dot(fwd) < 0.5) { leaveTM(input); return; }
  const vmax = D.tmSpeed(S.tm); me.tmV = Math.min(vmax, me.tmV + vmax / D.tmRamp(S.tm) * dt);
  const gain = D.tmGain(S.tm) * (me.tmV / vmax);
  S.str += gain * dt; strAcc += gain * dt;
  u.beltTex.offset.y -= (me.tmV / 3.6) * dt / 0.35;
  scrT -= dt; if (scrT <= 0) { scrT = 0.25; M.drawScreen(t, me.tmV, Math.round(gain)); }
  if (strAcc >= Math.max(1, D.tmGain(S.tm) * 0.4)) { const s = toScreen(me.pos.clone().add(new THREE.Vector3(0, 2.4, 0))); ui.float('+' + D.fmt(strAcc) + ' силы', s.x, s.y, 's'); strAcc = 0; }
}

// ---------- бросок ----------
let mode = 'idle'; // idle, charge, fly, land, crack, reveal, result, toPen
const charge = { t: 0, p: 0, lock: false };
let egg = null, fly = null, hatch = null;
// сколько яиц бросаем за раз: 1, а 3 и 10 — если купили навсегда (кнопки на шкале броска)
const eggOwned = n => n === 1 || (n === 3 && !!S.m3) || (n === 10 && !!S.m10);
function eggCount() { const n = +S.eggN || 1; return eggOwned(n) ? n : 1; }
function setEggN(n) { if (!eggOwned(n)) return false; S.eggN = n; save(); ui.update(); return true; }
function buyMulti(n) {
  const x = D.MULTI.find(m => m.n === n); if (!x || eggOwned(n)) return 'have';
  if (S.coins < x.cost) return 'money';
  S.coins -= x.cost; if (n === 3) S.m3 = 1; else S.m10 = 1; S.eggN = n; save(); ui.update(); SFX.coin();
  return 'ok';
}
function startCharge() {
  if (mode !== 'idle' || ui.isOpen()) return;
  SFX.unlock();
  if (aucOn) { ui.toast('В аукционе яйца не бросают. Выход — дверь на 1-м этаже'); return; }
  if (arOn) { ui.toast('На арене яйца не бросают — здесь бои питомцами'); return; }
  if (S.eggs.length >= EGG_MAX) { ui.toast(`В загоне уже ${EGG_MAX} яиц. Сначала вылупи готовые!`, null, '#ffd23f'); return; }
  if (me.onTM) leaveTM();
  mode = 'charge'; charge.t = 0.0; charge.p = 0; charge.lock = false; me.walkTo = null;
}
// бросок в два нажатия: «Бросить» — появляется шкала; нажал на экран — стрелочка встаёт, и яйцо летит с этой силой
function releaseCharge() {
  if (mode !== 'charge' || charge.lock) return;
  { const room = EGG_MAX - S.eggs.length, N = eggCount(); // яйца лежат в загоне, пока идёт таймер: всего не больше EGG_MAX
    if (room < N) { mode = 'idle'; ui.meter(false); ui.toast(`В загоне место ещё для ${room} ${D.eggsWord(room)}. Выбери меньше яиц или вылупи готовые`, null, '#ffd23f'); return; } }
  charge.lock = true; SFX.click();
  const p = charge.p, h = Math.max(1, D.maxHeight(S.str) * (p >= 0.95 ? 1.1 : p));
  ui.meter(true, p, D.fmtH(h), D.BIOMES[D.biomeAt(h)].name + ' яйцо', true);
  setTimeout(() => { if (mode === 'charge' && charge.lock) doThrow(p); }, 450);
}
function doThrow(p) {
  const perfect = p >= 0.95;
  const h = Math.max(1, D.maxHeight(S.str) * (perfect ? 1.1 : p));
  ui.meter(false);
  me.ry = Math.atan2(-Math.sin(cam.yaw), -Math.cos(cam.yaw));
  let fwd = new THREE.Vector3(Math.sin(me.ry), 0, Math.cos(me.ry)), F = null;
  const N = eggCount();
  if (N > 1) { F = pickFormation(N); fwd.set(Math.sin(me.ry), 0, Math.cos(me.ry)); }
  const land = F ? F.land : me.pos.clone().addScaledVector(fwd, 2.4); if (!F) collide(land, 0.6);
  egg = M.makeEgg(0); egg.scale.setScalar(0.62); egg.position.copy(me.pos).add(new THREE.Vector3(0, 2.2, 0)); scene.add(egg);
  const lg = Math.log10(1 + h);
  fly = { h, t: 0, Tu: 1.2 + 0.5 * lg, Th: 0.35, Td: 0.85 + 0.32 * lg, b: 0, from: egg.position.clone(), land, maxB: D.biomeAt(h), spin: (Math.random() - 0.5) * 8, ex: [] };
  // 3 или 10 яиц: летят вокруг главного и падают рядами перед камерой (лучшее яйцо — спереди в середине)
  if (F) {
    const at = F.at;
    fly.land = at[0]; fly.center = land.clone(); fly.camDir = F.cd;
    for (let k = 1; k < N; k++) {
      const e = M.eggTwin(egg); e.scale.setScalar(0.62); e.position.copy(egg.position); scene.add(e);
      const a = N === 3 ? (k === 1 ? Math.PI : 0) : (k - 1) / (N - 1) * Math.PI * 2, rr = N === 3 ? 1.25 : 1.7;
      fly.ex.push({ e, land: at[k], ox: Math.cos(a) * rr, oy: Math.sin(a) * rr * 0.8, spin: (Math.random() - 0.5) * 8 });
    }
  }
  trail.set(S.trail);
  mode = 'fly'; me.anim = 3; me.animT = 0.45; SFX.whoosh(); fly.snd = SFX.flyStart(h);
  if (perfect) ui.toast('ИДЕАЛЬНЫЙ БРОСОК!', 'big', '#fff36b');
  net.send({ t: 'T', h: Math.round(h), tr: S.trail, c: N });
  if (h > S.best) S.best = h;
}
// 3 или 10 яиц (и «вылупить все готовые»): ищем свободное место (не в загоне, не на ларьке, не у стены) — игрок к нему поворачивается;
// ещё камера: где она встанет и чтобы между ней и яйцами не было загона
function pickFormation(N) {
  let best = null;
  out: for (const da of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8, 2.5, -2.5, Math.PI]) for (const sg of [1, -1]) {
    const ry = me.ry + da, f = new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry)), fm = eggFormation(f, N, sg);
    const cp = fm.land.clone().addScaledVector(fm.cd, 4.4 * (N <= 3 ? 1.5 : 2.2));
    const free = fm.at.filter(spotFree).length + (spotFree(cp) && !penBetween(fm.land, cp) ? N : 0);
    if (!best || free > best.free) best = { ry, fm, free };
    if (free === 2 * N) break out;
  }
  me.ry = best.ry; best.fm.at.forEach(v => collide(v, 0.6));
  return best.fm;
}
// где лягут яйца: подальше от игрока, рядами поперёк взгляда камеры (лучшее — спереди в середине)
const SPOTS10 = [[0, 1.8], [-2.3, 1.8], [2.3, 1.8], [-3.45, 0], [-1.15, 0], [1.15, 0], [3.45, 0], [-2.3, -1.8], [0, -1.8], [2.3, -1.8]];
function eggFormation(fwd, N, sg = 1) {
  const land = me.pos.clone().addScaledVector(fwd, 2.4 + (N <= 3 ? 2.6 : 4.4)); collide(land, 0.6);
  const away = me.pos.clone().sub(land).setY(0).normalize(), side = new THREE.Vector3(away.z * sg, 0, -away.x * sg);
  const cd = away.multiplyScalar(0.3).addScaledVector(side, 0.95).normalize(), row = new THREE.Vector3(cd.z, 0, -cd.x);
  const spots = N === 2 ? [[-1.2, 0], [1.2, 0]] : N === 3 ? [[0, 0], [-2.3, 0], [2.3, 0]] : SPOTS10.slice(0, N);
  return { land, cd, at: spots.map(([a, d]) => land.clone().addScaledVector(row, a).addScaledVector(cd, d)) };
}
function spotFree(v) {
  const c = v.clone(); collide(c, 0.9); if (c.distanceToSquared(v) > 0.0025) return false; // стена, ларёк, таблица рекордов
  for (const P of W.plots) if (Math.abs(v.x - P.q.pen.x) < P.half + 1.4 && Math.abs(v.z - P.q.pen.z) < P.half + 1.4) return false; // внутри загона
  return true;
}
function penBetween(a, b) { // загон на линии от яиц до камеры
  for (let k = 1; k < 8; k++) { const x = a.x + (b.x - a.x) * k / 8, z = a.z + (b.z - a.z) * k / 8; for (const P of W.plots) if (Math.abs(x - P.q.pen.x) < P.half + 0.6 && Math.abs(z - P.q.pen.z) < P.half + 0.6) return true; }
  return false;
}
const _v = new THREE.Vector3(), _c = new THREE.Color();
function updateFly(dt) {
  const f = fly; f.t += dt;
  let a, rising = false, done = false;
  if (f.t < f.Tu) { const u = f.t / f.Tu; a = f.h * (1 - (1 - u) * (1 - u)); rising = true; }
  else if (f.t < f.Tu + f.Th) a = f.h;
  else { const u = Math.min(1, (f.t - f.Tu - f.Th) / f.Td); a = f.h * (1 - u * u); if (u >= 1) done = true; }
  // звук полёта: выше — круче (только звук, ни на что не влияет)
  SFX.flyUpdate(f.snd, a, rising, dt);
  if (!rising && !f.apexSnd) { f.apexSnd = true; SFX.flyApex(f.snd); }
  const tt = Math.min(1, f.t / (f.Tu + f.Th + f.Td));
  const vis = a < 1 ? 2.2 * a + 0.0 : 2.2 + 22 * Math.log(1 + a / 8);
  egg.position.set(f.from.x + (f.land.x - f.from.x) * tt, Math.max(0, done ? 0 : vis), f.from.z + (f.land.z - f.from.z) * tt);
  egg.rotation.x += dt * f.spin; egg.rotation.z += dt * f.spin * 0.6;
  if (f.ex.length) { // остальные яйца — вокруг главного, поперёк взгляда камеры; к земле сходятся к своим местам
    const sx = Math.cos(cam.yaw), sz = -Math.sin(cam.yaw), sp = Math.min(1, tt * 5) * Math.min(1, (1 - tt) * 4);
    for (const x of f.ex) {
      x.e.position.set(f.from.x + (x.land.x - f.from.x) * tt + sx * x.ox * sp, done ? 0 : Math.max(0, vis + x.oy * sp), f.from.z + (x.land.z - f.from.z) * tt + sz * x.ox * sp);
      x.e.rotation.x += dt * x.spin; x.e.rotation.z += dt * x.spin * 0.6;
    }
  }
  const b = D.biomeAt(a); // яйца сравниваем по высоте: номер яйца не равен его порядку по высоте
  if (D.BIOMES[b].h > D.BIOMES[f.b].h) {
    f.b = b; M.setEggBiome(egg, b); SFX.morph();
    burst(egg.position, 26, [D.BIOMES[b].egg[0], D.BIOMES[b].egg[1] === 'rainbow' ? '#ff4dff' : D.BIOMES[b].egg[1], '#ffffff'], 4);
    ui.toast(D.BIOMES[b].name + ' яйцо!', 'big', D.BIOMES[b].egg[1] === 'rainbow' ? '#ff4dff' : lighten(D.BIOMES[b].egg[1]));
  }
  W.setAltitude(a);
  ui.altitude(Math.round(a), D.BIOMES[f.b].name);
  trail.update(dt, egg.position, true, 1.2);
  // ветер и облака мимо яйца
  const speed = Math.abs(rising ? f.h * 2 * (1 - f.t / f.Tu) / f.Tu : 0);
  if (a > 30 && Math.random() < Math.min(1, speed / 300 + 0.3)) for (let k = 0; k < 2; k++) {
    _v.set(egg.position.x + (Math.random() - 0.5) * 6, egg.position.y + (rising ? 4 : -4) + Math.random() * 3, egg.position.z + (Math.random() - 0.5) * 6);
    fxStreak.emit(_v, new THREE.Vector3(0, rising ? -40 : 30, 0), _c.set('#ffffff'), 3.2, 0.35);
  }
  if (a > 150 && a < 4000 && Math.random() < 0.08) {
    _v.set(egg.position.x + (Math.random() - 0.5) * 14, egg.position.y + (rising ? 10 : -10), egg.position.z + (Math.random() - 0.5) * 14);
    fxCloud.emit(_v, new THREE.Vector3(0, rising ? -30 : 24, 0), _c.set('#ffffff'), 14 + Math.random() * 8, 0.9);
  }
  if (done) landEgg();
}
function lighten(hex) { return '#' + new THREE.Color(hex).lerp(new THREE.Color('#ffffff'), 0.35).getHexString(); }
function landEgg() {
  mode = 'land'; ui.altitude(null); W.setAltitude(0); SFX.flyEnd(fly && fly.snd); SFX.land();
  egg.position.copy(fly.land); egg.rotation.set(0, 0, 0);
  burst(egg.position, 20, ['#d9c49a', '#ffffff'], 3);
  const luck = totalLuck(), b = fly.maxB;
  const rolls = [rollHatch(b, luck, true)];
  for (let k = 0; k < fly.ex.length; k++) rolls.push(rollHatch(b, luck, false));
  rolls.sort((x, y) => y.n - x.n); // лучший — главный (спереди в середине, его число показываем при открытии)
  let camDir = fly.camDir;
  if (!camDir) { const away = me.pos.clone().sub(fly.land).setY(0).normalize(), side = new THREE.Vector3(away.z, 0, -away.x); camDir = away.multiplyScalar(0.3).addScaledVector(side, 0.95).normalize(); }
  const N = 1 + fly.ex.length;
  hatch = { at: fly.land.clone(), center: (fly.center || fly.land).clone(), ...rolls[0], grow: 0, growing: false, taps: 0, k: 0, pet: null, rev: 0, revT: 0, bounce: 0, camDir: camDir.clone(), halves: null, t: 0, camK: N === 1 ? 1 : N === 3 ? 1.5 : 2.2,
    ex: fly.ex.map((x, k) => ({ egg: x.e, at: x.land.clone(), ...rolls[k + 1], pet: null, halves: null, topV: null, grow: 0, growing: false, gNow: 1 })) };
  for (const x of hatch.ex) { x.egg.position.copy(x.at); x.egg.rotation.set(0, 0, 0); burst(x.at, 8, ['#d9c49a', '#ffffff'], 3); }
  // яйцо не вылупляется сразу: на нём эффект (кто внутри), его кладут в загон, и там идёт таймер
  setTimeout(showLanded, 450);
}
// ---------- яйца в загоне: таймер ----------
const EGG_MAX = 30; // сколько яиц может ждать в загоне
const EGG_K = Q.has('eggt') ? Math.max(0.001, +Q.get('eggt') || 1) : 1; // для проверки: ?eggt=0.05 — таймеры в 20 раз быстрее
const PEN_EGG_S = 1;
const eggReady = (e, now = Date.now()) => now >= e.t0 + e.dur;
function showLanded() {
  const h = hatch; if (mode !== 'land' || !h) return;
  mode = 'eggs';
  let best = 0;
  for (const x of [h, ...h.ex]) {
    const o = x === h ? egg : x.egg, a = x.final.a >= 0 ? x.final.a : -1;
    M.eggFx(o, x.r, a);
    if (x.r > 0) burst(o.position.clone().add(new THREE.Vector3(0, 0.8, 0)), 16 + x.r * 10, [D.RARITY[x.r].color, '#ffffff'], 3 + x.r, fxSpark);
    if (a >= 0) burst(o.position.clone().add(new THREE.Vector3(0, 0.8, 0)), 20, D.AURAS[a].c, 4, fxSpark);
    best = Math.max(best, x.r);
  }
  if (best > 0) SFX.rare(best); else SFX.tick(1);
  ui.eggCard([h, ...h.ex].map(x => ({ b: x.b, r: x.r, a: x.final.a >= 0 ? x.final.a : -1, dur: x.dur })), eggsToPen);
}
// свободное место в загоне для яйца (подальше от других яиц)
function penSpot(P) {
  const hh = Math.max(0.4, P.half - 0.9); let best = null;
  for (let k = 0; k < 50; k++) {
    const x = (Math.random() * 2 - 1) * hh, z = (Math.random() * 2 - 1) * hh; let d = 99;
    for (const e of S.eggs) d = Math.min(d, Math.hypot(e.ox - x, e.oz - z));
    if (!best || d > best.d) best = { x, z, d };
    if (d > 1.5) break;
  }
  return best;
}
let eggFly = null; // яйца летят: в загон или из загона (вылупить все готовые)
function eggsToPen() {
  const h = hatch; if (!h || mode !== 'eggs') return;
  const P = W.plots[me.plot], now = Date.now(), list = [];
  [h, ...h.ex].forEach((x, k) => {
    const o = x === h ? egg : x.egg, sp = penSpot(P);
    const e = { id: rid(), b: x.b, i: x.i, n: x.n, r: x.r, final: x.final, nums: x.nums, sz: x.sz, t0: now, dur: x.dur, ox: Math.round(sp.x * 100) / 100, oz: Math.round(sp.z * 100) / 100 };
    S.eggs.push(e);
    list.push({ o, d: k * 0.07, from: o.position.clone(), to: new THREE.Vector3(P.q.pen.x + e.ox, 0.03, P.q.pen.z + e.oz), s0: o.scale.x, s1: PEN_EGG_S });
  });
  egg = null; for (const x of h.ex) x.egg = null; hatch = null; fly = null;
  eggFly = { list, t: 0, done: () => { syncPenEggs(); SFX.coin(); ui.toast(list.length > 1 ? `${list.length} ${D.eggsWord(list.length)} в загоне — идёт таймер!` : 'Яйцо в загоне — идёт таймер!'); } };
  mode = 'eggFly'; save(); ui.update(); SFX.whoosh();
}
function updateEggFly(dt) {
  const f = eggFly; if (!f) return;
  f.t += dt / 0.9; let all = true;
  for (const x of f.list) {
    const u = Math.max(0, Math.min(1, f.t - x.d)); if (u < 1) all = false;
    if (x.gone) continue;
    x.o.position.lerpVectors(x.from, x.to, u); x.o.position.y += Math.sin(u * Math.PI) * (x.keep ? 3 : 5);
    x.o.scale.setScalar(x.s0 + (x.s1 - x.s0) * u); if (u < 1) x.o.rotation.y += dt * 6;
    if (u >= 1) { x.gone = true; if (!x.keep) scene.remove(x.o); burst(x.to.clone().setY(0.5), 10, ['#ffffff', '#fff36b'], 3); }
  }
  if (all) { eggFly = null; mode = 'idle'; if (f.done) f.done(); }
}
// яйца в загоне — на своих местах; над каждым таймер, у готовых — «Готово»
const penEggG = new THREE.Group(), penEggObjs = new Map(), hatchingIds = new Set(), readySeen = new Set();
let eggInit = false, eggNews = 0, eggNewsT = 0;
function syncPenEggs() {
  const P = W.plots[me.plot];
  if (penEggG.parent !== P.g) P.g.add(penEggG);
  penEggG.position.set(P.q.pen.x, 0.03, P.q.pen.z);
  const want = new Map(S.eggs.filter(e => !hatchingIds.has(e.id)).map(e => [e.id, e]));
  for (const [id, o] of penEggObjs) if (!want.has(id)) { penEggG.remove(o); penEggObjs.delete(id); }
  for (const [id, e] of want) {
    if (penEggObjs.has(id)) { penEggObjs.get(id).userData.e = e; continue; }
    const o = M.penEgg(e.b); o.scale.setScalar(PEN_EGG_S); o.position.set(e.ox, 0, e.oz); o.rotation.y = Math.random() * 6.28;
    M.eggFx(o, e.r, e.final && e.final.a >= 0 ? e.final.a : -1);
    o.userData.e = e; o.userData.ph = Math.random() * 6;
    penEggG.add(o); penEggObjs.set(id, o);
  }
}
const _tv = new THREE.Vector3();
function updatePenEggs(dt) {
  if (penEggG.parent !== W.plots[me.plot].g) syncPenEggs();
  const now = Date.now();
  // готовые яйца покачиваются; новое готовое — подсказка
  let fresh = 0;
  for (const e of S.eggs) if (eggReady(e, now) && !readySeen.has(e.id)) { readySeen.add(e.id); fresh++; }
  if (!eggInit) { eggInit = true; if (fresh) setTimeout(() => ui.toast(fresh > 1 ? `Яйца готовы: ${fresh}! Нажми «Готово»` : 'Яйцо готово! Нажми «Готово» над яйцом', null, '#7dffb0'), 2600); }
  else if (fresh) eggNews += fresh;
  if (eggNews && now - eggNewsT > 5000) { // готовые яйца — одна подсказка раз в 5 секунд, не много подряд
    ui.toast(eggNews > 1 ? `Яйца готовы: ${eggNews}! Нажми «Готово»` : 'Яйцо готово! Нажми «Готово»', null, '#7dffb0'); SFX.coin();
    eggNews = 0; eggNewsT = now;
  }
  const tags = [], show = !aucOn && !arOn && (mode === 'idle' || mode === 'charge') && !afk.on && !ui.resEl && !ui.accEl && !(ui.sheet && ui.sheet.classList.contains('full'));
  for (const [id, o] of penEggObjs) {
    const e = o.userData.e, rd = eggReady(e, now); o.userData.ph += dt;
    const ph = o.userData.ph;
    o.rotation.z = rd ? Math.sin(ph * 9) * 0.14 * Math.max(0, Math.sin(ph * 1.6)) : Math.sin(ph * 2) * 0.03;
    if (!show) continue;
    o.getWorldPosition(_tv); _tv.y += 1.05;
    if (camera.position.distanceToSquared(_tv) > 48 * 48) continue;
    _tv.project(camera); if (_tv.z > 1 || Math.abs(_tv.x) > 1.05 || Math.abs(_tv.y) > 1.05) continue;
    tags.push({ id, x: (_tv.x + 1) / 2 * innerWidth, y: (1 - _tv.y) / 2 * innerHeight, left: e.t0 + e.dur - now, r: e.r, z: _tv.z });
  }
  tags.sort((a, b) => a.z - b.z); // ближние — первыми (их надписи важнее)
  ui.penTags(tags);
}
function eggPos(e) { const o = penEggObjs.get(e.id), v = new THREE.Vector3(); if (o) o.getWorldPosition(v); else { const P = W.plots[me.plot]; v.set(P.q.pen.x + e.ox, 0, P.q.pen.z + e.oz); } v.y = 0; return v; }
const eggFields = e => ({ b: e.b, i: e.i, n: e.n, r: e.r, final: e.final, nums: e.nums, sz: e.sz });
function readyToHatch() {
  if (aucOn) { ui.toast('Яйца вылупляются у твоего загона. Выйди из аукциона — дверь на 1-м этаже'); return false; }
  if (arOn) { ui.toast('Яйца вылупляются у твоего загона. Выйди с арены — ворота «Выход»'); return false; }
  if (mode === 'charge' && !charge.lock) { mode = 'idle'; ui.meter(false); }
  if (mode !== 'idle') { ui.toast('Сначала закончи с этим яйцом'); return false; }
  if (afk.on) setAfk(false);
  if (me.onTM) leaveTM();
  me.walkTo = null; ui.close();
  return true;
}
// «Готово»: яйцо вылупляется прямо в загоне — 3 тычка, потом 5, как раньше
function hatchPenEgg(id) {
  const e = S.eggs.find(x => x.id === id); if (!e) return false;
  if (!eggReady(e)) { ui.toast('Ещё рано: осталось ' + D.fmtLeft(e.t0 + e.dur - Date.now())); return false; }
  if (!readyToHatch()) return false;
  const at = eggPos(e);
  hatchingIds.add(id); syncPenEggs();
  egg = M.makeEgg(e.b); egg.position.copy(at); egg.scale.setScalar(PEN_EGG_S); scene.add(egg);
  M.eggFx(egg, e.r, e.final.a >= 0 ? e.final.a : -1);
  const camDir = camera.position.clone().sub(at).setY(0); if (camDir.lengthSq() < 0.01) camDir.set(0, 0, 1); camDir.normalize();
  hatch = { at: at.clone(), center: at.clone(), ...eggFields(e), grow: 0, growing: false, taps: 0, k: 0, pet: null, rev: 0, revT: 0, bounce: 0, camDir, halves: null, t: 0, camK: 1, ex: [], eggIds: [id] };
  mode = 'land'; SFX.click(); burst(at.clone().setY(0.6), 16, ['#ffffff', '#7dffb0'], 3);
  setTimeout(() => { if (mode === 'land' && hatch) { mode = 'crack'; ui.hint('Тыкай по яйцу! 0/3'); } }, 550);
  return true;
}
// «Вылупить все готовые» (до 10 сразу): яйца выпрыгивают из загона перед героем и вылупляются вместе
function hatchAllReady() {
  const now = Date.now();
  const ready = S.eggs.filter(e => eggReady(e, now) && !hatchingIds.has(e.id)).sort((a, b) => b.n - a.n).slice(0, 10);
  if (!ready.length) return false;
  if (ready.length === 1) return hatchPenEgg(ready[0].id);
  if (!readyToHatch()) return false;
  const N = ready.length, F = pickFormation(N), list = [];
  ready.forEach((e, k) => {
    const from = eggPos(e); hatchingIds.add(e.id);
    const o = M.makeEgg(e.b); o.position.copy(from); o.scale.setScalar(PEN_EGG_S); M.eggFx(o, e.r, e.final.a >= 0 ? e.final.a : -1); scene.add(o);
    list.push({ o, e, keep: true, d: k * 0.06, from, to: F.at[k].clone().setY(0), s0: PEN_EGG_S, s1: 1.25 });
  });
  syncPenEggs();
  eggFly = { list, t: 0, done: () => {
    const [m, ...rest] = list; egg = m.o;
    hatch = { at: m.to.clone(), center: F.land.clone(), ...eggFields(m.e), grow: 0, growing: false, taps: 0, k: 0, pet: null, rev: 0, revT: 0, bounce: 0, camDir: F.cd.clone(), halves: null, t: 0, camK: N <= 3 ? 1.5 : 2.2, eggIds: list.map(x => x.e.id),
      ex: rest.map(x => ({ egg: x.o, at: x.to.clone(), ...eggFields(x.e), pet: null, halves: null, topV: null, grow: 0, growing: false, gNow: 1 })) };
    mode = 'land';
    setTimeout(() => { if (mode === 'land' && hatch) { mode = 'crack'; ui.hint('Тыкай по яйцам! 0/3'); } }, 450);
  } };
  mode = 'eggFly'; SFX.whoosh();
  return true;
}
// вылупились — яйца больше нет в загоне
function dropEggs(ids) {
  if (!ids || !ids.length) return;
  S.eggs = S.eggs.filter(e => !ids.includes(e.id)); ids.forEach(i => hatchingIds.delete(i));
  syncPenEggs(); save(); ui.update();
}
// что выпало из одного яйца: питомец, его число, размер, аура и числа для 5 тычков
function rollHatch(b, luck, main) {
  const i = D.rollPet(Math.random, luck); let n = D.rollNumber(b, Math.random, luck);
  const sz = (main && +Q.get('size')) || D.rollSize();
  const force = main && { admin: 777777, diamond: 64000, gold: 25000, emerald: 4200 }[Q.get('force')]; if (force) n = force;
  const r = D.rarityOf(n);
  const final = r === 4 ? { b, i: -1, r: 4, s: sz } : { b, i, r, s: sz };
  // число больше 1000 — у питомца аура (одна из 10 000)
  if (n > 1000) { const fa = main && Q.has('aura') ? Math.max(0, Math.min(D.AURAS.length - 1, +Q.get('aura') | 0)) : -1; if (fa >= 0) final.a = fa; else if (Math.random() < D.AURA_CHANCE) final.a = D.rollAura(); }
  const nums = [0];
  for (let k = 1; k < 5; k++) nums.push(Math.max(nums[k - 1] + 1, Math.round(n * Math.pow(k / 5, 2.3) * (0.8 + Math.random() * 0.3))));
  nums.push(n);
  for (let k = 4; k >= 1; k--) if (nums[k] >= nums[k + 1]) nums[k] = Math.max(1, nums[k + 1] - 1);
  const dur = Math.round(D.hatchTime(b, i, r, final.a >= 0, luck) * 1000 * EGG_K);
  return { b, i, n, r, final, nums, sz, dur };
}
function hatchTap() {
  const h = hatch; if (!h) return;
  SFX.unlock();
  if (mode === 'crack') {
    h.taps++; h.bounce = 1;
    if (h.taps < 3) {
      M.crackEgg(egg, h.taps); SFX.crack(h.taps);
      for (const x of h.ex) if (x.egg.userData.mat !== egg.userData.mat) M.crackEgg(x.egg, h.taps);
      burst(egg.position.clone().add(new THREE.Vector3(0, 0.6, 0)), 14, [D.BIOMES[h.b].egg[0], '#ffffff'], 3, fxConf);
      for (const x of h.ex) burst(x.at.clone().add(new THREE.Vector3(0, 0.6, 0)), 6, [D.BIOMES[h.b].egg[0], '#ffffff'], 3, fxConf);
      ui.hint(`Тыкай по яйцу! ${h.taps}/3`);
    } else openEgg();
  } else if (mode === 'reveal') {
    if (h.k >= 5) return;
    h.k++; h.bounce = 1; SFX.tick(h.k);
    const n = h.nums[h.k], r = D.rarityOf(n);
    const s = toScreen(h.at.clone().add(new THREE.Vector3(0, h.pet.userData.h * 1.6 + 0.5, 0)));
    ui.num(D.fmt(n), D.RARITY[r].color, s.x, s.y - 20 - h.k * 6);
    burst(h.at.clone().add(new THREE.Vector3(0, 0.6, 0)), 10 + h.k * 4, [D.RARITY[r].color, '#ffffff'], 3);
    if (h.k < 5) ui.hint(`Тыкни по питомцу! ${h.k}/5`);
    else finishReveal();
    if (h.k < 5 && h.ex.length) ui.hint(`Тыкни по питомцам! ${h.k}/5`);
  }
}
function openEgg() {
  const h = hatch; SFX.open();
  M.eggFxOff(egg); for (const x of h.ex) M.eggFxOff(x.egg);
  h.halves = M.splitEgg(egg);
  h.topV = new THREE.Vector3(h.camDir.z * 1.5, 5, -h.camDir.x * 1.5);
  const sil = { b: h.b, i: h.i < 0 ? 0 : h.i, r: h.r === 4 ? 0 : h.r };
  h.pet = M.makePet(sil, true); M.setReveal(h.pet, 0);
  h.pet.position.copy(h.at); h.pet.position.y = h.pet.userData.hover; h.pet.scale.setScalar(0.01);
  h.pet.rotation.y = Math.atan2(h.camDir.x, h.camDir.z);
  scene.add(h.pet);
  burst(h.at.clone().add(new THREE.Vector3(0, 0.6, 0)), 40, ['#ffffff', '#fff36b'], 5);
  for (const x of h.ex) {
    x.halves = M.splitEgg(x.egg);
    x.topV = new THREE.Vector3(h.camDir.z * 1.5 + (Math.random() - 0.5) * 2, 5 + Math.random() * 1.5, -h.camDir.x * 1.5 + (Math.random() - 0.5) * 2);
    x.pet = M.makePet({ b: x.b, i: x.i < 0 ? 0 : x.i, r: x.r === 4 ? 0 : x.r }, true); M.setReveal(x.pet, 0);
    x.pet.position.copy(x.at); x.pet.position.y = x.pet.userData.hover; x.pet.scale.setScalar(0.01);
    x.pet.rotation.y = Math.atan2(h.camDir.x, h.camDir.z);
    scene.add(x.pet);
    burst(x.at.clone().add(new THREE.Vector3(0, 0.6, 0)), 14, ['#ffffff', '#fff36b'], 4);
  }
  mode = 'reveal'; h.k = 0; h.t = 0;
  ui.hint(h.ex.length ? 'Тыкни по питомцам 5 раз!' : 'Тыкни по питомцу 5 раз!');
}
function finishReveal() {
  const h = hatch, r = h.r;
  ui.hint(null);
  h.rev = 1;
  if (r === 4) {
    ui.flash(); scene.remove(h.pet); if (h.halves) h.halves.bottom.visible = false;
    h.pet = M.makePet(h.final, true); h.pet.position.copy(h.at); h.pet.position.y = h.pet.userData.hover; h.pet.rotation.y = Math.atan2(h.camDir.x, h.camDir.z); scene.add(h.pet);
    ui.banner('АДМИН ПЭТ!!!', '#ff4dff', true);
    for (let k = 0; k < 4; k++) setTimeout(() => burst(h.at.clone().add(new THREE.Vector3(0, 1, 0)), 60, M.RB, 9, k % 2 ? fxConf : fxSpark), k * 250);
  } else if (r > 0) {
    const g = D.SPECIES[D.BIOMES[h.b].list[h.i]].g;
    ui.banner(D.RARITY[r].name[g].toUpperCase() + '!', D.RARITY[r].color);
    burst(h.at.clone().add(new THREE.Vector3(0, 1, 0)), 40 + r * 25, [D.RARITY[r].color, '#ffffff', '#fff36b'], 6 + r, fxConf);
  } else {
    burst(h.at.clone().add(new THREE.Vector3(0, 1, 0)), 30, ['#ffffff', '#fff36b', '#2ecc71'], 5, fxConf);
  }
  SFX.rare(r);
  // остальные яйца (бросок 3 или 10 яиц): админ-пэты меняют вид, редкие — салют
  for (const x of h.ex) {
    if (x.r === 4) { scene.remove(x.pet); if (x.halves) x.halves.bottom.visible = false; x.pet = M.makePet(x.final, true); x.pet.position.copy(x.at); x.pet.position.y = x.pet.userData.hover; x.pet.rotation.y = Math.atan2(h.camDir.x, h.camDir.z); scene.add(x.pet); }
    if (x.r > 0) burst(x.at.clone().add(new THREE.Vector3(0, 1, 0)), 14 + x.r * 8, [D.RARITY[x.r].color, '#ffffff'], 4 + x.r, fxConf);
  }
  // после 5 тычков питомец вырастает до своего размера
  setTimeout(() => {
    if (!hatch || hatch !== h) return;
    h.growing = true; for (const x of h.ex) x.growing = true;
    const zi = D.sizeIdx(h.sz);
    ui.toast(`${D.sizeName(h.final)}! ${D.fmtSize(h.sz)}`, 'big', D.SIZES[zi].color);
    if (zi >= 3) SFX.rare(Math.min(4, zi - 2)); else SFX.tick(1);
  }, r === 4 ? 900 : 500);
  if (h.final.a >= 0) setTimeout(() => {
    if (!hatch || hatch !== h || !h.pet) return;
    const A = D.AURAS[h.final.a];
    if (!S.af || typeof S.af !== 'object') S.af = {};
    const isNew = !S.af[h.final.a]; S.af[h.final.a] = 1; save();
    if (isNew) setTimeout(() => ui.toast('Новая аура в коллекции!'), 1400);
    M.addAura(h.pet, h.final.a);
    ui.toast(`${A.name}! +${D.fmt(A.bonus)} в секунду`, 'big', A.c[0] === '#ffffff' ? '#fff8dc' : A.c[0]);
    burst(h.at.clone().add(new THREE.Vector3(0, 1, 0)), 40, A.c, 6, fxSpark);
    SFX.rare(Math.min(4, h.final.a));
  }, r === 4 ? 1500 : 1100);
  h.ex.forEach((x, j) => {
    if (!(x.final.a >= 0)) return;
    setTimeout(() => {
      if (!hatch || hatch !== h || !x.pet) return;
      const A = D.AURAS[x.final.a];
      if (!S.af || typeof S.af !== 'object') S.af = {};
      S.af[x.final.a] = 1; save();
      M.addAura(x.pet, x.final.a);
      ui.toast(`${A.name}! +${D.fmt(A.bonus)} в секунду`, null, A.c[0] === '#ffffff' ? '#fff8dc' : A.c[0]);
      burst(x.at.clone().add(new THREE.Vector3(0, 1, 0)), 24, A.c, 5, fxSpark);
    }, (r === 4 ? 1500 : 1100) + 300 * (j + 1));
  });
  let fresh = 0;
  for (const x of [h, ...h.ex]) {
    const key = D.petKey(x.final), was = S.found[key] || 0;
    S.found[key] = Math.max(was, x.final.r + 1); S.hatched++;
    if (!was) fresh++;
    if (x.r >= 2) net.send({ t: 'H', b: x.final.b, i: x.final.i, r: x.r });
  }
  if (fresh) setTimeout(() => ui.toast(fresh > 1 ? `Новых питомцев в коллекции: ${fresh}` : 'Новый питомец в коллекции!'), 900);
  save();
  setTimeout(() => {
    if (mode !== 'reveal') return;
    mode = 'result';
    if (h.ex.length) { ui.resultMulti([h, ...h.ex].map(x => ({ p: x.final, n: x.n })), { b: h.ex.every(x => x.b === h.b) ? h.b : -1, free: D.penCap(S.pen) - S.pets.length }, endMulti); return; }
    const full = S.pets.length >= D.penCap(S.pen);
    let weak = -1; if (full) { weak = 0; S.pets.forEach((p, j) => { if (D.petIncome(p) < D.petIncome(S.pets[weak])) weak = j; }); }
    ui.result(h.final, { n: h.n, luck: totalLuck(), full, weak: weak >= 0 ? S.pets[weak] : null, invFull: false, invSlotsFull: S.inv.length >= INV_SLOTS }, choice => endHatch(choice, weak));
  }, r === 4 ? 2300 : 1600);
}
function endHatch(choice, weak) {
  const h = hatch;
  dropEggs(h.eggIds);
  if (choice === 'keep' || choice === 'replace') {
    // заменить: слабый питомец из загона уходит в инвентарь (а если там нет места — в рюкзак)
    if (choice === 'replace' && weak >= 0) {
      const old = S.pets.splice(weak, 1)[0], w = addToInventory(old);
      farmChanged();
      ui.toast(D.petName(old) + (w === 'inv' ? ' — теперь в инвентаре' : ' — теперь в рюкзаке (инвентарь полный)'));
    }
    if (S.pets.length >= D.penCap(S.pen)) choice = 'release';
  }
  mode = 'toPen';
  if (choice === 'inv') {
    { const w = addToInventory(h.final); save(); burst(h.pet.position.clone().add(new THREE.Vector3(0, 0.6, 0)), 30, ['#ffd23f', '#ffffff'], 4); scene.remove(h.pet); cleanupHatch(); mode = 'idle'; ui.toast(w === 'inv' ? 'Питомец в инвентаре' : 'Инвентарь полный — питомец в рюкзаке'); SFX.coin(); ui.update(); return; }
    choice = 'release';
  }
  if (choice === 'release') {
    burst(h.pet.position.clone().add(new THREE.Vector3(0, 0.6, 0)), 30, ['#ffffff', '#bfe8ff'], 4);
    scene.remove(h.pet); cleanupHatch(); mode = 'idle'; ui.toast('Питомец убежал гулять'); return;
  }
  const P = W.plots[me.plot];
  h.from = h.pet.position.clone(); h.to = new THREE.Vector3(P.q.pen.x + (Math.random() - 0.5) * P.half, h.pet.userData.hover, P.q.pen.z + (Math.random() - 0.5) * P.half);
  h.ft = 0;
  S.pets.push(h.final); save();
}
// бросок 3 или 10 яиц: «Лучших — в загон» (слабые из загона уходят в инвентарь) или «Все — в инвентарь»
function endMulti(choice) {
  const h = hatch; if (!h) return;
  dropEggs(h.eggIds);
  const P = W.plots[me.plot], fresh = new Set(), flyers = [], cnt = { pen: 0, inv: 0, bag: 0, out: 0 };
  const all = [h, ...h.ex].sort((x, y) => D.petIncome(y.final) - D.petIncome(x.final));
  for (const x of all) {
    let pen = false;
    if (choice === 'best') {
      if (S.pets.length < D.penCap(S.pen)) pen = true;
      else {
        let weak = -1;
        S.pets.forEach((p, j) => { if (!fresh.has(p) && (weak < 0 || D.petIncome(p) < D.petIncome(S.pets[weak]))) weak = j; });
        if (weak >= 0 && D.petIncome(x.final) > D.petIncome(S.pets[weak])) { addToInventory(S.pets.splice(weak, 1)[0]); cnt.out++; pen = true; }
      }
    }
    if (pen) {
      S.pets.push(x.final); fresh.add(x.final); cnt.pen++;
      flyers.push({ pet: x.pet, sz: x.sz, d: flyers.length * 0.08, from: x.pet.position.clone(), to: new THREE.Vector3(P.q.pen.x + (Math.random() - 0.5) * P.half, x.pet.userData.hover, P.q.pen.z + (Math.random() - 0.5) * P.half) });
    } else {
      cnt[addToInventory(x.final)]++;
      burst(x.pet.position.clone().add(new THREE.Vector3(0, 0.6, 0)), 14, ['#ffd23f', '#ffffff'], 3); scene.remove(x.pet);
    }
  }
  if (cnt.out) syncPets(me.plot, S.pets.filter(p => !fresh.has(p))); // слабые сразу уходят из загона
  save(); ui.update(); SFX.coin();
  const parts = []; if (cnt.pen) parts.push(`в загон: ${cnt.pen}`); if (cnt.inv) parts.push(`в инвентарь: ${cnt.inv}`); if (cnt.bag) parts.push(`в рюкзак: ${cnt.bag}`);
  ui.toast(parts.join(' · '));
  if (cnt.out) ui.toast(`Слабые питомцы из загона ушли в инвентарь: ${cnt.out}`);
  if (flyers.length) { h.flyers = flyers; h.ft = 0; mode = 'toPen'; }
  else { cleanupHatch(); mode = 'idle'; }
}
function cleanupHatch() {
  if (fly && fly.snd) SFX.flyEnd(fly.snd);
  if (egg) { scene.remove(egg); egg = null; }
  if (fly && fly.ex) for (const x of fly.ex) scene.remove(x.e);
  if (hatch && hatch.ex) for (const x of hatch.ex) { if (x.egg) scene.remove(x.egg); if (x.pet) scene.remove(x.pet); }
  if (hatch && hatch.flyers) for (const f of hatch.flyers) scene.remove(f.pet);
  hatch = null; fly = null;
}
function updateHatch(dt) {
  const h = hatch; if (!h) return;
  h.t += dt;
  if (egg && (mode === 'land' || mode === 'crack' || mode === 'eggs')) {
    h.bounce = Math.max(0, h.bounce - dt * 4);
    const s = 1.25 * (mode === 'land' ? Math.min(1, 0.6 + h.t * 1.5) : 1);
    egg.scale.set(s * (1 + h.bounce * 0.12), s * (1 - h.bounce * 0.1), s * (1 + h.bounce * 0.12));
    egg.rotation.z = Math.sin(h.t * 30) * 0.12 * h.bounce;
    for (const x of h.ex) { x.egg.scale.copy(egg.scale); x.egg.rotation.z = egg.rotation.z; }
  }
  for (const x of h.ex) if (x.halves) {
    const top = x.halves.top; x.topV.y -= 14 * dt; top.position.addScaledVector(x.topV, dt); top.rotation.x += dt * 5;
    if (top.position.y < -2) top.visible = false;
    const bt = x.halves.bottom; if (h.t > 0.9) { const k = Math.max(0, 1 - (h.t - 0.9) * 2); bt.scale.setScalar(k); if (k <= 0) bt.visible = false; }
  }
  if (h.halves) {
    const top = h.halves.top; h.topV.y -= 14 * dt; top.position.addScaledVector(h.topV, dt); top.rotation.x += dt * 5;
    if (top.position.y < -2) top.visible = false;
    const bt = h.halves.bottom; if (h.t > 0.9) { const k = Math.max(0, 1 - (h.t - 0.9) * 2); bt.scale.setScalar(k); if (k <= 0) bt.visible = false; }
  }
  if (h.pet && (mode === 'reveal' || mode === 'result')) {
    const target = h.k / 5;
    h.revT += (target - h.revT) * Math.min(1, dt * 5);
    M.setReveal(h.pet, Math.min(1, h.revT));
    h.bounce = Math.max(0, h.bounce - dt * 4);
    const pop = Math.min(1, h.t * 3);
    if (h.growing) h.grow = Math.min(1, h.grow + dt * 1.6);
    const g = 1 + (h.sz - 1) * (1 - Math.pow(1 - h.grow, 3));
    h.gNow = g;
    const s = pop * 1.45 * g * (1 + h.bounce * 0.15);
    h.pet.scale.set(s, s * (1 - h.bounce * 0.08), s);
    h.pet.position.y = h.pet.userData.hover * g + Math.sin(h.t * 3) * 0.05;
    for (const x of h.ex) {
      if (!x.pet) continue;
      M.setReveal(x.pet, Math.min(1, h.revT));
      if (x.growing) x.grow = Math.min(1, x.grow + dt * 1.6);
      const gx = 1 + (x.sz - 1) * (1 - Math.pow(1 - x.grow, 3)); x.gNow = gx;
      const sx = pop * 1.45 * gx * (1 + h.bounce * 0.15);
      x.pet.scale.set(sx, sx * (1 - h.bounce * 0.08), sx);
      x.pet.position.y = x.pet.userData.hover * gx + Math.sin(h.t * 3 + x.at.x) * 0.05;
    }
  }
  if (mode === 'toPen' && h.flyers) { // 3 или 10 питомцев летят в загон по очереди
    h.ft += dt / 1.1; let all = true;
    for (const f of h.flyers) {
      const u = Math.max(0, Math.min(1, h.ft - f.d)); if (u < 1) all = false;
      if (!f.pet.parent) continue;
      f.pet.position.lerpVectors(f.from, f.to, u); f.pet.position.y += Math.sin(u * Math.PI) * 6;
      f.pet.scale.setScalar(f.sz * (1.45 - 0.45 * u)); f.pet.rotation.y += dt * 8;
      if (u >= 1) { scene.remove(f.pet); burst(f.to, 12, ['#ffffff', '#fff36b'], 3); }
    }
    if (all) { cleanupHatch(); syncPets(me.plot, S.pets); mode = 'idle'; sendState(); SFX.coin(); }
    return;
  }
  if (mode === 'toPen') {
    h.ft += dt / 1.1; const u = Math.min(1, h.ft);
    h.pet.position.lerpVectors(h.from, h.to, u); h.pet.position.y += Math.sin(u * Math.PI) * 6;
    h.pet.scale.setScalar(h.sz * (1.45 - 0.45 * u)); h.pet.rotation.y += dt * 8;
    if (u >= 1) { scene.remove(h.pet); cleanupHatch(); syncPets(me.plot, S.pets); burst(h.to, 20, ['#ffffff', '#fff36b'], 3); mode = 'idle'; sendState(); SFX.coin(); }
  }
}

// ---------- частицы-взрывы ----------
function burst(pos, n, colors, sp = 4, sys = fxSpark) {
  for (let k = 0; k < n; k++) {
    const c = colors[k % colors.length];
    _v.set((Math.random() - 0.5), Math.random() * 0.9 + 0.3, (Math.random() - 0.5)).normalize().multiplyScalar(sp * (0.4 + Math.random() * 0.8));
    sys.emit(pos, _v, _c.set(c), 0.35 + Math.random() * 0.35, 0.7 + Math.random() * 0.6, sys === fxConf ? 6 : 2);
  }
}

// ---------- столкновения ----------
function collide(p, r = 0.45) {
  if (aucOn && house) { house.collide(p, r); return; }
  if (arOn && arena) { arena.collide(p, r); return; }
  // загон — четыре стенки, в стенке к табличке есть вход (через него можно зайти к питомцам)
  const box = (x, z, hx, hz) => { const dx = p.x - x, dz = p.z - z, ox = hx + r - Math.abs(dx), oz = hz + r - Math.abs(dz); if (ox > 0 && oz > 0) { if (ox < oz) p.x += Math.sign(dx || 1) * ox; else p.z += Math.sign(dz || 1) * oz; } };
  for (const P of W.plots) {
    const cx = P.q.pen.x, cz = P.q.pen.z, h = P.half, t = 0.18, g2 = M.GATE_W / 2, gz = cz + P.q.side * h;
    box(cx - h, cz, t, h + t); box(cx + h, cz, t, h + t); box(cx, cz - P.q.side * h, h + t, t);
    box(cx - (h + g2) / 2, gz, (h - g2) / 2, t); box(cx + (h + g2) / 2, gz, (h - g2) / 2, t);
  }
  // таблицы рекордов повёрнуты — толкаем в их собственных координатах
  for (const bd of BOARDS) {
    const c = Math.cos(bd.rot), s = Math.sin(bd.rot), dx = p.x - bd.x, dz = p.z - bd.z;
    let lx = dx * c - dz * s, lz = dx * s + dz * c;
    const ox = bd.w / 2 + r - Math.abs(lx), oz = bd.d / 2 + r - Math.abs(lz);
    if (ox > 0 && oz > 0) {
      if (ox < oz) lx += Math.sign(lx || 1) * ox; else lz += Math.sign(lz || 1) * oz;
      p.x = bd.x + lx * c + lz * s; p.z = bd.z - lx * s + lz * c;
    }
  }
  if (EV && EV.wheelHere()) box(EV.wheelPos.x, EV.wheelPos.z, 2.1, 2.1);
  for (const st of STALLS) { const dx = p.x - st.x, dz = p.z - (st.z - 0.2), ox = st.w / 2 + r - Math.abs(dx), oz = st.d / 2 + r - Math.abs(dz); if (ox > 0 && oz > 0) { if (ox < oz) p.x += Math.sign(dx || 1) * ox; else p.z += Math.sign(dz || 1) * oz; } }
  const m = 2.3;
  p.x = Math.max(-ZONE.x + m, Math.min(ZONE.x - m, p.x)); p.z = Math.max(-ZONE.z + m, Math.min(ZONE.z - m, p.z));
}

// ---------- управление ----------
const keys = {};
addEventListener('keydown', e => {
  if (e.target && e.target.tagName === 'INPUT') return;
  keys[e.code] = true;
  if ((e.code === 'KeyJ' || e.code === 'ShiftLeft') && !e.repeat) jump();
  if (e.code === 'Space' && !e.repeat) { if (mode === 'crack' || mode === 'reveal') hatchTap(); else if (mode === 'charge') releaseCharge(); else startCharge(); e.preventDefault(); }
});
addEventListener('keyup', e => { keys[e.code] = false; });
const joy = { id: null, ox: 0, oy: 0, x: 0, y: 0 };
const drag = { id: null, x: 0, y: 0 };
const taps = new Map();
const isTouch = matchMedia('(pointer: coarse)').matches;
if (isTouch) document.body.classList.add('touch');
const cvs = renderer.domElement;
// ---------- телефон: играем горизонтально ----------
// Android Chrome умеет повернуть экран сам, но только во весь экран и только после нажатия.
async function goLandscape() {
  if (!isTouch) return;
  try {
    const el = document.documentElement;
    if (!document.fullscreenElement && el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' });
    if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape');
  } catch (e) { /* айфон и некоторые браузеры не дают — тогда просим повернуть руками */ }
}
// первое касание экрана — сразу во весь экран и горизонтально
document.addEventListener('pointerdown', () => { if (!document.fullscreenElement) goLandscape(); }, { capture: true });
cvs.addEventListener('pointerdown', e => {
  SFX.unlock();
  // шкала броска открыта — любое нажатие по экрану останавливает стрелочку и бросает
  if (mode === 'charge') { releaseCharge(); return; }
  taps.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now() });
  if (e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.42 && joy.id === null && (mode === 'idle' || mode === 'charge')) {
    joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; joy.x = joy.y = 0; ui.joy(true, joy.ox, joy.oy, 0, 0);
  } else if (drag.id === null) { drag.id = e.pointerId; drag.x = e.clientX; drag.y = e.clientY; }
  cvs.setPointerCapture(e.pointerId);
});
cvs.addEventListener('pointermove', e => {
  if (e.pointerId === joy.id) {
    let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy; const d = Math.hypot(dx, dy), R = 55;
    if (d > R) { dx *= R / d; dy *= R / d; }
    joy.x = dx / R; joy.y = dy / R; ui.joy(true, joy.ox, joy.oy, dx, dy);
  } else if (e.pointerId === drag.id) {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
    cam.yaw -= dx * 0.0065; cam.pitch = Math.max(0.12, Math.min(1.25, cam.pitch + dy * 0.004));
  }
});
const endPtr = e => {
  if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; ui.joy(false); }
  if (e.pointerId === drag.id) drag.id = null;
  const t = taps.get(e.pointerId); taps.delete(e.pointerId);
  if (t && e.type === 'pointerup' && performance.now() - t.t < 350 && Math.hypot(e.clientX - t.x, e.clientY - t.y) < 14) onTap(e.clientX, e.clientY);
};
cvs.addEventListener('pointerup', endPtr); cvs.addEventListener('pointercancel', endPtr);
cvs.addEventListener('wheel', e => { cam.dist = Math.max(3.5, Math.min(22, cam.dist * (1 + Math.sign(e.deltaY) * 0.1))); e.preventDefault(); }, { passive: false });
const ray = new THREE.Raycaster();
function onTap(x, y) {
  if (mode === 'crack' || mode === 'reveal') { hatchTap(); return; }
  if (mode !== 'idle') return;
  ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1), camera);
  if (arOn) return;
  if (aucOn && house) { const h = house.pick(ray); if (h) { if (h.k === 'ped') { SFX.click(); ui.openAuction({ p: h.p }); } else goToStall(h.k); } return; }
  for (const st of STALLS) if (ray.intersectObject(W.stalls[st.key], true).length) { goToStall(st.key); return; }
  if (EV && EV.wheelHere() && ray.intersectObject(EV.wheelObj(), true).length) { goToStall('wheel'); return; }
  for (const bd of BOARDS) if (ray.intersectObject(W.boards[bd.kind], true).length) { SFX.click(); ui.openRecords(bd.kind); return; }
  const he = ray.intersectObject(penEggG, true)[0];
  if (he) { let o = he.object; while (o && !(o.userData && o.userData.e)) o = o.parent; if (o) { const e = o.userData.e; if (eggReady(e)) hatchPenEgg(e.id); else ui.toast('Яйцо ещё не готово: осталось ' + D.fmtLeft(e.t0 + e.dur - Date.now())); } }
}
const DOORS = Object.fromEntries(STALLS.map(st => [st.key, new THREE.Vector3(st.x, 0, st.z + st.d / 2 + 1.4)]));
// подойти к ларьку и зайти: 'trail' — следы, 'sell' — продажа питомцев
function goToStall(key = 'trail') {
  if (me.onTM) leaveTM();
  if (key === 'arexit') { if (!arOn || !arena) return; const spot = arena.spot('exit'); const go = () => { me.walkTo = null; SFX.click(); leaveArena(); }; if (me.pos.distanceTo(spot) < 2) { go(); return; } me.walkTo = spot; me.walkCb = go; return; }
  if (key === 'auc' || key === 'lift' || key === 'exit') { // в доме аукциона: стойка, лифт, выход
    if (!aucOn || !house) return;
    const spot = house.spot(key === 'auc' ? 'desk' : key);
    const go = () => { me.walkTo = null; SFX.click(); if (key === 'auc') { me.ry = Math.PI; ui.openAuction(); } else if (key === 'lift') { me.ry = -Math.PI / 2; ui.openLift(); } else leaveAuc(); };
    if (me.pos.distanceTo(spot) < 2) { go(); return; }
    me.walkTo = spot; me.walkCb = go; return;
  }
  if (key === 'wheel') { // к колесу фортуны: подходим с ближней стороны
    if (!EV || !EV.wheelHere()) return;
    const side = me.pos.z >= EV.wheelPos.z ? 1 : -1, spot = new THREE.Vector3(EV.wheelPos.x, 0, EV.wheelPos.z + side * 3.4);
    if (me.pos.distanceTo(spot) < 2.5) { openWheel(); return; }
    me.walkTo = spot; me.walkCb = openWheel; return;
  }
  const door = DOORS[key];
  if (me.pos.distanceTo(door) < 2) { enterStall(key); return; }
  me.walkTo = door.clone(); me.walkCb = () => enterStall(key);
}
function enterStall(key) { me.walkTo = null; me.ry = Math.PI; SFX.click(); if (key === 'sell') ui.openSell(); else if (key === 'fuse') ui.openFuse(); else if (key === 'gift') ui.openGifts(); else ui.openShop(); }
function nearStall() {
  if (aucOn) return house ? house.near(me.pos) : null;
  if (arOn) return arena && !me.seated ? arena.near(me.pos) : null;
  for (const st of STALLS) if (me.pos.distanceTo(DOORS[st.key]) < 4.5) return st.key;
  if (EV && EV.wheelHere() && Math.hypot(me.pos.x - EV.wheelPos.x, me.pos.z - EV.wheelPos.z) < 6) return 'wheel';
  return null;
}
// ---------- колесо фортуны (во время вайпа, бесплатно, раз в 5 минут) ----------
function openWheel() { me.walkTo = null; SFX.click(); ui.openWheel(); }
function wheelWait() { return Math.max(0, (S.wheelT || 0) + WHEEL_CD - Date.now()); }
function spinWheel() {
  if (!EV || !EV.active || !EV.wheelHere()) return { err: 'Колесо фортуны бывает только во время вайпа' };
  const w = wheelWait(); if (w > 0) return { wait: w };
  const idx = rollPrize(), P = PRIZES[idx], dur = 5.2;
  S.wheelT = Date.now();
  if (P.t === 'coins') giveGift({ t: 'coins', v: P.v }); else if (P.t === 'admin') giveGift({ t: 'admin' }); else giveGift({ t: 'pet', p: { ...P.p } });
  save();
  const r = EV.spinTo(idx, dur);
  if (idx <= 1) setTimeout(() => net.send({ t: 'H', b: P.t === 'admin' ? 24 : P.p.b, i: P.t === 'admin' ? -1 : P.p.i, r: P.t === 'admin' ? 4 : 2 }), dur * 1000);
  return { idx, prize: P, dur, ...r };
}
function readInput() {
  let x = 0, y = 0;
  if (keys.KeyA || keys.ArrowLeft) x -= 1; if (keys.KeyD || keys.ArrowRight) x += 1;
  if (keys.KeyW || keys.ArrowUp) y -= 1; if (keys.KeyS || keys.ArrowDown) y += 1;
  x += joy.x; y += joy.y;
  const v = new THREE.Vector3();
  if (x || y) {
    const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
    v.set(rx * x + fx * -y, 0, rz * x + fz * -y);
    if (v.length() > 1) v.normalize();
  }
  return v;
}

// ---------- камера ----------
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
let camInit = false;
function updateCamera(dt) {
  let tp, tl, k = 1 - Math.exp(-dt * 7);
  if ((mode === 'fly') && egg) {
    tl = egg.position.clone().add(new THREE.Vector3(0, 0.4, 0));
    tp = tl.clone().add(new THREE.Vector3(Math.sin(cam.yaw) * 8, -2.6, Math.cos(cam.yaw) * 8)); if (tp.y < 1.2) tp.y = 1.2;
    k = fly.t < 0.25 ? Math.max(k, fly.t * 4) : 1;
  } else if (hatch && (mode === 'land' || mode === 'crack' || mode === 'reveal' || mode === 'result' || mode === 'eggs')) {
    // 3 или 10 яиц: камера дальше и выше, смотрит в середину рядов
    const ck = hatch.camK || 1, base = hatch.center || hatch.at;
    let zg = Math.max(1, hatch.gNow || 1); if (hatch.ex) for (const x of hatch.ex) zg = Math.max(zg, Math.min(2.2, x.gNow || 1));
    tl = base.clone().add(new THREE.Vector3(0, (mode === 'result' ? 0.25 : 0.85) * zg, 0));
    tp = base.clone().addScaledVector(hatch.camDir, 4.4 * (0.35 + 0.65 * zg) * ck).add(new THREE.Vector3(0, 2.0 * (0.4 + 0.6 * zg) * (1 + (ck - 1) * 0.9), 0));
    if (innerHeight > innerWidth) tp.addScaledVector(hatch.camDir, 1.6 * ck);
    // телефон боком: карточка справа, поэтому питомца показываем левее
    if (((mode === 'result' && ck > 1) || mode === 'eggs') && ui.resEl) { // 3 или 10 питомцев: карточка справа на любом экране — ряды в середине свободной части
      const f = tl.clone().sub(tp).setY(0).normalize(), right = new THREE.Vector3(-f.z, 0, f.x);
      const sh = 0.85 * (ui.resEl.offsetWidth + 12) / innerWidth * Math.tan(camera.fov * Math.PI / 360) * camera.aspect * tp.distanceTo(tl);
      tp.addScaledVector(right, sh); tl.addScaledVector(right, sh);
    } else if (mode === 'result' && innerHeight < 560 && innerWidth > innerHeight) {
      const f = tl.clone().sub(tp).setY(0).normalize(), right = new THREE.Vector3(-f.z, 0, f.x);
      tp.addScaledVector(right, 1.4 * zg); tl.addScaledVector(right, 1.4 * zg);
    }
    k = 1 - Math.exp(-dt * 4);
  } else if (arOn && arena && ((fight && ar && (ar.phase === 'fight' || ar.phase === 'wait')) || me.seated)) {
    // на лавочке и в бою: вид сверху на всю арену со своей стороны
    const mine = myArEntry(), sz = mine && mine.tm === 1 ? 1 : -1;
    tl = arena.center.clone().add(new THREE.Vector3(0, 0.3, sz * 1.5));
    tp = arena.center.clone().add(new THREE.Vector3(0, innerHeight > innerWidth ? 17 : 11.5, sz * (innerHeight > innerWidth ? 19 : 16.5)));
    k = 1 - Math.exp(-dt * 3);
  } else {
    tl = me.pos.clone().add(new THREE.Vector3(0, 1.3 + (me.gy || 0), 0));
    const d = cam.dist * (innerHeight > innerWidth ? 1.25 : 1);
    tp = tl.clone().add(new THREE.Vector3(Math.sin(cam.yaw) * Math.cos(cam.pitch) * d, Math.sin(cam.pitch) * d, Math.cos(cam.yaw) * Math.cos(cam.pitch) * d));
    if (aucOn && house) house.clampCam(tp, tl); // в доме камера не уходит за стены
    if (arOn && arena) arena.clampCam(tp, tl);
  }
  if (!camInit) { camPos.copy(tp); camLook.copy(tl); camInit = true; }
  camPos.lerp(tp, k); camLook.lerp(tl, k);
  camera.position.copy(camPos); camera.lookAt(camLook);
  if (EV && EV.shake > 0.01) { const k = Math.min(0.6, EV.shake); camera.position.x += (Math.random() - 0.5) * k; camera.position.y += (Math.random() - 0.5) * k; }
}
function toScreen(v) { const p = v.clone().project(camera); return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight }; }

// ---------- серверы ----------
let netTimer = 0, stTimer = 0, hbTimer = 0, plotTimer = 0;
const packPet = p => [p.b, p.i, p.r, Math.round(D.sizeOf(p) * 100), p.a >= 0 ? p.a + 1 : 0, p.a2 >= 0 ? p.a2 + 1 : 0, Math.round(p.f || 0), p.fu || 0];
// [b, i, r, размер×100, аура+1, аура2+1, прибавка слияния, сколько слито] → питомец
const unpackPet = a => { const p = { b: a[0] | 0, i: a[1] | 0, r: a[2] | 0, s: Math.max(0.5, Math.min(2.5, (+a[3] || 100) / 100)) }; const au = (a[4] | 0) - 1; if (au >= 0 && au < D.AURAS.length) p.a = au; const au2 = (a[5] | 0) - 1; if (au2 >= 0 && au2 < D.AURAS.length) p.a2 = au2; const f = +a[6]; if (f && isFinite(f)) p.f = f; const fu = a[7] | 0; if (fu > 1) p.fu = Math.min(9999, fu); return p; };
function packPets() { return S.pets.slice(0, 64).map(packPet); }
function sendState() { net.send({ t: 'S', n: S.name, pl: aucOn || arOn ? -1 : me.plot, pe: S.pen, tm: S.tm, sh: S.shirt, ps: packPets() }); }
function myServer() { return net.server; }
// имя сервера: 0..4 — обычные, 'c-…' — добавил кто-то из игроков
function serverName(k) {
  if (k === AUC_KEY) return AUC_NAME;
  if (isArena(k)) return AR_NAME;
  if (typeof k === 'number') return D.SERVERS[k] || 'Сервер';
  const w = WIPE_SERVERS.find(x => x.key === k); if (w) return w.name;
  const c = net.custom[k]; return c ? c.name : 'Сервер игрока';
}
const okServer = k => k === AUC_KEY || k === AR_KEY || (typeof k === 'number' && k >= 0 && k < D.SERVERS.length) || (typeof k === 'string' && /^c-[a-z0-9]{4,16}$/.test(k)) || (wipeKindOf(k) > 0 && wipeOpen());
if (S.server !== 'auto' && S.server !== -1 && !okServer(S.server)) S.server = 'auto';
if (!Array.isArray(S.myServers)) S.myServers = [];
function publishServer(name) {
  if (S.myServers.length >= 3) return 'many';
  net.start();
  const id = net.publishServer(name, S.name);
  if (!id) return 'bad';
  S.myServers.push(id); save();
  joinServer(id);
  return id;
}
function removeServer(id) { net.removeServer(id); S.myServers = S.myServers.filter(x => x !== id); save(); if (net.server === id) joinServer(0); }
function joinServer(k) {
  const toPlace = k === AUC_KEY ? 'auc' : isArena(k) ? 'arena' : null;
  if (toPlace && !aucOn && !arOn && mode !== 'idle' && mode !== 'charge') { ui.toast('Сначала закончи с яйцом'); return; }
  if (k === AUC_KEY && S.server !== AUC_KEY) S.aucBack = S.server; // куда вернуться из аукциона
  if (toPlace === 'arena' && !isArena(S.server)) S.arBack = S.server; // куда вернуться с арены
  if (ar && ar.isHost && net.server !== null) net.send({ t: 'AX', bid: ar.bid }); // уходим со своей арены — бой отменяется
  S.server = k; save();
  net.join(k === -1 ? null : k === AR_KEY ? 'ar-' + S.id : k);
  if (EV) EV.setServer(wipeKindOf(k));
  for (const [id, o] of others) removeOther(id);
  setPlace(toPlace);
  plotTimer = toPlace ? 0 : 1.6; // подождать, кто где стоит, потом выбрать загон
  refreshPlots();
  if (toPlace) { sendState(); return; }
  if (k !== -1) ui.toast(`${serverName(k)}: ищем свободный загон…`);
  else { ui.toast('Играешь один'); if (me.plot !== 1) { me.plot = 1; spawnAtPlot(); refreshPlots(); } }
}
function pickPlot() {
  if (aucOn || arOn) return;
  const taken = new Set(); for (const o of others.values()) if (o.plot >= 0) taken.add(o.plot);
  if (!taken.has(me.plot)) return;
  const order = [1, 0, 2, 4, 3, 5].filter(k => !taken.has(k));
  if (!order.length) { ui.toast('На сервере нет свободных загонов — выбери другой сервер в настройках'); return; }
  me.plot = order[0]; spawnAtPlot(); refreshPlots(); sendState();
  ui.toast(`Твой загон №${me.plot + 1}`);
}
// ---------- аукцион: отдельный сервер, но ты не у загонов, а в доме на 101 этаж ----------
let house = null, aucOn = false, arena = null, arOn = false;
// где сейчас герой: null — у загонов, 'auc' — в доме аукциона, 'arena' — на арене
function setPlace(pl) {
  const cur = aucOn ? 'auc' : arOn ? 'arena' : null;
  if ((pl || null) === cur) { if (pl === 'arena') arReset(); return; }
  aucOn = pl === 'auc'; arOn = pl === 'arena';
  document.body.classList.toggle('auc', aucOn); document.body.classList.toggle('arena', arOn);
  if (mode === 'charge') { mode = 'idle'; ui.meter(false); }
  if (afk.on) setAfk(false);
  if (me.onTM) leaveTM();
  me.walkTo = null; camInit = false; me.y = 0; me.vy = 0;
  arReset();
  if (house) house.g.visible = aucOn;
  if (aucOn) {
    if (!house) house = createHouse(scene);
    house.g.visible = true; house.setFloor(1);
    me.pos.copy(house.spot('spawn')); me.ry = Math.PI; cam.yaw = 0; cam.pitch = 0.3;
    ui.toast('Ты в доме аукциона! Подойди к стойке — там продаются все питомцы. Лифт на другие этажи — слева', 'big', '#ffd23f');
  }
  if (arena) arena.show(arOn);
  if (arOn) {
    if (!arena) arena = createArena(scene);
    arena.show(true);
    me.pos.copy(arena.spot('spawn')); me.ry = Math.PI; cam.yaw = 0; cam.pitch = 0.32;
    ui.toast(net.server === 'ar-' + S.id ? 'Ты на своей арене! Наверху выбери бой: 1×1, 2×2, 3×3 или 4×4' : 'Ты на арене! Выбери питомцев для боя', 'big', '#ffd23f');
  }
  if (!aucOn && !arOn) spawnAtPlot();
  syncPenEggs(); ui.update(); ui.arStatus();
}
function goFloor(f) {
  if (!aucOn || !house) return;
  f = Math.max(1, Math.min(FLOORS, f | 0));
  ui.close(); me.walkTo = null;
  ui.fade(() => {
    house.setFloor(f);
    me.pos.copy(house.spot('arrive')); me.ry = Math.PI / 2; cam.yaw = -Math.PI / 2; camInit = false; me.lastSent = 0;
    const F = floorInfo(f);
    ui.toast(`Этаж ${f}: ${F.kind < 0 ? 'питомцы без ауры' : F.name}`, 'big', F.c[0]);
  });
  SFX.tone(660, 0.25, 'sine', 0.1, 1.5);
}
function leaveAuc() {
  const b = S.aucBack;
  joinServer(b === -1 ? -1 : (b !== AUC_KEY && b !== 'auto' && okServer(b)) ? b : bestServer());
}
// купить питомца: цена = доход × 1000. Встаёт в загон, если там есть место, иначе в инвентарь (или рюкзак)
function aucBuy(p) {
  if (!aucOn) return { err: 'far' };
  const q = p.i < 0 ? { b: ADMIN_B, i: -1, r: 4, s: 1 } : { b: clampInt(p.b, 0, D.BIOMES.length - 1), i: clampInt(p.i, 0, D.PETS_PER_EGG - 1), r: clampInt(p.r, 0, 3), s: 1 };
  if (p.a >= 0 && p.a < D.AURAS.length) q.a = p.a | 0;
  const price = D.aucPrice(q);
  if (S.coins < price) return { err: 'money', price };
  S.coins -= price;
  const where = S.pets.length < D.penCap(S.pen) ? 'pen' : S.inv.length < INV_SLOTS ? 'inv' : 'bag';
  giveGift({ t: 'pet', p: q });
  SFX.coin();
  return { ok: true, where, price, p: q };
}
// ---------- арена: бои питомцами ----------
// ar — текущий бой: кто в какой команде, кто выбрал питомцев и сел на лавочку. Хозяин арены всё решает и рассылает.
let ar = null, fight = null, arT = 0, arInv = null;
const BOT_NAMES = ['Бот Пушок', 'Бот Шарик', 'Бот Бублик', 'Бот Кнопка', 'Бот Пончик', 'Бот Зефир', 'Бот Барсик'];
const myArEntry = () => ar ? ar.roster.find(r => r.id === S.id) || null : null;
function arCleanupFight() { if (fight) { fight.dispose(); fight = null; } }
function arReset() {
  arCleanupFight(); ar = null; me.seated = false;
  if (arena) { arena.path(null); arena.syncBots([]); }
  ui.arStatus();
}
function freeSeat(tm) { const used = new Set(ar.roster.filter(r => r.tm === tm).map(r => r.seat)); for (let k = 0; k < ar.N; k++) if (!used.has(k)) return k; return -1; }
// кнопки 1×1 … 4×4: новый бой на своей арене
function arNew(N) {
  if (!arOn) return 'far';
  if (ar && !ar.isHost) { ui.toast('Ты сейчас в чужом бою'); return 'busy'; }
  if (ar && ar.phase === 'fight') return 'busy';
  if (ar && ar.N === N && ar.phase === 'lobby') { ui.openArPick(); return 'ok'; }
  if (ar) net.send({ t: 'AX', bid: ar.bid });
  arCleanupFight(); me.seated = false;
  ar = { bid: rid(), N, host: S.id, isHost: true, phase: 'lobby', t0: Date.now(), roster: [{ id: S.id, n: S.name, sh: S.shirt, tm: 0, seat: 0, st: 'ok' }], myPets: null, seated: false };
  arSend(); ui.openArPick();
  return 'ok';
}
function arInvite(id, tm) {
  if (!ar || !ar.isHost || ar.phase !== 'lobby') return 'no';
  if (ar.roster.some(r => r.id === id)) return 'have';
  const seat = freeSeat(tm); if (seat < 0) return 'full';
  const h = net.hb[id];
  ar.roster.push({ id, n: h ? h.n : 'Игрок', sh: '#9aa1b2', tm, seat, st: 'wait', at: Date.now() });
  net.sendTo(id, { t: 'inv', bid: ar.bid, N: ar.N, tm, hn: S.name });
  SFX.click(); arSend();
  return 'ok';
}
// бот: сразу сидит на лавочке, питомцы примерно как у тебя
function botPets() {
  const mine = [...S.pets, ...S.inv, ...S.bag].sort((a, b) => D.petIncome(b) - D.petIncome(a)).slice(0, PETS_MAX);
  const base = mine.length ? mine : [{ b: D.BIOME_ORDER[0], i: 0, r: 0, s: 1 }, { b: D.BIOME_ORDER[0], i: 5, r: 0, s: 1 }];
  const n = D.BIOME_ORDER.length;
  return base.map(p => {
    if (p.i < 0) return Math.random() < 0.5 ? { b: ADMIN_B, i: -1, r: 4, s: 1 } : { b: D.BIOME_ORDER[n - 1], i: D.PETS_PER_EGG - 1, r: 3, s: 1 };
    const oi = D.BIOME_ORDER.indexOf(p.b), b = D.BIOME_ORDER[Math.max(0, Math.min(n - 1, oi + Math.floor(Math.random() * 3) - 1))];
    const q = { b, i: Math.floor(Math.random() * D.PETS_PER_EGG), r: Math.max(0, Math.min(3, p.r + Math.floor(Math.random() * 3) - 1)), s: 1 };
    if (p.a >= 0 && Math.random() < 0.6) q.a = p.a;
    return q;
  });
}
function arBot(tm) {
  if (!ar || !ar.isHost || ar.phase !== 'lobby') return 'no';
  const seat = freeSeat(tm); if (seat < 0) return 'full';
  const k = ar.roster.filter(r => r.bot).length;
  ar.roster.push({ id: 'bot' + rid(), n: BOT_NAMES[k % BOT_NAMES.length], sh: SHIRTS[(k + 3) % SHIRTS.length], tm, seat, st: 'ok', bot: 1, pets: botPets(), seated: true });
  SFX.click(); arSend();
  return 'ok';
}
// питомцы для боя: из загона, инвентаря и рюкзака (какие источники — выбирает игрок)
function arPool(src) {
  const out = [];
  for (const w of ['pen', 'inv', 'bag']) if (!src || src.includes(w)) listOf(w).forEach((p, k) => out.push({ w, k, p, inc: D.petIncome(p) }));
  return out.sort((a, b) => b.inc - a.inc);
}
function arSetPets(list) {
  const mine = myArEntry(); if (!ar || !mine || ar.phase !== 'lobby') return false;
  const pets = (list || []).slice(0, PETS_MAX).map(p => ({ ...p }));
  if (!pets.length) return false;
  ar.myPets = pets;
  if (ar.isHost) { mine.pets = pets; arSend(); } else net.send({ t: 'AP', bid: ar.bid, ps: pets.map(packPet) });
  ui.toast('Теперь иди к лавочке по жёлтым стрелкам!', 'big', '#ffe14d');
  return true;
}
function arSit(mine) {
  me.seated = true; ar.seated = true; me.walkTo = null;
  me.pos.copy(arena.seat(mine.tm, mine.seat)); me.ry = arena.seatRy(mine.tm); cam.yaw = mine.tm === 0 ? Math.PI : 0;
  arena.path(null); me.lastSent = 0;
  if (ar.isHost) { mine.seated = true; arSend(); } else net.send({ t: 'AS', bid: ar.bid, se: 1 });
  SFX.click(); ui.toast('Ты сел на лавочку. Бой начнётся, когда сядут все', null, '#7dffc6');
}
function arSend() {
  if (!ar) { ui.arStatus(); return; }
  if (ar.isHost) net.send({ t: 'AR', bid: ar.bid, N: ar.N, ph: ar.phase, r: ar.roster.map(r => ({ id: r.id, n: r.n, sh: r.sh, tm: r.tm, seat: r.seat, st: r.st, bot: r.bot ? 1 : 0, hp: r.pets ? 1 : 0, se: r.seated ? 1 : 0 })) });
  if (arena) arena.syncBots(ar.roster);
  ui.arStatus();
}
function arReady() {
  const n = [0, 0];
  for (const r of ar.roster) { if (r.st !== 'ok' || !r.pets || !r.seated) return false; n[r.tm]++; }
  return n[0] > 0 && n[1] > 0;
}
function arGo() {
  const units = [];
  for (const r of ar.roster) for (const p of r.pets.slice(0, PETS_MAX)) { const pw = petPower(p); units.push({ o: r.id, tm: r.tm, p: packPet(p), hp: pw.hp, at: pw.at }); }
  const seed = (Math.random() * 2147483647) | 0;
  ar.phase = 'fight';
  net.send({ t: 'AGO', bid: ar.bid, seed, u: units });
  startFight(units, seed);
}
function startFight(units, seed) {
  if (!Array.isArray(units) || !units.length || !arena) return;
  const spec = units.slice(0, 64).map(u => ({ o: String(u.o).slice(0, 20), tm: u.tm ? 1 : 0, p: okPet(u.p) ? unpackPet(u.p) : { b: 0, i: 0, r: 0, s: 1 }, hp: clampInt(u.hp, 1, 1e9), at: clampInt(u.at, 1, 1e9) }));
  arCleanupFight();
  ar.phase = 'fight'; ar.pendingWin = undefined; ui.close(); arena.path(null);
  fight = createFight(arena, scene, spec, seed | 0, { float: (t, pos, cls) => { const sc = toScreen(pos); ui.float(t, sc.x, sc.y, cls); }, burst: (pos, c) => burst(pos, 14, c, 3) });
  const f = fight;
  ['3', '2', '1'].forEach((n, k) => setTimeout(() => { if (fight === f) { ui.count(n, '#fff36b'); SFX.tone(520, 0.12, 'square', 0.08); } }, k * 850));
  setTimeout(() => { if (fight === f) { f.start(); ui.count('БОЙ!', '#ff4a4a'); SFX.tone(880, 0.3, 'square', 0.1, 1.5); } }, 2550);
  ui.arStatus();
}
function arFightDone() {
  if (ar.isHost) { net.send({ t: 'AEND', bid: ar.bid, win: fight.win }); arShowEnd(fight.win); }
  else if (ar.pendingWin !== undefined) arShowEnd(ar.pendingWin);
  else { ar.phase = 'wait'; const b = ar.bid, w = fight.win; setTimeout(() => { if (ar && ar.bid === b && ar.phase === 'wait') arShowEnd(w); }, 3000); }
}
function arShowEnd(win) {
  ar.phase = 'end'; me.seated = false; ar.seated = false;
  const mine = myArEntry(), myTm = mine ? mine.tm : -1;
  const names = tm => ar.roster.filter(r => r.tm === tm).map(r => r.id === S.id ? 'Ты' : r.n);
  if (myTm === win) { const c = me.pos.clone().setY(1.5); burst(c, 40, ['#ffd23f', '#ff4a7a', '#2ecc71', '#2b8cff'], 6, fxConf); SFX.coin(); }
  ui.arResult({ win, myTm, teams: [names(0), names(1)], host: ar.isHost, alive: fight ? fight.alive() : [0, 0] });
  ui.arStatus();
}
// хозяин: «Ещё бой» — те же игроки снова выбирают питомцев и садятся
function arAgain() {
  if (!ar || !ar.isHost) return;
  arCleanupFight(); me.seated = false;
  ar.phase = 'lobby'; ar.myPets = null; ar.seated = false; ar.bid = ar.bid; ar.round = (ar.round || 0) + 1;
  for (const r of ar.roster) if (!r.bot) { r.pets = null; r.seated = false; }
  arSend(); ui.openArPets();
}
function arCancel() {
  if (!ar) return;
  if (ar.isHost) net.send({ t: 'AX', bid: ar.bid });
  arReset(); ui.close();
}
function leaveArena() {
  if (ar && ar.isHost) net.send({ t: 'AX', bid: ar.bid });
  const b = S.arBack;
  joinServer(b === -1 ? -1 : (b !== 'auto' && !isArena(b) && okServer(b)) ? b : bestServer());
}
// кто-то ушёл с арены
function arGone(id) {
  if (!ar) return;
  if (ar.isHost) {
    const r = ar.roster.find(x => x.id === id && x.st === 'ok' && !x.bot);
    if (r && ar.phase === 'lobby') { ar.roster = ar.roster.filter(x => x !== r); ui.toast(`${r.n} ушёл с арены`); arSend(); }
  } else if (id === ar.host) { arReset(); ui.toast('Хозяин арены ушёл. Бой отменён'); }
}
// раз в секунду: стрелочки, лавочка, приглашения без ответа, начало боя
function arTick(dt) {
  if (!ar) return;
  const mine = myArEntry();
  if (mine && ar.phase === 'lobby' && ar.myPets && !ar.seated) {
    const to = arena.seatApproach(mine.tm, mine.seat);
    arena.path(me.pos, to);
    if (Math.hypot(me.pos.x - to.x, me.pos.z - to.z) < 0.9 && mode === 'idle') arSit(mine);
  } else arena.path(null);
  arT -= dt; if (arT > 0) return; arT = 1;
  if (ar.isHost) {
    const now = Date.now();
    ar.roster = ar.roster.filter(r => { if (r.st === 'wait' && now - r.at > 35000) { ui.toast(`${r.n} не ответил`); return false; } return true; });
    if (ar.phase === 'lobby' && arReady()) { arGo(); return; }
    arSend();
  } else if (!others.has(ar.host) && Date.now() - ar.t0 > 10000) { arReset(); ui.toast('Хозяин арены ушёл. Бой отменён'); }
}
function onArenaMsg(m, o) {
  if (!arOn || !arena) return;
  if (m.t === 'AR') {
    if ((ar && ar.isHost) || !Array.isArray(m.r) || typeof m.bid !== 'string') return;
    const roster = m.r.slice(0, 8).map(r => ({ id: String(r.id).slice(0, 20), n: cleanName(r.n) ? String(r.n).slice(0, 16) : 'Игрок', sh: /^#[0-9a-f]{6}$/i.test(r.sh) ? r.sh : '#9aa1b2', tm: r.tm ? 1 : 0, seat: clampInt(r.seat, 0, 3), st: r.st === 'ok' ? 'ok' : 'wait', bot: r.bot ? 1 : 0, hp: !!r.hp, seated: !!r.se }));
    if (!ar || ar.bid !== m.bid) { arCleanupFight(); me.seated = false; ar = { bid: m.bid, N: clampInt(m.N, 1, 4), host: m.id, isHost: false, phase: 'lobby', t0: Date.now(), roster, myPets: null, seated: false }; }
    ar.roster = roster; ar.N = clampInt(m.N, 1, 4); ar.t0 = Math.min(ar.t0, Date.now());
    if (m.ph === 'lobby' && (ar.phase === 'end' || ar.phase === 'wait')) { arCleanupFight(); me.seated = false; ar.phase = 'lobby'; ar.myPets = null; ar.seated = false; ar.asked = false; ui.close(); }
    const mine = myArEntry();
    if (mine && ar.phase === 'lobby' && !ar.myPets && !ar.asked && !ui.isOpen()) { ar.asked = true; ui.openArPets(); }
    arena.syncBots(ar.roster); ui.arStatus();
  } else if (m.t === 'AP' && ar && ar.isHost && m.bid === ar.bid && ar.phase === 'lobby') {
    const r = ar.roster.find(x => x.id === m.id); if (!r) return;
    const ps = Array.isArray(m.ps) ? m.ps.slice(0, PETS_MAX).filter(okPet).map(unpackPet) : [];
    r.pets = ps.length ? ps : null; r.st = 'ok'; if (o && o.st) { r.n = o.st.n; r.sh = o.st.sh; }
    arSend();
  } else if (m.t === 'AS' && ar && ar.isHost && m.bid === ar.bid && ar.phase === 'lobby') {
    const r = ar.roster.find(x => x.id === m.id); if (r && r.pets) { r.seated = !!m.se; arSend(); }
  } else if (m.t === 'AGO' && ar && !ar.isHost && m.bid === ar.bid && m.id === ar.host && ar.phase === 'lobby') {
    startFight(m.u, m.seed);
  } else if (m.t === 'AEND' && ar && !ar.isHost && m.bid === ar.bid && m.id === ar.host) {
    const w = m.win ? 1 : 0;
    if (ar.phase === 'wait') arShowEnd(w); else if (ar.phase === 'fight') ar.pendingWin = w;
  } else if (m.t === 'AX' && ar && !ar.isHost && m.id === ar.host) {
    arReset(); ui.close(); ui.toast('Хозяин арены отменил бой');
  }
}
// приглашение на арену и ответы — личные сообщения (игрок может быть на любом сервере)
net.onDirect = m => {
  if (m.t === 'inv') {
    if (typeof m.bid !== 'string' || (arInv && arInv.bid === m.bid) || (ar && ar.bid === m.bid)) return;
    if (arInv) net.sendTo(arInv.host, { t: 'no', bid: arInv.bid });
    arInv = { host: m.id, bid: m.bid, N: clampInt(m.N, 1, 4), tm: m.tm ? 1 : 0, hn: cleanName(m.hn) ? String(m.hn).slice(0, 16) : 'Игрок' };
    const v = arInv; setTimeout(() => { if (arInv === v) arAnswer(false); }, 30000);
    ui.arInvite(arInv); SFX.tone(700, 0.15, 'triangle', 0.1, 1.4);
  } else if ((m.t === 'acc' || m.t === 'no') && ar && ar.isHost && m.bid === ar.bid) {
    const r = ar.roster.find(x => x.id === m.id && x.st === 'wait'); if (!r) return;
    if (m.t === 'acc') { r.st = 'ok'; if (cleanName(m.n)) r.n = String(m.n).slice(0, 16); if (/^#[0-9a-f]{6}$/i.test(m.sh)) r.sh = m.sh; ui.toast(`${r.n} идёт на арену!`, null, '#7dffc6'); }
    else { ar.roster = ar.roster.filter(x => x !== r); ui.toast(`${r.n} не может сейчас`); }
    arSend();
  }
};
function arAnswer(yes) {
  const v = arInv; arInv = null; ui.arInvite(null);
  if (!v) return;
  if (yes && mode !== 'idle' && mode !== 'charge') { ui.toast('Сначала закончи с яйцом'); yes = false; }
  if (!yes) { net.sendTo(v.host, { t: 'no', bid: v.bid }); return; }
  net.sendTo(v.host, { t: 'acc', bid: v.bid, n: S.name, sh: S.shirt });
  joinServer('ar-' + v.host);
}
net.on = m => {
  let o = others.get(m.id);
  if (m.t && m.t[0] === 'T' && m.t !== 'T' && m.to) { if (o) o.at = performance.now(); onTradeMsg(m, o); return; }
  if (m.t === 'L') { removeOther(m.id); arGone(m.id); refreshPlots(); return; }
  if (m.t && m.t[0] === 'A' && m.t.length > 1) { onArenaMsg(m, o); return; }
  if (!o) {
    o = { id: m.id, plot: -1, st: null, pets: [], obj: null, at: performance.now(), tx: 0, tz: 0, ry: 0, a: 0 };
    others.set(m.id, o);
  }
  o.at = performance.now();
  if (m.t === 'S') {
    const name = cleanName(m.n) ? String(m.n).slice(0, 16) : 'Игрок';
    const sh = /^#[0-9a-f]{6}$/i.test(m.sh) ? m.sh : '#3fa9f5';
    const st = { n: name, pe: clampInt(m.pe, 0, D.PEN_MAX), tm: clampInt(m.tm, 0, D.TM_MAX), sh };
    const pets = Array.isArray(m.ps) ? m.ps.slice(0, 64).filter(okPet).map(unpackPet) : [];
    const newPlot = m.pl === -1 ? -1 : clampInt(m.pl, 0, D.PLOTS - 1); // -1 — игрок в аукционе, загона нет
    // два игрока на одном загоне — уступает тот, у кого id больше
    if (newPlot === me.plot && net.server !== null && S.id > m.id) { o.plot = newPlot; o.st = st; o.pets = pets; plotTimer = 0.2; }
    if (!o.obj || o.st?.sh !== sh || o.st?.n !== name) { if (o.obj) scene.remove(o.obj); o.obj = M.makeCharacter(sh); const lb = M.textSprite(name, '#fff36b', 0.9); lb.position.y = 2.15; o.obj.add(lb); scene.add(o.obj); if (newPlot >= 0) { const q = PLOT_POS[newPlot]; o.obj.position.set(q.x + 3, 0, q.z + q.side * 9.5); } else if (house) o.obj.position.copy(house.spot('spawn')); o.tx = o.obj.position.x; o.tz = o.obj.position.z; }
    o.plot = newPlot; o.st = st; o.pets = pets;
    refreshPlots();
  } else if (m.t === 'P') {
    o.tx = +m.x || 0; o.tz = +m.z || 0; o.ty = Math.max(0, Math.min(5, +m.y || 0)); o.ry = +m.r || 0; o.a = m.a | 0; o.f = clampInt(m.f, 0, FLOORS);
  } else if (m.t === 'T' && o.obj) {
    otherThrow(o, +m.h || 1, m.tr, clampInt(m.c, 1, 10));
  } else if (m.t === 'H' && o.st) {
    const p = { b: clampInt(m.b, 0, D.BIOMES.length - 1), i: clampInt(m.i, -1, D.PETS_PER_EGG - 1), r: clampInt(m.r, 0, 4) };
    ui.toast(`${o.st.n} получил: ${D.petName(p)}!`, null, D.RARITY[p.r].color);
  }
};
const clampInt = (v, a, b) => Math.max(a, Math.min(b, Math.round(+v || 0)));
const okPet = a => Array.isArray(a) && D.BIOMES[a[0]] && a[1] >= -1 && a[1] < D.PETS_PER_EGG && a[2] >= 0 && a[2] <= 4 && (a[1] >= 0 || a[2] === 4);

// ---------- обмен питомцами из инвентаря ----------
// trade: с кем, что даю я (номера в инвентаре), что дают мне, готовность обоих
let trade = null, tradeAsk = null;
const TRADE_MAX = 9;
function tradeRequest(o) {
  if (trade || !o.st) return;
  const tid = S.id + Date.now().toString(36);
  net.send({ t: 'TR', to: o.id, tid });
  trade = { tid, with: o.id, name: o.st.n, wait: true, my: [], their: [], v: 0, tv: -1, ok: false, tok: false, tsaw: false, done: false, at: performance.now() };
  ui.toast(`Запрос на обмен отправлен: ${o.st.n}`); SFX.click();
}
function tradeAnswer(yes) {
  const a = tradeAsk; tradeAsk = null; ui.tradeAsk(null);
  if (!a) return;
  if (!yes || trade) { net.send({ t: 'TD', to: a.from, tid: a.tid }); return; }
  trade = { tid: a.tid, with: a.from, name: a.name, wait: false, my: [], their: [], v: 0, tv: -1, ok: false, tok: false, tsaw: false, done: false, at: performance.now() };
  net.send({ t: 'TA', to: a.from, tid: a.tid });
  sendOffer(); ui.openTrade();
}
function tradeCancel(silent) {
  if (!trade) return;
  if (!trade.done) net.send({ t: 'TD', to: trade.with, tid: trade.tid });
  trade = null; ui.closeTrade(); if (!silent) ui.toast('Обмен отменён');
}
function myOfferPets() { return trade.my.map(i => S.inv[i]).filter(Boolean); }
function sendOffer() {
  if (!trade) return;
  net.send({ t: 'TO', to: trade.with, tid: trade.tid, ps: myOfferPets().map(packPet), v: trade.v, ok: trade.ok, sv: trade.tv, sok: trade.tok });
  trade.sent = performance.now();
}
function tradeToggle(invIdx) {
  if (!trade || trade.done) return;
  const k = trade.my.indexOf(invIdx);
  if (k >= 0) trade.my.splice(k, 1); else { if (trade.my.length >= TRADE_MAX) { ui.toast(`Можно отдать не больше ${TRADE_MAX} питомцев за раз`); return; } trade.my.push(invIdx); }
  trade.v++; trade.ok = false; sendOffer(); ui.refreshTrade(); SFX.click();
}
function tradeReady() {
  if (!trade || trade.done) return;
  if (!trade.my.length && !trade.their.length) { ui.toast('Выбери питомца для обмена'); return; }
  trade.ok = !trade.ok; sendOffer(); ui.refreshTrade(); SFX.click(); tryFinishTrade();
}
function tryFinishTrade() {
  const t = trade;
  if (!t || t.done || !t.ok || !t.tok || !t.tsaw) return;
  // меняемся: мои уходят, их приходят — всё в инвентарь
  const give = new Set(t.my);
  S.inv = S.inv.filter((_, i) => !give.has(i));
  for (const p of t.their) { addToInventory(p); const key = D.petKey(p); S.found[key] = Math.max(S.found[key] || 0, p.r + 1); }
  t.done = true; save();
  for (const ms of [0, 500, 1200]) setTimeout(() => net.send({ t: 'TX', to: t.with, tid: t.tid }), ms);
  SFX.rare(2); ui.flash();
  ui.toast(`Обмен с ${t.name} состоялся! Новые питомцы в инвентаре`, 'big', '#7dffc6');
  trade = null; ui.closeTrade();
}
function onTradeMsg(m, o) {
  if (m.to !== S.id) return;
  const name = o && o.st ? o.st.n : 'Игрок';
  if (m.t === 'TR') {
    if (trade || tradeAsk || ui.isOpen() || mode !== 'idle') { net.send({ t: 'TD', to: m.id, tid: m.tid, busy: 1 }); return; }
    tradeAsk = { from: m.id, tid: m.tid, name, at: performance.now() }; ui.tradeAsk(tradeAsk); SFX.coin();
    return;
  }
  if (!trade || m.tid !== trade.tid || m.id !== trade.with) return;
  if (m.t === 'TA') { trade.wait = false; ui.close(); ui.openTrade(); sendOffer(); }
  else if (m.t === 'TD') { trade = null; ui.closeTrade(); ui.toast(m.busy ? `${name} сейчас занят` : `${name} отказался от обмена`); }
  else if (m.t === 'TO') {
    const ps = Array.isArray(m.ps) ? m.ps.slice(0, TRADE_MAX).filter(okPet).map(unpackPet) : [];
    const changed = m.v !== trade.tv;
    if (changed) { trade.their = ps; trade.tv = m.v; trade.ok = false; }
    trade.tok = !!m.ok && m.sv === trade.v;
    trade.tsaw = !!m.sok && m.sv === trade.v;
    ui.refreshTrade();
    if (changed || (trade.tok && !trade.sentSaw)) { trade.sentSaw = trade.tok; sendOffer(); }
    tryFinishTrade();
  } else if (m.t === 'TX') { if (trade.ok && trade.tok) { trade.tsaw = true; tryFinishTrade(); } }
}
function updateTrade() {
  const now = performance.now();
  if (trade && trade.wait && now - trade.at > 25000) { trade = null; ui.toast('Игрок не ответил на обмен'); }
  if (trade && !trade.wait && now - (trade.sent || 0) > 1200) sendOffer();
  if (trade && !others.has(trade.with)) { trade = null; ui.closeTrade(); ui.toast('Игрок ушёл с сервера — обмен отменён'); }
  if (tradeAsk && (now - tradeAsk.at > 20000 || !others.has(tradeAsk.from))) { tradeAsk = null; ui.tradeAsk(null); }
  // кнопка обмена над ближайшим игроком
  let best = null, bd = 5.5;
  if (net.server !== null && mode === 'idle' && !ui.isOpen() && !trade) for (const o of others.values()) {
    if (!o.obj || !o.st) continue;
    const d = o.obj.position.distanceTo(me.pos); if (d < bd) { bd = d; best = o; }
  }
  if (best) { const p = toScreen(best.obj.position.clone().add(new THREE.Vector3(0, 2.75, 0))); ui.tradeBtn(true, p.x, p.y, best.st.n, () => tradeRequest(best)); }
  else ui.tradeBtn(false);
}
function removeOther(id) { const o = others.get(id); if (!o) return; if (o.obj) scene.remove(o.obj); others.delete(id); }
const otherEggs = [];
function otherThrow(o, h, tr, c = 1) {
  const e = M.makeEgg(D.biomeAt(h)); e.scale.setScalar(0.6); e.position.copy(o.obj.position).add(new THREE.Vector3(0, 2.2, 0)); scene.add(e);
  otherEggs.push({ e, t: 0, tr });
  for (let k = 1; k < c; k++) { // бросил 3 или 10 яиц
    const x = M.eggTwin(e), a = k / (c - 1) * Math.PI * 2; x.scale.setScalar(0.6);
    x.position.copy(e.position).add(new THREE.Vector3(Math.cos(a) * 1.1, -0.4 - Math.random() * 0.8, Math.sin(a) * 1.1)); scene.add(x);
    otherEggs.push({ e: x, t: 0 });
  }
  if (h > 50) ui.toast(`${o.st ? o.st.n : 'Игрок'} бросил яйцо на ${D.fmtH(h)}!`);
}
function updateOthers(dt) {
  const now = performance.now();
  for (const [id, o] of others) {
    if (now - o.at > 12000) { removeOther(id); arGone(id); refreshPlots(); continue; }
    if (!o.obj) continue;
    o.obj.visible = !aucOn || !house || (o.f || 1) === house.floor; // в аукционе видно только тех, кто на твоём этаже
    const p = o.obj.position, dx = o.tx - p.x, dz = o.tz - p.z, d = Math.hypot(dx, dz);
    if (d > 20) p.set(o.tx, 0, o.tz); else { p.x += dx * Math.min(1, dt * 8); p.z += dz * Math.min(1, dt * 8); }
    p.y += ((o.ty || 0) + (EV ? EV.groundAt(p.x, p.z) : 0) - p.y) * Math.min(1, dt * 12);
    let dr = o.ry - o.obj.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); o.obj.rotation.y += dr * Math.min(1, dt * 10);
    if (o.a === 4) p.y -= 0.15; // сидит на лавочке
    M.animateCharacter(o.obj, dt, o.a === 4 ? 4 : d > 0.05 ? (o.a === 2 ? 2 : 1) : o.a === 2 ? 2 : o.a === 3 ? 3 : 0);
  }
  for (let j = otherEggs.length - 1; j >= 0; j--) {
    const x = otherEggs[j]; x.t += dt; x.e.position.y += dt * (12 + x.t * 30); x.e.rotation.x += dt * 4;
    if (x.tr) { if (otherTrail.key !== x.tr) otherTrail.set(x.tr); otherTrail.update(0, x.e.position, true, 1); }
    if (x.t > 3) { scene.remove(x.e); otherEggs.splice(j, 1); }
  }
  otherTrail.update(dt, _v, false);
}
let netLast = performance.now();
function netTick() {
  // сеть живёт по настоящим часам, а не по игровым кадрам
  const now = performance.now(), dt = Math.min(1, (now - netLast) / 1000); netLast = now;
  hbTimer -= dt; if (hbTimer <= 0) { hbTimer = 5; if (net.online) net.beat(S.name); }
  if (net.server === null) return;
  if (plotTimer > 0) { plotTimer -= dt; if (plotTimer <= 0) pickPlot(); }
  netTimer -= dt; stTimer -= dt;
  const a = me.onTM ? 2 : me.seated ? 4 : me.anim;
  if (netTimer <= 0) { netTimer = 0.15; const mv = Math.abs(me.pos.x - (me.lx || 0)) + Math.abs(me.pos.z - (me.lz || 0)) + Math.abs(me.y - (me.ly || 0)); if (mv > 0.02 || a !== me.la || now - me.lastSent > 2000) { me.ly = me.y; net.send({ t: 'P', x: +me.pos.x.toFixed(2), z: +me.pos.z.toFixed(2), y: +me.y.toFixed(2), r: +me.ry.toFixed(2), a, ...(aucOn && house ? { f: house.floor } : {}) }); me.lx = me.pos.x; me.lz = me.pos.z; me.la = a; me.lastSent = now; } }
  if (stTimer <= 0) { stTimer = 3; sendState(); }
}
setInterval(netTick, 150);
let autoJoined = false;
net.onReady = () => {
  if (autoJoined) return; autoJoined = true;
  if (S.server === -1 || DEMO) return;
  if (okServer(S.server)) { joinServer(S.server); return; }
  // в первый раз — туда, где уже кто-то играет
  setTimeout(() => {
    if (S.server !== 'auto') return; // игрок уже сам выбрал сервер
    joinServer(bestServer());
  }, 2500);
};
// обычный сервер, где уже кто-то играет и есть место
function bestServer() {
  const c = net.counts(); let best = 0, bn = -1;
  for (let k = 0; k < D.SERVERS.length; k++) { const n = (c[k] || []).length; if (n < D.PLOTS && n > bn) { bn = n; best = k; } }
  return best;
}
// вайп-серверы: в 17:20 открываются (зовём туда), в 18:40 закрываются (переносим на обычный сервер)
{
  let was = null;
  setInterval(() => {
    const open = wipeOpen(), ws = WIPE_SERVERS.find(w => w.key === net.server);
    if (ws && !open) { const b = bestServer(); joinServer(b); ui.toast(`${ws.name} закрылся. Ты на ${serverName(b)}`, 'big', '#7dffc6'); }
    if (open && !was && !ws && !ui.accEl && !DEMO) ui.toast('Открылись вайп-серверы: Лавовый и Снежный! В 17:30 там всё рухнет. Нажми стрелку → Серверы', 'big', '#ffb02e');
    if (!ui.accEl) was = open;
  }, 1000);
}
if (!DEMO) net.start(); // рекорды и подарки — даже если играешь один

// ---------- обновление: вышла новая версия — в настройках кнопка «Обновить» ----------
let newVer = null;
const cmpVer = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let k = 0; k < 3; k++) { if ((x[k] || 0) !== (y[k] || 0)) return (x[k] || 0) - (y[k] || 0); } return 0; };
async function checkUpdate() {
  try {
    const r = await fetch('version.json?x=' + Date.now(), { cache: 'no-store' }); const j = await r.json();
    if (j && j.version && cmpVer(j.version, D.VERSION) > 0 && newVer !== j.version) { newVer = j.version; ui.toast('Вышло обновление! Нажми шестерёнку → «Обновить»', null, '#7dffc6'); ui.update(); }
  } catch (e) { }
}
setTimeout(checkUpdate, 5000); setInterval(checkUpdate, 120000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpdate(); });
function doUpdate() { save(); location.replace(location.pathname + '?u=' + encodeURIComponent(newVer || Date.now())); }

// ---------- подарки ----------
// выдать подарок: монеты, улучшение, след, питомец (на ферму, а если места нет — в инвентарь/рюкзак)
function giveGift(g) {
  switch (g.t) {
    case 'coins': S.coins += g.v; break;
    case 'pen': if (S.pen < D.PEN_MAX) { S.pen++; refreshPlots(); sendState(); } else S.coins += 1e12; break;
    case 'tm': if (S.tm < D.TM_MAX) { S.tm++; refreshPlots(); sendState(); } else S.coins += 1e12; break;
    case 'trail': { if (!S.trails.includes(g.key)) { S.trails.push(g.key); S.trail = g.key; } else { const T = D.TRAILS.find(t => t.key === g.key); S.coins += T ? T.cost : 1e6; } break; }
    case 'pet': case 'admin': {
      const p = g.t === 'admin' ? { b: 24, i: -1, r: 4, s: 1, a: 9900 } : { ...g.p };
      if (S.pets.length < D.penCap(S.pen)) { S.pets.push(p); syncPets(me.plot, S.pets); sendState(); } else addToInventory(p);
      const k = D.petKey(p); S.found[k] = Math.max(S.found[k] || 0, p.r + 1);
      if (!S.af || typeof S.af !== 'object') S.af = {};
      if (p.a >= 0) S.af[p.a] = 1; if (p.a2 >= 0) S.af[p.a2] = 1;
      break;
    }
  }
  save(); ui.update();
}
// за дни игры: каждый новый день, когда заходишь, открывается следующий подарок (50 дней по кругу)
const todayStr = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
if (!S.days || typeof S.days !== 'object') S.days = { n: 0, last: '', got: 0 };
function dayTick() { const t = todayStr(); if (S.days.last !== t) { S.days.last = t; S.days.n++; save(); } }
dayTick(); setInterval(dayTick, 30000);
const dailyReady = () => S.days.got < S.days.n;
function claimDaily() {
  if (!dailyReady()) return null;
  const g = D.DAILY[S.days.got % D.DAILY.length]; S.days.got++;
  giveGift(g); SFX.buy(); return g;
}
// за время игры: 5 подарков через 1, 3, 6, 10, 15 минут; собрал все — новый круг
if (!S.pt || typeof S.pt !== 'object') S.pt = { t: 0, got: 0 };
setInterval(() => { if (!document.hidden) S.pt.t += 1; }, 1000);
const timeReady = () => S.pt.got < D.TIME_GIFTS.length && S.pt.t >= D.TIME_GIFTS[S.pt.got].sec;
function claimTime() {
  if (!timeReady()) return null;
  const g = D.TIME_GIFTS[S.pt.got].g; S.pt.got++;
  giveGift(g); SFX.buy();
  if (S.pt.got >= D.TIME_GIFTS.length) { S.pt = { t: 0, got: 0 }; save(); setTimeout(() => ui.toast('Все 5 подарков собраны! Начинается новый круг'), 1400); }
  return g;
}

// кнопок подарков на экране нет — подарки на «Горе подарков»; когда подарок готов, напоминаем
{
  let wasD = false, wasT = false, t0 = performance.now();
  setInterval(() => {
    if (performance.now() - t0 < 6000 || ui.accEl) return;
    const d = dailyReady(), t = timeReady();
    if (d && !wasD) ui.toast('Тебя ждёт подарок за день на Горе подарков!', null, '#ffd23f');
    else if (t && !wasT) ui.toast('Подарок за время готов — беги на Гору подарков!', null, '#c9a6ff');
    wasD = d; wasT = t;
  }, 1000);
}

// ---------- АФК: стоим на дорожке, телефон не гаснет ----------
const afk = { on: false, lock: null, s0: 0, c0: 0, t0: 0 };
async function wake() {
  try { if ('wakeLock' in navigator) { afk.lock = await navigator.wakeLock.request('screen'); afk.lock.addEventListener('release', () => { afk.lock = null; }); return true; } } catch (e) { }
  return false;
}
async function setAfk(on) {
  if (on === afk.on) return;
  if (on) {
    if (!me.onTM) { ui.toast('АФК работает только на беговой дорожке'); return; }
    afk.on = true; afk.s0 = S.str; afk.c0 = S.coins; afk.t0 = performance.now();
    ui.afk(true); SFX.click();
    if (!(await wake())) ui.toast('Этот браузер может сам выключить экран — тогда поставь в настройках телефона «не гасить экран»');
  } else {
    afk.on = false;
    if (afk.lock) { try { afk.lock.release(); } catch (e) { } afk.lock = null; }
    ui.afk(false); save();
  }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && afk.on && !afk.lock) wake(); });

// ---------- таблица рекордов ----------
const LOCAL = /^(127\.0\.0\.1|localhost)$/.test(location.hostname); // при проверке на компьютере не пишем в общую таблицу
function myRec() { return { id: S.id, n: S.name, best: Math.round(S.best || 0), coins: Math.floor(S.coins), str: Math.floor(S.str), pets: S.pets.length + S.inv.length + S.bag.length, found: Object.keys(S.found).length }; }
let recT = 0, recLast = null, boardDirty = true;
setInterval(() => {
  if (DEMO || LOCAL || !net.online || !(S.best > 0 || S.pets.length)) return;
  const r = myRec(), now = performance.now();
  const changed = !recLast || r.best > recLast.best || r.n !== recLast.n || r.found !== recLast.found || r.coins > recLast.coins * 1.5 + 100 || r.str > recLast.str * 1.5 + 50;
  if ((changed && now - recT > 8000) || now - recT > 90000) { net.publishRec(r); recLast = r; recT = now; }
}, 4000);
// kind: 'best' — бросок, 'coins' — деньги, 'pets' — питомцы в коллекции
function rankRows(kind = 'best') {
  const all = Object.values(net.recs).filter(r => r.id !== S.id);
  if (S.best > 0 || S.pets.length) all.push(myRec());
  const val = r => kind === 'coins' ? r.coins : kind === 'str' ? (r.str || 0) : r.best;
  const fmtv = r => kind === 'coins' ? D.fmt(r.coins) : kind === 'str' ? D.fmt(r.str || 0) + ' силы' : D.fmtH(r.best);
  return all.filter(r => val(r) > 0).sort((a, c) => val(c) - val(a)).map(r => ({ id: r.id, n: r.n, v: fmtv(r), raw: val(r), pets: r.pets }));
}
net.onRecs = () => { boardDirty = true; ui.recordsChanged && ui.recordsChanged(); };
setInterval(() => { if (boardDirty) { boardDirty = false; for (const bd of BOARDS) M.drawBoard(W.boards[bd.kind], rankRows(bd.kind), S.id); } }, 2000);
let lastBest = 0; setInterval(() => { if ((S.best || 0) > lastBest) { lastBest = S.best || 0; boardDirty = true; } }, 1000);

// ---------- подарки по нику ----------
if (!Array.isArray(S.gifts)) S.gifts = [];
net.onGift = o => {
  if (DEMO || o.to !== Net.nick(S.name)) return;
  if (S.gifts.includes(o.gid)) { net.clearGift(o.gid); return; }
  const pets = o.pets.slice(0, 10).filter(okPet).map(unpackPet);
  if (!pets.length) return;
  S.gifts.push(o.gid);
  for (const p of pets) { addToInventory(p); const k = D.petKey(p); S.found[k] = Math.max(S.found[k] || 0, p.r + 1); }
  save(); net.clearGift(o.gid);
  ui.flash(); ui.banner('ПОДАРОК!', '#ff4dff', true); SFX.rare(4);
  ui.toast(`Тебе подарок: ${pets.map(D.petName).join(', ')}! Смотри в инвентаре`, 'big', '#ff4dff');
  ui.update();
};
// забрать Админ Пэтов (по просьбе автора игры): убираем их с фермы, из инвентаря и рюкзака
if (!Array.isArray(S.takes)) S.takes = [];
net.onTake = o => {
  if (DEMO || o.to !== Net.nick(S.name) || (o.id && o.id !== S.id)) return;
  if (S.takes.includes(o.tid)) { net.clearTake(o.tid); return; }
  const isAdmin = p => p && (p.i < 0 || p.r === 4);
  const n = S.pets.filter(isAdmin).length + S.inv.filter(isAdmin).length + S.bag.filter(isAdmin).length;
  S.pets = S.pets.filter(p => !isAdmin(p)); S.inv = S.inv.filter(p => !isAdmin(p)); S.bag = S.bag.filter(p => !isAdmin(p));
  S.takes.push(o.tid);
  if (n) { syncPets(me.plot, S.pets); sendState(); }
  save(); net.clearTake(o.tid); ui.update();
  if (n) ui.toast(n > 1 ? `Админ Пэтов забрали (${n})` : 'Админ Пэта забрали', 'big', '#ff7a7a');
};

// ---------- интерфейс ----------
const G = {
  S, D, save, buyPen, buyTm, buyTrail, equipTrail, deletePet, toInv, fromInv, invToBag, bagToInv, bagToFarm, sellPet, fuse, addToInventory, INV_SLOTS, income, petsLuck, totalLuck, net, others, me,
  setName(n) { n = String(n || '').trim().slice(0, 16); if (!n || !cleanName(n)) return false; S.name = n; S.named = true; save(); buildMe(); me.obj.position.copy(me.pos); refreshPlots(); sendState(); return true; },
  setShirt(c) { S.shirt = c; save(); buildMe(); me.obj.position.copy(me.pos); refreshPlots(); sendState(); },
  joinServer(k) { if (k !== -1) net.start(); joinServer(k); },
  serverName, publishServer, removeServer,
  setSound(v) { S.sound = v; SFX.enabled = v; save(); },
  // перейти в другую игру (прогресс Яйцеброса сохраняется)
  goGame(key) {
    const url = { chubrik: 'https://vamshopkz.github.io/chubrik/' }[key]; if (!url) return;
    save(); if (net.server !== null) net.send({ t: 'L' });
    ui.toast('Переходим в Чубрик…', 'big', '#ffd23f');
    setTimeout(() => { location.assign(url); }, 600);
  },
  reset() { try { localStorage.removeItem(KEY); } catch (e) { } location.reload(); },
  // список аккаунтов для экрана выбора
  accounts() {
    return Array.from({ length: ACC_N }, (_, k) => {
      const a = k === SLOT ? S : readAcc(k);
      if (!a) return { slot: k, exists: false };
      return { slot: k, exists: true, current: k === SLOT, name: a.name, shirt: a.shirt, coins: a.coins || 0, pets: (a.pets || []).length + (a.inv || []).length + (a.bag || []).length, best: a.best || 0 };
    });
  },
  // играть за аккаунт: если другой — сохраняем этот и перезапускаем игру с тем
  useAccount(k) {
    if (k === SLOT) { ui.closeAccounts(); return; }
    save(); if (net.server !== null) net.send({ t: 'L' });
    try { localStorage.setItem(SLOT_KEY, String(k)); sessionStorage.setItem('eggtoss.skipacc', '1'); } catch (e) { }
    location.reload();
  },
  get mode() { return mode; }, get plot() { return me.plot; }, get trade() { return trade; },
  tradeAnswer, tradeCancel, tradeToggle, tradeReady, TRADE_MAX,
  get aucOn() { return aucOn; }, get house() { return house; }, goFloor, leaveAuc, aucBuy, FLOORS, floorInfo,
  get arOn() { return arOn; }, get arena() { return arena; }, get ar() { return ar; }, get fight() { return fight; }, arNew, arInvite, arBot, arSetPets, arAnswer, arAgain, arCancel, leaveArena, myArEntry, arPool, TEAM, PETS_MAX,
  startCharge, releaseCharge, hatchTap, hatchPenEgg, hatchAllReady, eggReady, EGG_MAX, get eggFly() { return !!eggFly; }, eggCount, eggOwned, setEggN, buyMulti, goToStall, spinWheel, wheelWait, get wipe() { return EV && EV.active; }, goLandscape, setAfk, rankRows, jump, claimDaily, claimTime, dailyReady, timeReady, checkUpdate, doUpdate, get newVersion() { return newVer; }, get afk() { return afk.on; },
};
const ui = new UI(G);
// глобальные вайпы (огонь и снег) и колесо фортуны
EV = createEvents({ W, scene, burst: (p, n, c, sp) => burst(p, n, c, sp), toast: (t, k, c) => ui.toast(t, k, c), camera });
G.EV = EV;
EV.setServer(wipeKindOf(net.server));
window.G = G; G.ui = ui; G.cam = cam; G.W = W;

// деньги, пока игры не было (половина, не больше 2 часов)
{
  const away = (Date.now() - (S.last || Date.now())) / 1000;
  if (away > 60 && S.pets.length && !DEMO) {
    const got = Math.floor(income() * Math.min(away, 7200) * 0.5);
    if (got > 0) { S.coins += got; setTimeout(() => ui.toast(`Пока тебя не было, питомцы заработали ${D.fmt(got)} монет!`), 1200); }
  }
}
refreshPlots();
syncPenEggs();
// при входе — экран выбора аккаунта (если уже кто-то играл); новый аккаунт — сразу «придумай ник»
{
  let skip = false; try { skip = sessionStorage.getItem('eggtoss.skipacc') === '1'; sessionStorage.removeItem('eggtoss.skipacc'); } catch (e) { }
  const anySaved = Array.from({ length: ACC_N }, (_, k) => readAcc(k)).some(Boolean);
  if (!DEMO && !Q.get('auto')) {
    if (anySaved && !skip && S.named) setTimeout(() => ui.openAccounts(), 300);
    else if (!S.named) setTimeout(() => ui.openWelcome(), 600);
  }
}

// ---------- игровой цикл ----------
let last = performance.now(), saveT = 0, coinT = 0, hudT = 0;
let frameN = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  step(dt);
  // в АФК рисуем реже — телефон меньше греется и садится
  if (!afk.on || (++frameN % 3) === 0) renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
function step(dt) {
  if (frozen) return;
  if (AUTO) autoTick(dt);
  const input = (mode === 'idle' || mode === 'charge') && !ui.isOpen() && !afk.on && !me.seated ? readInput() : new THREE.Vector3();
  if (afk.on) { if (!me.onTM) setAfk(false); else ui.afkStats(S.str - afk.s0, S.coins - afk.c0, (performance.now() - afk.t0) / 1000, D.tmGain(S.tm) * (me.tmV / D.tmSpeed(S.tm)), income()); }
  ui.afkBtn(me.onTM && mode === 'idle' && !afk.on && !ui.isOpen());
  if (me.walkTo && input.lengthSq() > 0.01) me.walkTo = null;
  if (me.walkTo && me.seated) me.walkTo = null;
  if (me.walkTo && !me.onTM) {
    const d = me.walkTo.clone().sub(me.pos).setY(0);
    if (d.length() < 0.4) { const cb = me.walkCb; me.walkTo = null; if (cb) cb(); } else input.copy(d.normalize());
  }
  me.tmCool = Math.max(0, me.tmCool - dt);
  updateTM(dt, input);
  if (!me.onTM) {
    if (input.lengthSq() > 0.001 && mode === 'idle') {
      me.pos.addScaledVector(input, 7.5 * dt); collide(me.pos);
      const want = Math.atan2(input.x, input.z); let dr = want - me.ry; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); me.ry += dr * Math.min(1, dt * 12);
      if (me.animT <= 0) me.anim = 1;
    } else if (me.animT <= 0) me.anim = 0;
  }
  me.animT -= dt; if (me.animT <= 0 && me.anim === 3) me.anim = 0;
  if (me.y > 0 || me.vy) { me.vy -= 28 * dt; me.y += me.vy * dt; if (me.y <= 0) { me.y = 0; me.vy = 0; } }
  me.gy = EV ? EV.groundAt(me.pos.x, me.pos.z) : 0; // на снежном сервере ходим по сугробам
  me.obj.position.copy(me.pos); me.obj.position.y = me.y + me.gy - (me.seated ? 0.15 : 0); me.obj.rotation.y = me.ry;
  me.label.visible = !hatch;
  M.animateCharacter(me.obj, dt, me.onTM ? 2 : (mode === 'charge' ? 3 : me.seated ? 4 : me.anim), me.onTM ? Math.max(0.4, me.tmV / 30) : 1);
  if (mode === 'charge' && !charge.lock && (ui.isOpen() || afk.on)) { mode = 'idle'; ui.meter(false); }
  if (mode === 'charge' && !charge.lock) {
    charge.t += dt; const tri = (charge.t / 1.25) % 2; charge.p = tri < 1 ? tri : 2 - tri;
    const h = Math.max(1, D.maxHeight(S.str) * (charge.p >= 0.95 ? 1.1 : charge.p));
    ui.meter(true, charge.p, D.fmtH(h), D.BIOMES[D.biomeAt(h)].name + ' яйцо');
  }
  if (mode === 'fly') updateFly(dt);
  updateHatch(dt);
  updateEggFly(dt);
  updatePenEggs(dt);
  if (mode !== 'fly') trail.update(dt, _v, false);
  // деньги от питомцев
  const inc = income(); S.coins += inc * dt;
  coinT -= dt;
  if (coinT <= 0 && S.pets.length) {
    coinT = Math.max(0.35, 2.2 / S.pets.length);
    const P = W.plots[me.plot]; const a = P.petObjs[Math.floor(Math.random() * P.petObjs.length)];
    if (a && camera.position.distanceTo(a.obj.position) < 40) { const s = toScreen(a.obj.position.clone().add(new THREE.Vector3(0, a.obj.userData.h + 0.4, 0))); if (s.x > 0 && s.x < innerWidth && s.y > 0 && s.y < innerHeight) ui.float('+' + D.fmt(a.inc), s.x, s.y); }
  }
  updatePens(dt);
  updateOthers(dt);
  updateTrade();
  for (const m of M.adminMats) m.emissive.setHSL((performance.now() / 3000) % 1, 1, 0.5);
  if (W.stalls.gift) W.stalls.gift.userData.ready = dailyReady() || timeReady();
  M.updateAuras(dt, performance.now() / 1000); M.updateFusers(dt);
  if (aucOn && house) house.update(dt, performance.now() / 1000);
  if (arOn && arena) { arena.update(dt); arTick(dt); }
  if (fight) { fight.update(dt, performance.now() / 1000); if (fight.done && ar && ar.phase === 'fight') arFightDone(); }
  fxSpark.update(dt); fxConf.update(dt); fxStreak.update(dt); fxCloud.update(dt);
  updateCamera(dt);
  W.follow(me.pos, dt);
  // кнопка «Зайти в ларёк»
  ui.ctx(mode === 'idle' && !ui.isOpen() && !afk.on ? nearStall() : null);
  // вайп: текстуры, искры/снег, колесо
  tickFx(dt); if (EV) { EV.update(dt); W.atmos.update(dt, me.pos, renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360))); wipeT -= dt; if (wipeT <= 0) { wipeT = 0.5; ui.wipeStatus(EV.status()); } }
  hudT -= dt; if (hudT <= 0) { hudT = 0.1; ui.update(); }
  saveT -= dt; if (saveT <= 0) { saveT = 5; save(); }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
addEventListener('pagehide', () => { save(); if (net.server !== null) net.send({ t: 'L' }); });

requestAnimationFrame(t => { last = t; step(0.016); renderer.render(scene, camera); document.getElementById('loading').classList.add('hide'); requestAnimationFrame(frame); });

// ---------- для проверки и снимков ----------
G.cheat = (o) => { Object.assign(S, o); refreshPlots(); ui.update(); };
G.throwAt = (p) => { startCharge(); doThrow(p); };
G.step = step; G.collide = collide;
const AUTO = Q.get('auto');
let autoT = 0, autoK = 0, autoTaps = 0, frozen = false;
G.freeze = () => { frozen = true; };
function autoTick(dt) {
  autoT += dt;
  const throwing = ['fly', 'hatch', 'reveal', 'result'].includes(AUTO);
  if (throwing) {
    if (autoK === 0 && autoT > 0.4) { autoK = 1; G.throwAt(+(Q.get('p') || 0.9)); }
    if (AUTO === 'fly' && mode === 'fly' && fly.t > fly.Tu * 0.75) G.freeze();
    if ((mode === 'crack' || mode === 'reveal') && autoT > 0.3) {
      const limit = AUTO === 'hatch' ? 2 : AUTO === 'reveal' ? 6 : 8;
      if (autoTaps < limit) { autoT = 0; autoTaps++; hatchTap(); } else if (autoT > 0.5 && AUTO !== 'result') G.freeze();
    }
    if (AUTO === 'result' && mode === 'result' && autoT > 0.9) G.freeze();
  }
  if (AUTO === 'run' && autoK === 0 && autoT > 0.3) { autoK = 1; const P = W.plots[me.plot]; me.pos.copy(P.tm.position); }
  if (AUTO === 'run' && autoT > 3) G.freeze();
  if (autoK === 0 && autoT > 0.5) {
    autoK = 1;
    if (AUTO === 'upgrade') ui.openUpgrades();
    if (AUTO === 'pets') ui.openPets();
    if (AUTO === 'eggs') ui.openPets('eggs', +(Q.get('egg') || -1));
    if (AUTO === 'shop') ui.openShop();
    if (AUTO === 'settings') ui.openSettings();
  }
}
