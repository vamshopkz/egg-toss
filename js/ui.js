// Интерфейс: верхние цифры, кнопки, окна прокачки, питомцев, ларька и настроек.
import * as D from './data.js?v=1.15.0';
import { petThumb, fenceThumb, tmThumb, eggIcon } from './thumbs.js?v=1.15.0';
import { trailPreview } from './trails.js?v=1.15.0';
import { SFX } from './sfx.js?v=1.15.0';
import { PRIZES, drawWheelFace, WIPE_SERVERS, WIPE_NAME, wipeDay, wipeOpen } from './event.js?v=1.15.0';
import { openBook, petPic, sheetList } from './book.js?v=1.15.0';
import { CHANGELOG, fmtDay, sizeLevel } from './changelog.js?v=1.15.0';

const teeth = Array.from({ length: 8 }, (_, k) => `<rect x="13.5" y="1.5" width="5" height="7" rx="1.5" transform="rotate(${k * 45} 16 16)"/>`).join('');
export const IC = {
  coin: '<svg class="ic" viewBox="0 0 32 32"><circle cx="16" cy="16" r="13.5" fill="#ffcc33" stroke="#e0a100" stroke-width="3"/><circle cx="16" cy="16" r="7.5" fill="none" stroke="#fff3b0" stroke-width="2.5"/></svg>',
  str: '<svg class="ic" viewBox="0 0 32 32"><rect x="2" y="11" width="5" height="10" rx="2" fill="#ff8a8a"/><rect x="7" y="7" width="5.5" height="18" rx="2" fill="#ff4a4a"/><rect x="12" y="14" width="8" height="4" rx="1" fill="#dfe4ee"/><rect x="19.5" y="7" width="5.5" height="18" rx="2" fill="#ff4a4a"/><rect x="25" y="11" width="5" height="10" rx="2" fill="#ff8a8a"/></svg>',
  egg: '<svg class="ic" viewBox="0 0 32 32"><path d="M16 2C9.5 2 5 12.5 5 19a11 11 0 0 0 22 0C27 12.5 22.5 2 16 2z" fill="#fff8ec" stroke="#d9c49a" stroke-width="2"/><circle cx="12" cy="17" r="3" fill="#9ad46a"/><circle cx="20" cy="22.5" r="2.5" fill="#9ad46a"/><circle cx="19.5" cy="11" r="2" fill="#9ad46a"/></svg>',
  height: '<svg class="ic" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#7a4dff"/><path d="M16 6l8 9h-5v10h-6V15H8z" fill="#fff"/></svg>',
  face: '<svg class="ic" viewBox="0 0 32 32"><path d="M5 4l6 6M27 4l-6 6" stroke="#fff" stroke-width="0"/><path d="M4 3l8 6.5L20 9.5 28 3l-1 11.5A12 11 0 1 1 5 14.5z" fill="#fff"/><circle cx="11.5" cy="17" r="2.6" fill="#23264a"/><circle cx="20.5" cy="17" r="2.6" fill="#23264a"/><circle cx="12.3" cy="16.1" r="0.9" fill="#fff"/><circle cx="21.3" cy="16.1" r="0.9" fill="#fff"/><path d="M14.5 21.5h3l-1.5 1.6z" fill="#ff7fa0"/><path d="M13 24c1.5 1.3 4.5 1.3 6 0" stroke="#23264a" stroke-width="1.6" fill="none" stroke-linecap="round"/><circle cx="8.5" cy="21.5" r="2" fill="#ffb3c6"/><circle cx="23.5" cy="21.5" r="2" fill="#ffb3c6"/></svg>',
  paw: '<svg class="ic" viewBox="0 0 32 32"><g fill="currentColor"><ellipse cx="16" cy="21.5" rx="8" ry="7"/><circle cx="6.5" cy="13" r="3.6"/><circle cx="12.3" cy="7.3" r="3.6"/><circle cx="19.7" cy="7.3" r="3.6"/><circle cx="25.5" cy="13" r="3.6"/></g></svg>',
  pawc: '<svg class="ic" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#ff8a1c"/><g fill="#fff"><ellipse cx="16" cy="19.5" rx="5" ry="4.4"/><circle cx="10" cy="14" r="2.3"/><circle cx="13.6" cy="10.3" r="2.3"/><circle cx="18.4" cy="10.3" r="2.3"/><circle cx="22" cy="14" r="2.3"/></g></svg>',
  up: '<svg class="ic" viewBox="0 0 32 32"><path d="M16 2.5L29.5 17H21v12.5H11V17H2.5z" fill="#fff" stroke="rgba(0,0,0,.18)" stroke-width="1.5" stroke-linejoin="round"/></svg>',
  arr: '<svg class="ic arr" viewBox="0 0 32 32"><path d="M16 28L4 14h8V4h8v10h8z" fill="currentColor"/></svg>',
  gear: `<svg class="ic" viewBox="0 0 32 32"><g fill="#fff">${teeth}<circle cx="16" cy="16" r="10"/></g><circle cx="16" cy="16" r="4.5" fill="#5f6778"/></svg>`,
  x: '<svg class="ic" viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>',
  star: '<svg class="ic" viewBox="0 0 32 32"><path d="M16 2.5l4.1 8.6 9.4 1.2-6.9 6.5 1.8 9.3L16 23.6l-8.4 4.5 1.8-9.3-6.9-6.5 9.4-1.2z" fill="#ffd23f" stroke="#e0a100" stroke-width="2" stroke-linejoin="round"/></svg>',
  fuse: '<svg class="ic" viewBox="0 0 32 32"><circle cx="7" cy="8" r="4.6" fill="#fff"/><circle cx="7" cy="24" r="4.6" fill="#fff"/><path d="M11.5 10.5l5 4M11.5 21.5l5-4" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/><path d="M23.5 7.5l2.4 5 5.4.8-3.9 3.8.9 5.4-4.8-2.6-4.8 2.6.9-5.4-3.9-3.8 5.4-.8z" fill="#fff"/></svg>',
  shop: '<svg class="ic" viewBox="0 0 32 32"><path d="M4 12h24v16H4z" fill="#fff"/><path d="M3 5h26l-2 8H5z" fill="#ff4a7a"/><path d="M9 5l-1 8M16 5v8M23 5l1 8" stroke="#fff" stroke-width="2.5"/><rect x="13" y="18" width="6" height="10" fill="#c42a55"/></svg>',
  right: '<svg class="ic" viewBox="0 0 32 32"><path d="M5 16h19M16 7l9 9-9 9" stroke="#fff" stroke-width="4.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  gift: '<svg class="ic" viewBox="0 0 32 32"><rect x="5" y="13" width="22" height="15" rx="2" fill="#fff"/><rect x="3" y="9" width="26" height="6" rx="2" fill="#fff"/><rect x="14.5" y="9" width="3" height="19" fill="#ff4a7a"/><path d="M16 9c-2-6-9-6-8-2s6 2 8 2zM16 9c2-6 9-6 8-2s-6 2-8 2z" fill="#ffd23f" stroke="#e0a100" stroke-width="1.2"/></svg>',
  clock: '<svg class="ic" viewBox="0 0 32 32"><circle cx="16" cy="17" r="12.5" fill="#fff"/><circle cx="16" cy="17" r="9.5" fill="#ffe14d"/><path d="M16 10v7.5l5 3" stroke="#7a4dff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="12.5" y="1.5" width="7" height="3.6" rx="1.6" fill="#fff"/></svg>',
  phone: '<svg class="ic" viewBox="0 0 32 32"><rect x="8" y="2" width="16" height="28" rx="4" fill="#fff"/><rect x="10.5" y="6" width="11" height="18" rx="1.5" fill="#7a4dff"/><circle cx="16" cy="27" r="1.4" fill="#7a4dff"/><path d="M16 11v4l2.5 2" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="16" cy="15" r="5" fill="none" stroke="#fff" stroke-width="1.6"/></svg>',
  bag: '<svg class="ic" viewBox="0 0 32 32"><path d="M11 9V7a5 5 0 0 1 10 0v2" stroke="#fff" stroke-width="3" fill="none"/><rect x="5" y="9" width="22" height="20" rx="6" fill="#fff"/><rect x="9" y="17" width="14" height="8" rx="3" fill="#ff8a1c"/><path d="M9 20h14" stroke="#c95f00" stroke-width="2"/></svg>',
  moon: '<svg class="ic" viewBox="0 0 32 32"><path d="M21 4a12 12 0 1 0 7 19A10 10 0 0 1 21 4z" fill="#fff36b"/><circle cx="23" cy="9" r="1.6" fill="#fff"/><circle cx="27" cy="14" r="1.1" fill="#fff"/></svg>',
  trophy: '<svg class="ic" viewBox="0 0 32 32"><path d="M9 4h14v7a7 7 0 0 1-14 0z" fill="#ffcc33"/><path d="M9 7H4c0 5 3 7 5 7M23 7h5c0 5-3 7-5 7" stroke="#ffcc33" stroke-width="2.5" fill="none"/><rect x="14" y="17" width="4" height="6" fill="#e0a100"/><rect x="9" y="23" width="14" height="5" rx="2" fill="#e0a100"/></svg>',
  swap: '<svg class="ic" viewBox="0 0 32 32"><path d="M6 11h17M18 5l6 6-6 6" stroke="#fff" stroke-width="3.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M26 21H9M14 15l-6 6 6 6" stroke="#fff" stroke-width="3.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  book: '<svg class="ic" viewBox="0 0 32 32"><path d="M16 8C12 5 7 5 3 6.5V26c4-1.5 9-1.5 13 1.5z" fill="#fff"/><path d="M16 8c4-3 9-3 13-1.5V26c-4-1.5-9-1.5-13 1.5z" fill="#fff4dc"/><path d="M16 8v19.5" stroke="#9a5a24" stroke-width="1.8"/><path d="M6 11.5c2.5-.7 5-.6 7 .3M6 15.5c2.5-.7 5-.6 7 .3M6 19.5c2.5-.7 5-.6 7 .3" stroke="#d9a46a" stroke-width="1.5" fill="none" stroke-linecap="round"/><path d="M22.5 10.6l1.4 2.8 3 .4-2.2 2.1.5 3-2.7-1.4-2.7 1.4.5-3-2.2-2.1 3-.4z" fill="#ffd23f" stroke="#e0a100" stroke-width=".9" stroke-linejoin="round"/></svg>',
  news: '<svg class="ic" viewBox="0 0 32 32"><rect x="5" y="3" width="22" height="26" rx="4" fill="#fff"/><path d="M10 10h12M10 15.5h12M10 21h8" stroke="#ff8a1c" stroke-width="3" stroke-linecap="round"/><circle cx="25" cy="7" r="5.5" fill="#ff4a4a" stroke="#fff" stroke-width="2"/></svg>',
  hourglass: '<svg class="ic" viewBox="0 0 32 32"><path d="M8 3.5h16M8 28.5h16" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/><path d="M10 5c0 6.5 4.6 8.6 4.6 11S10 20.5 10 27h12c0-6.5-4.6-8.6-4.6-11S22 11.5 22 5z" fill="#fff"/><path d="M12.6 25.6c1-2.8 2.8-3.8 3.4-5.6.6 1.8 2.4 2.8 3.4 5.6z" fill="#ffcc33"/><path d="M12.3 7.4h7.4c-.7 2.2-2.2 3.3-3.7 4.6-1.5-1.3-3-2.4-3.7-4.6z" fill="#ffcc33"/></svg>',
  globe: '<svg class="ic" viewBox="0 0 32 32"><circle cx="16" cy="16" r="13" fill="none" stroke="#fff" stroke-width="3"/><ellipse cx="16" cy="16" rx="6" ry="13" fill="none" stroke="#fff" stroke-width="2.5"/><path d="M3 16h26M6 9h20M6 23h20" stroke="#fff" stroke-width="2.5"/></svg>',
};
// значок яиц для выбора «сколько бросать»: 1, 3 или 10 (горкой)
const EGG_AT = { 1: [[16, 16.5, 1.25]], 3: [[9, 20, 0.85], [23, 20, 0.85], [16, 13, 0.95]], 10: [[5, 25, 0.52], [12.3, 25, 0.52], [19.7, 25, 0.52], [27, 25, 0.52], [8.7, 18, 0.52], [16, 18, 0.52], [23.3, 18, 0.52], [12.3, 11, 0.52], [19.7, 11, 0.52], [16, 4.5, 0.52]] };
const eggsIcon = n => '<svg class="eic" viewBox="0 0 32 32">' + EGG_AT[n].map(([x, y, k]) => `<ellipse cx="${x}" cy="${y}" rx="${5.6 * k}" ry="${7.2 * k}" fill="#fff6dc" stroke="#c98a3a" stroke-width="${1.6 * k + 0.4}"/><ellipse cx="${x - 1.6 * k}" cy="${y - 2.6 * k}" rx="${1.5 * k}" ry="${2.2 * k}" fill="#fff"/>`).join('') + '</svg>';
// окна с кнопок сверху справа: «на весь экран» и «уменьшить до четверти экрана справа»
const FULL_IC = '<svg class="ic" viewBox="0 0 24 24"><path d="M3.5 9V3.5H9M20.5 9V3.5H15M3.5 15v5.5H9M20.5 15v5.5H15" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const SIDE_IC = '<svg class="ic" viewBox="0 0 24 24"><rect x="2.5" y="4" width="19" height="16" rx="3" stroke="currentColor" stroke-width="2.6" fill="none"/><rect x="14.5" y="5.3" width="5.7" height="13.4" rx="1.6" fill="currentColor"/></svg>';
export function panelFullBtn(ui, bg, cls) {
  const S = ui.G.S, b = el('button', cls);
  const draw = () => { const f = !!S.panelFull; b.innerHTML = f ? SIDE_IC : FULL_IC; b.title = f ? 'Уменьшить до четверти экрана' : 'На весь экран'; bg.classList.toggle('full', f); ui.sideCls(); };
  b.onclick = () => { SFX.click(); S.panelFull = !S.panelFull; ui.G.save(); draw(); };
  draw();
  return b;
}
const LOCK = '<svg viewBox="0 0 16 16"><rect x="2.5" y="7" width="11" height="8" rx="2" fill="currentColor"/><path d="M5 7V5a3 3 0 0 1 6 0v2" stroke="currentColor" stroke-width="2" fill="none"/></svg>';
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export class UI {
  constructor(G) {
    this.G = G; this.sheet = null; this.refreshers = [];
    const app = document.body;
    // верхние цифры
    this.tl = el('div', 'hud hud-tl');
    this.sCoin = el('div', 'stat', IC.coin + '<span>0</span>');
    this.sStr = el('div', 'stat', IC.str + '<span>0</span>');
    this.sH = el('div', 'stat small', IC.height + '<span>0 м</span>');
    this.sPets = el('div', 'stat small', IC.pawc + '<span>0/2</span>');
    this.sLuck = el('div', 'stat small luck', IC.star + '<span></span>');
    this.tl.append(this.sCoin, this.sStr, this.sH, this.sPets, this.sLuck);
    this.top = el('div', 'hud hud-top');
    this.srv = el('div', 'srv', '<i></i><span>Один</span>');
    this.top.append(this.srv);
    // полоска вайпа: «Огненный вайп через 12:34» / «Снежный вайп · ещё 41:12»
    this.wipe = el('div', 'wipe'); document.body.append(this.wipe);
    this.wipe.onclick = () => { if (this.wipe.classList.contains('click')) { SFX.click(); this.openServers(); } };
    this.tr = el('div', 'hud hud-tr');
    // окна с этих кнопок открываются панелью справа; нажал ту же кнопку ещё раз — панель закрылась
    const tog = (key, fn) => () => { SFX.click(); if (this.sheet && this.sheetKey === key) { this.close(); return; } fn(); };
    const bPets = el('button', 'btn orange rbtn', IC.face); bPets.title = 'Мои питомцы'; bPets.onclick = tog('pets', () => this.openPets());
    const bSet = el('button', 'btn gray rbtn', IC.gear); bSet.title = 'Настройки'; bSet.onclick = tog('set', () => this.openSettings());
    const bSrv = el('button', 'btn blue rbtn', IC.right); bSrv.title = 'Серверы'; bSrv.onclick = tog('srv', () => this.openServers());
    // книга питомцев: все питомцы каждого яйца в 4 видах с названиями
    const bBook = el('button', 'btn brown rbtn' + (G.S.bookSeen ? '' : ' can'), IC.book); bBook.title = 'Книга питомцев'; bBook.onclick = tog('book', () => openBook(this));
    this.bookBtn = bBook;
    // прокачка — наверху рядом с книгой, стрелочка вверх («!» — когда хватает денег)
    this.upg = el('button', 'btn rbtn upgbtn', IC.up); this.upg.title = 'Прокачка';
    this.upg.onclick = tog('upg', () => this.openUpgrades());
    // яйца в загоне: кнопка с часами появляется, только когда есть яйца с таймером («!» — какое-то яйцо готово)
    this.eggBtn = el('button', 'btn teal rbtn eggtbtn', IC.hourglass + '<b class="ecnt"></b>'); this.eggBtn.title = 'Яйца в загоне';
    this.eggBtn.onclick = tog('eggs', () => this.openEggs()); this.eggBtn.style.display = 'none';
    this.tr.append(this.eggBtn, this.upg, bBook, bSrv, bPets, bSet);
    // подарки за дни и за время теперь открываются на «Горе подарков» (слева за ларьком следов), кнопок на экране нет
    this.setBtn = bSet;
    G.net.onServers = () => { const f = document.querySelector('.addsrv .set-row'); if (this.srvList && (!f || f.style.display === 'none')) this.srvList(); };
    // прыжок — справа внизу
    this.jumpBtn = el('button', 'btn blue jumpbtn', '<svg class="ic" viewBox="0 0 32 32"><path d="M6 18l10-10 10 10" stroke="#fff" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 26l7-7 7 7" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/></svg><span>Прыжок</span>');
    this.jumpBtn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); G.jump(); });
    // бросок
    this.bar = el('div', 'dock');
    this.slots = el('div', 'slots'); this.slotEls = [];
    for (let k = 0; k < D.INV_SLOTS; k++) {
      const s = el('button', 'slot', `<i>${k + 1}</i>`);
      s.addEventListener('pointerdown', e => e.stopPropagation());
      s.onclick = () => this.slotTap(k);
      this.slots.append(s); this.slotEls.push(s);
    }
    this.bagBtn = el('button', 'btn orange bagbtn', IC.bag + '<span>Рюкзак</span><b class="cnt"></b>'); this.bagBtn.title = 'Рюкзак';
    this.bagBtn.onclick = () => { SFX.click(); this.openBag(); };
    this.slotMenu = el('div', 'slotmenu');
    this.thr = el('button', 'btn yellow throw', IC.egg + '<span>БРОСИТЬ</span><b class="xn"></b>');
    this.bar.append(this.slots, this.bagBtn, this.thr);
    this.invSig = '';
    // АФК на дорожке
    this.afkBtnEl = el('button', 'btn purple afkbtn', IC.moon + '<span>АФК</span>'); this.afkBtnEl.onclick = () => G.setAfk(true);
    this.afkEl = el('div', 'afk', `<div class="afk-t">${IC.moon}<b>АФК</b></div><div class="afk-s">Телефон не уснёт. Ты бежишь по дорожке и копишь силу и деньги.</div><div class="afk-n"></div>`);
    const ab = el('button', 'btn yellow', 'Выйти из АФК'); ab.onclick = () => G.setAfk(false); this.afkEl.append(ab);
    // первое нажатие — шкала, второе (по кнопке или по экрану) — бросок
    this.thr.addEventListener('pointerdown', e => { e.preventDefault(); if (G.mode === 'charge') G.releaseCharge(); else G.startCharge(); });
    this.meterEl = el('div', 'meter', '<div class="lbl"></div><div class="bar"><b></b></div>');
    // над шкалой: сколько яиц бросать (3 и 10 — купить навсегда)
    this.eggSel = el('div', 'eggsel'); this.meterEl.prepend(this.eggSel); this.eggAsk = 0;
    this.ctxBtn = el('button', 'btn pink ctx', IC.shop + '<span>Зайти в ларёк</span>'); this.ctxBtn.onclick = () => { if (this.ctxKey) G.goToStall(this.ctxKey); };
    // арена: кнопки боёв наверху и строка «кто где»
    this.arBar = el('div', 'arbar'); this.arModes = el('div', 'armodes'); this.arStat = el('div', 'arstat');
    for (const N of [1, 2, 3, 4]) { const b = el('button', 'btn purple arm', `${N}×${N}`); b.dataset.n = N; b.onclick = () => { SFX.click(); G.arNew(N); }; this.arModes.append(b); }
    this.arBar.append(this.arModes, this.arStat); document.body.append(this.arBar);
    this.joyEl = el('div', 'joy', '<b></b>');
    this.joyHint = el('div', 'joyhint');
    this.toasts = el('div', 'toasts');
    this.hintEl = el('div', 'hint');
    this.altEl = el('div', 'alt', '<b></b><span></span>');
    // в вертикальном положении телефона — просим повернуть
    this.rot = el('div', 'rotate', `<svg class="rph" viewBox="0 0 120 120"><g class="ph"><rect x="38" y="14" width="44" height="80" rx="9" fill="#fff"/><rect x="43" y="24" width="34" height="58" rx="3" fill="#7cc8ff"/><circle cx="60" cy="88" r="3" fill="#7cc8ff"/></g><path d="M18 70 A44 44 0 0 1 44 22" stroke="#ffd23f" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M36 14l10 8-10 8z" fill="#ffd23f"/></svg><div class="rt">Поверни телефон боком</div><div class="rs">В Яйцеброс играют горизонтально</div>`);
    const rb = el('button', 'btn yellow', 'Повернуть'); rb.onclick = () => G.goLandscape(); this.rot.append(rb);
    this.tbtn = el('button', 'btn purple tbtn', IC.swap + '<span>Обмен</span>');
    this.tbtn.addEventListener('pointerdown', e => e.stopPropagation());
    this.tbtn.onclick = () => { if (this.tfn) this.tfn(); };
    this.askEl = el('div', 'ask');
    app.append(this.tbtn, this.askEl);
    app.append(this.tl, this.top, this.tr, this.jumpBtn, this.bar, this.slotMenu, this.afkBtnEl, this.afkEl, this.meterEl, this.ctxBtn, this.joyEl, this.joyHint, this.toasts, this.hintEl, this.altEl, this.rot);
    this.lastRefresh = 0;
  }
  isOpen() { return !!this.sheet || !!this.resEl || !!this.accEl; }

  update() {
    const G = this.G, S = G.S;
    this.sCoin.lastChild.textContent = D.fmt(S.coins);
    this.sStr.lastChild.textContent = D.fmt(S.str);
    this.sH.lastChild.textContent = 'до ' + D.fmtH(D.maxHeight(S.str));
    this.sPets.lastChild.textContent = S.pets.length + '/' + D.penCap(S.pen);
    const luck = G.totalLuck();
    this.sLuck.style.display = luck ? '' : 'none';
    if (luck) this.sLuck.lastChild.textContent = '+' + Math.round(luck * 100) + '% удачи';
    const can = (S.pen < D.PEN_MAX && S.coins >= D.PEN_COST[S.pen]) || (S.tm < D.TM_MAX && S.coins >= D.TM_COST[S.tm]);
    this.upg.classList.toggle('can', can);
    { const ne = S.eggs.length; this.eggBtn.style.display = ne ? '' : 'none';
      if (ne) { this.eggBtn.querySelector('.ecnt').textContent = ne; this.eggBtn.classList.toggle('can', S.eggs.some(e => G.eggReady(e))); } }
    // ширина кнопок справа сверху: между ними и цифрами слева встаёт надпись сервера и полоска вайпа
    { const w = this.tr.offsetWidth; if (w && w !== this.trw) { this.trw = w; document.documentElement.style.setProperty('--trw', w + 'px'); } }
    { const N = G.eggCount(), xn = this.thr.querySelector('.xn'); xn.textContent = N > 1 ? '×' + N : ''; xn.style.display = N > 1 ? '' : 'none'; }
    const m = G.mode, busy = m !== 'idle' && m !== 'charge';
    this.bar.style.display = busy || G.afk ? 'none' : '';
    this.jumpBtn.style.display = busy || G.afk ? 'none' : '';
    this.setBtn.classList.toggle('can', !!G.newVersion);
    if (busy || G.afk) this.slotMenu.classList.remove('on');
    this.thr.style.display = busy || G.aucOn || G.arOn ? 'none' : '';
    // клетки инвентаря
    const sig = S.inv.map(p => D.petKey(p) + ':' + p.r + ':' + (p.s || 1)).join('|') + '#' + S.bag.length;
    if (sig !== this.invSig) {
      this.invSig = sig;
      this.slotEls.forEach((s, k) => {
        const p = S.inv[k];
        s.className = 'slot' + (p ? ' r' + p.r : ' empty');
        s.innerHTML = `<i>${k + 1}</i>`;
        if (p) { const img = el('img'); petThumb(p, img); s.append(img); }
      });
      const c = this.bagBtn.querySelector('.cnt'); c.textContent = S.bag.length ? (S.bag.length > 999 ? '999+' : S.bag.length) : ''; c.style.display = S.bag.length ? '' : 'none';
      this.slotMenu.classList.remove('on');
    }
    this.joyHint.style.visibility = busy ? 'hidden' : '';
    // сервер
    const k = G.net.server;
    if (k === null || k === undefined) { this.srv.className = 'srv'; this.srv.lastChild.textContent = 'Игра без сервера'; }
    else { const n = 1 + [...G.others.values()].filter(o => o.st).length; this.srv.className = 'srv' + (G.net.online ? ' on' : ''); this.srv.lastChild.textContent = G.arOn ? `Арена · игроков: ${n}` : G.aucOn && G.house ? `Аукцион · этаж ${G.house.floor} · игроков: ${n}` : `${G.serverName(k)} · загон №${G.plot + 1} · игроков: ${n}`; }
    const now = performance.now();
    if (this.sheet && now - this.lastRefresh > 400) { this.lastRefresh = now; this.refreshers.forEach(f => f()); }
  }

  toast(text, big, color) {
    const t = el('div', 'toast' + (big === 'big' ? ' big' : ''), esc(text));
    if (color) t.style.color = color;
    this.toasts.append(t);
    while (this.toasts.children.length > 4) this.toasts.firstChild.remove();
    setTimeout(() => t.remove(), big === 'big' ? 1600 : 2800);
  }
  hint(text) { this.hintEl.classList.toggle('on', !!text); if (text) this.hintEl.textContent = text; }
  num(text, color, x, y) {
    document.querySelectorAll('.num').forEach(n => n.remove());
    const n = el('div', 'num', esc(text)); n.style.left = x + 'px'; n.style.top = Math.min(innerHeight * 0.45, Math.max(120, y)) + 'px'; n.style.color = color;
    document.body.append(n); setTimeout(() => n.remove(), 2600);
  }
  banner(text, color, admin) {
    const b = el('div', 'banner' + (admin ? ' admin' : ''), esc(text)); if (!admin) b.style.color = color;
    document.body.append(b); setTimeout(() => b.remove(), admin ? 3500 : 2200);
  }
  flash() { const f = el('div', 'flash'); document.body.append(f); setTimeout(() => f.remove(), 800); }
  float(text, x, y, cls) {
    if (document.querySelectorAll('.float').length > 14) return;
    const f = el('div', 'float' + (cls ? ' ' + cls : ''), esc(text)); f.style.left = x + 'px'; f.style.top = y + 'px';
    document.body.append(f); setTimeout(() => f.remove(), 1000);
  }
  meter(on, p, label, sub, stop) {
    this.meterEl.classList.toggle('on', !!on);
    this.meterEl.classList.toggle('stop', !!stop);
    this.thr.classList.toggle('aim', !!on && !stop);
    this.eggSel.style.display = on && !stop ? '' : 'none';
    if (!on) return;
    if (!stop) this.drawEggSel();
    this.meterEl.querySelector('.bar b').style.left = (p * 100) + '%';
    this.meterEl.querySelector('.lbl').innerHTML = stop ? `${esc(label)}<small>${esc(sub)} · бросаю!</small>` : `${esc(label)}<small>${esc(sub)} · нажми на экран!</small>`;
  }

  // кнопки «1 яйцо / 3 яйца / 10 яиц» на шкале броска; некупленные — с ценой, покупка в 2 нажатия
  drawEggSel(force) {
    const G = this.G, S = G.S, cur = G.eggCount();
    const sig = cur + '|' + D.MULTI.map(m => (G.eggOwned(m.n) ? 'o' : S.coins >= m.cost ? 'y' : 'n')).join('') + '|' + this.eggAsk;
    if (!force && sig === this.eggSig) return;
    this.eggSig = sig; this.eggSel.innerHTML = '';
    for (const m of D.MULTI) {
      const own = G.eggOwned(m.n), ask = this.eggAsk === m.n;
      const cls = 'esel' + (own ? (m.n === cur ? ' on' : '') : ' lock' + (S.coins >= m.cost ? ' can' : '')) + (ask ? ' buy' : '');
      const sub = own ? (m.n === cur ? 'выбрано' : 'выбрать') : ask ? `купить за ${D.fmt(m.cost)}?` : `${LOCK}навсегда · ${D.fmt(m.cost)}`;
      const b = el('button', cls, `${eggsIcon(m.n)}<div><span>${m.w}</span><small>${sub}</small></div>`);
      b.onclick = e => { e.stopPropagation(); b.blur(); this.eggTap(m); };
      this.eggSel.append(b);
    }
  }
  eggTap(m) {
    const G = this.G, S = G.S;
    SFX.click();
    if (G.eggOwned(m.n)) { G.setEggN(m.n); this.eggAsk = 0; this.drawEggSel(true); return; }
    if (S.coins < m.cost) { this.toast(`Не хватает монет: ${m.w} навсегда стоят ${D.fmt(m.cost)}`); return; }
    if (this.eggAsk !== m.n) { // первое нажатие — спрашиваем, второе — покупаем
      this.eggAsk = m.n; clearTimeout(this.eggAskT); this.eggAskT = setTimeout(() => { this.eggAsk = 0; }, 5000);
      this.drawEggSel(true); return;
    }
    this.eggAsk = 0;
    if (G.buyMulti(m.n) === 'ok') this.toast(`Куплено! Теперь можно бросать по ${m.w}`, 'big', '#fff36b');
    this.drawEggSel(true);
  }

  altitude(a, name) {
    this.altEl.classList.toggle('on', a !== null && a !== undefined);
    if (a === null || a === undefined) return;
    this.altEl.firstChild.textContent = D.fmtH(a);
    this.altEl.lastChild.textContent = name + ' яйцо';
  }
  joy(on, ox, oy, dx, dy) {
    this.joyEl.classList.toggle('on', !!on);
    if (!on) return;
    this.joyEl.style.left = (ox - 65) + 'px'; this.joyEl.style.top = (oy - 65) + 'px';
    this.joyEl.firstChild.style.transform = `translate(${dx}px, ${dy}px)`;
  }
  ctx(key) {
    this.ctxBtn.classList.toggle('on', !!key);
    if (key === this.ctxKey) return;
    this.ctxKey = key;
    if (key === 'sell') { this.ctxBtn.className = 'btn ctx on'; this.ctxBtn.innerHTML = IC.coin + '<span>Продать питомцев</span>'; }
    else if (key === 'fuse') { this.ctxBtn.className = 'btn purple ctx on'; this.ctxBtn.innerHTML = IC.fuse + '<span>Объединить питомцев</span>'; }
    else if (key === 'gift') { this.ctxBtn.className = 'btn pink ctx on'; this.ctxBtn.innerHTML = IC.gift + '<span>Открыть подарки</span>'; }
    else if (key === 'auc') { this.ctxBtn.className = 'btn orange ctx on'; this.ctxBtn.innerHTML = IC.coin + '<span>Аукцион: купить питомца</span>'; }
    else if (key === 'lift') { this.ctxBtn.className = 'btn blue ctx on'; this.ctxBtn.innerHTML = IC.up + '<span>Лифт: выбрать этаж</span>'; }
    else if (key === 'arexit') { this.ctxBtn.className = 'btn ctx on'; this.ctxBtn.innerHTML = IC.right + '<span>Выйти с арены</span>'; }
    else if (key === 'exit') { this.ctxBtn.className = 'btn ctx on'; this.ctxBtn.innerHTML = IC.right + '<span>Выйти из аукциона</span>'; }
    else if (key === 'wheel') { this.ctxBtn.className = 'btn orange ctx on wheelctx'; this.ctxBtn.innerHTML = IC.star + '<span>Крутить колесо фортуны!</span>'; }
    else if (key) { this.ctxBtn.className = 'btn pink ctx on'; this.ctxBtn.innerHTML = IC.shop + '<span>Зайти в ларёк следов</span>'; }
  }
  // ---------- клетки инвентаря ----------
  slotTap(k) {
    const G = this.G, S = G.S, p = S.inv[k], m = this.slotMenu;
    SFX.click();
    if (!p) { this.toast(S.bag.length ? 'Клетка пустая. Достань питомца из рюкзака' : 'Клетка пустая. Сюда попадают питомцы из вылупления и с фермы'); if (S.bag.length) this.openBag(); return; }
    if (m.classList.contains('on') && m.dataset.k === String(k)) { m.classList.remove('on'); return; }
    m.dataset.k = k; m.innerHTML = '';
    m.append(el('div', 'nm', esc(D.petName(p))), el('div', 'sub', `+${D.fmt(D.petIncome(p))}/с · продать за ${D.fmt(D.sellPrice(p))}`));
    if (D.auraOf(p)) m.append(auraTag(D.auraOf(p)));
    if (D.auraOf2(p)) m.append(auraTag(D.auraOf2(p)));
    const row = el('div', 'btns');
    const full = S.pets.length >= D.penCap(S.pen);
    const f = el('button', 'btn', full ? 'Ферма полная' : 'На ферму'); f.disabled = full;
    f.onclick = () => { if (G.fromInv(k)) this.toast('Питомец на ферме!'); m.classList.remove('on'); };
    const bg = el('button', 'btn orange', 'В рюкзак'); bg.onclick = () => { G.invToBag(k); this.toast('Убран в рюкзак'); m.classList.remove('on'); };
    const d = el('button', 'btn gray', 'Удалить'); d.onclick = () => { if (!d.classList.contains('confirm')) { d.classList.add('confirm'); d.textContent = 'Точно?'; return; } G.deletePet('inv', k); m.classList.remove('on'); };
    row.append(f, bg, d); m.append(row);
    const r = this.slotEls[k].getBoundingClientRect();
    m.style.left = Math.max(110, Math.min(innerWidth - 110, r.left + r.width / 2)) + 'px';
    m.style.bottom = (innerHeight - r.top + 10) + 'px';
    m.classList.add('on');
  }
  // ---------- АФК ----------
  afkBtn(on) { this.afkBtnEl.classList.toggle('on', !!on); }
  afk(on) { this.afkEl.classList.toggle('on', !!on); this.afkBtnEl.classList.remove('on'); }
  afkStats(str, coins, secs, strPs, coinPs) {
    const now = performance.now(); if (now - (this.afkT || 0) < 400) return; this.afkT = now;
    const m = Math.floor(secs / 60), sec = Math.floor(secs % 60);
    this.afkEl.querySelector('.afk-n').innerHTML = `<span>Время: <b>${m}:${String(sec).padStart(2, '0')}</b></span><span>Сила: <b>+${D.fmt(str)}</b> (+${D.fmt(strPs)}/с)</span><span>Деньги: <b>+${D.fmt(coins)}</b> (+${D.fmt(coinPs)}/с)</span>`;
  }

  // ---------- обмен ----------
  tradeBtn(on, x, y, name, fn) {
    this.tbtn.classList.toggle('on', !!on);
    if (!on) { this.tfn = null; return; }
    this.tfn = fn;
    this.tbtn.style.left = Math.max(60, Math.min(innerWidth - 60, x)) + 'px'; this.tbtn.style.top = Math.max(70, y) + 'px';
    this.tbtn.title = 'Обменяться с ' + name;
  }
  tradeAsk(a) {
    this.askEl.classList.toggle('on', !!a);
    if (!a) return;
    this.askEl.innerHTML = `<div class="t">${IC.swap}<span><b>${esc(a.name)}</b> хочет обменяться питомцами!</span></div><div class="btns"></div>`;
    const y = el('button', 'btn', 'Принять'), n = el('button', 'btn gray', 'Нет');
    y.onclick = () => this.G.tradeAnswer(true); n.onclick = () => this.G.tradeAnswer(false);
    this.askEl.querySelector('.btns').append(y, n);
  }
  openTrade() {
    const G = this.G;
    this.open('Обмен', 'purple', b => { this.tradeBody = b; this.refreshTrade(); });
    this.sheet.classList.add('trade-sheet');
    // крестик = отмена обмена
    this.sheet.querySelector('.x').onclick = () => G.tradeCancel();
    this.sheet.onpointerdown = null;
  }
  closeTrade() { if (this.sheet && this.sheet.classList.contains('trade-sheet')) this.close(); this.tradeBody = null; }
  refreshTrade() {
    const G = this.G, S = G.S, t = G.trade, b = this.tradeBody;
    if (!t || !b || !b.isConnected) return;
    b.innerHTML = '';
    const mine = t.my.map(i => S.inv[i]).filter(Boolean);
    const cols = el('div', 'tcols');
    const colA = el('div', 'tcol'), colB = el('div', 'tcol');
    colA.append(el('div', 'h4', 'Ты отдаёшь' + (t.ok ? ' ✓ готов' : '')));
    colB.append(el('div', 'h4', `${esc(t.name)} отдаёт` + (t.tok ? ' ✓ готов' : '')));
    const mini = (p, onTap) => { const c = el('div', 'mini r' + p.r); const img = el('img'); petThumb(p, img); c.append(img, el('div', 'nm', esc(D.petName(p)))); if (onTap) c.onclick = onTap; return c; };
    const ga = el('div', 'tgrid'); t.my.forEach(i => { const p = S.inv[i]; if (p) ga.append(mini(p, () => G.tradeToggle(i))); }); if (!mine.length) ga.append(el('div', 'info', 'Пока ничего. Выбери питомцев из инвентаря ниже.'));
    const gb = el('div', 'tgrid'); t.their.forEach(p => gb.append(mini(p))); if (!t.their.length) gb.append(el('div', 'info', t.wait ? 'Ждём, когда игрок примет обмен…' : 'Игрок пока ничего не выбрал.'));
    colA.append(ga); colB.append(gb); cols.append(colA, colB); b.append(cols);
    const row = el('div', 'set-row');
    const ready = el('button', 'btn' + (t.ok ? ' gray' : ''), t.ok ? 'Передумал' : 'Готово ✓');
    ready.disabled = t.wait; ready.onclick = () => G.tradeReady();
    const cancel = el('button', 'btn pink', 'Отменить'); cancel.onclick = () => G.tradeCancel();
    row.append(ready, cancel); b.append(row);
    b.append(el('div', 'info', t.ok && t.tok ? 'Оба готовы — меняемся…' : 'Когда оба нажмут «Готово», питомцы поменяются. Меняться можно только питомцами из инвентаря.'));
    b.append(el('div', 'h4', `Твой инвентарь (${S.inv.length}) — нажми, чтобы отдать`));
    if (!S.inv.length) b.append(el('div', 'info', 'Инвентарь пустой. Убери питомцев с фермы в инвентарь (кнопка с мордочкой), чтобы ими меняться.'));
    const gi = el('div', 'tgrid');
    S.inv.forEach((p, i) => { const c = mini(p, () => G.tradeToggle(i)); if (t.my.includes(i)) c.classList.add('sel'); gi.append(c); });
    b.append(gi);
  }

  // ---------- результат вылупления ----------
  result(p, o, cb) {
    const G = this.G, b = D.BIOMES[p.b];
    const chance = p.i < 0 ? D.chanceRarity(p.b, 4, o.luck) : D.petChance(p.i, o.luck);
    const r = el('div', 'result');
    r.innerHTML = `<div class="nm" style="color:${p.r ? shadeText(D.RARITY[p.r].color) : 'var(--ink)'}">${esc(D.petName(p))}</div>
      <div class="rows"><span>Яйцо: <b>${esc(b.name)}</b></span><span>Шанс: <b>${D.fmtPct(chance)}</b></span><span>Число: <b>${D.fmt(o.n)}</b></span><span>Доход: <b>+${D.fmt(D.petIncome(p))}/с</b></span><span>Размер: <b style="color:${shadeSize(D.SIZES[D.sizeIdx(D.sizeOf(p))].color)}">${esc(D.sizeName(p))} ${D.fmtSize(D.sizeOf(p))}</b></span><span>Удача на ферме: <b>+${fmtLuck(D.petLuck(p))}</b></span>${D.auraOf(p) ? `<span>Аура: <b style="color:${shadeAura(D.auraOf(p))}">${esc(D.auraOf(p).name)} +${D.fmt(D.auraOf(p).bonus)}/с</b></span>` : ''}</div>
      <div class="btns"></div>`;
    const bt = r.querySelector('.btns');
    const done = (c) => { SFX.click(); r.remove(); this.resEl = null; cb(c); };
    if (!o.full) {
      const k = el('button', 'btn', IC.pawc + 'В загон!'); k.onclick = () => done('keep'); bt.append(k);
    } else {
      const k = el('button', 'btn', `Поменять: ${esc(D.petName(o.weak))}`); k.onclick = () => done('replace'); bt.append(k);
    }
    { const iv = el('button', 'btn blue', o.invSlotsFull ? 'В рюкзак' : 'В инвентарь'); iv.onclick = () => done('inv'); bt.append(iv); }
    const rl = el('button', 'btn gray', 'Отпустить'); rl.onclick = () => done('release'); bt.append(rl);
    if (o.full) { const n = el('div', 'info', o.invSlotsFull ? 'Загон полный! Если поменять, слабый питомец уйдёт из загона в рюкзак (инвентарь занят), а новый встанет на его место.' : 'Загон полный! Если поменять, слабый питомец уйдёт из загона в инвентарь, а новый встанет на его место.'); n.style.margin = '0 0 8px'; r.insertBefore(n, bt); }
    document.body.append(r); this.resEl = r;
  }

  // бросок 3 или 10 яиц: все питомцы сразу и две кнопки — лучших в загон или всех в инвентарь
  resultMulti(list, o, cb) {
    list = list.slice().sort((a, c) => D.petIncome(c.p) - D.petIncome(a.p)); // самые доходные — первыми
    const N = list.length, sum = list.reduce((a, x) => a + D.petIncome(x.p), 0), bestN = Math.max(...list.map(x => x.n));
    const r = el('div', 'result multi');
    r.innerHTML = `<div class="nm">${N} ${D.petsWord(N)}${o.b >= 0 ? ' · ' + esc(D.BIOMES[o.b].name) + ' яйцо' : ''}</div><div class="rows"><span>Доход всех: <b>+${D.fmt(sum)}/с</b></span><span>Лучшее число: <b>${D.fmt(bestN)}</b></span></div>`;
    const g = el('div', 'mres' + (N > 3 ? ' many' : ''));
    for (const { p } of list) {
      const c = el('div', 'mini r' + p.r), img = el('img'); petThumb(p, img);
      c.append(img, el('div', 'nm', esc(D.petName(p))), el('div', 'inc', '+' + D.fmt(D.petIncome(p)) + '/с'));
      if (D.auraOf(p)) c.append(el('div', 'au', esc(D.auraOf(p).name)));
      g.append(c);
    }
    const info = el('div', 'info', o.free >= N ? 'Места в загоне хватит всем.' : o.free > 0 ? `В загоне свободно ${o.free}: туда встанут лучшие, остальные — в инвентарь.` : 'Загон полный: новые встанут вместо слабых, если они лучше.');
    const bt = el('div', 'btns');
    const done = c => { SFX.click(); r.remove(); this.resEl = null; cb(c); };
    const k = el('button', 'btn', IC.pawc + (o.free >= N ? 'Все — в загон!' : 'Лучших — в загон')); k.onclick = () => done('best');
    const iv = el('button', 'btn blue', 'Все — в инвентарь'); iv.onclick = () => done('inv');
    bt.append(k, iv);
    r.append(g, info, bt);
    document.body.append(r); this.resEl = r;
  }

  // ---------- яйцо упало: эффект и «В загон» ----------
  eggCard(list, cb) {
    const N = list.length, sameB = list.every(x => x.b === list[0].b);
    const r = el('div', 'result multi eggcard' + (N === 1 ? ' one' : N > 3 ? ' many' : ''));
    r.innerHTML = `<div class="nm">${N > 1 ? `${N} ${D.eggsWord(N)}` + (sameB ? ' · ' : '') : ''}${sameB ? esc(D.BIOMES[list[0].b].name) + ' яйцо' : ''}</div>`;
    const g = el('div', 'egrid' + (N > 3 ? ' many' : ''));
    for (const x of list) {
      const c = el('div', 'ecell r' + x.r + (x.a >= 0 ? ' au' : ''));
      const ic = el('div', 'eic'); ic.append(eggIcon(x.b, 56, 72)); c.append(ic);
      c.append(el('div', 'efx', esc(EFX[x.r])));
      if (x.a >= 0) c.append(el('div', 'eau', N > 3 ? 'Аура' : 'Эффект ауры'));
      c.append(el('div', 'etm', IC.hourglass + '<span>' + D.fmtLeft(x.dur) + '</span>'));
      g.append(c);
    }
    const info = el('div', 'info', (N > 1 ? 'Положи яйца в загон — там пойдёт таймер.' : 'Положи яйцо в загон — там пойдёт таймер.') + ' Чем реже питомец внутри, тем дольше ждать. Время вышло — жми «Готово» и вылупляй!');
    const bt = el('div', 'btns');
    const k = el('button', 'btn', IC.egg + (N > 1 ? 'Все — в загон!' : 'В загон!'));
    k.onclick = () => { SFX.click(); r.remove(); this.resEl = null; cb(); };
    bt.append(k); r.append(g, info, bt);
    document.body.append(r); this.resEl = r;
  }
  // над яйцами в загоне: сколько осталось, у готовых — кнопка «Готово»
  penTags(tags) {
    if (!this.tagBox) { this.tagBox = el('div', 'etags'); document.body.append(this.tagBox); this.tagEls = new Map(); }
    const seen = new Set(), put = [];
    tags.forEach((t, k) => {
      if (t.y < 64 || t.y > innerHeight - 20) return; // не под кнопками сверху
      if (put.some(p => Math.abs(p.x - t.x) < 74 && Math.abs(p.y - t.y) < 30)) return;
      put.push(t);
      let o = this.tagEls.get(t.id);
      if (!o) {
        const d = el('div', 'etag r' + t.r), s = el('span', 'ett'), b = el('button', 'btn etbtn', 'Готово');
        b.addEventListener('pointerdown', e => e.stopPropagation());
        b.onclick = () => { SFX.click(); this.G.hatchPenEgg(t.id); };
        d.append(s, b); this.tagBox.append(d);
        o = { d, s, txt: '', rd: null }; this.tagEls.set(t.id, o);
      }
      seen.add(t.id);
      const rd = t.left <= 0;
      if (rd !== o.rd) { o.rd = rd; o.d.classList.toggle('ready', rd); }
      if (!rd) { const tx = D.fmtLeft(t.left); if (tx !== o.txt) { o.txt = tx; o.s.innerHTML = IC.hourglass + tx; } }
      o.d.style.transform = `translate(${Math.round(t.x)}px, ${Math.round(t.y)}px) translate(-50%, -100%)`;
      o.d.style.zIndex = String(100 - put.length); o.d.style.display = '';
    });
    for (const [id, o] of this.tagEls) {
      if (seen.has(id)) continue;
      if (this.G.S.eggs.some(e => e.id === id)) o.d.style.display = 'none'; else { o.d.remove(); this.tagEls.delete(id); }
    }
  }
  // кнопка с часами: все яйца в загоне — сколько осталось, у готовых «Готово»
  openEggs() {
    const G = this.G, S = G.S;
    this.sideNext = 'eggs';
    const b = this.open('Яйца в загоне', 'teal', null);
    let sig = null, rows = [];
    const build = (list, readyN) => {
      b.innerHTML = ''; rows = [];
      if (!list.length) { b.append(el('div', 'info', 'Яиц пока нет. Брось яйцо и положи его в загон — тут появится таймер.')); return; }
      b.append(el('div', 'info', `Яиц в загоне: ${list.length} из ${G.EGG_MAX}. Чем реже питомец внутри, тем дольше таймер.`));
      if (readyN > 1) {
        const all = el('button', 'btn eall', `Вылупить все готовые (${Math.min(10, readyN)})`);
        all.onclick = () => { SFX.click(); G.hatchAllReady(); }; b.append(all);
        if (readyN > 10) b.append(el('div', 'info', 'За раз вылупляется не больше 10 яиц.'));
      }
      for (const e of list) {
        const row = el('div', 'erow r' + e.r + (e.final && e.final.a >= 0 ? ' au' : ''));
        const ic = el('div', 'eic'); ic.append(eggIcon(e.b, 44, 56));
        const mid = el('div', 'emid');
        mid.append(el('b', '', esc(D.BIOMES[e.b].name) + ' яйцо'));
        const fx = el('div', 'efxs'); fx.append(el('span', 'efx', esc(EFX[e.r]))); if (e.final && e.final.a >= 0) fx.append(el('span', 'eau', 'Аура')); mid.append(fx);
        const right = el('div', 'eright'), bar = el('div', 'ebar', '<b></b>'), tm = el('div', 'etime');
        const go = el('button', 'btn etbtn', 'Готово'); go.onclick = () => { SFX.click(); G.hatchPenEgg(e.id); };
        right.append(tm, bar, go);
        row.append(ic, mid, right); b.append(row);
        rows.push({ e, row, bar: bar.firstChild, tm });
      }
    };
    const draw = () => {
      const now = Date.now(), list = S.eggs.slice().sort((a, c) => (a.t0 + a.dur) - (c.t0 + c.dur));
      const readyN = list.filter(e => G.eggReady(e, now)).length;
      const s2 = list.map(e => e.id + (G.eggReady(e, now) ? '+' : '')).join(',');
      if (s2 !== sig) { sig = s2; build(list, readyN); }
      for (const x of rows) {
        const left = x.e.t0 + x.e.dur - now, rd = left <= 0;
        x.row.classList.toggle('ready', rd);
        x.bar.style.width = Math.min(100, Math.max(2, (1 - left / x.e.dur) * 100)) + '%';
        x.tm.textContent = rd ? 'Готово!' : 'осталось ' + D.fmtLeft(left);
      }
    };
    draw(); this.refreshers.push(draw);
  }

  // ---------- окна ----------
  open(title, cls, body, tabs) {
    this.close();
    const side = this.sideNext; this.sideNext = null; // прокачка, питомцы, серверы, настройки — панелью справа
    const bg = el('div', 'sheet-bg' + (side ? ' side' : '')), sh = el('div', 'sheet');
    const h = el('div', 'sheet-h ' + (cls || ''), `<div class="t">${esc(title)}</div>`);
    if (side) h.append(panelFullBtn(this, bg, 'x fs'));
    const x = el('button', 'x', IC.x); x.title = 'Закрыть'; x.onclick = () => { SFX.click(); this.close(); }; h.append(x);
    sh.append(h);
    if (tabs) sh.append(tabs);
    const b = el('div', 'sheet-b'); sh.append(b);
    bg.append(sh); bg.addEventListener('pointerdown', e => { if (e.target === bg) this.close(); });
    document.body.append(bg);
    this.sheet = bg; this.body = b; this.refreshers = []; this.sheetKey = side || null; this.sideCls();
    if (body) body(b);
    return b;
  }
  close() { if (this.sheet) { this.sheet.remove(); this.sheet = null; this.refreshers = []; } this.sheetKey = null; this.sideCls(); }
  // панель на четверть экрана: кнопки сверху справа остаются видны и нажимаются
  sideCls() { const s = this.sheet; document.body.classList.toggle('side-open', !!s && s.classList.contains('side') && !s.classList.contains('full')); }

  openUpgrades() {
    const G = this.G, S = G.S;
    this.sideNext = 'upg';
    this.open('Прокачка', 'orange', b => {
      const fill = () => {
        b.innerHTML = ''; this.refreshers = [];
        // загон
        const pen = el('div', 'ucard');
        const pp = el('div', 'pics');
        const i1 = el('img'); fenceThumb(S.pen, i1); pp.append(i1);
        if (S.pen < D.PEN_MAX) { pp.insertAdjacentHTML('beforeend', IC.arr); const i2 = el('img'); fenceThumb(S.pen + 1, i2); pp.append(i2); }
        const pi = el('div');
        pi.innerHTML = `<h3>Загон</h3><div class="lv">Уровень ${S.pen} из ${D.PEN_MAX}</div><div class="lvdots">${Array.from({ length: D.PEN_MAX }, (_, k) => `<i class="${k < S.pen ? 'on' : ''}"></i>`).join('')}</div>` +
          (S.pen < D.PEN_MAX ? `<div class="row"><span>Мест: <b>${D.penCap(S.pen)} → ${D.penCap(S.pen + 1)}</b></span></div><div class="row"><span>Забор: <b>${esc(D.FENCES[S.pen + 1].name)}</b></span></div>` : `<div class="row"><span>Мест: <b>${D.penCap(S.pen)}</b></span></div><div class="max">Максимум!</div>`);
        if (S.pen < D.PEN_MAX) {
          const btn = el('button', 'btn'); pi.append(btn);
          const upd = () => { const c = D.PEN_COST[S.pen], ok = S.coins >= c; btn.disabled = !ok; btn.innerHTML = ok ? `${IC.up} Улучшить за ${D.fmt(c)}` : `${IC.coin} Нужно ${D.fmt(c)} (ещё ${D.fmt(c - S.coins)})`; };
          upd(); this.refreshers.push(upd);
          btn.onclick = () => { if (G.buyPen()) fill(); };
        }
        pen.append(pp, pi);
        // дорожка
        const tm = el('div', 'ucard');
        const tp = el('div', 'pics');
        const j1 = el('img'); tmThumb(S.tm, j1); tp.append(j1);
        if (S.tm < D.TM_MAX) { tp.insertAdjacentHTML('beforeend', IC.arr); const j2 = el('img'); tmThumb(S.tm + 1, j2); tp.append(j2); }
        const ti = el('div'); const L = S.tm;
        ti.innerHTML = `<h3>Беговая дорожка</h3><div class="lv">Уровень ${L} из ${D.TM_MAX} · ${esc(D.TREADMILLS[L].name)}</div><div class="lvdots">${Array.from({ length: D.TM_MAX }, (_, k) => `<i class="${k < L ? 'on' : ''}"></i>`).join('')}</div>` +
          (L < D.TM_MAX ? `<div class="row"><span>Скорость: <b>${D.tmSpeed(L)} → ${D.tmSpeed(L + 1)} км/ч</b></span><span>Разгон: <b>${fmtS(D.tmRamp(L))} → ${fmtS(D.tmRamp(L + 1))}</b></span></div><div class="row"><span>Сила: <b>+${D.fmt(D.tmGain(L))} → +${D.fmt(D.tmGain(L + 1))} в секунду</b></span></div><div class="row"><span>Вид: <b>${esc(D.TREADMILLS[L + 1].name)}</b></span></div>`
            : `<div class="row"><span>Скорость: <b>${D.tmSpeed(L)} км/ч</b></span><span>Сила: <b>+${D.fmt(D.tmGain(L))}/с</b></span></div><div class="max">Максимум!</div>`);
        if (L < D.TM_MAX) {
          const btn = el('button', 'btn blue'); ti.append(btn);
          const upd = () => { const c = D.TM_COST[S.tm], ok = S.coins >= c; btn.disabled = !ok; btn.innerHTML = ok ? `${IC.up} Улучшить за ${D.fmt(c)}` : `${IC.coin} Нужно ${D.fmt(c)} (ещё ${D.fmt(c - S.coins)})`; };
          upd(); this.refreshers.push(upd);
          btn.onclick = () => { if (G.buyTm()) fill(); };
        }
        tm.append(tp, ti);
        const info = el('div', 'info', 'Деньги приносят питомцы в загоне. Сила — с беговой дорожки: чем больше силы, тем выше летит яйцо и тем круче питомцы.');
        b.append(pen, tm, info);
      };
      fill();
    });
  }

  openPets(tab = 'pen', egg = -1) {
    const G = this.G, S = G.S;
    this.sideNext = 'pets';
    const tabs = el('div', 'tabs');
    const t1 = el('button', 'tab'), t3 = el('button', 'tab'), t4 = el('button', 'tab'), t2 = el('button', 'tab'), t5 = el('button', 'tab');
    tabs.append(t1, t3, t4, t2, t5);
    const b = this.open('Мои питомцы', 'orange', null, tabs);
    const found = () => Object.keys(S.found).length;
    const names = () => { t1.textContent = `На ферме ${S.pets.length}/${D.penCap(S.pen)}`; t3.textContent = `Инвентарь ${S.inv.length}/${G.INV_SLOTS}`; t4.textContent = `Рюкзак ${S.bag.length}`; t5.textContent = `Ауры ${Object.keys(S.af || {}).length}/${D.AURAS.length.toLocaleString('ru-RU')}`; t2.textContent = `Коллекция ${found()}/${D.PET_COUNT}`; };
    const sel = (t) => { [t1, t2, t3, t4, t5].forEach(x => x.classList.toggle('on', x === t)); names(); };
    const confirmBtn = (btn, text, fn) => { btn.onclick = () => { if (!btn.classList.contains('confirm')) { btn.classList.add('confirm'); btn.textContent = text; return; } fn(); }; };
    const card = (p) => {
      const c = el('div', 'pcard r' + p.r);
      const img = el('img'); petThumb(p, img);
      const z = D.SIZES[D.sizeIdx(D.sizeOf(p))];
      const sz = el('div', 'size', `${esc(D.sizeName(p))} ${D.fmtSize(D.sizeOf(p))}`); sz.style.color = shadeSize(z.color);
      c.append(img, el('div', 'nm', esc(D.petName(p))), sz, el('div', 'sub', esc(D.BIOMES[p.b].name) + ' яйцо'), el('div', 'inc', '+' + D.fmt(D.petIncome(p)) + '/с · +' + fmtLuck(D.petLuck(p)) + ' удачи'));
      const au = D.auraOf(p); if (au) c.append(auraTag(au));
      const au2 = D.auraOf2(p); if (au2) c.append(auraTag(au2));
      return c;
    };
    const showPen = () => {
      sel(t1); b.innerHTML = '';
      b.append(el('div', 'info', `На ферме питомцы приносят деньги: +${D.fmt(G.income())} монет в секунду и удачу: +${fmtLuck(G.petsLuck())}. Чем больше питомец, тем больше он даёт денег и удачи. Лишних можно убрать в инвентарь или удалить.`));
      if (!S.pets.length) { b.append(el('div', 'info', 'На ферме пусто. Нажми «Бросить», чтобы вылупился питомец, или поставь кого-нибудь из инвентаря.')); return; }
      const grid = el('div', 'grid');
      const order = S.pets.map((p, i) => ({ p, i })).sort((a, c) => D.petIncome(c.p) - D.petIncome(a.p));
      for (const { p, i } of order) {
        const c = card(p);
        const ib = el('button', 'btn blue', S.inv.length >= G.INV_SLOTS ? 'В рюкзак' : 'В инвентарь');
        ib.onclick = () => { SFX.click(); const w = G.toInv(i); this.toast(w === 'inv' ? 'Убран в инвентарь' : 'Инвентарь полный — убран в рюкзак'); showPen(); };
        const db = el('button', 'btn gray', 'Удалить');
        confirmBtn(db, 'Точно удалить?', () => { G.deletePet('pen', i); showPen(); });
        c.append(ib, db); grid.append(c);
      }
      b.append(grid);
    };
    const showInv = () => {
      sel(t3); b.innerHTML = '';
      const full = S.pets.length >= D.penCap(S.pen);
      b.append(el('div', 'info', `Инвентарь — это 7 клеток внизу экрана. Там питомцы не приносят деньги, но их можно продать в ларьке или обменять. Если клетки заняты, питомцы сами идут в рюкзак. Занято: ${S.inv.length}/${G.INV_SLOTS}.${full ? ' Ферма полная — чтобы поставить питомца, убери кого-нибудь с фермы или прокачай загон.' : ''}`));
      if (!S.inv.length) { b.append(el('div', 'info', 'Инвентарь пустой.')); return; }
      const grid = el('div', 'grid');
      const order = S.inv.map((p, i) => ({ p, i })).sort((a, c) => D.petIncome(c.p) - D.petIncome(a.p));
      for (const { p, i } of order) {
        const c = card(p);
        c.append(el('div', 'tag', 'в инвентаре'));
        const fb = el('button', 'btn', full ? 'Ферма полная' : 'На ферму');
        fb.disabled = full;
        fb.onclick = () => { SFX.click(); if (G.fromInv(i)) { this.toast('Питомец на ферме!'); showInv(); } };
        const bb = el('button', 'btn orange', 'В рюкзак');
        bb.onclick = () => { SFX.click(); G.invToBag(i); showInv(); };
        const db = el('button', 'btn gray', 'Удалить');
        confirmBtn(db, 'Точно удалить?', () => { G.deletePet('inv', i); showInv(); });
        c.append(fb, bb, db); grid.append(c);
      }
      b.append(grid);
    };
    const showBag = () => {
      sel(t4); b.innerHTML = '';
      this.fillBag(b, card, confirmBtn, showBag);
    };
    const showEggs = () => {
      sel(t2); b.innerHTML = '';
      b.append(el('div', 'info', `Чем выше бросок, тем круче яйцо. Ты бросал до ${D.fmtH(S.best || 0)}. Нажми на яйцо, чтобы увидеть, кто в нём живёт.`));
      const grid = el('div', 'eggs');
      D.BIOME_ORDER.forEach(bi => { const B = D.BIOMES[bi]; // по высоте, новые яйца — на своих местах
        const n = B.list.filter((_, i) => S.found[bi + ':' + i]).length + (S.found[bi + ':-1'] ? 1 : 0);
        const c = el('button', 'ecard' + ((S.best || 0) >= B.h || n ? '' : ' locked'));
        c.append(eggIcon(bi), el('div', 'nm', esc(B.name)), el('div', 'sub', 'от ' + D.fmtH(B.h)), el('div', 'sub', `${n}/${D.PETS_PER_EGG + 1}`));
        c.onclick = () => { SFX.click(); showEgg(bi); };
        grid.append(c);
      });
      b.append(grid);
    };
    const showEgg = (bi) => {
      sel(t2); b.innerHTML = '';
      const B = D.BIOMES[bi], luck = G.totalLuck();
      const back = el('button', 'btn blue back', '← Все яйца'); back.onclick = () => { SFX.click(); showEggs(); };
      b.append(back, el('div', 'info', `${B.name} яйцо — бросай выше ${D.fmtH(B.h)}. ${luck ? `Твоя удача +${Math.round(luck * 100)}% (след из ларька + питомцы на ферме) — шансы уже с удачей.` : 'Купи след в ларьке — шансы на редких станут больше!'}`));
      const grid = el('div', 'grid');
      const list = B.list.map((k, i) => ({ b: bi, i, r: 0 }));
      list.push({ b: bi, i: -1, r: 4 });
      for (const p of list) {
        const f = S.found[D.petKey(p)];
        const c = el('div', 'pcard' + (p.i < 0 ? ' r4' : '') + (f ? '' : ' locked'));
        const img = el('img'); petThumb(p, img);
        const ch = p.i < 0 ? D.chanceRarity(bi, 4, luck) : D.petChance(p.i, luck);
        c.append(img, el('div', 'nm', f ? esc(D.petName(p)) : (p.i < 0 ? 'Админ Пэт ???' : '???')), el('div', 'sub', 'Шанс ' + D.fmtPct(ch)), el('div', 'inc', '+' + D.fmt(D.petIncome(p)) + '/с'));
        grid.append(c);
      }
      b.append(grid);
      b.append(el('div', 'info', 'Редкость решают 5 тычков: число больше 1 000 — изумрудный (×3 доход), больше 20 000 — золотой (×10), больше 50 000 — алмазный (×40), больше 500 000 — Админ Пэт!'));
    };
    t1.onclick = () => { SFX.click(); showPen(); };
    t3.onclick = () => { SFX.click(); showInv(); };
    t4.onclick = () => { SFX.click(); showBag(); };
    // все 10 000 аур: 100 видов, в каждом 100 вариантов
    const showAuras = () => {
      sel(t5); b.innerHTML = '';
      const af = S.af || {};
      b.append(el('div', 'info', `Аура может появиться, только если при вылуплении число больше 1 000, и то не всегда — примерно в 3 случаях из 10. Она добавляет деньги в секунду. Всего ${D.AURAS.length.toLocaleString('ru-RU')} аур: ${D.AURA_KINDS.length} видов по ${D.AURA_VARS} вариантов. Чем дороже аура, тем реже выпадает. Найдено: ${Object.keys(af).length}.`));
      const grid = el('div', 'agrid');
      D.AURA_KINDS.forEach((K, kb) => {
        const a0 = D.AURAS[kb * D.AURA_VARS], a1 = D.AURAS[kb * D.AURA_VARS + D.AURA_VARS - 1];
        let n = 0; for (let v = 0; v < D.AURA_VARS; v++) if (af[kb * D.AURA_VARS + v]) n++;
        const c = el('button', 'acard' + (n ? '' : ' none'));
        const sw = el('i', 'asw'); sw.style.background = K.rb ? 'conic-gradient(#ff4a4a,#ffe14d,#2ecc71,#2b8cff,#ff4dff,#ff4a4a)' : `radial-gradient(circle at 35% 35%, ${K.c[1]}, ${K.c[0]})`;
        c.append(sw, el('div', 'nm', esc(K.n) + ' аура'), el('div', 'sub', `+${D.fmt(a0.bonus)} … +${D.fmt(a1.bonus)}`), el('div', 'sub', `шанс ${D.fmtPct(D.auraKindChance(kb))} · ${n}/${D.AURA_VARS}`));
        c.onclick = () => { SFX.click(); showAuraKind(kb); };
        grid.append(c);
      });
      b.append(grid);
    };
    const showAuraKind = (kb) => {
      sel(t5); b.innerHTML = '';
      const af = S.af || {}, K = D.AURA_KINDS[kb];
      const back = el('button', 'btn blue back', '← Все ауры'); back.onclick = () => { SFX.click(); showAuras(); };
      b.append(back, el('div', 'info', `${K.n} аура — ${D.AURA_VARS} вариантов. Шанс выпасть хоть какой-то из них: ${D.fmtPct(D.auraKindChance(kb))}.`));
      const t = el('div', 'rtable');
      for (let v = 0; v < D.AURA_VARS; v++) {
        const k = kb * D.AURA_VARS + v, A = D.AURAS[k];
        const row = el('div', 'rrow' + (af[k] ? ' me' : ''));
        row.append(el('b', 'pl', af[k] ? '✓' : String(v + 1)), el('span', 'rn', esc(A.name)), el('span', 'rv', `+${D.fmt(A.bonus)}/с · ${D.fmtPct(D.auraChance(k))}`));
        t.append(row);
      }
      b.append(t);
    };
    t5.onclick = () => { SFX.click(); showAuras(); };
    t2.onclick = () => { SFX.click(); showEggs(); };
    if (tab === 'eggs') { egg >= 0 ? showEgg(egg) : showEggs(); } else if (tab === 'inv') showInv(); else if (tab === 'bag') showBag(); else if (tab === 'auras') showAuras(); else showPen();
  }

  openShop() {
    const G = this.G, S = G.S;
    this.open('Ларёк следов', 'pink', b => {
      const fill = () => {
        b.innerHTML = '';
        const luck = D.trailLuck(S.trail);
        b.append(el('div', 'info', `Купи след — яйцо полетит и за ним потянется красивый след. Каждый след даёт удачу: чаще выпадают редкие питомцы и изумрудные, золотые, алмазные и даже Админ Пэт. ${luck ? `Сейчас надет след: +${Math.round(luck * 100)}% удачи.` : 'Сейчас след не надет.'}`));
        const grid = el('div', 'grid');
        this.refreshers = [];
        for (const T of D.TRAILS) {
          const own = S.trails.includes(T.key), on = S.trail === T.key;
          const c = el('div', 'pcard tcard' + (on ? ' on' : ''));
          c.append(trailPreview(T), el('div', 'nm', esc(T.name)), el('div', 'luck', `+${Math.round(T.luck * 100)}% удачи`));
          if (!own) c.append(el('div', 'price', D.fmtWords(T.cost) + ' монет'));
          const btn = el('button', 'btn');
          if (on) { btn.className = 'btn gray'; btn.textContent = 'Надет ✓'; btn.onclick = () => { G.equipTrail(null); fill(); }; }
          else if (own) { btn.className = 'btn blue'; btn.textContent = 'Надеть'; btn.onclick = () => { G.equipTrail(T.key); fill(); }; }
          else {
            const upd = () => { const ok = S.coins >= T.cost; btn.disabled = !ok; btn.innerHTML = ok ? 'Купить' : 'Мало монет'; };
            upd(); this.refreshers.push(upd);
            btn.onclick = () => { if (G.buyTrail(T.key)) { this.toast(`Куплен след «${T.name}»! Он уже надет.`); fill(); } };
          }
          c.append(btn); grid.append(c);
        }
        b.append(grid);
      };
      fill();
    });
  }

  // ---------- рюкзак ----------
  openBag() { this.openPets('bag'); }
  fillBag(b, card, confirmBtn, again) {
    const G = this.G, S = G.S;
    const full = S.pets.length >= D.penCap(S.pen), invFull = S.inv.length >= G.INV_SLOTS;
    b.append(el('div', 'info', `В рюкзаке бесконечно места. Сюда сами попадают питомцы, когда 7 клеток инвентаря заняты. Здесь: ${S.bag.length}.`));
    if (!S.bag.length) { b.append(el('div', 'info', 'Рюкзак пустой.')); return; }
    const grid = el('div', 'grid');
    const order = S.bag.map((p, i) => ({ p, i })).sort((a, c) => D.petIncome(c.p) - D.petIncome(a.p));
    const lim = this.bagLim || 60;
    for (const { p, i } of order.slice(0, lim)) {
      const c = card(p);
      const ib = el('button', 'btn blue', invFull ? 'Инвентарь полный' : 'В инвентарь'); ib.disabled = invFull;
      ib.onclick = () => { SFX.click(); if (G.bagToInv(i)) { this.toast('Питомец в инвентаре'); again(); } };
      const fb = el('button', 'btn', full ? 'Ферма полная' : 'На ферму'); fb.disabled = full;
      fb.onclick = () => { SFX.click(); if (G.bagToFarm(i)) { this.toast('Питомец на ферме!'); again(); } };
      const db = el('button', 'btn gray', 'Удалить');
      confirmBtn(db, 'Точно удалить?', () => { G.deletePet('bag', i); again(); });
      c.append(ib, fb, db); grid.append(c);
    }
    b.append(grid);
    if (order.length > lim) { const more = el('button', 'btn blue', `Показать ещё (${order.length - lim})`); more.style.marginTop = '10px'; more.onclick = () => { this.bagLim = lim + 60; again(); }; b.append(more); }
  }

  // ---------- ларёк продажи ----------
  openSell() {
    const G = this.G, S = G.S;
    this.open('Продать питомцев', 'green', b => {
      const fill = () => {
        b.innerHTML = '';
        b.append(el('div', 'info', 'Здесь можно продать питомцев, которые не нужны. Продавать можно только тех, кто в инвентаре (7 клеток внизу). Чтобы продать питомца с фермы или из рюкзака, сначала положи его в инвентарь.'));
        if (!S.inv.length) { b.append(el('div', 'info', 'Инвентарь пустой — продавать некого.')); return; }
        let sum = 0;
        const grid = el('div', 'grid');
        S.inv.forEach((p, i) => {
          const price = D.sellPrice(p); sum += price;
          const c = el('div', 'pcard r' + p.r); const img = el('img'); petThumb(p, img);
          c.append(img, el('div', 'nm', esc(D.petName(p))), el('div', 'inc', '+' + D.fmt(D.petIncome(p)) + '/с'), el('div', 'price', 'Цена: ' + D.fmt(price) + ' монет'));
          const sb = el('button', 'btn', 'Продать');
          sb.onclick = () => {
            if (p.r >= 2 && !sb.classList.contains('confirm')) { sb.classList.add('confirm'); sb.textContent = 'Точно продать?'; return; }
            const got = G.sellPet(i); if (got) this.toast(`Продано за ${D.fmt(got)} монет!`); fill();
          };
          c.append(sb); grid.append(c);
        });
        b.append(grid);
        const all = el('button', 'btn orange', `Продать всех обычных`);
        all.style.marginTop = '12px';
        all.onclick = () => {
          if (!all.classList.contains('confirm')) { all.classList.add('confirm'); all.textContent = 'Точно? Редкие останутся'; return; }
          let got = 0; for (let i = S.inv.length - 1; i >= 0; i--) if (S.inv[i].r === 0) got += G.sellPet(i);
          this.toast(got ? `Продано за ${D.fmt(got)} монет!` : 'Обычных питомцев нет'); fill();
        };
        if (S.inv.some(p => p.r === 0)) b.append(all);
      };
      fill();
    });
  }

  // ---------- вайп ----------
  wipeStatus(st) {
    if (!st) { this.wipe.className = 'wipe'; return; }
    const cls = 'wipe on ' + (st.kind ? 'k' + st.kind : 'soon' + st.nk) + (st.click ? ' click' : '');
    if (this.wipe.className !== cls) this.wipe.className = cls;
    if (this.wipe.textContent !== st.text) this.wipe.textContent = st.text;
  }
  // ---------- колесо фортуны: бесплатно, раз в 5 минут ----------
  openWheel() {
    const G = this.G, n = PRIZES.length;
    const b = this.open('Колесо фортуны', 'orange', null);
    const main = el('div', 'wh-main'), wrap = el('div', 'wh-wrap'), disc = el('div', 'wh-disc');
    const cv = document.createElement('canvas'); cv.width = cv.height = 640; drawWheelFace(cv.getContext('2d'), 640);
    disc.append(cv); wrap.append(disc, el('div', 'wh-ptr'));
    const side = el('div', 'wh-side');
    const btn = el('button', 'btn orange wh-go', 'Крутить бесплатно!');
    const note = el('div', 'info wh-note', '');
    const res = el('div', 'wh-res');
    const list = el('div', 'wh-list');
    PRIZES.forEach(P => list.append(el('div', 'wh-row', `<i style="background:${P.c}"></i><span>${esc(P.name)}</span><b>${Math.round(P.ch * 100)} %</b>`)));
    side.append(btn, note, res, list); main.append(wrap, side); b.append(main);
    let spinning = false, rot = this.whRot || 0;
    const put = a => { cv.style.transform = `rotate(${-a}rad)`; };
    put(rot);
    const mm = ms => { const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
    const refresh = () => {
      if (spinning) return;
      if (!G.wipe) { btn.disabled = true; btn.textContent = 'Колеса сейчас нет'; note.textContent = 'Колесо фортуны прилетает во время вайпа.'; return; }
      const w = G.wheelWait();
      btn.disabled = w > 0; btn.textContent = w > 0 ? 'Подожди ' + mm(w) : 'Крутить бесплатно!';
      note.textContent = w > 0 ? 'Колесо бесплатное. Крутить можно раз в 5 минут.' : 'Бесплатно! Жми и выигрывай!';
    };
    refresh();
    const iv = setInterval(() => { if (!b.isConnected) { clearInterval(iv); return; } refresh(); }, 500);
    btn.onclick = () => {
      if (spinning) return;
      SFX.unlock();
      const r = G.spinWheel();
      if (r.err) { this.toast(r.err); return; }
      if (r.wait) { refresh(); return; }
      spinning = true; btn.disabled = true; btn.textContent = 'Крутится…'; res.innerHTML = '';
      const a0 = r.a0, a1 = r.a1, T0 = performance.now(), D2 = r.dur * 1000, seg = Math.PI * 2 / n;
      let lastSeg = Math.floor(a0 / seg);
      const tick = () => {
        const k = Math.min(1, (performance.now() - T0) / D2), e = 1 - Math.pow(1 - k, 4), a = a0 + (a1 - a0) * e;
        put(a); const sg = Math.floor(a / seg); if (sg !== lastSeg) { lastSeg = sg; SFX.wheelTick(); }
        if (k < 1) { requestAnimationFrame(tick); return; }
        rot = this.whRot = a1 % (Math.PI * 2); put(rot); spinning = false;
        const P = r.prize, big = P.t !== 'coins';
        SFX.wheelWin(big);
        res.className = 'wh-res on' + (big ? ' big' : '');
        res.innerHTML = `<div class="t">Ты выиграл:</div><div class="p" style="color:${P.c}">${esc(P.name)}!</div>` + (P.t === 'coins' ? '' : '<div class="s">Питомец уже у тебя на ферме или в инвентаре</div>');
        this.toast('Колесо фортуны: ' + P.name + '!', 'big', P.c);
        refresh();
      };
      requestAnimationFrame(tick);
    };
  }

  // ---------- автомат слияния ----------
  // кладём 2–5 питомцев: первый — главный, остальные вливаются в него
  openFuse() {
    const G = this.G, S = G.S;
    const L = w => w === 'inv' ? S.inv : w === 'bag' ? S.bag : S.pets;
    const WN = { inv: 'Инвентарь', bag: 'Рюкзак', pen: 'Ферма' };
    let n = this.fuseN || 2, sel = [], src = S.inv.length ? 'inv' : S.bag.length ? 'bag' : 'pen', sure = false, made = null;
    this.open('Автомат слияния', 'purple', b => {
      const fill = () => {
        b.innerHTML = ''; sure = false;
        sel = sel.filter(x => L(x.w).includes(x.p));
        if (made) { // только что объединили — показываем, кто получился
          const box = el('div', 'fz-done r' + made.pet.r);
          const img = el('img'); petThumb(made.pet, img);
          box.append(el('div', 'big', 'Готово!'), img, el('div', 'nm', esc(D.petName(made.pet))), el('div', 'inc', '+' + D.fmt(D.petIncome(made.pet)) + '/с'), el('div', 'sub', 'Питомец ' + (made.where === 'pen' ? 'на ферме' : made.where === 'inv' ? 'в инвентаре' : 'в рюкзаке')));
          const again = el('button', 'btn purple', 'Объединить ещё'); again.onclick = () => { SFX.click(); made = null; fill(); };
          box.append(again); b.append(box); return;
        }
        b.append(el('div', 'info', 'Положи питомцев в автомат — они объединятся в одного. Останется первый (главный), а его доход станет как у всех вместе. За 3 питомца ещё +10 %, за 4 — +25 %, за 5 — +50 %, и питомец станет редче!'));
        // сколько питомцев: 2–5
        const cnt = el('div', 'fz-cnt'); cnt.append(el('span', '', 'Сколько питомцев:'));
        for (let k = D.FUSE_MIN; k <= D.FUSE_MAX; k++) {
          const t = el('button', 'tab' + (k === n ? ' on' : ''), String(k));
          t.onclick = () => { SFX.click(); n = this.fuseN = k; sel = sel.slice(0, n); fill(); };
          cnt.append(t);
        }
        b.append(cnt);
        // места в автомате
        const slots = el('div', 'fz-slots');
        for (let k = 0; k < n; k++) {
          const x = sel[k], c = el('div', 'fz-slot' + (x ? ' full r' + x.p.r : '') + (k === 0 ? ' main' : ''));
          c.append(el('div', 'tag', k === 0 ? 'Главный' : String(k + 1)));
          if (x) {
            const img = el('img'); petThumb(x.p, img);
            c.append(img, el('div', 'nm', esc(D.petName(x.p))), el('div', 'inc', '+' + D.fmt(D.petIncome(x.p)) + '/с'));
            c.onclick = () => { SFX.click(); sel.splice(k, 1); fill(); };
          } else c.append(el('div', 'plus', '+'), el('div', 'sub', k === 0 ? 'Выбери главного' : 'Пусто'));
          slots.append(c);
          if (k < n - 1) slots.append(el('div', 'fz-op', '+'));
        }
        b.append(slots);
        // что получится
        if (sel.length === n) {
          const np = D.fusePets(sel.map(x => x.p));
          const res = el('div', 'fz-res r' + np.r); const img = el('img'); petThumb(np, img);
          const t = el('div', 't');
          t.append(el('div', 'sub', 'Получится:'), el('div', 'nm', esc(D.petName(np))), el('div', 'inc', '+' + D.fmt(D.petIncome(np)) + '/с' + (D.FUSE_BONUS[n] ? ` (бонус +${Math.round(D.FUSE_BONUS[n] * 100)} %)` : '')));
          if (np.r > sel[0].p.r) t.append(el('div', 'up', 'Стал ' + D.RARITY[np.r].name[0].toLowerCase() + '!'));
          res.append(img, t); b.append(res);
        }
        const go = el('button', 'btn purple fz-go', sel.length === n ? IC.fuse + 'Объединить!' : `Положи ещё ${n - sel.length}`);
        go.disabled = sel.length !== n;
        go.onclick = () => {
          const rare = sel.slice(1).some(x => x.p.r >= 2);
          if (rare && !sure) { sure = true; go.innerHTML = 'Точно? Они исчезнут, останется главный'; return; }
          const r = G.fuse(sel.map(x => ({ w: x.w, i: L(x.w).indexOf(x.p) })));
          if (!r || r.err) { this.toast(r ? r.err : 'Не получилось'); sel = []; fill(); return; }
          SFX.buy(); SFX.rare(Math.min(4, r.pet.r)); this.toast('Объединено! ' + D.petName(r.pet), 'big', '#ff7bff');
          made = r; sel = []; fill();
        };
        b.append(go);
        // откуда брать питомцев
        const tabs = el('div', 'fz-src');
        for (const w of ['inv', 'bag', 'pen']) {
          const t = el('button', 'tab' + (w === src ? ' on' : ''), `${WN[w]} (${L(w).length})`);
          t.onclick = () => { SFX.click(); src = w; fill(); };
          tabs.append(t);
        }
        b.append(tabs);
        const list = L(src).map((p, i) => ({ p, i })).sort((a, c) => D.petIncome(c.p) - D.petIncome(a.p)).slice(0, 200);
        if (!list.length) { b.append(el('div', 'info', src === 'inv' ? 'Инвентарь пустой.' : src === 'bag' ? 'Рюкзак пустой.' : 'На ферме нет питомцев.')); return; }
        const grid = el('div', 'grid');
        for (const { p } of list) {
          const k = sel.findIndex(x => x.p === p);
          const c = el('div', 'pcard r' + p.r + (k >= 0 ? ' on' : '')); const img = el('img'); petThumb(p, img);
          c.append(img, el('div', 'nm', esc(D.petName(p))), el('div', 'inc', '+' + D.fmt(D.petIncome(p)) + '/с'));
          if (k >= 0) c.append(el('div', 'tag', k === 0 ? 'Главный' : String(k + 1)));
          c.onclick = () => {
            SFX.click();
            if (k >= 0) { sel.splice(k, 1); fill(); return; }
            if (sel.length >= n) { this.toast('Все места заняты. Нажми на питомца в автомате, чтобы убрать его'); return; }
            sel.push({ w: src, p }); fill();
          };
          grid.append(c);
        }
        b.append(grid);
        if (L(src).length > 200) b.append(el('div', 'info', 'Показаны 200 самых сильных.'));
      };
      fill();
    });
  }

  // ---------- таблица рекордов ----------
  openRecords(kind = 'best') {
    const G = this.G, S = G.S;
    const tabs = el('div', 'tabs');
    const tb = el('button', 'tab', 'Бросок'), tc = el('button', 'tab', 'Деньги'), tp = el('button', 'tab', 'Сила');
    tabs.append(tb, tc, tp);
    const b = this.open('Таблица рекордов', 'purple', null, tabs);
    const draw = () => {
      if (!b.isConnected) { this.recordsChanged = null; return; }
      [tb, tc, tp].forEach((t, k) => t.classList.toggle('on', ['best', 'coins', 'str'][k] === kind));
      const rows = G.rankRows(kind);
      b.innerHTML = '';
      const me = rows.findIndex(r => r.id === S.id);
      b.append(el('div', 'info', (me >= 0 ? `Ты на ${me + 1} месте из ${rows.length}. ` : 'Брось яйцо, чтобы попасть в таблицу. ') + 'Здесь все, кто когда-либо играл в Яйцеброс.'));
      if (!rows.length) { b.append(el('div', 'info', G.net.online ? 'Пока никого нет.' : 'Подключаемся к интернету…')); return; }
      const t = el('div', 'rtable');
      rows.slice(0, 300).forEach((r, k) => {
        const row = el('div', 'rrow' + (r.id === S.id ? ' me' : '') + (k < 3 ? ' top' + (k + 1) : ''));
        row.append(el('b', 'pl', String(k + 1)), el('span', 'rn', esc(r.n)), el('span', 'rv', esc(r.v)));
        t.append(row);
      });
      b.append(t);
    };
    tb.onclick = () => { kind = 'best'; SFX.click(); draw(); };
    tc.onclick = () => { kind = 'coins'; SFX.click(); draw(); };
    tp.onclick = () => { kind = 'str'; SFX.click(); draw(); };
    let t0 = 0;
    this.recordsChanged = () => { const n = performance.now(); if (n - t0 > 1500) { t0 = n; draw(); } };
    draw();
  }

  // ---------- серверы ----------
  openServers() {
    const G = this.G, S = G.S, net = G.net;
    this.sideNext = 'srv';
    this.open('Серверы', 'blue', b => {
      b.append(el('div', 'info', 'Питомцы, деньги и прокачка одинаковые на любом сервере. На одном сервере до 6 игроков — у каждого свой загон в закрытой зоне.'));
      const list = el('div'); b.append(list);
      const row = (key, title, sub, extra, max = D.PLOTS) => {
        const counts = net.counts(), here = key === 'arena' ? /^ar-/.test(String(net.server)) : net.server === key;
        const who = key === 'arena' ? Object.entries(counts).filter(([k]) => /^ar-/.test(k)).flatMap(([, v]) => v) : counts[key] || [];
        const n = who.length + (here ? 1 : 0), cur = here ? key : net.server;
        const r = el('div', 'srvrow' + (cur === key ? ' on' : ''));
        const g = el('div', 'grow'); g.append(el('div', 'nm', `${esc(title)} · ${n} из ${max}`), el('div', 'who', esc(who.length ? 'Играют: ' + who.join(', ') : sub)));
        const btn = el('button', 'btn' + (who.length && cur !== key ? '' : ' blue'), cur === key ? 'Ты здесь' : who.length ? 'Перейти к ним' : 'Перейти');
        btn.disabled = cur === key || n >= max;
        btn.onclick = () => { G.joinServer(key); this.close(); };
        r.append(g); if (extra) r.append(extra); r.append(btn);
        return r;
      };
      const draw = () => {
        if (!list.isConnected) { this.srvList = null; return; }
        list.innerHTML = '';
        // вайп-серверы: каждый день с 17:20 до 18:40, вайп на них 17:30–18:30
        const now = Date.now(), d = wipeDay(now), mm = ms => { const t = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
        // аукцион — всегда открыт: дом на 101 этаж, где продаются все питомцы со всеми аурами
        list.append(el('div', 'h4', 'Аукцион'));
        const la = el('div', 'srvlist'), ra = row('auction', 'Аукцион', `Дом на ${G.FLOORS} этаж: продаются все питомцы со всеми аурами. Загонов там нет`, null, 30);
        ra.classList.add('aucsrv'); la.append(ra); list.append(la);
        // арена — бои питомцами
        list.append(el('div', 'h4', 'Арена'));
        const lr = el('div', 'srvlist'), rr = row('arena', 'Арена', 'Бои питомцами 1×1, 2×2, 3×3, 4×4. Сначала ты на арене один, потом зовёшь игроков', null, 8);
        rr.classList.add('arsrv'); lr.append(rr); list.append(lr);
        list.append(el('div', 'h4', 'Вайп-серверы'));
        const lw = el('div', 'srvlist');
        if (wipeOpen(now)) {
          for (const w of WIPE_SERVERS) {
            const sub = now < d.start ? `В 17:30 всё рухнет и станет ${w.kind === 1 ? 'магмой' : 'льдом'} · через ${mm(d.start - now)}` : now < d.end ? `Идёт ${WIPE_NAME[w.kind].toLowerCase()}! Ещё ${mm(d.end - now)}` : `Вайп закончился · закроется через ${mm(d.close - now)}`;
            const r = row(w.key, w.name, sub); r.classList.add('wsrv', 'w' + w.kind);
            lw.append(r);
          }
        } else lw.append(el('div', 'info', 'Каждый день в 17:20 здесь появляются два сервера — Лавовый и Снежный. В 17:30 на них начинается вайп: всё рушится и становится магмой или льдом, а на снежном идёт снег и растут сугробы. В 18:30 вайп заканчивается, в 18:40 серверы закрываются.'));
        list.append(lw);
        list.append(el('div', 'h4', 'Обычные серверы'));
        const l1 = el('div', 'srvlist');
        D.SERVERS.forEach((name, k) => l1.append(row(k, name, 'Пока никого')));
        list.append(l1);
        list.append(el('div', 'h4', 'Серверы игроков'));
        const l2 = el('div', 'srvlist');
        const counts = net.counts();
        const custom = Object.values(net.custom).sort((a, c) => ((counts[c.id] || []).length - (counts[a.id] || []).length) || (c.ts - a.ts)).slice(0, 40);
        if (!custom.length) l2.append(el('div', 'info', net.online ? 'Пока никто не добавил свой сервер. Будь первым!' : 'Подключаемся к интернету…'));
        for (const c of custom) {
          let del = null;
          if (S.myServers && S.myServers.includes(c.id)) {
            del = el('button', 'btn gray', 'Удалить');
            del.onclick = () => { if (!del.classList.contains('confirm')) { del.classList.add('confirm'); del.textContent = 'Точно?'; return; } G.removeServer(c.id); draw(); };
          }
          l2.append(row(c.id, c.name, 'Создал: ' + c.by, del));
        }
        list.append(l2);
        // добавить свой сервер
        const add = el('div', 'addsrv');
        const open = el('button', 'btn', '+ Добавить сервер');
        const form = el('div', 'set-row'); form.style.display = 'none';
        const inp = el('input', 'inp'); inp.maxLength = 20; inp.placeholder = 'Название сервера';
        const pub = el('button', 'btn orange', 'Опубликовать');
        pub.onclick = () => {
          const r = G.publishServer(inp.value);
          if (r === 'bad') this.toast('Такое название нельзя, придумай другое');
          else if (r === 'many') this.toast('Можно добавить не больше 3 своих серверов — удали старый');
          else { this.toast(`Сервер «${inp.value.trim()}» опубликован! Его видят все`); this.close(); }
        };
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') pub.click(); });
        form.append(inp, pub);
        open.onclick = () => { SFX.click(); open.style.display = 'none'; form.style.display = ''; inp.focus(); };
        add.append(open, form);
        list.append(add);
        const solo = el('div', 'srvlist');
        const r = el('div', 'srvrow' + (net.server === null ? ' on' : ''));
        const g = el('div', 'grow'); g.append(el('div', 'nm', 'Играть одному'), el('div', 'who', 'Без других игроков'));
        const btn = el('button', 'btn gray', net.server === null ? 'Ты здесь' : 'Выбрать'); btn.disabled = net.server === null; btn.onclick = () => { G.joinServer(-1); this.close(); };
        r.append(g, btn); solo.append(r);
        list.append(el('div', 'h4', 'Без сервера'), solo);
      };
      draw();
      this.srvList = draw;
      // список обновляется сам, но не трогаем, пока пишут название
      this.refreshers = [() => { if (performance.now() - (this._srvT || 0) < 2500) return; this._srvT = performance.now(); const f = list.querySelector('.addsrv .set-row'); if (!f || f.style.display === 'none') draw(); }];
    });
  }

  // ---------- аукцион: на этаже продаются все питомцы с аурами этого вида, цена = доход × 1000 ----------
  openAuction(o = {}) {
    const G = this.G, S = G.S, H = G.house; if (!H || !G.aucOn) return;
    const F = H.info, kind = F.kind;
    const st = this.aucSt || (this.aucSt = { b: D.BIOME_ORDER[0], r: 0, v: 0 });
    let hi = -2;
    if (o.p) { st.b = o.p.i < 0 ? -1 : o.p.b; if (o.p.i >= 0) st.r = o.p.r; if (o.p.a >= 0) st.v = o.p.a % D.AURA_VARS; hi = o.p.i; }
    let sheets = null; const sp = sheetList().then(L => { sheets = L; });
    this.sideNext = 'auc';
    this.open(`Аукцион · этаж ${F.f}`, 'orange', b => {
      const head = el('div', 'auc-fl' + (F.rb ? ' rb' : ''), `<div class="g"><b>Этаж ${F.f}</b><span>${esc(kind < 0 ? 'Питомцы без ауры' : F.name)}</span></div>`);
      head.style.setProperty('--a', F.c[0]); head.style.setProperty('--b', F.c[1]); if (!F.rb && lightCol(F.c[0])) head.classList.add('lt');
      const lift = el('button', 'btn blue', IC.up + '<span>Лифт</span>'); lift.onclick = () => { SFX.click(); this.openLift(); };
      head.append(lift); b.append(head);
      b.append(el('div', 'info', 'Цена = сколько питомец даёт в секунду × 1000. Купленный встаёт в загон, а если там нет места — в инвентарь.'));
      // аура этажа: 100 вариантов, листаем стрелками или ползунком
      const aIdx = () => kind < 0 ? -1 : kind * D.AURA_VARS + st.v;
      let vName = null, rng = null;
      if (kind >= 0) {
        const box = el('div', 'auc-v');
        const prev = el('button', 'btn gray av', '<svg class="ic" viewBox="0 0 32 32"><path d="M27 16H8M16 7l-9 9 9 9" stroke="#fff" stroke-width="4.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>');
        const next = el('button', 'btn gray av', IC.right);
        vName = el('div', 'vn');
        const mid = el('div', 'mid'); rng = el('input'); rng.type = 'range'; rng.min = 1; rng.max = D.AURA_VARS; rng.value = st.v + 1;
        mid.append(vName, rng);
        box.append(prev, mid, next); b.append(box);
        const setV = v => { st.v = Math.max(0, Math.min(D.AURA_VARS - 1, v)); rng.value = st.v + 1; drawV(); grid(); };
        prev.onclick = () => { SFX.click(); setV(st.v - 1); }; next.onclick = () => { SFX.click(); setV(st.v + 1); };
        rng.oninput = () => setV(+rng.value - 1);
      }
      const drawV = () => { if (!vName) return; const A = D.AURAS[aIdx()]; vName.innerHTML = `<b>${st.v + 1} из ${D.AURA_VARS}:</b> ${esc(A.name)} <i>+${D.fmt(A.bonus)}/с</i>`; };
      // яйца (и Админ Пэт)
      const eggs = el('div', 'auc-eggs'); b.append(eggs);
      const chips = [];
      const chip = (bb) => {
        const c = el('button', 'auc-e' + (bb < 0 ? ' adm' : ''));
        if (bb < 0) c.append(el('div', 'ap'), el('span', '', 'Админ Пэт'));
        else { c.append(eggIcon(bb, 34, 44), el('span', '', esc(D.BIOMES[bb].name))); }
        c.onclick = () => { SFX.click(); st.b = bb; hi = -2; drawEggs(); grid(); };
        chips.push([bb, c]); eggs.append(c);
      };
      chip(-1); D.BIOME_ORDER.forEach(chip);
      const drawEggs = () => { chips.forEach(([bb, c]) => c.classList.toggle('on', bb === st.b)); tabs.style.display = st.b < 0 ? 'none' : ''; };
      // редкость
      const tabs = el('div', 'tabs auc-r'); b.append(tabs);
      const tb = [0, 1, 2, 3].map(r => { const t = el('button', 'tab r' + r, esc(D.RARITY[r].name[0])); t.onclick = () => { SFX.click(); st.r = r; hi = -2; tb.forEach((x, k) => x.classList.toggle('on', k === r)); grid(); }; tabs.append(t); return t; });
      tb.forEach((x, k) => x.classList.toggle('on', k === st.r));
      const list = el('div', 'auc-grid'); b.append(list);
      const btns = [];
      const grid = () => {
        list.innerHTML = ''; btns.length = 0;
        const a = aIdx(), pets = st.b < 0 ? [{ b: 24, i: -1, r: 4, s: 1 }] : Array.from({ length: D.PETS_PER_EGG }, (_, i) => ({ b: st.b, i, r: st.r, s: 1 }));
        const okSheet = st.b >= 0 && sheets && sheets.eggs[st.b] === D.BIOMES[st.b].list.join(',');
        pets.forEach(p => {
          if (a >= 0) p.a = a;
          const inc = D.petIncome(p), price = D.aucPrice(p);
          const c = el('div', 'auc-c r' + p.r + (p.i === hi ? ' hi' : '') + (a >= 0 ? ' au' : ''));
          if (a >= 0) { c.style.setProperty('--a', D.AURAS[a].c[0]); if (D.AURAS[a].rb) c.classList.add('rb'); }
          let pic;
          if (p.i < 0) { pic = el('div', 'pic'); pic.style.backgroundImage = 'url("book/admin.webp?v=' + D.VERSION + '")'; pic.style.backgroundSize = 'contain'; }
          else pic = petPic(p.b, p.i, p.r, okSheet, sheets ? sheets.cols : 14);
          c.append(pic, el('div', 'nm', esc(D.petName(p))), el('div', 'inc', IC.coin + '<span>' + D.fmt(inc) + '/с</span>'));
          const t = IC.coin + '<span>' + D.fmt(price) + '</span>';
          const btn = el('button', 'btn yellow buy', t);
          btn.onclick = () => {
            if (S.coins < price) { SFX.click(); this.toast('Не хватает монет: нужно ' + D.fmt(price)); return; }
            if (!btn.classList.contains('confirm')) { btns.forEach(x => { if (x.b.classList.contains('confirm')) { x.b.classList.remove('confirm'); x.b.innerHTML = x.t; } }); btn.classList.add('confirm'); btn.innerHTML = '<span>Купить за ' + D.fmt(price) + '?</span>'; SFX.click(); return; }
            const r = G.aucBuy(p);
            btn.classList.remove('confirm'); btn.innerHTML = t;
            if (r.ok) { this.toast(`Куплен: ${D.petName(r.p)}! ${r.where === 'pen' ? 'Он у тебя в загоне' : r.where === 'inv' ? 'Он в инвентаре' : 'Он в рюкзаке'}`, 'big', '#fff36b'); this.update(); upd(); }
            else if (r.err === 'money') this.toast('Не хватает монет');
          };
          btns.push({ b: btn, t, price });
          c.append(btn); list.append(c);
        });
        upd();
        const h = list.querySelector('.hi'); if (h) setTimeout(() => h.scrollIntoView({ block: 'center' }), 30);
      };
      const upd = () => { for (const x of btns) x.b.classList.toggle('no', S.coins < x.price); };
      drawV(); drawEggs(); grid();
      sp.then(() => { if (list.isConnected && st.b >= 0) grid(); });
      const ce = eggs.querySelector('.on'); if (ce) setTimeout(() => ce.scrollIntoView({ inline: 'center', block: 'nearest' }), 30);
      this.refreshers = [upd];
    });
  }
  // ---------- лифт: 101 этаж ----------
  openLift() {
    const G = this.G, H = G.house; if (!H || !G.aucOn) return;
    this.sideNext = 'lift';
    this.open('Лифт', 'blue', b => {
      b.append(el('div', 'info', `${G.FLOORS} этаж. На 1-м — питомцы без ауры, дальше на каждом этаже свой вид ауры. Чем выше этаж, тем круче аура и дороже питомцы.`));
      const grid = el('div', 'lift-g');
      for (let f = 1; f <= G.FLOORS; f++) {
        const F = G.floorInfo(f);
        const btn = el('button', 'lf' + (f === H.floor ? ' on' : '') + (F.rb ? ' rb' : ''), `<b>${f}</b><span>${esc(f === 1 ? 'Без ауры' : F.name.replace(/ аура$/, ''))}</span>`);
        btn.style.setProperty('--a', F.c[0]); btn.style.setProperty('--b', F.c[1]); if (!F.rb && lightCol(F.c[0])) btn.classList.add('lt');
        btn.onclick = () => { SFX.click(); if (f === H.floor) { this.close(); return; } G.goFloor(f); };
        grid.append(btn);
      }
      b.append(grid);
      setTimeout(() => { const on = grid.querySelector('.on'); if (on) on.scrollIntoView({ block: 'center' }); }, 30);
    });
  }
  // затемнение экрана (лифт едет)
  fade(cb) {
    const f = el('div', 'fadeov'); document.body.append(f);
    requestAnimationFrame(() => f.classList.add('on'));
    setTimeout(() => { try { cb(); } finally { f.classList.remove('on'); setTimeout(() => f.remove(), 450); } }, 400);
  }

  // ---------- арена ----------
  count(text, color) { document.querySelectorAll('.banner').forEach(b => b.remove()); this.banner(text, color); }
  arStatus() {
    const G = this.G, ar = G.ar;
    this.arBar.classList.toggle('on', !!G.arOn);
    if (!G.arOn) return;
    const showModes = !ar || (ar.isHost && ar.phase !== 'fight' && ar.phase !== 'wait');
    this.arModes.style.display = showModes ? '' : 'none';
    this.arModes.querySelectorAll('.arm').forEach(b => b.classList.toggle('on', !!ar && ar.isHost && ar.phase === 'lobby' && +b.dataset.n === ar.N));
    this.arStat.innerHTML = '';
    if (!ar) { this.arStat.append(el('div', 'tip', 'Выбери бой — и позови игроков')); return; }
    const mine = G.myArEntry();
    const line = el('div', 'tl', `<b>Бой ${ar.N}×${ar.N}</b>` + (ar.phase === 'fight' ? ' · идёт бой!' : ar.phase === 'end' ? ' · бой окончен' : ''));
    this.arStat.append(line);
    const teams = el('div', 'tms');
    for (const tm of [0, 1]) {
      const t = el('div', 'tm t' + tm);
      const rs = ar.roster.filter(r => r.tm === tm).sort((a, b) => a.seat - b.seat);
      t.append(el('span', 'nm', esc(G.TEAM[tm].name) + ':'));
      if (!rs.length) t.append(el('span', 'p empty', 'никого'));
      rs.forEach(r => t.append(el('span', 'p' + (r.seated ? ' ok' : ''), esc(r.id === G.S.id ? 'Ты' : r.n) + (ar.phase === 'lobby' ? ' <i>' + arStTxt(r) + '</i>' : ''))));
      teams.append(t);
    }
    this.arStat.append(teams);
    if (ar.phase === 'lobby') {
      const row = el('div', 'bt');
      if (mine && !ar.myPets) { const b = el('button', 'btn orange', IC.paw + '<span>Питомцы</span>'); b.onclick = () => { SFX.click(); this.openArPets(); }; row.append(b); }
      if (ar.isHost) { const b = el('button', 'btn', '<span>Позвать</span>'); b.onclick = () => { SFX.click(); this.openArPick(); }; row.append(b); const c = el('button', 'btn gray', '<span>Отменить</span>'); c.onclick = () => { SFX.click(); G.arCancel(); }; row.append(c); }
      if (row.children.length) this.arStat.append(row);
    }
  }
  openArPick() {
    const G = this.G; if (!G.ar || !G.ar.isHost) return;
    this.sideNext = 'arpick';
    this.open(`Бой ${G.ar.N}×${G.ar.N}`, 'purple', b => {
      const box = el('div'); b.append(box);
      const draw = () => {
        const ar = G.ar; if (!ar || !box.isConnected) return;
        box.innerHTML = '';
        if (G.myArEntry() && !ar.myPets) { const pb = el('button', 'btn orange wide', IC.paw + '<span>Выбрать моих питомцев</span>'); pb.onclick = () => { SFX.click(); this.openArPets(); }; box.append(pb); }
        const teams = el('div', 'ar-teams');
        const free = [0, 1].map(tm => ar.roster.filter(x => x.tm === tm).length < ar.N);
        for (const tm of [0, 1]) {
          const col = el('div', 'ar-team t' + tm);
          col.append(el('div', 'h', esc(G.TEAM[tm].name) + (tm === 0 ? ' — твоя команда' : ' — соперники')));
          for (let k = 0; k < ar.N; k++) { const r = ar.roster.find(x => x.tm === tm && x.seat === k); col.append(el('div', 'as' + (r ? '' : ' empty'), r ? `<b>${esc(r.id === G.S.id ? 'Ты' : r.n)}</b><i>${arStTxt(r)}</i>` : 'свободно')); }
          if (free[tm]) { const bb = el('button', 'btn gray bot', '<span>+ Бот</span>'); bb.onclick = () => { G.arBot(tm); draw(); }; col.append(bb); }
          teams.append(col);
        }
        box.append(teams);
        box.append(el('div', 'h4', 'Кто сейчас играет'));
        const list = G.net.players().filter(x => x.id !== G.S.id && !ar.roster.some(r => r.id === x.id));
        if (!list.length) box.append(el('div', 'info', G.net.online ? 'Сейчас больше никто не играет. Позови друга в игру или добавь бота.' : 'Нет интернета — можно добавить ботов.'));
        for (const o of list.slice(0, 40)) {
          const row = el('div', 'srvrow');
          const g = el('div', 'grow'); g.append(el('div', 'nm', esc(o.n)), el('div', 'who', esc(o.s === null || o.s === undefined ? 'играет один' : G.serverName(o.s))));
          row.append(g);
          const ask = (tm) => { if (G.arInvite(o.id, tm) === 'ok') this.toast(`Запрос отправлен: ${o.n}`, null, '#7dffc6'); draw(); };
          if (ar.N === 1) { const bt = el('button', 'btn', 'Позвать на бой'); bt.disabled = !free[1]; bt.onclick = () => ask(1); row.append(bt); }
          else {
            const a = el('button', 'btn blue', 'В команду'); a.disabled = !free[0]; a.onclick = () => ask(0);
            const c = el('button', 'btn pink', 'Против'); c.disabled = !free[1]; c.onclick = () => ask(1);
            row.append(a, c);
          }
          box.append(row);
        }
        box.append(el('div', 'info', 'Нажми на игрока — ему придёт запрос. Бой начнётся, когда все выберут питомцев и сядут на свою лавочку.'));
      };
      draw();
      this.refreshers = [() => { if (performance.now() - (this._arT || 0) < 1500) return; this._arT = performance.now(); draw(); }];
    });
  }
  openArPets() {
    const G = this.G, ar = G.ar; if (!ar || !G.myArEntry() || ar.phase !== 'lobby') return;
    const st = this.arSrc || (this.arSrc = ['pen', 'inv', 'bag']);
    let sel = [];
    this.sideNext = 'arpets';
    this.open('Питомцы для боя', 'orange', b => {
      b.append(el('div', 'info', `Выбери до ${G.PETS_MAX} питомцев. Бери откуда хочешь: только из загона, только из инвентаря, из рюкзака — или отовсюду сразу.`));
      const srcRow = el('div', 'tabs ar-src'); b.append(srcRow);
      const sb = [['pen', 'Загон'], ['inv', 'Инвентарь'], ['bag', 'Рюкзак']].map(([w, nm]) => {
        const x = el('button', 'tab', nm);
        x.onclick = () => { SFX.click(); const i = st.indexOf(w); if (i >= 0) { if (st.length > 1) st.splice(i, 1); } else st.push(w); sel = sel.filter(s => st.includes(s.w)); draw(); };
        srcRow.append(x); return [w, x];
      });
      const top = el('div', 'ar-top'); b.append(top);
      const grid = el('div', 'ar-grid'); b.append(grid);
      const foot = el('div', 'ar-foot'); b.append(foot);
      const draw = () => {
        sb.forEach(([w, x]) => x.classList.toggle('on', st.includes(w)));
        const pool = G.arPool(st);
        top.innerHTML = '';
        const best = el('button', 'btn purple', IC.star + '<span>Взять лучших</span>'); best.onclick = () => { SFX.click(); sel = pool.slice(0, G.PETS_MAX).map(x => ({ w: x.w, k: x.k })); draw(); };
        top.append(el('div', 'cnt', `Выбрано ${sel.length} из ${G.PETS_MAX}`), best);
        grid.innerHTML = '';
        if (!pool.length) grid.append(el('div', 'info', 'Здесь нет питомцев — выбери другое место.'));
        pool.slice(0, 80).forEach(x => {
          const on = sel.some(s => s.w === x.w && s.k === x.k);
          const c = el('button', 'ar-pc r' + x.p.r + (on ? ' on' : ''));
          const img = el('img'); petThumb(x.p, img);
          c.append(img, el('div', 'nm', esc(D.petName(x.p))), el('div', 'inc', IC.coin + '<span>' + D.fmt(x.inc) + '/с</span>'), el('div', 'wh', x.w === 'pen' ? 'загон' : x.w === 'inv' ? 'инвентарь' : 'рюкзак'));
          c.onclick = () => { if (on) sel = sel.filter(s => !(s.w === x.w && s.k === x.k)); else { if (sel.length >= G.PETS_MAX) { this.toast(`Можно взять не больше ${G.PETS_MAX}`); return; } sel.push({ w: x.w, k: x.k }); } SFX.click(); draw(); };
          grid.append(c);
        });
        foot.innerHTML = '';
        const go = el('button', 'btn wide', IC.right + '<span>Готово — к лавочке!</span>'); go.disabled = !sel.length;
        go.onclick = () => { const all = G.arPool(); const list = sel.map(s => all.find(x => x.w === s.w && x.k === s.k)).filter(Boolean).map(x => x.p); if (G.arSetPets(list)) this.close(); };
        foot.append(go);
      };
      draw();
    });
  }
  arInvite(v) {
    if (this.arInvEl) { this.arInvEl.remove(); this.arInvEl = null; }
    if (!v) return;
    const G = this.G;
    const c = el('div', 'arinv');
    c.append(el('div', 't', `${esc(v.hn)} зовёт тебя на арену!`), el('div', 's', `Бой питомцами ${v.N}×${v.N}. ` + (v.tm === 0 ? 'Ты в его команде.' : 'Ты против него.')));
    const row = el('div', 'row'); const y = el('button', 'btn', 'Пойти!'), n = el('button', 'btn gray', 'Нет');
    y.onclick = () => { SFX.click(); G.arAnswer(true); }; n.onclick = () => { SFX.click(); G.arAnswer(false); };
    row.append(y, n); c.append(row); document.body.append(c); this.arInvEl = c;
  }
  arResult(o) {
    const G = this.G, won = o.myTm === o.win;
    const title = o.myTm < 0 ? `Победили ${G.TEAM[o.win].name}!` : won ? 'Победа!' : 'Поражение';
    this.open('Арена', won ? 'green' : 'purple', b => {
      b.append(el('div', 'ar-res' + (won ? ' win' : o.myTm >= 0 ? ' lose' : ''), `<b>${esc(title)}</b><span>${won ? 'Твои питомцы оказались сильнее!' : o.myTm >= 0 ? 'В следующий раз возьми питомцев посильнее' : ''}</span>`));
      const teams = el('div', 'ar-teams');
      for (const tm of [0, 1]) {
        const col = el('div', 'ar-team t' + tm + (tm === o.win ? ' won' : ''));
        col.append(el('div', 'h', esc(G.TEAM[tm].name) + (tm === o.win ? ' — победа' : '')));
        o.teams[tm].forEach(n => col.append(el('div', 'as', `<b>${esc(n)}</b>`)));
        col.append(el('div', 'who', `Осталось питомцев: ${o.alive[tm]}`));
        teams.append(col);
      }
      b.append(teams);
      const row = el('div', 'ar-foot');
      if (o.host) { const a = el('button', 'btn', 'Ещё бой'); a.onclick = () => { SFX.click(); this.close(); G.arAgain(); }; const c = el('button', 'btn gray', 'Закрыть'); c.onclick = () => { SFX.click(); this.close(); }; row.append(a, c); }
      else { const s1 = el('button', 'btn', 'Остаться'); s1.onclick = () => { SFX.click(); this.close(); }; const lv = el('button', 'btn gray', 'На свой сервер'); lv.onclick = () => { SFX.click(); this.close(); G.leaveArena(); }; row.append(s1, lv); }
      b.append(row);
    });
  }

  // ---------- подарки за дни игры ----------
  giftIcon(g) {
    const S = this.G.S, box = el('div', 'gicon');
    if (g.t === 'coins') box.innerHTML = IC.coin;
    else if (g.t === 'pen') { const i = el('img'); fenceThumb(Math.min(D.PEN_MAX, S.pen + 1), i); box.append(i); }
    else if (g.t === 'tm') { const i = el('img'); tmThumb(Math.min(D.TM_MAX, S.tm + 1), i); box.append(i); }
    else if (g.t === 'trail') { const T = D.TRAILS.find(t => t.key === g.key); if (T) box.append(trailPreview(T, 160, 96)); }
    else { const i = el('img'); petThumb(g.t === 'admin' ? { b: 24, i: -1, r: 4, a: 9900 } : g.p, i); box.append(i); }
    return box;
  }
  // «Гора подарков»: сначала подарки за дни, кнопкой «Перелистнуть» — подарки за время (и обратно)
  openGifts() { this.openDaily(); }
  giftFlip(toTime) {
    const G = this.G, S = G.S;
    const bt = el('button', 'btn ' + (toTime ? 'purple' : 'pink') + ' gflip', (toTime ? IC.clock : IC.gift) + `<span>Перелистнуть на подарки за ${toTime ? 'время' : 'дни'}</span><i class="tm"></i>` + IC.right + '<b class="dot">!</b>');
    const upd = () => {
      bt.classList.toggle('can', toTime ? G.timeReady() : G.dailyReady());
      if (toTime) { const k = S.pt.got, left = k < D.TIME_GIFTS.length ? Math.max(0, D.TIME_GIFTS[k].sec - S.pt.t) : 0; bt.querySelector('.tm').textContent = left > 0 ? Math.floor(left / 60) + ':' + String(Math.floor(left % 60)).padStart(2, '0') : ''; }
    };
    bt.onclick = () => {
      SFX.page();
      if (toTime) this.openTimeGifts(); else this.openDaily();
      this.sheet.classList.add('noft'); this.sheet.firstChild.classList.add('flip');
    };
    upd(); this.refreshers.push(upd);
    return bt;
  }
  openDaily(page = -1) {
    const G = this.G, S = G.S, N = D.DAILY.length;
    this.open('Подарки за дни игры', 'pink', b => {
      const fill = (pg) => {
        b.innerHTML = ''; this.refreshers = [];
        b.append(this.giftFlip(true));
        const got = S.days.got, base = Math.floor(got / N) * N, inCycle = got - base;
        const pages = Math.ceil((N - 1) / 7); // 1–7, 8–14 … 43–50
        if (pg < 0) pg = Math.min(pages - 1, Math.floor(Math.min(inCycle, N - 1) / 7));
        b.append(el('div', 'info', `Ты заходил в игру ${S.days.n} дн. Каждый день, когда заходишь, открывается новый подарок — нажми «Забрать». Подарки идут до 50-го дня, а на 50-й день — Админ Пэт!${base ? ` Это уже ${base / N + 1}-й круг подарков.` : ''}`));
        const nav = el('div', 'set-row');
        const prev = el('button', 'btn blue', '← Назад'); prev.disabled = pg <= 0; prev.onclick = () => { SFX.click(); fill(pg - 1); };
        const lbl = el('div', 'h4', pg === pages - 1 ? `Дни ${pg * 7 + 1}–${N}` : `Дни ${pg * 7 + 1}–${pg * 7 + 7}`); lbl.style.margin = '0 auto';
        const next = el('button', 'btn blue', 'Дальше →'); next.disabled = pg >= pages - 1; next.onclick = () => { SFX.click(); fill(pg + 1); };
        nav.append(prev, lbl, next); b.append(nav);
        const grid = el('div', 'dgrid');
        const from = pg * 7, to = pg === pages - 1 ? N : from + 7;
        for (let i = from; i < to; i++) {
          const g = D.DAILY[i], j = base + i, day = i + 1;
          const c = el('div', 'dcard' + (j < got ? ' got' : '') + (j === got ? ' next' : '') + (g.t === 'admin' ? ' admin' : ''));
          c.append(el('div', 'dday', 'День ' + day), this.giftIcon(g), el('div', 'dtx', esc(D.giftText(g))));
          if (j < got) c.append(el('div', 'dst ok', 'Получено ✓'));
          else if (j === got && G.dailyReady()) {
            const bt = el('button', 'btn', 'Забрать!');
            bt.onclick = () => { const r = G.claimDaily(); if (r) { this.flash(); this.toast('Подарок: ' + D.giftText(r) + '!', 'big', '#ffd23f'); } fill(pg); };
            c.append(bt);
          } else if (j === got) c.append(el('div', 'dst', 'Завтра'));
          else c.append(el('div', 'dst', `Через ${j - Math.max(got, S.days.n - 1)} дн.`));
          grid.append(c);
        }
        b.append(grid);
      };
      fill(page);
    });
  }
  // ---------- подарки за время игры ----------
  openTimeGifts() {
    const G = this.G, S = G.S;
    this.open('Подарки за время игры', 'purple', b => {
      let sig = '';
      const fill = () => {
        const k = S.pt.got, ready = G.timeReady(), s2 = k + ':' + ready;
        if (s2 === sig) { b.querySelectorAll('[data-left]').forEach(e => { const left = Math.max(0, +e.dataset.left - S.pt.t); e.textContent = left > 0 ? 'Через ' + Math.floor(left / 60) + ':' + String(Math.floor(left % 60)).padStart(2, '0') : 'Готов!'; }); return; }
        sig = s2; b.innerHTML = ''; this.refreshers = [fill];
        b.append(this.giftFlip(false));
        b.append(el('div', 'info', 'Просто играй — через 1, 3, 6, 10 и 15 минут открываются подарки. Собрал все 5 — начинается новый круг, а подарки остаются у тебя.'));
        const grid = el('div', 'dgrid');
        D.TIME_GIFTS.forEach((x, i) => {
          const c = el('div', 'dcard' + (i < k ? ' got' : '') + (i === k ? ' next' : ''));
          c.append(el('div', 'dday', x.sec / 60 + ' мин'), this.giftIcon(x.g), el('div', 'dtx', esc(D.giftText(x.g))));
          if (i < k) c.append(el('div', 'dst ok', 'Получено ✓'));
          else if (i === k && ready) {
            const bt = el('button', 'btn', 'Забрать!');
            bt.onclick = () => { const r = G.claimTime(); if (r) { this.flash(); this.toast('Подарок: ' + D.giftText(r) + '!', 'big', '#c9a6ff'); } sig = ''; fill(); };
            c.append(bt);
          } else { const t = el('div', 'dst'); t.dataset.left = x.sec; c.append(t); }
          grid.append(c);
        });
        b.append(grid);
        fill();
      };
      fill();
    });
  }

  // ---------- аккаунты ----------
  // экран при входе: 3 места — тот, за кого играешь, и плюсики для новых аккаунтов
  openAccounts() {
    const G = this.G;
    this.close(); this.closeAccounts();
    const scr = el('div', 'acc-screen');
    scr.innerHTML = `<div class="acc-logo">Яйцеброс</div><div class="acc-sub">Выбери, за кого играть</div>`;
    const row = el('div', 'acc-row');
    for (const a of G.accounts()) {
      const c = el('button', 'acc-card' + (a.exists ? '' : ' empty') + (a.current ? ' cur' : ''));
      if (a.exists) {
        c.innerHTML = `<div class="acc-ava" style="--sh:${esc(a.shirt || '#3fa9f5')}"><i></i><b></b></div><div class="acc-nm">${esc(a.name)}</div>
          <div class="acc-st">${IC.coin}<span>${D.fmt(a.coins)}</span></div><div class="acc-st">${IC.pawc}<span>${a.pets} питомцев</span></div><div class="acc-st">${IC.height}<span>рекорд ${D.fmtH(a.best)}</span></div>
          <div class="acc-go">${a.current ? 'Играть дальше' : 'Играть'}</div>`;
      } else {
        c.innerHTML = `<div class="acc-plus">+</div><div class="acc-nm">Новый аккаунт</div><div class="acc-st"><span>Начать заново со своим ником</span></div>`;
      }
      c.onclick = () => { SFX.unlock(); SFX.click(); G.useAccount(a.slot); };
      row.append(c);
    }
    scr.append(row);
    document.body.append(scr); this.accEl = scr;
  }
  closeAccounts() { if (this.accEl) { this.accEl.remove(); this.accEl = null; } }

  // первый запуск: придумать ник
  openWelcome() {
    const G = this.G;
    this.open('Привет! Это Яйцеброс', 'orange', b => {
      b.append(el('div', 'info', 'Бросай яйцо как можно выше — чем выше, тем круче питомец. Беги на дорожке, чтобы стать сильнее, и прокачивай загон.'));
      b.append(el('div', 'h4', 'Придумай себе ник'));
      const r = el('div', 'set-row');
      const inp = el('input', 'inp'); inp.value = G.S.name; inp.maxLength = 16; inp.placeholder = 'Твой ник';
      const go = el('button', 'btn', 'Играть!');
      const done = () => { if (G.setName(inp.value)) { SFX.click(); G.goLandscape(); this.close(); this.toast('Привет, ' + G.S.name + '!'); } else this.toast('Такой ник нельзя, придумай другой'); };
      go.onclick = done; inp.addEventListener('keydown', e => { if (e.key === 'Enter') done(); });
      r.append(inp, go); b.append(r);
      b.append(el('div', 'info', 'Ник можно поменять потом в настройках (шестерёнка справа вверху).'));
    });
  }

  openSettings() {
    const G = this.G, S = G.S;
    this.sideNext = 'set';
    this.open('Настройки', 'purple', b => {
      const fill = () => {
        b.innerHTML = '';
        // обновление
        const up = el('div', 'upd' + (G.newVersion ? ' on' : ''));
        if (G.newVersion) {
          up.append(el('div', 'ut', `Вышло обновление ${esc(G.newVersion)}!`));
          const ub = el('button', 'btn', 'Обновить'); ub.onclick = () => { SFX.click(); ub.disabled = true; ub.textContent = 'Обновляю…'; G.doUpdate(); };
          up.append(ub);
        } else {
          up.append(el('div', 'ut', `У тебя последняя версия ${D.VERSION}`));
          const cb = el('button', 'btn gray', 'Проверить'); cb.onclick = async () => { cb.disabled = true; cb.textContent = 'Проверяю…'; await G.checkUpdate(); fill(); if (!G.newVersion) this.toast('Обновлений пока нет'); };
          up.append(cb);
        }
        b.append(up);
        // все обновления игры: старые, новые, топовые, грандиозные
        const ul = el('button', 'btn orange updbtn', IC.news + '<span>Обновления</span>'); ul.onclick = () => { SFX.click(); this.openUpdates(); }; b.append(ul);
        const r1 = el('div', 'set-row'); r1.append(el('label', '', 'Ник:'));
        const inp = el('input', 'inp'); inp.value = S.name; inp.maxLength = 16;
        const ok = el('button', 'btn', 'Сохранить');
        ok.onclick = () => { if (G.setName(inp.value)) this.toast('Ник сохранён: ' + G.S.name); else this.toast('Такой ник нельзя, придумай другой'); };
        r1.append(inp, ok); b.append(r1);
        const r2 = el('div', 'set-row'); r2.append(el('label', '', 'Футболка:'));
        for (const c of ['#3fa9f5', '#ff8a1c', '#2ecc71', '#ff4a7a', '#7a4dff', '#ffd23f', '#00c2b8', '#e8333a', '#222831', '#ffffff']) {
          const s = el('button', 'sw' + (S.shirt === c ? ' on' : '')); s.style.background = c; s.onclick = () => { G.setShirt(c); fill(); }; r2.append(s);
        }
        b.append(r2);
        b.append(el('div', 'h4', 'Серверы'));
        const sb = el('button', 'btn blue', IC.right + '<span>Все серверы</span>'); sb.onclick = () => { SFX.click(); this.openServers(); }; b.append(sb);
        b.append(el('div', 'h4', 'Аккаунты'));
        const ab = el('button', 'btn blue', 'Сменить аккаунт'); ab.onclick = () => { SFX.click(); this.openAccounts(); }; b.append(ab);
        // переход в другую игру
        b.append(el('div', 'h4', 'Другие игры'));
        const gc = el('div', 'gamecard');
        gc.innerHTML = `<div class="gi">Ч</div><div class="gt"><b>Чубрик</b><span>3D-платформер: лобби, гардероб, магазин, свои миры и игроки онлайн. Твой Яйцеброс сохранится — вернуться можно кнопкой «Назад».</span></div>`;
        const gb = el('button', 'btn orange', 'Перейти в Чубрик');
        gb.onclick = () => { SFX.click(); G.goGame('chubrik'); gb.disabled = true; gb.textContent = 'Переходим…'; };
        gc.append(gb); b.append(gc);
        b.append(el('div', 'h4', 'Звук'));
        const snd = el('button', 'btn ' + (S.sound ? '' : 'gray'), S.sound ? 'Звук включён' : 'Звук выключен');
        snd.onclick = () => { G.setSound(!S.sound); fill(); }; b.append(snd);
        b.append(el('div', 'h4', 'Начать заново'));
        const rs = el('button', 'btn gray', 'Стереть всё и начать сначала');
        rs.onclick = () => { if (!rs.classList.contains('confirm')) { rs.classList.add('confirm'); rs.textContent = 'Точно? Все питомцы пропадут! Нажми ещё раз'; return; } G.reset(); };
        b.append(rs);
        b.append(el('div', 'info', `Яйцеброс ${D.VERSION} · вылуплено яиц: ${S.hatched}`));
      };
      fill();
    });
  }

  // ---------- все обновления игры ----------
  // Все — по дням, сверху новые; Старые — от первого к новым; Новые — от нового к старым;
  // Топовые — самые классные сверху; Грандиозные — самые большие сверху (неважно, старые или новые)
  openUpdates(tab = 'all') {
    this.sideNext = 'upd';
    const tabs = el('div', 'tabs updtabs'), tb = {};
    for (const [k, w] of [['all', 'Все'], ['old', 'Старые'], ['new', 'Новые'], ['top', 'Топовые'], ['grand', 'Грандиозные']]) {
      const t = el('button', 'tab t-' + k, w); t.onclick = () => { SFX.click(); show(k); }; tabs.append(t); tb[k] = t;
    }
    const b = this.open('Обновления', 'orange', null, tabs);
    const maxSize = Math.max(...CHANGELOG.map(u => u.size));
    const card = (u, k, j) => {
      const c = el('div', 'ucl' + (u.v === D.VERSION ? ' cur' : ''));
      const h = el('div', 'uh');
      if (k === 'top' || k === 'grand') h.append(el('span', 'urk', '№' + (j + 1)));
      h.append(el('span', 'uv', u.v), el('b', 'ut', esc(u.title)));
      c.append(h);
      const m = el('div', 'um');
      m.append(el('span', 'ud', fmtDay(u.d) + (u.tm ? ', ' + u.tm : '')));
      if (u.v === D.VERSION) m.append(el('span', 'ub now', 'Сейчас у тебя'));
      if (k === 'top' || u.top >= 9) {
        const st = Math.round(u.top / 2);
        m.append(el('span', 'ub top' + (u.top >= 9 ? ' hot' : ''), (u.top >= 9 ? 'ТОП ' : '') + '<i>' + '★'.repeat(st) + '</i><s>' + '★'.repeat(5 - st) + '</s>'));
      }
      const L = sizeLevel(u.size);
      if (k === 'grand' || L.k >= 3) m.append(el('span', 'ub g' + L.k, esc(L.w)));
      c.append(m);
      if (k === 'grand') { const bar = el('div', 'ubar', '<b></b>'); bar.firstChild.style.width = Math.max(3, Math.sqrt(u.size / maxSize) * 100) + '%'; c.append(bar); }
      const ul = el('ul'); for (const t of u.items) ul.append(el('li', '', esc(t))); c.append(ul);
      return c;
    };
    const show = (k) => {
      for (const x in tb) tb[x].classList.toggle('on', x === k);
      b.innerHTML = ''; b.scrollTop = 0;
      const note = { all: `Все обновления (${CHANGELOG.length}): сверху самые новые, по дням.`, old: 'От самого первого обновления к новым.', new: 'От самого нового обновления к старым.', top: 'Самые классные обновления, неважно, старые или новые. Сверху — самое крутое.', grand: 'Самые большие обновления, неважно, старые или новые. Сверху — самое огромное, внизу — совсем маленькие.' }[k];
      b.append(el('div', 'info unote', note));
      let list = CHANGELOG.slice().sort((a, c) => cmpV(c.v, a.v));
      if (k === 'old') list.reverse();
      if (k === 'top') list.sort((a, c) => c.top - a.top || cmpV(c.v, a.v));
      if (k === 'grand') list.sort((a, c) => c.size - a.size);
      let day = '';
      list.forEach((u, j) => {
        if (k === 'all' && u.d !== day) { day = u.d; b.append(el('div', 'uday', fmtDay(u.d))); }
        b.append(card(u, k, j));
      });
    };
    show(tab);
  }
}
// светлый цвет (бумажная, снежная аура…) — на нём пишем тёмным
const lightCol = c => { const n = parseInt(String(c).slice(1), 16); return (0.299 * (n >> 16 & 255) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) > 175; };
// что делает игрок перед боем
const arStTxt = r => r.bot ? 'бот' : r.st === 'wait' ? 'ждём ответа…' : !(r.pets || r.hp) ? 'выбирает питомцев' : !r.seated ? 'идёт к лавочке' : 'сидит';
const EFX = ['Нет эффекта', 'Изумрудный эффект', 'Золотой эффект', 'Алмазный эффект', 'Радужный эффект'];
const cmpV = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let k = 0; k < 3; k++) if ((x[k] || 0) !== (y[k] || 0)) return (x[k] || 0) - (y[k] || 0); return 0; };
function shadeAura(A) { const c = A.c[0]; return c === '#ffffff' || c === '#fff36b' || c === '#ffffff' ? '#b8860b' : c; }
function auraTag(A) { const t = el('div', 'auratag', `${esc(A.name)} +${D.fmt(A.bonus)}/с`); t.style.color = shadeAura(A); t.style.borderColor = A.c[0]; return t; }
function fmtS(s) { return (Math.round(s * 10) / 10 + ' с').replace('.', ','); }
function shadeText(c) { return c === '#ffffff' ? 'var(--ink)' : c === '#ffcc33' ? '#c98a00' : c === '#7fe8ff' ? '#1a9fc0' : c === '#2ee59d' ? '#139a5e' : '#c01fc0'; }
function fmtLuck(x) { const v = Math.round(x * 1000) / 10; return (v + '%').replace('.', ','); }
function shadeSize(c) { return c === '#ffffff' ? 'var(--ink)' : c === '#ffd23f' ? '#c98a00' : c === '#7fd0ff' ? '#1a8fc0' : c === '#9aa3b5' ? '#6a7287' : c; }
