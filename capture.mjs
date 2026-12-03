// Development-only screenshot driver: opens each staged shot in Chrome over the
// DevTools protocol, waits for the page's own paint-ready flag, and saves a
// 1280×800 JPEG. Not part of the game or the Node entry point.
import { writeFileSync, mkdirSync } from 'node:fs';

const PORT = 9222;
const BASE = 'http://127.0.0.1:8123/';
const only = process.argv[2];
const shots = [
  ['cover', '01-cover.jpg'],
  ['garage', '02-garage.jpg'],
  ['finish', '03-finish.jpg'],
  ['chain', '04-chain.jpg'],
].filter(([kind]) => !only || kind === only);

mkdirSync('shots', { recursive: true });

const target = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })
  .then((r) => r.json());
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  ws.addEventListener('open', resolve, { once: true });
  ws.addEventListener('error', reject, { once: true });
});

let seq = 0;
const pending = new Map();
const problems = [];
ws.addEventListener('message', (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id) {
    const p = pending.get(msg.id);
    if (!p) return;
    pending.delete(msg.id);
    if (msg.error) p.reject(new Error(msg.error.message));
    else p.resolve(msg.result);
    return;
  }
  if (msg.method === 'Runtime.exceptionThrown') {
    problems.push(msg.params.exceptionDetails.text + ' ' +
      (msg.params.exceptionDetails.exception?.description || ''));
  }
  if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
    problems.push(msg.params.args.map((a) => a.value ?? a.description).join(' '));
  }
  if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
    problems.push(msg.params.entry.text);
  }
});

function send(method, params = {}) {
  const id = ++seq;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
}

async function evaluate(expression) {
  const { result, exceptionDetails } = await send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (exceptionDetails) throw new Error(exceptionDetails.text);
  return result.value;
}

await send('Page.enable');
await send('Runtime.enable');
await send('Log.enable');
await send('Emulation.setDeviceMetricsOverride', {
  width: 1280, height: 800, deviceScaleFactor: 1, mobile: false,
  screenWidth: 1280, screenHeight: 800,
});

for (const [kind, file] of shots) {
  const url = `${BASE}?shot=${kind}`;
  await send('Page.navigate', { url });
  const deadline = Date.now() + 20000;
  let ready = false;
  while (Date.now() < deadline) {
    try {
      ready = await evaluate('document.readyState === "complete" && window.__shotReady === true');
    } catch {
      ready = false;
    }
    if (ready) break;
    await new Promise((r) => setTimeout(r, 180));
  }
  if (!ready) {
    console.log(`${kind}: NOT READY`);
    console.log(await evaluate('document.body.innerText.slice(0, 300)'));
    continue;
  }
  await new Promise((r) => setTimeout(r, 300));
  const layout = await evaluate(`(() => {
    const c = document.getElementById('game');
    const ui = document.getElementById('ui');
    const r = ui.getBoundingClientRect();
    return {
      canvas: [c.width, c.height],
      ui: [Math.round(r.width), Math.round(r.height)],
      scroll: [document.documentElement.scrollWidth, document.documentElement.scrollHeight],
      screen: [...document.querySelectorAll('.screen')].filter(s => s.classList.contains('on')).map(s => s.id),
      saved: window.__game.save,
    };
  })()`);
  const { data } = await send('Page.captureScreenshot', {
    format: 'jpeg',
    quality: 92,
    fromSurface: true,
    captureBeyondViewport: false,
    clip: { x: 0, y: 0, width: 1280, height: 800, scale: 1 },
  });
  const bytes = Buffer.from(data, 'base64');
  writeFileSync(`shots/${file}`, bytes);
  console.log(`${file} ${bytes.length} bytes ${JSON.stringify(layout)}`);
}

if (problems.length) {
  console.log('PAGE PROBLEMS:');
  for (const p of [...new Set(problems)]) console.log('  ' + p);
} else {
  console.log('no page errors');
}
ws.close();
