// Log secret redactor.
//
// Three replacements, applied strictly in this order:
//   1. API-style keys   (sk|pk|mfk)_<12+ token chars>  -> [KEY]
//   2. email addresses                                  -> [EMAIL]
//   3. card numbers     4x4 digits, space/dash/no sep   -> [CARD]
//
// Everything that is not a match passes through byte for byte:
// the payload is decoded as latin1 (one byte == one code unit),
// so CRLF pairs and invalid UTF-8 sequences survive untouched,
// and re-encoding as latin1 restores the exact original bytes.
//
// I/O contract:
//   - if /input holds *.in files, each /input/<id>.in is redacted
//     into /output/<id>.out
//   - otherwise stdin is redacted to stdout

const KEY_PATTERN = /(sk|pk|mfk)_[A-Za-z0-9_-]{12,}/g;
const EMAIL_PATTERN = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const CARD_PATTERN = /\b(?:\d{4}[- ]?){3}\d{4}\b/g;

function redact(text) {
  let out = text;
  // Each pass is skipped entirely when its trigger is absent; a
  // clean log line then costs a few substring probes and no regex.
  // The key pattern can only match where one of its three literal
  // prefixes occurs, so those prefixes are the exact gate.
  if (out.includes("sk_") || out.includes("pk_") || out.includes("mfk_")) {
    out = out.replace(KEY_PATTERN, "[KEY]");
  }
  if (out.includes("@") && out.includes(".")) {
    out = out.replace(EMAIL_PATTERN, "[EMAIL]");
  }
  // A card always opens with four consecutive digits; short numbers
  // (status codes, counts, years alone) never reach the regex.
  if (/\d{4}/.test(out)) {
    out = out.replace(CARD_PATTERN, "[CARD]");
  }
  return out;
}

function redactBuffer(buf) {
  return Buffer.from(redact(buf.toString("latin1")), "latin1");
}

async function main() {
  const fs = await import("node:fs");

  let inputNames = [];
  try {
    inputNames = fs.readdirSync("/input").filter((name) => name.endsWith(".in"));
  } catch {
    inputNames = [];
  }

  if (inputNames.length > 0) {
    fs.mkdirSync("/output", { recursive: true });
    for (const name of inputNames) {
      const id = name.slice(0, -".in".length);
      const raw = fs.readFileSync("/input/" + name);
      fs.writeFileSync("/output/" + id + ".out", redactBuffer(raw));
    }
    return;
  }

  const chunks = [];
  for await (const chunk of process.stdin) {
    chunks.push(chunk);
  }
  process.stdout.write(redactBuffer(Buffer.concat(chunks)));
}

main();
