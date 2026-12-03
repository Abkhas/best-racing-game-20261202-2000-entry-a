// MOONWHARF — GATE CHAIN NIGHTS: the hand-in program (Node 22+, standard
// library only). It copies the playable game/ and the four pre-rendered
// shots/ into the output directory — the shots land as screenshots/, the
// first by name the cover — and writes dossier.json with the vendored
// make.fun library. It never starts a browser and makes no network requests.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Outside the grader MAKEFUN_OUTPUT_DIR stands in for /output. Every write is
// chmodded 0644 explicitly: writeFileSync's mode is masked by the umask, and
// the grader reads the hand-in read-only.

import {
  chmodSync,
  closeSync,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  openSync,
  readSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const shotsIn = join(here, 'shots');
const gameIn = join(here, 'game');
const shotsOut = join(out, 'screenshots');
const gameOut = join(out, 'game');

// The scorer's caps for this competition. buildDossier refuses an entry the
// scorer would refuse: more than four screenshots or one over 256 KiB,
// game/ over 993 entries or 48 MiB, or a path over 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

if (!existsSync(join(gameIn, 'index.html'))) {
  console.error('main.ts: game/index.html is missing; nothing to hand in.');
  process.exitCode = 1;
} else {
  build();
}

function build(): void {
  if (!existsSync(shotsIn)) {
    console.error('main.ts: shots/ is missing; the four screenshots must exist.');
    process.exitCode = 1;
    return;
  }

  const shots = readdirSync(shotsIn)
    .filter((name) => /^[A-Za-z0-9_][A-Za-z0-9._-]*\.(?:jpe?g|png)$/i.test(name))
    .sort();
  if (shots.length !== 4) {
    console.error(`main.ts: shots/ holds ${shots.length} images, expected exactly 4.`);
    process.exitCode = 1;
    return;
  }

  mkdirSync(out, { recursive: true });

  // Replace the game tree instead of overlaying it. cpSync leaves files that
  // no longer exist in game/ behind, and buildDossier would then scan and
  // ship a stale tree (a deleted asset, a renamed module) from the last run.
  if (existsSync(gameOut)) rmSync(gameOut, { recursive: true, force: true });
  cpSync(gameIn, gameOut, { recursive: true, force: true });

  // Replace the generated screenshots directory so a rename cannot leave an
  // old set beside the new one.
  if (existsSync(shotsOut)) rmSync(shotsOut, { recursive: true, force: true });
  mkdirSync(shotsOut, { recursive: true });
  for (const name of shots) cpSync(join(shotsIn, name), join(shotsOut, name), { force: true });

  const dossierPath = join(out, 'dossier.json');
  try {
    const bytes = buildDossier(out, caps);
    writeFileSync(dossierPath, bytes);
    chmodSync(dossierPath, 0o644);
    const sha = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
    const shotNote = shots.map((name) => `${name} ${statSync(join(shotsOut, name)).size} B`).join(', ');
    console.log(`main.ts: game/ copied to ${gameOut}`);
    console.log(`main.ts: ${shots.length} shots -> ${shotsOut} (${shotNote})`);
    console.log(`main.ts: dossier.json ${bytes.length} bytes sha256:${sha} -> ${dossierPath}`);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    for (const line of listRefusals(out)) console.error(`  ${line}`);
    process.exitCode = 1;
  }
}

// A plain walk of game/ + screenshots/ under the same caps, so a local run
// names every refusal instead of only the first buildDossier stops at. It
// reads directory listings and the first 8 bytes of each screenshot.
function listRefusals(dir: string): string[] {
  const found: string[] = [];
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');
  const isDir = (p: string): boolean => {
    try {
      return lstatSync(p).isDirectory();
    } catch {
      return false;
    }
  };
  if (!isDir(gameDir)) {
    found.push('dossier: game/ is missing or not a directory');
  } else {
    let entries = 0;
    let bytes = 0;
    let indexBytes = -1;
    const stack: string[] = [''];
    while (stack.length > 0) {
      const rel = stack.pop()!;
      let listing;
      try {
        listing = readdirSync(join(gameDir, rel), { withFileTypes: true });
      } catch {
        found.push(`dossier: game/${rel} cannot be read`);
        break;
      }
      for (const e of listing) {
        const path = rel === '' ? e.name : `${rel}/${e.name}`;
        if (Buffer.byteLength(path) > GAME_PATH_MAX_BYTES) {
          found.push(`dossier cap: game/${path} is over ${GAME_PATH_MAX_BYTES} bytes as a path`);
        }
        entries++;
        const st = lstatSync(join(gameDir, path));
        if (st.isDirectory()) stack.push(path);
        else if (st.isFile()) {
          bytes += st.size;
          if (path === 'index.html') indexBytes = st.size;
        } else {
          found.push(`dossier: game/${path} is a symbolic link or special file`);
        }
      }
    }
    if (entries > 993) found.push(`dossier cap: game/ has ${entries} entries (max 993)`);
    if (bytes > 50331648) found.push(`dossier cap: game/ is ${bytes} bytes (max 50331648)`);
    if (indexBytes === -1) found.push('dossier: game/index.html is missing');
    else if (indexBytes > INDEX_HTML_MAX_BYTES) {
      found.push(`dossier cap: game/index.html is ${indexBytes} bytes (max ${INDEX_HTML_MAX_BYTES})`);
    }
  }
  if (!isDir(shotsDir)) {
    found.push('dossier: screenshots/ is missing or not a directory');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
    const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
    if (shots.length > maxShots) found.push(`dossier cap: screenshots/ has ${shots.length} files (max ${maxShots})`);
    const pngHead = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push(`dossier: screenshots/${name}: bad name`);
      }
      const path = join(shotsDir, name);
      if (lstatSync(path).size > maxShotBytes) {
        found.push(`dossier cap: screenshots/${name} is over ${maxShotBytes} bytes`);
      }
      const head = Buffer.alloc(8);
      const fd = openSync(path, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      if (!head.equals(pngHead) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
      }
    }
  }
  return found;
}
