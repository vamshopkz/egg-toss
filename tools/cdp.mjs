// Управляет Chrome без окна и делает снимки по ходу игры.
// node tools/cdp.mjs '<план JSON>'
// план: {"w":1280,"h":720,"mobile":false,"steps":[{"go":"http://..."},{"wait":3000},{"js":"G.throwAt(.9)"},{"shot":"shots/a.png"}]}
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const plan = JSON.parse(process.argv[2]);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const port = 9300 + Math.floor(Math.random() * 600);
const prof = mkdtempSync(join(tmpdir(), 'eggcdp-'));
const ch = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', '--mute-audio', '--autoplay-policy=no-user-gesture-required', `--user-data-dir=${prof}`, `--window-size=${plan.w || 1280},${plan.h || 720}`, 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws, id = 0; const wait = new Map();
function send(method, params = {}) { return new Promise((res, rej) => { const i = ++id; wait.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); }); }
try {
  let info;
  for (let k = 0; k < 60; k++) { try { info = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); if (info.find(t => t.type === 'page')) break; } catch (e) { } await sleep(250); }
  const page = info.find(t => t.type === 'page');
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r));
  ws.addEventListener('message', ev => {
    const m = JSON.parse(ev.data);
    if (m.id && wait.has(m.id)) { const w = wait.get(m.id); wait.delete(m.id); m.error ? w.rej(new Error(m.error.message)) : w.res(m.result); }
    else if (m.method === 'Runtime.consoleAPICalled') { const t = m.params.args.map(a => a.value ?? a.description ?? '').join(' '); if (!/GPU stall|GL Driver/.test(t)) console.log('[console]', t.slice(0, 300)); }
    else if (m.method === 'Runtime.exceptionThrown') console.log('[ОШИБКА]', m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  });
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: plan.w || 1280, height: plan.h || 720, deviceScaleFactor: plan.dpr || 1, mobile: !!plan.mobile });
  if (plan.mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  for (const s of plan.steps) {
    if (s.go) { await send('Page.navigate', { url: s.go }); await sleep(1500); }
    if (s.wait) await sleep(s.wait);
    if (s.js) { const r = await send('Runtime.evaluate', { expression: s.js, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) console.log('[js ошибка]', r.exceptionDetails.exception?.description); else if (r.result && r.result.value !== undefined && s.print) console.log('[js]', JSON.stringify(r.result.value)); if (s.save && r.result && typeof r.result.value === 'string' && r.result.value.startsWith('data:')) { writeFileSync(s.save, Buffer.from(r.result.value.split(',')[1], 'base64')); console.log('файл', s.save); } }
    if (s.until) { for (let k = 0; k < (s.max || 120); k++) { const r = await send('Runtime.evaluate', { expression: s.until, returnByValue: true }); if (r.result && r.result.value) break; await sleep(250); } }
    if (s.shot) { const r = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(s.shot, Buffer.from(r.data, 'base64')); console.log('снимок', s.shot); }
  }
} catch (e) { console.log('ошибка:', e.message); }
finally { try { ws && ws.close(); } catch (e) { } ch.kill('SIGKILL'); await sleep(300); try { rmSync(prof, { recursive: true, force: true }); } catch (e) { } process.exit(0); }
