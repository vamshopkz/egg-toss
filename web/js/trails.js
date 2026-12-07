// Частицы: следы за яйцом, ветер при полёте, искры и конфетти при вылуплении.
import * as THREE from 'three';
import { TRAILS } from './data.js?v=1.11.0';

const texCache = {};
function spriteTex(kind) {
  if (texCache[kind]) return texCache[kind];
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.translate(32, 32);
  const soft = (r = 30) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,0.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-32, -32, 64, 64); };
  const star4 = (r) => { x.beginPath(); x.moveTo(0, -r); x.quadraticCurveTo(0, 0, r, 0); x.quadraticCurveTo(0, 0, 0, r); x.quadraticCurveTo(0, 0, -r, 0); x.quadraticCurveTo(0, 0, 0, -r); x.fill(); };
  const star5 = (r) => { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } x.closePath(); x.fill(); };
  switch (kind) {
    case 'spark': case 'sparkle': soft(16); star4(30); break;
    case 'bubble': x.lineWidth = 5; x.beginPath(); x.arc(0, 0, 24, 0, 7); x.stroke(); x.beginPath(); x.arc(-9, -9, 6, 0, 7); x.fill(); break;
    case 'leaf': x.beginPath(); x.moveTo(0, -28); x.quadraticCurveTo(26, 0, 0, 28); x.quadraticCurveTo(-26, 0, 0, -28); x.fill(); break;
    case 'heart': x.beginPath(); x.moveTo(0, 24); x.bezierCurveTo(-34, 0, -20, -30, 0, -12); x.bezierCurveTo(20, -30, 34, 0, 0, 24); x.fill(); break;
    case 'flake': x.lineWidth = 6; x.lineCap = 'round'; for (let k = 0; k < 3; k++) { x.rotate(Math.PI / 3); x.beginPath(); x.moveTo(-26, 0); x.lineTo(26, 0); x.stroke(); } break;
    case 'note': x.font = 'bold 54px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('♪', 0, 2); break;
    case 'confetti': case 'pixel': x.fillRect(-16, -12, 32, 24); break;
    case 'fire': case 'comet': case 'rainbow': case 'cloud': soft(31); break;
    case 'coin': x.beginPath(); x.arc(0, 0, 26, 0, 7); x.fill(); x.fillStyle = 'rgba(0,0,0,0.25)'; x.beginPath(); x.arc(0, 0, 17, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = 'bold 26px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('$', 0, 1); break;
    case 'candy': x.beginPath(); x.arc(0, 0, 15, 0, 7); x.fill(); x.beginPath(); x.moveTo(-14, 0); x.lineTo(-30, -12); x.lineTo(-30, 12); x.fill(); x.beginPath(); x.moveTo(14, 0); x.lineTo(30, -12); x.lineTo(30, 12); x.fill(); break;
    case 'bolt': x.beginPath(); x.moveTo(6, -30); x.lineTo(-14, 4); x.lineTo(0, 4); x.lineTo(-6, 30); x.lineTo(16, -6); x.lineTo(2, -6); x.closePath(); x.fill(); break;
    case 'star': star5(28); break;
    case 'ghost': x.beginPath(); x.arc(0, -6, 20, Math.PI, 0); x.lineTo(20, 24); for (let i = 0; i < 4; i++) x.lineTo(20 - (i + 0.5) * 10, i % 2 ? 24 : 16); x.lineTo(-20, 24); x.closePath(); x.fill(); x.fillStyle = '#000'; x.beginPath(); x.arc(-7, -6, 4, 0, 7); x.arc(7, -6, 4, 0, 7); x.fill(); break;
    case 'gem': x.beginPath(); x.moveTo(0, -28); x.lineTo(20, -6); x.lineTo(0, 28); x.lineTo(-20, -6); x.closePath(); x.fill(); x.fillStyle = 'rgba(255,255,255,0.6)'; x.beginPath(); x.moveTo(0, -28); x.lineTo(8, -6); x.lineTo(0, 10); x.lineTo(-8, -6); x.fill(); break;
    case 'galaxy': soft(22); star4(26); break;
    case 'void': { const g = x.createRadialGradient(0, 0, 4, 0, 0, 30); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.55, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-32, -32, 64, 64); break; }
    case 'admin': star5(22); x.lineWidth = 4; x.beginPath(); x.arc(0, 0, 28, 0, 7); x.stroke(); break;
    case 'streak': { const g = x.createLinearGradient(0, -32, 0, 32); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-2, -32, 4, 64); break; }
    default: soft();
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return (texCache[kind] = t);
}

const VS = `attribute float size; attribute float alpha; attribute vec3 tint; varying float vA; varying vec3 vC;
void main(){ vA = alpha; vC = tint; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = size * (420.0 / -mv.z); gl_Position = projectionMatrix * mv; }`;
const FS = `uniform sampler2D map; varying float vA; varying vec3 vC;
void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(t.rgb * vC, t.a * vA); if (gl_FragColor.a < 0.01) discard; }`;

