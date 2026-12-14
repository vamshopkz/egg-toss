// «Книга питомцев»: обложка-оглавление и по странице на каждое яйцо (от низкого броска к высокому).
// На странице все 42 питомца яйца в 4 видах — обычные, изумрудные, золотые, алмазные — и под каждым название.
// Картинки питомцев заранее нарисованы в book/e<яйцо>.webp (tools/book.sh). Если питомцы поменялись,
// а картинки ещё старые — такое яйцо рисуется прямо в игре.
import * as D from './data.js?v=1.15.0';
import { SFX } from './sfx.js?v=1.15.0';
import { petThumb, eggIcon } from './thumbs.js?v=1.15.0';
import { panelFullBtn } from './ui.js?v=1.15.0';

const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KINDS = [
  { t: 'Обычные', one: 'Обычный', m: 'доход ×1', cls: 'k0' },
  { t: 'Изумрудные', one: 'Изумрудный', m: 'доход ×3', cls: 'k1' },
  { t: 'Золотые', one: 'Золотой', m: 'доход ×10', cls: 'k2' },
  { t: 'Алмазные', one: 'Алмазный', m: 'доход ×40', cls: 'k3' },
];
const ARR_L = '<svg viewBox="0 0 32 32"><path d="M20 5L9 16l11 11" stroke="currentColor" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ARR_R = '<svg viewBox="0 0 32 32"><path d="M12 5l11 11-11 11" stroke="currentColor" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const X = '<svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>';
const LIST = '<svg viewBox="0 0 32 32"><g fill="currentColor"><circle cx="6" cy="8" r="2.6"/><circle cx="6" cy="16" r="2.6"/><circle cx="6" cy="24" r="2.6"/><rect x="11" y="6" width="17" height="4" rx="2"/><rect x="11" y="14" width="17" height="4" rx="2"/><rect x="11" y="22" width="17" height="4" rx="2"/></g></svg>';

// какие картинки уже нарисованы (список видов в каждом яйце на момент рисования)
let LISTP = null;
export function sheetList() {
  if (!LISTP) LISTP = fetch('book/list.json?v=' + D.VERSION).then(r => r.json()).catch(() => null);
  return LISTP;
}
const sheetUrl = b => 'book/e' + b + '.webp?v=' + D.VERSION;

// картинка питомца: кусочек большого листа или (если лист старый) живая отрисовка
export function petPic(b, i, r, okSheet, cols) {
  const d = el('div', 'pic');
  if (okSheet) {
    const k = r * D.PETS_PER_EGG + i, rows = Math.ceil(D.PETS_PER_EGG * 4 / cols);
    d.style.backgroundImage = `url("${sheetUrl(b)}")`;
    d.style.backgroundSize = `${cols * 100}% ${rows * 100}%`;
    d.style.backgroundPosition = `${(k % cols) / (cols - 1) * 100}% ${Math.floor(k / cols) / (rows - 1) * 100}%`;
  } else { const img = el('img'); petThumb({ b, i, r, s: 1 }, img); d.append(img); }
  return d;
}

