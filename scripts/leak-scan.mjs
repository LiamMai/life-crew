#!/usr/bin/env node
// Scans every tracked text file in this repo for personal data that must never be published:
// email addresses, phone numbers, home-folder paths, tokens and keys, and leftover private markers.
// Runs in CI (.github/workflows/leak-guard.yml) and locally: `node scripts/leak-scan.mjs`.
// Exit code 1 when anything is found. Secrets in git history are gitleaks' job (same workflow).

import { execFileSync } from "node:child_process";
import fs from "node:fs";

// Each check blocks publishing; `why` is shown to the author, `allow` exempts known-safe matches.
const checks = [
  { why: "email address", re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, allow: /@(example\.(com|org)|users\.noreply\.github\.com)$/ },
  { why: "phone number", re: /(?<![\w./-])\+?\d{1,3}[ .-]?\(?\d{2,4}\)?[ .-]\d{3,4}[ .-]\d{3,4}(?![\w/])/g },
  { why: "home folder path", re: /\b[A-Z]:\\Users\\[^\\\s]+|\/(home|Users)\/(?!<)[A-Za-z0-9._-]+/g },
  { why: "drive-letter path", re: /\b[A-Z]:[\\/](?!Users)[A-Za-z][^\s`'")]*/g },
  { why: "private key", re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/g },
  { why: "token or key", re: /\b(ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9-]{20,}|AKIA[0-9A-Z]{16}|xox[abp]-[A-Za-z0-9-]{10,})\b/g },
  { why: "private-block marker left behind", re: /<!-- \/?private/g },
];

const files = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
  .split("\0")
  .filter((f) => f && fs.existsSync(f) && !/\.(png|jpe?g|gif|ico|webp|pdf|zip)$/i.test(f));

let hits = 0;
for (const file of files) {
  if (file === "scripts/leak-scan.mjs") continue; // holds the patterns themselves
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
  lines.forEach((line, i) => {
    for (const c of checks) {
      for (const m of line.matchAll(c.re)) {
        if (c.allow && c.allow.test(m[0])) continue;
        hits++;
        console.log(`${file}:${i + 1}: ${c.why}: ${m[0]}`);
      }
    }
  });
}

if (hits) {
  console.log(`\n${hits} possible leak(s). Remove them, or replace them with neutral, invented examples.`);
  process.exit(1);
}
console.log(`leak-scan: ${files.length} files clean.`);
