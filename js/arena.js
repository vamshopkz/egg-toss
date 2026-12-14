// Арена — отдельный сервер для боёв питомцами. Сначала ты на своей арене один,
// потом наверху выбираешь 1×1, 2×2, 3×3 или 4×4 и зовёшь игроков (или ботов).
// Хозяева сидят на лавочках (синие — с одной стороны, красные — с другой), а дерутся их питомцы.
// Бой считается одинаково у всех: хозяин арены присылает питомцев, их силу и «зерно» случайности.
import * as THREE from 'three';
import * as D from './data.js?v=1.15.0';
import * as M from './models.js?v=1.15.0';

export const AR_KEY = 'arena', AR_NAME = 'Арена';
export const isArena = k => k === AR_KEY || (typeof k === 'string' && /^ar-[a-z0-9]{4,20}$/.test(k));
export const ARENA = { x: 0, z: -700, r: 15.5, fight: 11 };
export const TEAM = [{ name: 'Синие', c: '#2b8cff', d: '#1a5fb8' }, { name: 'Красные', c: '#ff4a4a', d: '#b82020' }];
export const PETS_MAX = 5; // сколько питомцев берёт в бой каждый игрок
const SEAT_X = [-4.5, -1.5, 1.5, 4.5], BENCH_Z = 12.4;
const PI = Math.PI;

function canvasTex(w, h, draw, rep) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
const rnd0 = (s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; })(12345);

