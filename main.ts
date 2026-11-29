// Entry program for "THE WORLD — Sunday 29 November 2026".
// Competition: news-image-20261129 on make.fun — "Sum up 29 November's
// world news in one image".
//
// The front page ships in this repository as entry.png: a dense newspaper
// front page with 50 stories across 9 regions, led by Spain voting in a
// snap election that could put the far right in government for the first
// time since Franco. This program copies that file into the grader's
// output directory. A straight copy is deterministic by construction, so
// both grader runs produce byte-identical output.
//
// Run it outside the grader's container with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, openSync, closeSync, readSync, statSync } from "node:fs";
import { join } from "node:path";

// Every PNG file opens with these eight bytes.
const PNG_SIGNATURE = Buffer.from("89504e470d0a1a0a", "hex");

function readPrefix(fileUrl, count) {
  const fd = openSync(fileUrl, "r");
  const buf = Buffer.alloc(count);
  try {
    readSync(fd, buf, 0, count, 0);
  } finally {
    closeSync(fd);
  }
  return buf;
}

function main() {
  const src = new URL("./entry.png", import.meta.url);
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  const dst = join(outDir, "entry.png");
  // Make sure the destination folder exists before copying into it.
  mkdirSync(outDir, { recursive: true });
  // Do not ship a file that is not a PNG: a truncated or corrupt
  // entry.png would otherwise reach the judge without anyone noticing.
  if (!readPrefix(src, 8).equals(PNG_SIGNATURE)) {
    throw new Error("entry.png does not start with the PNG signature");
  }
  // The gate also caps the picture at 1024 by 1024 pixels. Read the
  // IHDR chunk (width at bytes 16-19, height at 20-23, big-endian) and
  // refuse anything larger, so a wrong-sized image never ships.
  const header = readPrefix(src, 24);
  if (header.toString("ascii", 12, 16) !== "IHDR") {
    throw new Error("entry.png has no IHDR chunk where one belongs");
  }
  const width = header.readUInt32BE(16);
  const height = header.readUInt32BE(20);
  if (width > 1024 || height > 1024) {
    throw new Error(`entry.png is ${width}x${height}, past the 1024x1024 cap`);
  }
  copyFileSync(src, dst);
  // Confirm the copy landed whole: the destination must hold exactly
  // the same number of bytes as the source. Then enforce the gate's
  // size cap here, so an oversized file fails loudly instead of
  // reaching the judge.
  const expected = statSync(src).size;
  const written = statSync(dst).size;
  if (written !== expected) {
    throw new Error(`copy stopped short: wrote ${written} of ${expected} bytes`);
  }
  if (written > 1024 * 1024) {
    throw new Error(`entry.png is ${written} bytes, past the 1 MiB cap`);
  }
  console.log(`wrote ${dst} (${written} bytes)`);
}

main();
