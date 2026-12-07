// Вайпы: лавовый (магма) и снежный (лёд), колесо фортуны с неба.
// Каждый день в 17:20 (время Алматы) открываются два вайп-сервера — «Лавовый» и «Снежный».
// В 17:30 на них начинается вайп: всё рушится в землю и вырастает магмой или льдом; в 18:30 вайп кончается,
// в 18:40 серверы закрываются. На обычных серверах вайпа нет.
// Прогресс НЕ стирается: меняется только вид мира, питомцы остаются такими же.
import * as THREE from 'three';
import { setObjTheme, setDefaultTheme, textures } from './worldfx.js?v=1.10.0';
import { setSkyTheme } from './world.js?v=1.10.0';
import { textSprite, RB } from './models.js?v=1.10.0';
import { SFX } from './sfx.js?v=1.10.0';
import { createSnowCover } from './snow.js?v=1.10.0';

// ---------- расписание (время Алматы, UTC+5) ----------
export const WIPE_SERVERS = [{ key: 'w-lava', kind: 1, name: 'Лавовый сервер' }, { key: 'w-snow', kind: 2, name: 'Снежный сервер' }];
export const WIPE_NAME = { 1: 'Лавовый вайп', 2: 'Снежный вайп' };
const MIN = 60000, ALMATY = 5 * 3600e3, DAY = 864e5;
// проверка без ожидания:
//   ?wipe=demo&k=1|2&wlen=80 — вайп-серверы открыты сейчас, вайп через 20 с на wlen секунд, закрытие ещё через 40 с
//   ?wipe=fire / ?wipe=snow (&wago=минут) — вайп идёт уже wago минут; ?wipe=off — вайп-серверов нет
// в проверке считаем, что ты стоишь на вайп-сервере нужного вида (даже если играешь один)
const Q = new URLSearchParams(location.search);
let TEST = null;
if (Q.get('wipe') === 'demo') { const t = Date.now(), L = (+Q.get('wlen') || 80) * 1000; TEST = { open: t, start: t + 20000, end: t + 20000 + L, close: t + 60000 + L }; }
else if (Q.get('wipe') === 'fire' || Q.get('wipe') === 'snow') { const st = Date.now() - 1000 - (+Q.get('wago') || 0) * MIN; TEST = { open: st - 10 * MIN, start: st, end: st + 60 * MIN, close: st + 70 * MIN }; }
else if (Q.get('wipe') === 'off') TEST = { open: 0, start: 0, end: 0, close: 0 };
const FORCE = Q.get('wipe') === 'fire' ? 1 : Q.get('wipe') === 'snow' ? 2 : Q.get('wipe') === 'demo' ? (Q.get('k') === '0' ? 0 : +Q.get('k') === 2 ? 2 : 1) : 0; // k=0 — не притворяться, а зайти на вайп-сервер по-настоящему
// окна на сегодня (если 18:40 уже прошло — на завтра)
export function wipeDay(now = Date.now()) {
  if (TEST) return TEST;
  const a = new Date(now + ALMATY), base = Date.UTC(a.getUTCFullYear(), a.getUTCMonth(), a.getUTCDate()) - ALMATY;
  const at = (k, h, m) => base + k * DAY + (h * 60 + m) * MIN;
  const d = k => ({ open: at(k, 17, 20), start: at(k, 17, 30), end: at(k, 18, 30), close: at(k, 18, 40) });
  const t = d(0); return now < t.close ? t : d(1);
}
export const wipeOpen = (now = Date.now()) => { const d = wipeDay(now); return now >= d.open && now < d.close; };
export const wipeKindOf = key => (WIPE_SERVERS.find(w => w.key === key) || {}).kind || 0;

