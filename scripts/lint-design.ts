/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import fs from 'fs';
import path from 'path';

const ROOT = process.cwd();
const errors: string[] = [];

function walk(dir: string, files: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (/\.(tsx|ts|css)$/.test(entry.name)) files.push(full);
  }
  return files;
}

const targets = [
  ...walk(path.join(ROOT, 'client/src/pages')),
  ...walk(path.join(ROOT, 'client/src/components/shaili')),
  path.join(ROOT, 'client/src/styles/tokens.css'),
];

for (const file of targets) {
  const txt = fs.readFileSync(file, 'utf8');
  const rel = path.relative(ROOT, file);
  if (/bg-gradient-to-|linear-gradient\(/i.test(txt)) {
    errors.push(`${rel}: disallowed gradient found`);
  }
  if (/backdrop-blur/i.test(txt)) {
    errors.push(`${rel}: disallowed glassmorphism backdrop-blur found`);
  }
  if (/(bg|text|border)-(purple|violet|fuchsia)-/i.test(txt)) {
    errors.push(`${rel}: disallowed purple/violet accent found`);
  }
}

const tokens = fs.readFileSync(path.join(ROOT, 'client/src/styles/tokens.css'), 'utf8');
for (const hex of ['#FAF7F0', '#B8371F', '#1F6F5C', '#121212']) {
  if (!tokens.includes(hex)) {
    errors.push(`tokens.css missing required token colour ${hex}`);
  }
}

if (errors.length > 0) {
  console.error('[lint:design] FAILED:\n' + errors.map(e => '  - ' + e).join('\n'));
  process.exit(1);
}

console.log('[lint:design] PASSED — Editor Desk palette, zero gradients, zero glassmorphism, zero purple slop.');
