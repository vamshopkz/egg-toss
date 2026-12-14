// Серверы: игроки видят друг друга через бесплатные MQTT-серверы (как в Чубрике и MC HUB).
// Прогресс хранится в телефоне, поэтому на любом сервере он одинаковый.
const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const ROOT = 'eggtoss/v1/';
const enc = new TextEncoder(), dec = new TextDecoder();
const BAD = /(^|[^а-яё])(х[уy][йиеяю]|п[иi]зд|[её]б(а|у|ну|л|ыв|ись)|бля|сук[аи]($|[^н])|муда|пид[оа]р|гандон|залуп|шлюх|дроч|секс|порн|нацис|гитлер|наркот)/i;
const BAD2 = /хуй|хуе|пизд|fuck|shit|bitch|porn|nigg/i;
export const cleanName = s => { const t = String(s || '').toLowerCase().replace(/ё/g, 'е'); return !BAD.test(t) && !BAD2.test(t.replace(/[^a-zа-я]/g, '')); };

function strBytes(s) { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; }
function varLen(n) { const out = []; do { let d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; out.push(d); } while (n > 0); return out; }
function packet(type, body) { return new Uint8Array([type, ...varLen(body.length), ...body]); }

class Link {
  constructor(url, net) { this.url = url; this.net = net; this.buf = new Uint8Array(0); this.ok = false; this.subs = new Set(); this.pid = 1; this.q = []; this.connect(); }
  connect() {
    let ws; try { ws = new WebSocket(this.url, ['mqtt']); } catch (e) { return this.retry(); }
    this.ws = ws; ws.binaryType = 'arraybuffer';
    ws.onopen = () => { const id = 'egg' + Math.random().toString(36).slice(2, 10); ws.send(packet(0x10, [...strBytes('MQTT'), 4, 0x02, 0, 60, ...strBytes(id)])); };
    ws.onmessage = ev => { const d = new Uint8Array(ev.data), b = new Uint8Array(this.buf.length + d.length); b.set(this.buf); b.set(d, this.buf.length); this.buf = b; this.parse(); };
    ws.onclose = () => { this.ok = false; clearInterval(this.ping); this.retry(); };
    ws.onerror = () => { try { ws.close(); } catch (e) { } };
  }
  retry() { clearTimeout(this.rt); this.rt = setTimeout(() => this.connect(), 4000 + Math.random() * 4000); }
  parse() {
    for (;;) {
      const b = this.buf; if (b.length < 2) return;
      let mul = 1, len = 0, i = 1, byte;
      do { if (i >= b.length) return; byte = b[i++]; len += (byte & 127) * mul; mul *= 128; } while (byte & 128);
      if (b.length < i + len) return;
      const type = b[0] >> 4, body = b.subarray(i, i + len); this.buf = b.slice(i + len);
      if (type === 2) {
        this.ok = true; this.ping = setInterval(() => this.raw(new Uint8Array([0xC0, 0])), 25000);
        for (const t of this.subs) this.sendSub(t, true);
        const q = this.q; this.q = []; q.forEach(p => this.raw(p));
        this.net.onLink();
      } else if (type === 3) {
        const tl = (body[0] << 8) | body[1], topic = dec.decode(body.subarray(2, 2 + tl)); let off = 2 + tl; if ((b[0] >> 1) & 3) off += 2;
        this.net.receive(topic, dec.decode(body.subarray(off)));
      }
    }
  }
  raw(p) { if (this.ok && this.ws && this.ws.readyState === 1) this.ws.send(p); }
  sendSub(t, on) { const id = (this.pid = (this.pid % 60000) + 1); this.raw(on ? packet(0x82, [id >> 8, id & 255, ...strBytes(t), 0]) : packet(0xA2, [id >> 8, id & 255, ...strBytes(t)])); }
  sub(t) { this.subs.add(t); if (this.ok) this.sendSub(t, true); }
  unsub(t) { this.subs.delete(t); if (this.ok) this.sendSub(t, false); }
  pub(t, s, retain) { const p = packet(retain ? 0x31 : 0x30, [...strBytes(t), ...enc.encode(s)]); if (retain && !this.ok) { this.q.push(p); return; } this.raw(p); }
}

