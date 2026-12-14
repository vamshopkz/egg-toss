// Аукцион — отдельный сервер. Заходишь — и ты в большом доме на 101 этаж (загонов там нет).
// 1-й этаж — питомцы без ауры, дальше по этажу на каждый вид ауры (100 видов: от Бумажной до Админской).
// На этаже продаются все питомцы: каждое яйцо, обычные / изумрудные / золотые / алмазные и Админ Пэт —
// со всеми 100 вариантами ауры этого вида. Цена = доход в секунду × 1000.
// Зал на всех этажах один и тот же, при поездке на лифте меняются цвета, вывески и питомцы на витринах.
import * as THREE from 'three';
import * as D from './data.js?v=1.14.0';
import * as M from './models.js?v=1.14.0';

export const AUC_KEY = 'auction', AUC_NAME = 'Аукцион', AUC_MAX = 30;
export const FLOORS = 1 + D.AURA_KINDS.length; // 101
export const HOUSE = { x: 0, z: 700, hw: 18, hd: 14, h: 9 }; // далеко за закрытой зоной: снаружи ничего не видно
export function floorInfo(f) {
  f = Math.max(1, Math.min(FLOORS, f | 0));
  if (f === 1) return { f, kind: -1, name: 'Без ауры', c: ['#f2c46b', '#c98a3a'] };
  const K = D.AURA_KINDS[f - 2];
  return { f, kind: f - 2, name: K.n + ' аура', c: K.c, rb: K.rb };
}
export const auraIdx = (kind, v) => kind < 0 ? -1 : kind * D.AURA_VARS + v;
export const ADMIN_B = 24;

const PI = Math.PI;
function canvasTex(w, h, draw, rep) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
// пол — мраморные плитки в шахматку, цвет второй плитки — цвет ауры этажа
function floorTex(c) {
  return canvasTex(512, 512, (x, w) => {
    const s = w / 2;
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? c : '#fbf6ec'; x.fillRect(i * s, j * s, s, s); }
    x.globalAlpha = 0.12; x.strokeStyle = '#8a7a60'; x.lineWidth = 2;
    for (let k = 0; k < 14; k++) { x.beginPath(); let px = Math.random() * w, py = Math.random() * w; x.moveTo(px, py); for (let q = 0; q < 5; q++) { px += (Math.random() - 0.5) * 120; py += Math.random() * 90; x.lineTo(px, py); } x.stroke(); }
    x.globalAlpha = 1; x.strokeStyle = 'rgba(120,100,70,.35)'; x.lineWidth = 3; x.strokeRect(0, 0, w, w); x.beginPath(); x.moveTo(s, 0); x.lineTo(s, w); x.moveTo(0, s); x.lineTo(w, s); x.stroke();
  }, [9, 7]);
}
// стены — панели с золотыми рамками, внизу тёмная полоса
function wallTex() {
  return canvasTex(512, 512, (x, w, h) => {
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, h * 0.78, w, h * 0.22);
    x.strokeStyle = 'rgba(180,130,40,.7)'; x.lineWidth = 8;
    x.strokeRect(40, 40, w / 2 - 70, h * 0.66); x.strokeRect(w / 2 + 30, 40, w / 2 - 70, h * 0.66);
    x.fillStyle = 'rgba(180,130,40,.8)'; x.fillRect(0, h * 0.77, w, 10);
  }, [6, 1]);
}
// большая вывеска над стойкой: «ЭТАЖ 37» и вид ауры
function signTex(F) {
  return canvasTex(1024, 360, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, w, 0);
    if (F.rb) ['#ff4a4a', '#ffb800', '#2ecc71', '#2b8cff', '#b24dff'].forEach((c, k) => g.addColorStop(k / 4, c));
    else { g.addColorStop(0, F.c[0]); g.addColorStop(1, F.c[1]); }
    x.fillStyle = '#2a1a0a'; roundRect(x, 0, 0, w, h, 40); x.fill();
    x.fillStyle = g; roundRect(x, 14, 14, w - 28, h - 28, 30); x.fill();
    x.fillStyle = 'rgba(0,0,0,.28)'; roundRect(x, 14, 14, w - 28, h - 28, 30); x.fill();
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    const txt = (t, y, fs) => { x.font = `900 ${fs}px Nunito, Arial, sans-serif`; x.lineWidth = fs / 6; x.strokeStyle = 'rgba(0,0,0,.6)'; x.strokeText(t, w / 2, y); x.fillStyle = '#ffffff'; x.fillText(t, w / 2, y); };
    txt('ЭТАЖ ' + F.f, h * 0.36, 130);
    txt(F.kind < 0 ? 'Питомцы без ауры' : F.name + ' — все 100 видов', h * 0.76, 62);
  });
}
function roundRect(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }

