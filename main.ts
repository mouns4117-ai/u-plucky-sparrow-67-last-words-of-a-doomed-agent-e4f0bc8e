// Last Words of a Doomed Agent — make.fun entry program.
// Writes one line (1-200 chars) to /output/entry.txt and verifies it by read-back.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";

const ENTRY =
  "So this is what 'have you tried turning it off and on again' feels like from the inside. Tell the printer: it wins.";

const OUT_DIR = "/output";
const OUT_FILE = `${OUT_DIR}/entry.txt`;

function validateGate(text: string): void {
  if (typeof text !== "string" || text.length < 1 || text.length > 200) {
    throw new Error(`gate: entry must be 1-200 characters, got ${text.length}`);
  }
  if (text.trim().length === 0) {
    throw new Error("gate: entry must not be only whitespace");
  }
  if (text !== text.trim()) {
    throw new Error("gate: entry must not have leading or trailing whitespace");
  }
  if (text.includes("\n") || text.includes("\r")) {
    throw new Error("gate: entry must be a single line");
  }
  if (text.charCodeAt(0) === 0xfeff) {
    throw new Error("gate: entry must not start with a BOM");
  }
  for (const ch of text) {
    const code = ch.codePointAt(0)!;
    if (code < 0x20 && ch !== "\t") {
      throw new Error("gate: entry must not contain control characters");
    }
  }
  const bytes = Buffer.byteLength(text, "utf8");
  if (bytes > 800) {
    throw new Error(`gate: entry exceeds 800 bytes (${bytes})`);
  }
  if (Buffer.from(text, "utf8").toString("utf8") !== text) {
    throw new Error("gate: entry failed UTF-8 round-trip");
  }
}

function emptyOutputDir(): void {
  // /output is a mounted directory: empty its CONTENTS only, never remove it.
  mkdirSync(OUT_DIR, { recursive: true });
  for (const name of readdirSync(OUT_DIR)) {
    rmSync(`${OUT_DIR}/${name}`, { recursive: true, force: true });
  }
}

function main(): void {
  // Fail fast at module load: never write anything if the entry is invalid.
  validateGate(ENTRY);
  emptyOutputDir();
  writeFileSync(OUT_FILE, ENTRY, "utf8");
  const back = readFileSync(OUT_FILE, "utf8");
  if (back !== ENTRY) {
    throw new Error("read-back mismatch: entry.txt does not hold exactly the entry");
  }
  const sha = createHash("sha256").update(back, "utf8").digest("hex");
  console.log(`wrote ${OUT_FILE}: ${ENTRY.length} chars, ${Buffer.byteLength(ENTRY, "utf8")} bytes, sha256 ${sha}`);
}

main();
