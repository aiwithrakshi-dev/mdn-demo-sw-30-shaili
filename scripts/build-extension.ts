/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

function main() {
  const srcDir = path.resolve(process.cwd(), 'extension');
  const outDir = path.resolve(process.cwd(), 'client/public/downloads');
  fs.mkdirSync(outDir, { recursive: true });
  const outZip = path.join(outDir, 'shaili-chrome-extension.zip');
  if (fs.existsSync(outZip)) fs.unlinkSync(outZip);
  execSync(`cd "${srcDir}" && zip -rq "${outZip}" .`);
  console.log(`Built Chrome extension zip: ${outZip}`);
}

main();