export function openBook(ui) {
  const G = ui.G, S = G.S;
  ui.close();
  const pages = [-1, ...D.BIOME_ORDER]; // 0 — обложка, дальше яйца по высоте
  let cur = 1, busy = null, list = null;
  const bg = el('div', 'bk-bg side'), book = el('div', 'bk'); // панелью справа на четверть экрана (или на весь экран)
  const top = el('div', 'bk-top');
  const ttl = el('div', 'bk-ttl');
  const bList = el('button', 'bk-tb', LIST + '<span>Оглавление</span>'); bList.title = 'Оглавление';
  const bX = el('button', 'bk-x', X); bX.title = 'Закрыть';
  top.append(bList, ttl, panelFullBtn(ui, bg, 'bk-x bk-fs'), bX);
  const stage = el('div', 'bk-stage');
  const prev = el('button', 'bk-arr l', ARR_L), next = el('button', 'bk-arr r', ARR_R);
  prev.title = 'Назад'; next.title = 'Дальше';
  book.append(top, stage, prev, next);
  bg.append(book);
  document.body.append(bg);
  ui.sheet = bg; ui.refreshers = []; ui.sheetKey = 'book'; ui.sideCls();
  if (!S.bookSeen) { S.bookSeen = 1; G.save(); if (ui.bookBtn) ui.bookBtn.classList.remove('can'); }

  const close = () => { SFX.click(); ui.close(); };
  bX.onclick = close;
  bg.addEventListener('pointerdown', e => { if (e.target === bg) close(); });

  // ---------- страницы ----------
  function cover() {
    const p = el('div', 'bk-page cover');
    const sc = el('div', 'bk-scroll'); p.append(sc);
    sc.append(el('div', 'bk-cv-t', 'Книга питомцев'));
    sc.append(el('div', 'bk-cv-s', `${D.BIOMES.length} яиц · ${D.BIOMES.length * D.PETS_PER_EGG} питомцев · у каждого 4 вида · и один Админ Пэт`));
    const ad = el('div', 'bk-admin');
    const ai = el('div', 'ap'); ai.style.backgroundImage = 'url("book/admin.webp?v=' + D.VERSION + '")';
    ad.append(ai, el('div', 'an', 'Админ Пэт'), el('div', 'as', 'самый редкий — 300 миллионов монет в секунду'));
    sc.append(ad);
    sc.append(el('div', 'bk-h2', 'Каждый питомец бывает 4 видов'));
    const kinds = el('div', 'bk-kinds');
    KINDS.forEach((K, r) => { const c = el('div', 'bk-kind ' + K.cls); c.append(petPic(0, 0, r, !!list && list.eggs[0] === D.BIOMES[0].list.join(','), list ? list.cols : 14), el('b', '', K.one), el('span', '', K.m)); kinds.append(c); });
    sc.append(kinds);
    sc.append(el('div', 'bk-h2', 'Оглавление — нажми на яйцо'));
    const eggs = el('div', 'bk-eggs');
    D.BIOME_ORDER.forEach((b, k) => {
      const B = D.BIOMES[b], n = B.list.filter((_, i) => S.found[b + ':' + i]).length;
      const e = el('button', 'bk-egg' + (n ? ' got' : ''));
      e.append(eggIcon(b, 56, 72), el('b', '', esc(B.name)), el('span', '', D.fmtH(B.h)), el('i', '', 'стр. ' + (k + 1)));
      e.onclick = () => go(k + 1);
      eggs.append(e);
    });
    sc.append(eggs);
    return p;
  }
  function eggPage(b) {
    const B = D.BIOMES[b], p = el('div', 'bk-page');
    const sc = el('div', 'bk-scroll'); p.append(sc);
    const c1 = B.egg[0], c2 = B.egg[1] === 'rainbow' ? '#ff7bd6' : B.egg[1];
    const head = el('div', 'bk-head' + (B.egg[1] === 'rainbow' ? ' rb' : ''));
    head.style.background = `linear-gradient(90deg, ${c2}, ${c1})`;
    const n = B.list.filter((_, i) => S.found[b + ':' + i]).length;
    const ht = el('div', 'ht');
    ht.append(el('div', 'hn', esc(B.name) + ' яйцо'), el('div', 'hs', (B.h ? 'Выпадает с высоты ' + D.fmtH(B.h) : 'Выпадает с самого начала') + ' · ' + D.PETS_PER_EGG + ' питомца'));
    head.append(eggIcon(b, 62, 80), ht, el('div', 'hf' + (n === D.PETS_PER_EGG ? ' all' : ''), `<b>${n}</b> из ${D.PETS_PER_EGG}<span>у тебя</span>`));
    sc.append(head);
    const ok = !!list && list.eggs[b] === B.list.join(','), cols = list ? list.cols : 14;
    KINDS.forEach((K, r) => {
      const sec = el('div', 'bk-sec ' + K.cls);
      sec.append(el('div', 'st', `${K.t}<span>${K.m}</span>`));
      const grid = el('div', 'bk-grid');
      for (let i = 0; i < D.PETS_PER_EGG; i++) {
        const c = el('div', 'bk-card');
        c.append(petPic(b, i, r, ok, cols), el('div', 'nm', esc(D.petName({ b, i, r, s: 1 }))));
        grid.append(c);
      }
      sec.append(grid); sc.append(sec);
    });
    sc.append(el('div', 'bk-foot', 'Слева сверху — те, что выпадают часто. Внизу справа — самые редкие (легенды).'));
    return p;
  }
  const build = k => pages[k] < 0 ? cover() : eggPage(pages[k]);
  const label = k => k === 0 ? 'Оглавление' : D.BIOMES[pages[k]].name + ' яйцо';
  function nav() {
    ttl.innerHTML = `<b>${esc(label(cur))}</b><span>${cur === 0 ? 'обложка' : 'стр. ' + cur + ' из ' + (pages.length - 1)}</span>`;
    prev.disabled = cur === 0; next.disabled = cur === pages.length - 1;
    bList.style.visibility = cur === 0 ? 'hidden' : '';
    // следующую картинку подгружаем заранее
    if (cur + 1 < pages.length && pages[cur + 1] >= 0) { const im = new Image(); im.src = sheetUrl(pages[cur + 1]); }
  }
  let page = null;
  function show(k) { // без анимации
    if (page) page.remove();
    cur = k; page = build(k); stage.append(page); nav();
  }
  function go(k) {
    if (k < 0 || k >= pages.length || k === cur) return;
    if (busy) busy();
    const dir = k > cur ? 1 : -1, old = page, np = build(k);
    cur = k; page = np; nav();
    SFX.page && SFX.page();
    if (dir > 0) { stage.insertBefore(np, old); old.classList.add('out'); }
    else { stage.append(np); np.classList.add('in'); }
    const end = () => { if (!busy) return; busy = null; old.remove(); np.classList.remove('in'); };
    busy = end;
    setTimeout(end, 480);
  }
  prev.onclick = () => go(cur - 1);
  next.onclick = () => go(cur + 1);
  bList.onclick = () => go(0);

  // листать пальцем: провести влево — дальше, вправо — назад
  let sx = 0, sy = 0, st = 0, sid = null;
  stage.addEventListener('pointerdown', e => { sid = e.pointerId; sx = e.clientX; sy = e.clientY; st = performance.now(); });
  stage.addEventListener('pointerup', e => {
    if (e.pointerId !== sid) return; sid = null;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4 && performance.now() - st < 900) go(cur + (dx < 0 ? 1 : -1));
  });
  stage.addEventListener('pointercancel', () => { sid = null; });
  const key = e => {
    if (!bg.isConnected) { removeEventListener('keydown', key, true); return; }
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { go(cur + 1); e.preventDefault(); e.stopPropagation(); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { go(cur - 1); e.preventDefault(); e.stopPropagation(); }
    else if (e.key === 'Escape') { close(); e.preventDefault(); e.stopPropagation(); }
  };
  addEventListener('keydown', key, true);

  // открываем на первом яйце (сначала узнаём, какие картинки готовы — это быстро)
  ttl.innerHTML = '<b>Книга питомцев</b><span>открываю…</span>';
  sheetList().then(L => { list = L; if (bg.isConnected) show(1); });
}
