// Подарки игрокам по нику (как в игре: подарок лежит на MQTT-серверах, пока его не заберёт игрок с этим ником).
//   node tools/gift.mjs list [часть ника]   — игроки из таблицы рекордов, кто сейчас в игре, и неполученные подарки
//   node tools/gift.mjs admin <ник>         — подарить Админ Пэта
//   node tools/gift.mjs check <gid>         — лежит ли ещё подарок (пусто — уже забрали)
//   node tools/gift.mjs take <ник>          — забрать у игрока Админ Пэтов (сработает, когда он зайдёт в игру версии 1.9.0+)
//   node tools/gift.mjs unrec <id>          — убрать игрока из таблиц рекордов (например, тестового «ИгрокNNN» после проверки сайта)
const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const ROOT = 'eggtoss/v1/';
const enc = new TextEncoder(), dec = new TextDecoder();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const nick = s => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]/g, '');
const strBytes = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
const varLen = n => { const o = []; do { let d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; o.push(d); } while (n > 0); return o; };
const packet = (t, body) => new Uint8Array([t, ...varLen(body.length), ...body]);

function link(url, onMsg) {
  return new Promise(res => {
    const ws = new WebSocket(url, ['mqtt']); ws.binaryType = 'arraybuffer';
    let buf = new Uint8Array(0), pid = 1;
    const L = {
      ws, ok: false,
      sub(t) { const id = pid++; ws.send(packet(0x82, [id >> 8, id & 255, ...strBytes(t), 0])); },
      pub(t, s, retain) { ws.send(packet(retain ? 0x31 : 0x30, [...strBytes(t), ...enc.encode(s)])); },
      close() { try { ws.send(new Uint8Array([0xE0, 0])); ws.close(); } catch (e) { } },
    };
    const to = setTimeout(() => res(null), 8000);
    ws.onopen = () => ws.send(packet(0x10, [...strBytes('MQTT'), 4, 0x02, 0, 60, ...strBytes('eggtool' + Math.random().toString(36).slice(2, 8))]));
    ws.onerror = () => { clearTimeout(to); res(null); };
    ws.onmessage = ev => {
      const d = new Uint8Array(ev.data), b = new Uint8Array(buf.length + d.length); b.set(buf); b.set(d, buf.length); buf = b;
      for (;;) {
        if (buf.length < 2) return;
        let mul = 1, len = 0, i = 1, byte;
        do { if (i >= buf.length) return; byte = buf[i++]; len += (byte & 127) * mul; mul *= 128; } while (byte & 128);
        if (buf.length < i + len) return;
        const type = buf[0] >> 4, body = buf.subarray(i, i + len), h = buf[0]; buf = buf.slice(i + len);
        if (type === 2) { L.ok = true; clearTimeout(to); res(L); }
        else if (type === 3) { const tl = (body[0] << 8) | body[1], topic = dec.decode(body.subarray(2, 2 + tl)); let off = 2 + tl; if ((h >> 1) & 3) off += 2; onMsg(topic, dec.decode(body.subarray(off)), url); }
      }
    };
  });
}

const [cmd, arg] = process.argv.slice(2);
const recs = {}, hb = {}, gifts = {}, takes = {};
const onMsg = (topic, text) => {
  if (!text) { if (topic.startsWith(ROOT + 'gift/')) gifts[topic.slice(ROOT.length + 5)] = gifts[topic.slice(ROOT.length + 5)] || null; return; }
  let o; try { o = JSON.parse(text); } catch (e) { return; }
  if (topic.startsWith(ROOT + 'rec/')) { const old = recs[o.id]; if (!old || old.ts < o.ts) recs[o.id] = o; }
  else if (topic === ROOT + 'hb') hb[o.id] = o;
  else if (topic.startsWith(ROOT + 'gift/')) gifts[o.gid] = o;
  else if (topic.startsWith(ROOT + 'take/')) takes[o.tid] = o;
};
const links = (await Promise.all(BROKERS.map(u => link(u, onMsg)))).filter(Boolean);
console.log('подключено к серверам:', links.length, 'из', BROKERS.length);
if (!links.length) process.exit(1);

