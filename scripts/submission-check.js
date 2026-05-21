const fs = require('fs');
const path = require('path');

const root = process.cwd();
const ignoredGeneratedDirs = new Set(['node_modules', 'dist', 'coverage', '.git']);
const forbiddenFiles = [/\.env$/i, /\.lnk$/i, /\.ink$/i, /desktop\.ini$/i, /Thumbs\.db$/i];
const required = [
  'README.md',
  'package.json',
  'tsconfig.json',
  'nest-cli.json',
  'src/main.ts',
  'docs/TRD.md',
  'docs/ADR.md',
  'docs/C4.md',
  'docs/API.md',
  'docs/TEST_STRATEGY.md',
  'docs/RUNBOOK.md',
  'docs/EXECUTIVE_SUMMARY.md',
  'docs/EVALUATION_CHECKLIST.md',
  'docs/DEMO_SCRIPT.md',
  'docs/SECURITY.md',
];

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory() && ignoredGeneratedDirs.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    out.push(full);
    if (entry.isDirectory()) walk(full, out);
  }
  return out;
}

const all = walk(root);
const badFiles = all
  .map((p) => path.relative(root, p))
  .filter((p) => forbiddenFiles.some((rx) => rx.test(p)));
const missing = required.filter((p) => !fs.existsSync(path.join(root, p)));
const emptyDirs = all
  .filter((p) => fs.statSync(p).isDirectory())
  .filter((p) => fs.readdirSync(p).filter((child) => !ignoredGeneratedDirs.has(child)).length === 0)
  .map((p) => path.relative(root, p));

if (badFiles.length || missing.length || emptyDirs.length) {
  console.error('Submission hygiene check failed.');
  if (badFiles.length) console.error('Forbidden files:', badFiles);
  if (missing.length) console.error('Missing required files:', missing);
  if (emptyDirs.length) console.error('Empty source folders:', emptyDirs);
  process.exit(1);
}
console.log('Submission hygiene check passed: required docs present, no source empty folders, no .env/.lnk/.ink/desktop junk in project sources.');
