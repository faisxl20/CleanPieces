// Captura comparativa dedicada de la cama de Zona 01 (misma cámara, iluminación y métricas).
// Uso: node scripts/capture_bed.mjs <before|after>
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const label = process.argv[2] || 'bed';
const outDir = path.join(root, 'docs', 'media', 'visual');
fs.mkdirSync(outDir, { recursive: true });

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.png': 'image/png', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json',
};
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(req.url.split('?')[0]);
  const f = path.join(root, p.endsWith('/') ? p + 'index.html' : p);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  let body = fs.readFileSync(f);
  if (p.endsWith('/js/game.js')) body = Buffer.from(body.toString('utf8').replace('new LegoCleanGame();', 'window.__game = new LegoCleanGame();'));
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  res.end(body);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const dbg = 9300 + Math.floor(Math.random() * 500);
const profile = path.join(process.env.TEMP || '.', `cp_bed_${Date.now()}`);
const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new', `--remote-debugging-port=${dbg}`, `--user-data-dir=${profile}`,
  '--no-first-run', '--window-size=1280,720', '--hide-scrollbars', '--mute-audio',
  '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=d3d11', 'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let target;
for (let i = 0; i < 60 && !target; i++) {
  try { target = (await (await fetch(`http://127.0.0.1:${dbg}/json`)).json()).find((t) => t.type === 'page'); } catch { await sleep(300); }
}
if (!target) { chrome.kill(); server.close(); throw new Error('Chrome CDP no disponible'); }
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); const logs = [];
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); }
  else if (d.method === 'Runtime.exceptionThrown') logs.push('EXC ' + d.params.exceptionDetails.text + ' ' + (d.params.exceptionDetails.exception?.description || ''));
  else if (d.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(d.params.type)) logs.push(d.params.type + ' ' + d.params.args.map((a) => a.value ?? a.description).join(' '));
};
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails)); return r.result.result.value; };
await send('Runtime.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });

await send('Page.navigate', { url: `http://127.0.0.1:${port}/pc/index.html` });
for (let i = 0; i < 80; i++) { if (await ev('!!window.__game && !!window.__game.world')) break; await sleep(400); }
await sleep(1200);
await ev(`document.getElementById('btn-play').click()`);
// Esperar carga de modelos GLB si existen
await sleep(3000);

// Vistas fijas enfocadas en la cama (centro cama en x=-5.55, z=-4.4)
const views = [
  ['hero', -2.6, -1.75, 0.84, -0.26, 'mano'],
  ['detail', -3.2, -3.5, 1.24, -0.32, 'mano'],
];
const metrics = {};
for (const [name, x, z, yaw, pitch, tool] of views) {
  await ev(`(()=>{const w=window.__game.world; w.setTool('${tool}'); w.playerPos.set(${x},1.62,${z}); w.yaw=${yaw}; w.pitch=${pitch}; w._syncCamera();})()`);
  await sleep(600);
  metrics[name] = await ev('window.__game.world.getRenderStats()');
  const r = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(outDir, `bed_${label}_${name}.png`), Buffer.from(r.result.data, 'base64'));
}
metrics.bedInfo = await ev('window.__game.world._bedGlbStats || null');
metrics.fps = await ev(`new Promise(r=>{let n=0;const t0=performance.now();const f=()=>{n++; if(performance.now()-t0>2500) r(Math.round(n/2.5)); else requestAnimationFrame(f);};requestAnimationFrame(f);})`);
metrics.logs = logs.slice(0, 15);
fs.writeFileSync(path.join(outDir, `bed_${label}_metrics.json`), JSON.stringify(metrics, null, 2));
console.log(JSON.stringify(metrics, null, 2));
ws.close(); chrome.kill(); server.close();
setTimeout(() => process.exit(0), 400);