if (cmd === 'unrec') { // пустое сохранённое сообщение стирает запись на сервере
  if (!/^[a-z0-9]{4,20}$/.test(arg || '')) { console.log('нужен id игрока из list'); process.exit(1); }
  links.forEach(l => l.pub(ROOT + 'rec/' + arg, '', true));
  await sleep(1500); links.forEach(l => l.close());
  console.log('убрал из рекордов:', arg); process.exit(0);
}
if (cmd === 'list') {
  links.forEach(l => { l.sub(ROOT + 'rec/+'); l.sub(ROOT + 'hb'); l.sub(ROOT + 'gift/+'); l.sub(ROOT + 'take/+'); });
  await sleep(9000);
  const q = arg ? nick(arg) : '';
  const rows = Object.values(recs).filter(r => !q || nick(r.n).includes(q) || q.includes(nick(r.n))).sort((a, b) => b.ts - a.ts);
  console.log(`\nИгроки в таблице рекордов${q ? ' (похожие на «' + arg + '»)' : ''}: ${rows.length}`);
  for (const r of rows.slice(0, 60)) console.log(`  «${r.n}» → ник для подарка «${nick(r.n)}» · id ${r.id} · рекорд ${r.best} м · питомцев ${r.pets} · ${new Date(r.ts).toLocaleString('ru-RU', { timeZone: 'Asia/Almaty' })}`);
  console.log('\nСейчас в игре:', Object.values(hb).map(h => `«${h.n}»`).join(', ') || 'никого');
  const g = Object.values(gifts).filter(Boolean);
  console.log('\nНеполученные подарки:', g.length ? '' : 'нет');
  for (const x of g) console.log(`  ${x.gid} → «${x.to}» · ${JSON.stringify(x.pets)} · ${new Date(x.ts).toLocaleString('ru-RU', { timeZone: 'Asia/Almaty' })}`);
  const tk = Object.values(takes).filter(Boolean);
  console.log('\nЕщё не забрали Админ Пэта у:', tk.length ? '' : 'никого');
  for (const x of tk) console.log(`  ${x.tid} → «${x.to}»${x.id ? ' (id ' + x.id + ')' : ''} · ${new Date(x.ts).toLocaleString('ru-RU', { timeZone: 'Asia/Almaty' })}`);
} else if (cmd === 'admin' && arg) {
  const to = nick(arg), gid = 'g' + Math.random().toString(36).slice(2, 10);
  const o = { gid, to, pets: [[0, -1, 4, 100]], note: 'Админ Пэт', ts: Date.now() };
  links.forEach(l => l.pub(ROOT + 'gift/' + gid, JSON.stringify(o), true));
  await sleep(1500);
  console.log('подарок отправлен:', gid, '→', `«${to}»`);
} else if (cmd === 'take' && arg) {
  // находим игрока в таблице рекордов, чтобы забрать только у него (по id), а не у всех с похожим ником
  links.forEach(l => l.sub(ROOT + 'rec/+'));
  await sleep(6000);
  const to = nick(arg), ids = Object.values(recs).filter(r => nick(r.n) === to).map(r => r.id);
  for (const id of ids.length ? ids : [null]) {
    const tid = 't' + Math.random().toString(36).slice(2, 10);
    const o = { tid, to, what: 'admin', ts: Date.now() }; if (id) o.id = id;
    links.forEach(l => l.pub(ROOT + 'take/' + tid, JSON.stringify(o), true));
    console.log('отправлено «забрать Админ Пэта»:', tid, '→', `«${to}»`, id ? '(id ' + id + ')' : '(по нику, в таблице рекордов не нашёлся)');
  }
  await sleep(1500);
} else if (cmd === 'check' && arg) {
  const seen = {};
  const take = arg[0] === 't';
  links.forEach(l => l.sub(ROOT + (take ? 'take/' : 'gift/') + arg));
  await sleep(5000);
  const g = take ? takes[arg] : gifts[arg];
  if (take) console.log(g ? `${arg} ещё лежит: игрок «${g.to}» пока не заходил в новую версию` : `${arg} на серверах нет — Админ Пэта уже забрали`);
  else console.log(g ? `подарок ${arg} ещё лежит (не забрали): → «${g.to}»` : `подарка ${arg} на серверах нет (уже забрали или не дошёл)`);
} else console.log('команды: list [ник] | admin <ник> | take <ник> | check <gid|tid>');
links.forEach(l => l.close());
await sleep(300); process.exit(0);