// ---------- колесо фортуны: бесплатно, раз в 5 минут ----------
export const WHEEL_CD = 5 * 60 * 1000;
export const PRIZES = [
  { t: 'admin', name: 'Админ Пэт', short: 'АДМИН ПЭТ', ch: 0.01, c: '#ff4dff' },
  { t: 'pet', name: 'Джунглевая обезьянка', short: 'ОБЕЗЬЯНКА', ch: 0.09, c: '#2ecc71', p: { b: 4, i: 0, r: 0, s: 1, a: 2800, a2: 4800 } },
  { t: 'coins', v: 100000, name: '100 000 монет', short: '100 000', ch: 0.30, c: '#2b8cff' },
  { t: 'coins', v: 2e6, name: '2 миллиона монет', short: '2 МЛН', ch: 0.25, c: '#ffd23f' },
  { t: 'coins', v: 3e6, name: '3 миллиона монет', short: '3 МЛН', ch: 0.17, c: '#ff9a1f' },
  { t: 'coins', v: 4e6, name: '4 миллиона монет', short: '4 МЛН', ch: 0.11, c: '#ff4a4a' },
  { t: 'coins', v: 5e6, name: '5 миллионов монет', short: '5 МЛН', ch: 0.07, c: '#7a4dff' },
];
export function rollPrize(rnd = Math.random) { let x = rnd(); for (let i = 0; i < PRIZES.length; i++) { x -= PRIZES[i].ch; if (x <= 0) return i; } return 2; }
// лицо колеса: одинаковые секторы, сектор k — по часовой стрелке от верха
export function drawWheelFace(x, S) {
  const n = PRIZES.length, R = S / 2, c = S / 2;
  x.clearRect(0, 0, S, S);
  x.fillStyle = '#5a2a00'; x.beginPath(); x.arc(c, c, R, 0, 7); x.fill();
  for (let k = 0; k < n; k++) {
    const a0 = -Math.PI / 2 + k * 2 * Math.PI / n, a1 = a0 + 2 * Math.PI / n, P = PRIZES[k];
    const g = x.createRadialGradient(c, c, R * 0.15, c, c, R * 0.95); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, P.c); g.addColorStop(1, shadeHex(P.c, -0.25));
    x.fillStyle = g; x.beginPath(); x.moveTo(c, c); x.arc(c, c, R * 0.94, a0, a1); x.closePath(); x.fill();
    x.strokeStyle = '#ffffff'; x.lineWidth = S * 0.008; x.stroke();
    x.save(); x.translate(c, c); x.rotate((a0 + a1) / 2);
    x.fillStyle = '#ffffff'; x.strokeStyle = 'rgba(0,0,0,0.55)'; x.lineWidth = S * 0.012; x.textAlign = 'right'; x.textBaseline = 'middle';
    const fs = S * (P.short.length > 8 ? 0.046 : 0.06); x.font = `900 ${fs}px Nunito, Arial, sans-serif`;
    x.strokeText(P.short, R * 0.86, 0); x.fillText(P.short, R * 0.86, 0);
    x.restore();
  }
  x.lineWidth = S * 0.03; x.strokeStyle = '#ffcc33'; x.beginPath(); x.arc(c, c, R * 0.955, 0, 7); x.stroke();
  const hg = x.createRadialGradient(c - R * 0.04, c - R * 0.04, 2, c, c, R * 0.16); hg.addColorStop(0, '#fff6c8'); hg.addColorStop(1, '#e0a800');
  x.fillStyle = hg; x.beginPath(); x.arc(c, c, R * 0.15, 0, 7); x.fill();
  x.fillStyle = '#ff4dff'; star(x, c, c, R * 0.1);
}
function star(x, cx, cy, r) { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); }
function shadeHex(h, k) { const c = new THREE.Color(h); c.offsetHSL(0, 0, k); return '#' + c.getHexString(); }