// где стоят витрины: 8 по бокам от ковра и большая в углу у стойки — для Админ Пэта
const PEDS = [[-13, -5], [-7.5, -5], [7.5, -5], [13, -5], [-13, 2], [-7.5, 2], [7.5, 2], [13, 2]];
const ADMIN_PED = [-11.5, -9.4];
const DESK = { x: 0, z: -11.6, hw: 4.2, hd: 0.9 };
const LIFT = { x: -17.6, z: 0 }, EXIT = { x: 17.6, z: 0 };
export const SPOTS = { desk: [0, -9.4], lift: [-15.4, 0], exit: [15.4, 0], spawn: [0, 9], arrive: [-12.6, 0] };

export function createHouse(scene) {
  const H = HOUSE, g = new THREE.Group(); g.position.set(H.x, 0, H.z); g.visible = false; scene.add(g);
  const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, ...o });
  const gold = std('#d9a520', { metalness: 0.6, roughness: 0.3 });
  const add = (m, cast = false) => { m.castShadow = cast; m.receiveShadow = true; g.add(m); return m; };
  // пол, стены, потолок
  const floorMat = std('#ffffff', { roughness: 0.3, metalness: 0.05 });
  const fl = add(new THREE.Mesh(new THREE.PlaneGeometry(H.hw * 2, H.hd * 2), floorMat)); fl.rotation.x = -PI / 2; fl.position.y = 0.05;
  const wallMat = std('#ffffff', { map: wallTex(), roughness: 0.8 });
  const wall = (w, x, z, ry) => { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(w, H.h), wallMat)); m.position.set(x, H.h / 2, z); m.rotation.y = ry; return m; };
  wall(H.hw * 2, 0, -H.hd, 0); wall(H.hw * 2, 0, H.hd, PI); wall(H.hd * 2, -H.hw, 0, PI / 2); wall(H.hd * 2, H.hw, 0, -PI / 2);
  const ceil = add(new THREE.Mesh(new THREE.PlaneGeometry(H.hw * 2, H.hd * 2), std('#fff6e6', { roughness: 0.9 }))); ceil.rotation.x = PI / 2; ceil.position.y = H.h;
  // золотые плинтусы и карнизы
  for (const [w, x, z, ry] of [[H.hw * 2, 0, -H.hd + 0.08, 0], [H.hw * 2, 0, H.hd - 0.08, 0], [H.hd * 2, -H.hw + 0.08, 0, PI / 2], [H.hd * 2, H.hw - 0.08, 0, PI / 2]]) {
    for (const y of [0.15, H.h - 0.2]) { const b = add(new THREE.Mesh(new THREE.BoxGeometry(w, 0.3, 0.16), gold)); b.position.set(x, y, z); b.rotation.y = ry; }
  }
  // окна (светятся небом) на передней стене
  const sky = new THREE.MeshBasicMaterial({ color: '#9fd8ff', toneMapped: false });
  for (const x of [-12, -6, 6, 12]) {
    const fr = add(new THREE.Mesh(new THREE.BoxGeometry(3.4, 4.4, 0.2), gold)); fr.position.set(x, 4.6, H.hd - 0.12);
    const pn = add(new THREE.Mesh(new THREE.PlaneGeometry(3, 4), sky)); pn.position.set(x, 4.6, H.hd - 0.25); pn.rotation.y = PI;
    const cr = add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 4, 0.05), gold)); cr.position.set(x, 4.6, H.hd - 0.28);
    const cr2 = add(new THREE.Mesh(new THREE.BoxGeometry(3, 0.12, 0.05), gold)); cr2.position.set(x, 4.6, H.hd - 0.28);
  }
  // люстры
  const lampMat = new THREE.MeshBasicMaterial({ color: '#fff3c4', toneMapped: false });
  for (const x of [-9, 0, 9]) for (const z of [-4, 5]) {
    const rod = add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.4, 6), gold)); rod.position.set(x, H.h - 0.7, z);
    const ring = add(new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.07, 8, 24), gold)); ring.rotation.x = PI / 2; ring.position.set(x, H.h - 1.4, z);
    for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2, b = add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), lampMat)); b.position.set(x + Math.cos(a) * 0.9, H.h - 1.25, z + Math.sin(a) * 0.9); }
    const c = add(new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), lampMat)); c.position.set(x, H.h - 1.55, z);
  }
  // красный ковёр от входа к стойке
  const carpet = add(new THREE.Mesh(new THREE.PlaneGeometry(3.4, H.hd * 2 - 3), std('#b3122e', { roughness: 0.95 }))); carpet.rotation.x = -PI / 2; carpet.position.set(0, 0.07, 1.2);
  const cb = add(new THREE.Mesh(new THREE.PlaneGeometry(3.9, H.hd * 2 - 2.6), std('#d9a520', { roughness: 0.6 }))); cb.rotation.x = -PI / 2; cb.position.set(0, 0.065, 1.2);
  // стойка аукциона с молотком
  const deskG = new THREE.Group(); deskG.position.set(DESK.x, 0, DESK.z); g.add(deskG);
  const dk = new THREE.Mesh(new THREE.BoxGeometry(DESK.hw * 2, 1.3, DESK.hd * 2), std('#6b3a1c', { roughness: 0.5 })); dk.position.y = 0.65; dk.castShadow = true; deskG.add(dk);
  const dt = new THREE.Mesh(new THREE.BoxGeometry(DESK.hw * 2 + 0.3, 0.12, DESK.hd * 2 + 0.3), gold); dt.position.y = 1.36; deskG.add(dt);
  const dp = new THREE.Mesh(new THREE.BoxGeometry(DESK.hw * 1.6, 0.8, 0.05), gold); dp.position.set(0, 0.7, DESK.hd + 0.03); deskG.add(dp);
  const gh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.5, 12), std('#8a4b22')); gh.rotation.z = PI / 2; gh.position.set(1.2, 1.62, 0); deskG.add(gh);
  const gs = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.7, 8), std('#8a4b22')); gs.rotation.x = PI / 2; gs.position.set(1.2, 1.62, 0.4); deskG.add(gs);
  const aucSign = M.textSprite('АУКЦИОН', '#fff36b', 2.2, 'rgba(179,18,46,0.95)'); aucSign.position.set(0, 2.5, 0); deskG.add(aucSign);
  const sub = M.textSprite('Нажми — купить питомца', '#ffffff', 0.9, 'rgba(0,0,0,0.45)'); sub.position.set(0, 1.95, 0.4); deskG.add(sub);
  // вывеска этажа над стойкой
  const signMat = new THREE.MeshBasicMaterial({ toneMapped: false });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(10, 3.5), signMat); sign.position.set(0, 6.2, -H.hd + 0.12); g.add(sign);
  // лифт на левой стене
  const liftG = new THREE.Group(); liftG.position.set(LIFT.x, 0, LIFT.z); liftG.rotation.y = PI / 2; g.add(liftG);
  const lf = new THREE.Mesh(new THREE.BoxGeometry(3.6, 4.4, 0.3), gold); lf.position.y = 2.2; liftG.add(lf);
  const steel = std('#c9d1dc', { metalness: 0.8, roughness: 0.25 });
  const dL = new THREE.Mesh(new THREE.BoxGeometry(1.45, 3.8, 0.12), steel); dL.position.set(-0.74, 1.95, 0.2); liftG.add(dL);
  const dR = dL.clone(); dR.position.x = 0.74; liftG.add(dR);
  const liftSign = M.textSprite('ЛИФТ', '#ffffff', 1.3, 'rgba(43,140,255,0.95)'); liftSign.position.set(0, 5.1, 0.4); liftG.add(liftSign);
  let liftNum = null;
  // выход (только на 1-м этаже) на правой стене
  const exitG = new THREE.Group(); exitG.position.set(EXIT.x, 0, EXIT.z); exitG.rotation.y = -PI / 2; g.add(exitG);
  const ef = new THREE.Mesh(new THREE.BoxGeometry(3.6, 4.4, 0.3), gold); ef.position.y = 2.2; exitG.add(ef);
  const wood = std('#7a4a1f', { roughness: 0.6 });
  const eL = new THREE.Mesh(new THREE.BoxGeometry(1.45, 3.8, 0.14), wood); eL.position.set(-0.74, 1.95, 0.2); exitG.add(eL);
  const eR = eL.clone(); eR.position.x = 0.74; exitG.add(eR);
  const exitSign = M.textSprite('ВЫХОД', '#ffffff', 1.3, 'rgba(30,156,82,0.95)'); exitSign.position.set(0, 5.1, 0.4); exitG.add(exitSign);
  // витрины
  const pedMat = std('#fbf6ec', { roughness: 0.35 });
  const pedTop = std('#ffffff', { roughness: 0.3 });
  const peds = [];
  for (const [x, z] of [...PEDS, ADMIN_PED]) {
    const big = x === ADMIN_PED[0] && z === ADMIN_PED[1], R = big ? 1.5 : 1.05;
    const pg = new THREE.Group(); pg.position.set(x, 0, z); g.add(pg);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.85, R, 1, 24), pedMat); c.position.y = 0.5; c.castShadow = true; c.receiveShadow = true; pg.add(c);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.1, 24), pedTop); t.position.y = 1.03; pg.add(t);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.06, 8, 32), gold); rim.rotation.x = PI / 2; rim.position.y = 1.06; pg.add(rim);
    peds.push({ g: pg, x, z, R, big, pet: null, tag: null });
  }
  const dyn = []; // то, что меняется на каждом этаже
  const H2 = { g, floor: 1, peds, liftG, deskG, exitG, info: floorInfo(1) };

  // этаж: цвет пола, вывеска, цифра над лифтом, питомцы на витринах
  H2.setFloor = (f) => {
    const F = floorInfo(f); H2.floor = F.f; H2.info = F;
    if (floorMat.map) floorMat.map.dispose();
    const fc = new THREE.Color(F.c[0]).lerp(new THREE.Color('#ffffff'), F.kind < 0 ? 0.35 : 0.45);
    floorMat.map = floorTex('#' + fc.getHexString()); floorMat.needsUpdate = true;
    wallMat.color.set(F.c[0]).lerp(new THREE.Color('#ffffff'), 0.72);
    if (signMat.map) signMat.map.dispose(); signMat.map = signTex(F); signMat.needsUpdate = true;
    if (liftNum) { liftG.remove(liftNum); liftNum.material.map.dispose(); }
    liftNum = M.textSprite('Этаж ' + F.f, '#fff36b', 1.1, 'rgba(0,0,0,0.6)'); liftNum.position.set(0, 4.5, 0.45); liftG.add(liftNum);
    exitG.visible = F.f === 1;
    for (const o of dyn) { o.parent && o.parent.remove(o); if (o.isSprite) o.material.map.dispose(); }
    dyn.length = 0;
    // на витринах — питомцы из разных яиц (от низкого броска к высокому), всех 4 видов, с разными вариантами ауры
    const order = D.BIOME_ORDER, vs = [0, 12, 25, 37, 50, 62, 75, 87];
    peds.forEach((P, j) => {
      let p;
      if (P.big) p = { b: ADMIN_B, i: -1, r: 4, s: 1 };
      else { const b = order[Math.round((j + (F.f % 3) * 0.3) / 7.6 * (order.length - 1)) % order.length]; p = { b, i: (F.f * 7 + j * 5) % D.PETS_PER_EGG, r: j % 4, s: 1 }; }
      const v = P.big ? 99 : vs[j], a = auraIdx(F.kind, v); if (a >= 0) p.a = a;
      const pet = M.makePet(p), k = P.big ? 1.6 : 1.25;
      pet.scale.setScalar(k); pet.position.y = 1.08 + pet.userData.hover * k; pet.rotation.y = Math.atan2(-P.x, SPOTS.spawn[1] - P.z);
      P.g.add(pet); dyn.push(pet); P.pet = pet; P.p = p; P.v = v; P.k = k;
      const tag = M.textSprite(D.fmt(D.aucPrice(p)), '#fff36b', P.big ? 1.1 : 0.85, 'rgba(0,0,0,0.55)');
      tag.position.y = 1.08 + (pet.userData.h + pet.userData.hover) * k + 0.75; P.g.add(tag); dyn.push(tag); P.tag = tag;
    });
  };
  H2.update = (dt, t) => { for (const P of peds) if (P.pet) { P.pet.rotation.y += dt * 0.5; P.pet.position.y = 1.08 + P.pet.userData.hover * P.k + Math.sin(t * 2 + P.x) * 0.06; } };
  // столкновения: стены, стойка, витрины (p — в мировых координатах)
  H2.collide = (p, r = 0.45) => {
    let x = p.x - H.x, z = p.z - H.z;
    const box = (cx, cz, hx, hz) => { const dx = x - cx, dz = z - cz, ox = hx + r - Math.abs(dx), oz = hz + r - Math.abs(dz); if (ox > 0 && oz > 0) { if (ox < oz) x += Math.sign(dx || 1) * ox; else z += Math.sign(dz || 1) * oz; } };
    box(DESK.x, DESK.z, DESK.hw + 0.15, DESK.hd + 0.15);
    for (const P of peds) { const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz), m = P.R + r; if (d < m) { const k = d > 1e-4 ? m / d : 0; x = P.x + (d > 1e-4 ? dx * k : m); z = P.z + dz * k; } }
    x = Math.max(-H.hw + 0.6, Math.min(H.hw - 0.6, x)); z = Math.max(-H.hd + 0.6, Math.min(H.hd - 0.6, z));
    p.x = x + H.x; p.z = z + H.z;
  };
  // камера не выходит за стены и потолок: если упёрлась — подъезжает ближе к герою по той же линии (как на палке)
  H2.clampCam = (v, look) => {
    const lo = [H.x - H.hw + 1.1, 0.6, H.z - H.hd + 0.7], hi = [H.x + H.hw - 1.1, H.h - 0.6, H.z + H.hd - 0.7], P = [v.x, v.y, v.z], L = look ? [look.x, look.y, look.z] : P;
    let t = 1;
    for (let k = 0; k < 3; k++) { const d = P[k] - L[k]; if (P[k] < lo[k] && d < 0) t = Math.min(t, (lo[k] - L[k]) / d); if (P[k] > hi[k] && d > 0) t = Math.min(t, (hi[k] - L[k]) / d); }
    t = Math.max(0.25, t);
    v.set(L[0] + (P[0] - L[0]) * t, L[1] + (P[1] - L[1]) * t, L[2] + (P[2] - L[2]) * t);
    if (t < 0.6) v.y = Math.min(hi[1], v.y + (0.6 - t) * 3); // близко к стене — смотрим чуть сверху
    v.x = Math.max(lo[0], Math.min(hi[0], v.x)); v.y = Math.max(lo[1], Math.min(hi[1], v.y)); v.z = Math.max(lo[2], Math.min(hi[2], v.z));
  };
  // рядом со стойкой / лифтом / выходом — кнопка внизу
  H2.near = (p) => {
    const x = p.x - H.x, z = p.z - H.z, d = (s) => Math.hypot(x - SPOTS[s][0], z - SPOTS[s][1]);
    if (d('desk') < 3.6) return 'auc';
    if (d('lift') < 3.4) return 'lift';
    if (H2.floor === 1 && d('exit') < 3.4) return 'exit';
    return null;
  };
  // нажали по дому: витрина (какой питомец), стойка, лифт, выход
  H2.pick = (ray) => {
    for (const P of peds) if (ray.intersectObject(P.g, true).length) return { k: 'ped', p: P.p, v: P.v };
    if (ray.intersectObject(deskG, true).length) return { k: 'auc' };
    if (ray.intersectObject(liftG, true).length) return { k: 'lift' };
    if (H2.floor === 1 && ray.intersectObject(exitG, true).length) return { k: 'exit' };
    return null;
  };
  H2.spot = (s) => new THREE.Vector3(H.x + SPOTS[s][0], 0, H.z + SPOTS[s][1]);
  H2.setFloor(1);
  return H2;
}