export function createArena(scene) {
  const A0 = ARENA, g = new THREE.Group(); g.position.set(A0.x, 0, A0.z); g.visible = false; scene.add(g);
  const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
  // трава вокруг, чтобы до горизонта не было пустоты
  const grass = new THREE.Mesh(new THREE.CircleGeometry(90, 48), std('#6cc04a', { roughness: 1 })); grass.rotation.x = -PI / 2; grass.position.y = -0.02; grass.receiveShadow = true; g.add(grass);
  // песок арены
  const sand = canvasTex(512, 512, (x, w, h) => {
    x.fillStyle = '#ecd29a'; x.fillRect(0, 0, w, h);
    for (let k = 0; k < 2600; k++) { x.fillStyle = `rgba(${150 + rnd0() * 60},${110 + rnd0() * 50},${60 + rnd0() * 40},${0.12 + rnd0() * 0.15})`; x.fillRect(rnd0() * w, rnd0() * h, 2 + rnd0() * 3, 2 + rnd0() * 3); }
  }, [6, 6]);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(A0.r, 64), std('#ffffff', { map: sand, roughness: 1 })); floor.rotation.x = -PI / 2; floor.receiveShadow = true; g.add(floor);
  const line = new THREE.Mesh(new THREE.RingGeometry(A0.fight - 0.12, A0.fight + 0.12, 80), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 })); line.rotation.x = -PI / 2; line.position.y = 0.02; g.add(line);
  const mid = new THREE.Mesh(new THREE.RingGeometry(1.6, 1.85, 48), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 })); mid.rotation.x = -PI / 2; mid.position.y = 0.02; g.add(mid);
  // половинки поля в цветах команд
  for (const [t, z] of [[0, -1], [1, 1]]) {
    const half = new THREE.Mesh(new THREE.CircleGeometry(A0.fight - 0.15, 48, z < 0 ? PI : 0, PI), new THREE.MeshBasicMaterial({ color: TEAM[t].c, transparent: true, opacity: 0.13, depthWrite: false }));
    half.rotation.x = -PI / 2; half.position.y = 0.015; g.add(half);
  }
  // каменная стенка и трибуны ступеньками
  const stone = std('#c9b8a0', { roughness: 0.9 });
  const prof = [[A0.r, 0], [A0.r, 2.2], [17, 2.2], [17, 3.4], [18.5, 3.4], [18.5, 4.6], [20, 4.6], [20, 5.8], [22, 5.8], [22, 0]].map(([r, y]) => new THREE.Vector2(r, y));
  const stands = new THREE.Mesh(new THREE.LatheGeometry(prof, 72), new THREE.MeshStandardMaterial({ color: '#c9b8a0', roughness: 0.9, side: THREE.DoubleSide }));
  stands.castShadow = false; stands.receiveShadow = true; g.add(stands);
  const capMat = std('#e8dcc8');
  const cap = new THREE.Mesh(new THREE.TorusGeometry(A0.r, 0.18, 6, 72), capMat); cap.rotation.x = PI / 2; cap.position.y = 2.2; g.add(cap);
  // на трибунах — разноцветные «зрители»-флажки
  const fanCols = ['#ff4a4a', '#2b8cff', '#ffd23f', '#2ecc71', '#ff7bff', '#ff8a1c'];
  const fanGeo = new THREE.SphereGeometry(0.28, 8, 6), fanMats = fanCols.map(c => std(c, { roughness: 0.6 }));
  for (let row = 0; row < 3; row++) {
    const r = 17.7 + row * 1.5, y = 2.2 + row * 1.2 + 0.45, n = 46 + row * 6;
    for (let k = 0; k < n; k++) {
      if (rnd0() < 0.35) continue;
      const a = k / n * PI * 2 + rnd0() * 0.05, m = new THREE.Mesh(fanGeo, fanMats[Math.floor(rnd0() * fanMats.length)]);
      m.position.set(Math.cos(a) * r, y + rnd0() * 0.1, Math.sin(a) * r); m.scale.set(1, 1.25, 1); g.add(m);
    }
  }
  // флаги по кругу
  const pole = std('#8a6a40');
  for (let k = 0; k < 12; k++) {
    const a = k / 12 * PI * 2 + PI / 12, x = Math.cos(a) * 22.3, z = Math.sin(a) * 22.3;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4, 6), pole); p.position.set(x, 7.8, z); g.add(p);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9), new THREE.MeshStandardMaterial({ color: k % 2 ? TEAM[0].c : TEAM[1].c, side: THREE.DoubleSide })); f.position.set(x + Math.cos(a + PI / 2) * 0.7, 9.3, z + Math.sin(a + PI / 2) * 0.7); f.rotation.y = -a; g.add(f);
  }
  // лавочки: синие — на севере (z < 0), красные — на юге (z > 0)
  const wood = std('#a8743f', { roughness: 0.7 }), woodD = std('#7a4a1f');
  const benches = [];
  for (const t of [0, 1]) {
    const sz = t === 0 ? -1 : 1, bz = sz * BENCH_Z;
    const bg = new THREE.Group(); bg.position.set(0, 0, bz); g.add(bg);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.16, 0.9), wood); seat.position.y = 0.5; seat.castShadow = true; bg.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.9, 0.12), wood); back.position.set(0, 1.0, sz * 0.42); bg.add(back);
    for (const lx of [-5.8, -2, 2, 5.8]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.5, 0.8), woodD); l.position.set(lx, 0.25, 0); bg.add(l); }
    const cush = std(TEAM[t].c, { roughness: 0.6 });
    for (const sx of SEAT_X) { const c = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.7), cush); c.position.set(sx, 0.62, 0); bg.add(c); }
    const ban = M.textSprite(TEAM[t].name.toUpperCase(), '#ffffff', 2.4, TEAM[t].c); ban.position.set(0, 3.2, sz * 0.9); bg.add(ban);
    benches.push(bg);
  }
  // выход — ворота на восточной стороне
  const gate = new THREE.Group(); gate.position.set(A0.r - 0.2, 0, 0); gate.rotation.y = -PI / 2; g.add(gate);
  for (const sx of [-1.6, 1.6]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.5, 3.4, 0.6), capMat); c.position.set(sx, 1.7, 0); gate.add(c); }
  const lint = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.5, 0.6), capMat); lint.position.y = 3.4; gate.add(lint);
  const door = new THREE.Mesh(new THREE.BoxGeometry(2.7, 3.1, 0.2), std('#7a4a1f')); door.position.set(0, 1.55, 0.1); gate.add(door);
  const gs = M.textSprite('ВЫХОД', '#ffffff', 1.2, 'rgba(30,156,82,0.95)'); gs.position.set(0, 4.3, 0.4); gate.add(gs);

  // стрелочки до лавочки: полоса со стрелками, которые бегут вперёд
  const arrowTex = canvasTex(128, 128, (x, w, h) => {
    x.clearRect(0, 0, w, h); x.fillStyle = '#ffe14d'; x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = 8; x.lineJoin = 'round';
    x.beginPath(); x.moveTo(w * 0.5, h * 0.12); x.lineTo(w * 0.9, h * 0.55); x.lineTo(w * 0.66, h * 0.55); x.lineTo(w * 0.66, h * 0.88); x.lineTo(w * 0.34, h * 0.88); x.lineTo(w * 0.34, h * 0.55); x.lineTo(w * 0.1, h * 0.55); x.closePath(); x.stroke(); x.fill();
  }, [1, 1]);
  const pathM = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: arrowTex, transparent: true, depthWrite: false, toneMapped: false }));
  pathM.rotation.x = -PI / 2; pathM.position.y = 0.06; pathM.visible = false; pathM.renderOrder = 2; scene.add(pathM);
  const ringM = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.8, 32), new THREE.MeshBasicMaterial({ color: '#ffe14d', transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }));
  ringM.rotation.x = -PI / 2; ringM.position.y = 0.07; ringM.visible = false; scene.add(ringM);

  const A = { g, benches };
  A.center = new THREE.Vector3(A0.x, 0, A0.z);
  A.spot = (s) => s === 'spawn' ? new THREE.Vector3(A0.x, 0, A0.z + 6) : s === 'exit' ? new THREE.Vector3(A0.x + A0.r - 2.2, 0, A0.z) : A.center.clone();
  // место на лавочке: где сидеть и куда подойти
  A.seat = (tm, k) => new THREE.Vector3(A0.x + SEAT_X[k % 4], 0, A0.z + (tm === 0 ? -1 : 1) * BENCH_Z);
  A.seatApproach = (tm, k) => new THREE.Vector3(A0.x + SEAT_X[k % 4], 0, A0.z + (tm === 0 ? -1 : 1) * (BENCH_Z - 1.15));
  A.seatRy = tm => tm === 0 ? 0 : PI; // сидят лицом к середине
  A.near = p => Math.hypot(p.x - A0.x - (A0.r - 2.2), p.z - A0.z) < 3 ? 'arexit' : null;
  A.collide = (p, r = 0.45) => {
    let x = p.x - A0.x, z = p.z - A0.z;
    for (const t of [0, 1]) { const bz = (t === 0 ? -1 : 1) * BENCH_Z, dx = x, dz = z - bz, ox = 6.2 + r - Math.abs(dx), oz = 0.5 + r - Math.abs(dz); if (ox > 0 && oz > 0) { if (ox < oz) x += Math.sign(dx || 1) * ox; else z += Math.sign(dz || 1) * oz; } }
    const d = Math.hypot(x, z), m = A0.r - 0.7; if (d > m) { x *= m / d; z *= m / d; }
    p.x = x + A0.x; p.z = z + A0.z;
  };
  // камера не уходит в трибуны: подъезжает ближе по той же линии
  A.clampCam = (v, look) => {
    const R = A0.r - 0.6, dx = v.x - A0.x, dz = v.z - A0.z, d = Math.hypot(dx, dz);
    if (d > R && v.y < 9) { const lx = look.x - A0.x, lz = look.z - A0.z, ex = dx - lx, ez = dz - lz; let lo = 0, hi = 1; for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2; if (Math.hypot(lx + ex * m, lz + ez * m) > R) hi = m; else lo = m; } const t = Math.max(0.25, lo); v.set(look.x + (v.x - look.x) * t, look.y + (v.y - look.y) * t + (1 - t) * 2.5, look.z + (v.z - look.z) * t); }
    v.y = Math.max(0.6, v.y);
  };
  A.path = (from, to) => {
    if (!from) { pathM.visible = false; ringM.visible = false; return; }
    const dx = to.x - from.x, dz = to.z - from.z, L = Math.hypot(dx, dz);
    ringM.visible = true; ringM.position.set(to.x, 0.07, to.z);
    if (L < 0.6) { pathM.visible = false; return; }
    pathM.visible = true; pathM.position.set((from.x + to.x) / 2, 0.06, (from.z + to.z) / 2);
    pathM.rotation.set(-PI / 2, 0, Math.atan2(-dx, -dz) + PI); pathM.scale.set(0.9, L, 1);
    arrowTex.repeat.set(1, L / 0.9);
  };
  let tt = 0;
  A.update = (dt) => { tt += dt; arrowTex.offset.y = -tt * 1.6; ringM.material.opacity = 0.6 + Math.sin(tt * 5) * 0.3; ringM.scale.setScalar(1 + Math.sin(tt * 5) * 0.08); };
  // боты на лавочках (их видят все — хозяин присылает список)
  const bots = new Map();
  A.syncBots = (roster) => {
    const want = new Set();
    for (const r of roster || []) if (r.bot) {
      want.add(r.id);
      if (!bots.has(r.id)) { const o = M.makeCharacter(r.sh || '#9aa1b2'); const lb = M.textSprite(r.n, '#fff36b', 0.9); lb.position.y = 2.15; o.add(lb); scene.add(o); bots.set(r.id, o); }
      const o = bots.get(r.id), s = A.seat(r.tm, r.seat); o.position.set(s.x, -0.15, s.z); o.rotation.y = A.seatRy(r.tm); M.animateCharacter(o, 0.016, 4);
    }
    for (const [id, o] of bots) if (!want.has(id)) { scene.remove(o); bots.delete(id); }
  };
  A.show = on => { g.visible = on; if (!on) { A.path(null); A.syncBots([]); } };
  return A;
}

