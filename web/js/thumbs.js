// Маленькие картинки для меню: питомцы, заборы, дорожки. Рисуются по очереди, чтобы не тормозило.
import * as THREE from 'three';
import { makePet, buildFence, buildTreadmill, eggCanvas, drawScreen, PET_T } from './models.js?v=1.10.1';
import { BIOMES } from './data.js?v=1.10.1';

let R, S, cam, env;
function init() {
  if (R) return;
  R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  R.setPixelRatio(1); R.setSize(200, 160); R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 0.95;
  S = new THREE.Scene();
  const es = new THREE.Scene(); es.background = new THREE.Color('#bfe6ff');
  const b = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 0.2), new THREE.MeshBasicMaterial({ color: '#ffffff' })); b.position.set(4, 5, 6); b.lookAt(0, 0, 0); es.add(b);
  const pm = new THREE.PMREMGenerator(R); env = pm.fromScene(es, 0.04).texture; S.environment = env;
  S.add(new THREE.HemisphereLight('#e8f6ff', '#8a9a6a', 1.1));
  const d = new THREE.DirectionalLight('#fff4e0', 2); d.position.set(3, 6, 5); S.add(d);
  cam = new THREE.PerspectiveCamera(30, 200 / 160, 0.05, 100);
}
function snap(obj, w, h, setup) {
  init();
  R.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix();
  // на картинке питомец не дышит и не моргает (время = 0 — глазки открыты)
  const t = PET_T.value; PET_T.value = 0;
  S.add(obj); setup(); R.render(S, cam); S.remove(obj);
  PET_T.value = t;
  return R.domElement.toDataURL('image/png');
}
const cache = new Map();
const queue = [];
let busy = false;
function pump() {
  if (busy) return; busy = true;
  const step = () => {
    const t0 = performance.now();
    while (queue.length && performance.now() - t0 < 12) { const j = queue.shift(); try { j(); } catch (e) { console.error(e); } }
    if (queue.length) requestAnimationFrame(step); else busy = false;
  };
  requestAnimationFrame(step);
}
// положить картинку в <img> когда будет готова
function lazy(key, make, img) {
  if (cache.has(key)) { img.src = cache.get(key); return; }
  queue.push(() => { if (!cache.has(key)) cache.set(key, make()); img.src = cache.get(key); });
  pump();
}
export function petThumb(p, img) {
  lazy('p' + p.b + ':' + p.i + ':' + p.r + ':' + (p.a >= 0 ? p.a : -1) + ':' + (p.a2 >= 0 ? p.a2 : -1) + ':' + (p.fu || 1), () => {
    const g = makePet(p); g.rotation.y = 0.5;
    if (g.userData.fuse) g.userData.fuse.rotation.x = 0.55; // звёзды наклоняем, чтобы на картинке было видно
    const h = g.userData.h + g.userData.hover + (p.fu > 1 ? 0.35 : 0); // над слитым питомцем — звёзды
    g.position.y = g.userData.hover;
    return snap(g, 200, 200, () => { cam.position.set(0, h * 0.85 + 0.3, 2.6 + h * 0.6); cam.lookAt(0, h * 0.45, 0); });
  }, img);
}
export function fenceThumb(L, img) {
  lazy('f' + L, () => {
    const g = buildFence(L, 1.3);
    return snap(g, 256, 192, () => { cam.position.set(2.6, 2.4, 3.6); cam.lookAt(0, 0.4, 0); });
  }, img);
}
export function tmThumb(L, img) {
  lazy('t' + L, () => {
    const g = buildTreadmill(L); g.rotation.y = Math.PI * 0.8; drawScreen(g, 6 + L * 5, 0);
    return snap(g, 256, 192, () => { cam.position.set(3.4, 2.6, 3.8); cam.lookAt(0, 0.6, 0); });
  }, img);
}
// нарисовать яйцо на маленьком холсте
export function eggIcon(b, w = 112, h = 144) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const x = cv.getContext('2d');
  x.save(); x.beginPath();
  x.ellipse(w / 2, h * 0.56, w * 0.42, h * 0.42, 0, 0, Math.PI * 2);
  x.moveTo(w / 2, h * 0.04);
  x.restore();
  x.save();
  x.beginPath();
  // яйцо: сверху уже, снизу шире
  for (let i = 0; i <= 40; i++) { const t = i / 40 * Math.PI * 2, s = Math.sin(t), c = Math.cos(t); const rx = w * 0.42 * (1 - 0.12 * c), ry = h * 0.46; x.lineTo(w / 2 + s * rx, h * 0.52 - c * ry); }
  x.closePath(); x.clip();
  x.drawImage(eggCanvas(b), 0, 0, 512, 256, -w * 0.4, 0, w * 1.8, h);
  const g = x.createRadialGradient(w * 0.35, h * 0.3, 2, w * 0.5, h * 0.55, w * 0.7); g.addColorStop(0, 'rgba(255,255,255,0.5)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,0.25)');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.restore();
  return cv;
}
export { BIOMES };
