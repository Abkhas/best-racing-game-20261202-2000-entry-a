// Capture the 4 staged shots from the LIVE game (headless Chrome + CDP).
// Usage: node dev/capture-shots.mjs [repo-root]
// Reads shots.json, waits for window.__shotReady, saves JPEGs to
// screenshots/. Exits non-zero if any shot never becomes ready (boot
// crash) or any capture fails. Verifies each file is <= 256 KiB.
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, statSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(process.argv[2] || '.');
const shots = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));
const CHROME = '/opt/meta-chromium/chrome';
const POLICY = '/home/hatch/workspace/dev-webgl-policy.txt';
const POLICY_SHA = 'c5c85869591ff8b3491450f49cfd62912c6dd41e5cecada4e831191d3185035e';
const PORT = 9333;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJson(path, method = 'GET') {
  const res = await fetch(`http://127.0.0.1:${PORT}${path}`, { method });
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status}`);
  return res.json();
}

async function main() {
  const chrome = spawn(CHROME, [
    '--headless=new', '--no-sandbox', '--disable-dev-shm-usage',
    '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
    '--allow-file-access-from-files',
    '--disable-features=LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests',
    '--hide-scrollbars', '--force-device-scale-factor=1',
    '--user-data-dir=/tmp/chrome-prof-polishcivil',
    `--hatch-webgl-allowed-domains-file=${POLICY}`,
    `--hatch-webgl-allowed-domains-sha256=${POLICY_SHA}`,
    `--remote-debugging-port=${PORT}`, '--window-size=1280,800', 'about:blank',
  ], { stdio: 'ignore' });
  try {
    // Wait for the DevTools endpoint.
    let up = false;
    for (let i = 0; i < 50 && !up; i++) {
      await sleep(200);
      try { await fetch(`http://127.0.0.1:${PORT}/json/version`); up = true; } catch { /* retry */ }
    }
    if (!up) throw new Error('chrome devtools endpoint never came up');
    let failures = 0;
    for (const shot of shots) {
      const url = `file://${join(root, 'game/index.html')}${shot.query}`;
      const target = await getJson(`/json/new?${encodeURIComponent(url)}`, 'PUT');
      const ws = new WebSocket(target.webSocketDebuggerUrl);
      await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
      let id = 0;
      const pending = new Map();
      const errors = [];
      ws.onmessage = (ev) => {
        const msg = JSON.parse(ev.data);
        if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
        if (msg.method === 'Runtime.exceptionThrown') errors.push(JSON.stringify(msg.params.exceptionDetails).slice(0, 500));
        if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') errors.push(msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 300));
      };
      const send = (method, params = {}) => new Promise((res) => {
        const mid = ++id;
        pending.set(mid, res);
        ws.send(JSON.stringify({ id: mid, method, params }));
      });
      await send('Runtime.enable');
      await send('Page.enable');
      // Wait for the frozen frame to be painted twice.
      let ready = false;
      for (let i = 0; i < 150 && !ready; i++) {
        await sleep(200);
        const r = await send('Runtime.evaluate', { expression: 'window.__shotReady === true', returnByValue: true });
        ready = r?.result?.result?.value === true;
      }
      if (!ready) {
        console.error(`FAIL ${shot.name}: __shotReady never became true (boot/render failure). errors: ${errors.join(' | ') || 'none logged'}`);
        failures++;
        ws.close();
        continue;
      }
      const shotRes = await send('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
      const data = Buffer.from(shotRes?.result?.data ?? '', 'base64');
      const out = join(root, 'screenshots', shot.name);
      writeFileSync(out, data);
      const size = statSync(out).size;
      console.log(`${shot.name}: ${size} B ${size <= 262144 ? 'OK' : 'OVER 256 KiB'}${errors.length ? ` (page errors: ${errors.join(' | ')})` : ''}`);
      if (size > 262144) failures++;
      ws.close();
      await sleep(300);
    }
    if (failures) { console.error(`CAPTURE: ${failures} failure(s)`); process.exitCode = 1; }
    else console.log('CAPTURE: all 4 shots OK');
  } finally {
    chrome.kill('SIGKILL');
  }
}

main().catch((e) => { console.error('CAPTURE ERROR:', e.message); process.exit(1); });