// ---------- сила питомца в бою: из дохода (логарифм, чтобы бой был не мгновенный) ----------
export function petPower(p) {
  const inc = D.petIncome(p), s = Math.log10(inc + 10);
  const k = Math.pow(s, 1.6);
  return { hp: Math.round(60 * k), at: Math.max(1, Math.round(9 * k)) };
}

// случайность, одинаковая у всех игроков (по «зерну» от хозяина арены)
function mulberry(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const DT = 1 / 30, SPD = 3.2, RANGE = 1.5, CD = 1.0, TMAX = 120;
// units: [{tm, hp, at, ...}] — только числа, без картинок
export class Battle {
  constructor(units, seed) {
    this.rnd = mulberry(seed >>> 0); this.t = 0; this.done = false; this.win = -1; this.ev = [];
    const byTeam = [[], []]; units.forEach((u, k) => byTeam[u.tm].push(k));
    this.u = units.map((u, k) => ({ k, tm: u.tm, hp: u.hp, max: u.hp, at: u.at, x: 0, z: 0, cd: 0.4 + (k % 5) * 0.12, alive: true, tgt: -1, moving: false }));
    for (const t of [0, 1]) {
      const list = byTeam[t], per = 7;
      list.forEach((k, j) => { const row = Math.floor(j / per), inRow = Math.min(per, list.length - row * per), col = j % per; const U = this.u[k]; U.x = (col - (inRow - 1) / 2) * 1.5; U.z = (t === 0 ? -1 : 1) * (5.5 + row * 1.5); });
    }
  }
  step() {
    if (this.done) return;
    const U = this.u;
    for (const u of U) {
      if (!u.alive) continue;
      u.cd = Math.max(0, u.cd - DT);
      let best = -1, bd = 1e18;
      for (const v of U) if (v.alive && v.tm !== u.tm) { const dx = v.x - u.x, dz = v.z - u.z, d2 = dx * dx + dz * dz; if (d2 < bd) { bd = d2; best = v.k; } }
      u.tgt = best; if (best < 0) { u.moving = false; continue; }
      const v = U[best], d = Math.sqrt(bd);
      if (d > RANGE) { u.moving = true; u.x += (v.x - u.x) / d * SPD * DT; u.z += (v.z - u.z) / d * SPD * DT; }
      else {
        u.moving = false;
        if (u.cd <= 0) {
          u.cd = CD;
          const crit = this.rnd() < 0.12, dmg = Math.max(1, Math.round(u.at * (0.85 + 0.3 * this.rnd()) * (crit ? 2 : 1)));
          v.hp -= dmg; this.ev.push({ a: u.k, b: v.k, dmg, crit });
          if (v.hp <= 0) { v.hp = 0; v.alive = false; this.ev.push({ die: v.k }); }
        }
      }
    }
    // не залезают друг в друга
    for (let i = 0; i < U.length; i++) { const a = U[i]; if (!a.alive) continue; for (let j = i + 1; j < U.length; j++) { const b = U[j]; if (!b.alive) continue; const dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz; if (d2 < 0.81 && d2 > 1e-9) { const d = Math.sqrt(d2), o = (0.9 - d) / 2, nx = dx / d, nz = dz / d; a.x -= nx * o; a.z -= nz * o; b.x += nx * o; b.z += nz * o; } } }
    for (const u of U) { const d = Math.sqrt(u.x * u.x + u.z * u.z), m = ARENA.fight - 0.5; if (d > m) { u.x *= m / d; u.z *= m / d; } }
    this.t += DT;
    const alive = [0, 0], hpf = [0, 0];
    for (const u of U) { if (u.alive) alive[u.tm]++; hpf[u.tm] += u.hp / u.max; }
    if (!alive[0] || !alive[1] || this.t >= TMAX) { this.done = true; this.win = !alive[1] ? 0 : !alive[0] ? 1 : hpf[0] >= hpf[1] ? 0 : 1; }
  }
}

// ---------- бой на экране: питомцы, полоски жизни, удары ----------
// spec: [{o, tm, p (питомец), hp, at}], hooks: { float(text, pos, cls), burst(pos, colors) }
export function createFight(arena, scene, spec, seed, hooks) {
  const B = new Battle(spec.map(s => ({ tm: s.tm, hp: s.hp, at: s.at })), seed);
  const root = new THREE.Group(); root.position.copy(arena.center); scene.add(root);
  const ringG = new THREE.RingGeometry(0.5, 0.7, 24), ringMats = TEAM.map(T => new THREE.MeshBasicMaterial({ color: T.c, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }));
  const barBg = new THREE.SpriteMaterial({ color: '#1b1b22', transparent: true, opacity: 0.75, depthTest: false });
  const view = spec.map((s, k) => {
    const g = new THREE.Group(), pet = M.makePet(s.p), sc = s.p.i < 0 ? 1.25 : 1;
    pet.scale.setScalar(sc); pet.position.y = pet.userData.hover * sc; g.add(pet);
    const ring = new THREE.Mesh(ringG, ringMats[s.tm]); ring.rotation.x = -PI / 2; ring.position.y = 0.04; g.add(ring);
    const h = (pet.userData.h + pet.userData.hover) * sc + 0.45;
    const bg = new THREE.Sprite(barBg); bg.scale.set(1.1, 0.16, 1); bg.position.y = h; bg.renderOrder = 5; g.add(bg);
    const fill = new THREE.Sprite(new THREE.SpriteMaterial({ color: TEAM[s.tm].c, depthTest: false })); fill.scale.set(1.04, 0.11, 1); fill.position.y = h; fill.renderOrder = 6; g.add(fill);
    const u = B.u[k]; g.position.set(u.x, 0, u.z); g.rotation.y = s.tm === 0 ? 0 : PI;
    root.add(g);
    return { g, pet, fill, h, sc, lunge: 0, hit: 0, dead: 0, px: u.x, pz: u.z };
  });
  let acc = 0, started = false, t0 = 0;
  const F = { B, spec, done: false, win: -1 };
  F.start = () => { started = true; };
  F.update = (dt, time) => {
    if (started && !B.done) { acc += Math.min(dt, 0.25); while (acc >= DT && !B.done) { view.forEach((v, k) => { v.px = B.u[k].x; v.pz = B.u[k].z; }); B.step(); acc -= DT; } }
    const a = started && !B.done ? acc / DT : 1;
    for (const e of B.ev.splice(0)) {
      if (e.die !== undefined) { const v = view[e.die]; v.dead = 0.001; hooks.burst(root.localToWorld(v.g.position.clone()).setY(0.7), ['#ffffff', TEAM[spec[e.die].tm].c, '#ffd23f']); continue; }
      const va = view[e.a], vb = view[e.b]; va.lunge = 0.25; vb.hit = 0.2;
      hooks.float((e.crit ? 'КРИТ! ' : '-') + D.fmt(e.dmg), root.localToWorld(vb.g.position.clone()).setY(vb.h + 0.3), e.crit ? 'crit' : 'dmg');
    }
    view.forEach((v, k) => {
      const u = B.u[k];
      if (v.dead > 0) { v.dead += dt; const s = Math.max(0, 1 - v.dead / 0.45); v.g.scale.setScalar(s); if (s <= 0) v.g.visible = false; return; }
      const x = v.px + (u.x - v.px) * a, z = v.pz + (u.z - v.pz) * a;
      v.g.position.set(x, 0, z);
      if (u.tgt >= 0) { const T = B.u[u.tgt]; let want = Math.atan2(T.x - x, T.z - z), dr = want - v.g.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); v.g.rotation.y += dr * Math.min(1, dt * 10); }
      // удар — прыжок вперёд, попадание — питомец вздрагивает
      if (v.lunge > 0) { v.lunge -= dt; const s = Math.sin((1 - v.lunge / 0.25) * PI); v.pet.position.z = s * 0.45; v.pet.position.y = v.pet.userData.hover * v.sc + s * 0.25; }
      else { v.pet.position.z = 0; v.pet.position.y = v.pet.userData.hover * v.sc + (u.moving ? Math.abs(Math.sin(time * 12 + k)) * 0.12 : 0); }
      if (v.hit > 0) { v.hit -= dt; v.pet.scale.setScalar(v.sc * (1 + Math.sin(v.hit / 0.2 * PI) * 0.15)); } else v.pet.scale.setScalar(v.sc);
      // полоска жизни: левый край на месте, правый уезжает
      const f = Math.max(0.001, u.hp / u.max); v.fill.scale.x = 1.04 * f; v.fill.center.set(1 / (2 * f), 0.5);
      // победители прыгают от радости
      if (B.done && u.alive && u.tm === B.win) v.pet.position.y = v.pet.userData.hover * v.sc + Math.abs(Math.sin(time * 7 + k)) * 0.5;
    });
    if (B.done && !F.done) { F.done = true; F.win = B.win; }
  };
  F.dispose = () => { scene.remove(root); ringG.dispose(); };
  F.alive = () => { const n = [0, 0]; B.u.forEach(u => { if (u.alive) n[u.tm]++; }); return n; };
  return F;
}
