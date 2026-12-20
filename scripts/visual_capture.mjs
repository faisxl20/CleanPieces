// Captura visual local + métricas de renderer (Node + Chrome CDP, sin dependencias).
// Uso: node scripts/visual_capture.mjs <etiqueta> [--gl=d3d11|swiftshader] [--platform=pc|mobile]
// Salida: docs/media/visual/<etiqueta>_<vista>.png y <etiqueta>_metrics.json
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const label = process.argv[2] || 'shot';
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=')[1];
const gl = arg('gl', 'd3d11');
const platform = arg('platform', 'pc');
const outDir = path.join(root, 'docs', 'media', 'visual');
fs.mkdirSync(outDir, { recursive: true });

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(req.url.split('?')[0]);
  let f = path.join(root, p.endsWith('/') ? p + 'index.html' : p);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  let body = fs.readFileSync(f);
  if (p.endsWith('/js/game.js')) body = Buffer.from(body.toString('utf8').replace('new LegoCleanGame();', 'window.__game = new LegoCleanGame();'));
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  res.end(body);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const dbg = 9300 + Math.floor(Math.random() * 500);
const profile = path.join(process.env.TEMP || '.', `cp_chrome_${Date.now()}`);
const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new', `--remote-debugging-port=${dbg}`, `--user-data-dir=${profile}`,
  '--no-first-run', '--window-size=1280,720', '--hide-scrollbars', '--mute-audio',
  '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
  ...(gl === 'swiftshader' ? ['--use-gl=angle', '--use-angle=swiftshader'] : ['--use-gl=angle', '--use-angle=d3d11']),
  'about:blank',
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

await send('Page.navigate', { url: `http://127.0.0.1:${port}/${platform}/index.html` });
for (let i = 0; i < 80; i++) { if (await ev('!!window.__game && !!window.__game.world')) break; await sleep(500); }
await sleep(1500);
await ev(`document.getElementById('btn-play').click()`);
await sleep(2500);

const shot = async (name) => {
  await sleep(700);
  const r = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(outDir, `${label}_${name}.png`), Buffer.from(r.result.data, 'base64'));
};
// Vistas fijas y comparables: [nombre, x, z, yaw, pitch, herramienta]
const views = [
  ['inicio', 0, 4.95, 0, -0.12, 'cubo'],
  ['cama', 2.2, 0.5, 1.15, -0.2, 'mano'],
  ['escritorio', -2.0, -0.5, -1.15, -0.2, 'mano'],
  ['tienda', 1.0, 0.6, 1.57, -0.15, 'mano'],
  ['estaciones', 0, -1.2, Math.PI, -0.18, 'mano'],
];
const metrics = {};
for (const [name, x, z, yaw, pitch, tool] of views) {
  await ev(`(()=>{const w=window.__game.world; w.setTool('${tool}'); w.playerPos.set(${x},1.62,${z}); w.yaw=${yaw}; w.pitch=${pitch}; w._syncCamera();})()`);
  await sleep(500);
  metrics[name] = await ev('window.__game.world.getRenderStats()');
  await shot(name);
}
// FPS medido en la vista inicial
await ev(`(()=>{const w=window.__game.world; w.setTool('cubo'); w.playerPos.set(0,1.62,4.95); w.yaw=0; w.pitch=-0.12; w._syncCamera();})()`);
metrics.fps = await ev(`new Promise(r=>{let n=0;const t0=performance.now();const f=()=>{n++; if(performance.now()-t0>3000) r(n/3); else requestAnimationFrame(f);};requestAnimationFrame(f);})`);
metrics.gpu = await ev(`(()=>{const g=document.createElement('canvas').getContext('webgl');const e=g.getExtension('WEBGL_debug_renderer_info');return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'?';})()`);
metrics.logs = logs.slice(0, 15);
fs.writeFileSync(path.join(outDir, `${label}_metrics.json`), JSON.stringify(metrics, null, 2));
console.log(JSON.stringify(metrics, null, 2));
ws.close(); chrome.kill(); server.close();
setTimeout(() => process.exit(0), 500);