// 3D-колесо
const WHEEL_POS = new THREE.Vector3(0, 0, 9.5), HUB_Y = 4.3, WR = 2.6;
function makeWheel() {
  const g = new THREE.Group();
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024; drawWheelFace(cv.getContext('2d'), 1024);
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  const face = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.45, metalness: 0.05, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: 0.28 });
  const wheel = new THREE.Group(); wheel.position.y = HUB_Y; g.add(wheel);
  const f1 = new THREE.Mesh(new THREE.CircleGeometry(WR, 64), face); f1.position.z = 0.16; wheel.add(f1);
  const f2 = new THREE.Mesh(new THREE.CircleGeometry(WR, 64), face); f2.position.z = -0.16; f2.rotation.y = Math.PI; wheel.add(f2);
  const rimM = new THREE.MeshStandardMaterial({ color: '#ffcc33', roughness: 0.25, metalness: 0.8 });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(WR + 0.08, 0.16, 12, 72), rimM); wheel.add(rim);
  const side = new THREE.Mesh(new THREE.CylinderGeometry(WR, WR, 0.32, 64, 1, true), new THREE.MeshStandardMaterial({ color: '#b8860b', roughness: 0.4, metalness: 0.6 })); side.rotation.x = Math.PI / 2; wheel.add(side);
  // лампочки по ободу мигают
  const bA = new THREE.MeshBasicMaterial({ color: '#fff36b', toneMapped: false }), bB = new THREE.MeshBasicMaterial({ color: '#ff4a7a', toneMapped: false });
  const bulbG = new THREE.SphereGeometry(0.09, 8, 6);
  for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2; for (const z of [0.2, -0.2]) { const b = new THREE.Mesh(bulbG, k % 2 ? bA : bB); b.position.set(Math.cos(a) * (WR + 0.08), Math.sin(a) * (WR + 0.08), z); wheel.add(b); } }
  // подставка
  const stM = new THREE.MeshStandardMaterial({ color: '#7b52d6', roughness: 0.4, metalness: 0.3 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.2, 0.5, 32), stM); base.position.y = 0.25; g.add(base);
  const baseRing = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.06, 8, 48), new THREE.MeshBasicMaterial({ color: '#ff7bff', toneMapped: false })); baseRing.rotation.x = Math.PI / 2; baseRing.position.y = 0.5; g.add(baseRing);
  for (const sx of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.32, HUB_Y + 0.2, 0.5), stM); leg.position.set(sx * 0.9, HUB_Y / 2, 0); leg.rotation.z = sx * 0.2; g.add(leg);
  }
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.9, 16), rimM); axle.rotation.x = Math.PI / 2; axle.position.y = HUB_Y; g.add(axle);
  // стрелка сверху (на обе стороны)
  const ptr = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.8, 4), new THREE.MeshStandardMaterial({ color: '#ff2b4a', roughness: 0.3, metalness: 0.3, emissive: '#ff2b4a', emissiveIntensity: 0.4 }));
  ptr.rotation.z = Math.PI; ptr.position.set(0, HUB_Y + WR + 0.45, 0); g.add(ptr);
  const sign = textSprite('КОЛЕСО ФОРТУНЫ', '#fff36b', 2.4, 'rgba(123,40,180,0.95)'); sign.position.set(0, HUB_Y + WR + 1.5, 0); g.add(sign);
  const sign2 = textSprite('БЕСПЛАТНО!', '#ffffff', 1.4, 'rgba(46,170,90,0.95)'); sign2.position.set(0, HUB_Y + WR + 0.95 + 1.5, 0); g.add(sign2);
  // свет вокруг колеса
  const glow = new THREE.PointLight('#ffcc66', 25, 14, 2); glow.position.set(0, HUB_Y, 2.5); g.add(glow);
  g.userData = { wheel, bA, bB, glow, ptr };
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// ---------- менеджер вайпа ----------
// ctx: { W, scene, burst(pos, n, colors, sp), toast(text, big, color), camera }
export function createEvents(ctx) {
  const { W, scene } = ctx;
  const E = { theme: 0, shake: 0, wheel: null, wheelState: 'none', spin: null, active: null, banner: null, srv: 0 };
  // сугробы на снежном сервере: растут весь вайп, после 18:30 тают
  const snow = createSnowCover(scene);
  E.snow = snow;
  // на каком вайп-сервере стоим (0 — на обычном); при переходе мир меняется сразу, без анимации
  E.setServer = kind => { kind = kind | 0; if (kind !== E.srv) { E.srv = kind; E.jump = true; } };
  // высота снега под ногами (чтобы ходить по сугробам)
  E.groundAt = (x, z) => snow.heightAt(x, z);
  const LIGHT = {
    0: { hemi: ['#e8f6ff', '#6a9a4a'], sun: '#fff4e0', cloud: '#ffffff', cloudE: '#ffffff' },
    1: { hemi: ['#ffb48a', '#5a1a08'], sun: '#ffb070', cloud: '#5a4848', cloudE: '#ff5a1a' },
    2: { hemi: ['#eef6ff', '#b8d0f0'], sun: '#ffffff', cloud: '#ffffff', cloudE: '#dff0ff' },
  };
  const _c = new THREE.Color();
  let skyK = 0, skyTh = 0, skyTarget = 0, lightFrom = 0, lightTo = 0, lightK = 1;
  const groups = () => {
    const pens = []; for (const P of W.plots) pens.push({ obj: P.g, extra: [P.sign], h: 3 });
    const stalls = Object.values(W.stalls).map(o => ({ obj: o, h: 4.5 }));
    const boards = Object.values(W.boards).map(o => ({ obj: o, h: 7 }));
    return { pens, stalls: [...stalls, ...boards], walls: [{ obj: W.walls, h: 8 }] };
  };
  // крушение одной постройки и рост новой в теме th
  const anims = [];
  function crumble(item, th, delay, loud) {
    anims.push({ ...item, th, t: -delay, phase: 0, loud, rot: (Math.random() - 0.5) * 0.12, base: item.obj.position.y });
  }
  const DEBRIS = { 0: ['#9c9586', '#8b5a2b', '#b9b2a4', '#6a9a4a'], 1: ['#3a1a10', '#ff5a1f', '#ffd23f', '#1a0a06'], 2: ['#ffffff', '#cfeeff', '#8fd3ff', '#e6f2ff'] };
  function stepAnims(dt) {
    for (let i = anims.length - 1; i >= 0; i--) {
      const a = anims[i]; a.t += dt; if (a.t < 0) continue;
      const objs = [a.obj, ...(a.extra || [])];
      const pos = new THREE.Vector3(); a.obj.getWorldPosition(pos);
      if (a.phase === 0) { // трясётся
        for (const o of objs) { if (o.userData.bx === undefined) { o.userData.bx = o.position.x; o.userData.bz = o.position.z; o.userData.by = o.position.y; } o.position.x = o.userData.bx + (Math.random() - 0.5) * 0.12; o.position.z = o.userData.bz + (Math.random() - 0.5) * 0.12; }
        if (a.t > 0.55) { a.phase = 1; a.t = 0; if (a.loud) SFX.crash(a.loud); for (const o of objs) { o.position.x = o.userData.bx; o.position.z = o.userData.bz; } }
      } else if (a.phase === 1) { // уходит под землю, сыплются обломки
        const u = Math.min(1, a.t / 1.3), y = -(a.h + 0.6) * u * u;
        for (const o of objs) { o.position.y = o.userData.by + y; o.rotation.z = a.rot * u; }
        if (Math.random() < dt * 14) ctx.burst(pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 4, 0.3, (Math.random() - 0.5) * 4)), 6, DEBRIS[a.obj.userData.theme || 0], 3.5);
        if (u >= 1) { a.phase = 2; a.t = 0; for (const o of objs) setObjTheme(o, a.th); }
      } else if (a.phase === 2) { // вырастает новая
        if (a.t < 0.25) continue;
        const u = Math.min(1, (a.t - 0.25) / 1.1), e = 1 - Math.pow(1 - u, 3), over = Math.sin(u * Math.PI) * 0.25;
        for (const o of objs) { o.position.y = o.userData.by - (a.h + 0.6) * (1 - e) + over * (1 - u); o.rotation.z = a.rot * (1 - e); }
        if (a.t < 0.4 && a.loud) { SFX.rise(a.th, a.loud); a.loud = 0; }
        if (Math.random() < dt * 10) ctx.burst(pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 3, 0.5, (Math.random() - 0.5) * 3)), 5, DEBRIS[a.th], 3);
        if (u >= 1) { for (const o of objs) { o.position.set(o.userData.bx, o.userData.by, o.userData.bz); delete o.userData.bx; delete o.userData.by; delete o.userData.bz; o.rotation.z = 0; } anims.splice(i, 1); }
      }
    }
  }
  // весь сценарий перехода в тему th; instant — без анимации (зашёл посреди вайпа)
  let seq = null;
  function goTheme(th, instant) {
    const G = groups();
    if (instant) {
      for (const k in G) for (const it of G[k]) { setObjTheme(it.obj, th); (it.extra || []).forEach(o => setObjTheme(o, th)); }
      setDefaultTheme(th); setFlat(th); skyTh = th || skyTh; skyTarget = th ? 1 : 0; skyK = skyTarget; lightFrom = lightTo = th; lightK = 1;
      W.atmos.want = th; E.theme = th; return;
    }
    const from = E.theme; E.theme = th;
    seq = { t: 0, th, from, did: {} };
    ctx.toast(th === 1 ? 'ЛАВОВЫЙ ВАЙП! ВСЁ В МАГМЕ!' : th === 2 ? 'СНЕЖНЫЙ ВАЙП! ВСЁ ВО ЛЬДУ!' : 'Вайп закончился! Всё как раньше', 'big', th === 1 ? '#ff7a2a' : th === 2 ? '#7fd0ff' : '#7dffc6');
    showBanner(th);
    SFX.alarm(th); SFX.quake(2.2, 0.3); E.shake = 0.35;
  }
  function setFlat(th) { for (const m of W.flat) setObjTheme(m, th); setObjTheme(W.trees, th); }
  function stepSeq(dt) {
    if (!seq) return;
    const s = seq, d = s.did; s.t += dt;
    const G = groups();
    const once = (k, at, f) => { if (!d[k] && s.t >= at) { d[k] = 1; f(); } };
    once('pens', 0.9, () => { setDefaultTheme(s.th); G.pens.forEach((it, k) => crumble(it, s.th, k * 0.2, k === 0 ? 1 : 0)); E.shake = 0.25; });
    once('stalls', 3.0, () => { G.stalls.forEach((it, k) => crumble(it, s.th, k * 0.25, k === 0 ? 1 : 0)); E.shake = 0.3; });
    once('walls', 5.0, () => { G.walls.forEach(it => crumble(it, s.th, 0, 1.4)); SFX.quake(2.5, 0.4); E.shake = 0.5; });
    once('crack', 6.8, () => { W.crackCol.value.set(s.th === 1 ? '#ff6a00' : s.th === 2 ? '#9fe0ff' : '#3a2a1a'); W.crackE.value = s.th ? 2.4 : 0; SFX.quake(2.4, 0.35); SFX.cracks(s.th); E.shake = 0.4; lightFrom = s.from; lightTo = s.th; lightK = 0; skyTh = s.th || s.from; skyTarget = s.th ? 1 : 0; });
    if (s.t > 6.8 && s.t < 9.0) W.crack.value = Math.min(1, (s.t - 6.8) / 1.9);
    once('flip', 9.0, () => { setFlat(s.th); W.atmos.want = s.th; SFX.rise(s.th, 1.2); E.shake = 0.3; if (s.th === 1) SFX.noiseF(1.6, 0.3, 'bandpass', 500); });
    if (s.t > 9.0) W.crack.value = Math.max(0, 1 - (s.t - 9.0) / 0.8);
    once('wheel', 9.8, () => { if (s.th && E.wheelState === 'none') wheelFall(); if (!s.th) wheelLeave(); });
    if (s.t > 11) { W.crack.value = 0; seq = null; }
  }
  // перешли на другой сервер посреди анимации — ставим всё на места
  function resetAnims() {
    for (const a of anims) for (const o of [a.obj, ...(a.extra || [])]) {
      if (o.userData.bx !== undefined) { o.position.set(o.userData.bx, o.userData.by, o.userData.bz); delete o.userData.bx; delete o.userData.by; delete o.userData.bz; }
      o.rotation.z = 0;
    }
    anims.length = 0; seq = null; W.crack.value = 0;
  }
  // ---------- колесо ----------
  function wheelPlace() { const w = ensureWheel(); w.visible = true; w.position.y = 0; E.wheelState = 'here'; E.wv = 0; }
  function wheelHide() { if (E.wheel) { E.wheel.visible = false; E.wheelState = 'none'; E.spin = null; } }
  function ensureWheel() { if (!E.wheel) { E.wheel = makeWheel(); E.wheel.position.copy(WHEEL_POS); scene.add(E.wheel); } return E.wheel; }
  function wheelFall() { const w = ensureWheel(); w.visible = true; w.position.y = 140; E.wheelState = 'fall'; E.wv = 0; SFX.fall(); }
  function wheelLeave() { if (!E.wheel || E.wheelState === 'none') return; E.wheelState = 'leave'; E.wv = 0; SFX.rise(0, 1); }
  function stepWheel(dt) {
    const w = E.wheel; if (!w) return;
    const u = w.userData, t = performance.now() / 1000;
    const blink = Math.floor(t * 4) % 2; u.bA.color.set(blink ? '#fff36b' : '#ff4a7a'); u.bB.color.set(blink ? '#ff4a7a' : '#fff36b');
    if (E.wheelState === 'fall') {
      E.wv += 60 * dt; w.position.y = Math.max(0, w.position.y - E.wv * dt);
      if (Math.random() < 0.8) ctx.burst(w.position.clone().add(new THREE.Vector3(0, 2, 0)), 4, E.theme === 2 ? ['#ffffff', '#bfe8ff'] : ['#ffd23f', '#ff5a1f', '#ffffff'], 2);
      if (w.position.y <= 0) { E.wheelState = 'here'; SFX.boom(); E.shake = 0.8; ctx.burst(w.position.clone().add(new THREE.Vector3(0, 0.4, 0)), 90, E.theme === 2 ? ['#ffffff', '#cfeeff', '#8fd3ff'] : ['#ff5a1f', '#ffd23f', '#3a1a10', '#ffffff'], 9); ctx.toast('Колесо фортуны прилетело! Крути бесплатно!', 'big', '#ffd23f'); }
    } else if (E.wheelState === 'leave') {
      E.wv += 30 * dt; w.position.y += E.wv * dt; if (w.position.y > 160) { E.wheelState = 'none'; w.visible = false; }
    }
    if (E.spin) {
      const sp = E.spin; sp.t += dt; const k = Math.min(1, sp.t / sp.d), e = 1 - Math.pow(1 - k, 4);
      u.wheel.rotation.z = sp.a0 + (sp.a1 - sp.a0) * e;
      if (k >= 1) E.spin = null;
    }
    u.glow.intensity = 18 + Math.sin(t * 3) * 6;
  }
  // повернуть 3D-колесо так, чтобы под стрелкой оказался сектор idx
  E.spinTo = (idx, dur) => {
    const w = ensureWheel(), n = PRIZES.length, cur = w.userData.wheel.rotation.z;
    // сектор k занимает от k до k+1 по часовой от верха; поворот колеса по часовой — это минус по z
    const want = (idx + 0.2 + Math.random() * 0.6) * (2 * Math.PI / n);
    let a1 = want; while (a1 < cur + Math.PI * 2 * 5) a1 += Math.PI * 2;
    E.spin = { t: 0, d: dur, a0: cur, a1 };
    return { a0: cur, a1 };
  };
  E.wheelHere = () => E.wheelState === 'here';
  E.wheelPos = WHEEL_POS;
  E.wheelObj = () => E.wheel;

  // ---------- баннер вверху и обратный отсчёт ----------
  function showBanner(th) { E.bannerT = 4; E.bannerTh = th; }
  let ambT = 0, last = 0;
  E.update = (dt) => {
    const now = Date.now(), d = wipeDay(now), kind = FORCE || E.srv;
    const act = !!kind && now >= d.start && now < d.end, th = act ? kind : 0;
    E.day = d; E.kind = kind; E.active = act ? { kind, start: d.start, end: d.end } : null;
    // сугробы: за час вайпа вырастают, за 10 минут до закрытия сервера тают
    let sk = 0;
    // (снег начинает ложиться после обрушения — через 12 секунд)
    if (kind === 2) { const s0 = d.start + 12000; if (act) sk = (now - s0) / (d.end - s0); else if (now >= d.end && now < d.close) sk = 1 - (now - d.end) / (d.close - d.end); }
    snow.set(sk);
    if (!E.started || E.jump) {
      const first = !E.started; E.started = true; E.jump = false;
      resetAnims();
      if (first || th !== E.theme) goTheme(th, true);
      if (th) { wheelPlace(); ctx.toast(WIPE_NAME[th] + ' идёт! Крути колесо фортуны в центре', 'big', th === 1 ? '#ff7a2a' : '#7fd0ff'); }
      else wheelHide();
    }
    else if (th !== E.theme && !seq && !anims.length) goTheme(th, false);
    stepSeq(dt); stepAnims(dt); stepWheel(dt);
    // небо и свет плавно
    skyK += ((skyTarget) - skyK) * Math.min(1, dt * 0.6); setSkyTheme(skyTh, skyK);
    const sKey = skyTh + ':' + skyK.toFixed(3);
    if (sKey !== E.skyKey) { E.skyKey = sKey; W.setAltitude(W.alt || 0); }
    if (lightK < 1) { lightK = Math.min(1, lightK + dt / 2.5); }
    const A = LIGHT[lightFrom], B = LIGHT[lightTo];
    W.hemi.color.copy(_c.set(A.hemi[0])).lerp(new THREE.Color(B.hemi[0]), lightK); W.hemi.groundColor.set(A.hemi[1]).lerp(new THREE.Color(B.hemi[1]), lightK);
    W.sun.color.set(A.sun).lerp(new THREE.Color(B.sun), lightK);
    if (W.cloudMat) { W.cloudMat.color.set(A.cloud).lerp(new THREE.Color(B.cloud), lightK); W.cloudMat.emissive.set(A.cloudE).lerp(new THREE.Color(B.cloudE), lightK); }
    E.shake = Math.max(0, E.shake - dt * 0.5);
    if (E.bannerT > 0) E.bannerT -= dt;
    ambT -= dt; if (ambT <= 0 && E.theme) { ambT = E.theme === 1 ? 0.9 : 2.6; SFX.ambient(E.theme); }
  };
  // текст для полоски вверху экрана
  E.status = () => {
    const now = Date.now(), d = E.day || wipeDay(now), kind = E.kind;
    if (kind) { // стоим на вайп-сервере
      if (now < d.start) return { kind: 0, nk: kind, text: `${WIPE_NAME[kind]} через ${mmss(d.start - now)}` };
      if (now < d.end) return { kind, text: `${WIPE_NAME[kind]} · ещё ${mmss(d.end - now)}` };
      if (now < d.close) return { kind: 0, nk: kind, text: `Вайп закончился · сервер закроется через ${mmss(d.close - now)}` };
      return null;
    }
    // на обычном сервере — зовём на вайп-серверы (нажми на полоску — откроется список серверов)
    if (now >= d.open && now < d.close) return { kind: 0, nk: 3, click: 1, text: now < d.start ? `Вайп-серверы открыты! Вайп через ${mmss(d.start - now)}` : now < d.end ? `Идут вайпы — лавовый и снежный! Нажми, чтобы зайти` : `Вайп-серверы закроются через ${mmss(d.close - now)}` };
    if (d.open > now && d.open - now < 3600e3) return { kind: 0, nk: 3, text: `Вайп-серверы откроются через ${mmss(d.open - now)}` };
    return null;
  };
  return E;
}
function mmss(ms) { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(ss).padStart(2, '0'); }
export { RB };