export class Net {
  constructor(myId) {
    this.id = myId; this.links = []; this.server = null; this.seen = {}; this.hb = {}; this.seq = 0;
    this.custom = {}; // серверы, которые добавили игроки: id → {id, name, by, ts}
    this.onServers = () => { };
    this.recs = {}; // рекорды всех, кто когда-либо играл: id → {id, n, best, coins, pets, found, ts}
    this.onRecs = () => { };
    this.onGift = () => { };
    this.onTake = () => { };
    this.onDirect = () => { }; // личные сообщения (приглашение на арену и ответ)
    this.on = () => { }; // (msg) — сообщения с текущего сервера
    this.onReady = () => { };
  }
  start() {
    if (this.links.length || !('WebSocket' in window)) return;
    this.links = BROKERS.map(u => new Link(u, this));
    this.links.forEach(l => { l.sub(ROOT + 'hb'); l.sub(ROOT + 'srv/+'); l.sub(ROOT + 'rec/+'); l.sub(ROOT + 'gift/+'); l.sub(ROOT + 'take/+'); l.sub(ROOT + 'to/' + this.id); });
  }
  get online() { return this.links.some(l => l.ok); }
  onLink() { this.onReady(); }
  join(server) {
    if (this.server !== null) { this.send({ t: 'L' }); this.links.forEach(l => l.unsub(ROOT + 's/' + this.server)); }
    this.server = server; this.seen = {};
    if (server !== null) this.links.forEach(l => l.sub(ROOT + 's/' + server));
  }
  send(m) {
    if (this.server === null) return;
    m.id = this.id; m.q = ++this.seq;
    const s = JSON.stringify(m);
    this.links.forEach(l => l.pub(ROOT + 's/' + this.server, s));
  }
  // личное сообщение одному игроку (он может быть на любом сервере)
  sendTo(id, m) {
    if (typeof id !== 'string' || !/^[a-z0-9]{4,20}$/.test(id)) return;
    m.id = this.id; m.q = ++this.seq;
    const s = JSON.stringify(m);
    this.links.forEach(l => l.pub(ROOT + 'to/' + id, s));
  }
  // кто сейчас в игре (видно за последние 15 секунд): [{id, n, s}]
  players() {
    const now = performance.now(), out = [];
    for (const [id, h] of Object.entries(this.hb)) if (now - h.at <= 15000) out.push({ id, n: h.n, s: h.s });
    return out;
  }
  beat(name, extra) {
    const s = JSON.stringify({ id: this.id, s: this.server, n: name, ...extra, ts: Date.now() });
    this.links.forEach(l => l.pub(ROOT + 'hb', s));
  }
  receive(topic, text) {
    if (text.length > 20000) return;
    if (topic.startsWith(ROOT + 'srv/')) { this.gotServer(topic.slice(ROOT.length + 4), text); return; }
    if (topic.startsWith(ROOT + 'rec/')) { this.gotRec(topic.slice(ROOT.length + 4), text); return; }
    if (topic.startsWith(ROOT + 'gift/')) { this.gotGift(topic.slice(ROOT.length + 5), text); return; }
    if (topic.startsWith(ROOT + 'take/')) { this.gotTake(topic.slice(ROOT.length + 5), text); return; }
    let m; try { m = JSON.parse(text); } catch (e) { return; }
    if (!m || typeof m.id !== 'string' || m.id === this.id || m.id.length > 20) return;
    if (topic === ROOT + 'to/' + this.id) { const last = this.seen['to:' + m.id] || 0; if (m.q <= last) return; this.seen['to:' + m.id] = m.q; this.onDirect(m); return; }
    if (topic === ROOT + 'hb') { this.hb[m.id] = { s: m.s, n: cleanName(m.n) ? String(m.n).slice(0, 16) : 'Игрок', at: performance.now() }; return; }
    if (this.server === null || topic !== ROOT + 's/' + this.server) return;
    // одно и то же сообщение приходит с двух серверов — берём один раз
    const last = this.seen[m.id] || 0; if (m.q <= last) return; this.seen[m.id] = m.q;
    this.on(m);
  }
  // свой сервер: хранится на MQTT-сервере (retained), поэтому его видят все, даже кто зайдёт потом
  publishServer(name, by) {
    name = String(name || '').trim().slice(0, 20);
    if (!name || !cleanName(name)) return null;
    const id = 'c-' + Math.random().toString(36).slice(2, 10);
    const o = { id, n: name, by: String(by || 'Игрок').slice(0, 16), ts: Date.now() };
    this.custom[id] = { id, name, by: o.by, ts: o.ts };
    this.links.forEach(l => l.pub(ROOT + 'srv/' + id, JSON.stringify(o), true));
    this.onServers();
    return id;
  }
  removeServer(id) {
    delete this.custom[id];
    this.links.forEach(l => l.pub(ROOT + 'srv/' + id, '', true));
    this.onServers();
  }
  gotServer(id, text) {
    if (!/^c-[a-z0-9]{4,16}$/.test(id)) return;
    if (!text) { if (this.custom[id]) { delete this.custom[id]; this.onServers(); } return; }
    let o; try { o = JSON.parse(text); } catch (e) { return; }
    if (!o || o.id !== id || typeof o.n !== 'string' || !cleanName(o.n) || !cleanName(o.by)) return;
    this.custom[id] = { id, name: o.n.slice(0, 20), by: String(o.by || 'Игрок').slice(0, 16), ts: +o.ts || 0 };
    this.onServers();
  }
  // ---------- таблица рекордов ----------
  // у каждого игрока своя запись (retained), поэтому видно всех, кто когда-либо играл
  publishRec(r) {
    const o = { id: this.id, n: String(r.n || 'Игрок').slice(0, 16), best: Math.round(r.best || 0), coins: Math.floor(r.coins || 0), str: Math.floor(r.str || 0), pets: r.pets | 0, found: r.found | 0, ts: Date.now() };
    this.recs[this.id] = o;
    this.links.forEach(l => l.pub(ROOT + 'rec/' + this.id, JSON.stringify(o), true));
    this.onRecs();
  }
  gotRec(id, text) {
    if (!/^[a-z0-9]{4,20}$/.test(id)) return;
    if (!text) { delete this.recs[id]; this.onRecs(); return; }
    let o; try { o = JSON.parse(text); } catch (e) { return; }
    if (!o || o.id !== id || !cleanName(o.n)) return;
    const old = this.recs[id]; if (old && old.ts > o.ts) return;
    this.recs[id] = { id, n: String(o.n).slice(0, 16), best: Math.max(0, +o.best || 0), coins: Math.max(0, +o.coins || 0), str: Math.max(0, +o.str || 0), pets: Math.max(0, o.pets | 0), found: Math.max(0, o.found | 0), ts: +o.ts || 0 };
    this.onRecs();
  }
  // ---------- подарки по нику ----------
  // подарок лежит на сервере, пока его не заберёт первый игрок с этим ником
  static nick(s) { return String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]/g, ''); }
  sendGift(nick, pets, note) {
    const to = Net.nick(nick), gid = 'g' + Math.random().toString(36).slice(2, 10);
    const o = { gid, to, pets, note: String(note || '').slice(0, 80), ts: Date.now() };
    this.links.forEach(l => l.pub(ROOT + 'gift/' + gid, JSON.stringify(o), true));
    return gid;
  }
  clearGift(gid) { this.links.forEach(l => l.pub(ROOT + 'gift/' + gid, '', true)); }
  gotGift(gid, text) {
    if (!/^g[a-z0-9]{4,16}$/.test(gid) || !text) return;
    let o; try { o = JSON.parse(text); } catch (e) { return; }
    if (!o || o.gid !== gid || typeof o.to !== 'string' || !Array.isArray(o.pets)) return;
    this.onGift(o);
  }
  // ---------- забрать у игрока (сейчас только Админ Пэта) ----------
  // как подарок: лежит на сервере, пока игрок с этим ником (и этим id, если указан) не зайдёт в игру
  clearTake(tid) { this.links.forEach(l => l.pub(ROOT + 'take/' + tid, '', true)); }
  gotTake(tid, text) {
    if (!/^t[a-z0-9]{4,16}$/.test(tid) || !text) return;
    let o; try { o = JSON.parse(text); } catch (e) { return; }
    if (!o || o.tid !== tid || typeof o.to !== 'string' || o.what !== 'admin') return;
    this.onTake(o);
  }
  // кто сейчас на каком сервере (видно за последние 15 секунд)
  counts() {
    const now = performance.now(), out = {};
    for (const [id, h] of Object.entries(this.hb)) { if (now - h.at > 15000) { delete this.hb[id]; continue; } if (h.s === null || h.s === undefined) continue; (out[h.s] = out[h.s] || []).push(h.n); }
    return out;
  }
}