// Облако частиц одного вида
export class Particles {
  constructor(scene, kind, max = 500, additive = false) {
    this.max = max; this.n = 0; this.head = 0;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 3); this.size = new Float32Array(max); this.alpha = new Float32Array(max);
    this.vel = new Float32Array(max * 3); this.life = new Float32Array(max); this.max0 = new Float32Array(max); this.s0 = new Float32Array(max); this.grav = new Float32Array(max);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('tint', new THREE.BufferAttribute(this.col, 3));
    g.setAttribute('size', new THREE.BufferAttribute(this.size, 1));
    g.setAttribute('alpha', new THREE.BufferAttribute(this.alpha, 1));
    this.mat = new THREE.ShaderMaterial({ uniforms: { map: { value: spriteTex(kind) } }, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
    this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false; this.pts.renderOrder = 5;
    scene.add(this.pts); this.geo = g; this.kind = kind;
  }
  setKind(kind, additive) { this.kind = kind; this.mat.uniforms.map.value = spriteTex(kind); this.mat.blending = additive ? THREE.AdditiveBlending : THREE.NormalBlending; this.mat.needsUpdate = true; }
  emit(p, v, color, size, life, grav = 0) {
    const i = this.head; this.head = (this.head + 1) % this.max;
    this.pos[i * 3] = p.x; this.pos[i * 3 + 1] = p.y; this.pos[i * 3 + 2] = p.z;
    this.vel[i * 3] = v.x; this.vel[i * 3 + 1] = v.y; this.vel[i * 3 + 2] = v.z;
    this.col[i * 3] = color.r; this.col[i * 3 + 1] = color.g; this.col[i * 3 + 2] = color.b;
    this.life[i] = life; this.max0[i] = life; this.s0[i] = size; this.size[i] = size; this.alpha[i] = 1; this.grav[i] = grav;
  }
  update(dt) {
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) { this.alpha[i] = 0; continue; }
      this.life[i] -= dt;
      const k = Math.max(0, this.life[i] / this.max0[i]);
      this.vel[i * 3 + 1] -= this.grav[i] * dt;
      this.pos[i * 3] += this.vel[i * 3] * dt; this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt; this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      this.alpha[i] = Math.min(1, k * 2.2); this.size[i] = this.s0[i] * (0.4 + 0.6 * k);
    }
    for (const a of ['position', 'size', 'alpha', 'tint']) this.geo.attributes[a].needsUpdate = true;
  }
  clear() { this.life.fill(0); this.alpha.fill(0); this.geo.attributes.alpha.needsUpdate = true; }
}

const ADD = { spark: 1, galaxy: 1, sparkle: 1, bolt: 1, admin: 1 };
const _c = new THREE.Color(), _v = new THREE.Vector3(), _p = new THREE.Vector3();
// След за яйцом
export class EggTrail {
  constructor(scene) { this.p = new Particles(scene, 'spark', 700); this.key = null; this.acc = 0; this.t = 0; }
  set(key) {
    this.key = key; const T = TRAILS.find(t => t.key === key);
    this.T = T || null;
    if (T) this.p.setKind(T.kind, !!ADD[T.kind]);
  }
  // pos — где яйцо, speed — насколько быстро летит (для густоты)
  update(dt, pos, active, scale = 1) {
    this.t += dt;
    if (active && this.T) {
      this.acc += dt * 70;
      const T = this.T;
      while (this.acc > 1) {
        this.acc -= 1;
        const c = T.c[Math.floor(Math.random() * T.c.length)];
        if (T.kind === 'rainbow' || T.kind === 'admin') _c.setHSL((this.t * 0.8 + Math.random() * 0.15) % 1, 1, 0.6); else _c.set(c);
        _p.set(pos.x + (Math.random() - 0.5) * 0.35 * scale, pos.y - 0.2 * scale + (Math.random() - 0.5) * 0.3 * scale, pos.z + (Math.random() - 0.5) * 0.35 * scale);
        _v.set((Math.random() - 0.5) * 1.2, -0.5 - Math.random(), (Math.random() - 0.5) * 1.2).multiplyScalar(scale);
        const big = T.kind === 'fire' || T.kind === 'comet' || T.kind === 'rainbow' ? 1.6 : 1;
        this.p.emit(_p, _v, _c, (0.28 + Math.random() * 0.22) * big * scale, 0.9 + Math.random() * 0.6, T.kind === 'confetti' || T.kind === 'leaf' ? 1.5 * scale : 0);
      }
    }
    this.p.update(dt);
  }
}

// картинка следа для ларька: волна из частиц
const tintCache = {};
function tinted(kind, color) {
  const k = kind + color; if (tintCache[k]) return tintCache[k];
  const src = spriteTex(kind).image, cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const x = cv.getContext('2d'); x.drawImage(src, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = color; x.fillRect(0, 0, 64, 64);
  x.globalCompositeOperation = 'destination-in'; x.drawImage(src, 0, 0);
  return (tintCache[k] = cv);
}
export function trailPreview(T, w = 240, h = 140) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const x = cv.getContext('2d');
  const n = 26;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), px = 16 + t * (w - 70), py = h * 0.72 - Math.sin(t * Math.PI * 0.9) * h * 0.42 + Math.sin(i * 2.3) * 7;
    const col = (T.kind === 'rainbow' || T.kind === 'admin') ? `hsl(${Math.round(t * 320)},100%,60%)` : T.c[i % T.c.length];
    const s = (10 + t * 22) * (T.kind === 'fire' || T.kind === 'comet' ? 1.4 : 1);
    x.globalAlpha = 0.35 + t * 0.65;
    if (ADD[T.kind]) x.globalCompositeOperation = 'lighter'; else x.globalCompositeOperation = 'source-over';
    x.drawImage(tinted(T.kind, col), px - s / 2, py - s / 2, s, s);
  }
  // яйцо в конце
  x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  const ex = w - 40, ey = h * 0.3;
  x.fillStyle = '#fff8ec'; x.strokeStyle = '#d9c49a'; x.lineWidth = 2;
  x.beginPath(); x.ellipse(ex, ey, 13, 17, -0.4, 0, Math.PI * 2); x.fill(); x.stroke();
  return cv;
}
