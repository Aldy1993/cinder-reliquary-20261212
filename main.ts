// CINDER RELIQUARY — hand-in program (Node 22, standard library only).
// Mirrors game/ and screenshots/ beside this file into the output
// directory and writes dossier.json via the vendored make.fun library.
// The dossier is built twice and compared byte for byte; any drift or
// copy mismatch aborts the hand-in instead of shipping silently.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally: node serve.ts  then open the printed address.

import {
  chmodSync, cpSync, existsSync, lstatSync, mkdirSync,
  readdirSync, readFileSync, rmSync, writeFileSync,
} from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps mirror the scorer's gate: 4 screenshots of at most 256 KiB,
// game/ within 993 entries / 48 MiB / 1000-byte paths, 160 KiB dossier text.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function makeWritable(dir: string): void {
  chmodSync(dir, 0o755);
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) makeWritable(path);
    else if (entry.isFile()) chmodSync(path, 0o644);
  }
}

// Empty the output directory's contents without removing the directory
// itself: in the grader /output is a mount that cannot be deleted, and
// copies from the read-only repo arrive with read-only modes.
function emptyOutput(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (lstatSync(path).isDirectory()) makeWritable(path);
    rmSync(path, { recursive: true, force: true });
  }
}

function digest(path: string): string {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

function mirrorVerified(src: string, dst: string): { files: number; bytes: number } {
  cpSync(src, dst, { recursive: true });
  let files = 0;
  let bytes = 0;
  const walk = (dir: string, rel: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      const relPath = rel === '' ? entry.name : `${rel}/${entry.name}`;
      if (entry.isDirectory()) walk(path, relPath);
      else if (entry.isFile()) {
        if (digest(path) !== digest(join(dst, relPath))) {
          throw new Error(`copy mismatch: ${relPath}`);
        }
        files += 1;
        bytes += lstatSync(path).size;
      }
    }
  };
  walk(src, '');
  return { files, bytes };
}

emptyOutput(outDir);
const game = mirrorVerified(join(root, 'game'), join(outDir, 'game'));
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
const shots = existsSync(join(root, 'screenshots'))
  ? mirrorVerified(join(root, 'screenshots'), join(outDir, 'screenshots'))
  : { files: 0, bytes: 0 };
if (shots.files < 3 || shots.files > 4) {
  console.error(`CINDER RELIQUARY hand-in refused: ${shots.files} screenshots (the gate wants 3 or 4)`);
  process.exit(1);
}

let dossier: Uint8Array;
try {
  dossier = buildDossier(outDir, caps);
  const rebuilt = buildDossier(outDir, caps);
  if (!Buffer.from(dossier).equals(Buffer.from(rebuilt))) {
    throw new Error('dossier rebuild differs byte for byte');
  }
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`CINDER RELIQUARY hand-in refused: ${err.message}`);
    process.exit(1);
  }
  throw err;
}

writeFileSync(join(outDir, 'dossier.json'), dossier);
const hash = createHash('sha256').update(dossier).digest('hex');
console.log(
  `CINDER RELIQUARY: game ${game.files} files/${game.bytes}B, `
  + `screenshots ${shots.files} files/${shots.bytes}B, `
  + `dossier ${dossier.length}B sha256 ${hash.slice(0, 16)}… (twice, identical)`,
);
