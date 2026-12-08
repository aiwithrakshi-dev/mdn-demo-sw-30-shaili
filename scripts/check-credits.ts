/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import fs from 'fs';
import path from 'path';

const ROOT = process.cwd();
const errors: string[] = [];

function mustContain(rel: string, needle: string) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) {
    errors.push(`Missing file: ${rel}`);
    return;
  }
  const txt = fs.readFileSync(full, 'utf8');
  if (!txt.includes(needle)) {
    errors.push(`${rel} does not contain "${needle}"`);
  }
}

mustContain('shared/credits.ts', 'https://www.mydesignnexus.in/');
mustContain('shared/credits.ts', '+91 8861 241984');
mustContain('NOTICE', 'mydesignnexus');
mustContain('client/public/humans.txt', 'mydesignnexus');
mustContain('client/index.html', 'mydesignnexus');
mustContain('package.json', 'mydesignnexus');
mustContain('server/_core/index.ts', 'X-Built-By');
mustContain('client/src/components/shaili/Credit.tsx', 'CREDIT.contact');
mustContain('extension/manifest.json', 'mydesignnexus');
mustContain('extension/sidepanel.html', 'mydesignnexus');
mustContain('integrations/google-docs/Sidebar.html', 'mydesignnexus');

if (errors.length > 0) {
  console.error('[check:credits] FAILED:\n' + errors.map(e => '  - ' + e).join('\n'));
  process.exit(1);
}

console.log('[check:credits] PASSED — all mydesignnexus credits, WhatsApp contact, and headers verified.');
