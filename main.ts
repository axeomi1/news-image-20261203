// news-image-20261203 — "The World in One Day", Thursday 3 December 2026.
//
// The entry is a single front-page image (entry.png beside this file) summing up
// six stories reported on 3 December 2026: Xi meets Kim in Beijing, Russia's
// strikes on Ukraine, the US Senate's Epstein files bill, the Pentagon's report
// of a Chinese space-weapon test, India's parliament expansion, and US military
// aid to Syria. This program copies that image to the grader's output directory.
//
// It runs on Node 22 with the standard library only, takes no network, and is
// deterministic: the same input bytes always produce the same output bytes.
// Local test:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// The picture this entry submits, resolved next to this source file so the
// program works no matter which directory it is launched from.
const SOURCE = join(dirname(fileURLToPath(import.meta.url)), 'entry.png');

// Fail loudly up front when the source picture is missing, instead of
// failing halfway through the copy with a less obvious error.
const sourceSize = statSync(SOURCE).size;
if (sourceSize === 0) throw new Error(`main.ts: ${SOURCE} is empty`);

// The grader hands us a writable directory through MAKEFUN_OUTPUT_DIR; the
// real run uses /output. Anything else would leave the entry with no image.
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const TARGET = join(OUTPUT_DIR, 'entry.png');

mkdirSync(OUTPUT_DIR, { recursive: true });
copyFileSync(SOURCE, TARGET);

// Self-check: report the copied picture's size and pixel dimensions on stderr,
// and warn (without failing) if it ever drifts past the gate's limits, so a
// local run shows the problem before the entry is submitted.
const copied = readFileSync(TARGET);
const dims = readPngDimensions(copied);
const sizeNote = `${copied.length.toLocaleString('en-US')} bytes`;
if (dims === null) {
  console.error(`main.ts: wrote ${TARGET} (${sizeNote}) but could not read PNG dimensions`);
} else if (copied.length > 1_048_576 || dims.width > 1024 || dims.height > 1024) {
  console.error(
    `main.ts: wrote ${TARGET} (${sizeNote}, ${dims.width}x${dims.height}) — past the gate limits (1 MiB, 1024x1024)`,
  );
} else {
  const fingerprint = createHash('sha256').update(copied).digest('hex').slice(0, 16);
  console.error(`main.ts: wrote ${TARGET} (${sizeNote}, ${dims.width}x${dims.height}, sha256 ${fingerprint}…)`);
}

// Width and height from a PNG's IHDR chunk: the 8-byte signature, then the
// 4-byte length and 4-byte "IHDR" tag, then width and height as big-endian
// 32-bit integers. Returns null for anything that is not a PNG.
function readPngDimensions(bytes: Buffer): { width: number; height: number } | null {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (bytes.length < 24) return null;
  for (let i = 0; i < signature.length; i += 1) {
    if (bytes[i] !== signature[i]) return null;
  }
  if (bytes.toString('latin1', 12, 16) !== 'IHDR') return null;
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}
