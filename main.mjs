import { existsSync, mkdirSync, readFileSync, readSync, readdirSync, writeFileSync } from "node:fs";

const TOKEN = /(sk|pk|mfk)_[A-Za-z0-9_-]{12,}/g;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const CARD = /\b(?:\d{4}[- ]?){3}\d{4}\b/g;
const DIGIT = /\d/;

// latin1 keeps a 1:1 byte mapping, so untouched bytes round-trip exactly
// (including invalid UTF-8 and CRLF), while all three patterns are ASCII.
function redact(text) {
  if (text.includes("sk_") || text.includes("pk_") || text.includes("mfk_")) {
    text = text.replace(TOKEN, "[KEY]");
  }
  if (text.includes("@")) {
    text = text.replace(EMAIL, "[EMAIL]");
  }
  if (DIGIT.test(text)) {
    text = text.replace(CARD, "[CARD]");
  }
  return text;
}

function runFiles(names) {
  mkdirSync("/output", { recursive: true });
  for (const name of names) {
    const raw = readFileSync(`/input/${name}`, "latin1");
    writeFileSync(`/output/${name.slice(0, -3)}.out`, redact(raw), "latin1");
  }
}

let inputs = [];
if (existsSync("/input")) {
  inputs = readdirSync("/input").filter((name) => name.endsWith(".in"));
}

if (inputs.length > 0) {
  runFiles(inputs);
} else {
  const chunks = [];
  const buffer = Buffer.allocUnsafe(65536);
  let read;
  while ((read = readSync(0, buffer, 0, buffer.length, null)) > 0) {
    chunks.push(Buffer.from(buffer.subarray(0, read)));
  }
  const raw = Buffer.concat(chunks).toString("latin1");
  process.stdout.write(Buffer.from(redact(raw), "latin1"));
}
